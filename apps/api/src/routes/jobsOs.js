// Top Speed Jobs OS — apply intake + staff pipeline
// (the Owner, 2026-12-11: actual apply link + full web form + submission
// system back to Top Speed Jobs OS).
//
// Public door:
//   GET  /jobs/apply-token  -> { data: { token } }
//   POST /jobs/apply        -> 201 { data: { reference } }
// Staff door (per-route gate only — shared /api/v1 prefix, never an
// unscoped router.use auth wall; AGENTS.md 2026-11-17 trap):
//   GET   /jobs-os/applications            -> { data: { applications } }
//   GET   /jobs-os/applications/:id        -> { data: { application } }
//   PATCH /jobs-os/applications/:id/status { status, note }
//
// Intake Shield discipline (same as POST /creator/signup, P-98 pattern):
// honeypot field `website` (web-leg contract; the flagship-wide
// `companyWebsite` is honoured too) and the form-timing token from
// GET /jobs/apply-token (services/intakeShield issueFormToken /
// evaluateFormShield, the GET /auth/form-token mechanism). A tripped
// honeypot or a shield discard answers the SAME 201 { reference }
// shape a real application gets, persists NOTHING, and queues NO
// notification. A missing token is scored, never hard-blocked.
//
// Honesty rules: licenseDocs is the applicant's CLAIM as typed — it is
// stored and labelled as a claim, never presented as verified.
// Florida city check is SOFT: a stated city matching the 65 published
// cities is flagged floridaPublishedCity, anything else is still
// accepted and flagged — never rejected on city alone.
// Notification: office only, via notifyStaffAlert (staff email + SMS
// to the business, management report twin). notifySubmission is
// deliberately NOT used — it messages the submitter, and no applicant
// messaging is authorized for this door.
//
// Storage: dedicated JobApplication model (no existing model fits —
// the generic-record tables EverywhereRecord/Care360Record require
// partner/account FKs; abusing them would corrupt their registries).
// Migration 20261211220000_jobs_os_applications must land before/with
// this route; apps/api/vercel.json build runs `prisma migrate deploy`.
// If the generated client has no jobApplication delegate (route
// deployed ahead of the migration), the door answers an honest 503 —
// never a fake 201 that loses an application. Skeleton mode (no
// DATABASE_URL) uses a per-process Map, the repo's fallback pattern.
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { normalizePublishedCityName } from '../config/serviceAreas.js';
import { DATABASE_ENABLED, db } from '../db/client.js';
import { appendEvent, createId } from '../data/store.js';
import { intakeRateLimit } from '../middleware/intakeShield.js';
import {
  INVALID_PHONE_MESSAGE,
  evaluateFormShield,
  honeypotTripped,
  issueFormToken,
  validateNanpPhone,
} from '../services/intakeShield.js';
import { notifyStaffAlert } from '../services/notifications.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

export const JOB_APPLICATION_STATUSES = [
  'NEW',
  'REVIEWING',
  'CONTACTED',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'ONBOARDING',
  'REJECTED',
  'WITHDRAWN',
];

// Lowercase / earlier-pipeline aliases a console might send, mapped
// onto the canonical pipeline above. Unknown values are a 400.
const STATUS_ALIASES = {
  new: 'NEW',
  review: 'REVIEWING',
  reviewing: 'REVIEWING',
  contacted: 'CONTACTED',
  interview: 'INTERVIEW',
  offer: 'OFFER',
  hired: 'HIRED',
  onboarding: 'ONBOARDING',
  rejected: 'REJECTED',
  withdrawn: 'WITHDRAWN',
};

export function normalizeJobStatus(raw) {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase();
  if (JOB_APPLICATION_STATUSES.includes(upper)) return upper;
  return STATUS_ALIASES[raw.trim().toLowerCase()] || null;
}

function createJobReference() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(6);
  let suffix = '';
  for (const byte of bytes) suffix += alphabet[byte % alphabet.length];
  return `JOB-${suffix}`;
}

// --- Storage -------------------------------------------------------------
// Skeleton-mode fallback only (no DATABASE_URL): per-process, exactly
// like the store.js maps. Production always runs on the database.
const memoryApplications = new Map();

