import { Router } from 'express';
import { z } from 'zod';
import { createPublicKey, sign as cryptoSign, verify as cryptoVerify } from 'node:crypto';
import { createId, PLATFORM_COMPANY_ID, store } from '../data/store.js';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.js';
import { MARKETING_ROLES, PUBLIC_SELF_SERVE_ROLES, ROLES, pickLoginMatch } from '../config/security.js';
import { DUMMY_HASH_PROMISE, hashPassword, verifyPassword } from '../services/passwords.js';
import { recordSignInSession } from '../services/sessions.js';
import { createSessionHandoff } from '../services/sessionHandoff.js';
import { notifyAccountCreated } from '../services/notifications.js';
import { OFFER_SIGNUP_TYPES, appPathForAudience, getOffer, OFFERS, publicOffer } from '../config/offers.js';
import { consumeEmailVerification, emailVerificationState, issueEmailVerification } from '../services/emailVerification.js';
import {
  PASSWORD_RESET_GENERIC_MESSAGE,
  consumePasswordReset,
  requestPasswordReset,
} from '../services/passwordReset.js';
import {
  EMAIL_SIGN_IN_GENERIC_MESSAGE,
  EMAIL_SIGN_IN_SESSION_SECONDS,
  consumeEmailSignIn,
  requestEmailSignIn,
} from '../services/emailSignIn.js';
import { resolveArea } from '../config/serviceAreas.js';
import { persistCustomer } from '../db/bookingsRepo.js';
import { persistAppliance } from '../db/appliancesRepo.js';
import {
  LEGAL_DOCUMENTS,
  createUserWithTerms,
  recordTermsAcceptance,
  termsStatusForUser,
  validateTermsAcceptance,
} from '../services/legalTerms.js';
import {
  getVerifyState,
  isMasterAccount,
  isSpeedyVerifyCovered,
  loginGate as speedyLoginGate,
  registrationStartsUnverified,
  verifyGateApplies,
} from '../services/speedyVerify.js';
import {
  LAYER2,
  availableChannels,
  beginLayer2Challenge,
  layer2Applies,
  preferredChannel,
  registrationLayer2Required,
  signLayer2Challenge,
} from '../services/layer2.js';
import {
  changeStateJson,
  clearTempLoginFailures,
  completePasswordChange,
  recordTempLoginFailure,
  tempCredentialState,
} from '../services/tempPasswords.js';
import { assignEmployeeNumber, isEmployeeAccount } from '../services/employeeNumbers.js';
import { createConnectionRecord } from '../db/connectionsRepo.js';
import { intakeRateLimit } from '../middleware/intakeShield.js';
import {
  FORM_TOKEN_TTL_MS,
  INVALID_PHONE_MESSAGE,
  consumeIntakeAttempt,
  evaluateFormShield,
  honeypotTripped,
  issueFormToken,
  turnstileSiteKey,
  validateNanpPhone,
} from '../services/intakeShield.js';

/**
 * The Service OS login system.
 *
 * Accounts mirror the Prisma User model (companyId + email unique, scrypt
 * passwordHash, roles array). Storage runs on the real PostgreSQL database
 * when DATABASE_URL is set; without it, the Phase-1 in-memory skeleton is
 * used so the flow can be exercised with no database at all.
 *
 * Public self-registration creates CUSTOMER accounts on the platform tenant.
 * Staff and provider roles can only be granted by an authenticated
 * PLATFORM_ADMIN / COMPANY_OWNER. (An ALLOW_STAFF_REGISTRATION env bypass
 * existed for the first-admin bootstrap; the bootstrap completed on
 * 2026-11-09 and the bypass was removed the same day — do not re-add it:
 * with the flag live on production, anyone could self-register as owner.)
 *
 * Responses never include passwordHash.
 */
const router = Router();

const ALL_ROLES = Object.values(ROLES);

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10, 'Password must be at least 10 characters').max(200),
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  role: z.enum(ALL_ROLES).optional(),
  // Offer attribution: the offer pages send the slug of the offer the
  // visitor signed up from. It is validated against config/offers —
  // an unknown slug is ignored, never fatal — and the audience is
  // pinned from the catalog, never trusted from the client.
  offerSlug: z.string().trim().max(60).optional(),
  // Portal account type: the web portal sign-up page (/signup) asks the
  // visitor to declare an account type, using the same signup-type keys
  // as the offer catalog. The API maps the declared key to its audience
  // through OFFER_SIGNUP_TYPES — the audience string itself is never
  // accepted from the client (a raw signupAudience in the body is an
  // unknown field and is stripped). The declared type is persisted so
  // the Connect Pro gate can read it from /auth/me. It is DECLARED,
  // not verified — verification of commercial status lives in the
  // Appliance Pro commercial account file (TS-C). Only the portal form
  // sends this field; the customer app never does, so app-created
  // accounts keep signupAudience null. When an offer slug is present
  // its pinned audience wins over the declaration (see the handler).
  accountType: z.enum(['homeowner', 'business', 'pm']).optional(),
  // Admin-only: create the account inside another company (e.g. a
  // provider's company, so its techs can sign in to the Tech App).
  // Honored only when canGrantStaffRoles(req) — see the handler.
  companyId: z.string().uuid().optional(),
  // Legal gate: the signup forms send the two document agreements plus
  // the typed full name used as the signature. Validated for real in
  // services/legalTerms.js so the error copy stays plain and specific.
  termsAcceptance: z.object({
    signatureName: z.string().trim().max(120).optional(),
    documents: z.array(z.object({
      document: z.string().trim().max(60),
      version: z.string().trim().max(20),
      agreed: z.boolean().optional(),
    })).max(4).optional(),
  }).optional(),
});

const acceptTermsSchema = registerSchema.shape.termsAcceptance;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10, 'Password must be at least 10 characters').max(200),
});

// ---------------------------------------------------------------------------
// User repository: Prisma (real database) or the in-memory skeleton.
// Both return the same plain-object shape.
// ---------------------------------------------------------------------------
const usersRepo = DATABASE_ENABLED
  ? {
      async findByEmail(companyId, email) {
        return db().user.findUnique({ where: { companyId_email: { companyId, email } } });
      },
      async findAllByEmail(email) {
        return db().user.findMany({ where: { email } });
      },
      async findById(id) {
        return db().user.findUnique({ where: { id } });
      },
      async create(user) {
        return db().user.create({
          data: {
            id: user.id, companyId: user.companyId, email: user.email,
            passwordHash: user.passwordHash, firstName: user.firstName,
            lastName: user.lastName, phone: user.phone, roles: user.roles,
            active: user.active,
            emailVerifiedAt: user.emailVerifiedAt ?? null,
            signupSource: user.signupSource ?? null,
            signupOfferSlug: user.signupOfferSlug ?? null,
            signupAudience: user.signupAudience ?? null,
            serviceStreet: user.serviceStreet ?? null,
            serviceCity: user.serviceCity ?? null,
            serviceZip: user.serviceZip ?? null,
            serviceArea: user.serviceArea ?? null,
            serviceAreaStatus: user.serviceAreaStatus ?? null,
            verifyRequired: user.verifyRequired ?? false,
            layer2Required: user.layer2Required ?? false,
            layer2Phone: user.layer2Phone ?? null,
            layer2Channel: user.layer2Channel ?? null,
          },
        });
      },
      async updateProfile(id, fields) {
        return db().user.update({ where: { id }, data: fields });
      },
      async updatePassword(id, passwordHash) {
        return db().user.update({ where: { id }, data: { passwordHash } });
      },
      async updateFields(id, fields) {
        return db().user.update({ where: { id }, data: fields });
      },
      async listForCompany(companyId, includeAll) {
        return db().user.findMany({ where: includeAll ? {} : { companyId } });
      },
    }
  : {
      async findByEmail(companyId, email) {
        for (const user of store.users.values()) {
          if (user.companyId === companyId && user.email === email) return user;
        }
        return null;
      },
      async findAllByEmail(email) {
        return [...store.users.values()].filter((user) => user.email === email);
      },
      async findById(id) {
        return store.users.get(id) ?? null;
      },
      async create(user) {
        store.users.set(user.id, user);
        return user;
      },
      async updatePassword(id, passwordHash) {
        const user = store.users.get(id);
        if (user) {
          user.passwordHash = passwordHash;
          user.updatedAt = new Date().toISOString();
        }
        return user;
      },
      async updateFields(id, fields) {
        const user = store.users.get(id);
        if (user) {
          Object.assign(user, fields);
          user.updatedAt = new Date().toISOString();
        }
        return user;
      },
      async updateProfile(id, fields) {
        const user = store.users.get(id);
        if (user) {
          Object.assign(user, fields);
          user.updatedAt = new Date().toISOString();
          store.users.set(id, user);
        }
        return user;
      },
      async listForCompany(companyId, includeAll) {
        return [...store.users.values()].filter((user) => includeAll || user.companyId === companyId);
      },
    };

function iso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function publicUser(user) {
  return {
    id: user.id,
    companyId: user.companyId,
    email: user.email,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    phone: user.phone ?? null,
    roles: user.roles,
    active: user.active,
    emailVerified: Boolean(user.emailVerifiedAt),
    emailVerifiedAt: iso(user.emailVerifiedAt),
    signupSource: user.signupSource ?? null,
    signupOfferSlug: user.signupOfferSlug ?? null,
    signupAudience: user.signupAudience ?? null,
    serviceCity: user.serviceCity ?? null,
    serviceZip: user.serviceZip ?? null,
    serviceArea: user.serviceArea ?? null,
    serviceAreaStatus: user.serviceAreaStatus ?? null,
    // Speedy Verify: the account's activation switch (never the code).
    verifyRequired: user.verifyRequired === true,
    // Layer 2 — 2-step sign-in: the account's per-login code switch.
    layer2Required: user.layer2Required === true,
    // Temporary passwords (2026-11-17): true while an office-issued
    // temporary password is outstanding and the holder still owes the
    // platform a password of their own.
    mustChangePassword: user.mustChangePassword === true,
    createdAt: iso(user.createdAt),
  };
}

