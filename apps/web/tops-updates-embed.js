/* Ad Updates system — the snippet system to publish ads (Area 153;
   formerly the Tops Updates fleet embed v2, advanced upgrade
   2026-12-18; renamed "Ad Updates" by the Owner 2026-12-18 13:06
   EST: "Call it ad updates system to publish ads"). Top Speed's OWN
   inner promotions, streamed Google-style: every slot rotates the
   active house promos on a timed cycle with a clean crossfade,
   FlyStream pattern. One script tag:
     <script src="https://topspeedserviceos.com/tops-updates-embed.js" defer></script>
   gives the surface:
     - the FOOTER placement: a full-width footer banner inserted
       directly above the page <footer> (renders NOTHING when no
       footer promo is active — no empty box, no layout shift);
     - any explicit slot: <div data-tops-updates data-placement="home"
       data-layout="card"></div> (placements: home, footer,
       portal-side, pulsestream-display, pulsestream-video, app-footer;
       layouts: card, footer-banner, leaderboard, mobile-banner,
       medium-rectangle, skyscraper, video). A slot (or the script
       tag) may carry data-door="customer|pm|commercial" — the feed
       honours it, so PM/commercial surfaces never receive another
       door's copy (added 2026-12-18, Ad Updates everywhere run).
   DESIGN STANDARD (the Owner 2026-12-18, "muse agent design exactly
   like in photos" + "Big big size to fit all screens"): the layouts
   follow the approved compositions — image-forward Zillow-style
   tile, red TOP SPEED APPLIANCE banner block, one headline, one
   supporting line, one CTA — rendered BIG and fluid. Every stage is
   a CSS container: layouts adapt to the SLOT's own width via
   container queries (never the viewport), so a narrow slot on a
   wide screen and a full-width slot on a phone both render the
   design correctly — no word-by-word text stacking, no CTA
   overlap, no overflow at any width 320px -> widescreen. Rotation
   pauses on hover, focus and touch; prefers-reduced-motion
   disables auto-rotation. All API text is rendered with
   textContent — never innerHTML. Impressions are beaconed per
   rotation cycle; CTA clicks ride the counted
   /tops-updates/click/:id redirect to the promo's own page. */
