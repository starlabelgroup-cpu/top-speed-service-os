import { Router } from 'express';
import { FLYER_CAMPAIGNS, FLYER_META } from '../data/flyerCampaigns.js';
import { FLY_BOOK } from '../data/flyBook.js';
import { CIRCLE_FLYERS } from '../data/circleFlyers.js';
import { QR_LIB_JS } from '../assets/qrLib.js';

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
    for (const p of FLYER_CAMPAIGNS) { const v = p[key]; if (v) m.set(v, (m.get(v) || 0) + 1); }
    return [...m.entries()].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  };
  return { door: count('door'), play: count('play'), service: count('service'), city: count('city'), type: count('type') };
}

function searchPieces(q, f) {
  const toks = tokens(q);
  const scored = [];
  for (const p of FLYER_CAMPAIGNS) {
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
  res.json({ data: { meta: FLYER_META, facets: facets(), total: FLYER_CAMPAIGNS.length, results: FLYER_CAMPAIGNS.slice(0, 60) } });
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
  for (const p of FLYER_CAMPAIGNS) counts[p.play] = (counts[p.play] || 0) + 1;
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

router.get('/flyers/:id', (req, res) => {
  const piece = FLYER_CAMPAIGNS.find((p) => p.id === req.params.id);
  if (!piece) return res.status(404).json({ error: 'Flyer piece not found', code: 'FLYER_NOT_FOUND' });
  return res.json({ data: piece });
});

router.get('/flyers/:id/print', (req, res) => {
  const p = FLYER_CAMPAIGNS.find((x) => x.id === req.params.id);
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
  @page{size:letter;margin:0}
  @media print{ body{background:#fff} .toolbar{display:none} .sheet{box-shadow:none;margin:0} }
</style></head>
<body>
<div class="toolbar"><b>${esc(p.id)} · PRINT SHEET</b><span>Ready to print — 8.5×11, QR live to this campaign's booking link.</span><button onclick="window.print()">Print / Save PDF</button><a href="/fly-book">Back to Fly Book</a></div>
<div class="sheet">
  <div class="brand"><div class="logo">TOP SPEED <span>APPLIANCE</span></div><div class="tag">THE FASTER, THE BETTER<br>${place}</div></div>
  <div class="chips">${esc(p.door)} Door · <b>${esc(p.play)} Play</b> · ${esc(p.type)} ${esc(p.size || '')}</div>
  <h1>${esc(p.name)}</h1>
  <p class="hook">${esc(p.hook || '')}</p>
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
</script>
</body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

export default router;
