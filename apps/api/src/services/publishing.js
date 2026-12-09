// ─── Ad Share Publishing OS service (PT-399, 2026-12-08) ──────────
// The Codex 55 Publishing OS, ported from publishing.py into the
// Service OS (the Python tree was read as reference, never run).
// The five mechanics, kept rule-for-rule where the starter has a
// rule:
//  - channels are owned by a business principal — in this port an
//    APPROVED Everywhere partner (the starter's business-account
//    gate, carried on the partner record, the PT-395 precedent) —
//    and carry a blocked-category policy list plus an active flag;
//  - items live draft → submitted → approved (admin review only) /
//    withdrawn, inside a release–expiry window (expiry must exceed
//    release; the default window is 7 days); every edit bumps the
//    version, stores a snapshot of the new row, returns the item
//    to draft and RESETS every channel permission on it;
//  - an item serves on a channel only when that channel's owner
//    permits it: the item owner requests, the channel owner permits
//    or denies (request is insert-or-ignore — it never resets an
//    existing decision);
//  - the channel feed is approved items × permitted × in-window ×
//    category not blocked by the channel, newest release first,
//    capped at the starter's 100 — and sponsored items are labelled
//    in every payload;
//  - every action is written to the event log, and the balance
//    ledger records per-channel rows whose net is
//    benefits − loss − costs (records only — no payments, exactly
//    as the package's README limits it).
// Standing honesty rules for this module:
//  - moderation is real: nothing serves unapproved or unpermitted;
//  - the feed is served from this platform to the owned surfaces —
//    NO live external syndication, NO external publisher SDK claim;
//  - Top Speed offer copy anywhere near this module stays
//    price-book only (the locked repair price book governs).

import { everywhereRepo } from '../db/everywhereRepo.js';
import { publishingRepo } from '../db/publishingRepo.js';
import {
  PUBLISHING_DEFAULT_WINDOW_DAYS,
  PUBLISHING_FEED_LIMIT,
  PUBLISHING_FEED_NOTE,
  PUBLISHING_LIMITS,
  PUBLISHING_NOTE,
} from '../data/publishingRegistry.js';

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

// The starter's clean(): a required string, trimmed, 1..n chars.
function clean(value, field, max = PUBLISHING_LIMITS.shortText) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', `Invalid ${field}`);
  }
  return value.trim();
}

function optionalClean(value, max = PUBLISHING_LIMITS.shortText) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > max) {
    throw fail(400, 'INVALID_FIELD', 'Invalid optional field');
  }
  return value.trim() || null;
}

// The starter validates the blocked list as an array of strings
// and stores it case-folded; the feed compares case-folded too.
function cleanBlockedList(value) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.some((x) => typeof x !== 'string')) {
    throw fail(400, 'INVALID_BLOCKED_LIST', 'Blocked categories must be a list of category names');
  }
  return value.map((x) => x.trim().toLowerCase()).filter(Boolean);
}

function parseInstant(value, field) {
  if (value == null) return null;
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) {
    throw fail(400, 'INVALID_WINDOW', `Invalid ${field}`);
  }
  return new Date(ms);
}

async function logEvent(actorId, action, { itemId = null, channelId = null } = {}) {
  await publishingRepo.createEvent({ actorId, action, itemId, channelId });
}

// The starter's business gate: publishing assets belong to a
// business principal. In this port that is an Everywhere partner
// whose staff approval stands — a PENDING / REJECTED / SUSPENDED
// partner can no more open a channel or an item than the starter's
// non-business account could.
async function requireApprovedPartner(partnerId) {
  if (typeof partnerId !== 'string' || !partnerId) {
    throw fail(400, 'INVALID_PARTNER', 'A partner is required');
  }
  const partner = await everywhereRepo.getPartner(partnerId);
  if (!partner) throw fail(404, 'PARTNER_NOT_FOUND', 'Partner not found');
  if (partner.status !== 'APPROVED') {
    throw fail(403, 'BUSINESS_APPROVAL_REQUIRED', 'Publishing channels and items require an APPROVED partner');
  }
  return partner;
}

