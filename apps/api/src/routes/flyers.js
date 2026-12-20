import { Router } from 'express';
import { FLYER_CAMPAIGNS, FLYER_META } from '../data/flyerCampaigns.js';
import { FLY_BOOK } from '../data/flyBook.js';
import { CIRCLE_FLYERS } from '../data/circleFlyers.js';
import { QR_LIB_JS } from '../assets/qrLib.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { FLYER_UPLOADS, addUpload, getUpload, updateUpload, removeUpload, setOverlay, applyOverlay, isHidden } from '../data/flyerUploads.js';

const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
// The working register: database pieces with staff edits applied and
// hidden pieces removed, plus staff uploads (PT-726).
function visiblePieces() {
  const base = FLYER_CAMPAIGNS.filter((p) => !isHidden(p.id)).map(applyOverlay);
  return base.concat(FLYER_UPLOADS);
}

/**
 * Flyer Search — the super advanced search system over ALL flyer
 * campaigns (PT-722, Owner directives 2026-12-19: "Create super
 * advanced flyer search system with all flyer database" + "Create
 * hundreds of flyers campaigns" + "Ready to print").
 *
 *   GET /flyers            — database meta + facets + first page
 *   GET /flyers/search     — tokenized ranked search + facet filters
 *                            (door, play, service, city, audience, type)
 *   GET /flyers/qr.js      — the vendored QR library for print sheets
 *   GET /flyers/:id        — one campaign piece
 *   GET /flyers/:id/print  — the print-ready 8.5x11 sheet (QR included)
 *
 * Public reads (the register is a marketing catalog, like Fly Book).
 * Print PRODUCTION runs through Speed Print: POST
 * /speed-print/requests/from-fly-book/:pieceId (staff-gated there)
 * covers every piece in this database. Mounted at the shared /api/v1
 * prefix with NO unscoped gate (the 2026-11-17 incident rule).
 */
const router = Router();

const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (x) => String(x || '').toLowerCase();
const tokens = (q) => norm(q).split(/[^a-z0-9]+/).filter(Boolean);

function facets() {
  const count = (key) => {
    const m = new Map();
    for (const p of visiblePieces()) { const v = p[key]; if (v) m.set(v, (m.get(v) || 0) + 1); }
    return [...m.entries()].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  };
  return { door: count('door'), play: count('play'), service: count('service'), city: count('city'), type: count('type') };
}

function searchPieces(q, f) {
  const toks = tokens(q);
  const scored = [];
  for (const p of visiblePieces()) {
    if (f.door && norm(p.door) !== norm(f.door)) continue;
    if (f.play && norm(p.play) !== norm(f.play)) continue;
    if (f.service && norm(p.service) !== norm(f.service)) continue;
    if (f.city && norm(p.city) !== norm(f.city)) continue;
    if (f.type && norm(p.type) !== norm(f.type)) continue;
    if (f.audience && norm(p.audience).indexOf(norm(f.audience)) === -1) continue;
    let score = 0;
    if (toks.length) {
      const fields = [
        [norm(p.name), 5], [norm(p.service), 4], [norm(p.city), 4],
        [norm(p.play), 3], [norm(p.door), 3], [norm(p.id), 3],
        [norm(p.audience), 2], [norm(p.hook), 1],
      ];
      for (const t of toks) {
        let hit = 0;
        for (const [text, w] of fields) if (text && text.indexOf(t) !== -1) hit += w;
        if (!hit) { score = -1; break; }
        score += hit;
      }
      if (score < 0) continue;
    }
    scored.push({ p, score });
  }
  scored.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id, undefined, { numeric: true }));
  return scored.map((x) => x.p);
}

router.get('/flyers', (req, res) => {
  res.json({ data: { meta: FLYER_META, facets: facets(), total: visiblePieces().length, uploads: FLYER_UPLOADS.length, results: visiblePieces().slice(0, 60) } });
});

router.get('/flyers/search', (req, res) => {
  const { q = '', door = '', play = '', service = '', city = '', audience = '', type = '' } = req.query;
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 60));
  const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
  const all = searchPieces(q, { door, play, service, city, audience, type });
  res.json({ data: { total: all.length, limit, offset, facets: facets(), results: all.slice(offset, offset + limit) } });
});

router.get('/flyers/qr.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(QR_LIB_JS);
});

