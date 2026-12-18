// AdStream OS by Ad Share (the Owner 2026-12-16). Super advanced tracking for
// Fly Stream by AdStream (text), PulseStream (display/video), Flywheel AI.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
// Events are session-scoped until ADSTREAM_OS_DATABASE_URL is configured;
// client events are not billing-grade. No invented impressions/revenue.
import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { weeklyCampaigns, campaignById, campaignsSummary, isoWeekKey } from '../data/flyCampaigns1000.js';
import { tuActivePromos, tuPublic, TU_ROTATE_SECONDS } from '../data/topsUpdates.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.ADSTREAM_OS_DATABASE_URL;
const events = []; const seen = new Set();
const CHANNELS = { fly: 'Fly Stream by AdStream (text)', pulse: 'PulseStream by AdStream (display/video)', flywheel: 'Flywheel AI Advertising (referral/review loop)', tops: 'Tops Updates by AdStream (house promos, Area 153)' };
const KINDS = ['impression','viewable','click','call','booking','referral','review'];
const counts = () => { const c = { total: events.length, byChannel: {}, byKind: {}, bookings: 0, calls: 0 };
  for (const e of events) { c.byChannel[e.channel] = (c.byChannel[e.channel]||0)+1; c.byKind[e.kind] = (c.byKind[e.kind]||0)+1;
    if (e.kind==='booking') c.bookings++; if (e.kind==='call') c.calls++; } return c; };
const catalog = { name: 'AdStream OS by Ad Share', version: '1.1.0', area: 139, console: '/adstream-os',
  channels: CHANNELS, kinds: KINDS,
  tracking: ['opaque attribution token per ad/service','impression + viewable dedup','click redirect','call-click + booking attribution into Book OS / Super Booking','Flywheel referral/review loop events','staff reports by channel/kind/service/city'],
  integrations: ['/ad-share','/pulsestream','/pulsestream-connect','/super-booking','/book-os','/two-way-marketing','/tops-updates'],
  campaigns1000: campaignsSummary(),
  gates: ['ADSTREAM_OS_DATABASE_URL persistence','signed agreement + verified domain before partner serving','verified viewability/fraud before billing','call-recording/number provisioning for answered-call proof','Stripe/settlement before paid campaigns/payouts'],
  note: 'Playback/client events are not proof of audience impressions or revenue. No demo data.' };
router.get('/adstream-os/health', (req,res)=>{ res.set('Cache-Control','no-store');
  res.json({ data: { ...catalog, persistent, counts: counts() } }); });
router.get('/adstream-os/catalog', (req,res)=>{ res.set('Cache-Control','no-store'); res.json({ data: catalog }); });
// Public event ingest with dedup (token+kind). Precise per-ad attribution.
router.post('/adstream-os/events', (req,res)=>{
  const b = req.body || {}; const channel = String(b.channel||''), kind = String(b.kind||'');
  if (!CHANNELS[channel] || !KINDS.includes(kind)) return res.status(400).json({ error: 'channel/kind invalid' });
  const token = String(b.token || randomBytes(16).toString('base64url')).slice(0,128);
  const key = token + ':' + kind;
  if (seen.has(key)) return res.json({ data: { recorded: false, deduped: true, token } });
  seen.add(key);
  events.push({ token, channel, kind, service: String(b.service||'').slice(0,80), city: String(b.city||'').slice(0,80),
    placement: String(b.placement||'').slice(0,80), bookingRef: String(b.bookingRef||'').slice(0,40), at: Math.floor(Date.now()/1000) });
  if (events.length > 5000) events.shift();
  res.json({ data: { recorded: true, token } }); });
// Attribution link builder: booking/call doors carry the token.
router.get('/adstream-os/attribution-link', (req,res)=>{
  const channel = String(req.query.channel||'fly'); if (!CHANNELS[channel]) return res.status(400).json({ error:'channel invalid' });
  const token = randomBytes(16).toString('base64url');
  const q = new URLSearchParams({ utm_source:'adstream-os', utm_medium:channel, ad_token:token,
    service:String(req.query.service||''), city:String(req.query.city||'') });
  res.json({ data: { token, channel, booking:'https://topspeedserviceos.com/super-booking?'+q,
    call:'tel:+18444607038', note:'Call-click is tracked; answered-call proof needs number provisioning gate.' } }); });