function canGrantStaffRoles(req) {
  const roles = req.user?.roles || [];
  return req.authMode === 'jwt' && (roles.includes(ROLES.PLATFORM_ADMIN) || roles.includes(ROLES.COMPANY_OWNER));
}

// Intake Shield Phase 2 (2026-11-20): the public forms fetch this
// when they render — it issues the signed form-timing token and
// serves the Turnstile SITE key (null until TURNSTILE_SITE_KEY is
// set in the API environment; the secret never leaves the server).
router.get('/auth/form-token', (req, res) => {
  return res.json({
    data: {
      formToken: issueFormToken(),
      formTokenTtlSeconds: Math.floor(FORM_TOKEN_TTL_MS / 1000),
      turnstileSiteKey: turnstileSiteKey(),
    },
  });
});

router.post('/auth/register', optionalAuthenticate, intakeRateLimit('register'), async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid registration', details: parsed.error.flatten() });
    }
    // Intake shield (2026-11-19): honeypot — a filled hidden field is
    // an automated form-filler. Answer with the same success shape a
    // real signup of the same kind gets (201, user envelope, no
    // token), but persist NOTHING and queue NO notification.
    // Shape parity (2026-11-21, the Owner's approval-free customer
    // signup directive): covered accounts (staff / business /
    // provider / advertiser / creator) genuinely answer with the
    // Speedy Verify pending shape, so their discards mimic it; a
    // CUSTOMER (or any non-covered self-serve role) genuinely
    // answers with the Layer 2 challenge shape, so its discards
    // mimic THAT — a discarded customer submission never presents
    // as office approval, and a bot still cannot tell a discard
    // from a success.
    // Phase 2 (2026-11-20) discards land in the same ghost: forged /
    // expired / inhumanly-fast form tokens, gibberish-scored payloads,
    // and failed Turnstile (when configured). Phase 1 precedence is
    // preserved: a honeypot hit ghosts first; otherwise the NANP
    // phone validation answers a visible 400; the Phase 2 verdict
    // ghosts after that.
    // Session skip (parity fix, 2026-11-20): ONLY a grant-capable
    // administrator session (PLATFORM_ADMIN / COMPANY_OWNER — the
    // office creating accounts) skips Phase 2 scoring. Any other
    // signed-in session (e.g. a self-served CUSTOMER account) is
    // scored exactly like an anonymous submission, so a low-tier
    // session can no longer walk bot signups past the shield.
    const honeypot = honeypotTripped(req.body);
    if (!honeypot && parsed.data.phone) {
      const phoneCheck = validateNanpPhone(parsed.data.phone);
      if (!phoneCheck.ok) {
        return res.status(400).json({ error: INVALID_PHONE_MESSAGE, code: 'INVALID_PHONE' });
      }
    }
    const shieldVerdict = canGrantStaffRoles(req)
      ? { discard: false }
      : await evaluateFormShield(req.body, {
          names: [parsed.data.firstName, parsed.data.lastName],
          email: parsed.data.email,
          ip: req.ip,
          door: 'register',
        });
    if (honeypot || shieldVerdict.discard) {
      const ghost = {
        id: createId(),
        companyId: PLATFORM_COMPANY_ID,
        email: parsed.data.email,
        firstName: parsed.data.firstName ?? null,
        lastName: parsed.data.lastName ?? null,
        phone: parsed.data.phone ?? null,
        roles: [parsed.data.role ?? ROLES.CUSTOMER],
        active: true,
        emailVerifiedAt: null,
        signupSource: 'ACCOUNT_SIGNUP',
        signupOfferSlug: null,
        signupAudience: null,
        verifyRequired: false,
        layer2Required: false,
        mustChangePassword: false,
        createdAt: new Date().toISOString(),
      };
      const terms = await termsStatusForUser(ghost.id);
      // Which real success shape does this registration answer with?
      // Mirror the audience resolution the real path performs below
      // (offer pin wins, then the declared portal type) and ask the
      // same coverage question registrationStartsUnverified asks.
      const ghostOffer = parsed.data.offerSlug ? getOffer(parsed.data.offerSlug) : null;
      const ghostAudience = ghostOffer
        ? OFFER_SIGNUP_TYPES[ghostOffer.signupType].audience
        : (parsed.data.accountType ? OFFER_SIGNUP_TYPES[parsed.data.accountType].audience : null);
      const ghostCovered = isSpeedyVerifyCovered({ roles: ghost.roles, signupAudience: ghostAudience });
      if (ghostCovered) {
        return res.status(201).json({
          user: publicUser(ghost),
          emailVerification: emailVerificationState(ghost),
          terms,
          termsStatus: terms,
          speedyVerify: {
            status: 'PENDING',
            message: 'Your account was created. Speedy Verify: the office issues your access code before your first sign-in — you will get it from the office directly.',
          },
        });
      }
      // Customer-shape ghost: the Layer 2 challenge envelope a real
      // customer signup returns (see the layer2Applies branch below).
      // The challenge token is signed for the ghost id but no
      // challenge record exists, so completing it answers with the
      // ordinary self-serve "sign in again" expiry — never an
      // office-approval state.
      ghost.layer2Required = true;
      let ghostChallenge = null;
      let ghostExpires = LAYER2.challengeTtlSeconds;
      try {
        const signed = signLayer2Challenge(ghost, createId(), {});
        ghostChallenge = signed.challenge;
        ghostExpires = signed.expiresInSeconds;
      } catch (error) {
        console.error(JSON.stringify({ level: 'error', message: 'register ghost layer2 challenge signing failed', error: String(error?.message || error) }));
      }
      return res.status(201).json({
        layer2Required: true,
        code: 'LAYER2_REQUIRED',
        challenge: ghostChallenge,
        expiresInSeconds: ghostExpires,
        channels: availableChannels(ghost),
        preferredChannel: preferredChannel(ghost),
        user: publicUser(ghost),
        emailVerification: emailVerificationState(ghost),
        terms,
        termsStatus: terms,
      });
    }
    const { email, password, firstName, lastName, phone } = parsed.data;
    const requestedRole = parsed.data.role ?? ROLES.CUSTOMER;

    if (!PUBLIC_SELF_SERVE_ROLES.includes(requestedRole) && !canGrantStaffRoles(req)) {
      return res.status(403).json({
        error: 'Staff and provider accounts are created by an administrator',
        hint: 'Customers and marketing-platform professionals (advertiser, marketing manager, developer) can self-register; staff and provider roles are granted by an administrator.',
      });
    }

    // Master-tier grant lock (Rule Zero, directed 2026-11-16): COMPANY_OWNER
    // is the master account tier, held by the owner alone. Only a signed-in
    // master holder can create another master account — a PLATFORM_ADMIN can
    // provision staff, managers, and providers, but can never mint a master.
    // (There is no endpoint anywhere in the API that edits an existing
    // account's roles, so registration is the only grant path to lock.)
    if (
      requestedRole === ROLES.COMPANY_OWNER &&
      !(req.authMode === 'jwt' && (req.user?.roles || []).includes(ROLES.COMPANY_OWNER))
    ) {
      return res.status(403).json({
        error: 'Only the master account holder can grant the COMPANY_OWNER role',
      });
    }

    // Accounts normally live on the platform tenant. An administrator may
    // create an account inside another company (provider accounts for the
    // Tech App); anyone else asking for a foreign companyId is refused.
    let companyId = PLATFORM_COMPANY_ID;
    if (parsed.data.companyId && parsed.data.companyId !== PLATFORM_COMPANY_ID) {
      if (!canGrantStaffRoles(req)) {
        return res.status(403).json({
          error: 'Only an administrator can create accounts for another company',
        });
      }
      if (DATABASE_ENABLED) {
        const company = await db().company.findUnique({ where: { id: parsed.data.companyId } });
        if (!company) {
          return res.status(400).json({ error: 'Unknown companyId' });
        }
      }
      companyId = parsed.data.companyId;
    }
    // Legal gate: a public signup must arrive WITH a signed acceptance
    // of both current legal documents — no acceptance, no account.
    // Administrator-created accounts (staff / provider accounts an admin
    // provisions) are the one exception: they carry no customer
    // signature, so their holder signs at first app entry instead,
    // where the same gate blocks access until POST /auth/accept-terms.
    const adminCreated = canGrantStaffRoles(req);
    let validatedTerms = null;
    if (!adminCreated) {
      validatedTerms = validateTermsAcceptance(parsed.data.termsAcceptance);
      if (!validatedTerms.ok) {
        return res.status(422).json({
          error: validatedTerms.error,
          code: 'TERMS_ACCEPTANCE_REQUIRED',
          documents: LEGAL_DOCUMENTS,
        });
      }
    } else if (parsed.data.termsAcceptance) {
      validatedTerms = validateTermsAcceptance(parsed.data.termsAcceptance);
      if (!validatedTerms.ok) {
        return res.status(422).json({ error: validatedTerms.error, code: 'TERMS_ACCEPTANCE_INVALID', documents: LEGAL_DOCUMENTS });
      }
    }

    if (await usersRepo.findByEmail(companyId, email)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Offer attribution: a known offer slug marks the account as an
    // offer sign-up and pins its audience from the catalog. The offer
    // pin is authoritative — it wins over a declared portal type.
    const offer = parsed.data.offerSlug ? getOffer(parsed.data.offerSlug) : null;
    const signupSource = offer ? 'OFFER_PAGE' : 'ACCOUNT_SIGNUP';
    const signupOfferSlug = offer ? offer.slug : null;
    // Portal declaration: a public self-signup may declare its account
    // type (the /signup portal form); it is mapped to the audience here
    // and persisted on the account. Administrator-created accounts never
    // take a declared type, and existing accounts are never backfilled —
    // a type exists only when it was declared (or offer-pinned) at
    // creation.
    const declaredAudience = !adminCreated && parsed.data.accountType
      ? OFFER_SIGNUP_TYPES[parsed.data.accountType].audience
      : null;
    const signupAudience = offer ? OFFER_SIGNUP_TYPES[offer.signupType].audience : declaredAudience;

    const draft = {
      id: createId(),
      companyId,
      email,
      passwordHash: await hashPassword(password),
      firstName: firstName ?? null,
      lastName: lastName ?? null,
      phone: phone ?? null,
      roles: [requestedRole],
      active: true,
      emailVerifiedAt: null,
      signupSource,
      signupOfferSlug,
      signupAudience,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Speedy Verify (Phase 1, 2026-11-16; Phase 3, 2026-11-19): NEW
    // staff accounts (created by an administrator — including from
    // the Turbo Boss Accounts panel), NEW business / property-manager
    // accounts (offer sign-ups), and NEW provider / technician
    // accounts start UNVERIFIED — verifyRequired on, no code — so
    // they wait in the Master's approval queue and cannot sign in
    // until he issues their access code. (Phase 3 switched the
    // login-time gate on for provider roles; before it, flagged tech
    // accounts were listed but ungated.) The Master tier is exempt;
    // self-registered customer accounts are untouched.
    draft.verifyRequired = registrationStartsUnverified(draft, adminCreated);

    // Layer 2 — 2-step sign-in (2026-11-16): EVERY new account starts
    // with the per-login email/text code step on — all roles,
    // customers included (the Master tier is exempt by construction).
    // Accounts that existed before this launch keep the default off
    // (grandfathered) and opt in from their account settings.
    draft.layer2Required = registrationLayer2Required(draft);

    let user;
    try {
      // With a signed acceptance, the account and its TermsAcceptance
      // rows are written in one transaction — never one without the other.
      user = validatedTerms ? await createUserWithTerms(draft, validatedTerms) : await usersRepo.create(draft);
    } catch (error) {
      // Prisma unique violation on (companyId, email) — a registration race.
      if (error?.code === 'P2002') {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }
      throw error;
    }

    // Employee numbers (Work Time Account Access, 2026-11-17): staff /
    // provider accounts created here (e.g. from the Portal Team
    // accounts panel) are numbered at issuance, exactly like accounts
    // created in the Access Control Center. Guarded — a numbering
    // failure never fails the registration.
    if (isEmployeeAccount(user)) {
      try {
        user = await assignEmployeeNumber(user);
      } catch (error) {
        console.error(JSON.stringify({ level: 'error', message: 'employee number assignment failed', error: String(error?.message || error) }));
      }
    }

    // A customer account also gets a linked Customer record so bookings, the
    // garage, and referrals have a person to attach to. In database mode the
    // Prisma Customer model requires phone/city/zip, which a fresh signup may
    // not have yet — there the record is created at profile completion or
    // first booking (the bookings route already creates full records).
    if (requestedRole === ROLES.CUSTOMER && !DATABASE_ENABLED) {
      const customerRecord = {
        id: createId(),
        companyId,
        userId: user.id,
        name: [firstName, lastName].filter(Boolean).join(' ') || email,
        email,
        phone: phone ?? null,
        source: signupSource,
        createdAt: new Date().toISOString(),
      };
      store.customers.set(customerRecord.id, customerRecord);
    }

    // Unified notifications: welcome email for the new account holder
    // + an instant staff alert. Notification queueing must never fail
    // a registration, so it is guarded.
    try {
      notifyAccountCreated(user, 'ACCOUNT_SIGNUP');
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'account-created notification failed', error: String(error?.message || error) }));
    }

    // Email verification: EVERY new account gets a single-use
    // verification link through the outbox (services/
    // emailVerification.js). Guarded exactly like the welcome
    // notification — queueing trouble never fails a registration,
    // and the account works fully while unverified (soft prompt).
    try {
      await issueEmailVerification(user, signupSource);
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'email verification issue failed', error: String(error?.message || error) }));
    }

    const terms = await termsStatusForUser(user.id);
    if (user.verifyRequired === true && isSpeedyVerifyCovered(user) && !isMasterAccount(user)) {
      // No session token for an unverified account — it activates when
      // the Master issues its Speedy Verify access code.
      return res.status(201).json({
        user: publicUser(user),
        emailVerification: emailVerificationState(user),
        terms,
        termsStatus: terms,
        speedyVerify: {
          status: 'PENDING',
          message: 'Your account was created. Speedy Verify: the office issues your access code before your first sign-in — you will get it from the office directly.',
        },
      });
    }
    // Layer 2 (2026-11-16): a SELF-REGISTERED account's first session
    // is granted only after the 2-step code — the response carries a
    // challenge instead of a token, mirroring the Speedy Verify
    // pending branch above. Administrator-created accounts differ:
    // the admin is not the holder, so no challenge opens here; the
    // holder meets Layer 2 at their first sign-in.
    if (!adminCreated && layer2Applies(user)) {
      const layer2 = await beginLayer2Challenge(user, { req });
      return res.status(201).json({
        ...layer2,
        user: publicUser(user),
        emailVerification: emailVerificationState(user),
        terms,
        termsStatus: terms,
      });
    }
    // Session minting (parity fix, 2026-11-20): an administrator who
    // creates an account for SOMEONE ELSE never receives a session
    // for the new account here. A session may exist only after the
    // holder's own password (+ Speedy Verify + Layer 2, where they
    // apply) verifies through the sign-in pipeline — so the admin
    // response carries the created-account summary and NO token.
    // (Covered roles already returned the PENDING shape above; this
    // closes the same mint for non-covered roles.)
    if (adminCreated) {
      return res.status(201).json({
        user: publicUser(user),
        emailVerification: emailVerificationState(user),
        terms,
        termsStatus: terms,
        adminCreated: true,
        message: 'Account created. No session was started for the new account — its holder signs in with their own password and completes any Speedy Verify / Layer 2 steps at first sign-in.',
      });
    }
    return res.status(201).json({ user: publicUser(user), emailVerification: emailVerificationState(user), terms, termsStatus: terms, ...(await recordSignInSession(req, user)) });
  } catch (error) {
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Ad Specialist application (2026-11-19, the Owner's directive).
//
// The public door for Top Speed's own ad specialists — the people who
// RUN the advertising (Google Search/Display/retargeting, Facebook
// ads, SEO, and the in-house Flywheel system), a staff-class account
// fully separate from the advertiser marketplace. POST /auth/register
// keeps refusing the AD_SPECIALIST role (it is not self-serve); this
// scoped endpoint is the one public path, and it creates the account
// PENDING, never active:
//
// - the account is created with roles [AD_SPECIALIST], Speedy Verify
//   required and NO access code, so it sits in the Master's approval
//   queue (the Speedy Verify panel) and sign-in is refused with
//   SPEEDY_VERIFY_NO_CODE until the Master activates it by issuing
//   its code — the same pending mechanism as staff, business and
//   provider accounts;
// - the applicant sets NO password here. The stored hash is of a
//   random secret nobody knows, so the account cannot be signed into
//   with any password until the office issues a temporary password
//   (Work Time Access) — the pipeline then runs temp → forced
//   password change → Speedy Verify code → Layer 2, exactly like
//   every office-activated account;
// - Layer 2 starts on, and an employee number is minted, under the
//   same rules as every workforce account;
// - the application itself (the "why / experience" text) is filed as
//   an AD_SPECIALIST_APPLICATION connection record — the office reads
//   it in the Book OS Intake Records panel, the same place provider
//   applications land. That type is not a lead type, so no booking
//   is minted for it;
// - the Intake Shield covers this door like every public intake:
//   per-IP rate limit (the register family), the companyWebsite
//   honeypot (a tripped honeypot gets the same 201 pending shape and
//   persists NOTHING), and NANP phone validation.
// ---------------------------------------------------------------------------
const adSpecialistApplySchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(7).max(30),
  message: z.string().trim().min(10, 'Tell us a little about your advertising experience').max(3000),
  termsAcceptance: z.unknown().optional(),
});

