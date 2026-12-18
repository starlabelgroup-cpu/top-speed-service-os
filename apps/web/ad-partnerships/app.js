'use strict';
/* Top Speed Ad Partnerships — Service OS V5 (Area 149) private workspace.
   Behaviour follows the supplied Operating Guide V1–V5 section by section;
   the fixed math (priority score §03, import rules §05, planner checks §06,
   payout balances §07, studio formats §08, booking rules §09–§10) mirrors
   the server core in apps/api/src/lib/adPartnershipsCore.js, whose tests
   govern. Workspaces save separately with revision checks (route contract).
   No money moves here and no partner is contacted from this page. */
const API = 'https://top-speed-service-os.vercel.app/api/v1/ad-partnerships';
const tok = () => localStorage.getItem('tsos_token') || '';
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : (d || 0); };
const uid = (p) => p + Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (ds, d) => { const x = new Date(ds + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const ICONS = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="9" cy="8" r="3.5"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19M16 5.5a3.5 3.5 0 010 6.5M17.5 14.7c1.7.5 2.7 1.8 3 4.3"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>',
  mega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 10v4h3l6 5V5l-6 5H4z"/><path d="M16 9a4 4 0 010 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 20V6M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/></svg>',
  dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3v18M16.5 6.5c-.8-1-2.4-1.5-4.5-1.5-2.8 0-4.5 1.3-4.5 3.2 0 4.6 9.4 2.4 9.4 6.6 0 2-1.9 3.2-4.9 3.2-2.2 0-3.9-.6-4.8-1.7"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 19l1-4L16.5 4.5a2.1 2.1 0 013 3L9 18l-4 1z"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 8a2 2 0 012-2h12a2 2 0 012 2v2a2.5 2.5 0 000 5v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2.5 2.5 0 000-5V8z"/><path d="M13 6v2M13 11v2M13 16v2"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 7l6 6 4-4 6 7"/><path d="M15 16h5v-5"/></svg>'
};
const NAV = [
  ['nav1', [['overview', 'Overview', 'grid'], ['opportunities', 'Opportunities', 'search'], ['partners', 'Partners', 'users'], ['inventory', 'Inventory', 'box']]],
  ['nav2', [['campaigns', 'Campaigns', 'mega'], ['approvals', 'Approvals', 'check']]],
  ['nav3', [['activity', 'Activity', 'chart'], ['reports', 'Reports', 'chart'], ['planner', 'Planner', 'cal']]],
  ['nav4', [['payouts', 'Payouts', 'dollar']]],
  ['nav5', [['studio', 'Creative Studio', 'pen']]],
  ['nav6', [['bookings', 'Bookings', 'ticket']]]
];
const STAGES = ['Research', 'Contacted', 'Negotiating', 'Onboarding', 'Active', 'Inactive'];
const CHANNELS = ['FlyStream', 'PulseStream', 'Ad Share Turbo'];
const C_STATUSES = ['Draft', 'Pending', 'Approved', 'Rejected', 'Active', 'Paused', 'Completed'];
const CONTACT_CHANNELS = ['Booking form', 'Phone', 'SMS', 'QR code', 'Walk-in', 'Other'];
const APPLIANCES = ['Refrigerator', 'Freezer', 'Washer', 'Dryer', 'Dishwasher', 'Oven or range', 'Ice maker', 'Cooktop', 'Wine cooler', 'Other'];
const B_STATUSES = ['Inquiry', 'Booked', 'Completed', 'Cancelled', 'Lost'];
const STARTERS = [
  ['Refrigerator', 'Fridge not cooling?', 'Request a refrigerator repair visit.'],
  ['Washer', 'Washer won’t drain?', 'Schedule a washer diagnostic.'],
  ['Dryer', 'Dryer taking too long?', 'Book a dryer service visit.'],
  ['Oven', 'Oven heating unevenly?', 'Ask about oven and range repair.'],
  ['Dishwasher', 'Dishes still dirty?', 'Schedule a dishwasher inspection.'],
  ['Property management', 'Appliance issues across multiple units?', 'Request service for your rental properties.']
];
let S = { space: 'Sample', revision: 0, ws: null, view: 'overview', days: 30, compare: new Set(), designId: '', plannerNeeds: false, bookingDays: 0, bookingCampaign: '', search: '' };

async function api(path, opts) {
  const r = await fetch(API + path, { ...(opts || {}), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(), ...((opts && opts.headers) || {}) } });
  if (r.status === 401) { S.ws = null; renderLocked(); throw new Error('unauthorized'); }
  return r.json();
}
async function load() {
  try {
    const j = await api('/workspace?space=' + encodeURIComponent(S.space));
    S.revision = j.data.revision; S.ws = j.data.workspace; render();
  } catch (e) { /* locked view already rendered */ }
}
async function save() {
  const j = await api('/workspace', { method: 'POST', body: JSON.stringify({ space: S.space, revision: S.revision, data: S.ws }) });
  if (j.data && j.data.saved) { S.revision = j.data.revision; return true; }
  alert('This workspace changed in another session (revision ' + (j.data ? j.data.revision : '?') + '). Reloading before you retry.');
  await load(); return false;
}
function renderLocked() {
  $('#app').innerHTML = '<section><div class="panel note"><h1>Staff sign-in required</h1><p>Ad Partnerships is a private owner workspace. Sign in with a staff account to load ' + esc(S.space) + ' data — nothing is shown signed out.</p><div class="bar"><a href="/sign-in?next=%2Fad-partnerships"><button class="primary" type="button">Sign in</button></a></div></div></section>';
  $('#authBtn').textContent = 'Staff sign-in';
}
function render() {
  if (!S.ws) return renderLocked();
  $('#authBtn').textContent = 'Signed in · ' + S.space;
  $('#crumbView').textContent = S.view[0].toUpperCase() + S.view.slice(1);
  for (const [id, items] of NAV) $('#' + id).innerHTML = items.map(([v, label, ic]) => '<button type="button" data-view="' + v + '" class="' + (S.view === v ? 'on' : '') + '">' + ICONS[ic] + esc(label) + (v === 'approvals' ? '<strong>' + S.ws.campaigns.filter((c) => c.status === 'Pending').length + '</strong>' : '') + '</button>').join('');
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { S.view = b.dataset.view; render(); }));
  const views = { overview: vOverview, opportunities: vOpportunities, partners: vPartners, inventory: vInventory, campaigns: vCampaigns, approvals: vApprovals, activity: vActivity, reports: vReports, planner: vPlanner, payouts: vPayouts, studio: vStudio, bookings: vBookings };
  (views[S.view] || vOverview)();
}
/* ---- guide math (mirrors server core; tests govern the server copy) ---- */
function priority(p) {
  let s = Math.min(5, Math.max(0, num(p.fit))) * 10 + 30 * Math.min(1, Math.max(0, num(p.monthlyVisits)) / 100000);
  if (String(p.trafficSource || '').trim() && String(p.verifiedDate || '').trim()) s += 10;
  if (String(p.contact || '').trim()) s += 10;
  return Math.min(100, Math.round(s));
}
const cpm = (price, visits) => (num(visits) > 0 ? round2(num(price) * 1000 / num(visits)) : null);
const partnerOf = (slotId) => { const s = S.ws.slots.find((x) => x.id === slotId); return s ? S.ws.partners.find((p) => p.id === s.partnerId) : null; };
const slotOf = (id) => S.ws.slots.find((x) => x.id === id);
const campaignOf = (id) => S.ws.campaigns.find((x) => x.id === id);
const inWin = (d, days) => d >= addDays(today(), -(days - 1)) && d <= today();
function sumAct(list) { const t = { impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0, share: 0 }; for (const e of list) { t.impressions += num(e.impressions); t.clicks += num(e.clicks); t.conversions += num(e.conversions); t.spend += num(e.spend); t.revenue += num(e.revenue); t.share += num(e.revenue) * num(e.share) / 100; } t.spend = round2(t.spend); t.revenue = round2(t.revenue); t.share = round2(t.share); return t; }
function balances() {
  const earned = {}, paid = {};
  for (const e of S.ws.activity) { const c = campaignOf(e.campaignId); if (!c) continue; const s = slotOf(c.slotId); if (!s) continue; earned[s.partnerId] = (earned[s.partnerId] || 0) + num(e.revenue) * num(e.share) / 100; }
  for (const p of S.ws.payments) paid[p.partnerId] = (paid[p.partnerId] || 0) + num(p.amount);
  const rows = S.ws.partners.map((p) => { const er = round2(earned[p.id] || 0), pa = round2(paid[p.id] || 0); return { partner: p, earned: er, paid: pa, outstanding: round2(Math.max(0, er - pa)), credit: round2(Math.max(0, pa - er)) }; }).filter((r) => r.earned > 0 || r.paid > 0);
  return { rows, totalOutstanding: round2(rows.reduce((s, r) => s + r.outstanding, 0)), totalCredit: round2(rows.reduce((s, r) => s + r.credit, 0)) };
}
function conflicts() {
  const el = S.ws.campaigns.filter((c) => ['Pending', 'Approved', 'Active'].includes(c.status));
  const segs = (c) => { const out = []; const s = toMin(c.startTime), e = toMin(c.endTime); for (let d = dayNum(c.startDate) - 1; d <= dayNum(c.endDate); d++) { if (e > s) out.push([d * 1440 + s, d * 1440 + e]); else out.push([d * 1440 + s, (d + 1) * 1440 + e]); } return out; };
  const out = [];
  for (let i = 0; i < el.length; i++) for (let j = i + 1; j < el.length; j++) {
    const a = el[i], b = el[j];
    const sameSlot = a.slotId && a.slotId === b.slotId;
    const sameReturn = a.channel === 'Ad Share Turbo' && b.channel === 'Ad Share Turbo' && String(a.returnPlacement || '').trim() && String(a.returnPlacement).trim().toLowerCase() === String(b.returnPlacement || '').trim().toLowerCase();
    if (!sameSlot && !sameReturn) continue;
    const hit = segs(a).some((sa) => segs(b).some((sb) => sa[0] < sb[1] && sb[0] < sa[1]));
    if (hit) out.push({ a, b, reason: sameSlot ? 'same slot, overlapping dates and hours' : 'identically named Turbo return placement' });
    else if (a.timeZone !== b.timeZone && a.startDate <= b.endDate && b.startDate <= a.endDate) out.push({ a, b, reason: 'different time zones — conservative review', reviewOnly: true });
  }
  return out;
}
const toMin = (t) => { const p = String(t || '00:00').split(':'); return num(p[0]) * 60 + num(p[1]); };
const dayNum = (ds) => Math.floor(Date.parse(ds + 'T00:00:00Z') / 86400000);
function budgetWarn(c) {
  const spent = round2(S.ws.activity.filter((e) => e.campaignId === c.id).reduce((s, e) => s + num(e.spend), 0));
  if (!(num(c.budget) > 0)) return null;
  if (spent > num(c.budget)) return 'exceeded'; if (spent === num(c.budget)) return 'exhausted'; if (spent / num(c.budget) >= 0.85) return 'warning: 85% spent'; return null;
}
const safeUrl = (u) => { try { return new URL(String(u || '')).protocol === 'https:'; } catch { return false; } };
/* ---- shared UI helpers ---- */
function head(title, sub, actions) { return '<div class="bar"><div><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div><div class="push"></div>' + (actions || '') + '</div>'; }
function table(cols, rows, emptyMsg) {
  if (!rows.length) return '<div class="panel table"><p>' + esc(emptyMsg || 'No records yet.') + '</p></div>';
  return '<div class="panel table"><div class="scroll"><table><thead><tr>' + cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div></div>';
}
function openForm(title, fieldsHtml, onSubmit, submitLabel) {
  $('#overlay').innerHTML = '<div class="overlay"><form id="modalForm"><div class="bar"><h3>' + esc(title) + '</h3><div class="push"></div><button type="button" class="plain" id="mfClose">Close</button></div><div class="fields">' + fieldsHtml + '</div><p role="alert" id="mfErr"></p><div class="bar actions"><button type="button" id="mfCancel">Cancel</button><button class="primary" type="submit">' + esc(submitLabel || 'Save') + '</button></div></form></div>';
  const close = () => { $('#overlay').innerHTML = ''; };
  $('#mfClose').onclick = close; $('#mfCancel').onclick = close;
  $('#modalForm').onsubmit = async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); const data = {}; fd.forEach((v, k) => { data[k] = v; }); try { await onSubmit(data); close(); } catch (e) { $('#mfErr').textContent = e.message; } };
}
const fld = (label, name, val, type, extra) => '<label>' + esc(label) + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + '></label>';
const fldSel = (label, name, val, options) => '<label>' + esc(label) + '<select name="' + name + '">' + options.map((o) => '<option value="' + esc(o) + '"' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
const fldArea = (label, name, val, rows) => '<label>' + esc(label) + '<textarea name="' + name + '" rows="' + (rows || 3) + '">' + esc(val || '') + '</textarea></label>';

/* ------------------------------- §05 Overview ------------------------------- */
function sparkSvg(vals, color) {
  if (!vals.length) return '';
  const max = Math.max(...vals, 1), pts = vals.map((v, i) => (i / Math.max(vals.length - 1, 1)) * 100 + ',' + (36 - (v / max) * 32)).join(' ');
  return '<span class="spark"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.5"/></svg></span>';
}
function delta(cur, prev) {
  if (!prev) return cur > 0 ? '<span class="gain">' + ICONS.up + 'new</span>' : '<span class="badge">—</span>';
  const pct = Math.round((cur - prev) / prev * 1000) / 10;
  return '<span class="' + (pct >= 0 ? 'gain' : 'loss') + '">' + (pct >= 0 ? ICONS.up : ICONS.down) + Math.abs(pct) + '%</span> vs prior ' + S.days + ' days';
}
function vOverview() {
  const cur = S.ws.activity.filter((e) => inWin(e.date, S.days));
  const prevEnd = addDays(today(), -S.days);
  const prev = S.ws.activity.filter((e) => e.date >= addDays(today(), -(2 * S.days - 1)) && e.date <= prevEnd);
  const t = sumAct(cur), p = sumAct(prev);
  const byDay = {}; for (let i = S.days - 1; i >= 0; i--) byDay[addDays(today(), -i)] = 0;
  for (const e of cur) if (e.date in byDay) byDay[e.date] += num(e.impressions);
  const mix = {}; for (const e of cur) { const c = campaignOf(e.campaignId); const ch = c ? c.channel : 'Unknown'; mix[ch] = (mix[ch] || 0) + num(e.spend); }
  const mixTotal = Object.values(mix).reduce((a, b) => a + b, 0) || 1;
  const mixColors = { 'FlyStream': '#2563eb', 'PulseStream': '#14b8a6', 'Ad Share Turbo': '#f59e0b' };
  const ringBg = Object.entries(mix).map(([k, v], i, arr) => { const from = arr.slice(0, i).reduce((s, x) => s + x[1], 0) / mixTotal * 360; const to = from + v / mixTotal * 360; return (mixColors[k] || '#8190ab') + ' ' + from + 'deg ' + to + 'deg'; }).join(',');
  const stat = (label, val, d, spark) => '<div class="panel stat">' + esc(label) + '<h2>' + val + '</h2><div class="row">' + d + '</div>' + (spark || '') + '</div>';
  const due = S.ws.partners.filter((x) => x.followUpDate && x.followUpDate <= today() && x.stage !== 'Active' && x.stage !== 'Inactive');
  $('#app').innerHTML = head('Overview', 'Performance for the last ' + S.days + ' days in the ' + S.space + ' workspace. ' + (S.space === 'Sample' ? 'Sample contains fictional partners and illustrative performance.' : 'Live records only — no demo activity.'), '<select id="daysSel">' + [7, 14, 30, 60].map((d) => '<option value="' + d + '"' + (d === S.days ? ' selected' : '') + '>Last ' + d + ' days</option>').join('') + '</select>')
    + '<section class="cards">'
    + stat('IMPRESSIONS', t.impressions.toLocaleString(), delta(t.impressions, p.impressions), sparkSvg(Object.values(byDay), '#2563eb'))
    + stat('CLICKS', t.clicks.toLocaleString(), delta(t.clicks, p.clicks))
    + stat('CONVERSIONS', t.conversions.toLocaleString(), delta(t.conversions, p.conversions))
    + stat('SPEND', money(t.spend), delta(t.spend, p.spend))
    + '</section>'
    + '<section class="charts"><div class="panel"><div class="bar"><h3>Trend — impressions</h3></div><div class="plot">'
    + [0.25, 0.5, 0.75, 1].map((f) => '<div class="gridline" style="bottom:' + f * 100 + '%"><span>' + Math.round(Math.max(...Object.values(byDay), 1) * f).toLocaleString() + '</span></div>').join('')
    + Object.entries(byDay).map(([d, v], i, arr) => { const max = Math.max(...arr.map((x) => x[1]), 1); return '<i data-tip="' + d + ': ' + v.toLocaleString() + '" style="left:' + (i / Math.max(arr.length - 1, 1)) * 100 + '%;background:#2563eb;height:' + Math.max(2, v / max * 100) + '%;top:auto;bottom:0;width:3%">' + (i % Math.ceil(arr.length / 6) === 0 ? '<em>' + d.slice(5) + '</em>' : '') + '</i>'; }).join('')
    + '</div></div>'
    + '<div class="panel"><h3>Channel mix — spend</h3><div class="ring" style="background:conic-gradient(' + (ringBg || '#e1e6ee 0deg 360deg') + ')"><div><span><b>' + money(t.spend) + '</b>spend</span></div></div>'
    + Object.entries(mix).map(([k, v]) => '<div class="legend"><u style="background:' + (mixColors[k] || '#8190ab') + '"></u>' + esc(k) + '<span style="margin-left:auto">' + money(v) + '</span></div>').join('') + '</div></section>'
    + (due.length ? '<section><div class="panel note"><h3>Follow-ups due</h3>' + due.map((x) => '<p><b>' + esc(x.name) + '</b> — ' + esc(x.nextAction || 'Follow up') + ' · due ' + esc(x.followUpDate) + (x.followUpDate < today() ? ' (overdue)' : '') + '</p>').join('') + '</div></section>' : '')
    + '<section><div class="panel note"><h3>Owner workflow</h3><p>Research a prospective partner. Record its contact and traffic evidence. Onboard it and register an inventory slot. Create a campaign for that slot, review the creative, approve the placement and coordinate distribution externally. Record performance and jobs, then reconcile payments. Campaign activation records a decision in this app — publishing ads, buying inventory and paying partners still happen externally.</p></div></section>';
  $('#daysSel').onchange = (e) => { S.days = num(e.target.value, 30); render(); };
}
/* ---------------------------- §02 Opportunities ---------------------------- */
function vOpportunities() {
  const q = S.search.toLowerCase();
  let list = S.ws.partners.filter((p) => p.stage !== 'Active');
  if (q) list = list.filter((p) => (p.name + ' ' + p.category + ' ' + p.market).toLowerCase().includes(q));
  if (S._oppStage) list = list.filter((p) => p.stage === S._oppStage);
  if (S._oppMin) list = list.filter((p) => num(p.monthlyVisits) >= S._oppMin);
  list = [...list].sort((a, b) => priority(b) - priority(a));
  const rows = list.map((p) => '<tr data-id="' + p.id + '"><td><input type="checkbox" class="cmp" value="' + p.id + '"' + (S.compare.has(p.id) ? ' checked' : '') + ' aria-label="Compare ' + esc(p.name) + '"></td><td><b>' + esc(p.name) + '</b><br>' + esc(p.category) + '</td><td>' + esc(p.market) + '</td><td>' + num(p.monthlyVisits).toLocaleString() + '</td><td>' + num(p.fit) + ' / 5</td><td><b>' + priority(p) + '</b> / 100</td><td>' + (num(p.price) ? money(p.price) + '/mo' : '—') + '</td><td>' + (cpm(p.price, p.monthlyVisits) != null ? money(cpm(p.price, p.monthlyVisits)) : '—') + '</td><td><span class="badge ' + (p.stage === 'Negotiating' ? 'Pending' : '') + '">' + esc(p.stage) + '</span></td><td>' + (p.followUpDate && p.followUpDate <= today() ? '<span class="loss">' + esc(p.followUpDate) + (p.followUpDate < today() ? ' overdue' : ' due') + '</span>' : esc(p.followUpDate || '—')) + '</td></tr>').join('');
  $('#app').innerHTML = head('Opportunities', 'Research high-traffic websites and appliance-related businesses. Priority estimates which prospect to research first — it does not predict a sale. The site does not crawl the web or verify media kits automatically.', '<button class="primary" id="addOpp" type="button">Add prospect</button><button id="cmpBtn" type="button">Compare selected</button>')
    + '<section><div class="panel table"><div class="bar"><input id="oppSearch" type="search" placeholder="Search name, category or market" value="' + esc(S.search) + '"><select id="oppStage"><option value="">All stages</option>' + STAGES.filter((s) => s !== 'Active').map((s) => '<option' + (S._oppStage === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><input id="oppMin" type="number" min="0" placeholder="Min monthly visits" value="' + (S._oppMin || '') + '"></div>'
    + table(['', 'Prospect', 'Market', 'Monthly visits', 'Repair fit', 'Priority', 'Price', 'Per 1,000 visits', 'Stage', 'Follow-up'], rows ? [rows] : [], 'No prospects match. Add one to start research.') + '</div></section>'
    + '<section><div class="panel note"><h3>Research checklist</h3><p>Ask for a current media kit, monthly visits, service-area coverage, available placement types, pricing and a named contact. Record the website, source, verification date, market and notes. A high traffic count alone does not establish local repair demand.</p></div></section>';
  $('#oppSearch').onchange = () => { S.search = $('#oppSearch').value; render(); };
  $('#oppStage').onchange = () => { S._oppStage = $('#oppStage').value; render(); };
  $('#oppMin').onchange = () => { S._oppMin = num($('#oppMin').value); render(); };
  document.querySelectorAll('.cmp').forEach((cb) => cb.onchange = () => { cb.checked ? S.compare.add(cb.value) : S.compare.delete(cb.value); });
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = (e) => { if (e.target.tagName !== 'INPUT') partnerForm(S.ws.partners.find((p) => p.id === tr.dataset.id)); });
  $('#cmpBtn').onclick = () => { if (S.compare.size < 2) { alert('Select at least two records to compare.'); return; } vCompare(); };
  $('#addOpp').onclick = () => partnerForm(null);
}
function vCompare() {
  const list = [...S.compare].map((id) => S.ws.partners.find((p) => p.id === id)).filter(Boolean);
  const fields = [['Category', (p) => p.category], ['Market', (p) => p.market], ['Monthly visits', (p) => num(p.monthlyVisits).toLocaleString()], ['Repair fit', (p) => num(p.fit) + ' / 5'], ['Priority', (p) => priority(p) + ' / 100'], ['Monthly price', (p) => money(p.price)], ['Per 1,000 visits', (p) => cpm(p.price, p.monthlyVisits) != null ? money(cpm(p.price, p.monthlyVisits)) : '—'], ['Proposed share', (p) => num(p.share) + '%'], ['Stage', (p) => p.stage], ['Contact', (p) => p.contact || '—'], ['Source', (p) => p.trafficSource || '—'], ['Verified', (p) => p.verifiedDate || '—']];
  $('#app').innerHTML = head('Compare prospects', 'Fields side by side, including price per thousand site visits.', '<button id="backOpp" type="button">Show all</button>')
    + '<section>' + table(['Field', ...list.map((p) => p.name)], fields.map(([label, f]) => '<tr><td><b>' + esc(label) + '</b></td>' + list.map((p) => '<td>' + esc(f(p)) + '</td>').join('') + '</tr>')) + '</section>';
  $('#backOpp').onclick = () => { S.view = 'opportunities'; render(); };
}
function partnerForm(p) {
  const isNew = !p; p = p || { stage: 'Research', fit: 3, share: 15 };
  openForm(isNew ? 'Add prospect' : 'Partner — ' + p.name,
    fld('Name', 'name', p.name, 'text', 'required') + fld('Category', 'category', p.category) + fld('Website', 'website', p.website) + fld('Contact', 'contact', p.contact)
    + fld('Monthly visits', 'monthlyVisits', p.monthlyVisits, 'number', 'min="0"') + fld('Repair fit (1–5)', 'fit', p.fit, 'number', 'min="0" max="5"')
    + fld('Traffic source', 'trafficSource', p.trafficSource) + fld('Verification date', 'verifiedDate', p.verifiedDate, 'date')
    + fld('Market', 'market', p.market) + fldSel('Stage', 'stage', p.stage, STAGES)
    + fld('Monthly price ($)', 'price', p.price, 'number', 'min="0" step="0.01"') + fld('Proposed share (%)', 'share', p.share, 'number', 'min="0" max="100" step="0.01"')
    + fld('Respondent', 'respondent', p.respondent) + fld('Next action', 'nextAction', p.nextAction)
    + fld('Follow-up date', 'followUpDate', p.followUpDate, 'date') + fldArea('Notes', 'notes', p.notes),
    async (d) => {
      const rec = { ...p, ...d, monthlyVisits: num(d.monthlyVisits), fit: num(d.fit), price: num(d.price), share: num(d.share) };
      if (!String(rec.name || '').trim()) throw new Error('Name is required.');
      if (isNew) { rec.id = uid('p'); S.ws.partners.push(rec); } else Object.assign(S.ws.partners.find((x) => x.id === p.id), rec);
      if (await save()) render();
    }, isNew ? 'Add prospect' : 'Save partner');
}
/* -------------------------------- §02 Partners ------------------------------ */
function vPartners() {
  const list = S.ws.partners.filter((p) => p.stage === 'Active' || p.stage === 'Inactive');
  const rows = list.map((p) => { const slots = S.ws.slots.filter((s) => s.partnerId === p.id).length; const camps = S.ws.campaigns.filter((c) => { const s = slotOf(c.slotId); return s && s.partnerId === p.id; }).length; return '<tr data-id="' + p.id + '"><td><b>' + esc(p.name) + '</b><br>' + esc(p.category) + '</td><td>' + esc(p.contact || '—') + '</td><td>' + esc(p.market) + '</td><td>' + slots + '</td><td>' + camps + '</td><td>' + num(p.share) + '%</td><td><span class="badge ' + (p.stage === 'Active' ? 'Active' : '') + '">' + p.stage + '</span></td></tr>'; }).join('');
  $('#app').innerHTML = head('Partners', 'Active partners leave the prospect list. Mark unavailable partners Inactive and review their scheduled campaigns in Planner.', '<button class="primary" id="addPartner" type="button">Onboard partner</button>')
    + '<section>' + table(['Partner', 'Contact', 'Market', 'Slots', 'Campaigns', 'Default share', 'Stage'], rows ? [rows] : [], 'No active partners yet. Onboard a prospect from Opportunities by setting its stage to Active.') + '</section>';
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => partnerForm(S.ws.partners.find((p) => p.id === tr.dataset.id)));
  $('#addPartner').onclick = () => partnerForm(null);
}
/* ------------------------------- §03 Inventory ------------------------------ */
function vInventory() {
  const adv = S.ws.advertisers.map((a) => '<tr data-id="' + a.id + '"><td><b>' + esc(a.name) + '</b></td><td>' + esc(a.website) + '</td><td>' + esc(a.contact || '—') + '</td><td>' + esc(a.notes || '') + '</td></tr>').join('');
  const rows = S.ws.slots.map((s) => { const p = S.ws.partners.find((x) => x.id === s.partnerId); return '<tr data-id="' + s.id + '"><td><b>' + esc(s.name) + '</b><br>' + esc(s.type) + '</td><td>' + esc(p ? p.name : '—') + '</td><td>' + esc(s.location) + '</td><td>' + esc(s.market) + '</td><td>' + esc(s.slot) + '</td><td>' + esc(s.channel) + '</td><td>' + num(s.capacity) + '</td></tr>'; }).join('');
  $('#app').innerHTML = head('Inventory', 'Advertisers own campaigns. Inventory records name, partner, type, URL or address, market, slot, channel and monthly capacity. Use a separate slot if an assigned partner or channel changes — capacity is recorded for planning and is not automatically reserved.', '<button class="primary" id="addSlot" type="button">Add inventory slot</button><button id="addAdv" type="button">Add advertiser</button>')
    + '<section><h3>Advertisers</h3>' + table(['Advertiser', 'Website', 'Contact', 'Notes'], adv ? [adv] : [], 'No advertisers.') + '</section>'
    + '<section><h3>Inventory slots</h3>' + table(['Slot', 'Partner', 'URL / address', 'Market', 'Placement', 'Channel', 'Monthly capacity'], rows ? [rows] : [], 'No inventory slots yet.') + '</section>'
    + '<section><div class="panel note"><h3>Example placements</h3><p>Website homepage banner, parts search results, laundry-room screens, resident app and service newsletter.</p></div></section>';
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => { const s = S.ws.slots.find((x) => x.id === tr.dataset.id); if (s) slotForm(s); const a = S.ws.advertisers.find((x) => x.id === tr.dataset.id); if (a) advertiserForm(a); });
  $('#addSlot').onclick = () => slotForm(null);
  $('#addAdv').onclick = () => advertiserForm(null);
}
function advertiserForm(a) {
  const isNew = !a; a = a || {};
  openForm(isNew ? 'Add advertiser' : 'Advertiser — ' + a.name, fld('Name', 'name', a.name, 'text', 'required') + fld('Website', 'website', a.website) + fld('Contact', 'contact', a.contact) + fldArea('Notes', 'notes', a.notes),
    async (d) => { if (isNew) { d.id = uid('a'); S.ws.advertisers.push(d); } else Object.assign(S.ws.advertisers.find((x) => x.id === a.id), d); if (await save()) render(); });
}
function slotForm(s) {
  const isNew = !s; s = s || { channel: 'FlyStream', capacity: 1 };
  openForm(isNew ? 'Add inventory slot' : 'Slot — ' + s.name,
    fld('Name', 'name', s.name, 'text', 'required') + fldSel('Partner', 'partnerId', s.partnerId, S.ws.partners.map((p) => p.name)) + fld('Type', 'type', s.type) + fld('URL or address', 'location', s.location)
    + fld('Market', 'market', s.market) + fld('Slot', 'slot', s.slot) + fldSel('Channel', 'channel', s.channel, CHANNELS) + fld('Monthly capacity', 'capacity', s.capacity, 'number', 'min="0"') + fldArea('Notes', 'notes', s.notes),
    async (d) => { const partner = S.ws.partners.find((p) => p.name === d.partnerId); d.partnerId = partner ? partner.id : ''; d.capacity = num(d.capacity); if (isNew) { d.id = uid('s'); S.ws.slots.push(d); } else Object.assign(S.ws.slots.find((x) => x.id === s.id), d); if (await save()) render(); });
}

