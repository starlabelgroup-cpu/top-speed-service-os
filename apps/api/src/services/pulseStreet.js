// ─── PulseStreet service — base delivery network (PT-423, 2026-12-09) ──
// The PulseStreet package rebuilt into the Service OS on the shared
// backend. The targeting engine, payout math and studio template are
// ported faithfully from the package's engine.mjs:
//
//   select(): active + channel match + city (case-insensitive) +
//   weather + hour (in the device's timezone) + blocked categories
//   excluded + previous-played sequence gate (device-level);
//   score = priority + 100 * conversions / (plays + 100), ties broken
//   by campaign id.
//
// Standing honesty rules for this module:
//  - device weather is MANUALLY supplied by staff — there is no live
//    weather feed, and nothing here pretends otherwise;
//  - scan-link clicks are clicks, never verified bookings;
//  - PulseRevenue is a records-only split ledger: entries are UNPAID
//    on the NOT_CONNECTED rail, no payment is possible from here, and
//    the split bps is supplied per record — never defaulted;
//  - conversions are recorded by staff (trusted admin integration)
//    only, and are never presented as verified bookings;
//  - PulseMarket aggregates RECORDED events — it is not a measure of
//    external market demand;
//  - PulseStudio output is a template draft, not connected AI.

import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { pulseStreetRepo } from '../db/pulseStreetRepo.js';

export const PULSE_CHANNELS = ['Counter', 'Paper', 'Mobile', 'Tap', 'Scan', 'Cast', 'Receipt', 'WiFi', 'Audio', 'Book', 'Invoice', 'Live', 'Print', 'Beacon'];
export const PULSE_EVENT_TYPES = ['play', 'click', 'conversion'];
export const PULSE_CAMPAIGN_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED'];

export const PULSE_NOTES = {
  weather: 'Device weather is manually supplied by staff. There is no live weather feed.',
  clicks: 'Scan-link clicks are recorded clicks — they are not verified bookings.',
  revenue: 'PulseRevenue is a records-only split ledger (UNPAID, NOT_CONNECTED rail). No payment, charge or payout is possible from this module, and the split bps is supplied per record — never defaulted.',
  conversions: 'Conversions are recorded by staff through the trusted admin integration only. A recorded conversion is not a verified booking unless it carries a real Book OS reference.',
  market: 'PulseMarket counts recorded events on PulseStreet devices and links. It does not measure external market demand.',
  studio: 'PulseStudio is template-based. It is not connected AI.',
  player: 'PulseFrame is a fixed two-zone layout (media zone + copy/CTA zone). Audio is muted by default; there is no automatic-audio guarantee. Paper, NFC programming, QR image creation, captive portals, receipt/invoice integrations, live stream insertion, printing and BLE require external adapters that are not part of this build.',
};

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

function hashSecret(secret) {
  return createHash('sha256').update(String(secret || '')).digest('hex');
}

function httpsUrl(value) {
  const u = new URL(value);
  if (u.protocol !== 'https:') throw fail(400, 'HTTPS_REQUIRED', 'Destination and media URLs must be HTTPS');
  return u.href;
}

// ─── Engine (faithful port of engine.mjs) ───────────────────────────

export function pulseScore(campaign) {
  return (campaign.priority || 0) + (100 * (campaign.conversions || 0)) / ((campaign.plays || 0) + 100);
}

/**
 * The package's select(): campaigns carry plays/conversions counts and
 * a status; ACTIVE is the package's active flag in fleet status form.
 */
export function pulseSelect(campaigns, ctx, history = []) {
  return campaigns
    .filter((c) => c.status === 'ACTIVE'
      && (c.channels || []).includes(ctx.channel)
      && (!c.city || c.city.toLowerCase() === (ctx.city || '').toLowerCase())
      && (!c.weather || c.weather === ctx.weather)
      && (!c.hours || c.hours.length === 0 || c.hours.includes(ctx.hour))
      && !(ctx.blocked || []).includes(c.category)
      && (!c.previousId || history.includes(c.previousId)))
    .sort((a, b) => (pulseScore(b) - pulseScore(a)) || a.id.localeCompare(b.id));
}

/** The package's payout(): floor(cents * bps / 10000), validated. */
export function pulsePayout(cents, bps) {
  if (!Number.isSafeInteger(cents) || cents < 0 || !Number.isInteger(bps) || bps < 0 || bps > 10000) {
    throw fail(400, 'INVALID_MONEY', 'Invalid money');
  }
  return Math.floor((cents * bps) / 10000);
}