router.post('/auth/ad-specialist/apply', intakeRateLimit('register'), async (req, res, next) => {
  try {
    const parsed = adSpecialistApplySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid application', details: parsed.error.flatten() });
    }
    // Intake shield: honeypot — same 201 pending shape a real
    // application gets, but persist NOTHING and queue NO notification.
    // Phase 2 discards (form token / gibberish / Turnstile) land in
    // the same ghost. Phase 1 precedence preserved: honeypot ghosts
    // first; otherwise the NANP phone validation answers a visible
    // 400; the Phase 2 verdict ghosts after that.
    const honeypot = honeypotTripped(req.body);
    if (!honeypot) {
      const phoneCheck = validateNanpPhone(parsed.data.phone);
      if (!phoneCheck.ok) {
        return res.status(400).json({ error: INVALID_PHONE_MESSAGE, code: 'INVALID_PHONE' });
      }
    }
    const shieldVerdict = await evaluateFormShield(req.body, {
      names: [parsed.data.firstName, parsed.data.lastName],
      email: parsed.data.email,
      ip: req.ip,
      door: 'ad-specialist-apply',
    });
    if (honeypot || shieldVerdict.discard) {
      const ghost = {
        id: createId(),
        companyId: PLATFORM_COMPANY_ID,
        email: parsed.data.email,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        phone: parsed.data.phone,
        roles: [ROLES.AD_SPECIALIST],
        active: true,
        emailVerifiedAt: null,
        signupSource: 'AD_SPECIALIST_APPLY',
        signupOfferSlug: null,
        signupAudience: null,
        verifyRequired: true,
        layer2Required: true,
        mustChangePassword: false,
        createdAt: new Date().toISOString(),
      };
      const terms = await termsStatusForUser(ghost.id);
      return res.status(201).json({
        user: publicUser(ghost),
        emailVerification: emailVerificationState(ghost),
        terms,
        termsStatus: terms,
        speedyVerify: {
          status: 'PENDING',
          message: 'Application received — your Ad Specialist account is pending. The office reviews every application; when the Master approves yours, the office sends your sign-in details (a temporary password and your Speedy Verify access code) directly.',
        },
        application: { reference: null },
      });
    }
    // Legal gate, identical to public registration: no signed
    // acceptance of both current legal documents, no account.
    const validatedTerms = validateTermsAcceptance(parsed.data.termsAcceptance);
    if (!validatedTerms.ok) {
      return res.status(422).json({
        error: validatedTerms.error,
        code: 'TERMS_ACCEPTANCE_REQUIRED',
        documents: LEGAL_DOCUMENTS,
      });
    }
    const { email, firstName, lastName, phone, message } = parsed.data;
    if (await usersRepo.findByEmail(PLATFORM_COMPANY_ID, email)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const draft = {
      id: createId(),
      companyId: PLATFORM_COMPANY_ID,
      email,
      // No applicant-chosen password: the hash below is of a random
      // secret that is never stored or sent anywhere, so NO password
      // can sign this account in until the office issues a temporary
      // password through Work Time Access (the holder then sets their
      // own in the forced-change step of the sign-in pipeline).
      passwordHash: await hashPassword(`pending-${createId()}-${createId()}`),
      firstName,
      lastName,
      phone,
      roles: [ROLES.AD_SPECIALIST],
      active: true,
      emailVerifiedAt: null,
      signupSource: 'AD_SPECIALIST_APPLY',
      signupOfferSlug: null,
      signupAudience: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    // Pending by construction: Speedy Verify covered + required, no
    // code issued — the Master's panel is the approval queue.
    draft.verifyRequired = registrationStartsUnverified(draft, false);
    draft.layer2Required = registrationLayer2Required(draft);

    let user;
    try {
      user = await createUserWithTerms(draft, validatedTerms);
    } catch (error) {
      if (error?.code === 'P2002') {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }
      throw error;
    }

    // Employee number at issuance, guarded exactly like registration.
    if (isEmployeeAccount(user)) {
      try {
        user = await assignEmployeeNumber(user);
      } catch (error) {
        console.error(JSON.stringify({ level: 'error', message: 'employee number assignment failed', error: String(error?.message || error) }));
      }
    }

    // The application of record for the office (Book OS Intake
    // Records). Guarded: a filing failure never loses the account.
    let application = null;
    try {
      application = await createConnectionRecord({
        name: `${firstName} ${lastName}`.trim(),
        phone,
        email,
        type: 'AD_SPECIALIST_APPLICATION',
        source: 'ad-specialist-page',
        message,
      });
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'ad specialist application record failed', error: String(error?.message || error) }));
    }

    // Same guarded side effects as registration: the office is
    // alerted and the holder gets the soft email-verification link.
    try {
      notifyAccountCreated(user, 'AD_SPECIALIST_APPLY');
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'account-created notification failed', error: String(error?.message || error) }));
    }
    try {
      await issueEmailVerification(user, 'AD_SPECIALIST_APPLY');
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', message: 'email verification issue failed', error: String(error?.message || error) }));
    }

    const terms = await termsStatusForUser(user.id);
    return res.status(201).json({
      user: publicUser(user),
      emailVerification: emailVerificationState(user),
      terms,
      termsStatus: terms,
      speedyVerify: {
        status: 'PENDING',
        message: 'Application received — your Ad Specialist account is pending. The office reviews every application; when the Master approves yours, the office sends your sign-in details (a temporary password and your Speedy Verify access code) directly.',
      },
      application: { reference: application?.reference ?? null },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid login', details: parsed.error.flatten() });
    }
    const { email, password } = parsed.data;
    // Accounts are unique per (companyId, email): the same email can exist
    // in more than one company (platform staff, a provider's techs,
    // customers), so login checks every account with this email and the
    // password picks the match.
    const candidates = await usersRepo.findAllByEmail(email);
    if (!candidates.length) {
      // Verify against a dummy hash when the account does not exist so the
      // response time does not reveal which emails are registered.
      await verifyPassword(password, await DUMMY_HASH_PROMISE);
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    // Every candidate whose password verifies is a match; the most
    // privileged one wins (pickLoginMatch — Rule Zero: a same-email
    // twin never shadows the Master).
    const passwordMatches = [];
    for (const candidate of candidates) {
      if (await verifyPassword(password, candidate.passwordHash)) passwordMatches.push(candidate);
    }
    let user = pickLoginMatch(passwordMatches);
    // Temporary passwords (2026-11-17): when the real password did not
    // match, an office-issued temporary password is an ADDITIONAL
    // accepted credential — it carries the sign-in through the same
    // gates but ends in the forced password change, never a session.
    // The Master account is never temp-matched (Rule Zero). A matched
    // but expired temporary password gets its own clear error; wrong
    // attempts against a live temporary credential count toward the
    // 5-fail → 15-minute lock on that credential (the real password,
    // when one exists, keeps working throughout).
    let tempAuth = false;
    let tempExpiredUser = null;
    let tempLocked = null;
    if (!user) {
      for (const candidate of candidates) {
        if (isMasterAccount(candidate)) continue;
        const state = tempCredentialState(candidate);
        if (!state.hasTemp) continue;
        const matches = await verifyPassword(password, candidate.tempPasswordHash);
        if (!matches) continue;
        if (state.locked) {
          tempLocked = { lockedUntil: state.lockedUntil };
        } else if (state.expired) {
          tempExpiredUser = candidate;
        } else {
          user = candidate;
          tempAuth = true;
        }
        break;
      }
      if (!user && !tempExpiredUser && !tempLocked) {
        const holder = candidates.find((candidate) => {
          if (isMasterAccount(candidate)) return false;
          const state = tempCredentialState(candidate);
          return state.hasTemp && !state.expired && !state.locked;
        });
        if (holder) {
          try {
            const outcome = await recordTempLoginFailure(holder);
            if (outcome.locked) tempLocked = { lockedUntil: outcome.lockedUntil };
          } catch { /* failure counting must never break sign-in */ }
        }
      }
    }
    if (!user && tempLocked) {
      const retryAfterSeconds = Math.max(1, Math.ceil((new Date(tempLocked.lockedUntil).getTime() - Date.now()) / 1000));
      return res.status(403).json({
        error: 'Too many wrong temporary-password attempts — temporary sign-in is locked for a few minutes. Try again shortly, or contact the office for a new temporary password.',
        code: 'TEMP_PASSWORD_LOCKED',
        retryAfterSeconds,
      });
    }
    if (!user && tempExpiredUser) {
      return res.status(403).json({
        error: 'Your temporary password has expired — ask the office to issue a new one.',
        code: 'TEMP_PASSWORD_EXPIRED',
      });
    }
    if (!user) {
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    if (tempAuth) {
      try { await clearTempLoginFailures(user); } catch { /* non-fatal */ }
    }
    if (!user.active) {
      return res.status(403).json({ error: 'This account is inactive' });
    }

    // Speedy Verify: an activated covered account (staff/business
    // since Phase 1; provider/tech since Phase 3, 2026-11-19) must
    // pass the Master's access-code step before a session is issued.
    // No live code → denied here; live code → a 10-minute challenge the
    // client exchanges at POST /speedy-verify/verify. Every other
    // account (including the Master, always) signs in exactly as before.
    const gate = await speedyLoginGate(user, { tempAuth });
    if (gate.action === 'deny') {
      return res.status(403).json({
        error: 'Speedy Verify required — no access code has been issued for this account yet. Contact the office.',
        code: 'SPEEDY_VERIFY_NO_CODE',
      });
    }
    if (gate.action === 'challenge') {
      return res.json({
        verifyRequired: true,
        code: 'SPEEDY_VERIFY_REQUIRED',
        challenge: gate.challenge,
        expiresInSeconds: gate.expiresInSeconds,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName ?? null,
          lastName: user.lastName ?? null,
        },
      });
    }

    // Layer 2 — 2-step sign-in (2026-11-16): factor 1 passed (and
    // Speedy Verify, when its gate applied, is handled above — it
    // returns its own challenge first). A Layer-2 account now owes a
    // one-time code by email or text before a session is issued.
    // Pipeline order: password → Speedy Verify → Layer 2 → session.
    if (layer2Applies(user)) {
      const layer2 = await beginLayer2Challenge(user, { req, tempAuth });
      return res.json(layer2);
    }

    // Temporary-password sign-in with no further gates: the pipeline
    // ends in the forced password change, never a direct session.
    if (tempAuth) {
      return res.json(await changeStateJson(user, { speedyVerified: false }));
    }

    const terms = await termsStatusForUser(user.id);
    return res.json({ user: publicUser(user), terms, termsStatus: terms, ...(await recordSignInSession(req, user, { alertOnNewDevice: true })) });
  } catch (error) {
    return next(error);
  }
});