router.get('/flyers/playbook', (req, res) => {
  const counts = {};
  for (const p of visiblePieces()) counts[p.play] = (counts[p.play] || 0) + 1;
  const plays = ((FLY_BOOK && FLY_BOOK.plays) || []).map((pl) => ({
    ...pl, campaigns: counts[pl.play] || 0, status: (counts[pl.play] || 0) > 0 ? 'Campaigns live in the database' : 'Registered — no campaigns yet',
  }));
  const without = ((FLY_BOOK && FLY_BOOK.playsWithoutPieces) || []).map((name) => ({
    play: name, campaigns: counts[name] || 0, status: (counts[name] || 0) > 0 ? 'Campaigns live in the database' : 'Registered in the playbook — no campaigns built yet',
  }));
  res.json({ data: { name: 'Speed Flyer Playbook', plays, playsWithoutPieces: without, totalPlays: plays.length + without.length } });
});

router.get('/flyers/channels', (req, res) => {
  const cf = (CIRCLE_FLYERS && CIRCLE_FLYERS.meta) || {};
  const ps = (FLY_BOOK && FLY_BOOK.pulsestreet) || {};
  res.json({
    data: {
      name: 'Flyer distribution channels',
      channels: [
        { id: 'speed-print', name: 'Speed Print', role: 'Print production', status: 'LIVE — human approvals', counts: { producibleCampaigns: FLYER_CAMPAIGNS.length }, console: '/speed-print' },
        { id: 'circle-flyers', name: 'Circle Flyers', role: 'Field distribution division', status: cf.status || 'REGISTERED', counts: cf.counts || {}, console: '/circle-flyers' },
        { id: 'pulsestreet', name: 'PulseStreet', role: 'Street placements', status: 'REGISTERED — placements live: ' + (((ps.counts || {}).placementsLive) || 0), counts: ps.counts || {}, console: '/pulsestreet' },
        { id: 'everywhere', name: 'Top Speed Everywhere', role: 'Partner screens & displays network', status: 'LIVE — staff workspace (partners, records, channels)', counts: {}, console: '/everywhere' },
      ],
    },
  });
});

// ── PT-726 staff actions: upload, edit, delete ──────────────────────
router.post('/flyers/upload', ...staffGate, (req, res) => {
  const b = req.body || {};
  const img = typeof b.imageDataUrl === 'string' ? b.imageDataUrl : '';
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(img)) return res.status(400).json({ error: 'An image file (PNG/JPG/WebP) is required' });
  if (img.length > 6000000) return res.status(413).json({ error: 'Image too large — keep it under about 4.5 MB' });
  if (typeof b.title !== 'string' || b.title.trim().length < 3) return res.status(400).json({ error: 'Give the flyer a title (3+ characters)' });
  const record = addUpload({
    name: b.title.trim(), type: 'Flyer', size: '8.5x11', secondaryPlay: null,
    door: typeof b.door === 'string' && b.door ? b.door : 'Residential',
    play: typeof b.play === 'string' && b.play ? b.play : 'Local',
    service: typeof b.service === 'string' ? b.service : null,
    city: typeof b.city === 'string' ? b.city : null, citySlug: null,
    audience: 'Uploaded by staff', hook: typeof b.hook === 'string' ? b.hook : '',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor warranty · Mon–Fri 8am–7pm · (844) 460-7038',
    qr: 'https://topspeedserviceos.com/super-booking?utm_source=flyer&utm_medium=print&utm_campaign=staff-upload',
    utmCampaign: 'staff-upload', origin: 'Staff upload (PT-726)', printReady: true, image: img,
  });
  return res.status(201).json({ data: record });
});

router.get('/flyers/uploads', ...staffGate, (req, res) => {
  res.json({ data: { total: FLYER_UPLOADS.length, results: FLYER_UPLOADS } });
});

router.patch('/flyers/uploads/:id', ...staffGate, (req, res) => {
  const u = updateUpload(req.params.id, req.body || {});
  if (!u) return res.status(404).json({ error: 'Upload not found' });
  return res.json({ data: u });
});

router.delete('/flyers/uploads/:id', ...staffGate, (req, res) => {
  if (!removeUpload(req.params.id)) return res.status(404).json({ error: 'Upload not found' });
  return res.json({ data: { deleted: req.params.id } });
});

router.patch('/flyers/:id/overlay', ...staffGate, (req, res) => {
  const base = FLYER_CAMPAIGNS.find((p) => p.id === req.params.id);
  if (!base) return res.status(404).json({ error: 'Flyer piece not found' });
  const o = setOverlay(req.params.id, req.body || {});
  return res.json({ data: { id: req.params.id, overlay: o, piece: applyOverlay(base) } });
});

router.delete('/flyers/:id', ...staffGate, (req, res) => {
  const base = FLYER_CAMPAIGNS.find((p) => p.id === req.params.id);
  if (!base) return res.status(404).json({ error: 'Flyer piece not found' });
  setOverlay(req.params.id, { hidden: true });
  return res.json({ data: { hidden: req.params.id, note: 'Soft delete — the piece leaves search and print; restore with PATCH /flyers/:id/overlay {hidden:false}. The register file is never rewritten by a request.' } });
});