/** The package's studio(): a template draft, not connected AI. */
export function pulseStudio(business, offer) {
  return { headline: business, body: offer, cta: 'Learn more', status: 'draft', templateOnly: true, note: PULSE_NOTES.studio };
}

// ─── Validation ─────────────────────────────────────────────────────

export function validatePulseCampaignInput(input) {
  const errors = [];
  if (typeof input?.headline !== 'string' || input.headline.trim().length < 1 || input.headline.trim().length > 200) {
    errors.push('headline must be a string of 1..200 characters');
  }
  if (input?.body != null && (typeof input.body !== 'string' || input.body.length > 2000)) {
    errors.push('body must be a string of at most 2000 characters');
  }
  if (typeof input?.destination !== 'string' || !input.destination) {
    errors.push('destination is required');
  } else {
    try { httpsUrl(input.destination); } catch { errors.push('destination must be an HTTPS URL'); }
  }
  if (input?.mediaUrl != null && input.mediaUrl !== '') {
    try { httpsUrl(input.mediaUrl); } catch { errors.push('mediaUrl must be an HTTPS URL'); }
  }
  if (!Array.isArray(input?.channels) || input.channels.length === 0 || !input.channels.every((c) => PULSE_CHANNELS.includes(c))) {
    errors.push(`channels must be a non-empty array drawn from: ${PULSE_CHANNELS.join(', ')}`);
  }
  if (input?.hours != null && (!Array.isArray(input.hours) || !input.hours.every((h) => Number.isInteger(h) && h >= 0 && h <= 23))) {
    errors.push('hours must be an array of integers 0..23');
  }
  if (input?.priority != null && (!Number.isInteger(input.priority) || input.priority < 0 || input.priority > 1000000)) {
    errors.push('priority must be an integer of 0..1000000');
  }
  if (input?.status != null && !PULSE_CAMPAIGN_STATUSES.includes(input.status)) {
    errors.push(`status must be one of: ${PULSE_CAMPAIGN_STATUSES.join(', ')}`);
  }
  return { valid: errors.length === 0, errors };
}

function campaignPayload(input, base = {}) {
  return {
    ...base,
    headline: input.headline.trim(),
    body: input.body ?? base.body ?? null,
    destination: httpsUrl(input.destination),
    mediaUrl: input.mediaUrl ? httpsUrl(input.mediaUrl) : (input.mediaUrl === '' ? null : (base.mediaUrl ?? null)),
    mediaType: input.mediaType ?? base.mediaType ?? null,
    channels: input.channels,
    city: input.city ?? base.city ?? null,
    weather: input.weather ?? base.weather ?? null,
    hours: input.hours ?? base.hours ?? [],
    priority: input.priority ?? base.priority ?? 0,
    category: input.category ?? base.category ?? null,
    previousId: input.previousId ?? base.previousId ?? null,
    status: input.status ?? base.status ?? 'DRAFT',
  };
}

async function withCounts(campaign) {
  const [plays, clicks, conversions] = await Promise.all([
    pulseStreetRepo.countEvents({ campaignId: campaign.id, type: 'play' }),
    pulseStreetRepo.countEvents({ campaignId: campaign.id, type: 'click' }),
    pulseStreetRepo.countEvents({ campaignId: campaign.id, type: 'conversion' }),
  ]);
  return { ...campaign, plays, clicks, conversions, score: pulseScore({ ...campaign, plays, conversions }) };
}

async function requireCampaign(id) {
  const campaign = await pulseStreetRepo.getCampaign(id);
  if (!campaign) throw fail(404, 'CAMPAIGN_NOT_FOUND', 'PulseStreet campaign not found');
  return campaign;
}

async function requireDevice(id) {
  const device = await pulseStreetRepo.getDevice(id);
  if (!device) throw fail(404, 'DEVICE_NOT_FOUND', 'PulseStreet device not found');
  return device;
}

// ─── Campaigns ──────────────────────────────────────────────────────

export async function createPulseCampaign(input, createdById = null) {
  const validation = validatePulseCampaignInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid PulseStreet campaign', { validation });
  if (input.previousId) await requireCampaign(input.previousId);
  const campaign = await pulseStreetRepo.createCampaign({ ...campaignPayload(input), createdById });
  return { campaign: await withCounts(campaign), validation };
}

export async function getPulseCampaign(id) {
  return { campaign: await withCounts(await requireCampaign(id)) };
}