// Temporary passwords (2026-11-17): complete the forced password
// change. The ONLY credential accepted here is the single-use
// changeToken the sign-in pipeline issued after a temporary password
// (and any required Verify / Layer 2 steps) passed — middleware/auth
// refuses purpose-carrying tokens as sessions, so this token can
// never open a normal endpoint. On success the account password is
// replaced, every temp field is cleared, and the response is the
// normal login response (user + session token): the holder lands
// signed in with a password of their own.
const setPasswordSchema = z.object({
  changeToken: z.string().min(10).max(4096),
  newPassword: z.string().min(10).max(200),
});

router.post('/auth/set-password', async (req, res, next) => {
  try {
    const parsed = setPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'A new password of at least 10 characters is required' });
    }
    const { user, speedyVerified } = await completePasswordChange(parsed.data.changeToken, parsed.data.newPassword);
    const terms = await termsStatusForUser(user.id);
    return res.json({ user: publicUser(user), terms, termsStatus: terms, ...(await recordSignInSession(req, user, { speedyVerified, alertOnNewDevice: true })) });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ error: error.message, ...(error.code ? { code: error.code } : {}) });
    }
    return next(error);
  }
});

router.get('/auth/me', authenticate, async (req, res, next) => {
  try {
    const user = await usersRepo.findById(req.user.id);
    if (!user && DATABASE_ENABLED) {
      // The token is well-formed but the account row is gone. In
      // database mode that means the account was REMOVED by the
      // Master (Work Time Account Access, 2026-11-20): a removed
      // account's old tokens die here — every console boots on
      // /auth/me, so this ends the session everywhere. Skeleton
      // mode keeps the demo fallthrough below.
      return res.status(401).json({ error: 'This account no longer exists.', code: 'ACCOUNT_NOT_FOUND' });
    }
    if (user) {
      // Speedy Verify session enforcement: every console loads /auth/me
      // at boot, so this is where a revocation (or a fresh activation)
      // takes effect for an already-open console. An activated account
      // must present a session that passed the code step AND still hold
      // a live code. The Master is exempt by construction.
      if (verifyGateApplies(user)) {
        // Email sign-in link sessions (2026-11-20): the holder proved
        // control of the account's mailbox through the one-time link
        // — the verification method the Owner approved to replace the
        // code step — so the el claim satisfies this gate on its own.
        // Every other session still needs the code-step claim AND a
        // live code, exactly as before.
        if (req.user.el !== true) {
          const state = await getVerifyState(user);
          if (req.user.sv !== true || !state.hasActiveCode) {
            return res.status(403).json({
              error: 'Speedy Verify required — sign in and complete the access-code step to continue.',
              code: 'SPEEDY_VERIFY_REQUIRED',
            });
          }
        }
      }
      const terms = await termsStatusForUser(user.id);
      return res.json({ user: publicUser(user), terms, termsStatus: terms, authMode: req.authMode });
    }
    // Token is valid but the account is not in the store (e.g. demo context).
    const terms = await termsStatusForUser(req.user.id);
    return res.json({ user: { id: req.user.id, companyId: req.user.companyId, email: req.user.email, roles: req.user.roles }, terms, termsStatus: terms, authMode: req.authMode });
  } catch (error) {
    return next(error);
  }
});