async function requireChannel(channelId) {
  if (typeof channelId !== 'string' || !channelId) {
    throw fail(400, 'INVALID_CHANNEL', 'A channel is required');
  }
  const channel = await publishingRepo.getChannel(channelId);
  if (!channel) throw fail(404, 'CHANNEL_NOT_FOUND', 'Channel not found');
  return channel;
}

async function requireItem(itemId) {
  if (typeof itemId !== 'string' || !itemId) {
    throw fail(400, 'INVALID_ITEM', 'An item is required');
  }
  const item = await publishingRepo.getItem(itemId);
  if (!item) throw fail(404, 'ITEM_NOT_FOUND', 'Item not found');
  return item;
}

function snapshotOf(item) {
  return {
    id: item.id,
    ownerPartnerId: item.ownerPartnerId,
    title: item.title,
    body: item.body,
    category: item.category,
    sponsored: item.sponsored,
    state: item.state,
    releaseAt: item.releaseAt,
    expiryAt: item.expiryAt,
    version: item.version,
  };
}

// ─── Channels ─────────────────────────────────────────────────────

export async function createChannel(input, actorId) {
  const partner = await requireApprovedPartner(input?.partnerId);
  const channel = await publishingRepo.createChannel({
    ownerPartnerId: partner.id,
    name: clean(input?.name, 'name'),
    category: clean(input?.category, 'category'),
    blockedCategories: cleanBlockedList(input?.blocked),
    createdById: actorId,
  });
  await logEvent(actorId, 'channel', { channelId: channel.id });
  return channel;
}

export async function updateChannel(channelId, input, actorId) {
  const channel = await requireChannel(channelId);
  const fields = {};
  if (input?.name != null) fields.name = clean(input.name, 'name');
  if (input?.category != null) fields.category = clean(input.category, 'category');
  if (input?.active != null) {
    if (typeof input.active !== 'boolean') {
      throw fail(400, 'INVALID_FIELD', 'Invalid active flag');
    }
    fields.active = input.active;
  }
  if (!Object.keys(fields).length) {
    throw fail(400, 'INVALID_FIELD', 'Nothing to update');
  }
  const updated = await publishingRepo.updateChannel(channel.id, fields);
  await logEvent(actorId, 'channel_update', { channelId: channel.id });
  return updated;
}

export async function setChannelPolicy(channelId, input, actorId) {
  const channel = await requireChannel(channelId);
  const updated = await publishingRepo.updateChannel(channel.id, {
    blockedCategories: cleanBlockedList(input?.blocked),
  });
  await logEvent(actorId, 'policy', { channelId: channel.id });
  return updated;
}

export async function listChannels(filters = {}) {
  return publishingRepo.listChannels({ partnerId: filters.partnerId ?? null });
}

// ─── Items ────────────────────────────────────────────────────────

