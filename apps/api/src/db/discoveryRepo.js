import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Discovery OS repository (PT-384, 2026-12-08). Same dual-mode
 * discipline as flyRepo / sensorRepo: Prisma when DATABASE_URL is
 * set, an in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - requestRef values are generated here ('DSC-' + 6 uppercase
 *    alnum) and are unique;
 *  - a request row carries the service id + name, the ZIP, the
 *    consent boolean, the status and the recording actor — and
 *    NOTHING ELSE about the requester. The Codex 1 prototype
 *    validates the demo contact and discards it (its requests are
 *    ephemeral and "contact is not retained"); this port preserves
 *    that exactly: there is no contact column, in either mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

const REF_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeRef(prefix) {
  const bytes = randomBytes(6);
  let out = prefix;
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function requestFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    requestRef: row.requestRef,
    serviceId: row.serviceId,
    serviceName: row.serviceName,
    zip: row.zip,
    consent: row.consent === true,
    status: row.status,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createRequest(data) {
    const row = await db().discoveryRequest.create({
      data: {
        requestRef: makeRef('DSC-'),
        serviceId: data.serviceId,
        serviceName: data.serviceName,
        zip: data.zip,
        consent: data.consent === true,
        status: 'PENDING_REVIEW',
        createdById: data.createdById ?? null,
      },
    });
    return requestFromDb(row);
  },
  async listRequests(limit = 50) {
    const rows = await db().discoveryRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(requestFromDb);
  },
  async countRequests() {
    return db().discoveryRequest.count();
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

const memory = {
  requests: [],
};

const memoryRepo = {
  async createRequest(data) {
    const request = {
      id: createId(),
      requestRef: makeRef('DSC-'),
      serviceId: data.serviceId,
      serviceName: data.serviceName,
      zip: data.zip,
      consent: data.consent === true,
      status: 'PENDING_REVIEW',
      createdById: data.createdById ?? null,
      createdAt: new Date().toISOString(),
    };
    memory.requests.push(request);
    return { ...request };
  },
  async listRequests(limit = 50) {
    return memory.requests
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((r) => ({ ...r }));
  },
  async countRequests() {
    return memory.requests.length;
  },
};

export const discoveryRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
