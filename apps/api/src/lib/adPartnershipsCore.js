/**
 * Top Speed Ad Partnerships — Service OS V5 (Area 149)
 *
 * Business-logic core for the private Ad Partnerships workspace,
 * implemented exactly from the supplied package's Operating Guide
 * (Top-Speed-Ad-Partnerships-Guide, V1–V5, 12 sections) and the
 * expectations in its TEST-RESULTS (11 tests, 11 pass). The guide's
 * application map names these modules in the original source; they
 * are consolidated here in flagship-stack form:
 *
 *   results.js      -> priorityScore / costPerThousand (§03)
 *   extras.js       -> CSV import, validation, duplicates (§05)
 *   calculations.js -> reports, payouts, balances (§06, §07)
 *   operations.js   -> planner conflicts + budget checks (§06)
 *   creative.js     -> studio formats, safe URLs, snapshots (§08)
 *   attribution.js  -> tracking URLs, UTM match, bookings (§09, §10)
 *   model.js        -> workspace seeds: Sample + Live (§01)
 *
 * Money is handled in dollars with cent rounding exactly where the
 * guide specifies it (payout entitlements are rounded to cents in
 * aggregate). No money moves through this module — it records and
 * reconciles only, exactly as the guide states.
 */

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const str = (v) => (v == null ? '' : String(v));
export const todayStr = (d = new Date()) => d.toISOString().slice(0, 10);
export const addDays = (dateStr, days) => {
  const d = new Date(dateStr + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const dayNum = (dateStr) => Math.floor(Date.parse(dateStr + 'T00:00:00Z') / 86400000);
export const isValidDateStr = (s) => /^\d{4}-\d{2}-\d{2}$/.test(str(s)) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && todayStr(new Date(s + 'T12:00:00Z')) === s;

/* ------------------------------ §03 Scoring ------------------------------ */
// Priority = fit*10 (fit 1–5 → max 50) + 30*min(1, visits/100000)
//          + 10 dated source (source AND verification date) + 10 contact.
// Rounded to the nearest whole number and capped at 100.
export function priorityScore(p = {}) {
  const fit = Math.min(5, Math.max(0, num(p.fit)));
  const visits = Math.max(0, num(p.monthlyVisits));
  let score = fit * 10 + 30 * Math.min(1, visits / 100000);
  if (str(p.trafficSource).trim() && str(p.verifiedDate).trim()) score += 10;
  if (str(p.contact).trim()) score += 10;
  return Math.min(100, Math.round(score));
}
// Cost per 1,000 site visits: price × 1,000 ÷ visits (traffic comparison only).
export function costPerThousand(monthlyPrice, monthlyVisits) {
  const v = num(monthlyVisits); if (v <= 0) return null;
  return round2(num(monthlyPrice) * 1000 / v);
}

/* --------------------------- §04 Campaign rules -------------------------- */
export const CAMPAIGN_STATUSES = ['Draft', 'Pending', 'Approved', 'Rejected', 'Active', 'Paused', 'Completed'];
export const PARTNER_STAGES = ['Research', 'Contacted', 'Negotiating', 'Onboarding', 'Active', 'Inactive'];
export const CHANNELS = ['FlyStream', 'PulseStream', 'Ad Share Turbo'];

// Approval requires an active partner, budget, creative, destination and geography.
export function approvalIssues(ws, c) {
  const issues = [];
  const slot = (ws.slots || []).find((s) => s.id === c.slotId);
  const partner = slot ? (ws.partners || []).find((p) => p.id === slot.partnerId) : null;
  if (!slot) issues.push('inventory slot');
  else if (!partner || partner.stage !== 'Active') issues.push('active partner');
  if (!(num(c.budget) > 0)) issues.push('budget');
  const cr = c.creative || {};
  if (!str(cr.headline).trim() && !c.snapshotDesignId) issues.push('creative');
  if (!isSafeUrl(cr.destination)) issues.push('destination');
  if (!str(c.geography).trim()) issues.push('geography');
  return issues;
}
// Editing campaign details while Approved/Active/Paused returns it to Pending.
const DETAIL_KEYS = ['name', 'advertiserId', 'slotId', 'channel', 'geography', 'startDate', 'endDate', 'startTime', 'endTime', 'timeZone', 'budget', 'creative', 'returnPlacement'];
export function statusAfterEdit(campaign, patch) {
  if (['Approved', 'Active', 'Paused'].includes(campaign.status) && DETAIL_KEYS.some((k) => k in patch)) return 'Pending';
  return campaign.status;
}

/* ------------------------- §05 Activity + CSV import --------------------- */
export const DIRECTIONS = ['Inbound', 'Outbound'];
export const ACTIVITY_HEADER = ['Campaign ID', 'Date', 'Direction', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Revenue', 'Share (%)', 'Source'];

export function parseDelimited(text) {
  const src = str(text).replace(/\r\n?/g, '\n');
  const firstLine = src.split('\n').find((l) => l.trim() !== '') || '';
  const delim = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';
  const rows = []; let row = [], field = '', inQ = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQ) {
      if (ch === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === delim) { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  row.push(field); rows.push(row);
  return rows.filter((r) => r.some((f) => str(f).trim() !== ''));
}
const isInt = (s) => /^\d+$/.test(str(s).trim());
const isMoney = (s) => /^\d+(\.\d{1,2})?$/.test(str(s).trim());

export function validateActivityRow(fields, ws, today) {
  const errors = [];
  if (fields.length !== 10) return { ok: false, errors: [`expected 10 fields, got ${fields.length}`] };
  const [campaignId, date, direction, imp, clk, conv, spend, revenue, share, source] = fields.map((f) => str(f).trim());
  const campaign = (ws.campaigns || []).find((c) => c.id === campaignId);
  if (!campaign) errors.push(`unknown campaign ID "${campaignId}"`);
  if (!isValidDateStr(date)) errors.push(`invalid date "${date}"`);
  else if (date > today) errors.push('date is in the future');
  if (!DIRECTIONS.includes(direction)) errors.push(`unsupported direction "${direction}"`);
  for (const [label, v] of [['impressions', imp], ['clicks', clk], ['conversions', conv]]) if (!isInt(v)) errors.push(`${label} must be a nonnegative integer`);
  for (const [label, v] of [['spend', spend], ['revenue', revenue]]) if (!isMoney(v)) errors.push(`${label} must be a decimal amount with up to two decimal places`);
  if (!isMoney(share) || num(share) < 0 || num(share) > 100) errors.push('share must be between 0 and 100');
  if (isInt(imp) && isInt(clk) && num(clk) > num(imp)) errors.push('clicks cannot exceed impressions');
  if (!source) errors.push('source is required');
  if (errors.length) return { ok: false, errors };
  return { ok: true, entry: { campaignId, date, direction, impressions: num(imp), clicks: num(clk), conversions: num(conv), spend: num(spend), revenue: num(revenue), share: num(share), source } };
}
export const activityDupKey = (e) => `${e.campaignId}|${e.date}|${e.direction}|${str(e.source).trim().toLowerCase()}`;

// Import compares campaign, date, direction and trimmed lowercase source
// against prior entries and rows in the same batch. Invalid rows rejected.
export function importActivity(ws, text, today, idGen) {
  const rows = parseDelimited(text);
  const dataRows = (rows.length && rows[0].map((f) => str(f).trim().toLowerCase()).join('|') === ACTIVITY_HEADER.map((h) => h.toLowerCase()).join('|')) ? rows.slice(1) : rows;
  const seen = new Set((ws.activity || []).map(activityDupKey));
  const added = [], rejected = [];
  dataRows.forEach((fields, i) => {
    const v = validateActivityRow(fields, ws, today);
    if (!v.ok) { rejected.push({ row: i + 1, reason: v.errors.join('; ') }); return; }
    const key = activityDupKey(v.entry);
    if (seen.has(key)) { rejected.push({ row: i + 1, reason: 'duplicate (campaign, date, direction, source)' }); return; }
    seen.add(key); added.push({ id: idGen(), ...v.entry });
  });
  return { added, rejected };
}
// The guide's sample training row (§05), date = today.
export function sampleCsv(today) {
  return [...ACTIVITY_HEADER].join(',') + '\n' + ['c2', today, 'Inbound', 100, 15, 4, 25, 123.45, 15, 'Training batch'].join(',') + '\n';
}

/* ------------------------------ §06 Reports ------------------------------ */
export const inWindow = (date, days, today) => date >= addDays(today, -(days - 1)) && date <= today;
export function sumActivity(entries) {
  const t = { impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0, share: 0 };
  for (const e of entries) { t.impressions += num(e.impressions); t.clicks += num(e.clicks); t.conversions += num(e.conversions); t.spend += num(e.spend); t.revenue += num(e.revenue); t.share += num(e.revenue) * num(e.share) / 100; }
  t.spend = round2(t.spend); t.revenue = round2(t.revenue); t.share = round2(t.share);
  return t;
}
export function overview(ws, days, today) {
  const cur = (ws.activity || []).filter((e) => inWindow(e.date, days, today));
  const prevEnd = addDays(today, -days);
  const prev = (ws.activity || []).filter((e) => e.date >= addDays(today, -(2 * days - 1)) && e.date <= prevEnd);
  const byChannel = {};
  for (const e of cur) { const c = (ws.campaigns || []).find((x) => x.id === e.campaignId); const ch = c ? c.channel : 'Unknown'; byChannel[ch] = byChannel[ch] || { impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0 }; const b = byChannel[ch]; b.impressions += num(e.impressions); b.clicks += num(e.clicks); b.conversions += num(e.conversions); b.spend = round2(b.spend + num(e.spend)); b.revenue = round2(b.revenue + num(e.revenue)); }
  return { days, current: sumActivity(cur), prior: sumActivity(prev), byChannel };
}
export const ctr = (clicks, impressions) => (num(impressions) > 0 ? round2(100 * num(clicks) / num(impressions)) : null);
export const costPerConversion = (spend, conversions) => (num(conversions) > 0 ? round2(num(spend) / num(conversions)) : null);
export const netRevenue = (t) => round2(num(t.revenue) - num(t.share) - num(t.spend));
export function campaignReport(ws, days, today) {
  return (ws.campaigns || []).map((c) => {
    const all = (ws.activity || []).filter((e) => e.campaignId === c.id);
    const win = all.filter((e) => inWindow(e.date, days, today));
    const t = sumActivity(win);
    const lifetimeSpend = round2(all.reduce((s, e) => s + num(e.spend), 0));
    const slot = (ws.slots || []).find((s) => s.id === c.slotId);
    const partner = slot ? (ws.partners || []).find((p) => p.id === slot.partnerId) : null;
    return { campaignId: c.id, name: c.name, partner: partner ? partner.name : '', channel: c.channel, status: c.status, ...t, ctr: ctr(t.clicks, t.impressions), costPerConversion: costPerConversion(t.spend, t.conversions), net: netRevenue(t), budget: num(c.budget), lifetimeSpend, remainingBudget: round2(num(c.budget) - lifetimeSpend) };
  });
}

/* --------------------------- §06 Planner checks -------------------------- */
const toMin = (t) => { const [h, m] = str(t || '00:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
// Absolute-minute segments; overnight windows wrap past midnight.
export function campaignSegments(c) {
  const segs = []; const s = toMin(c.startTime), e = toMin(c.endTime);
  for (let d = dayNum(c.startDate) - 1; d <= dayNum(c.endDate); d++) {
    if (e > s) segs.push([d * 1440 + s, d * 1440 + e]);
    else segs.push([d * 1440 + s, (d + 1) * 1440 + e]);
  }
  return segs;
}
const segOverlap = (a, b) => a[0] < b[1] && b[0] < a[1]; // touching endpoints (back-to-back) do not overlap
export function findConflicts(ws) {
  const eligible = (ws.campaigns || []).filter((c) => ['Pending', 'Approved', 'Active'].includes(c.status));
  const conflicts = [];
  for (let i = 0; i < eligible.length; i++) for (let j = i + 1; j < eligible.length; j++) {
    const a = eligible[i], b = eligible[j];
    const sameSlot = a.slotId && a.slotId === b.slotId;
    const sameReturn = a.channel === 'Ad Share Turbo' && b.channel === 'Ad Share Turbo' && str(a.returnPlacement).trim() && str(a.returnPlacement).trim().toLowerCase() === str(b.returnPlacement).trim().toLowerCase();
    if (!sameSlot && !sameReturn) continue;
    const hit = campaignSegments(a).some((sa) => campaignSegments(b).some((sb) => segOverlap(sa, sb)));
    if (hit) conflicts.push({ a: a.id, b: b.id, reason: sameSlot ? 'same slot, overlapping dates and hours' : 'identically named Turbo return placement, overlapping dates and hours' });
    else if (a.timeZone !== b.timeZone && a.startDate <= b.endDate && b.startDate <= a.endDate) conflicts.push({ a: a.id, b: b.id, reason: 'different time zones — conservative review', reviewOnly: true });
  }
  return conflicts;
}
export function budgetWarning(campaign, lifetimeSpend) {
  const budget = num(campaign.budget); if (budget <= 0) return null;
  const spent = num(lifetimeSpend);
  if (spent > budget) return 'exceeded';
  if (spent === budget) return 'exhausted';
  if (spent / budget >= 0.85) return 'warning: 85% spent';
  return null;
}
export function planner(ws, from, through) {
  const rows = (ws.campaigns || []).filter((c) => c.startDate <= through && c.endDate >= from).map((c) => {
    const lifetimeSpend = round2((ws.activity || []).filter((e) => e.campaignId === c.id).reduce((s, e) => s + num(e.spend), 0));
    const slot = (ws.slots || []).find((s) => s.id === c.slotId);
    const partner = slot ? (ws.partners || []).find((p) => p.id === slot.partnerId) : null;
    const warnings = [];
    const bw = budgetWarning(c, lifetimeSpend); if (bw) warnings.push(bw);
    if (partner && partner.stage === 'Inactive') warnings.push('inactive partner');
    return { campaignId: c.id, name: c.name, slot: slot ? slot.name : '', channel: c.channel, geography: c.geography, startDate: c.startDate, endDate: c.endDate, startTime: c.startTime, endTime: c.endTime, timeZone: c.timeZone, status: c.status, budget: num(c.budget), lifetimeSpend, spentPct: num(c.budget) > 0 ? round2(100 * lifetimeSpend / num(c.budget)) : null, warnings };
  });
  return { rows, conflicts: findConflicts(ws) };
}

/* ------------------------------ §07 Payouts ------------------------------ */
// Earned: sum each partner's activity revenue × the recorded (historical)
// rate, aggregate rounded to cents. Paid: owner's payment records in cents.
// Outstanding sums positive balances only; credits never cancel another
// partner's outstanding balance. A booking collection alone cannot
// increase a payout — only Activity records count.
export function partnerBalances(ws) {
  const earnedBy = {}, paidBy = {};
  for (const e of ws.activity || []) {
    const c = (ws.campaigns || []).find((x) => x.id === e.campaignId); if (!c) continue;
    const slot = (ws.slots || []).find((s) => s.id === c.slotId); if (!slot) continue;
    earnedBy[slot.partnerId] = (earnedBy[slot.partnerId] || 0) + num(e.revenue) * num(e.share) / 100;
  }
  for (const p of ws.payments || []) paidBy[p.partnerId] = (paidBy[p.partnerId] || 0) + num(p.amount);
  const rows = (ws.partners || []).map((p) => {
    const earned = round2(earnedBy[p.id] || 0), paid = round2(paidBy[p.id] || 0);
    return { partnerId: p.id, name: p.name, earned, paid, outstanding: round2(Math.max(0, earned - paid)), credit: round2(Math.max(0, paid - earned)) };
  }).filter((r) => r.earned > 0 || r.paid > 0);
  return { rows, totalOutstanding: round2(rows.reduce((s, r) => s + r.outstanding, 0)), totalCredit: round2(rows.reduce((s, r) => s + r.credit, 0)) };
}
export function paymentError(ws, partnerId, payment, excludeId) {
  const ref = str(payment.reference).trim().toLowerCase();
  if (!ref) return 'a payment reference is required';
  const dup = (ws.payments || []).some((p) => p.partnerId === partnerId && p.id !== excludeId && str(p.reference).trim().toLowerCase() === ref);
  return dup ? 'duplicate payment reference for this partner (check ignores capitalization)' : null;
}

/* --------------------------- §08 Creative Studio ------------------------- */
export const FORMAT_TYPES = ['Text', 'Display', 'Video'];
export const CHANNEL_FORMATS = { 'FlyStream': ['Text'], 'PulseStream': ['Display', 'Video'], 'Ad Share Turbo': ['Text', 'Display', 'Video'] };
export function isSafeUrl(u) {
  const s = str(u).trim(); if (!s) return false;
  try { const url = new URL(s); return url.protocol === 'https:'; } catch { return false; }
}
export function validateDesign(d) {
  const issues = [];
  const allowed = CHANNEL_FORMATS[d.channel] || [];
  if (!allowed.length) issues.push('unknown channel');
  else if (!allowed.includes(d.format)) issues.push(`${d.channel} does not support ${d.format} format`);
  if (d.format === 'Text') { if (!str(d.headline).trim()) issues.push('headline is required for text'); if (!str(d.message).trim()) issues.push('message is required for text'); }
  if (d.format === 'Display' || d.format === 'Video') { if (!isSafeUrl(d.mediaUrl)) issues.push('a direct HTTPS media URL is required'); }
  if (!isSafeUrl(d.destination)) issues.push('destination must be a safe HTTPS URL');
  return issues;
}
// A campaign created from a design keeps an independent snapshot: the
// snapshot preserves the original creative when the library design changes.
export function snapshotDesign(design, snapshotAt) {
  return JSON.parse(JSON.stringify({ designId: design.id, name: design.name, brand: design.brand, serviceArea: design.serviceArea, headline: design.headline, message: design.message, cta: design.cta, destination: design.destination, channel: design.channel, format: design.format, mediaUrl: design.mediaUrl || '', bg: design.bg || '', market: design.market || '', snapshotAt }));
}
export const CREATIVE_STARTERS = [
  { key: 'refrigerator', name: 'Refrigerator', headline: 'Fridge not cooling?', message: 'Request a refrigerator repair visit.' },
  { key: 'washer', name: 'Washer', headline: 'Washer won’t drain?', message: 'Schedule a washer diagnostic.' },
  { key: 'dryer', name: 'Dryer', headline: 'Dryer taking too long?', message: 'Book a dryer service visit.' },
  { key: 'oven', name: 'Oven', headline: 'Oven heating unevenly?', message: 'Ask about oven and range repair.' },
  { key: 'dishwasher', name: 'Dishwasher', headline: 'Dishes still dirty?', message: 'Schedule a dishwasher inspection.' },
  { key: 'property', name: 'Property management', headline: 'Appliance issues across multiple units?', message: 'Request service for your rental properties.' },
];
export const STARTER_TEMPLATES = [
  { id: 't1', name: 'Refrigerator Repair', channel: 'FlyStream', geography: 'Broward County', startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, creative: { brand: 'Top Speed Appliance', headline: 'Fridge not cooling?', message: 'Request a refrigerator repair visit.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' } },
  { id: 't2', name: 'Washer and Dryer Service', channel: 'FlyStream', geography: 'Broward County', startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, creative: { brand: 'Top Speed Appliance', headline: 'Washer won’t drain?', message: 'Schedule a washer diagnostic.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' } },
  { id: 't3', name: 'Local Repair Exchange', channel: 'Ad Share Turbo', geography: 'Broward County', startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, creative: { brand: 'Top Speed Appliance', headline: 'Local repair exchange', message: 'Two-way advertising with a local partner.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' } },
];

/* ----------------------------- §09 Bookings ------------------------------ */
export const CONTACT_CHANNELS = ['Booking form', 'Phone', 'SMS', 'QR code', 'Walk-in', 'Other'];
export const APPLIANCES = ['Refrigerator', 'Freezer', 'Washer', 'Dryer', 'Dishwasher', 'Oven or range', 'Ice maker', 'Cooktop', 'Wine cooler', 'Other'];
export const BOOKING_STATUSES = ['Inquiry', 'Booked', 'Completed', 'Cancelled', 'Lost'];
const slug = (s) => str(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function trackingUrl(campaign, partner, base) {
  const dest = str(campaign.creative && campaign.creative.destination) || base || '';
  const sep = dest.includes('?') ? '&' : '?';
  return `${dest}${sep}utm_source=${slug(partner ? partner.name : 'partner')}&utm_medium=${slug(campaign.channel)}&utm_campaign=${slug(campaign.name)}&utm_id=${campaign.id}`;
}
// Match by utm_id from a pasted landing URL, or a bare campaign ID.
export function matchCampaign(ws, input) {
  const s = str(input).trim(); if (!s) return null;
  let id = s;
  try { const u = new URL(s); id = u.searchParams.get('utm_id') || s; } catch { /* bare ID */ }
  return (ws.campaigns || []).find((c) => c.id === id) || null;
}
export function bookingError(ws, b, excludeId) {
  const ref = str(b.reference).trim().toLowerCase();
  if (!ref) return 'a lead or job reference is required';
  if ((ws.bookings || []).some((x) => x.id !== excludeId && str(x.reference).trim().toLowerCase() === ref)) return 'duplicate reference (case-insensitive)';
  if (!BOOKING_STATUSES.includes(b.status)) return 'unsupported status';
  if (!CONTACT_CHANNELS.includes(b.contactChannel)) return 'unsupported contact channel';
  if (!APPLIANCES.includes(b.appliance)) return 'unsupported appliance';
  if (!isValidDateStr(b.inquiryDate)) return 'a valid inquiry date is required';
  if (b.status === 'Booked' && !b.appointmentDate) return 'Booked requires an appointment date';
  if (b.appointmentDate && b.appointmentDate < b.inquiryDate) return 'the visit cannot precede the inquiry';
  if (num(b.collected) > 0 && b.status !== 'Completed') return 'only a completed record can have positive collected revenue';
  return null;
}
// §10: Bookings selects jobs by inquiry date, totals their collections, and
// divides by Activity spending dated in the same period. Missing spend →
// ROAS dash (null); no completions → cost-per-completed dash (null).
export function bookingReport(ws, { campaignId = '', days = 0, today } = {}) {
  let rows = ws.bookings || [];
  if (campaignId) rows = rows.filter((b) => b.campaignId === campaignId);
  if (days > 0) rows = rows.filter((b) => inWindow(b.inquiryDate, days, today));
  const counts = { Inquiry: 0, Booked: 0, Completed: 0, Cancelled: 0, Lost: 0 };
  let collected = 0;
  for (const b of rows) { counts[b.status] = (counts[b.status] || 0) + 1; collected += num(b.collected); }
  let spendEntries = ws.activity || [];
  if (campaignId) spendEntries = spendEntries.filter((e) => e.campaignId === campaignId);
  if (days > 0) spendEntries = spendEntries.filter((e) => inWindow(e.date, days, today));
  const spend = round2(spendEntries.reduce((s, e) => s + num(e.spend), 0));
  collected = round2(collected);
  return { total: rows.length, counts, collected, spend, avgPerCompleted: counts.Completed > 0 ? round2(collected / counts.Completed) : null, costPerCompleted: counts.Completed > 0 ? round2(spend / counts.Completed) : null, roas: spend > 0 ? Math.round(collected / spend * 10) / 10 : null };
}

/* --------------------------- §01 Workspace seeds ------------------------- */
const empty = () => ({ advertisers: [], partners: [], slots: [], templates: [], campaigns: [], designs: [], activity: [], payments: [], bookings: [] });
// Live starts with the two Top Speed advertiser profiles and editable
// templates — and no demo activity (the package's first test).
export function liveWorkspace() {
  const ws = empty();
  ws.advertisers = [
    { id: 'a1', name: 'Top Speed Appliance', website: 'https://topspeedappliance.com', contact: '', notes: 'Residential + property-manager appliance repair, South Florida.' },
    { id: 'a2', name: 'Top Speed Service OS', website: 'https://topspeedserviceos.com', contact: '', notes: 'The Service OS platform advertiser profile.' },
  ];
  ws.templates = JSON.parse(JSON.stringify(STARTER_TEMPLATES));
  return ws;
}
// Sample: fictional partners and illustrative performance, incl. the §10
// worked example on campaign c2 (100 inquiries → 65 booked cumulative →
// 45 completed, 20 currently booked, 35 inquiries, $11,250 collected).
export function sampleWorkspace(today) {
  const ws = empty();
  ws.advertisers = [
    { id: 'a1', name: 'Top Speed Appliance', website: 'https://topspeedappliance.com', contact: '', notes: 'Sample workspace copy of the advertiser profile.' },
    { id: 'a2', name: 'Top Speed Service OS', website: 'https://topspeedserviceos.com', contact: '', notes: '' },
  ];
  ws.templates = JSON.parse(JSON.stringify(STARTER_TEMPLATES));
  ws.partners = [
    { id: 'p1', name: 'Sunshine Parts Supply', category: 'Parts supplier', website: 'https://sunshine-parts.example', contact: 'Maria Lopez', monthlyVisits: 80000, fit: 4, trafficSource: 'Media kit, Dec 2026', verifiedDate: addDays(today, -16), market: 'Broward County', stage: 'Active', price: 400, share: 15, notes: 'Homepage banner agreed in principle.', respondent: 'Maria Lopez', nextAction: 'Confirm January placement', followUpDate: addDays(today, 7) },
    { id: 'p2', name: 'Broward Laundry Rooms', category: 'Laundromat', website: 'https://broward-laundry.example', contact: 'James Carter', monthlyVisits: 42000, fit: 5, trafficSource: 'Owner report', verifiedDate: addDays(today, -9), market: 'Broward County', stage: 'Active', price: 300, share: 15, notes: 'Laundry-room screens in 6 locations.', respondent: 'James Carter', nextAction: 'Review screen creative', followUpDate: addDays(today, 3) },
    { id: 'p3', name: 'Palm Beach Property Group', category: 'Property manager', website: 'https://pbpg.example', contact: 'Alisha Grant', monthlyVisits: 26000, fit: 4, trafficSource: 'Media kit', verifiedDate: addDays(today, -5), market: 'Palm Beach County', stage: 'Negotiating', price: 250, share: 20, notes: 'Resident app placement proposed.', respondent: 'Alisha Grant', nextAction: 'Send revenue-share terms', followUpDate: addDays(today, -1) },
    { id: 'p4', name: 'SoFlo Home Journal', category: 'Repair publisher', website: 'https://soflo-home.example', contact: '', monthlyVisits: 120000, fit: 3, trafficSource: '', verifiedDate: '', market: 'Miami-Dade County', stage: 'Contacted', price: 0, share: 0, notes: 'Awaiting media kit.', respondent: '', nextAction: 'Request media kit', followUpDate: addDays(today, 2) },
  ];
  ws.slots = [
    { id: 's1', name: 'Parts Site Homepage Banner', partnerId: 'p1', type: 'Website homepage banner', location: 'https://sunshine-parts.example/', market: 'Broward County', slot: 'Homepage top', channel: 'PulseStream', capacity: 1, notes: '' },
    { id: 's2', name: 'Laundry Room Screens', partnerId: 'p2', type: 'Laundry-room screens', location: '6 laundromat locations, Broward', market: 'Broward County', slot: 'Screen rotation', channel: 'Ad Share Turbo', capacity: 4, notes: '' },
  ];
  const creative = { brand: 'Top Speed Appliance', headline: 'Fridge not cooling?', message: 'Request a refrigerator repair visit.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' };
  ws.campaigns = [
    { id: 'c1', name: 'Broward Fridge Repair — Parts Banner', advertiserId: 'a1', slotId: 's1', channel: 'PulseStream', geography: 'Broward County', startDate: addDays(today, -14), endDate: addDays(today, 16), startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, status: 'Active', approvalNotes: 'Approved in Sample for training.', creative: { ...creative, format: 'Display', mediaUrl: 'https://topspeedserviceos.com/banner-hero-web.jpg' }, snapshotDesignId: '', returnPlacement: '' },
    { id: 'c2', name: 'Laundry Screen Exchange', advertiserId: 'a1', slotId: 's2', channel: 'Ad Share Turbo', geography: 'Broward County', startDate: addDays(today, -21), endDate: addDays(today, 30), startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, status: 'Active', approvalNotes: 'Approved in Sample for training.', creative: { ...creative }, snapshotDesignId: '', returnPlacement: 'Top Speed Screen' },
  ];
  ws.designs = [
    { id: 'd1', name: 'Refrigerator', brand: 'Top Speed Appliance', serviceArea: 'Broward County', headline: 'Fridge not cooling?', message: 'Request a refrigerator repair visit.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', channel: 'FlyStream', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' },
    { id: 'd2', name: 'Washer', brand: 'Top Speed Appliance', serviceArea: 'Broward County', headline: 'Washer won’t drain?', message: 'Schedule a washer diagnostic.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', channel: 'FlyStream', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' },
  ];
  ws.activity = [
    { id: 'e1', campaignId: 'c1', date: addDays(today, -6), direction: 'Outbound', impressions: 5200, clicks: 210, conversions: 18, spend: 140, revenue: 900, share: 15, source: 'Partner report' },
    { id: 'e2', campaignId: 'c2', date: addDays(today, -4), direction: 'Inbound', impressions: 3100, clicks: 140, conversions: 11, spend: 60, revenue: 550, share: 15, source: 'Partner report' },
    { id: 'e3', campaignId: 'c1', date: addDays(today, -1), direction: 'Outbound', impressions: 6100, clicks: 260, conversions: 22, spend: 160, revenue: 1100, share: 15, source: 'Partner report' },
  ];
  ws.payments = [ { id: 'pay1', partnerId: 'p1', amount: 100, date: addDays(today, -2), reference: 'INV-1001', notes: 'Sample external payment record.' } ];
  // §10 worked example on c2: 100 inquiries, 45 completed × $250.
  const appliances = ['Refrigerator', 'Washer', 'Dryer', 'Dishwasher', 'Oven or range'];
  const channels = ['Booking form', 'Phone', 'SMS', 'QR code'];
  for (let i = 1; i <= 100; i++) {
    const status = i <= 45 ? 'Completed' : i <= 65 ? 'Booked' : 'Inquiry';
    ws.bookings.push({ id: 'b' + i, reference: 'LEAD-' + String(i).padStart(4, '0'), campaignId: 'c2', contactChannel: channels[i % 4], inquiryDate: addDays(today, -(i % 28)), appointmentDate: status === 'Booked' ? addDays(today, (i % 9) + 1) : '', cityZip: 'Fort Lauderdale 33311', appliance: appliances[i % 5], status, collected: status === 'Completed' ? 250 : 0 });
  }
  return ws;
}
export function seedWorkspace(name, today) { return name === 'Sample' ? sampleWorkspace(today) : liveWorkspace(); }
