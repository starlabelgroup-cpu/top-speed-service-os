/* Tops Updates — fleet embed (Area 153, Ramone 2026-12-18).
   Top Speed's OWN inner promotions, streamed Google-style: every
   slot rotates the active house promos on a timed cycle with a clean
   crossfade, FlyStream pattern. One script tag:
     <script src="https://topspeedserviceos.com/tops-updates-embed.js" defer></script>
   gives the surface:
     - the FOOTER placement: a full-width footer banner inserted
       directly above the page <footer> (renders NOTHING when no
       footer promo is active — no empty box, no layout shift);
     - any explicit slot: <div data-tops-updates data-placement="home"
       data-layout="card"></div> (placements: home, footer,
       portal-side, pulsestream-display, pulsestream-video, app-footer;
       layouts: card, footer-banner, leaderboard, mobile-banner,
       medium-rectangle, skyscraper, video).
   Layouts follow the Zillow Native tile composition (image-forward,
   one headline, one supporting line, one CTA) in Top Speed red /
   black / white with the checkered motif. Rotation pauses on hover,
   focus and touch; prefers-reduced-motion disables auto-rotation.
   All API text is rendered with textContent — never innerHTML.
   Impressions are beaconed per rotation cycle; CTA clicks ride the
   counted /tops-updates/click/:id redirect to the promo's own page. */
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
    '.tu-stage{position:relative;overflow:hidden;border-radius:14px;background:#0a1428;color:#eef2f7;font-family:Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(2,8,23,.35)}',
    '.tu-slide{position:absolute;inset:0;opacity:0;transition:opacity .45s ease;pointer-events:none;display:flex;text-decoration:none;color:inherit}',
    '.tu-slide.tu-on{opacity:1;pointer-events:auto}',
    '.tu-eyebrow{font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffd166}',
    '.tu-head{font-weight:800;line-height:1.22;color:#fff}',
    '.tu-sub{line-height:1.45;color:#c4d2e4}',
    '.tu-cta{flex:none;display:inline-block;background:#e01a22;color:#fff;font-weight:800;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(224,26,34,.4)}',
    '.tu-cta:hover{background:#b30f16}',
    '.tu-brandrow{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.08em;color:#9fb4d0;text-transform:uppercase}',
    '.tu-checker{height:8px;background:repeating-conic-gradient(#0a1428 0% 25%,#fff 0% 50%) 0 0/16px 16px;opacity:.9}',
    '.tu-mark{flex:none;display:flex;align-items:center;justify-content:center;background:#f2760a;color:#fff;font-weight:900;border-radius:10px}',
    '.tu-img{object-fit:cover;display:block;background:#101f3a}',
    /* card — Zillow native tile */
    '.tu-card{aspect-ratio:828/560;min-height:300px}',
    '.tu-card .tu-slide{flex-direction:column}',
    '.tu-card .tu-hero{height:52%;width:100%}',
    '.tu-card .tu-hero img{width:100%;height:100%}',
    '.tu-card .tu-hero .tu-mark{width:100%;height:100%;border-radius:0;font-size:64px}',
    '.tu-card .tu-body{padding:14px 18px 16px;display:flex;flex-direction:column;gap:6px;flex:1}',
    '.tu-card .tu-head{font-size:clamp(19px,3.4vw,27px)}',
    '.tu-card .tu-sub{font-size:14px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-card .tu-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto}',
    '.tu-card .tu-cta{font-size:14px;padding:10px 20px}',
    /* footer banner — the tile stretched wide */
    '.tu-footer-banner{height:104px;border-radius:0;box-shadow:none}',
    '.tu-footer-banner .tu-slide{align-items:stretch}',
    '.tu-footer-banner .tu-hero{width:196px;flex:none}',
    '.tu-footer-banner .tu-hero img{width:100%;height:100%}',
    '.tu-footer-banner .tu-hero .tu-mark{width:100%;height:100%;border-radius:0;font-size:40px}',
    '.tu-footer-banner .tu-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:10px 16px;min-width:0}',
    '.tu-footer-banner .tu-head{font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tu-footer-banner .tu-sub{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tu-footer-banner .tu-side{display:flex;align-items:center;padding:0 18px 0 6px}',
    '.tu-footer-banner .tu-cta{font-size:14px;padding:11px 22px}',
    '@media(max-width:760px){.tu-footer-banner{height:132px}.tu-footer-banner .tu-hero{display:none}.tu-footer-banner .tu-head{font-size:16.5px;white-space:normal}.tu-footer-banner .tu-sub{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tu-footer-banner .tu-cta{font-size:13px;padding:9px 16px}}',
    /* leaderboard 728x90 -> mobile banner */
    '.tu-leaderboard{height:90px;max-width:728px;margin:0 auto}',
    '.tu-leaderboard .tu-slide{align-items:center}',
    '.tu-leaderboard .tu-hero{width:120px;height:100%;flex:none}',
    '.tu-leaderboard .tu-hero img{width:100%;height:100%}',
    '.tu-leaderboard .tu-hero .tu-mark{width:100%;height:100%;border-radius:0;font-size:30px}',
    '.tu-leaderboard .tu-body{flex:1;padding:8px 14px;min-width:0;display:flex;flex-direction:column;gap:2px;justify-content:center}',
    '.tu-leaderboard .tu-head{font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tu-leaderboard .tu-sub{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tu-leaderboard .tu-side{display:flex;align-items:center;padding:0 14px 0 4px}',
    '.tu-leaderboard .tu-cta{font-size:13px;padding:8px 16px}',
    '@media(max-width:760px){.tu-leaderboard{height:100px}.tu-leaderboard .tu-hero{display:none}.tu-leaderboard .tu-head{white-space:normal;font-size:15px}}',
    /* mobile banner */
    '.tu-mobile-banner{height:100px;max-width:420px;margin:0 auto}',
    '.tu-mobile-banner .tu-slide{align-items:center}',
    '.tu-mobile-banner .tu-body{flex:1;padding:8px 12px;min-width:0}',
    '.tu-mobile-banner .tu-head{font-size:15px}',
    '.tu-mobile-banner .tu-sub{font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-mobile-banner .tu-side{display:flex;align-items:center;padding:0 12px 0 2px}',
    '.tu-mobile-banner .tu-cta{font-size:12.5px;padding:8px 13px}',
    /* medium rectangle 300x250 */
    '.tu-medium-rectangle{width:300px;max-width:100%;aspect-ratio:300/250}',
    '.tu-medium-rectangle .tu-slide{flex-direction:column}',
    '.tu-medium-rectangle .tu-hero{height:44%;width:100%}',
    '.tu-medium-rectangle .tu-hero img{width:100%;height:100%}',
    '.tu-medium-rectangle .tu-hero .tu-mark{width:100%;height:100%;border-radius:0;font-size:44px}',
    '.tu-medium-rectangle .tu-body{padding:10px 13px;display:flex;flex-direction:column;gap:4px;flex:1}',
    '.tu-medium-rectangle .tu-head{font-size:16.5px}',
    '.tu-medium-rectangle .tu-sub{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.tu-medium-rectangle .tu-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}',
    '.tu-medium-rectangle .tu-cta{font-size:12.5px;padding:8px 14px}',
    /* skyscraper / half page */
    '.tu-skyscraper{width:300px;max-width:100%;aspect-ratio:300/600;margin:0 auto}',
    '.tu-skyscraper.tu-narrow{width:160px;aspect-ratio:160/600}',
    '.tu-skyscraper .tu-slide{flex-direction:column}',
    '.tu-skyscraper .tu-hero{height:34%;width:100%}',
    '.tu-skyscraper .tu-hero img{width:100%;height:100%}',
    '.tu-skyscraper .tu-hero .tu-mark{width:100%;height:100%;border-radius:0;font-size:52px}',
    '.tu-skyscraper .tu-body{padding:14px;display:flex;flex-direction:column;gap:7px;flex:1}',
    '.tu-skyscraper .tu-head{font-size:19px}',
    '.tu-skyscraper .tu-sub{font-size:13px}',
    '.tu-skyscraper .tu-row{margin-top:auto;display:flex;flex-direction:column;gap:10px;align-items:flex-start}',
    '.tu-skyscraper .tu-cta{font-size:13.5px;padding:10px 18px}',
    /* video */
    '.tu-video{aspect-ratio:16/9;background:#000}',
    '.tu-video.tu-portrait{aspect-ratio:9/16;max-width:340px;margin:0 auto}',
    '.tu-video video{width:100%;height:100%;object-fit:cover;display:block}',
    '.tu-video .tu-cap{position:absolute;left:0;right:0;bottom:0;padding:26px 14px 10px;background:linear-gradient(transparent,rgba(2,8,23,.85));display:flex;align-items:flex-end;justify-content:space-between;gap:10px}',
    '.tu-video .tu-head{font-size:16px}',
    '.tu-video .tu-cta{font-size:12.5px;padding:8px 14px}',
    '.tu-video .tu-skip{position:absolute;right:10px;bottom:52px;background:rgba(2,8,23,.8);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;font-size:12px;padding:6px 10px;cursor:pointer}',
    '.tu-dots{position:absolute;right:10px;top:8px;display:flex;gap:5px;z-index:3}',
    '.tu-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35);display:block}',
    '.tu-dots i.tu-on{background:#e01a22}',
    '.tu-house{position:absolute;left:10px;top:8px;z-index:3;font-size:9.5px;font-weight:800;letter-spacing:.1em;background:rgba(2,8,23,.72);color:#ffd166;border:1px solid rgba(255,209,102,.5);border-radius:999px;padding:2px 8px}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function hero(p) {
    var h = el('div', 'tu-hero');
    if (p.image && p.image.url) {
      var img = el('img', 'tu-img');
      img.src = p.image.url;
      img.alt = p.image.alt || '';
      img.loading = 'lazy';
      h.appendChild(img);
    } else {
      var mark = el('div', 'tu-mark', (p.brand || 'T').trim().charAt(0).toUpperCase() || 'T');
      mark.setAttribute('aria-hidden', 'true');
      h.appendChild(mark);
    }
    return h;
  }

  function brandRow(p) {
    var row = el('div', 'tu-brandrow');
    row.appendChild(el('span', null, p.brand || 'TOP SPEED'));
    var dot = el('span', null, '·'); row.appendChild(dot);
    row.appendChild(el('span', null, 'The Faster, The Better.'));
    return row;
  }

  function slide(p, layout, placement) {
    var a = el('a', 'tu-slide');
    a.href = p.clickUrl;
    a.setAttribute('aria-label', p.headline);
    if (layout === 'video' && p.video && p.video.url) {
      var v = document.createElement('video');
      v.src = p.video.url; v.muted = true; v.autoplay = true; v.loop = true; v.playsInline = true;
      if (p.video.poster) v.poster = p.video.poster;
      a.appendChild(v);
      var cap = el('div', 'tu-cap');
      var capText = el('div');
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
    var body = el('div', 'tu-body');
    body.appendChild(el('div', 'tu-eyebrow', p.eyebrow || 'TOP SPEED OFFER'));
    body.appendChild(el('div', 'tu-head', p.headline));
    if (p.subline) body.appendChild(el('div', 'tu-sub', p.subline));
    var wide = (layout === 'footer-banner' || layout === 'leaderboard' || layout === 'mobile-banner');
    if (wide) {
      a.appendChild(hero(p));
      a.appendChild(body);
      var side = el('div', 'tu-side');
      side.appendChild(el('span', 'tu-cta', p.ctaText || 'Learn More'));
      a.appendChild(side);
    } else {
      a.appendChild(hero(p));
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
    /* Interconnect (Area 153 x AdStream OS Area 139): the same event
       ingests into AdStream as channel 'tops' with a dedup token, so
       AdStream staff reports carry Tops Updates delivery. */
    post('/adstream-os/events', { channel: 'tops', kind: type, token: 'tu:' + promoId + ':' + SURFACE + ':' + placement + ':' + cycle + ':' + type, placement: placement, service: 'tops-updates' });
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
      slides.forEach(function (s, i) { s.classList.toggle('tu-on', i === n); });
      if (dots) Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('tu-on', i === n); });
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

  function pageCity() {
    var m = /\/locations\/([a-z0-9-]+)/i.exec(window.location.pathname || '');
    return m ? m[1] : '';
  }

  function fillSlot(host) {
    var placement = host.getAttribute('data-placement') || 'footer';
    var layout = host.getAttribute('data-layout') || (placement === 'footer' ? 'footer-banner' : 'card');
    var city = host.getAttribute('data-city') || pageCity();
    var county = host.getAttribute('data-county') || '';
    var qs = 'placement=' + encodeURIComponent(placement) + '&surface=' + encodeURIComponent(SURFACE) + '&layout=' + encodeURIComponent(layout)
      + (city ? '&city=' + encodeURIComponent(city) : '') + (county ? '&county=' + encodeURIComponent(county) : '');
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

  /* Console preview API: render one draft promo in one layout. */
  window.TopsUpdates = {
    preview: function (host, promo, layout) {
      if (!document.querySelector('style[data-tu]')) { var st = el('style'); st.setAttribute('data-tu', '1'); st.textContent = css; document.head.appendChild(st); }
      host.innerHTML = '';
      host.className = '';
      var single = Object.assign({}, promo, { clickUrl: promo.ctaUrl || '#' });
      mountStage(host, 'preview', layout || 'card', [single], 0, true);
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