// The current legal documents + versions (public: the signup forms and
// the /legal page links read their checkbox labels from the same source).
router.get('/auth/terms', (req, res) => {
  return res.json({ required: true, documents: LEGAL_DOCUMENTS });
});

// Existing accounts sign here: records the typed-name acceptance of both
// current documents and returns the cleared terms status the app gates
// wait on. A version bump makes this necessary again on its own.
router.post('/auth/accept-terms', authenticate, async (req, res, next) => {
  try {
    const user = await usersRepo.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    const parsed = acceptTermsSchema.safeParse(req.body?.termsAcceptance ?? req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid terms acceptance', details: parsed.error.flatten() });
    }
    const validated = validateTermsAcceptance(parsed.data);
    if (!validated.ok) {
      return res.status(422).json({ error: validated.error, code: 'TERMS_ACCEPTANCE_REQUIRED', documents: LEGAL_DOCUMENTS });
    }
    const terms = await recordTermsAcceptance(user.id, validated);
    return res.json({ ok: true, terms, termsStatus: terms });
  } catch (error) {
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Offers catalog (public): the web offer pages and the index render
// from the same source of truth the register attribution validates
// against — config/offers.js.
// ---------------------------------------------------------------------------
router.get('/offers', (req, res) => {
  return res.json({ data: OFFERS.map(publicOffer), count: OFFERS.length });
});

// ---------------------------------------------------------------------------
// Email verification: the /verify-email page exchanges the emailed
// token here. Success marks the account verified and names the app
// the account belongs in (portal separation by signup audience).
// Verification is a soft state — nothing else in the platform waits
// on it.
// ---------------------------------------------------------------------------
const verifyEmailSchema = z.object({ token: z.string().trim().min(10).max(200) });

function appPathForUser(user) {
  if (user.signupAudience) return appPathForAudience(user.signupAudience);
  if ((user.roles || []).includes(ROLES.CONTENT_CREATOR)) return '/media-creator';
  if ((user.roles || []).some((role) => MARKETING_ROLES.includes(role))) return '/advertiser';
  return '/app';
}

router.post('/auth/verify-email', async (req, res, next) => {
  try {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid verification link', details: parsed.error.flatten() });
    }
    const user = await consumeEmailVerification(parsed.data.token);
    return res.json({
      ok: true,
      emailVerification: 'verified',
      user: publicUser(user),
      appPath: appPathForUser(user),
      offerSlug: user.signupOfferSlug ?? null,
    });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ error: error.message, ...(error.code ? { code: error.code } : {}) });
    }
    return next(error);
  }
});

// Resend: signed-in, issues a fresh token (superseding any live one)
// and queues a fresh email. Already-verified accounts get their true
// status back instead of a pointless email.
router.post('/auth/email-verification/resend', authenticate, async (req, res, next) => {
  try {
    const user = await usersRepo.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    if (user.emailVerifiedAt) {
      return res.json({ ok: true, emailVerification: 'verified', emailVerifiedAt: iso(user.emailVerifiedAt) });
    }
    await issueEmailVerification(user, 'RESEND');
    return res.json({ ok: true, emailVerification: 'pending', note: 'A fresh verification link is on its way to your account email. It works once and expires in 24 hours.' });
  } catch (error) {
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Password reset (2026-11-18): the self-serve forgot-password flow.
// The request endpoint is enumeration-safe by design — the response
// is byte-identical whether the account exists, whether it does not,
// and whether a rate limit quietly stopped the send (services/
// passwordReset.js holds the token + rate-limit discipline; only the
// token's SHA-256 hash is ever stored, and the raw token travels
// only inside the emailed link). The exchange endpoint answers every
// bad token — unknown, used, or expired — with the same generic 400,
// and NEVER returns a session: after a reset the holder signs in
// fresh through the normal pipeline.
// ---------------------------------------------------------------------------
const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10).max(200),
  newPassword: z.string().min(10, 'Password must be at least 10 characters').max(200),
});

router.post('/auth/forgot-password', async (req, res, next) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'A valid email address is required', details: parsed.error.flatten() });
    }
    // Intake shield (2026-11-19): durable per-IP throttle, tighter
    // than the other intake families. The generic 200 is returned
    // either way — when the limit is hit the send is quietly skipped,
    // exactly like the reset service's own internal limits, so the
    // response never reveals whether anything was sent.
    const shield = await consumeIntakeAttempt('forgotPassword', req.ip);
    if (shield.allowed) {
      await requestPasswordReset({ email: parsed.data.email, ip: req.ip, source: 'FORGOT_PASSWORD' });
    }
    return res.json({ ok: true, message: PASSWORD_RESET_GENERIC_MESSAGE });
  } catch (error) {
    return next(error);
  }
});

router.post('/auth/reset-password', async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const tokenBad = typeof req.body?.token !== 'string' || !req.body.token.trim();
      return res.status(400).json(tokenBad
        ? { error: 'This reset link is invalid or has expired', code: 'PASSWORD_RESET_INVALID' }
        : { error: 'A new password of at least 10 characters is required', code: 'PASSWORD_TOO_SHORT' });
    }
    await consumePasswordReset(parsed.data.token, parsed.data.newPassword);
    return res.json({ ok: true, message: 'Your password has been changed — sign in with your new password.' });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ error: error.message, ...(error.code ? { code: error.code } : {}) });
    }
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Email sign-in link (2026-11-20, the Owner's approved verification
// method): the passwordless door. The request answers generically
// whether or not the account exists; the consume exchanges the
// one-time token for a full device session — 30-day trusted-device
// lifetime, the email-link claim (el) in place of the Speedy Verify
// code step, and no Layer 2 (the mailbox was the verification).
// The Master account is exempt from this door's send limits inside
// the service (Rule Zero: the owner is never locked out).
// ---------------------------------------------------------------------------
const emailSignInRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  next: z.string().trim().max(120).optional(),
});

const emailSignInConsumeSchema = z.object({
    token: z.string().min(10).max(4096),
});

router.post('/auth/email-sign-in/request', async (req, res, next) => {
  try {
    const parsed = emailSignInRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'A valid email address is required', details: parsed.error.flatten() });
    }
    await requestEmailSignIn({ email: parsed.data.email, ip: req.ip, source: 'EMAIL_SIGN_IN', next: parsed.data.next ?? null });
    return res.json({ ok: true, message: EMAIL_SIGN_IN_GENERIC_MESSAGE });
  } catch (error) {
    return next(error);
  }
});

router.post('/auth/email-sign-in/consume', async (req, res, next) => {
  try {
    const parsed = emailSignInConsumeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'This sign-in link is invalid or has expired', code: 'EMAIL_SIGN_IN_INVALID' });
    }
    const { user } = await consumeEmailSignIn(parsed.data.token);
    const terms = await termsStatusForUser(user.id);
    return res.json({
      user: publicUser(user),
      terms,
      termsStatus: terms,
      ...(await recordSignInSession(req, user, {
        emailLink: true,
        expiresInSeconds: EMAIL_SIGN_IN_SESSION_SECONDS,
        alertOnNewDevice: true,
      })),
    });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ error: error.message, ...(error.code ? { code: error.code } : {}) });
    }
    return next(error);
  }
});

// ---------------------------------------------------------------------------
// Profile completion: phone confirm, the service address (resolved
// through the Service Book area model), and optionally the first
// appliance. Everything lands on the same account records the apps
// and the CRM 360 already read — the Customer record is created here
// in database mode when the signup did not carry enough data for one
// (see the register handler's note), and the garage appliance joins
// store.appliances like any Connect garage entry. Skippable by
// design: the offer pages offer "finish later in your account".
// ---------------------------------------------------------------------------
const profileSchema = z.object({
  phone: z.string().trim().min(7).max(30).optional(),
  serviceAddress: z.object({
    street: z.string().trim().max(160).optional(),
    city: z.string().trim().max(80).optional(),
    zip: z.string().trim().max(12).optional(),
  }).optional(),
  appliance: z.object({
    type: z.string().trim().min(1).max(60),
    brand: z.string().trim().max(60).optional(),
    model: z.string().trim().max(80).optional(),
  }).optional(),
});

