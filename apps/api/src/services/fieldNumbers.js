/**
 * Pro Tech workforce registry — field numbers & divisions (PT-259,
 * 2026-12-01, from the Enterprise Workforce Blueprint the Owner approved).
 *
 * The blueprint's identity rules, implemented against the real Service OS:
 *  - Permanent UUIDs and the existing employeeNumber are NEVER replaced;
 *    the field number is added alongside them.
 *  - Divisions: TSF (residential employees), NP (residential contractors),
 *    APF (commercial employees), CNP (commercial contractors).
 *  - Field numbers: <PREFIX>-FL-<TERRITORY>-<6-digit serial>, issued from a
 *    transactional counter so a serial is never duplicated or reused.
 *    Provider companies carry the NPP prefix; individuals carry their
 *    division prefix (office tracks SS/SD/... are issued the same way).
 *  - Dispatch eligibility by segment is data for the matcher: ranking
 *    stays sort-only per the Owner's 2026-11-30 abolition of the pass bar —
 *    nothing in this module gates an assignment.
 */

import { db, DATABASE_ENABLED } from '../db/client.js';

export const DIVISIONS = ['TSF', 'NP', 'APF', 'CNP'];
export const TERRITORIES = ['BRO', 'MIA', 'PBC', 'STL', 'BRE'];
export const DEFAULT_TERRITORY = 'BRO';
export const STATE_CODE = 'FL';

export function formatFieldNumber(prefix, territory, serial) {
  const t = TERRITORIES.includes(territory) ? territory : DEFAULT_TERRITORY;
  return `${prefix}-${STATE_CODE}-${t}-${String(serial).padStart(6, '0')}`;
}

/**
 * Issue the next field number for a prefix + territory, inside a
 * transaction (counter row is created on first use). Returns the
 * formatted number, or null when the database is not enabled.
 */
export async function nextFieldNumber(prefix, territory = DEFAULT_TERRITORY) {
  if (!DATABASE_ENABLED) return null;
  const prisma = db();
  const t = TERRITORIES.includes(territory) ? territory : DEFAULT_TERRITORY;
  const counter = await prisma.$transaction(async (tx) => {
    await tx.fieldNumberCounter.upsert({
      where: { prefix_territory: { prefix, territory: t } },
      create: { prefix, territory: t, lastSerial: 0 },
      update: {},
    });
    return tx.fieldNumberCounter.update({
      where: { prefix_territory: { prefix, territory: t } },
      data: { lastSerial: { increment: 1 } },
    });
  });
  return formatFieldNumber(prefix, t, counter.lastSerial);
}

/**
 * The division a provider record belongs to, derived ONLY from facts the
 * record already carries: Top Speed's own crew (companyCrew, or the
 * INTERNAL_TEAM type) are TSF residential employees; network businesses
 * and independent providers are NP residential contractors. Commercial
 * divisions (APF/CNP) are assigned at commercial issuance — never guessed
 * here.
 */
export function deriveProviderDivision(provider) {
  if (!provider) return null;
  if (provider.companyCrew || provider.type === 'INTERNAL_TEAM') return 'TSF';
  if (provider.type === 'NETWORK_BUSINESS' || provider.type === 'INDEPENDENT_PROVIDER') return 'NP';
  return null;
}

/** Divisions eligible for a booking segment (blueprint §02/§05). */
export function eligibleDivisionsForSegment(segment) {
  if (segment === 'COMMERCIAL') return ['APF', 'CNP'];
  return ['TSF', 'NP'];
}

/**
 * One-time, idempotent backfill: every provider without a division gets
 * its derived division, and every provider without a field number gets
 * its NPP company number. Staff/tech users who carry an employeeNumber
 * (employees — the field team) get division TSF and a TSF field number;
 * their employeeNumber is left untouched. Returns what was done.
 */
export async function backfillWorkforceRegistry() {
  if (!DATABASE_ENABLED) return { skipped: 'database-not-enabled' };
  const prisma = db();
  const out = { providersDivision: 0, providersNumbered: 0, usersDivision: 0, usersNumbered: 0 };

  const providers = await prisma.provider.findMany({
    where: { OR: [{ division: null }, { fieldNumber: null }] },
    select: { id: true, type: true, companyCrew: true, division: true, fieldNumber: true, territory: true },
  });
  for (const p of providers) {
    const data = {};
    if (!p.division) {
      const d = deriveProviderDivision(p);
      if (d) { data.division = d; out.providersDivision += 1; }
    }
    if (!p.fieldNumber) {
      data.fieldNumber = await nextFieldNumber('NPP', p.territory || DEFAULT_TERRITORY);
      if (data.fieldNumber) out.providersNumbered += 1;
    }
    if (Object.keys(data).length) {
      await prisma.provider.update({ where: { id: p.id }, data });
    }
  }

  const users = await prisma.user.findMany({
    where: {
      employeeNumber: { not: null },
      OR: [{ division: null }, { fieldNumber: null }],
      roles: { hasSome: ['TECHNICIAN', 'PROVIDER_TECH'] },
    },
    select: { id: true, division: true, fieldNumber: true },
  });
  for (const u of users) {
    const data = {};
    if (!u.division) { data.division = 'TSF'; out.usersDivision += 1; }
    if (!u.fieldNumber) {
      data.fieldNumber = await nextFieldNumber('TSF', DEFAULT_TERRITORY);
      if (data.fieldNumber) out.usersNumbered += 1;
    }
    if (Object.keys(data).length) {
      await prisma.user.update({ where: { id: u.id }, data });
    }
  }

  return out;
}