/* ------------------------------- §04 Campaigns ------------------------------ */
function creativeFields(cr) {
  cr = cr || {};
  return fld('Brand', 'cr_brand', cr.brand || 'Top Speed Appliance') + fld('Headline', 'cr_headline', cr.headline) + fld('Message', 'cr_message', cr.message) + fld('Call to action', 'cr_cta', cr.cta || 'Book service')
    + fld('Destination (HTTPS)', 'cr_destination', cr.destination || 'https://topspeedserviceos.com/super-booking') + fldSel('Format', 'cr_format', cr.format || 'Text', ['Text', 'Display', 'Video'])
    + fld('Media URL (HTTPS, display/video)', 'cr_mediaUrl', cr.mediaUrl) + fld('Background color', 'cr_bg', cr.bg || '#101b30', 'color') + fld('Market', 'cr_market', cr.market);
}
function readCreative(d) { return { brand: d.cr_brand, headline: d.cr_headline, message: d.cr_message, cta: d.cr_cta, destination: d.cr_destination, format: d.cr_format, mediaUrl: d.cr_mediaUrl, bg: d.cr_bg, market: d.cr_market }; }
function campaignForm(c, preset) {
  const isNew = !c;
  c = c || { status: 'Draft', channel: 'FlyStream', geography: 'Broward County', startTime: '08:00', endTime: '20:00', timeZone: 'America/New_York', budget: 1500, startDate: today(), endDate: addDays(today(), 30), creative: { brand: 'Top Speed Appliance', headline: '', message: '', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' }, ...(preset || {}) };
  openForm(isNew ? 'New campaign' : 'Campaign — ' + c.name,
    fld('Name (distinct)', 'name', c.name, 'text', 'required') + fldSel('Advertiser', 'advertiserId', (S.ws.advertisers.find((a) => a.id === c.advertiserId) || {}).name || '', S.ws.advertisers.map((a) => a.name))
    + fldSel('Inventory slot', 'slotId', (slotOf(c.slotId) || {}).name || '', S.ws.slots.map((s) => s.name)) + fldSel('Channel', 'channel', c.channel, CHANNELS)
    + fld('Geography', 'geography', c.geography) + fld('Budget ($)', 'budget', c.budget, 'number', 'min="0" step="0.01"')
    + fld('Start date', 'startDate', c.startDate, 'date') + fld('End date', 'endDate', c.endDate, 'date')
    + fld('Start time', 'startTime', c.startTime, 'time') + fld('End time', 'endTime', c.endTime, 'time')
    + fld('Time zone', 'timeZone', c.timeZone) + fld('Turbo return placement (Ad Share)', 'returnPlacement', c.returnPlacement)
    + fldSel('Status', 'status', c.status, C_STATUSES) + fldArea('Approval notes', 'approvalNotes', c.approvalNotes) + creativeFields(c.creative),
    async (d) => {
      const adv = S.ws.advertisers.find((a) => a.name === d.advertiserId); const slot = S.ws.slots.find((s) => s.name === d.slotId);
      const rec = { ...c, name: d.name, advertiserId: adv ? adv.id : '', slotId: slot ? slot.id : '', channel: d.channel, geography: d.geography, budget: num(d.budget), startDate: d.startDate, endDate: d.endDate, startTime: d.startTime, endTime: d.endTime, timeZone: d.timeZone, returnPlacement: d.returnPlacement, approvalNotes: d.approvalNotes, creative: readCreative(d) };
      if (!isNew && ['Approved', 'Active', 'Paused'].includes(c.status)) rec.status = 'Pending'; else rec.status = d.status;
      if (S.ws.campaigns.some((x) => x.id !== rec.id && x.name === rec.name)) throw new Error('Give each campaign a distinct name.');
      if (isNew) { rec.id = uid('c'); S.ws.campaigns.push(rec); } else Object.assign(S.ws.campaigns.find((x) => x.id === c.id), rec);
      if (await save()) render();
    });
}
function vCampaigns() {
  const rows = S.ws.campaigns.map((c) => { const p = partnerOf(c.slotId); const spent = round2(S.ws.activity.filter((e) => e.campaignId === c.id).reduce((s, e) => s + num(e.spend), 0)); const w = budgetWarn(c); return '<tr data-id="' + c.id + '"><td><b>' + esc(c.name) + '</b><br>' + esc(c.channel) + '</td><td>' + esc(p ? p.name : '—') + '</td><td>' + esc(c.geography) + '</td><td>' + esc(c.startDate) + ' → ' + esc(c.endDate) + '<br>' + esc(c.startTime) + '–' + esc(c.endTime) + ' ' + esc(c.timeZone) + '</td><td>' + money(c.budget) + '<br>' + money(spent) + ' spent' + (w ? '<br><span class="loss">' + esc(w) + '</span>' : '') + '</td><td><span class="badge ' + c.status + '">' + esc(c.status) + '</span></td></tr>'; }).join('');
  $('#app').innerHTML = head('Campaigns', 'Choose New campaign, use a saved template or start with a Creative Studio design. Geographic and time settings describe intended delivery — partner systems implement targeting and placement changes.', '<button class="primary" id="newCamp" type="button">New campaign</button><button id="fromTpl" type="button">Use template</button>')
    + '<section>' + table(['Campaign', 'Partner', 'Geography', 'Schedule', 'Budget', 'Status'], rows ? [rows] : [], 'No campaigns yet.') + '</section>';
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => campaignForm(S.ws.campaigns.find((c) => c.id === tr.dataset.id)));
  $('#newCamp').onclick = () => campaignForm(null);
  $('#fromTpl').onclick = () => {
    openForm('Start from a template', fldSel('Template', 'tpl', S.ws.templates.length ? S.ws.templates[0].name : '', S.ws.templates.map((t) => t.name)) + '<p class="note">Templates save targeting, creative, format and budget for repeat use. The three starter templates cover refrigerator repair, washer and dryer service, and a local repair exchange ($1,500, Broward County, 08:00–20:00 America/New_York). Change placeholder links before use.</p>',
      async (d) => { const t = S.ws.templates.find((x) => x.name === d.tpl); if (!t) throw new Error('No template available.'); campaignForm(null, { name: t.name + ' — ' + today(), channel: t.channel, geography: t.geography, startTime: t.startTime, endTime: t.endTime, timeZone: t.timeZone, budget: t.budget, creative: JSON.parse(JSON.stringify(t.creative)) }); });
  };
}
/* ------------------------------- §04 Approvals ------------------------------ */
function vApprovals() {
  const list = S.ws.campaigns.filter((c) => c.status === 'Pending');
  const rows = list.map((c) => { const p = partnerOf(c.slotId); const s = slotOf(c.slotId); const issues = approvalIssues(c); return '<tr data-id="' + c.id + '"><td><b>' + esc(c.name) + '</b><br>' + esc(c.channel) + ' · ' + esc(c.creative ? c.creative.headline || '' : '') + '</td><td>' + esc(p ? p.name : '—') + '<br>' + esc(s ? s.name : '') + '</td><td>' + esc(c.geography) + '<br>' + esc(c.startDate) + ' → ' + esc(c.endDate) + '</td><td>' + money(c.budget) + '</td><td>' + esc(c.creative ? c.creative.destination || '' : '') + '</td><td>' + (issues.length ? '<span class="loss">Missing: ' + esc(issues.join(', ')) + '</span>' : '<span class="gain">Ready</span>') + '</td><td><button type="button" class="primary act" data-act="Approved" data-id="' + c.id + '">Approve</button> <button type="button" class="act" data-act="Rejected" data-id="' + c.id + '">Reject</button></td></tr>'; }).join('');
  $('#app').innerHTML = head('Approvals', 'Review the audience, dates, partner, creative, URL, budget and return slot. Approval requires an active partner, budget, creative, destination and geography. Activate an approved campaign in Campaigns.', '')
    + '<section>' + table(['Campaign', 'Partner / slot', 'Geography & dates', 'Budget', 'Destination', 'Check', 'Decision'], rows ? [rows] : [], 'Nothing is waiting for approval.') + '</section>';
  document.querySelectorAll('.act').forEach((b) => b.onclick = async (e) => { e.stopPropagation(); const c = campaignOf(b.dataset.id); if (b.dataset.act === 'Approved') { const iss = approvalIssues(c); if (iss.length) { alert('Cannot approve — missing: ' + iss.join(', ')); return; } } c.status = b.dataset.act; if (await save()) render(); });
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => campaignForm(S.ws.campaigns.find((c) => c.id === tr.dataset.id)));
}
function approvalIssues(c) {
  const issues = []; const slot = slotOf(c.slotId); const partner = slot ? S.ws.partners.find((p) => p.id === slot.partnerId) : null;
  if (!slot) issues.push('inventory slot'); else if (!partner || partner.stage !== 'Active') issues.push('active partner');
  if (!(num(c.budget) > 0)) issues.push('budget');
  if (!((c.creative && String(c.creative.headline || '').trim()) || c.snapshotDesignId)) issues.push('creative');
  if (!safeUrl(c.creative && c.creative.destination)) issues.push('destination');
  if (!String(c.geography || '').trim()) issues.push('geography');
  return issues;
}
/* ------------------------------- §05 Activity ------------------------------- */
function vActivity() {
  const rows = [...S.ws.activity].sort((a, b) => b.date.localeCompare(a.date)).map((e) => { const c = campaignOf(e.campaignId); const share = round2(num(e.revenue) * num(e.share) / 100); return '<tr data-id="' + e.id + '"><td>' + esc(e.date) + '</td><td>' + esc(c ? c.name : e.campaignId) + '</td><td>' + esc(e.direction) + '</td><td>' + num(e.impressions).toLocaleString() + '</td><td>' + num(e.clicks).toLocaleString() + '</td><td>' + num(e.conversions) + '</td><td>' + money(e.spend) + '</td><td>' + money(e.revenue) + '</td><td>' + num(e.share) + '% (' + money(share) + ')</td><td>' + esc(e.source) + '</td></tr>'; }).join('');
  $('#app').innerHTML = head('Activity', 'Enter Activity once per reporting batch. Record the campaign, date, direction, impressions, clicks, conversions, spend, revenue, share percentage and source. Choose Inbound only for Ad Share Turbo. Click an entry to correct it.', '<button class="primary" id="addAct" type="button">Record activity</button><button id="impBtn" type="button">Import results</button>')
    + '<section>' + table(['Date', 'Campaign', 'Direction', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Revenue', 'Share', 'Source'], rows ? [rows] : [], 'No activity recorded. In the Live workspace this stays empty until real partner reports are entered.') + '</section>'
    + '<section><div class="panel note"><h3>Import rules</h3><p>Ten fields per row: Campaign ID, Date, Direction, Impressions, Clicks, Conversions, Spend, Revenue, Share (%), Source. Dates must be valid, not in the future, YYYY-MM-DD. Clicks cannot exceed impressions; share is 0–100. Imports compare campaign, date, direction and trimmed lowercase source against prior entries and rows in the same batch — duplicates are rejected. Reconcile manually entered totals before importing another report from the same partner.</p></div></section>';
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => activityForm(S.ws.activity.find((e) => e.id === tr.dataset.id)));
  $('#addAct').onclick = () => activityForm(null);
  $('#impBtn').onclick = () => importForm();
}
function activityForm(e) {
  const isNew = !e; e = e || { date: today(), direction: 'Outbound', impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0, share: 15, source: '' };
  openForm(isNew ? 'Record activity' : 'Correct activity entry',
    fldSel('Campaign', 'campaignId', (campaignOf(e.campaignId) || {}).name || '', S.ws.campaigns.map((c) => c.name)) + fld('Date', 'date', e.date, 'date')
    + fldSel('Direction', 'direction', e.direction, ['Outbound', 'Inbound']) + fld('Impressions', 'impressions', e.impressions, 'number', 'min="0"')
    + fld('Clicks', 'clicks', e.clicks, 'number', 'min="0"') + fld('Conversions', 'conversions', e.conversions, 'number', 'min="0"')
    + fld('Spend ($)', 'spend', e.spend, 'number', 'min="0" step="0.01"') + fld('Revenue ($)', 'revenue', e.revenue, 'number', 'min="0" step="0.01"')
    + fld('Share (%)', 'share', e.share, 'number', 'min="0" max="100" step="0.01"') + fld('Source', 'source', e.source, 'text', 'required'),
    async (d) => {
      const c = S.ws.campaigns.find((x) => x.name === d.campaignId); const rec = { ...e, campaignId: c ? c.id : '', date: d.date, direction: d.direction, impressions: num(d.impressions), clicks: num(d.clicks), conversions: num(d.conversions), spend: num(d.spend), revenue: num(d.revenue), share: num(d.share), source: d.source };
      if (rec.clicks > rec.impressions) throw new Error('Clicks cannot exceed impressions.');
      if (rec.date > today()) throw new Error('Date cannot be in the future.');
      if (isNew) { rec.id = uid('e'); S.ws.activity.push(rec); } else Object.assign(S.ws.activity.find((x) => x.id === e.id), rec);
      if (await save()) render();
    });
}
function importForm() {
  openForm('Import results', '<label style="grid-column:1/-1">CSV or tab-separated file<input type="file" id="impFile" accept=".csv,.tsv,.txt"></label>'
    + '<label style="grid-column:1/-1">…or paste rows with the original header<textarea id="impText" rows="7" placeholder="Campaign ID,Date,Direction,Impressions,Clicks,Conversions,Spend,Revenue,Share (%),Source"></textarea></label>'
    + '<div class="note" style="grid-column:1/-1"><div class="bar"><button type="button" id="tplBtn">Download template</button><button type="button" id="sampleBtn">Download sample CSV (training row)</button></div><p id="impResult"></p></div>',
    async () => { /* Run import does the work; submit simply closes */ }, 'Close');
  const run = async (csv) => {
    const r = await fetch(API + '/import', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: JSON.stringify({ space: S.space, csv }) });
    if (r.status === 401) { renderLocked(); return; }
    const j = await r.json();
    $('#impResult').innerHTML = 'Added ' + j.data.added + ' row(s).' + (j.data.rejected.length ? '<br>Rejected: ' + j.data.rejected.map((x) => 'row ' + x.row + ' — ' + esc(x.reason)).join('<br>') : '');
    if (j.data.added) await load();
  };
  const extra = document.createElement('button'); extra.type = 'button'; extra.className = 'primary'; extra.textContent = 'Run import';
  extra.onclick = async () => { const f = $('#impFile').files[0]; const csv = f ? await f.text() : $('#impText').value; if (!csv.trim()) { $('#impResult').textContent = 'Choose a file or paste rows first.'; return; } run(csv); };
  $('#modalForm .actions').prepend(extra);
  $('#tplBtn').onclick = () => { const rows = [['Campaign ID', 'Date', 'Direction', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Revenue', 'Share (%)', 'Source'].join(',')]; for (const c of S.ws.campaigns) rows.push([c.id, today(), 'Outbound', 0, 0, 0, 0, 0, (partnerOf(c.slotId) || {}).share || 0, ''].join(',')); download('activity-template.csv', rows.join('\n'), 'text/csv'); };
  $('#sampleBtn').onclick = async () => { const r = await fetch(API + '/sample-csv', { headers: { Authorization: 'Bearer ' + tok() } }); download('sample-training.csv', await r.text(), 'text/csv'); };
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
/* ------------------------------- §06 Reports -------------------------------- */
function vReports() {
  const rows = S.ws.campaigns.map((c) => {
    const all = S.ws.activity.filter((e) => e.campaignId === c.id); const win = all.filter((e) => inWin(e.date, S.days)); const t = sumAct(win);
    const lifetime = round2(all.reduce((s, e) => s + num(e.spend), 0)); const p = partnerOf(c.slotId);
    return { c, p, t, lifetime, remaining: round2(num(c.budget) - lifetime) };
  });
  const body = rows.map(({ c, p, t, lifetime, remaining }) => '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(p ? p.name : '—') + '</td><td>' + num(t.impressions).toLocaleString() + '</td><td>' + num(t.clicks).toLocaleString() + '</td><td>' + (t.impressions > 0 ? round2(100 * t.clicks / t.impressions) + '%' : '—') + '</td><td>' + num(t.conversions) + '</td><td>' + money(t.spend) + '</td><td>' + (t.conversions > 0 ? money(round2(t.spend / t.conversions)) : '—') + '</td><td>' + money(t.revenue) + '</td><td>' + money(t.share) + '</td><td>' + money(round2(t.revenue - t.share - t.spend)) + '</td><td>' + money(remaining) + (remaining < 0 ? ' (overrun)' : '') + '</td></tr>').join('');
  $('#app').innerHTML = head('Reports', 'Performance grouped by campaign and partner for the last ' + S.days + ' days. Remaining budget uses lifetime spending. Net revenue = attributed Activity revenue − partner share − ad spend (repair labor, parts and other operating costs are outside this calculation).', '<select id="daysSel">' + [7, 14, 30, 60].map((d) => '<option value="' + d + '"' + (d === S.days ? ' selected' : '') + '>Last ' + d + ' days</option>').join('') + '</select><button id="csvBtn" type="button">Export CSV</button>')
    + '<section>' + table(['Campaign', 'Partner', 'Impressions', 'Clicks', 'CTR', 'Conv.', 'Spend', 'Cost / conv.', 'Revenue', 'Partner share', 'Net', 'Remaining budget'], body ? [body] : [], 'No campaigns yet.') + '</section>';
  $('#daysSel').onchange = (e) => { S.days = num(e.target.value, 30); render(); };
  $('#csvBtn').onclick = () => { const headRow = 'Campaign,Partner,Impressions,Clicks,CTR,Conversions,Spend,Cost per conversion,Revenue,Partner share,Net revenue,Remaining budget'; const lines = rows.map(({ c, p, t, remaining }) => [c.name, p ? p.name : '', t.impressions, t.clicks, t.impressions > 0 ? round2(100 * t.clicks / t.impressions) + '%' : '-', t.conversions, t.spend, t.conversions > 0 ? round2(t.spend / t.conversions) : '-', t.revenue, t.share, round2(t.revenue - t.share - t.spend), remaining].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')); download('ad-partnerships-report.csv', headRow + '\n' + lines.join('\n'), 'text/csv'); };
}
/* ------------------------------- §06 Planner -------------------------------- */
function vPlanner() {
  const from = S.plFrom || addDays(today(), -30);
  const through = S.plThrough || addDays(today(), 60);
  const conf = conflicts();
  const confIds = new Set(); conf.forEach((x) => { if (!x.reviewOnly) { confIds.add(x.a.id); confIds.add(x.b.id); } });
  let list = S.ws.campaigns.filter((c) => c.startDate <= through && c.endDate >= from);
  if (S.plannerNeeds) list = list.filter((c) => confIds.has(c.id) || budgetWarn(c) || (partnerOf(c.slotId) || {}).stage === 'Inactive');
  const rows = list.map((c) => { const s = slotOf(c.slotId); const spent = round2(S.ws.activity.filter((e) => e.campaignId === c.id).reduce((x, e) => x + num(e.spend), 0)); const pct = num(c.budget) > 0 ? Math.min(100, round2(100 * spent / num(c.budget))) : 0; const w = budgetWarn(c); const p = partnerOf(c.slotId);
    return '<tr data-id="' + c.id + '"><td><b>' + esc(c.name) + '</b></td><td>' + esc(s ? s.name : '—') + '</td><td>' + esc(c.channel) + '</td><td>' + esc(c.geography) + '</td><td>' + esc(c.startDate) + ' → ' + esc(c.endDate) + '<br>' + esc(c.startTime) + '–' + esc(c.endTime) + ' ' + esc(c.timeZone) + '</td><td><span class="badge ' + c.status + '">' + c.status + '</span></td><td><div style="background:#e8edf3;border-radius:5px;height:10px;min-width:90px"><div style="background:#2563eb;height:10px;border-radius:5px;width:' + pct + '%"></div></div>' + money(spent) + ' / ' + money(c.budget) + (w ? '<br><span class="loss">' + esc(w) + '</span>' : '') + (p && p.stage === 'Inactive' ? '<br><span class="loss">inactive partner</span>' : '') + (confIds.has(c.id) ? '<br><span class="loss">conflict</span>' : '') + '</td></tr>'; }).join('');
  $('#app').innerHTML = head('Planner', 'Campaigns overlapping the chosen period, with slot, channel, geography, dates, daily hours, time zone, status and spending. Warnings do not pause delivery, prevent external double booking or automatically reserve a slot.', '<button class="primary" id="plApply" type="button">Apply dates</button>')
    + '<section><div class="panel"><div class="bar"><label>From <input type="date" id="plannerFrom" value="' + from + '"></label><label>Through <input type="date" id="plannerThrough" value="' + through + '"></label><label><input type="checkbox" id="needsOnly" ' + (S.plannerNeeds ? 'checked' : '') + '> Needs review only</label></div></div></section>'
    + '<section>' + table(['Campaign', 'Slot', 'Channel', 'Geography', 'Dates & hours', 'Status', 'Spending'], rows ? [rows] : [], 'No campaigns overlap this period.') + '</section>'
    + (conf.length ? '<section><div class="panel note"><h3>Conflict checks</h3>' + conf.map((x) => '<p><b>' + esc(x.a.name) + '</b> × <b>' + esc(x.b.name) + '</b> — ' + esc(x.reason) + '</p>').join('') + '<p>Back-to-back hours can share a slot. Overnight windows are split. Different time zones prompt conservative review rather than exact conversion.</p></div></section>' : '');
  $('#plApply').onclick = () => { S.plannerNeeds = $('#needsOnly').checked; S.plFrom = $('#plannerFrom').value; S.plThrough = $('#plannerThrough').value; render(); };
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => campaignForm(S.ws.campaigns.find((c) => c.id === tr.dataset.id)));
}
/* ------------------------------- §07 Payouts -------------------------------- */
function vPayouts() {
  const bal = balances();
  const rows = bal.rows.map((r) => '<tr><td><b>' + esc(r.partner.name) + '</b></td><td>' + money(r.earned) + '</td><td>' + money(r.paid) + '</td><td>' + money(r.outstanding) + '</td><td>' + money(r.credit) + '</td><td><button type="button" class="primary pay" data-id="' + r.partner.id + '">Record payment</button></td></tr>').join('');
  const hist = [...S.ws.payments].sort((a, b) => b.date.localeCompare(a.date)).map((p) => { const partner = S.ws.partners.find((x) => x.id === p.partnerId); return '<tr data-id="' + p.id + '"><td>' + esc(p.date) + '</td><td>' + esc(partner ? partner.name : '—') + '</td><td>' + money(p.amount) + '</td><td>' + esc(p.reference) + '</td><td>' + esc(p.notes || '') + '</td></tr>'; }).join('');
  $('#app').innerHTML = head('Payouts', 'Reconciles recorded partner entitlements with payments made externally, using all-time Activity linked through campaign, inventory and partner. A booking collection by itself cannot increase a payout. No money moves through this application — verify receipts independently.', '')
    + '<section class="cards"><div class="panel stat">OUTSTANDING<h2>' + money(bal.totalOutstanding) + '</h2><div class="row">Positive balances only</div></div><div class="panel stat">CREDIT<h2>' + money(bal.totalCredit) + '</h2><div class="row">Shown separately — credits never cancel another partner’s outstanding</div></div></section>'
    + '<section><h3>Partner balances</h3>' + table(['Partner', 'Earned', 'Recorded paid', 'Outstanding', 'Credit', ''], rows ? [rows] : [], 'No partner balances yet.') + '</section>'
    + '<section><h3>Payment history</h3>' + table(['Date', 'Partner', 'Amount', 'Reference', 'Notes'], hist ? [hist] : [], 'No payments recorded.') + '</section>'
    + '<section><div class="panel note"><h3>How balances work</h3><p>Earned sums each activity entry’s revenue × its recorded share rate, with the aggregate partner entitlement rounded to cents. Example: $123.45 revenue at 15% earns $18.52; recording a $20 external payment leaves a $1.48 credit. Use a distinct invoice or receipt reference for each payment to a partner — the reference check ignores capitalization. Choose a payment in history to correct its details.</p></div></section>';
  document.querySelectorAll('.pay').forEach((b) => b.onclick = () => paymentForm(b.dataset.id, null));
  document.querySelectorAll('#app tbody tr[data-id]').forEach((tr) => { if (tr.closest('section') && tr.querySelector('td')) tr.onclick = () => { const p = S.ws.payments.find((x) => x.id === tr.dataset.id); if (p) paymentForm(p.partnerId, p); }; });
}
function paymentForm(partnerId, payment) {
  const partner = S.ws.partners.find((p) => p.id === partnerId); const isNew = !payment; payment = payment || { date: today(), amount: '', reference: '', notes: '' };
  openForm('Record payment — ' + (partner ? partner.name : ''), fld('Amount ($)', 'amount', payment.amount, 'number', 'min="0" step="0.01" required') + fld('Paid date', 'date', payment.date, 'date') + fld('Reference (distinct per partner)', 'reference', payment.reference, 'text', 'required') + fldArea('Notes', 'notes', payment.notes),
    async (d) => {
      const ref = String(d.reference || '').trim().toLowerCase();
      if (S.ws.payments.some((p) => p.partnerId === partnerId && p.id !== payment.id && String(p.reference).trim().toLowerCase() === ref)) throw new Error('Duplicate payment reference for this partner (check ignores capitalization).');
      const rec = { ...payment, amount: num(d.amount), date: d.date, reference: d.reference, notes: d.notes, partnerId };
      if (isNew) { rec.id = uid('pay'); S.ws.payments.push(rec); } else Object.assign(S.ws.payments.find((x) => x.id === payment.id), rec);
      if (await save()) render();
    });
}

/* ---------------------------- §08 Creative Studio --------------------------- */
const CHANNEL_FORMATS = { 'FlyStream': ['Text'], 'PulseStream': ['Display', 'Video'], 'Ad Share Turbo': ['Text', 'Display', 'Video'] };
function designIssues(d) {
  const issues = []; const allowed = CHANNEL_FORMATS[d.channel] || [];
  if (!allowed.includes(d.format)) issues.push(d.channel + ' does not support ' + d.format + ' format');
  if (d.format === 'Text') { if (!String(d.headline || '').trim()) issues.push('headline is required for text'); if (!String(d.message || '').trim()) issues.push('message is required for text'); }
  if (d.format === 'Display' || d.format === 'Video') { if (!safeUrl(d.mediaUrl)) issues.push('a direct HTTPS media URL is required'); }
  if (!safeUrl(d.destination)) issues.push('destination must be a safe HTTPS URL');
  return issues;
}
function mockHtml(d, mode) {
  const media = d.format === 'Text' ? '' : (safeUrl(d.mediaUrl) ? (d.format === 'Video' ? '<video src="' + esc(d.mediaUrl) + '" muted loop playsinline></video>' : '<img src="' + esc(d.mediaUrl) + '" alt="">') : '<div class="emptyMedia">Add a direct HTTPS ' + (d.format === 'Video' ? 'video' : 'image') + ' URL</div>');
  return '<div class="mock ' + mode + '">' + media + '<div class="adbody" style="--ink:' + esc(d.bg || '#101b30') + '"><small style="margin:0;color:#9fb4d8">' + esc(d.brand || '') + (d.market ? ' · ' + esc(d.market) : '') + '</small><h2>' + esc(d.headline || '') + '</h2><p style="color:#dbe4f2">' + esc(d.message || '') + '</p><b>' + esc(d.cta || 'Book service') + '</b></div></div>';
}
function vStudio() {
  let d = S.ws.designs.find((x) => x.id === S.designId) || S.ws.designs[0];
  if (!d) { d = { id: '', name: 'Refrigerator', brand: 'Top Speed Appliance', serviceArea: 'Broward County', headline: 'Fridge not cooling?', message: 'Request a refrigerator repair visit.', cta: 'Book service', destination: 'https://topspeedserviceos.com/super-booking', channel: 'FlyStream', format: 'Text', mediaUrl: '', bg: '#101b30', market: 'Broward County' }; }
  const issues = designIssues(d);
  const lib = S.ws.designs.map((x) => '<tr data-id="' + x.id + '"><td><b>' + esc(x.name) + '</b></td><td>' + esc(x.channel) + '</td><td>' + esc(x.headline) + '</td><td>' + esc(x.market || '') + '</td></tr>').join('');
  $('#app').innerHTML = head('Creative Studio', 'Write ads, preview placements, save variations and create campaigns from designs. A brief is a text handoff — Studio does not render final video files, host supplied media or distribute ads.', '<button class="primary" id="saveDesign" type="button">Save design</button><button id="dupDesign" type="button">Duplicate as variation</button><button id="briefBtn" type="button">Export brief</button><button id="toCampaign" type="button">Create campaign</button>')
    + '<section><div class="panel"><div class="bar"><span>Starters:</span>' + STARTERS.map((s, i) => '<button type="button" class="starter" data-i="' + i + '">' + esc(s[0]) + '</button>').join('') + '</div></div></section>'
    + '<section class="studio"><div class="panel"><h3>Design</h3><div class="fields">'
    + fld('Design name', 'd_name', d.name) + fld('Brand', 'd_brand', d.brand)
    + fld('Service area', 'd_serviceArea', d.serviceArea) + fld('Market', 'd_market', d.market)
    + fld('Headline', 'd_headline', d.headline) + fld('Call to action', 'd_cta', d.cta)
    + fldArea('Message', 'd_message', d.message) + fld('Destination (HTTPS)', 'd_destination', d.destination)
    + fldSel('Channel', 'd_channel', d.channel, CHANNELS) + fldSel('Format', 'd_format', d.format, ['Text', 'Display', 'Video'])
    + fld('Media URL (direct HTTPS)', 'd_mediaUrl', d.mediaUrl) + '<label>Background color<input name="d_bg" type="color" value="' + esc(d.bg || '#101b30') + '"></label>'
    + '</div><p id="charCount"></p>' + (issues.length ? '<p role="alert">' + esc(issues.join('; ')) + '</p>' : '<p class="gain">Format checks pass</p>') + '</div>'
    + '<div class="panel"><h3>Previews</h3><div class="bar"><button type="button" class="pv on" data-pv="Website">Website</button><button type="button" class="pv" data-pv="Mobile">Mobile</button><button type="button" class="pv" data-pv="Screen">Screen</button></div><div id="pvWrap">' + mockHtml(d, 'Website') + '</div>'
    + (d.channel === 'FlyStream' ? '<p>FlyStream text: <b>' + esc((d.brand || '') + ' — ' + (d.headline || '') + ' ' + (d.message || '') + ' ' + (d.cta || '')) + '</b></p>' : '') + '</div></section>'
    + '<section><h3>Creative library</h3><div class="bar"><input id="libSearch" type="search" placeholder="Search by name, channel, headline or market"></div>' + table(['Design', 'Channel', 'Headline', 'Market'], lib ? [lib] : [], 'No saved designs yet. Save before switching designs.') + '</section>';
  const readForm = () => ({ id: d.id, name: $('#app [name=d_name]').value, brand: $('#app [name=d_brand]').value, serviceArea: $('#app [name=d_serviceArea]').value, market: $('#app [name=d_market]').value, headline: $('#app [name=d_headline]').value, cta: $('#app [name=d_cta]').value, message: $('#app [name=d_message]').value, destination: $('#app [name=d_destination]').value, channel: $('#app [name=d_channel]').value, format: $('#app [name=d_format]').value, mediaUrl: $('#app [name=d_mediaUrl]').value, bg: $('#app [name=d_bg]').value });
  const refreshPv = () => { const cur = readForm(); $('#pvWrap').innerHTML = mockHtml(cur, $('#pvWrap .mock') ? ($('#pvWrap .mock').className.replace('mock ', '') || 'Website') : 'Website'); const txt = (cur.headline || '') + ' ' + (cur.message || ''); const cc = $('#charCount'); if (cc) cc.textContent = 'Headline + message: ' + txt.trim().length + ' characters'; };
  document.querySelectorAll('#app .panel input, #app .panel textarea, #app .panel select').forEach((el) => el.addEventListener('input', refreshPv)); refreshPv();
  document.querySelectorAll('.pv').forEach((b) => b.onclick = () => { document.querySelectorAll('.pv').forEach((x) => x.classList.remove('on')); b.classList.add('on'); $('#pvWrap').innerHTML = mockHtml(readForm(), b.dataset.pv); });
  document.querySelectorAll('.starter').forEach((b) => b.onclick = () => { const s = STARTERS[num(b.dataset.i)]; const cur = readForm(); Object.assign(cur, { name: s[0], headline: s[1], message: s[2] }); S.ws.designs = S.ws.designs; upsertDesign(cur, true); });
  const upsertDesign = (rec, keepEditing) => { if (!rec.id) { rec.id = uid('d'); S.ws.designs.push(rec); } else { const ix = S.ws.designs.findIndex((x) => x.id === rec.id); if (ix >= 0) S.ws.designs[ix] = rec; else S.ws.designs.push(rec); } S.designId = rec.id; save().then((ok) => { if (ok || keepEditing) render(); }); };
  $('#saveDesign').onclick = () => upsertDesign(readForm());
  $('#dupDesign').onclick = () => { const cur = readForm(); cur.id = ''; cur.name = cur.name + ' — variation'; upsertDesign(cur); };
  $('#briefBtn').onclick = () => { const cur = readForm(); download((cur.name || 'design').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-brief.txt', ['Design: ' + cur.name, 'Brand: ' + cur.brand, 'Service area: ' + cur.serviceArea, 'Market: ' + cur.market, 'Channel: ' + cur.channel + ' (' + cur.format + ')', 'Headline: ' + cur.headline, 'Message: ' + cur.message, 'Call to action: ' + cur.cta, 'Destination: ' + cur.destination, cur.mediaUrl ? 'Media: ' + cur.mediaUrl : '', 'Background: ' + cur.bg].filter(Boolean).join('\n'), 'text/plain'); };
  $('#toCampaign').onclick = async () => { const cur = readForm(); const iss = designIssues(cur); if (iss.length) { alert('Fix the design first: ' + iss.join('; ')); return; } if (!cur.id) { cur.id = uid('d'); S.ws.designs.push(cur); S.designId = cur.id; await save(); } const snap = JSON.parse(JSON.stringify({ designId: cur.id, name: cur.name, brand: cur.brand, serviceArea: cur.serviceArea, headline: cur.headline, message: cur.message, cta: cur.cta, destination: cur.destination, channel: cur.channel, format: cur.format, mediaUrl: cur.mediaUrl || '', bg: cur.bg || '', market: cur.market || '', snapshotAt: today() })); campaignForm(null, { name: cur.name + ' — campaign', channel: cur.channel, creative: { brand: cur.brand, headline: cur.headline, message: cur.message, cta: cur.cta, destination: cur.destination, format: cur.format, mediaUrl: cur.mediaUrl, bg: cur.bg, market: cur.market }, snapshotDesignId: cur.id, snapshot: snap }); };
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => { S.designId = tr.dataset.id; render(); });
  $('#libSearch').oninput = (e) => { const q = e.target.value.toLowerCase(); document.querySelectorAll('#app tbody tr').forEach((tr) => { const x = S.ws.designs.find((dd) => dd.id === tr.dataset.id); tr.style.display = !x || (x.name + ' ' + x.channel + ' ' + x.headline + ' ' + (x.market || '')).toLowerCase().includes(q) ? '' : 'none'; }); };
}
/* ------------------------------- §09 Bookings -------------------------------- */
function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function vBookings() {
  let rows = S.ws.bookings;
  if (S.bookingCampaign) rows = rows.filter((b) => b.campaignId === S.bookingCampaign);
  if (S.bookingDays > 0) rows = rows.filter((b) => inWin(b.inquiryDate, S.bookingDays));
  const counts = { Inquiry: 0, Booked: 0, Completed: 0, Cancelled: 0, Lost: 0 }; let collected = 0;
  for (const b of rows) { counts[b.status] = (counts[b.status] || 0) + 1; collected += num(b.collected); }
  let spendRows = S.ws.activity; if (S.bookingCampaign) spendRows = spendRows.filter((e) => e.campaignId === S.bookingCampaign); if (S.bookingDays > 0) spendRows = spendRows.filter((e) => inWin(e.date, S.bookingDays));
  const spend = round2(spendRows.reduce((s, e) => s + num(e.spend), 0)); collected = round2(collected);
  const body = [...rows].sort((a, b) => b.inquiryDate.localeCompare(a.inquiryDate)).map((b) => { const c = campaignOf(b.campaignId); return '<tr data-id="' + b.id + '"><td><b>' + esc(b.reference) + '</b></td><td>' + esc(c ? c.name : '—') + '</td><td>' + esc(b.contactChannel) + '</td><td>' + esc(b.inquiryDate) + '</td><td>' + esc(b.appointmentDate || '—') + '</td><td>' + esc(b.appliance) + '</td><td>' + esc(b.cityZip || '—') + '</td><td><span class="badge ' + (b.status === 'Completed' ? 'Active' : b.status === 'Booked' ? 'Pending' : '') + '">' + b.status + '</span></td><td>' + (num(b.collected) ? money(b.collected) : '—') + '</td></tr>'; }).join('');
  $('#app').innerHTML = head('Bookings', 'Connect advertising to real appliance service outcomes. Inquiry records and completed job collections are tracked separately from partner-reported Activity — do not add these collections to partner-reported revenue for the same repairs.', '<button class="primary" id="addBooking" type="button">Record inquiry</button><button id="matchBtn" type="button">Match campaign</button>')
    + '<section class="cards"><div class="panel stat">INQUIRIES<h2>' + rows.length + '</h2><div class="row">' + counts.Inquiry + ' open · ' + counts.Booked + ' booked · ' + counts.Completed + ' completed</div></div>'
    + '<div class="panel stat">COLLECTED<h2>' + money(collected) + '</h2><div class="row">' + (counts.Completed ? money(round2(collected / counts.Completed)) + ' per completed repair' : '—') + '</div></div>'
    + '<div class="panel stat">COST PER COMPLETED<h2>' + (counts.Completed ? money(round2(spend / counts.Completed)) : '—') + '</h2><div class="row">Activity spend ' + money(spend) + ' in period</div></div>'
    + '<div class="panel stat">RETURN ON AD SPEND<h2>' + (spend > 0 ? (Math.round(collected / spend * 10) / 10) + '×' : '—') + '</div></div></section>'
    + '<section><div class="panel"><div class="bar"><select id="bkCampaign"><option value="">All campaigns</option>' + S.ws.campaigns.map((c) => '<option value="' + c.id + '"' + (S.bookingCampaign === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select><select id="bkDays">' + [[0, 'All time'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']].map(([v, l]) => '<option value="' + v + '"' + (S.bookingDays === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select><input id="bkSearch" type="search" placeholder="Search reference, appliance, status, area or campaign"></div></div></section>'
    + '<section>' + table(['Reference', 'Campaign', 'Channel', 'Inquiry', 'Appointment', 'Appliance', 'Area', 'Status', 'Collected'], body ? [body] : [], 'No booking records match.') + '</section>'
    + '<section><div class="panel note"><h3>Tracking URLs</h3>' + (S.ws.campaigns.length ? S.ws.campaigns.map((c) => { const p = partnerOf(c.slotId); const dest = (c.creative && c.creative.destination) || 'https://topspeedserviceos.com/super-booking'; const url = dest + (dest.includes('?') ? '&' : '?') + 'utm_source=' + slugify(p ? p.name : 'partner') + '&utm_medium=' + slugify(c.channel) + '&utm_campaign=' + slugify(c.name) + '&utm_id=' + c.id; return '<p><b>' + esc(c.name) + '</b><br>' + esc(url) + '</p>'; }).join('') : '<p>No campaigns yet.</p>') + '<p>Give the tagged link to the placement operator through your usual distribution process. Appointment dates are recorded here — this page does not dispatch technicians, sync CRM records or collect web conversions automatically.</p></div></section>';
  $('#bkCampaign').onchange = (e) => { S.bookingCampaign = e.target.value; render(); };
  $('#bkDays').onchange = (e) => { S.bookingDays = num(e.target.value); render(); };
  $('#bkSearch').oninput = (e) => { const q = e.target.value.toLowerCase(); document.querySelectorAll('#app tbody tr').forEach((tr) => { tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none'; }); };
  document.querySelectorAll('#app tbody tr').forEach((tr) => tr.onclick = () => bookingForm(S.ws.bookings.find((b) => b.id === tr.dataset.id)));
  $('#addBooking').onclick = () => bookingForm(null);
  $('#matchBtn').onclick = () => openForm('Match campaign', '<label style="grid-column:1/-1">Landing page URL or campaign ID<input name="input" required placeholder="https://…?utm_id=c2 or c2"></label><p class="note" style="grid-column:1/-1" id="matchOut"></p>',
    async (d) => { const r = await fetch(API + '/match', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: JSON.stringify({ space: S.space, input: d.input }) }); const j = await r.json(); if (j.data && j.data.campaign) { $('#matchOut').textContent = 'Matched: ' + j.data.campaign.name + ' (' + j.data.campaign.id + '). Use it in the inquiry form.'; throw new Error('Matched — copy the campaign, then close.'); } throw new Error('No campaign matches that link. Select one manually in the inquiry form.'); }, 'Match campaign');
}
function bookingForm(b) {
  const isNew = !b; b = b || { contactChannel: 'Booking form', inquiryDate: today(), appointmentDate: '', appliance: 'Refrigerator', status: 'Inquiry', collected: 0, campaignId: '' };
  openForm(isNew ? 'Record inquiry' : 'Booking — ' + b.reference,
    fld('Reference (lead or job number, no personal details)', 'reference', b.reference, 'text', 'required') + fldSel('Campaign', 'campaignId', (campaignOf(b.campaignId) || {}).name || '', ['', ...S.ws.campaigns.map((c) => c.name)])
    + fldSel('Contact channel', 'contactChannel', b.contactChannel, CONTACT_CHANNELS) + fld('Inquiry date', 'inquiryDate', b.inquiryDate, 'date')
    + fld('Appointment date (Booked)', 'appointmentDate', b.appointmentDate, 'date') + fld('City or ZIP', 'cityZip', b.cityZip)
    + fldSel('Appliance', 'appliance', b.appliance, APPLIANCES) + fldSel('Status', 'status', b.status, B_STATUSES)
    + fld('Collected ($, Completed only)', 'collected', b.collected, 'number', 'min="0" step="0.01"'),
    async (d) => {
      const c = S.ws.campaigns.find((x) => x.name === d.campaignId);
      const rec = { ...b, reference: d.reference, campaignId: c ? c.id : '', contactChannel: d.contactChannel, inquiryDate: d.inquiryDate, appointmentDate: d.appointmentDate, cityZip: d.cityZip, appliance: d.appliance, status: d.status, collected: num(d.collected) };
      const ref = String(rec.reference || '').trim().toLowerCase();
      if (!ref) throw new Error('A lead or job reference is required.');
      if (S.ws.bookings.some((x) => x.id !== rec.id && String(x.reference).trim().toLowerCase() === ref)) throw new Error('Duplicate reference (case-insensitive) — rejected.');
      if (rec.status === 'Booked' && !rec.appointmentDate) throw new Error('Booked requires an appointment date.');
      if (rec.appointmentDate && rec.appointmentDate < rec.inquiryDate) throw new Error('The visit cannot precede the inquiry.');
      if (rec.collected > 0 && rec.status !== 'Completed') throw new Error('Only a completed record can have positive collected revenue. Correct the amount if the status changes.');
      if (isNew) { rec.id = uid('b'); S.ws.bookings.push(rec); } else Object.assign(S.ws.bookings.find((x) => x.id === b.id), rec);
      if (await save()) render();
    });
}
/* ---------------------------------- boot ---------------------------------- */
for (const [id, items] of NAV) $('#' + id).innerHTML = items.map(([v, label, ic]) => '<button type="button" data-view="' + v + '">' + ICONS[ic] + esc(label) + '</button>').join('');
$('#spaceSel').onchange = (e) => { S.space = e.target.value; S.compare.clear(); load(); };
$('#globalSearch').addEventListener('change', (e) => { S.search = e.target.value; S.view = 'opportunities'; if (S.ws) render(); });
$('#menuBtn').onclick = () => { $('#side').classList.toggle('show'); };
$('#authBtn').onclick = () => { if (!S.ws) location.href = '/sign-in?next=%2Fad-partnerships'; };
load();