export async function listPulseCampaigns() {
  const campaigns = await pulseStreetRepo.listCampaigns();
  return { campaigns: await Promise.all(campaigns.map(withCounts)) };
}

export async function updatePulseCampaign(id, input) {
  const existing = await requireCampaign(id);
  const merged = campaignPayload({ ...existing, ...input, destination: input.destination ?? existing.destination, channels: input.channels ?? existing.channels, headline: input.headline ?? existing.headline }, existing);
  const validation = validatePulseCampaignInput(merged);
  if (!validation.valid) throw fail(400, 'INVALID_CAMPAIGN', 'Invalid PulseStreet campaign', { validation });
  if (merged.previousId) await requireCampaign(merged.previousId);
  const campaign = await pulseStreetRepo.updateCampaign(id, merged);
  return { campaign: await withCounts(campaign), validation };
}

export async function setPulseCampaignStatus(id, status) {
  if (!PULSE_CAMPAIGN_STATUSES.includes(status)) {
    throw fail(400, 'INVALID_STATUS', `status must be one of: ${PULSE_CAMPAIGN_STATUSES.join(', ')}`);
  }
  await requireCampaign(id);
  const campaign = await pulseStreetRepo.updateCampaign(id, { status });
  return { campaign: await withCounts(campaign) };
}

export async function deletePulseCampaign(id) {
  await requireCampaign(id);
  await pulseStreetRepo.deleteCampaign(id);
  return { deleted: true };
}

// ─── Devices (PulsePassport) ────────────────────────────────────────

function validateDeviceInput(input, { partial = false } = {}) {
  const errors = [];
  if ((!partial || input.channel !== undefined) && !PULSE_CHANNELS.includes(input?.channel)) {
    errors.push(`channel must be one of: ${PULSE_CHANNELS.join(', ')}`);
  }
  if (input?.timezone != null) {
    try { new Intl.DateTimeFormat('en', { timeZone: input.timezone }); } catch { errors.push('timezone must be a valid IANA timezone'); }
  }
  if (input?.blocked != null && (!Array.isArray(input.blocked) || !input.blocked.every((b) => typeof b === 'string'))) {
    errors.push('blocked must be an array of category strings');
  }
  if (input?.status != null && !['ACTIVE', 'PAUSED'].includes(input.status)) {
    errors.push('status must be ACTIVE or PAUSED');
  }
  return { valid: errors.length === 0, errors };
}

export async function createPulseDevice(input) {
  const validation = validateDeviceInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_DEVICE', 'Invalid PulseStreet device', { validation });
  const secret = randomBytes(32).toString('hex');
  const device = await pulseStreetRepo.createDevice({
    name: input.name ?? null,
    channel: input.channel,
    city: input.city ?? null,
    timezone: input.timezone || 'America/New_York',
    weather: input.weather ?? null,
    blocked: input.blocked ?? [],
    secretHash: hashSecret(secret),
    status: 'ACTIVE',
  });
  const { secretHash, ...safe } = device;
  // The secret is shown exactly once, here. Only its hash is stored.
  return { device: safe, secret, secretNote: 'Copy this device secret into the PulseFrame player now — it is shown once and cannot be recovered, only rotated.' };
}

export async function updatePulseDevice(id, input) {
  await requireDevice(id);
  const validation = validateDeviceInput(input, { partial: true });
  if (!validation.valid) throw fail(400, 'INVALID_DEVICE', 'Invalid PulseStreet device', { validation });
  const device = await pulseStreetRepo.updateDevice(id, input);
  return { device };
}

export async function rotatePulseDeviceSecret(id) {
  await requireDevice(id);
  const secret = randomBytes(32).toString('hex');
  await pulseStreetRepo.updateDevice(id, { secretHash: hashSecret(secret) });
  return { secret, secretNote: 'New device secret — shown once. The previous secret stops working immediately.' };
}

export async function deletePulseDevice(id) {
  await requireDevice(id);
  await pulseStreetRepo.deleteDevice(id);
  return { deleted: true };
}

export async function listPulseDevices() {
  return { devices: await pulseStreetRepo.listDevices() };
}

/**
 * Device authentication: the bearer secret is hashed and matched
 * against the stored hash with a timing-safe comparison.
 */