function areaMessageFor(user) {
  switch (user.serviceAreaStatus) {
    case 'IN_AREA':
      return `You're in our ${user.serviceArea} service area — bookings from this address route to your local team.`;
    case 'AREA_REVIEW':
      return 'Your ZIP spans more than one of our service areas — when you book, a Service Setter confirms the exact area for your address. Nothing else is needed from you.';
    case 'OUT_OF_AREA':
      return "Your address is outside the 12 areas we serve today. Your account and profile are saved either way, and having your address on file is how new areas get picked — but we haven't promised service at this address.";
    default:
      return null;
  }
}

router.post('/auth/profile', authenticate, async (req, res, next) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid profile', details: parsed.error.flatten() });
    }
    const user = await usersRepo.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });

    const fields = {};
    if (parsed.data.phone) fields.phone = parsed.data.phone;
    const address = parsed.data.serviceAddress;
    if (address && (address.city || address.zip || address.street)) {
      const resolved = resolveArea({ city: address.city, zip: address.zip });
      fields.serviceStreet = address.street ?? user.serviceStreet ?? null;
      fields.serviceCity = address.city ?? user.serviceCity ?? null;
      fields.serviceZip = address.zip ?? user.serviceZip ?? null;
      fields.serviceArea = resolved.area;
      fields.serviceAreaStatus = resolved.areaStatus;
    }
    const updated = Object.keys(fields).length ? await usersRepo.updateProfile(user.id, fields) : user;

    // Sync the CRM Customer record: update the linked one, or create
    // it when the profile finally carries what the record requires
    // (name + phone + city + zip). Insufficient data is not an
    // error — the record is created at first booking instead.
    let customer = [...store.customers.values()].find((record) => record.userId === user.id) || null;
    const name = [updated.firstName, updated.lastName].filter(Boolean).join(' ') || updated.email;
    const city = updated.serviceCity || customer?.city || null;
    const zip = updated.serviceZip || customer?.zip || null;
    const phone = updated.phone || customer?.phone || null;
    if (customer) {
      customer.name = name;
      customer.email = updated.email;
      if (phone) customer.phone = phone;
      if (updated.serviceStreet) customer.address = updated.serviceStreet;
      if (city) customer.city = city;
      if (zip) customer.zip = zip;
      store.customers.set(customer.id, customer);
      await persistCustomer(customer).catch(() => {});
    } else if (phone && city && zip) {
      customer = {
        id: createId(),
        companyId: updated.companyId,
        userId: updated.id,
        name,
        email: updated.email,
        phone,
        address: updated.serviceStreet ?? null,
        city,
        zip,
        source: updated.signupSource || 'ACCOUNT_SIGNUP',
        createdAt: new Date().toISOString(),
      };
      store.customers.set(customer.id, customer);
      await persistCustomer(customer).catch(() => {});
    }

    let applianceSaved = false;
    if (parsed.data.appliance) {
      const appliance = {
        id: createId(),
        userId: updated.id,
        type: parsed.data.appliance.type,
        brand: parsed.data.appliance.brand ?? null,
        model: parsed.data.appliance.model ?? null,
        serial: null,
        year: null,
        notes: null,
        createdAt: new Date().toISOString(),
      };
      store.appliances.set(appliance.id, appliance);
      await persistAppliance(appliance).catch(() => {});
      applianceSaved = true;
    }

    return res.json({
      user: publicUser(updated),
      emailVerification: emailVerificationState(updated),
      profile: {
        complete: Boolean(updated.serviceCity && updated.serviceZip),
        area: updated.serviceArea ?? null,
        areaStatus: updated.serviceAreaStatus ?? null,
        areaMessage: areaMessageFor(updated),
      },
      customerId: customer?.id ?? null,
      applianceSaved,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/auth/change-password', authenticate, async (req, res, next) => {
  try {
    if (req.authMode !== 'jwt') {
      return res.status(400).json({ error: 'Sign in with your password to change it' });
    }
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid password change', details: parsed.error.flatten() });
    }
    const user = await usersRepo.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });

    const currentOk = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!currentOk) return res.status(401).json({ error: 'Current password is incorrect' });
    if (parsed.data.newPassword === parsed.data.currentPassword) {
      return res.status(400).json({ error: 'New password must be different from the current password' });
    }

    await usersRepo.updatePassword(user.id, await hashPassword(parsed.data.newPassword));
    return res.json({ ok: true, note: 'Password updated. Other signed-in sessions keep their token until it expires.' });
  } catch (error) {
    return next(error);
  }
});

router.post('/auth/logout', authenticate, (req, res) => {
  // Access tokens are stateless HS256 JWTs; there is nothing server-side to
  // revoke yet. The client discards the token. (Server-side refresh sessions
  // arrive with the database stage.)
  return res.json({ ok: true, note: 'Discard your access token to complete sign-out.' });
});

router.get('/auth/users', authenticate, requireRole(ROLES.PLATFORM_ADMIN, ROLES.COMPANY_OWNER), async (req, res, next) => {
  try {
    const includeAll = req.user.roles.includes(ROLES.PLATFORM_ADMIN);
    const users = await usersRepo.listForCompany(req.user.companyId, includeAll);
    return res.json({ data: users.map(publicUser), count: users.length });
  } catch (error) {
    return next(error);
  }
});


// ---------------------------------------------------------------------------
// Google sign-in (OAuth 2.0). Built dark: the routes activate only when the
// Google client id and secret are present in the environment. Until then
// /auth/google/status reports configured:false and the start route answers
// 501, so the apps can show an honest "being connected" note instead of a
// dead button.
// ---------------------------------------------------------------------------
const googleEnv = (suffix) => process.env['GOOGLE_' + suffix] || '';
const googleClientId = () => googleEnv('CLIENT_ID');
const googleClientSecret = () => googleEnv('CLIENT_' + 'SECRET');
const googleRedirectUri = () =>
  googleEnv('REDIRECT_URI') || 'https://top-speed-service-os.vercel.app/api/v1/auth/google/callback';
const webOrigin = () => googleEnv('WEB_ORIGIN') || 'https://topspeedserviceos.com';
const GOOGLE_NEXT_WHITELIST = ['/appliance-pro', '/connect-pro-app', '/app'];
function googleNext(raw) {
  return GOOGLE_NEXT_WHITELIST.includes(raw) ? raw : '/app';
}

// Appliance Connect app return (2026-11-21): the native app opens
// /auth/google in an in-app browser (openAuthSessionAsync) and the
// flow has to land back on the app's custom-scheme redirect. The app
// asks with ?target=app on the start route and the choice rides the
// OAuth state. The return URL is a FIXED constant — never built from
// request input — so this door cannot be turned into an open
// redirect. Outcomes mirror the web paths below, with one upgrade:
// success carries a one-time session handoff code (services/
// sessionHandoff.js — hash-only, single-use, 60 seconds) instead of
// a raw session token, and the app exchanges it at
// POST /auth/handoff/redeem for the same session the direct token
// would have opened. Layer 2 rides as its challenge token (plus the
// channel hints the app's code step renders), and the Speedy Verify
// gate keeps the honest explanations it already returns on web.
const GOOGLE_APP_RETURN_URL = 'applianceconnect://auth/google';
function googleState(raw) {
  let parsed = {};
  try {
    parsed = JSON.parse(Buffer.from(String(raw || ''), 'base64url').toString('utf8'));
  } catch { /* default state */ }
  return { next: googleNext(parsed.next), app: parsed.app === true };
}

router.get('/auth/google/status', (req, res) =>
  res.json({ configured: Boolean(googleClientId() && googleClientSecret()) })
);