(function () {
  'use strict';
  if (window.__tuLoaded) return;
  window.__tuLoaded = true;

  var script = document.currentScript;
  var API = (script && script.getAttribute('data-api')) || 'https://top-speed-service-os.vercel.app/api/v1';
  var SURFACE = String(location.hostname || '').toLowerCase();
  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* motion allowed */ }

  var css = [
    '.tu-stage{display:block;width:100%;box-sizing:border-box;position:relative;overflow:hidden;border-radius:16px;background:#0d0d0f;border:1.5px solid rgba(238,242,247,.55);color:#eef2f7;font-family:Inter,system-ui,sans-serif;box-shadow:0 12px 34px rgba(2,8,23,.38);container-type:inline-size}',
    '.tu-slide{position:absolute;inset:0;opacity:0;transition:opacity .45s ease;pointer-events:none;display:flex;text-decoration:none;color:inherit;min-width:0}',
    '.tu-slide.tu-on{opacity:1;pointer-events:auto}',
    '.tu-eyebrow{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffd166;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tu-head{font-weight:800;line-height:1.18;color:#fff;overflow-wrap:break-word}',
    '.tu-sub{line-height:1.45;color:#b7bcc4;overflow-wrap:break-word}',
    '.tu-cta{flex:none;white-space:nowrap;display:inline-block;background:#e01a22;color:#fff;font-weight:800;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(224,26,34,.4)}',
    '.tu-cta:hover{background:#b30f16}',
    '.tu-brandrow{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.08em;color:#9fb4d0;text-transform:uppercase;min-width:0;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.tu-img{object-fit:cover;display:block;background:#101f3a}',
    /* designed brand-block hero (no-image promos): the red banner
       composition from the approved designs, never a bare letter */
    '.tu-hero{background:#060607;display:flex;align-items:center;justify-content:center}',
    '.tu-emblem{background:linear-gradient(180deg,#e8262e,#d30d15);color:#fff;font-weight:900;letter-spacing:.04em;text-transform:uppercase;border-radius:12px;padding:16px 30px;font-size:clamp(19px,6cqw,32px);line-height:1.05;text-align:center;box-shadow:0 6px 18px rgba(224,26,34,.35);white-space:nowrap}',
    '.tu-emblem.tu-pepper{background:linear-gradient(180deg,#f2760a,#c85a06)}',
    /* CocoCane separate-business treatment (2026-12-18, APR-20261218-034): brand COCOCANE renders in CocoCane's own deep-green + amber, never the Top Speed red emblem */
    '.tu-emblem.tu-coco{background:linear-gradient(180deg,#0e4d39,#0b3d2e);box-shadow:0 6px 18px rgba(11,61,46,.45)}',
    '.tu-bandblock.tu-coco{background:linear-gradient(180deg,#0e4d39,#0b3d2e)}',
    '.tu-slide.tu-coco .tu-cta{background:#e8a13a;color:#23180a;box-shadow:0 4px 14px rgba(232,161,58,.4)}',
    '.tu-slide.tu-coco .tu-cta:hover{background:#c9852a}',
    '.tu-bandblock{width:100%;height:100%;background:linear-gradient(180deg,#e8262e,#cf0d15);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;letter-spacing:.05em;text-transform:uppercase;font-size:clamp(17px,5.4cqw,24px);text-align:center;padding:10px}',
'.tu-hero{min-width:0;overflow:hidden}',
    '.tu-hero img{width:100%;height:100%}',
    /* card — Zillow native tile, BIG */
    '.tu-card{height:clamp(360px,92vw,480px)}',
    '.tu-card .tu-slide{flex-direction:column}',
    '.tu-card .tu-hero{height:44%;width:100%;flex:none}',
    '.tu-card .tu-emblem{font-size:clamp(22px,7cqw,36px);padding:18px 34px}',
    '.tu-card .tu-body{background:#1e1e21;padding:16px 20px 18px;display:flex;flex-direction:column;gap:7px;flex:1;min-height:0;min-width:0}',
    '.tu-card .tu-head{font-size:clamp(20px,6.2cqw,30px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-card .tu-sub{font-size:clamp(13.5px,3.6cqw,15.5px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-card .tu-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;min-width:0}',
    '.tu-card .tu-eyebrow{display:none}',
    '.tu-card .tu-row{flex-direction:column;align-items:stretch}',
    '.tu-card .tu-brandrow{display:none}',
    '.tu-card .tu-cta{font-size:16px;padding:14px 24px;text-align:center;border-radius:12px}',
    '@container (max-width:380px){.tu-card .tu-hero{height:46%}.tu-card .tu-body{padding:13px 15px 14px}.tu-card .tu-brandrow{display:none}.tu-card .tu-row{justify-content:flex-end}}',
    /* footer banner — the tile stretched wide, BIG */
    '.tu-footer-banner{height:128px;border-radius:0;box-shadow:none}',
    '.tu-footer-banner .tu-slide{align-items:stretch}',
    '.tu-footer-banner .tu-hero{width:248px;flex:none}',
    '.tu-footer-banner .tu-emblem{font-size:19px;padding:12px 20px}',
    '.tu-footer-banner .tu-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:12px 18px;min-width:0}',
    '.tu-footer-banner .tu-head{font-size:clamp(19px,3.4cqw,26px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-footer-banner .tu-sub{font-size:clamp(13px,2.2cqw,15px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-footer-banner .tu-side{display:flex;align-items:center;padding:0 20px 0 8px;flex:none}',
    '.tu-footer-banner .tu-cta{font-size:15px;padding:13px 26px}',
    '@container (max-width:860px){.tu-footer-banner .tu-hero{width:168px}.tu-footer-banner .tu-emblem{font-size:15px;padding:10px 14px}}',
    '@container (max-width:620px){.tu-footer-banner .tu-hero{display:none}.tu-footer-banner .tu-head{-webkit-line-clamp:2}.tu-footer-banner .tu-sub{-webkit-line-clamp:2}}',
    '@media (max-width:620px){.tu-footer-banner{height:150px}}',
    '@container (max-width:400px){.tu-footer-banner .tu-body{padding:12px 14px}.tu-footer-banner .tu-side{padding:0 12px 0 4px}.tu-footer-banner .tu-cta{font-size:13.5px;padding:11px 18px}}',
    '@media (max-width:400px){.tu-footer-banner{height:160px}}',
    /* leaderboard — BIG wide strip (970-class), collapses by container */
    '.tu-leaderboard .tu-hero{display:none}',
    '.tu-leaderboard .tu-eyebrow{display:none}',
    '.tu-mobile-banner .tu-eyebrow{display:none}',
    '.tu-mobile-banner .tu-sub{display:none}',
    '.tu-mobile-banner .tu-head{-webkit-line-clamp:1}',
    '.tu-leaderboard{height:104px;max-width:970px;margin:0 auto}',
    '.tu-leaderboard .tu-slide{align-items:stretch}',
    '.tu-leaderboard .tu-hero{width:190px;height:100%;flex:none}',
    
    '.tu-leaderboard .tu-body{flex:1;padding:10px 16px;min-width:0;display:flex;flex-direction:column;gap:3px;justify-content:center}',
    '.tu-leaderboard .tu-head{font-size:clamp(17px,3.2cqw,24px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-leaderboard .tu-sub{font-size:clamp(12.5px,2cqw,14.5px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-leaderboard .tu-side{display:flex;align-items:center;padding:0 16px 0 6px;flex:none}',
    '.tu-leaderboard .tu-cta{font-size:14px;padding:11px 22px}',
    '@container (max-width:640px){.tu-leaderboard .tu-hero{display:none}.tu-leaderboard .tu-head{-webkit-line-clamp:2}.tu-leaderboard .tu-sub{-webkit-line-clamp:2}}',
    '@media (max-width:640px){.tu-leaderboard{height:140px}}',
    '@container (max-width:380px){.tu-leaderboard .tu-cta{font-size:13px;padding:10px 16px}.tu-leaderboard .tu-body{padding:10px 12px}}',
    /* mobile banner — BIG tap target strip */
    '.tu-mobile-banner .tu-hero{display:none}',
    '.tu-mobile-banner{height:76px;max-width:480px;margin:0 auto}',
    '.tu-mobile-banner .tu-slide{align-items:center}',
    '.tu-mobile-banner .tu-body{flex:1;padding:10px 14px;min-width:0}',
    '.tu-mobile-banner .tu-head{font-size:clamp(15.5px,5.4cqw,19px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-mobile-banner .tu-sub{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-mobile-banner .tu-side{display:flex;align-items:center;padding:0 14px 0 4px;flex:none}',
    '.tu-mobile-banner .tu-cta{font-size:13.5px;padding:10px 16px}',
    '@container (max-width:300px){.tu-mobile-banner .tu-slide{flex-direction:column;align-items:stretch;justify-content:center}.tu-mobile-banner .tu-side{padding:2px 14px 10px}}',
    '@media (max-width:480px){.tu-mobile-banner{height:138px}}',
    /* medium rectangle — BIG fluid 336x280 class */
    '.tu-medium-rectangle{width:336px;max-width:100%;aspect-ratio:336/280;margin:0 auto}',
    '.tu-medium-rectangle .tu-slide{flex-direction:column}',
    '.tu-medium-rectangle .tu-hero{height:40%;width:100%;flex:none;display:block;background:#cf0d15}',
    '.tu-medium-rectangle .tu-eyebrow{display:none}',
    '.tu-medium-rectangle .tu-brandrow{display:none}',
    '.tu-medium-rectangle .tu-row{justify-content:flex-end}',
    
    '.tu-medium-rectangle .tu-body{padding:12px 15px;display:flex;flex-direction:column;gap:5px;flex:1;min-height:0;min-width:0}',
    '.tu-medium-rectangle .tu-head{font-size:clamp(17px,6cqw,21px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-medium-rectangle .tu-sub{font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-medium-rectangle .tu-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;min-width:0}',
    '.tu-medium-rectangle .tu-cta{font-size:13.5px;padding:10px 18px}',
    '@container (max-width:280px){.tu-medium-rectangle .tu-brandrow{display:none}.tu-medium-rectangle .tu-row{justify-content:flex-end}}',
    /* skyscraper / half page */
    '.tu-skyscraper{width:300px;max-width:100%;aspect-ratio:300/600;margin:0 auto}',
    '.tu-skyscraper.tu-narrow{width:160px;aspect-ratio:160/600}',
    '.tu-skyscraper .tu-slide{flex-direction:column}',
    '.tu-skyscraper .tu-hero{height:34%;width:100%;flex:none}',
    '.tu-skyscraper .tu-emblem{font-size:20px;padding:12px 16px;white-space:normal}',
    '.tu-skyscraper.tu-narrow .tu-emblem{font-size:14px}',
    '.tu-skyscraper .tu-body{padding:16px;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;min-width:0}',
    '.tu-skyscraper .tu-head{font-size:clamp(19px,7cqw,23px)}',
    '.tu-skyscraper .tu-sub{font-size:13.5px}',
    '.tu-skyscraper .tu-row{margin-top:auto;display:flex;flex-direction:column;gap:10px;align-items:flex-start;width:100%;min-width:0;box-sizing:border-box}',
    '.tu-skyscraper .tu-cta{font-size:14px;padding:12px 20px}',
    /* video */
    '.tu-video{aspect-ratio:16/9;background:#000}',
    '.tu-video.tu-portrait{aspect-ratio:9/16;max-width:340px;margin:0 auto}',
    '.tu-video video{width:100%;height:100%;object-fit:cover;display:block}',
    '.tu-video .tu-slideimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
    '.tu-video .tu-cap{position:absolute;left:0;right:0;bottom:0;padding:30px 16px 12px;background:linear-gradient(transparent,rgba(2,8,23,.88));display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-width:0}',
    '.tu-video .tu-captext{min-width:0}',
    '.tu-video .tu-head{font-size:clamp(16px,4.6cqw,21px)}',
    '.tu-video .tu-cta{font-size:13.5px;padding:10px 18px}',
    '.tu-video .tu-skip{position:absolute;right:10px;bottom:58px;background:rgba(2,8,23,.8);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;font-size:12px;padding:6px 10px;cursor:pointer}',
    '.tu-dots{position:absolute;right:10px;top:8px;display:flex;gap:5px;z-index:3}',
    '.tu-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35);display:block}',
    '.tu-dots i.tu-on{background:#c8111a}',
    '.tu-house{position:absolute;left:10px;top:8px;z-index:3;font-size:9.5px;font-weight:800;letter-spacing:.1em;background:rgba(2,8,23,.72);color:#ffd166;border:1px solid rgba(255,209,102,.5);border-radius:999px;padding:2px 8px}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function hero(p, layout) {
    var h = el('div', 'tu-hero');
    var pepper = /pepper/i.test(p.brand || '');
    var coco = /coco/i.test(p.brand || '');
    if (layout === 'card') {
      /* Reference creative (Owner 2026-12-18): black hero area with the
         red TOP SPEED APPLIANCE emblem band centred — no photo. */
      h.appendChild(el('div', 'tu-emblem' + (pepper ? ' tu-pepper' : '') + (coco ? ' tu-coco' : ''), coco ? 'CocoCane' : (pepper ? 'Pepper' : 'Top Speed Appliance')));
      return h;
    }
    if (layout === 'medium-rectangle') {
      /* Reference creative: full-width red band carrying the eyebrow. */
      var band = el('div', 'tu-bandblock' + (coco ? ' tu-coco' : ''), p.eyebrow || (coco ? 'CocoCane' : 'Top Speed Appliance'));
      band.setAttribute('aria-hidden', 'true');
      h.appendChild(band);
      return h;
    }
    if (p.image && p.image.url) {
      var img = el('img', 'tu-img');
      img.src = p.image.url;
      img.alt = p.image.alt || '';
      img.loading = 'lazy';
      h.appendChild(img);
    } else {
      h.appendChild(el('div', 'tu-emblem' + (pepper ? ' tu-pepper' : '') + (coco ? ' tu-coco' : ''), coco ? 'CocoCane' : (pepper ? 'Pepper' : 'Top Speed Appliance')));
    }
    return h;
  }

  function brandRow(p) {
    var row = el('div', 'tu-brandrow');
    row.appendChild(el('span', null, p.brand || 'TOP SPEED'));
    var dot = el('span', null, '·'); row.appendChild(dot);
    row.appendChild(el('span', null, /coco/i.test(p.brand || '') ? 'Coconut + Sugarcane Juice Co.' : 'The Faster, The Better.'));
    return row;
  }

  function slide(p, layout, placement) {
    var a = el('a', 'tu-slide');
    if (/coco/i.test(p.brand || '')) a.classList.add('tu-coco');
    a.href = p.clickUrl;
    a.setAttribute('aria-label', p.headline);
    if (layout === 'video' && p.video && p.video.url) {
      var v = document.createElement('video');
      v.src = p.video.url; v.muted = true; v.autoplay = true; v.loop = true; v.playsInline = true;
      if (p.video.poster) v.poster = p.video.poster;
      a.appendChild(v);
      var cap = el('div', 'tu-cap');
      var capText = el('div', 'tu-captext');
      capText.appendChild(el('div', 'tu-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
      capText.appendChild(el('div', 'tu-head', p.headline));
      cap.appendChild(capText);
      cap.appendChild(el('span', 'tu-cta', p.ctaText || 'Learn More'));
      a.appendChild(cap);
      if (placement === 'pulsestream-video') {
        var skip = el('button', 'tu-skip', 'Skip');
        skip.type = 'button';
        skip.style.display = 'none';
        skip.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); var s = a.closest('.tu-stage'); if (s) s.remove(); });
        a.appendChild(skip);
        setTimeout(function () { skip.style.display = 'block'; }, 5000);
      }
      return a;
    }
    if (layout === 'video') {
      /* Image-slide spot (no MP4 in the library yet): full-bleed image
         with the same caption composition as the video branch. */
      if (p.image && p.image.url) {
        var simg = el('img', 'tu-slideimg');
        simg.src = p.image.url; simg.alt = p.image.alt || ''; simg.loading = 'lazy';
        a.appendChild(simg);
      }
      var vcap = el('div', 'tu-cap');
      var vcapText = el('div', 'tu-captext');
      vcapText.appendChild(el('div', 'tu-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
      vcapText.appendChild(el('div', 'tu-head', p.headline));
      vcap.appendChild(vcapText);
      vcap.appendChild(el('span', 'tu-cta', p.ctaText || 'Learn More'));
      a.appendChild(vcap);
      if (placement === 'pulsestream-video') {
        var vskip = el('button', 'tu-skip', 'Skip');
        vskip.type = 'button';
        vskip.style.display = 'none';
        vskip.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); var s2 = a.closest('.tu-stage'); if (s2) s2.remove(); });
        a.appendChild(vskip);
        setTimeout(function () { vskip.style.display = 'block'; }, 5000);
      }
      return a;
    }
    var body = el('div', 'tu-body');
    body.appendChild(el('div', 'tu-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
    body.appendChild(el('div', 'tu-head', p.headline));
    if (p.subline) body.appendChild(el('div', 'tu-sub', p.subline));
    var wide = (layout === 'footer-banner' || layout === 'leaderboard' || layout === 'mobile-banner');
    if (wide) {
      a.appendChild(hero(p, layout));
      a.appendChild(body);
      var side = el('div', 'tu-side');
      side.appendChild(el('span', 'tu-cta', p.ctaText || 'Learn More'));
      a.appendChild(side);
    } else {
      a.appendChild(hero(p, layout));
      var row = el('div', 'tu-row');
      row.appendChild(brandRow(p));
      row.appendChild(el('span', 'tu-cta', p.ctaText || 'Learn More'));
      body.appendChild(row);
      a.appendChild(body);
    }
    return a;
  }

  function post(path, payload) {
    try {
      var body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(API + path, new Blob([body], { type: 'application/json' }));
      } else {
        fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) { /* tracking never breaks the page */ }
  }

  function beacon(promoId, type, placement, cycle) {
    post('/tops-updates/track', { promoId: promoId, type: type, placement: placement, surface: SURFACE, cycle: cycle });
    /* Ad GPS (Owner directive 2026-12-22): the same event lands in
       the unified Ad GPS intake under the ad-updates stream. */
    post('/ad-gps/events', { stream: 'ad-updates', type: type, adId: promoId, placement: placement, surface: SURFACE });
    /* Interconnect (Area 153 x AdStream OS Area 139): the same event
       ingests into AdStream as channel 'tops' with a dedup token, so
       AdStream staff reports carry Tops Updates delivery. */
    post('/adstream-os/events', { channel: 'tops', kind: type, token: 'tu:' + promoId + ':' + SURFACE + ':' + placement + ':' + cycle + ':' + type, placement: placement, service: 'tops-updates' });
  }


  /* Cross-system ad coordination (Ramone directive 2026-12-22): every
     ad system on the page publishes the destination link it is
     currently showing in window.__tsAdClaims; before showing an ad, a
     system skips any ad another system is already showing, so two
     systems never display the same ad at the same time. Clicks carry
     the ad's own id and its exact destination link. */
  function tsKey(u) { return String(u || '').replace(/\/+$/, '').toLowerCase(); }
  function tsOtherClaimed(sys, key) {
    if (!key) return false;
    var c = window.__tsAdClaims || {};
    for (var s in c) { if (s !== sys && c[s] && c[s].key === key) return true; }
    return false;
  }
  function tsSetClaim(sys, key, id) {
    (window.__tsAdClaims = window.__tsAdClaims || {})[sys] = { key: key, id: id || '', at: Date.now() };
  }

  function mountStage(host, placement, layout, promos, rotateSeconds, noTrack) {
    if (!promos.length) { host.remove(); return; }
    host.classList.add('tu-stage', 'tu-' + layout);
    if (layout === 'skyscraper' && host.getAttribute('data-variant') === 'narrow') host.classList.add('tu-narrow');
    if (layout === 'video' && promos[0].video && promos[0].video.aspect === '9:16') host.classList.add('tu-portrait');
    var tag = el('span', 'tu-house', 'HOUSE PROMO');
    host.appendChild(tag);
    var slides = promos.map(function (p, i) {
      var s = slide(p, layout, placement);
      s.addEventListener('click', function () {
        /* AdStream click event (the Tops Updates count itself is
           recorded server-side by the click redirect — never twice). */
        post('/adstream-os/events', { channel: 'tops', kind: 'click', token: 'tu:' + p.id + ':' + SURFACE + ':' + placement + ':click:' + Date.now(), placement: placement, service: 'tops-updates' });
        post('/ad-gps/events', { stream: 'ad-updates', type: 'click', adId: p.id, link: p.clickUrl || '', placement: placement, surface: SURFACE });
      });
      host.appendChild(s); return s;
    });
    var dots = null;
    if (slides.length > 1) {
      dots = el('div', 'tu-dots');
      slides.forEach(function () { dots.appendChild(el('i')); });
      host.appendChild(dots);
    }
    var idx = 0, cycle = 1, timer = null, paused = false;
    function show(n) {
      var target = n, tries = 0;
      while (tries < slides.length && tsOtherClaimed('tops-updates:' + placement, tsKey(promos[target].clickUrl))) { target = (target + 1) % slides.length; tries++; }
      idx = target;
      slides.forEach(function (s, i) { s.classList.toggle('tu-on', i === target); });
      if (dots) Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('tu-on', i === target); });
      if (!noTrack) beacon(promos[target].id, 'impression', placement, cycle);
      tsSetClaim('tops-updates:' + placement, tsKey(promos[target].clickUrl), promos[target].id);
      var v = slides[target].querySelector('video');
      if (v && v.play) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
    }
    function advance() { idx = (idx + 1) % slides.length; if (idx === 0) cycle += 1; show(idx); }
    function startTimer() {
      if (REDUCED || slides.length < 2 || timer) return;
      timer = setInterval(function () { if (!paused && !document.hidden) advance(); }, Math.max(5, rotateSeconds || 12) * 1000);
    }
    host.addEventListener('mouseenter', function () { paused = true; });
    host.addEventListener('mouseleave', function () { paused = false; });
    host.addEventListener('focusin', function () { paused = true; });
    host.addEventListener('focusout', function () { paused = false; });
    host.addEventListener('touchstart', function () { paused = true; setTimeout(function () { paused = false; }, 6000); }, { passive: true });
    show(0);
    startTimer();
  }

  function pageCity() {
    var m = /\/locations\/([a-z0-9-]+)/i.exec(window.location.pathname || '');
    return m ? m[1] : '';
  }

  function fillSlot(host) {
    var placement = host.getAttribute('data-placement') || 'footer';
    var layout = host.getAttribute('data-layout') || (placement === 'footer' ? 'footer-banner' : 'card');
    var city = host.getAttribute('data-city') || pageCity();
    var county = host.getAttribute('data-county') || '';
    var door = host.getAttribute('data-door') || (script && script.getAttribute('data-door')) || '';
    var qs = 'placement=' + encodeURIComponent(placement) + '&surface=' + encodeURIComponent(SURFACE) + '&layout=' + encodeURIComponent(layout)
      + (city ? '&city=' + encodeURIComponent(city) : '') + (county ? '&county=' + encodeURIComponent(county) : '')
      + (door ? '&door=' + encodeURIComponent(door) : '');
    /* Delivery reads through the AdStream/Tops Updates path (AdStream
       OS is the delivery layer, Area 139 x 153); the Tops Updates
       active endpoint is the fallback if that path is unavailable. */
    function render(j) {
      var promos = (j && j.data && j.data.promos) || [];
      if (!promos.length) { host.remove(); return; }
      mountStage(host, placement, layout, promos, j.data.rotateSeconds);
    }
    fetch(API + '/adstream-os/tops-updates/feed?' + qs, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.data && (j.data.promos || []).length) { render(j); return; }
        return fetch(API + '/tops-updates/active?' + qs, { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(render);
      })
      .catch(function () { host.remove(); /* honest dark: no feed, no box */ });
  }

  function start() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', start); return; }
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);
    var explicit = document.querySelectorAll('[data-tops-updates]');
    var hasFooterSlot = false;
    explicit.forEach(function (h) { if ((h.getAttribute('data-placement') || '') === 'footer') hasFooterSlot = true; });
    explicit.forEach(fillSlot);
    /* Dynamic slots (Unique placements, 2026-12-18): some slots are
       rendered AFTER page load — e.g. the booking-confirmation slot,
       which exists only inside the post-booking success markup. Watch
       for [data-tops-updates] nodes added later and fill each once. */
    if (window.MutationObserver) {
      var seen = new WeakSet();
      explicit.forEach(function (h) { seen.add(h); });
      var mo = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (n) {
            if (!n || n.nodeType !== 1) return;
            var hosts = [];
            if (n.hasAttribute && n.hasAttribute('data-tops-updates')) hosts.push(n);
            if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('[data-tops-updates]'), function (h) { hosts.push(h); });
            hosts.forEach(function (h) { if (!seen.has(h)) { seen.add(h); fillSlot(h); } });
          });
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    var noFooter = script && script.getAttribute('data-footer') === 'off';
    if (!hasFooterSlot && !noFooter) {
      var host = el('div');
      host.setAttribute('data-tops-updates', '');
      host.setAttribute('data-placement', 'footer');
      host.setAttribute('data-layout', 'footer-banner');
      host.setAttribute('data-tu-auto', 'footer');
      var foot = document.querySelector('footer');
      if (foot && foot.parentNode) foot.parentNode.insertBefore(host, foot);
      else document.body.appendChild(host);
      fillSlot(host);
    }
  }

  /* Console preview API: render one promo in one layout — the console
     previews are this exact renderer, so preview == live. */
  /* Ad Updates system (Owner naming, 2026-12-18): the publishing
     snippet answers to AdUpdates; TopsUpdates remains as the
     Area 153 console alias. */
  window.TopsUpdates = {
    preview: function (host, promo, layout) {
      if (!document.querySelector('style[data-tu]')) { var st = el('style'); st.setAttribute('data-tu', '1'); st.textContent = css; document.head.appendChild(st); }
      host.innerHTML = '';
      host.className = '';
      var single = Object.assign({}, promo, { clickUrl: promo.ctaUrl || '#' });
      mountStage(host, 'preview', layout || 'card', [single], 0, true);
    },
    version: 3, /* Ad Updates everywhere run 2026-12-18: static fleet slots + data-door honoured · CocoCane separate-business brand treatment (tu-coco) added 2026-12-18 (APR-20261218-034) */
  };
  window.AdUpdates = window.TopsUpdates;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
