import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Top Speed Direct repository (PT-400, 2026-12-08). Same dual-mode
 * discipline as publishingRepo: Prisma when DATABASE_URL is set, an
 * in-memory fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - a message row is unique per (campaignId, contactId): queueing
 *    is insert-or-ignore, exactly the starter's INSERT OR IGNORE on
 *    its UNIQUE(campaign_id, contact_id);
 *  - suppression rows store ONLY a SHA-256 value hash (the PT-319
 *    platform pattern) — never a raw email or phone;
 *  - rows are returned in the console's plain shape (ISO dates,
 *    booleans as booleans) regardless of mode.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function contactFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? null,
    sms: row.sms ?? null,
    city: row.city ?? null,
    emailConsent: row.emailConsent === true,
    smsConsent: row.smsConsent === true,
    suppressed: row.suppressed === true,
    evidence: row.evidence ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function campaignFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    channel: row.channel,
    subject: row.subject ?? null,
    content: row.content,
    city: row.city ?? null,
    status: row.status,
    queuedAt: iso(row.queuedAt),
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function messageFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    campaignId: row.campaignId,
    contactId: row.contactId,
    channel: row.channel,
    status: row.status,
    result: row.result ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function partnerFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? null,
    restrictions: row.restrictions ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function applianceFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    contactId: row.contactId,
    type: row.type,
    brand: row.brand ?? null,
    model: row.model ?? null,
    createdAt: iso(row.createdAt),
  };
}

function publicationFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    status: row.status,
    createdAt: iso(row.createdAt),
  };
}

function bookingFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    contactId: row.contactId,
    service: row.service,
    status: row.status,
    revenueCents: row.revenueCents | 0,
    createdAt: iso(row.createdAt),
  };
}

function eventFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    contactId: row.contactId ?? null,
    payload: row.payload && typeof row.payload === 'object' ? row.payload : {},
    createdAt: iso(row.createdAt),
  };
}

function suppressionFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    channel: row.channel ?? null,
    valueHash: row.valueHash,
    reason: row.reason ?? null,
    contactId: row.contactId ?? null,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
  };
}

function auditFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    actorId: row.actorId ?? null,
    action: row.action,
    detail: row.detail && typeof row.detail === 'object' ? row.detail : {},
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createContact(data) {
    const row = await db().directContact.create({
      data: {
        name: data.name,
        email: data.email ?? null,
        sms: data.sms ?? null,
        city: data.city ?? null,
        emailConsent: data.emailConsent === true,
        smsConsent: data.smsConsent === true,
        suppressed: false,
        evidence: data.evidence ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return contactFromDb(row);
  },
  async getContact(id) {
    return contactFromDb(await db().directContact.findUnique({ where: { id } }));
  },
  async listContacts({ city = null, limit = 500 } = {}) {
    const where = {};
    if (city) where.city = city;
    const rows = await db().directContact.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(contactFromDb);
  },
  // Queue candidates: the starter selects by city (empty campaign
  // city matches everyone) and lets eligibility filter the rest.
  async listContactsForCity(city) {
    if (!city) return (await db().directContact.findMany({ orderBy: { createdAt: 'asc' } })).map(contactFromDb);
    const rows = await db().directContact.findMany({ where: { city }, orderBy: { createdAt: 'asc' } });
    return rows.map(contactFromDb);
  },
  async updateContact(id, fields) {
    const row = await db().directContact.update({ where: { id }, data: fields });
    return contactFromDb(row);
  },
  async createCampaign(data) {
    const row = await db().directCampaign.create({
      data: {
        name: data.name,
        channel: data.channel,
        subject: data.subject ?? null,
        content: data.content,
        city: data.city ?? null,
        status: 'draft',
        createdById: data.createdById ?? null,
      },
    });
    return campaignFromDb(row);
  },
  async getCampaign(id) {
    return campaignFromDb(await db().directCampaign.findUnique({ where: { id } }));
  },
  async listCampaigns({ channel = null, status = null, limit = 200 } = {}) {
    const where = {};
    if (channel) where.channel = channel;
    if (status) where.status = status;
    const rows = await db().directCampaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(campaignFromDb);
  },
  async updateCampaign(id, fields) {
    const row = await db().directCampaign.update({ where: { id }, data: fields });
    return campaignFromDb(row);
  },
  // Campaign-level rolling cap: campaigns on this channel that were
  // queued at/after the window start and have left the queue
  // (queued or simulated states).
  async countQueuedCampaignsSince(channel, sinceIso) {
    return db().directCampaign.count({
      where: {
        channel,
        status: { in: ['queued', 'simulated'] },
        queuedAt: { gte: sinceIso },
      },
    });
  },
  // Insert-or-ignore, the starter's INSERT OR IGNORE under its
  // UNIQUE(campaign_id, contact_id).
  async createMessageIgnore(data) {
    const existing = await db().directMessage.findUnique({
      where: { campaignId_contactId: { campaignId: data.campaignId, contactId: data.contactId } },
    });
    if (existing) return { row: messageFromDb(existing), created: false };
    const row = await db().directMessage.create({
      data: {
        campaignId: data.campaignId,
        contactId: data.contactId,
        channel: data.channel,
        status: 'queued',
        result: null,
      },
    });
    return { row: messageFromDb(row), created: true };
  },
  async getMessage(id) {
    return messageFromDb(await db().directMessage.findUnique({ where: { id } }));
  },
  async listMessages({ campaignId = null, contactId = null, status = null, limit = 500 } = {}) {
    const where = {};
    if (campaignId) where.campaignId = campaignId;
    if (contactId) where.contactId = contactId;
    if (status) where.status = status;
    const rows = await db().directMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(messageFromDb);
  },
  async listQueuedMessages(campaignId = null) {
    const where = { status: 'queued' };
    if (campaignId) where.campaignId = campaignId;
    const rows = await db().directMessage.findMany({ where, orderBy: { createdAt: 'asc' } });
    return rows.map(messageFromDb);
  },
  async updateMessage(id, fields) {
    const row = await db().directMessage.update({ where: { id }, data: fields });
    return messageFromDb(row);
  },
  // The starter's per-contact rolling cap count: this contact's
  // queued/simulated messages on the channel inside the window.
  async countContactMessagesSince(contactId, channel, sinceIso) {
    return db().directMessage.count({
      where: {
        contactId,
        channel,
        status: { in: ['queued', 'simulated'] },
        createdAt: { gte: sinceIso },
      },
    });
  },
  // Suppression cancels queued messages (the starter's UPDATE).
  async cancelQueuedForContact(contactId) {
    const result = await db().directMessage.updateMany({
      where: { contactId, status: 'queued' },
      data: { status: 'suppressed', result: 'Suppressed before delivery (simulation)' },
    });
    return result.count;
  },
  async createPartner(data) {
    const row = await db().directPartner.create({
      data: {
        name: data.name,
        category: data.category ?? null,
        restrictions: data.restrictions ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return partnerFromDb(row);
  },
  async listPartners(limit = 200) {
    const rows = await db().directPartner.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(partnerFromDb);
  },
  async createAppliance(data) {
    const row = await db().directAppliance.create({
      data: {
        contactId: data.contactId,
        type: data.type,
        brand: data.brand ?? null,
        model: data.model ?? null,
      },
    });
    return applianceFromDb(row);
  },
  async listAppliances({ contactId = null, limit = 200 } = {}) {
    const where = {};
    if (contactId) where.contactId = contactId;
    const rows = await db().directAppliance.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(applianceFromDb);
  },
  async createPublication(data) {
    const row = await db().directPublication.create({
      data: { title: data.title, content: data.content, status: 'draft' },
    });
    return publicationFromDb(row);
  },
  async listPublications(limit = 200) {
    const rows = await db().directPublication.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(publicationFromDb);
  },
  async createBooking(data) {
    const row = await db().directBooking.create({
      data: {
        contactId: data.contactId,
        service: data.service,
        status: 'requested',
        revenueCents: 0,
      },
    });
    return bookingFromDb(row);
  },
  async listBookings({ contactId = null, limit = 200 } = {}) {
    const where = {};
    if (contactId) where.contactId = contactId;
    const rows = await db().directBooking.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(bookingFromDb);
  },
  async createEvent(data) {
    const row = await db().directEvent.create({
      data: {
        type: data.type,
        contactId: data.contactId ?? null,
        payload: data.payload ?? {},
      },
    });
    return eventFromDb(row);
  },
  async listEvents(limit = 200) {
    const rows = await db().directEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(eventFromDb);
  },
  async createSuppression(data) {
    const row = await db().directSuppression.create({
      data: {
        channel: data.channel ?? null,
        valueHash: data.valueHash,
        reason: data.reason ?? null,
        contactId: data.contactId ?? null,
        createdById: data.createdById ?? null,
      },
    });
    return suppressionFromDb(row);
  },
  async listSuppressions(limit = 200) {
    const rows = await db().directSuppression.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(suppressionFromDb);
  },
  async createAudit(data) {
    const row = await db().directAudit.create({
      data: {
        actorId: data.actorId ?? null,
        action: data.action,
        detail: data.detail ?? {},
      },
    });
    return auditFromDb(row);
  },
  async listAudit(limit = 200) {
    const rows = await db().directAudit.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(500, limit)),
    });
    return rows.map(auditFromDb);
  },
};

// ─── In-memory mode ───────────────────────────────────────────────

const mem = {
  contacts: [],
  campaigns: [],
  messages: [],
  partners: [],
  appliances: [],
  publications: [],
  bookings: [],
  events: [],
  suppressions: [],
  audit: [],
};

function nowIso() {
  return new Date().toISOString();
}

const memoryRepo = {
  async createContact(data) {
    const row = {
      id: createId(),
      name: data.name,
      email: data.email ?? null,
      sms: data.sms ?? null,
      city: data.city ?? null,
      emailConsent: data.emailConsent === true,
      smsConsent: data.smsConsent === true,
      suppressed: false,
      evidence: data.evidence ?? null,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.contacts.unshift(row);
    return contactFromDb({ ...row });
  },
  async getContact(id) {
    const row = mem.contacts.find((c) => c.id === id);
    return row ? contactFromDb({ ...row }) : null;
  },
  async listContacts({ city = null, limit = 500 } = {}) {
    return mem.contacts
      .filter((c) => !city || c.city === city)
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((c) => contactFromDb({ ...c }));
  },
  async listContactsForCity(city) {
    return mem.contacts
      .filter((c) => !city || c.city === city)
      .slice()
      .reverse()
      .map((c) => contactFromDb({ ...c }));
  },
  async updateContact(id, fields) {
    const row = mem.contacts.find((c) => c.id === id);
    if (!row) return null;
    Object.assign(row, fields, { updatedAt: nowIso() });
    return contactFromDb({ ...row });
  },
  async createCampaign(data) {
    const row = {
      id: createId(),
      name: data.name,
      channel: data.channel,
      subject: data.subject ?? null,
      content: data.content,
      city: data.city ?? null,
      status: 'draft',
      queuedAt: null,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.campaigns.unshift(row);
    return campaignFromDb({ ...row });
  },
  async getCampaign(id) {
    const row = mem.campaigns.find((c) => c.id === id);
    return row ? campaignFromDb({ ...row }) : null;
  },
  async listCampaigns({ channel = null, status = null, limit = 200 } = {}) {
    return mem.campaigns
      .filter((c) => (!channel || c.channel === channel) && (!status || c.status === status))
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((c) => campaignFromDb({ ...c }));
  },
  async updateCampaign(id, fields) {
    const row = mem.campaigns.find((c) => c.id === id);
    if (!row) return null;
    const next = { ...fields };
    if (next.queuedAt instanceof Date) next.queuedAt = next.queuedAt.toISOString();
    Object.assign(row, next, { updatedAt: nowIso() });
    return campaignFromDb({ ...row });
  },
  async countQueuedCampaignsSince(channel, sinceIso) {
    return mem.campaigns.filter((c) => c.channel === channel
      && ['queued', 'simulated'].includes(c.status)
      && c.queuedAt && c.queuedAt >= sinceIso).length;
  },
  async createMessageIgnore(data) {
    const existing = mem.messages.find((m) => m.campaignId === data.campaignId && m.contactId === data.contactId);
    if (existing) return { row: messageFromDb({ ...existing }), created: false };
    const row = {
      id: createId(),
      campaignId: data.campaignId,
      contactId: data.contactId,
      channel: data.channel,
      status: 'queued',
      result: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    mem.messages.unshift(row);
    return { row: messageFromDb({ ...row }), created: true };
  },
  async getMessage(id) {
    const row = mem.messages.find((m) => m.id === id);
    return row ? messageFromDb({ ...row }) : null;
  },
  async listMessages({ campaignId = null, contactId = null, status = null, limit = 500 } = {}) {
    return mem.messages
      .filter((m) => (!campaignId || m.campaignId === campaignId)
        && (!contactId || m.contactId === contactId)
        && (!status || m.status === status))
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((m) => messageFromDb({ ...m }));
  },
  async listQueuedMessages(campaignId = null) {
    return mem.messages
      .filter((m) => m.status === 'queued' && (!campaignId || m.campaignId === campaignId))
      .slice()
      .reverse()
      .map((m) => messageFromDb({ ...m }));
  },
  async updateMessage(id, fields) {
    const row = mem.messages.find((m) => m.id === id);
    if (!row) return null;
    Object.assign(row, fields, { updatedAt: nowIso() });
    return messageFromDb({ ...row });
  },
  async countContactMessagesSince(contactId, channel, sinceIso) {
    return mem.messages.filter((m) => m.contactId === contactId
      && m.channel === channel
      && ['queued', 'simulated'].includes(m.status)
      && m.createdAt >= sinceIso).length;
  },
  async cancelQueuedForContact(contactId) {
    let count = 0;
    for (const m of mem.messages) {
      if (m.contactId === contactId && m.status === 'queued') {
        m.status = 'suppressed';
        m.result = 'Suppressed before delivery (simulation)';
        m.updatedAt = nowIso();
        count += 1;
      }
    }
    return count;
  },
  async createPartner(data) {
    const row = {
      id: createId(),
      name: data.name,
      category: data.category ?? null,
      restrictions: data.restrictions ?? null,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
    };
    mem.partners.unshift(row);
    return partnerFromDb({ ...row });
  },
  async listPartners(limit = 200) {
    return mem.partners.slice(0, Math.max(1, Math.min(500, limit))).map((p) => partnerFromDb({ ...p }));
  },
  async createAppliance(data) {
    const row = {
      id: createId(),
      contactId: data.contactId,
      type: data.type,
      brand: data.brand ?? null,
      model: data.model ?? null,
      createdAt: nowIso(),
    };
    mem.appliances.unshift(row);
    return applianceFromDb({ ...row });
  },
  async listAppliances({ contactId = null, limit = 200 } = {}) {
    return mem.appliances
      .filter((a) => !contactId || a.contactId === contactId)
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((a) => applianceFromDb({ ...a }));
  },
  async createPublication(data) {
    const row = {
      id: createId(),
      title: data.title,
      content: data.content,
      status: 'draft',
      createdAt: nowIso(),
    };
    mem.publications.unshift(row);
    return publicationFromDb({ ...row });
  },
  async listPublications(limit = 200) {
    return mem.publications.slice(0, Math.max(1, Math.min(500, limit))).map((p) => publicationFromDb({ ...p }));
  },
  async createBooking(data) {
    const row = {
      id: createId(),
      contactId: data.contactId,
      service: data.service,
      status: 'requested',
      revenueCents: 0,
      createdAt: nowIso(),
    };
    mem.bookings.unshift(row);
    return bookingFromDb({ ...row });
  },
  async listBookings({ contactId = null, limit = 200 } = {}) {
    return mem.bookings
      .filter((b) => !contactId || b.contactId === contactId)
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((b) => bookingFromDb({ ...b }));
  },
  async createEvent(data) {
    const row = {
      id: createId(),
      type: data.type,
      contactId: data.contactId ?? null,
      payload: data.payload ?? {},
      createdAt: nowIso(),
    };
    mem.events.unshift(row);
    return eventFromDb({ ...row, payload: { ...row.payload } });
  },
  async listEvents(limit = 200) {
    return mem.events
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((e) => eventFromDb({ ...e, payload: { ...e.payload } }));
  },
  async createSuppression(data) {
    const row = {
      id: createId(),
      channel: data.channel ?? null,
      valueHash: data.valueHash,
      reason: data.reason ?? null,
      contactId: data.contactId ?? null,
      createdById: data.createdById ?? null,
      createdAt: nowIso(),
    };
    mem.suppressions.unshift(row);
    return suppressionFromDb({ ...row });
  },
  async listSuppressions(limit = 200) {
    return mem.suppressions.slice(0, Math.max(1, Math.min(500, limit))).map((s) => suppressionFromDb({ ...s }));
  },
  async createAudit(data) {
    const row = {
      id: createId(),
      actorId: data.actorId ?? null,
      action: data.action,
      detail: data.detail ?? {},
      createdAt: nowIso(),
    };
    mem.audit.unshift(row);
    return auditFromDb({ ...row, detail: { ...row.detail } });
  },
  async listAudit(limit = 200) {
    return mem.audit
      .slice(0, Math.max(1, Math.min(500, limit)))
      .map((a) => auditFromDb({ ...a, detail: { ...a.detail } }));
  },
};

export const directRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