export async function createItem(input, actorId) {
  const partner = await requireApprovedPartner(input?.partnerId);
  const now = new Date();
  const releaseAt = parseInstant(input?.releaseAt, 'releaseAt') ?? now;
  const expiryAt = parseInstant(input?.expiryAt, 'expiryAt')
    ?? new Date(now.getTime() + PUBLISHING_DEFAULT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  if (expiryAt.getTime() <= releaseAt.getTime()) {
    throw fail(400, 'INVALID_WINDOW', 'Expiry must be after release');
  }
  const item = await publishingRepo.createItem({
    ownerPartnerId: partner.id,
    title: clean(input?.title, 'title'),
    body: clean(input?.body, 'body', PUBLISHING_LIMITS.bodyText),
    category: clean(input?.category, 'category'),
    sponsored: input?.sponsored === true,
    releaseAt,
    expiryAt,
    createdById: actorId,
  });
  await publishingRepo.createItemVersion({
    itemId: item.id,
    version: 1,
    snapshot: snapshotOf(item),
  });
  await logEvent(actorId, 'create', { itemId: item.id });
  return item;
}

// The starter's edit: title/body only, state back to draft,
// version + 1, a fresh snapshot of the new row, and EVERY channel
// permission on the item reset to unapproved — a changed item must
// be re-reviewed and re-permitted before it can serve again.
export async function editItem(itemId, input, actorId) {
  const item = await requireItem(itemId);
  const updated = await publishingRepo.updateItem(item.id, {
    title: clean(input?.title, 'title'),
    body: clean(input?.body, 'body', PUBLISHING_LIMITS.bodyText),
    state: 'draft',
    version: item.version + 1,
  });
  await publishingRepo.resetPermissionsForItem(item.id);
  await publishingRepo.createItemVersion({
    itemId: item.id,
    version: updated.version,
    snapshot: snapshotOf(updated),
  });
  await logEvent(actorId, 'edit', { itemId: item.id });
  return updated;
}

export async function submitItem(itemId, actorId) {
  const item = await requireItem(itemId);
  const updated = await publishingRepo.updateItem(item.id, { state: 'submitted' });
  await logEvent(actorId, 'submit', { itemId: item.id });
  return updated;
}

export async function withdrawItem(itemId, actorId) {
  const item = await requireItem(itemId);
  const updated = await publishingRepo.updateItem(item.id, { state: 'withdrawn' });
  await logEvent(actorId, 'withdraw', { itemId: item.id });
  return updated;
}

// Admin review, the starter's only approval path: it lands only on
// a submitted item (the starter's UPDATE carries the same WHERE).
// Anything else is refused honestly rather than silently no-oped.
export async function reviewItem(itemId, input, actorId) {
  const item = await requireItem(itemId);
  if (item.state !== 'submitted') {
    throw fail(409, 'ITEM_NOT_SUBMITTED', 'Only a submitted item can be approved by review');
  }
  const updated = await publishingRepo.updateItem(item.id, {
    state: 'approved',
    reviewedById: actorId,
    reviewNote: optionalClean(input?.note, 1000),
  });
  await logEvent(actorId, 'review', { itemId: item.id });
  return updated;
}

export async function listItems(filters = {}) {
  return publishingRepo.listItems({
    partnerId: filters.partnerId ?? null,
    state: filters.state ?? null,
  });
}

export async function listItemVersions(itemId) {
  const item = await requireItem(itemId);
  return publishingRepo.listItemVersions(item.id);
}

// ─── Permissions ──────────────────────────────────────────────────

// The item owner asks a channel to carry the item. Insert-or-
// ignore: an existing permission (and its decision) is returned
// untouched — a re-request never re-opens a granted permit.
export async function requestPermission(itemId, input, actorId) {
  const item = await requireItem(itemId);
  const channel = await requireChannel(input?.channelId);
  const permission = await publishingRepo.requestPermission({
    itemId: item.id,
    channelId: channel.id,
  });
  await logEvent(actorId, 'request', { itemId: item.id, channelId: channel.id });
  return permission;
}

// The channel owner permits or denies an item that requested their
// channel. Without a request there is nothing to permit.
export async function permitPermission(channelId, input, actorId) {
  const channel = await requireChannel(channelId);
  const item = await requireItem(input?.itemId);
  const existing = await publishingRepo.getPermission(item.id, channel.id);
  if (!existing) {
    throw fail(404, 'PERMISSION_NOT_REQUESTED', 'The item has not requested this channel');
  }
  const updated = await publishingRepo.updatePermission(existing.id, {
    approved: input?.approved !== false,
  });
  await logEvent(actorId, 'permit', { itemId: item.id, channelId: channel.id });
  return updated;
}

export async function listPermissions(filters = {}) {
  return publishingRepo.listPermissions({
    itemId: filters.itemId ?? null,
    channelId: filters.channelId ?? null,
  });
}

// ─── The channel feed ─────────────────────────────────────────────

function feedShape(item) {
  return {
    id: item.id,
    title: item.title,
    body: item.body,
    category: item.category,
    sponsored: item.sponsored === true,
    label: item.sponsored ? 'Sponsored' : null,
    version: item.version,
    releaseAt: item.releaseAt,
  };
}

// The starter's feed(), rule for rule: an inactive or unknown
// channel serves nothing; a serving item is approved, permitted on
// this channel, released and unexpired, and its category
// (case-folded) is not on the channel's blocked list; newest
// release first, capped at the starter's limit.
export async function channelFeed(channelId, now = new Date()) {
  if (typeof channelId !== 'string' || !channelId) {
    throw fail(400, 'CHANNEL_REQUIRED', 'channel required');
  }
  const channel = await publishingRepo.getChannel(channelId);
  if (!channel || !channel.active) return [];
  const blocked = new Set((channel.blockedCategories || []).map((x) => String(x).toLowerCase()));
  const rows = await publishingRepo.feedRows(channel.id, now.toISOString(), PUBLISHING_FEED_LIMIT);
  return rows
    .filter((item) => !blocked.has(String(item.category).toLowerCase()))
    .map(feedShape);
}

// ─── Balance ledger (records only) ────────────────────────────────

// The starter's balance op: the channel owner records a row of
// benefits / loss / costs (non-negative cents) and the net is
// benefits − loss − costs. A record, never a payment.
export async function recordBalance(input, actorId) {
  const channel = await requireChannel(input?.channelId);
  const amounts = {};
  for (const key of ['benefits', 'loss', 'costs']) {
    const value = input?.[key];
    if (!Number.isInteger(value) || value < 0) {
      throw fail(400, 'INVALID_BALANCE', `${key} must be a non-negative integer (cents)`);
    }
    amounts[key] = value;
  }
  const entry = await publishingRepo.createBalance({
    ownerPartnerId: channel.ownerPartnerId,
    channelId: channel.id,
    benefits: amounts.benefits,
    loss: amounts.loss,
    costs: amounts.costs,
    note: optionalClean(input?.note),
    createdById: actorId,
  });
  await logEvent(actorId, 'balance', { channelId: channel.id });
  return entry;
}

export async function listBalances(filters = {}) {
  return publishingRepo.listBalances({
    partnerId: filters.partnerId ?? null,
    channelId: filters.channelId ?? null,
  });
}

// ─── Events + console ─────────────────────────────────────────────

export async function listPublishingEvents(limit = 100) {
  return publishingRepo.listEvents(limit);
}

export async function publishingConsole() {
  const [channels, items, permissions, balances, events] = await Promise.all([
    publishingRepo.listChannels({ limit: 200 }),
    publishingRepo.listItems({ limit: 200 }),
    publishingRepo.listPermissions({ limit: 500 }),
    publishingRepo.listBalances({ limit: 200 }),
    publishingRepo.listEvents(100),
  ]);
  const itemsByState = {};
  for (const item of items) itemsByState[item.state] = (itemsByState[item.state] || 0) + 1;
  return {
    channels,
    items,
    permissions,
    balances,
    events,
    summary: {
      channels: channels.length,
      activeChannels: channels.filter((c) => c.active).length,
      items: items.length,
      itemsByState,
      permissionsGranted: permissions.filter((p) => p.approved).length,
      balanceNetCents: balances.reduce((sum, b) => sum + b.netCents, 0),
    },
    registry: {
      note: PUBLISHING_NOTE,
      feedNote: PUBLISHING_FEED_NOTE,
      feedLimit: PUBLISHING_FEED_LIMIT,
      defaultWindowDays: PUBLISHING_DEFAULT_WINDOW_DAYS,
    },
  };
}