function jobApplicationDelegate() {
  if (!DATABASE_ENABLED) return null;
  const prisma = db();
  return prisma && prisma.jobApplication ? prisma.jobApplication : undefined;
}

// Returns false when the database is enabled but the model/migration
// has not landed yet — the caller answers 503 instead of losing data.
function storageReady(res) {
  if (DATABASE_ENABLED && jobApplicationDelegate() === undefined) {
    res.status(503).json({
      error: 'Jobs OS applications are not provisioned yet — please call us at 844-460-7038.',
      code: 'JOBS_OS_NOT_PROVISIONED',
    });
    return false;
  }
  return true;
}

async function createApplication(record) {
  const delegate = jobApplicationDelegate();
  if (!delegate) {
    memoryApplications.set(record.id, record);
    return record;
  }
  // Reference is unique; a collision retries with a fresh reference
  // rather than failing the applicant.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await delegate.create({ data: record });
    } catch (error) {
      if (error?.code === 'P2002' && attempt < 2) {
        record = { ...record, reference: createJobReference() };
        continue;
      }
      throw error;
    }
  }
  return record;
}

async function listApplications({ status, department, q, limit, offset }) {
  const delegate = jobApplicationDelegate();
  if (!delegate) {
    let rows = [...memoryApplications.values()];
    if (status) rows = rows.filter((r) => r.status === status);
    if (department) rows = rows.filter((r) => r.department === department);
    if (q) {
      const needle = q.toLowerCase();
      rows = rows.filter((r) =>
        [r.name, r.email, r.phone, r.reference, r.roleTitle, r.city]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)));
    }
    rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return { rows: rows.slice(offset, offset + limit), total: rows.length };
  }
  const where = {};
  if (status) where.status = status;
  if (department) where.department = department;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q } },
      { reference: { contains: q, mode: 'insensitive' } },
      { roleTitle: { contains: q, mode: 'insensitive' } },
      { city: { contains: q, mode: 'insensitive' } },
    ];
  }
  const [rows, total] = await Promise.all([
    delegate.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip: offset }),
    delegate.count({ where }),
  ]);
  return { rows, total };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findApplication(idOrReference) {
  const delegate = jobApplicationDelegate();
  if (!delegate) {
    return (
      memoryApplications.get(idOrReference) ||
      [...memoryApplications.values()].find((r) => r.reference === idOrReference) ||
      null
    );
  }
  if (UUID_RE.test(idOrReference)) {
    const byId = await delegate.findUnique({ where: { id: idOrReference } });
    if (byId) return byId;
  }
  return delegate.findUnique({ where: { reference: idOrReference } });
}

async function updateApplicationStatus(application, status, historyEntry) {
  const statusHistory = [...(Array.isArray(application.statusHistory) ? application.statusHistory : []), historyEntry];
  const delegate = jobApplicationDelegate();
  if (!delegate) {
    const updated = { ...application, status, statusHistory, updatedAt: new Date().toISOString() };
    memoryApplications.set(application.id, updated);
    return updated;
  }
  return delegate.update({
    where: { id: application.id },
    data: { status, statusHistory },
  });
}

function publicApplication(row) {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    status: row.status,
    name: row.name,
    phone: row.phone,
    email: row.email,
    role: row.role,
    roleTitle: row.roleTitle,
    department: row.department,
    departmentName: row.departmentName,
    experience: row.experience,
    // Applicant's own claim as typed — NOT verified by Top Speed.
    licenseDocs: row.licenseDocs,
    licenseClaimVerified: false,
    availability: row.availability,
    city: row.city,
    floridaPublishedCity: row.floridaPublishedCity === true,
    message: row.message,
    consent: row.consent === true,
    source: row.source || null,
    statusHistory: Array.isArray(row.statusHistory) ? row.statusHistory : [],
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
  };
}

// --- Public door ---------------------------------------------------------

router.get('/jobs/apply-token', (req, res) => {
  // Same signed form-timing token as GET /auth/form-token; null when
  // no signing secret is configured (the shield then scores it as a
  // missing token — fail-soft, never a broken form).
  return res.json({ data: { token: issueFormToken() } });
});

const applySchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.string().trim().min(1).max(80),
  roleTitle: z.string().trim().min(1).max(160).optional(),
  department: z.string().trim().min(1).max(80),
  departmentName: z.string().trim().min(1).max(160).optional(),
  // Free text ("6 years residential, Samsung/LG") or a bare year count.
  experience: z.union([z.string().trim().min(1).max(2000), z.number().min(0).max(70)]),
  // The applicant's license/certification CLAIM: text, a list of
  // claimed documents, or a plain yes/no answer. Stored verbatim as a
  // claim; verification is an office step, never implied here.
  licenseDocs: z.union([
    z.string().trim().min(1).max(2000),
    z.array(z.string().trim().min(1).max(300)).min(1).max(20),
    z.boolean(),
  ]),
  availability: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(4000),
  consent: z.literal(true),
  source: z.string().trim().max(120).optional(),
  // Shield fields ride along; validated by the shield, not the schema.
  website: z.unknown().optional(),
  companyWebsite: z.unknown().optional(),
  formToken: z.unknown().optional(),
  turnstileToken: z.unknown().optional(),
});

function licenseDocsText(value) {
  if (Array.isArray(value)) return value.join('; ');
  if (typeof value === 'boolean') return value ? 'Yes — claims license/certification documents' : 'No license/certification claimed';
  return String(value);
}

router.post('/jobs/apply', intakeRateLimit('jobsApply'), async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    // Honeypot first (web-leg field `website`, flagship `companyWebsite`):
    // a bot gets the same 201 { reference } shape, nothing persists,
    // no notification queues.
    const honeypot =
      (typeof body.website === 'string' && body.website.trim().length > 0) ||
      honeypotTripped(body);
    if (honeypot) {
      return res.status(201).json({ data: { reference: createJobReference() } });
    }

    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please complete every required field, including consent to be contacted about this application.',
        code: 'INVALID_APPLICATION',
        details: parsed.error.flatten(),
      });
    }
    const data = parsed.data;

    const phoneCheck = validateNanpPhone(data.phone);
    if (!phoneCheck.ok) {
      return res.status(400).json({ error: INVALID_PHONE_MESSAGE, code: 'INVALID_PHONE' });
    }

    // Form-timing token + gibberish + Turnstile scoring, identical
    // precedence to the other public doors. Discard = ghost 201.
    const shieldVerdict = await evaluateFormShield(body, {
      names: [data.name],
      email: data.email,
      ip: req.ip,
      door: 'jobs-apply',
    });
    if (shieldVerdict.discard) {
      return res.status(201).json({ data: { reference: createJobReference() } });
    }

    if (!storageReady(res)) return undefined;

    const publishedCity = normalizePublishedCityName(data.city);
    const now = new Date().toISOString();
    const record = {
      id: createId(),
      reference: createJobReference(),
      status: 'NEW',
      name: data.name,
      phone: data.phone,
      email: data.email,
      role: data.role,
      roleTitle: data.roleTitle || data.role,
      department: data.department,
      departmentName: data.departmentName || data.department,
      experience: String(data.experience),
      licenseDocs: licenseDocsText(data.licenseDocs),
      availability: data.availability,
      city: data.city,
      // Soft Florida check: flagged, never a rejection ground.
      floridaPublishedCity: Boolean(publishedCity),
      message: data.message,
      consent: true,
      source: data.source || 'jobs-apply',
      statusHistory: [{ status: 'NEW', at: now, by: 'applicant', note: null }],
      createdAt: now,
      updatedAt: now,
    };
    const saved = await createApplication(record);

    await appendEvent('JOB_APPLICATION_RECEIVED', {
      source: 'jobs-apply',
      actor: saved.email,
      entityType: 'JOB_APPLICATION',
      entityId: saved.id,
      referenceCode: saved.reference,
      details: {
        role: saved.role,
        roleTitle: saved.roleTitle,
        department: saved.department,
        city: saved.city,
        floridaPublishedCity: saved.floridaPublishedCity,
      },
    }).catch(() => {});

    // Office notification ONLY (staff email + SMS + management report
    // via the approved helper). The applicant is never messaged.
    try {
      notifyStaffAlert({
        kind: 'JOB_APPLICATION',
        kindLabel: 'job application',
        reference: saved.reference,
        submitterName: saved.name,
        city: saved.city,
        lines: [
          `Role: ${saved.roleTitle} (${saved.departmentName})`,
          `Phone: ${saved.phone}`,
          `Email: ${saved.email}`,
          `Experience: ${saved.experience}`,
          `License claim (unverified): ${saved.licenseDocs}`,
          `Availability: ${saved.availability}`,
          saved.floridaPublishedCity
            ? 'City: published Florida service city'
            : 'City: outside the 65 published cities (accepted, flagged)',
        ],
        consolePath: '/jobs-os',
        source: 'jobs-apply',
        eventKeyBase: `submission:${saved.reference}`,
        reportDetail: {
          applicationId: saved.id,
          role: saved.role,
          department: saved.department,
        },
      });
    } catch (error) {
      console.error(JSON.stringify({
        level: 'error',
        message: 'job application staff alert failed',
        reference: saved.reference,
        error: String(error?.message || error),
      }));
    }

    return res.status(201).json({ data: { reference: saved.reference } });
  } catch (error) {
    return next(error);
  }
});