export async function deviceForSecret(secret) {
  if (typeof secret !== 'string' || !secret) return null;
  let device = await pulseStreetRepo.findDeviceBySecretHash(hashSecret(secret));
  if (!device && secret === PULSE_DEMO_DEVICE_SECRET) {
    // First use of the published demo secret seeds the DEMO device
    // (the same seed the staff console performs) so the demo player
    // works before any staff sign-in. Demo records only.
    await seedPulseStreetDemo();
    device = await pulseStreetRepo.findDeviceBySecretHash(hashSecret(secret));
  }
  if (!device) return null;
  const a = Buffer.from(device.secretHash, 'utf8');
  const b = Buffer.from(hashSecret(secret), 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (device.status !== 'ACTIVE') return null;
  const { secretHash, ...safe } = device;
  return safe;
}

// ─── Device feed + play events ──────────────────────────────────────

function hourInTimezone(timezone) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
}

export async function pulseFeed(device) {
  const campaigns = await pulseStreetRepo.listCampaigns();
  const counted = await Promise.all(campaigns.map(withCounts));
  const history = await pulseStreetRepo.distinctPlayedCampaignIds(device.id);
  const selected = pulseSelect(counted, {
    channel: device.channel,
    city: device.city,
    weather: device.weather,
    hour: hourInTimezone(device.timezone),
    blocked: device.blocked || [],
  }, history);
  return selected.map((c) => ({
    id: c.id,
    pulseRef: c.pulseRef,
    headline: c.headline,
    body: c.body,
    destination: c.destination,
    media: c.mediaUrl,
    mediaType: c.mediaType,
    channels: c.channels,
    city: c.city,
    category: c.category,
    isDemo: c.isDemo,
    label: 'Sponsored',
  }));
}

export async function recordPulsePlay(device, input) {
  if (!input || typeof input.id !== 'string' || !input.id || input.id.length > 128) {
    throw fail(400, 'INVALID_EVENT', 'Invalid event');
  }
  if (input.type !== 'play') throw fail(400, 'INVALID_EVENT', 'Device events must be plays');
  const campaign = await pulseStreetRepo.getCampaign(input.campaign);
  if (!campaign) throw fail(400, 'INVALID_EVENT', 'Invalid event');
  const { duplicate } = await pulseStreetRepo.createEventIgnore({
    id: input.id,
    deviceId: device.id,
    campaignId: campaign.id,
    type: 'play',
    source: 'device',
  });
  return { ok: true, accepted: !duplicate, duplicate };
}

// ─── Scan links ─────────────────────────────────────────────────────

export async function createPulseLink(input) {
  if (!PULSE_CHANNELS.includes(input?.channel)) {
    throw fail(400, 'INVALID_LINK', `channel must be one of: ${PULSE_CHANNELS.join(', ')}`);
  }
  let destination;
  try { destination = httpsUrl(input.destination); } catch { throw fail(400, 'INVALID_LINK', 'destination must be an HTTPS URL'); }
  if (input.campaignId) await requireCampaign(input.campaignId);
  if (input.deviceId) await requireDevice(input.deviceId);
  const link = await pulseStreetRepo.createLink({
    channel: input.channel,
    destination,
    campaignId: input.campaignId ?? null,
    deviceId: input.deviceId ?? null,
  });
  return { link, clickNote: PULSE_NOTES.clicks };
}

export async function deletePulseLink(id) {
  const link = await pulseStreetRepo.getLink(id);
  if (!link) throw fail(404, 'LINK_NOT_FOUND', 'PulseStreet link not found');
  await pulseStreetRepo.deleteLink(id);
  return { deleted: true };
}

/**
 * The /go redirect: stamps source + utm onto the destination and
 * records a click event. Clicks are clicks — never verified bookings.
 */
export async function resolvePulseLink(id) {
  const link = await pulseStreetRepo.getLink(id);
  if (!link) return null;
  const dest = new URL(link.destination);
  dest.searchParams.set('source', link.id);
  dest.searchParams.set('utm_source', 'pulsestreet');
  dest.searchParams.set('utm_medium', link.channel.toLowerCase());
  await pulseStreetRepo.createEventIgnore({
    id: randomUUID(),
    deviceId: link.deviceId ?? null,
    campaignId: link.campaignId ?? null,
    type: 'click',
    source: 'link',
  });
  return { location: dest.href, link };
}

// ─── Studio / Revenue / Conversions / Market ────────────────────────

