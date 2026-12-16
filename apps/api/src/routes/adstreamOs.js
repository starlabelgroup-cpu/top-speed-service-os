// AdStream OS by Ad Share (Ramone 2026-12-16). Super advanced tracking for
// Fly Stream by AdStream (text), PulseStream (display/video), Flywheel AI.
// Mounted at shared /api/v1 — per-route gates only, NO unscoped auth.
// Events are session-scoped until ADSTREAM_OS_DATABASE_URL is configured;
// client events are not billing-grade. No invented impressions/revenue.
import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const persistent = !!process.env.ADSTREAM_OS_DATABASE_URL;
const events = []; const seen = new Set();
const CHANNELS = { fly: 'Fly Stream by AdStream (text)', pulse: 'PulseStream by AdStream (display/video)', flywheel: 'Flywheel AI Advertising (referral/review loop)' };
const KINDS = ['impression','viewable','click','call','booking','referral','review'];
const counts = () => { const c = { total: events.length, byChannel: {}, byKind: {}, bookings: 0, calls: 0 };
  for (const e of events) { c.byChannel[e.channel] = (c.byChannel[e.channel]||0)+1; c.byKind[e.kind] = (c.byKind[e.kind]||0)+1;
    if (e.kind==='booking') c.bookings++; if (e.kind==='call') c.calls++; } return c; };
const catalog = { name: 'AdStream OS by Ad Share', version: '1.0.0', area: 139, console: '/adstream-os',
  channels: CHANNELS, kinds: KINDS,
  tracking: ['opaque attribution token per ad/service','impression + viewable dedup','click redirect','call-click + booking attribution into Book OS / Super Booking','Flywheel referral/review loop events','staff reports by channel/kind/service/city'],
  integrations: ['/ad-share','/pulsestream','/pulsestream-connect','/super-booking','/book-os'],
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
router.get('/adstream-os/console', ...staffGate, (req,res)=>{ res.set('Cache-Control','no-store');
  res.json({ data: { ...catalog, persistent, counts: counts(), recent: events.slice(-100) } }); });
router.get('/adstream-os/reports', ...staffGate, (req,res)=>{ res.set('Cache-Control','no-store');
  res.json({ data: { counts: counts(), billingGrade: false, note: catalog.note } }); });
export default router;
