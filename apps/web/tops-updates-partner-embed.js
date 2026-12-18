/* FlyStream Partner Network — partner embed kit (Area 153, Phase 2,
   2026-12-18). The partner-side deployment of the SAME ad structure
   Top Speed runs on its own surfaces (Tops Updates embed v2): the
   same designed layouts, the same placement discipline, rendered on
   a PARTNER site. One script tag (issued at partner onboarding):
     <script async src="https://topspeedserviceos.com/tops-updates-partner-embed.js" data-partner="YOUR_PARTNER_KEY"></script>
   plus explicit slots the HOST places in its own page flow:
     <div data-ts-partner data-placement="partner-tile"
          data-door="customer" data-city="fort-lauderdale"></div>
   (placements: partner-tile, partner-embed, partner-rectangle,
   partner-confirmation, partner-empty-state; stages: card,
   footer-banner, medium-rectangle — the renderer also carries the
   full v2 stage set).
   STRUCTURE RULES (the kit contract, /partner-ad-kit):
     - The embed NEVER injects, floats, sticks, pops up or overlays
       host content. It fills ONLY slots the host placed.
     - Every ad carries the AD label; ads are never disguised as
       host content. Fixed stage sizes — rotation never shifts the
       host layout. All API text renders via textContent.
     - Door/context matching: data-door (customer | pm |
       commercial) and data-city are honoured server-side.
     - FAIL DARK: the feed serves only APPROVED partner keys
       (signed agreement + verified domain + full publisher gate
       set + Owner approval). Any other key — or no key — receives
       serving:false and every slot renders NOTHING, no empty box.
       Partners live: 0 today, so this embed currently serves
       nowhere; it activates per partner at onboarding.
   Design: identical renderer lineage to embed v2 — CSS container
   queries adapt every stage to the SLOT's width, big fluid type,
   designed brand-block heroes (never a personal photo), 12s
   rotation pausing on hover/focus/touch, reduced-motion safe.
   Impressions beacon to /tops-updates/partner-track; clicks ride
   the counted /tops-updates/partner-click/:id redirect. */