// 1,000 Google Search-style campaigns running weekly on Fly Stream (all platforms).
router.get('/adstream-os/campaigns', (req,res)=>{ res.set('Cache-Control','no-store');
  const week=/^\d{4}-W\d{2}$/.test(String(req.query.week||''))?String(req.query.week):isoWeekKey();
  const w=weeklyCampaigns(week); let list=w.campaigns;
  const q=String(req.query.q||'').toLowerCase(), svc=String(req.query.service||''), city=String(req.query.city||'');
  if(svc) list=list.filter(c=>c.service===svc); if(city) list=list.filter(c=>c.city===city);
  if(q) list=list.filter(c=>(c.id+' '+c.name+' '+c.keywords.map(k=>k.text).join(' ')).toLowerCase().includes(q));
  const limit=Math.min(Math.max(Number(req.query.limit)||50,1),1000);
  const offset=Math.max(Number(req.query.offset)||0,0);
  res.json({ data:{ summary:campaignsSummary(week), total:list.length, limit, offset,
    campaigns:list.slice(offset,offset+limit) } }); });
// Rotation feed for the FlyOS embed on every platform: deterministic 30s slots.
router.get('/adstream-os/campaigns/feed', (req,res)=>{ res.set('Cache-Control','no-store');
  const w=weeklyCampaigns(); const n=Math.min(Math.max(Number(req.query.n)||12,1),50);
  const slot=Math.floor(Date.now()/30000); const start=((slot*n)%w.campaigns.length+w.campaigns.length)%w.campaigns.length;
  const ads=Array.from({length:n},(_,i)=>w.campaigns[(start+i)%w.campaigns.length]).map(c=>({
    id:c.id, headline:c.headlines[0], headline2:c.headlines[2], description:c.descriptions[0],
    service:c.service, city:c.city, finalUrl:c.finalUrl, call:c.call, callUrl:c.callUrl, week:c.week }));
  res.json({ data:{ summary:campaignsSummary(w.week), slot, rotateSeconds:30, ads } }); });
router.get('/adstream-os/campaigns/:id', (req,res)=>{ res.set('Cache-Control','no-store');
  const c=campaignById(req.params.id); if(!c) return res.status(404).json({ error:'campaign not found' });
  res.json({ data:c }); });
// Tops Updates interconnect (Area 153, the Owner 2026-12-18 00:30 EST:
// "All interconnect with ad stream by ad share and flywheel
// advertising"). AdStream is the delivery layer: Tops Updates house
// promos are registered in AdStream's serving pattern here — the
// fleet footer embed reads through this AdStream/Tops Updates path,
// and Tops Updates impressions/clicks ingest as channel 'tops'
// events (deduped like every channel) for staff reports. Value
// exchange is denominated in Ad Share credits (promotional, never
// cash) in the Tops Updates console accounting.
router.get('/adstream-os/tops-updates/feed', (req,res)=>{ res.set('Cache-Control','no-store');
  const placement = String(req.query.placement||'footer');
  const surface = String(req.query.surface||'');
  const layout = String(req.query.layout||'');
  const city = String(req.query.city||'');
  const county = String(req.query.county||'');
  const door = String(req.query.door||'');
  const set = tuActivePromos({ placement, surface, layout: layout || undefined, city: city || undefined, county: county || undefined, door: door || undefined });
  const promos = set.map((p) => tuPublic(p, { placement, surface }));
  res.json({ data: { source: 'tops-updates', delivery: 'adstream-os', channel: 'tops', placement, surface: surface || null, door: door || null, rotateSeconds: TU_ROTATE_SECONDS, count: promos.length, promos, ads: promos } }); });
router.get('/adstream-os/console', ...staffGate, (req,res)=>{ res.set('Cache-Control','no-store');
  res.json({ data: { ...catalog, persistent, counts: counts(), recent: events.slice(-100) } }); });
router.get('/adstream-os/reports', ...staffGate, (req,res)=>{ res.set('Cache-Control','no-store');
  res.json({ data: { counts: counts(), billingGrade: false, note: catalog.note } }); });
export default router;