router.get('/flyers/:id', (req, res) => {
  const piece = visiblePieces().find((p) => p.id === req.params.id);
  if (!piece) return res.status(404).json({ error: 'Flyer piece not found', code: 'FLYER_NOT_FOUND' });
  return res.json({ data: piece });
});

router.get('/flyers/:id/print', (req, res) => {
  const p = visiblePieces().find((x) => x.id === req.params.id);
  if (!p) return res.status(404).send('Flyer piece not found');
  const facts = p.facts || 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor warranty · Mon–Fri 8am–7pm · (844) 460-7038';
  const place = p.city ? esc(p.city) + ' · South Florida' : 'Broward · Palm Beach · Miami-Dade';
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(p.id)} — ${esc(p.name)} · Print Sheet | Top Speed</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;background:#444;color:#101c2e}
  .toolbar{max-width:8.5in;margin:14px auto;background:#0B1526;color:#fff;border-radius:12px;padding:12px 16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px}
  .toolbar b{letter-spacing:.06em}
  .toolbar button{background:#d61f26;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer;font-size:14px}
  .toolbar a{color:#9db6d8}
  .sheet{width:8.5in;height:11in;margin:0 auto 20px;background:#fff;padding:0.55in 0.6in;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.4)}
  .brand{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:6px solid #d61f26;padding-bottom:14px}
  .brand .logo{font-size:30px;font-weight:900;letter-spacing:.02em;color:#0B1526}
  .brand .logo span{color:#d61f26}
  .brand .tag{font-size:12px;letter-spacing:.24em;color:#44546c;font-weight:700;text-align:right}
  .chips{margin-top:16px;font-size:12.5px;letter-spacing:.14em;font-weight:700;color:#44546c;text-transform:uppercase}
  .chips b{color:#d61f26}
  h1{font-size:44px;line-height:1.08;margin-top:12px;color:#0B1526}
  .hook{font-size:20.5px;line-height:1.5;margin-top:16px;color:#263450}
  .facts{margin-top:22px;background:#0B1526;color:#fff;border-radius:14px;padding:18px 20px;font-size:16.5px;line-height:1.65}
  .facts b{color:#ffb3ab}
  .cta{margin-top:auto;display:flex;gap:22px;align-items:center;border-top:2px solid #e3eaf3;padding-top:20px}
  .cta .phone{font-size:31px;font-weight:900;color:#0B1526;letter-spacing:.01em}
  .cta .hours{font-size:15.5px;color:#44546c;line-height:1.5}
  .qr{margin-left:auto;text-align:center}
  .qr .box{width:150px;height:150px;margin:0 auto}
  .qr .box svg{width:150px;height:150px}
  .qr small{display:block;margin-top:6px;font-size:11.5px;color:#44546c;max-width:170px;word-break:break-all}
  .foot{margin-top:14px;font-size:12px;color:#8496AC;display:flex;justify-content:space-between}
  .sheet.half{width:5.5in;height:8.5in;padding:.4in .42in}
  .sheet.half h1{font-size:29px}.sheet.half .hook{font-size:15.5px}.sheet.half .facts{font-size:13.5px;padding:13px 15px}.sheet.half .cta .phone{font-size:21px}.sheet.half .qr .box,.sheet.half .qr .box svg{width:104px;height:104px}
  .sheet.hanger{width:4.25in;height:11in;padding:.42in .36in}
  .sheet.hanger h1{font-size:25px}.sheet.hanger .hook{font-size:14.5px}.sheet.hanger .facts{font-size:13px;padding:12px 14px}.sheet.hanger .cta{flex-direction:column;align-items:flex-start}.sheet.hanger .qr{margin:10px auto 0}.sheet.hanger .cta .phone{font-size:20px}.sheet.hanger .qr .box,.sheet.hanger .qr .box svg{width:118px;height:118px}
  .sheet.bw{filter:grayscale(1)}
  @page{size:letter;margin:0}
  @media print{ body{background:#fff} .toolbar{display:none} .sheet{box-shadow:none;margin:0} }
</style></head>
<body>
<div class="toolbar"><b>${esc(p.id)} · PRINT OPTIONS</b>
  <label>Size <select id="optSize"><option value="letter">8.5×11 Letter</option><option value="half">5.5×8.5 Half sheet</option><option value="hanger">4.25×11 Door hanger</option></select></label>
  <label>Color <select id="optColor"><option value="color">Full color</option><option value="bw">Black &amp; white</option></select></label>
  <label>Sides <select id="optSides"><option value="single">Single-sided</option><option value="double">Double-sided</option></select></label>
  <label>Qty <input id="optQty" type="number" value="100" min="1" max="100000" style="width:76px"></label>
  <button onclick="window.print()">Print / Save PDF</button>
  <button id="optSend" type="button">Send to Speed Print with these options</button>
  <button id="optShare" type="button">Share</button>
  <span id="optMsg"></span><a href="/fly-book">Back to Fly Book</a></div>
<div class="toolbar" style="background:#132a33;background:#132a33"><span><b>Printers:</b> Print goes to any printer this device is connected to (office, network, AirPrint). Sending to Speed Print hands the piece + these options to print production and its vendors. Sides and quantity ride with the Speed Print request; for direct printing, confirm sides in the printer dialog.</span></div>
<div class="sheet">
  <div class="brand"><div class="logo">TOP SPEED <span>APPLIANCE</span></div><div class="tag">THE FASTER, THE BETTER<br>${place}</div></div>
  <div class="chips">${esc(p.door)} Door · <b>${esc(p.play)} Play</b> · ${esc(p.type)} ${esc(p.size || '')}</div>
  <h1>${esc(p.name)}</h1>
  <p class="hook">${esc(p.hook || '')}</p>
  ${p.image ? '<img src="' + esc(p.image) + '" alt="" style="width:100%;max-height:3.1in;object-fit:cover;border-radius:12px;margin-top:14px">' : ''}
  <div class="facts">${esc(facts)}</div>
  <div class="cta">
    <div><div class="phone">(844) 460-7038</div><div class="hours">Mon–Fri 8am–7pm<br>Written quote before any work · A person approves every dispatch</div></div>
    <div class="qr"><div class="box" id="qrbox"></div><small>Scan to book<br>${esc(p.qr || '')}</small></div>
  </div>
  <div class="foot"><span>© Top Speed Appliance LLC</span><span>${esc(p.id)} · ${esc(p.utmCampaign || '')}</span></div>
</div>
<script src="/api/v1/flyers/qr.js"></script>
<script>
  try {
    var qr = qrcode(0, 'M');
    qr.addData(${JSON.stringify(p.qr || 'https://topspeedserviceos.com/book')});
    qr.make();
    document.getElementById('qrbox').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 6, scalable: true });
  } catch (e) {
    document.getElementById('qrbox').innerHTML = '<div style="font-size:12px;color:#c8111a">QR unavailable — the booking link is printed below.</div>';
  }
  var sheetEl = document.querySelector('.sheet');
  var pageStyle = document.createElement('style'); document.head.appendChild(pageStyle);
  function applyOptions(){
    var size = document.getElementById('optSize').value;
    sheetEl.classList.remove('half'); sheetEl.classList.remove('hanger');
    if (size === 'half'){ sheetEl.classList.add('half'); pageStyle.textContent = '@page{size:5.5in 8.5in;margin:0}'; }
    else if (size === 'hanger'){ sheetEl.classList.add('hanger'); pageStyle.textContent = '@page{size:4.25in 11in;margin:0}'; }
    else { pageStyle.textContent = '@page{size:letter;margin:0}'; }
    sheetEl.classList.toggle('bw', document.getElementById('optColor').value === 'bw');
  }
  ['optSize','optColor','optSides'].forEach(function(id){ document.getElementById(id).addEventListener('change', applyOptions); });
  document.getElementById('optShare').addEventListener('click', function(){
    var url = ${JSON.stringify('')} + 'https://topspeedserviceos.com/fly-book';
    var data = { title: document.title, text: '${esc(p.id)} — ${esc(p.name)}', url: location.href };
    if (navigator.share) { navigator.share(data).catch(function(){}); }
    else if (navigator.clipboard) { navigator.clipboard.writeText(location.href).then(function(){ document.getElementById('optMsg').textContent = 'Link copied — share it anywhere.'; }); }
  });
  document.getElementById('optSend').addEventListener('click', function(){
    var msg = document.getElementById('optMsg');
    var token = ''; try { token = localStorage.getItem('tsos_token') || ''; } catch (e) {}
    if (!token){ msg.textContent = 'Staff sign-in required to send print requests.'; return; }
    msg.textContent = 'Sending…';
    fetch('/api/v1/speed-print/requests/from-fly-book/' + ${JSON.stringify('')} + '${p.id}', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ quantity: parseInt(document.getElementById('optQty').value, 10) || 100, printOptions: { size: document.getElementById('optSize').value, color: document.getElementById('optColor').value, sides: document.getElementById('optSides').value } }) })
      .then(function(r){ return r.json().catch(function(){ return null; }).then(function(j){ return { ok: r.ok, j: j }; }); })
      .then(function(res){ msg.textContent = res.ok ? 'Sent — Speed Print has it, with your options (awaiting human approval).' : ('Refused: ' + ((res.j && res.j.error) || 'failed')); })
      .catch(function(){ msg.textContent = 'Could not reach Speed Print.'; });
  });
</script>
</body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

export default router;