// --- Staff pipeline ------------------------------------------------------

router.get('/jobs-os/applications', ...staffGate, async (req, res, next) => {
  try {
    if (!storageReady(res)) return undefined;
    const status = req.query.status ? normalizeJobStatus(String(req.query.status)) : null;
    if (req.query.status && !status) {
      return res.status(400).json({ error: 'Unknown status', code: 'INVALID_STATUS', statuses: JOB_APPLICATION_STATUSES });
    }
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const { rows, total } = await listApplications({
      status,
      department: req.query.department ? String(req.query.department) : null,
      q: req.query.q ? String(req.query.q).slice(0, 120) : null,
      limit,
      offset,
    });
    return res.json({
      data: {
        applications: rows.map(publicApplication),
        total,
        statuses: JOB_APPLICATION_STATUSES,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/jobs-os/applications/:id', ...staffGate, async (req, res, next) => {
  try {
    if (!storageReady(res)) return undefined;
    const application = await findApplication(String(req.params.id));
    if (!application) return res.status(404).json({ error: 'Application not found' });
    return res.json({ data: { application: publicApplication(application) } });
  } catch (error) {
    return next(error);
  }
});

const statusSchema = z.object({
  status: z.string().trim().min(1).max(40),
  note: z.string().trim().max(1000).optional(),
});

router.patch('/jobs-os/applications/:id/status', ...staffGate, async (req, res, next) => {
  try {
    if (!storageReady(res)) return undefined;
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'A status is required', code: 'INVALID_STATUS', statuses: JOB_APPLICATION_STATUSES });
    }
    const status = normalizeJobStatus(parsed.data.status);
    if (!status) {
      return res.status(400).json({ error: 'Unknown status', code: 'INVALID_STATUS', statuses: JOB_APPLICATION_STATUSES });
    }
    const application = await findApplication(String(req.params.id));
    if (!application) return res.status(404).json({ error: 'Application not found' });

    const historyEntry = {
      status,
      at: new Date().toISOString(),
      // req.user.roles is an ARRAY (session shape); identity from the
      // token claims only — no display name rides the session.
      by: req.user?.email || req.user?.id || 'staff',
      byId: req.user?.id || null,
      note: parsed.data.note || null,
    };
    const updated = await updateApplicationStatus(application, status, historyEntry);

    await appendEvent('JOB_APPLICATION_STATUS_CHANGED', {
      source: 'jobs-os',
      actor: historyEntry.by,
      entityType: 'JOB_APPLICATION',
      entityId: updated.id,
      referenceCode: updated.reference,
      details: { from: application.status, to: status, note: historyEntry.note },
    }).catch(() => {});

    return res.json({ data: { application: publicApplication(updated) } });
  } catch (error) {
    return next(error);
  }
});

export default router;