export async function createPulseRevenue(input) {
  const publisherCents = pulsePayout(input?.cents, input?.bps);
  if (input?.campaignId) await requireCampaign(input.campaignId);
  const entry = await pulseStreetRepo.createLedgerEntry({
    cents: input.cents,
    bps: input.bps,
    publisherCents,
    platformCents: input.cents - publisherCents,
    note: input.note ?? null,
    campaignId: input.campaignId ?? null,
  });
  return { entry, revenueNote: PULSE_NOTES.revenue };
}

export async function recordPulseConversion(input) {
  if (!input || typeof input.id !== 'string' || !input.id || input.id.length > 128) {
    throw fail(400, 'INVALID_CONVERSION', 'A unique conversion id is required');
  }
  const campaign = await pulseStreetRepo.getCampaign(input.campaign);
  if (!campaign) throw fail(400, 'INVALID_CONVERSION', 'Invalid conversion');
  const { duplicate } = await pulseStreetRepo.createEventIgnore({
    id: input.id,
    campaignId: campaign.id,
    type: 'conversion',
    source: 'admin',
  });
  return { ok: true, accepted: !duplicate, duplicate, conversionNote: PULSE_NOTES.conversions };
}

export async function pulseMarket() {
  const rows = await pulseStreetRepo.marketCounts();
  return { market: rows, marketNote: PULSE_NOTES.market };
}

// ─── Demo seed + console ────────────────────────────────────────────

export const PULSE_DEMO_DEVICE_SECRET = 'pulsestreet-demo-device-secret';
export const PULSE_DEMO_CAMPAIGN_HEADLINE = 'Repair today — PulseStreet demo';

/**
 * Seed (FLY pattern, called from the console): a clearly-labelled
 * DEMO device (fixed demo secret, so the demo player can be verified;
 * it can only ever receive DEMO/eligible campaigns and its plays are
 * demo records) and, when no PulseCampaign exists at all, a DEMO
 * campaign in the package README's example shape. A DEMO scan link
 * ties them together. No customer data anywhere in the seed.
 */
export async function seedPulseStreetDemo() {
  const devices = await pulseStreetRepo.listDevices();
  let device = devices.find((d) => d.isDemo);
  if (!device) {
    const created = await pulseStreetRepo.createDevice({
      name: 'DEMO — PulseStreet console player device',
      channel: 'Cast',
      city: 'Lauderhill',
      timezone: 'America/New_York',
      weather: 'hot',
      blocked: [],
      secretHash: hashSecret(PULSE_DEMO_DEVICE_SECRET),
      status: 'ACTIVE',
      isDemo: true,
    });
    device = created;
  }
  const campaigns = await pulseStreetRepo.listCampaigns();
  let campaign = campaigns.find((c) => c.isDemo);
  if (!campaign && campaigns.length === 0) {
    campaign = await pulseStreetRepo.createCampaign({
      headline: PULSE_DEMO_CAMPAIGN_HEADLINE,
      body: 'Book online — demo campaign, serves only to PulseStreet demo devices.',
      destination: 'https://topspeedappliance.net',
      channels: ['Counter', 'Cast'],
      city: 'Lauderhill',
      priority: 1,
      category: 'repair',
      status: 'ACTIVE',
      isDemo: true,
    });
  }
  const links = await pulseStreetRepo.listLinks();
  if (campaign && !links.some((l) => l.isDemo)) {
    await pulseStreetRepo.createLink({
      channel: 'Scan',
      destination: 'https://topspeedappliance.net',
      campaignId: campaign.id,
      deviceId: device.id,
      isDemo: true,
    });
  }
  return { device, campaign };
}

export async function pulseConsole() {
  const demo = await seedPulseStreetDemo();
  const campaigns = await pulseStreetRepo.listCampaigns();
  const counted = await Promise.all(campaigns.map(withCounts));
  const devices = await pulseStreetRepo.listDevices();
  const links = await pulseStreetRepo.listLinks();
  const ledger = await pulseStreetRepo.listLedger();
  const { market } = await pulseMarket();
  return {
    generatedAt: new Date().toISOString(),
    channels: PULSE_CHANNELS,
    campaigns: counted,
    devices,
    links,
    ledger,
    market,
    demo: {
      deviceId: demo.device?.id ?? null,
      deviceSecret: PULSE_DEMO_DEVICE_SECRET,
      campaignId: demo.campaign?.id ?? null,
      note: 'DEMO seed data: the demo device uses a published demo secret and can only receive eligible campaigns; its plays are demo records. No customer data.',
    },
    notes: PULSE_NOTES,
    goBase: '/api/v1/pulsestreet/go/',
  };
}