(function () {
  'use strict';
  if (window.__tsPartnerLoaded) return;
  window.__tsPartnerLoaded = true;

  var script = document.currentScript;
  var API = (script && script.getAttribute('data-api')) || 'https://top-speed-service-os.vercel.app/api/v1';
  var PARTNER_KEY = (script && script.getAttribute('data-partner')) || '';
  var SURFACE = String(location.hostname || '').toLowerCase();
  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { /* motion allowed */ }

  var css = [
    '.tp-stage{position:relative;overflow:hidden;border-radius:16px;background:#0a1428;color:#eef2f7;font-family:Inter,system-ui,sans-serif;box-shadow:0 12px 34px rgba(2,8,23,.38);container-type:inline-size}',
    '.tp-slide{position:absolute;inset:0;opacity:0;transition:opacity .45s ease;pointer-events:none;display:flex;text-decoration:none;color:inherit;min-width:0}',
    '.tp-slide.tp-on{opacity:1;pointer-events:auto}',
    '.tp-eyebrow{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffd166;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tp-head{font-weight:800;line-height:1.18;color:#fff;overflow-wrap:break-word}',
    '.tp-sub{line-height:1.45;color:#c4d2e4;overflow-wrap:break-word}',
    '.tp-cta{flex:none;white-space:nowrap;display:inline-block;background:#c8111a;color:#fff;font-weight:800;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(224,26,34,.4)}',
    '.tp-cta:hover{background:#b30f16}',
    '.tp-brandrow{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.08em;color:#9fb4d0;text-transform:uppercase;min-width:0;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.tp-img{object-fit:cover;display:block;background:#101f3a}',
    /* designed brand-block hero (no-image promos): the red banner
       composition from the approved designs, never a bare letter */
    '.tp-brandblock{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:linear-gradient(160deg,#c8111a 0%,#a30d13 78%);color:#fff;text-align:center;padding:10px}',
    '.tp-brandblock .tp-bb-name{font-weight:900;letter-spacing:.06em;line-height:1.05;text-transform:uppercase}',
    '.tp-brandblock .tp-bb-sub{font-weight:700;letter-spacing:.28em;font-size:10px;text-transform:uppercase;opacity:.92}',
    '.tp-brandblock .tp-bb-check{height:8px;align-self:stretch;margin:6px -10px -10px;background:repeating-conic-gradient(#0a1428 0% 25%,#fff 0% 50%) 0 0/16px 16px}',
    '.tp-brandblock.tp-pepper{background:linear-gradient(160deg,#f2760a 0%,#c85a06 78%)}',
    '.tp-hero{min-width:0;overflow:hidden}',
    '.tp-hero img{width:100%;height:100%}',
    /* card — Zillow native tile, BIG */
    '.tp-card{height:clamp(360px,92vw,480px)}',
    '.tp-card .tp-slide{flex-direction:column}',
    '.tp-card .tp-hero{height:54%;width:100%;flex:none}',
    '.tp-card .tp-brandblock .tp-bb-name{font-size:34px}',
    '.tp-card .tp-body{padding:16px 20px 18px;display:flex;flex-direction:column;gap:7px;flex:1;min-height:0;min-width:0}',
    '.tp-card .tp-head{font-size:clamp(21px,7.2cqw,32px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-card .tp-sub{font-size:clamp(13.5px,3.6cqw,15.5px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-card .tp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;min-width:0}',
    '.tp-card .tp-cta{font-size:15px;padding:12px 24px}',
    '@container (max-width:380px){.tp-card .tp-hero{height:46%}.tp-card .tp-body{padding:13px 15px 14px}.tp-card .tp-brandrow{display:none}.tp-card .tp-row{justify-content:flex-end}}',
    /* footer banner — the tile stretched wide, BIG */
    '.tp-footer-banner{height:128px;border-radius:0;box-shadow:none}',
    '.tp-footer-banner .tp-slide{align-items:stretch}',
    '.tp-footer-banner .tp-hero{width:248px;flex:none}',
    '.tp-footer-banner .tp-brandblock .tp-bb-name{font-size:21px}',
    '.tp-footer-banner .tp-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:12px 18px;min-width:0}',
    '.tp-footer-banner .tp-head{font-size:clamp(19px,3.4cqw,26px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-footer-banner .tp-sub{font-size:clamp(13px,2.2cqw,15px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-footer-banner .tp-side{display:flex;align-items:center;padding:0 20px 0 8px;flex:none}',
    '.tp-footer-banner .tp-cta{font-size:15px;padding:13px 26px}',
    '@container (max-width:860px){.tp-footer-banner .tp-hero{width:168px}.tp-footer-banner .tp-brandblock .tp-bb-name{font-size:16px}}',
    '@container (max-width:620px){.tp-footer-banner .tp-hero{display:none}.tp-footer-banner .tp-head{-webkit-line-clamp:2}.tp-footer-banner .tp-sub{-webkit-line-clamp:2}}',
    '@media (max-width:620px){.tp-footer-banner{height:150px}}',
    '@container (max-width:400px){.tp-footer-banner .tp-body{padding:12px 14px}.tp-footer-banner .tp-side{padding:0 12px 0 4px}.tp-footer-banner .tp-cta{font-size:13.5px;padding:11px 18px}}',
    '@media (max-width:400px){.tp-footer-banner{height:160px}}',
    /* leaderboard — BIG wide strip (970-class), collapses by container */
    '.tp-leaderboard{height:120px;max-width:970px;margin:0 auto}',
    '.tp-leaderboard .tp-slide{align-items:stretch}',
    '.tp-leaderboard .tp-hero{width:190px;height:100%;flex:none}',
    '.tp-leaderboard .tp-brandblock .tp-bb-name{font-size:17px}',
    '.tp-leaderboard .tp-body{flex:1;padding:10px 16px;min-width:0;display:flex;flex-direction:column;gap:3px;justify-content:center}',
    '.tp-leaderboard .tp-head{font-size:clamp(17px,3.2cqw,24px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-leaderboard .tp-sub{font-size:clamp(12.5px,2cqw,14.5px);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-leaderboard .tp-side{display:flex;align-items:center;padding:0 16px 0 6px;flex:none}',
    '.tp-leaderboard .tp-cta{font-size:14px;padding:11px 22px}',
    '@container (max-width:640px){.tp-leaderboard .tp-hero{display:none}.tp-leaderboard .tp-head{-webkit-line-clamp:2}.tp-leaderboard .tp-sub{-webkit-line-clamp:2}}',
    '@media (max-width:640px){.tp-leaderboard{height:140px}}',
    '@container (max-width:380px){.tp-leaderboard .tp-cta{font-size:13px;padding:10px 16px}.tp-leaderboard .tp-body{padding:10px 12px}}',
    /* mobile banner — BIG tap target strip */
    '.tp-mobile-banner{height:112px;max-width:480px;margin:0 auto}',
    '.tp-mobile-banner .tp-slide{align-items:center}',
    '.tp-mobile-banner .tp-body{flex:1;padding:10px 14px;min-width:0}',
    '.tp-mobile-banner .tp-head{font-size:clamp(15.5px,5.4cqw,19px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-mobile-banner .tp-sub{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-mobile-banner .tp-side{display:flex;align-items:center;padding:0 14px 0 4px;flex:none}',
    '.tp-mobile-banner .tp-cta{font-size:13.5px;padding:10px 16px}',
    '@container (max-width:300px){.tp-mobile-banner .tp-slide{flex-direction:column;align-items:stretch;justify-content:center}.tp-mobile-banner .tp-side{padding:2px 14px 10px}}',
    '@media (max-width:480px){.tp-mobile-banner{height:138px}}',
    /* medium rectangle — BIG fluid 336x280 class */
    '.tp-medium-rectangle{width:336px;max-width:100%;aspect-ratio:336/280;margin:0 auto}',
    '.tp-medium-rectangle .tp-slide{flex-direction:column}',
    '.tp-medium-rectangle .tp-hero{height:46%;width:100%;flex:none}',
    '.tp-medium-rectangle .tp-brandblock .tp-bb-name{font-size:22px}',
    '.tp-medium-rectangle .tp-body{padding:12px 15px;display:flex;flex-direction:column;gap:5px;flex:1;min-height:0;min-width:0}',
    '.tp-medium-rectangle .tp-head{font-size:clamp(17px,6cqw,21px);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-medium-rectangle .tp-sub{font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tp-medium-rectangle .tp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;min-width:0}',
    '.tp-medium-rectangle .tp-cta{font-size:13.5px;padding:10px 18px}',
    '@container (max-width:280px){.tp-medium-rectangle .tp-brandrow{display:none}.tp-medium-rectangle .tp-row{justify-content:flex-end}}',
    /* skyscraper / half page */
    '.tp-skyscraper{width:300px;max-width:100%;aspect-ratio:300/600;margin:0 auto}',
    '.tp-skyscraper.tp-narrow{width:160px;aspect-ratio:160/600}',
    '.tp-skyscraper .tp-slide{flex-direction:column}',
    '.tp-skyscraper .tp-hero{height:34%;width:100%;flex:none}',
    '.tp-skyscraper .tp-brandblock .tp-bb-name{font-size:24px}',
    '.tp-skyscraper.tp-narrow .tp-brandblock .tp-bb-name{font-size:15px}',
    '.tp-skyscraper .tp-body{padding:16px;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;min-width:0}',
    '.tp-skyscraper .tp-head{font-size:clamp(19px,7cqw,23px)}',
    '.tp-skyscraper .tp-sub{font-size:13.5px}',
    '.tp-skyscraper .tp-row{margin-top:auto;display:flex;flex-direction:column;gap:10px;align-items:flex-start;width:100%;min-width:0;box-sizing:border-box}',
    '.tp-skyscraper .tp-cta{font-size:14px;padding:12px 20px}',
    /* video */
    '.tp-video{aspect-ratio:16/9;background:#000}',
    '.tp-video.tp-portrait{aspect-ratio:9/16;max-width:340px;margin:0 auto}',
    '.tp-video video{width:100%;height:100%;object-fit:cover;display:block}',
    '.tp-video .tp-cap{position:absolute;left:0;right:0;bottom:0;padding:30px 16px 12px;background:linear-gradient(transparent,rgba(2,8,23,.88));display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-width:0}',
    '.tp-video .tp-captext{min-width:0}',
    '.tp-video .tp-head{font-size:clamp(16px,4.6cqw,21px)}',
    '.tp-video .tp-cta{font-size:13.5px;padding:10px 18px}',
    '.tp-video .tp-skip{position:absolute;right:10px;bottom:58px;background:rgba(2,8,23,.8);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;font-size:12px;padding:6px 10px;cursor:pointer}',
    '.tp-dots{position:absolute;right:10px;top:8px;display:flex;gap:5px;z-index:3}',
    '.tp-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35);display:block}',
    '.tp-dots i.tp-on{background:#c8111a}',
    '.tp-house{position:absolute;left:10px;top:8px;z-index:3;font-size:9.5px;font-weight:800;letter-spacing:.1em;background:rgba(2,8,23,.72);color:#ffd166;border:1px solid rgba(255,209,102,.5);border-radius:999px;padding:2px 8px}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function hero(p) {
    var h = el('div', 'tp-hero');
    if (p.image && p.image.url) {
      var img = el('img', 'tp-img');
      img.src = p.image.url;
      img.alt = p.image.alt || '';
      img.loading = 'lazy';
      h.appendChild(img);
    } else {
      /* Designed brand block (approved composition): red banner,
         brand name, checker strip. PEPPER promos get the orange
         Pepper block. Never a personal photo, never a bare letter. */
      var pepper = /pepper/i.test(p.brand || '');
      var block = el('div', 'tp-brandblock' + (pepper ? ' tp-pepper' : ''));
      block.setAttribute('aria-hidden', 'true');
      block.appendChild(el('div', 'tp-bb-name', pepper ? 'Pepper' : 'Top Speed'));
      block.appendChild(el('div', 'tp-bb-sub', pepper ? 'Ask Pepper' : 'Appliance'));
      block.appendChild(el('div', 'tp-bb-check'));
      h.appendChild(block);
    }
    return h;
  }

  function brandRow(p) {
    var row = el('div', 'tp-brandrow');
    row.appendChild(el('span', null, p.brand || 'TOP SPEED'));
    var dot = el('span', null, '·'); row.appendChild(dot);
    row.appendChild(el('span', null, 'FlyStream Partner Network'));
    return row;
  }

  function slide(p, layout, placement) {
    var a = el('a', 'tp-slide');
    a.href = p.clickUrl;
    a.setAttribute('aria-label', p.headline);
    if (layout === 'video' && p.video && p.video.url) {
      var v = document.createElement('video');
      v.src = p.video.url; v.muted = true; v.autoplay = true; v.loop = true; v.playsInline = true;
      if (p.video.poster) v.poster = p.video.poster;
      a.appendChild(v);
      var cap = el('div', 'tp-cap');
      var capText = el('div', 'tp-captext');
      capText.appendChild(el('div', 'tp-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
      capText.appendChild(el('div', 'tp-head', p.headline));
      cap.appendChild(capText);
      cap.appendChild(el('span', 'tp-cta', p.ctaText || 'Learn More'));
      a.appendChild(cap);
      if (placement === 'partner-video') {
        var skip = el('button', 'tp-skip', 'Skip');
        skip.type = 'button';
        skip.style.display = 'none';
        skip.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); var s = a.closest('.tp-stage'); if (s) s.remove(); });
        a.appendChild(skip);
        setTimeout(function () { skip.style.display = 'block'; }, 5000);
      }
      return a;
    }
    var body = el('div', 'tp-body');
    body.appendChild(el('div', 'tp-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
    body.appendChild(el('div', 'tp-head', p.headline));
    if (p.subline) body.appendChild(el('div', 'tp-sub', p.subline));
    var wide = (layout === 'footer-banner' || layout === 'leaderboard' || layout === 'mobile-banner');
    if (wide) {
      a.appendChild(hero(p));
      a.appendChild(body);
      var side = el('div', 'tp-side');
      side.appendChild(el('span', 'tp-cta', p.ctaText || 'Learn More'));
      a.appendChild(side);
    } else {
      a.appendChild(hero(p));
      var row = el('div', 'tp-row');
      row.appendChild(brandRow(p));
      row.appendChild(el('span', 'tp-cta', p.ctaText || 'Learn More'));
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
    /* Partner events are recorded on the partner track ONLY —
       never inside house counts. Clicks are counted server-side by
       the partner-click redirect, so this beacons impressions. */
    post('/tops-updates/partner-track', { partner: PARTNER_KEY, promoId: promoId, type: type, placement: placement });
  }

  function mountStage(host, placement, layout, promos, rotateSeconds, noTrack) {
    if (!promos.length) { host.remove(); return; }
    host.classList.add('tp-stage', 'tp-' + layout);
    if (layout === 'skyscraper' && host.getAttribute('data-variant') === 'narrow') host.classList.add('tp-narrow');
    if (layout === 'video' && promos[0].video && promos[0].video.aspect === '9:16') host.classList.add('tp-portrait');
    var tag = el('span', 'tp-house', promos[0].label || 'AD — TOP SPEED');
    host.appendChild(tag);
    var slides = promos.map(function (p, i) {
      var s = slide(p, layout, placement);
      host.appendChild(s); return s;
    });
    var dots = null;
    if (slides.length > 1) {
      dots = el('div', 'tp-dots');
      slides.forEach(function () { dots.appendChild(el('i')); });
      host.appendChild(dots);
    }
    var idx = 0, cycle = 1, timer = null, paused = false;
    function show(n) {
      slides.forEach(function (s, i) { s.classList.toggle('tp-on', i === n); });
      if (dots) Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('tp-on', i === n); });
      if (!noTrack) beacon(promos[n].id, 'impression', placement, cycle);
      var v = slides[n].querySelector('video');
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

  function fillSlot(host) {
    var placement = host.getAttribute('data-placement') || 'partner-tile';
    var key = host.getAttribute('data-partner') || PARTNER_KEY;
    var city = host.getAttribute('data-city') || '';
    var county = host.getAttribute('data-county') || '';
    var door = host.getAttribute('data-door') || '';
    var qs = 'partner=' + encodeURIComponent(key) + '&placement=' + encodeURIComponent(placement)
      + (city ? '&city=' + encodeURIComponent(city) : '') + (county ? '&county=' + encodeURIComponent(county) : '')
      + (door ? '&door=' + encodeURIComponent(door) : '');
    /* ONE delivery path: the gated partner feed. There is no house
       fallback — an unapproved key gets serving:false and the slot
       renders nothing (fail dark, no empty box). */
    fetch(API + '/tops-updates/partner-feed?' + qs, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var promos = (j && j.data && j.data.serving && j.data.promos) || [];
        if (!promos.length) { host.remove(); return; }
        var layout = promos[0].layouts && promos[0].layouts[0] ? promos[0].layouts[0] : 'card';
        mountStage(host, placement, layout, promos, j.data.rotateSeconds);
      })
      .catch(function () { host.remove(); /* honest dark: no feed, no box */ });
  }

  function start() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', start); return; }
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);
    /* Explicit host-placed slots ONLY. Unlike the house embed, this
       kit NEVER auto-inserts a footer or any other slot — the host
       page owns its layout; the network fills what the host placed. */
    var explicit = document.querySelectorAll('[data-ts-partner]');
    explicit.forEach(fillSlot);
    /* Late slots: partner confirmation / empty-state slots often
       render AFTER page load (the partner-confirmation placement
       exists only inside the host's post-action markup). Watch for
       [data-ts-partner] nodes added later and fill each once. */
    if (window.MutationObserver) {
      var seen = new WeakSet();
      explicit.forEach(function (h) { seen.add(h); });
      var mo = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (n) {
            if (!n || n.nodeType !== 1) return;
            var hosts = [];
            if (n.hasAttribute && n.hasAttribute('data-ts-partner')) hosts.push(n);
            if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('[data-ts-partner]'), function (h) { hosts.push(h); });
            hosts.forEach(function (h) { if (!seen.has(h)) { seen.add(h); fillSlot(h); } });
          });
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