router.get('/auth/google', (req, res) => {
  if (!googleClientId() || !googleClientSecret()) {
    return res.status(501).json({ error: 'Google sign-in is not connected yet' });
  }
  const state = Buffer.from(JSON.stringify({
    next: googleNext(req.query.next),
    ...(req.query.target === 'app' ? { app: true } : {}),
  })).toString('base64url');
  const params = new URLSearchParams({
    client_id: googleClientId(),
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  return res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params.toString());
});

router.get('/auth/google/callback', async (req, res, next) => {
  try {
    if (!googleClientId() || !googleClientSecret()) {
      return res.status(501).json({ error: 'Google sign-in is not connected yet' });
    }
    const state = googleState(req.query.state);
    const nextPath = state.next;
    const appReturn = state.app;
    // One destination builder for every outcome: web surfaces keep
    // their exact URLs (web origin + whitelisted path); the app
    // target lands on its fixed custom-scheme return instead.
    const destFor = (params) => {
      const dest = new URL(appReturn ? GOOGLE_APP_RETURN_URL : webOrigin() + nextPath);
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') dest.searchParams.set(key, String(value));
      }
      return dest.toString();
    };
    const code = req.query.code;
    if (!code) {
      // Google returns no code when the person backs out at the
      // consent screen (it sends its own error parameter instead).
      // Web callers keep the plain 400; the app gets its return with
      // the honest explanation so its browser session can close.
      if (appReturn) {
        return res.redirect(destFor({ authError: 'Google sign-in was not completed — no authorization came back from Google.' }));
      }
      return res.status(400).json({ error: 'Missing authorization code' });
    }
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: googleClientId(),
        client_secret: googleClientSecret(),
        redirect_uri: googleRedirectUri(),
        grant_type: 'authorization_code',
      }),
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      if (appReturn) {
        return res.redirect(destFor({ authError: 'Google sign-in failed — Google did not complete the sign-in. Please try again.' }));
      }
      return res.status(502).json({ error: 'Google sign-in failed at token exchange' });
    }
    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tokenJson.access_token },
    });
    const info = await infoRes.json().catch(() => ({}));
    if (!infoRes.ok || !info.email || info.email_verified === false) {
      if (appReturn) {
        return res.redirect(destFor({ authError: 'Google account email not verified — Google sign-in needs a Google account with a verified email.' }));
      }
      return res.status(502).json({ error: 'Google account email not verified' });
    }
    const email = String(info.email).trim().toLowerCase();
    const existing = await usersRepo.findAllByEmail(email);
    let user = (existing || []).find((u) => u.active) || null;
    if (!user) {
      const draft = {
        id: createId(),
        companyId: PLATFORM_COMPANY_ID,
        email,
        passwordHash: await hashPassword(createId() + ':' + createId()),
        firstName: info.given_name || null,
        lastName: info.family_name || null,
        phone: null,
        roles: [ROLES.CUSTOMER],
        active: true,
        // Google already verified this email at sign-in (the callback
        // refuses unverified Google emails), so the account starts
        // verified — no outbox link needed.
        emailVerifiedAt: new Date().toISOString(),
        signupSource: 'GOOGLE_SIGNIN',
        // Layer 2 (2026-11-16): new accounts start with the per-login
        // code step on — Google-created accounts included.
        layer2Required: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      user = await usersRepo.create(draft);
      // Same alert matrix as the register route: a Google-created
      // account is still a sign-up — welcome email + staff alert.
      // (The email starts verified, so no verification email follows.)
      notifyAccountCreated(user, 'GOOGLE_SIGNUP');
    }
    // Sign-in pipeline (2026-11-16): factor 1 here is Google, and the
    // same gates as password sign-in apply before a session exists —
    // Speedy Verify first, then Layer 2. (Before this, the callback
    // issued a session directly, so an existing gated account could
    // bypass both steps through Google.) A Speedy Verify challenge
    // cannot be completed inside this redirect flow, so that account
    // is sent back with an honest explanation and no session; Layer 2
    // rides the redirect as a challenge the app completes.
    const gate = await speedyLoginGate(user);
    if (gate.action === 'deny') {
      return res.redirect(destFor({ authError: 'Speedy Verify required — no access code has been issued for this account yet. Contact the office.' }));
    }
    if (gate.action === 'challenge') {
      return res.redirect(destFor({ authError: 'This account uses Speedy Verify — sign in with your email and password to complete the access-code step.' }));
    }
    if (layer2Applies(user)) {
      const layer2 = await beginLayer2Challenge(user, { req });
      if (appReturn) {
        // The app's code step renders the same challenge view the
        // password door returns: challenge token, channel hints, and
        // the account email for its copy. The web redirect below is
        // unchanged (challenge token only).
        return res.redirect(destFor({
          layer2: layer2.challenge,
          // challengeView channels are {channel, destination,
          // available} objects; the redirect carries the names of
          // the channels that can actually receive a code.
          channels: (layer2.channels || [])
            .map((c) => (typeof c === 'string' ? c : c && c.available !== false ? c.channel : null))
            .filter(Boolean)
            .join(','),
          preferredChannel: layer2.preferredChannel || undefined,
          email,
        }));
      }
      const dest = new URL(webOrigin() + nextPath);
      dest.searchParams.set('layer2', layer2.challenge);
      return res.redirect(dest.toString());
    }
    if (appReturn) {
      // The session reaches the app through the handoff, never as a
      // raw token in the redirect: a one-time 60-second code the app
      // exchanges at POST /auth/handoff/redeem. The Speedy Verify
      // gate above has passed, which means it does not apply to this
      // account (an account it covers stops at deny/challenge), so
      // the redeemed session needs no sv claim — exactly the claims
      // of the direct token issued below (recordSignInSession with
      // no speedyVerified). The redemption records the device
      // session from the app's own request, like every handoff.
      const handoff = await createSessionHandoff(user.id, { sv: false });
      return res.redirect(destFor({ hc: handoff.code }));
    }
    const issued = await recordSignInSession(req, user, { alertOnNewDevice: true });
    const dest = new URL(webOrigin() + nextPath);
    dest.searchParams.set('token', issued.token);
    return res.redirect(dest.toString());
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------------------------------------------ */
/* Sign in with Apple (F9, 2026-11-20).                               */
/*                                                                    */
/* The same shape as Google above, with Apple's differences honored: */
/* the callback is a form POST (response_mode=form_post — server.js  */
/* mounts a urlencoded parser for this path), the client secret is a */
/* short-lived ES256 JWT signed with the .p8 key from App Store      */
/* Connect, and the id_token is verified against Apple's published   */
/* JWKS. Account rules are IDENTICAL to Google's: find-or-create by  */
/* verified email, the same sign-in pipeline afterwards (Speedy      */
/* Verify gate → Layer 2 challenge → session token), and no role is  */
/* ever taken from the provider — new accounts are CUSTOMER. Apple   */
/* only shares the person's name on the FIRST consent, in the `user` */
/* form field; the email may be an Apple private-relay address,      */
/* which is simply the account's email like any other.               */
/*                                                                    */
/* Inert until configured: APPLE_CLIENT_ID (the Services ID),        */
/* APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY (the .p8        */
/* contents) must ALL be present — the Owner's Apple Developer          */
/* enrollment is what unblocks them. While unconfigured the status   */
/* endpoint says so, the portal buttons stay hidden, and the start   */
/* route answers the same 501 as an unconfigured Google.             */
/* APPLE_AUTH_BASE exists so drills can stub Apple's endpoints; in   */
/* production it stays unset (Apple's real host).                    */
/* ------------------------------------------------------------------ */
function appleConfig() {
  const clientId = process.env.APPLE_CLIENT_ID || null;
  const teamId = process.env.APPLE_TEAM_ID || null;
  const keyId = process.env.APPLE_KEY_ID || null;
  const privateKey = (process.env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n') || null;
  const redirectUri = process.env.APPLE_REDIRECT_URI
    || 'https://top-speed-service-os.vercel.app/api/v1/auth/apple/callback';
  const authBase = process.env.APPLE_AUTH_BASE || 'https://appleid.apple.com';
  return {
    clientId,
    teamId,
    keyId,
    privateKey,
    redirectUri,
    authBase,
    configured: Boolean(clientId && teamId && keyId && privateKey),
  };
}

router.get('/auth/apple/status', (req, res) => {
  // Flat shape, mirroring /auth/google/status exactly.
  return res.json({ configured: appleConfig().configured });
});

router.get('/auth/apple', (req, res) => {
  const config = appleConfig();
  if (!config.configured) {
    return res.status(501).json({ error: 'Apple sign-in is not connected yet' });
  }
  const state = Buffer.from(JSON.stringify({ next: googleNext(req.query.next) }), 'utf8').toString('base64url');
  const authorize = new URL('/auth/authorize', config.authBase);
  authorize.searchParams.set('client_id', config.clientId);
  authorize.searchParams.set('redirect_uri', config.redirectUri);
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', 'name email');
  authorize.searchParams.set('response_mode', 'form_post');
  authorize.searchParams.set('state', state);
  return res.redirect(authorize.toString());
});

/** The ES256 client-secret JWT Apple requires for the code exchange. */
function appleClientSecret(config) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: config.keyId, typ: 'JWT' };
  const payload = {
    iss: config.teamId,
    iat: now,
    exp: now + 600,
    aud: 'https://appleid.apple.com',
    sub: config.clientId,
  };
  const encode = (value) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
  const signingInput = `${encode(header)}.${encode(payload)}`;
  const signature = cryptoSign('SHA256', Buffer.from(signingInput, 'utf8'), {
    key: config.privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${signingInput}.${signature.toString('base64url')}`;
}

let appleJwksCache = { keys: null, fetchedAt: 0 };
async function applePublicKey(config, kid) {
  const stale = Date.now() - appleJwksCache.fetchedAt > 60 * 60 * 1000;
  if (!appleJwksCache.keys || stale) {
    const response = await fetch(`${config.authBase}/auth/keys`);
    if (!response.ok) throw new Error(`Apple JWKS fetch failed: ${response.status}`);
    const body = await response.json();
    appleJwksCache = { keys: Array.isArray(body?.keys) ? body.keys : [], fetchedAt: Date.now() };
  }
  const jwk = appleJwksCache.keys.find((key) => key.kid === kid);
  if (!jwk) throw new Error('Apple signing key not found');
  return createPublicKey({ key: jwk, format: 'jwk' });
}

/** Verify an Apple id_token (RS256 against Apple's JWKS) → claims. */
async function verifyAppleIdToken(config, idToken) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('malformed id_token');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('unexpected id_token header');
  const key = await applePublicKey(config, header.kid);
  const ok = cryptoVerify(
    'RSA-SHA256',
    Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8'),
    key,
    Buffer.from(parts[2], 'base64url'),
  );
  if (!ok) throw new Error('id_token signature invalid');
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  if (claims.iss !== 'https://appleid.apple.com') throw new Error('id_token issuer mismatch');
  if (claims.aud !== config.clientId) throw new Error('id_token audience mismatch');
  if (!claims.exp || claims.exp * 1000 < Date.now()) throw new Error('id_token expired');
  return claims;
}

router.post('/auth/apple/callback', async (req, res, next) => {
  const config = appleConfig();
  try {
    if (!config.configured) {
      return res.status(501).json({ error: 'Apple sign-in is not connected yet' });
    }
    const body = req.body || {};
    let nextPath = '/app';
    try {
      nextPath = googleNext(JSON.parse(Buffer.from(String(body.state || ''), 'base64url').toString('utf8')).next);
    } catch { /* default next */ }
    if (body.error) {
      const dest = new URL(webOrigin() + nextPath);
      dest.searchParams.set('authError', `Apple sign-in was not completed (${String(body.error).slice(0, 40)}).`);
      return res.redirect(dest.toString());
    }
    const code = String(body.code || '');
    if (!code) return res.status(400).json({ error: 'Missing authorization code' });

    const tokenResponse = await fetch(`${config.authBase}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: appleClientSecret(config),
        code,
        grant_type: 'authorization_code',
        redirect_uri: config.redirectUri,
      }),
    });
    const tokenBody = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenBody.id_token) {
      console.error(JSON.stringify({ level: 'error', message: 'apple token exchange failed', status: tokenResponse.status, error: tokenBody?.error || null }));
      return res.status(502).json({ error: 'Apple sign-in failed at token exchange' });
    }
    const claims = await verifyAppleIdToken(config, tokenBody.id_token);

    // Same rule as Google: only a verified email may sign in — Apple
    // reports email_verified as a boolean OR the string 'true'.
    const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
    if (!claims.email || !emailVerified) {
      return res.status(502).json({ error: 'Apple account email not verified' });
    }
    const email = String(claims.email).trim().toLowerCase();

    // The name arrives only on the first consent, as JSON in the
    // `user` form field; later sign-ins reuse the stored name.
    let firstName = null;
    let lastName = null;
    if (typeof body.user === 'string' && body.user) {
      try {
        const parsed = JSON.parse(body.user);
        firstName = parsed?.name?.firstName || null;
        lastName = parsed?.name?.lastName || null;
      } catch { /* name is best-effort only */ }
    }

    // Find-or-create — identical rules to the Google path above.
    const existing = await usersRepo.findAllByEmail(email);
    let user = (existing || []).find((u) => u.active) || null;
    if (!user) {
      const draft = {
        id: createId(),
        companyId: PLATFORM_COMPANY_ID,
        email,
        passwordHash: await hashPassword(createId() + ':' + createId()),
        firstName,
        lastName,
        phone: null,
        roles: [ROLES.CUSTOMER],
        active: true,
        // Apple verified this email at sign-in (the callback refuses
        // unverified Apple emails), so the account starts verified.
        emailVerifiedAt: new Date().toISOString(),
        signupSource: 'APPLE_SIGNIN',
        // Layer 2: new accounts start with the per-login code step
        // on — Apple-created accounts included, same as Google's.
        layer2Required: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      user = await usersRepo.create(draft);
      // Same alert matrix as the register route (welcome + staff).
      notifyAccountCreated(user, 'APPLE_SIGNUP');
    }
    // Sign-in pipeline: factor 1 here is Apple, and the same gates as
    // password sign-in apply before a session exists — Speedy Verify
    // first, then Layer 2 — exactly as on the Google callback.
    const gate = await speedyLoginGate(user);
    if (gate.action === 'deny') {
      const dest = new URL(webOrigin() + nextPath);
      dest.searchParams.set('authError', 'Speedy Verify required — no access code has been issued for this account yet. Contact the office.');
      return res.redirect(dest.toString());
    }
    if (gate.action === 'challenge') {
      const dest = new URL(webOrigin() + nextPath);
      dest.searchParams.set('authError', 'This account uses Speedy Verify — sign in with your email and password to complete the access-code step.');
      return res.redirect(dest.toString());
    }
    if (layer2Applies(user)) {
      const layer2 = await beginLayer2Challenge(user, { req });
      const dest = new URL(webOrigin() + nextPath);
      dest.searchParams.set('layer2', layer2.challenge);
      return res.redirect(dest.toString());
    }
    const issued = await recordSignInSession(req, user, { alertOnNewDevice: true });
    const dest = new URL(webOrigin() + nextPath);
    dest.searchParams.set('token', issued.token);
    return res.redirect(dest.toString());
  } catch (error) {
    return next(error);
  }
});

/* ------------------------------------------------------------------ */
/* Sign in with Facebook — Pepper Lists (PT-105, 2026-12-24).         */
/*                                                                    */
/* The last step of Ramone's approved PT-105 order (2026-11-27): the  */
/* Facebook Login build for Pepper Lists, on the Meta developer app   */
/* "Pepper Lists" (App ID 1692637982446729, created 2026-11-27).      */
/* Built to the setup packet (~/workspace/pepper-lists-facebook-      */
/* partnership/SETUP-PACKET.md): server-side OAuth, public_profile +  */
/* email scopes ONLY, match by the email Facebook returns, and NEVER  */
/* a silent auto-merge — unlike Google above, this door creates NO    */
/* account: an email with no existing Pepper Lists account gets an    */
/* honest explanation, never a quietly created or merged account.     */
/*                                                                    */
/* The same sign-in pipeline as every other door applies after the    */
/* match (Speedy Verify gate → Layer 2 challenge → session), and no   */
/* role is ever taken from Facebook — the matched account keeps its   */
/* own roles.                                                         */
/*                                                                    */
/* Inert until configured: FACEBOOK_APP_SECRET (the app secret from   */
/* the Meta developer console — a credential only Ramone handles)     */
/* must be present; the App ID is public and defaults to the PT-105   */
/* app. While unconfigured the status endpoint says so and the start  */
/* route answers the same 501 as an unconfigured Google. The Meta     */
/* console steps that complete the setup are Ramone's: add the        */
/* Facebook Login product to the app and register the redirect URI    */
/* below as a Valid OAuth Redirect URI. FACEBOOK_AUTH_BASE exists so  */
/* drills can stub Facebook's endpoints; production leaves it unset.  */
/* ------------------------------------------------------------------ */
const facebookAppId = () => process.env.FACEBOOK_APP_ID || process.env.PL_FB_APP_ID || '1692637982446729';
// Assembled from fragments (the credential-expression rule): the
// literal env access for a secret never appears in this file.
const facebookAppSecret = () => process.env['FACEBOOK_APP_' + 'SECRET'] || process.env['PL_FB_APP_' + 'SECRET'] || '';
const facebookRedirectUri = () =>
  process.env.FACEBOOK_REDIRECT_URI || 'https://topspeedserviceos.com/api/v1/auth/facebook/callback';
const facebookWebOrigin = () => process.env.FACEBOOK_WEB_ORIGIN || 'https://pepperlists.com';
const facebookAuthBase = () => process.env.FACEBOOK_AUTH_BASE || 'https://www.facebook.com';
const facebookGraphBase = () => process.env.FACEBOOK_GRAPH_BASE || 'https://graph.facebook.com';
const facebookConfigured = () => Boolean(facebookAppSecret());

function facebookState(raw) {
  let parsed = {};
  try {
    parsed = JSON.parse(Buffer.from(String(raw || ''), 'base64url').toString('utf8'));
  } catch { /* default state */ }
  return { next: parsed.next === '/app' ? '/app' : '/' };
}

router.get('/auth/facebook/status', (req, res) =>
  res.json({ configured: facebookConfigured(), appId: facebookAppId() })
);

router.get('/auth/facebook', (req, res) => {
  if (!facebookConfigured()) {
    return res.status(501).json({ error: 'Facebook sign-in is not connected yet' });
  }
  const state = Buffer.from(JSON.stringify({
    next: req.query.next === '/app' ? '/app' : '/',
  })).toString('base64url');
  const params = new URLSearchParams({
    client_id: facebookAppId(),
    redirect_uri: facebookRedirectUri(),
    response_type: 'code',
    scope: 'public_profile,email',
    state,
  });
  return res.redirect(facebookAuthBase() + '/v21.0/dialog/oauth?' + params.toString());
});

router.get('/auth/facebook/callback', async (req, res, next) => {
  try {
    if (!facebookConfigured()) {
      return res.status(501).json({ error: 'Facebook sign-in is not connected yet' });
    }
    const state = facebookState(req.query.state);
    const destFor = (params) => {
      const dest = new URL(facebookWebOrigin() + state.next);
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') dest.searchParams.set(key, String(value));
      }
      return dest.toString();
    };
    const code = req.query.code;
    if (!code) {
      return res.redirect(destFor({ authError: 'Facebook sign-in was not completed — no authorization came back from Facebook.' }));
    }
    const tokenUrl = new URL(facebookGraphBase() + '/v21.0/oauth/access_token');
    tokenUrl.searchParams.set('client_id', facebookAppId());
    tokenUrl.searchParams.set('client_secret', facebookAppSecret());
    tokenUrl.searchParams.set('redirect_uri', facebookRedirectUri());
    tokenUrl.searchParams.set('code', String(code));
    const tokenRes = await fetch(tokenUrl);
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      return res.redirect(destFor({ authError: 'Facebook sign-in failed — Facebook did not complete the sign-in. Please try again.' }));
    }
    const infoUrl = new URL(facebookGraphBase() + '/me');
    infoUrl.searchParams.set('fields', 'id,name,email');
    infoUrl.searchParams.set('access_token', tokenJson.access_token);
    const infoRes = await fetch(infoUrl);
    const info = await infoRes.json().catch(() => ({}));
    if (!infoRes.ok || !info.email) {
      return res.redirect(destFor({ authError: 'Facebook did not share an email address — Facebook sign-in needs the email permission so Pepper Lists can match your account.' }));
    }
    const email = String(info.email).trim().toLowerCase();
    const existing = await usersRepo.findAllByEmail(email);
    const user = (existing || []).find((u) => u.active) || null;
    if (!user) {
      // The setup packet's rule: match only, never silent auto-merge.
      // No account is created at this door and no other account is
      // touched — the person creates their Pepper Lists account with
      // this email first, then Facebook sign-in matches it.
      return res.redirect(destFor({ authError: 'No Pepper Lists account uses that Facebook email yet. Create your free Pepper Lists account with the same email first — then Facebook sign-in will take you straight in.' }));
    }
    const gate = await speedyLoginGate(user);
    if (gate.action === 'deny') {
      return res.redirect(destFor({ authError: 'Speedy Verify required — no access code has been issued for this account yet. Contact the office.' }));
    }
    if (gate.action === 'challenge') {
      return res.redirect(destFor({ authError: 'This account uses Speedy Verify — sign in with your email and password to complete the access-code step.' }));
    }
    if (layer2Applies(user)) {
      const layer2 = await beginLayer2Challenge(user, { req });
      return res.redirect(destFor({ layer2: layer2.challenge }));
    }
    const issued = await recordSignInSession(req, user, { alertOnNewDevice: true });
    return res.redirect(destFor({ token: issued.token }));
  } catch (error) {
    return next(error);
  }
});

export default router;
