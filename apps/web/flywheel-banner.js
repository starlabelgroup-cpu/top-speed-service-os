/* Top Speed — Flywheel header ad streamer (PT-377, 2026-12-08).
   the Owner's directive 2026-12-08: "Create streaming text advertising
   system at to header with super advanced ad circulation every minute
   with deals, discounts, rewards, savings and more."

   This is the streaming evolution of the Flywheel mini banner
   (2026-11-16): the same slim in-flow bar at the very top of the
   page, the same "AD" disclosure chip, the same dismiss control —
   but instead of pinning the first feed item, the bar now CIRCULATES
   the full rotation set every 60 seconds with a crossfade/slide
   transition and a thin progress hairline that fills across each
   minute. The rotation set is real feed content only:

     1. GET /ad-studio/display — every ACTIVE + BANNER campaign
        (house + owner-approved advertiser), requested with the exact
        category/audience parameters this script has always used, so
        server-side impression counting is unchanged (one display
        serve per page load counts every placement it carries).
     2. GET /promotions — the standing house promotions (referral
        savings, the diagnostic offer, the review credit, Turbo
        Search): the deals/discounts/rewards layer. Its ads array is
        the same campaign set as (1), so it is only used as a
        fallback when the display feed itself is empty.

   No copy is invented here: every slide renders a feed record's own
   advertiser name, headline/offering and CTA, and links where that
   record points (ad clicks ride the feed's counted clickPath, like
   before; promo clicks go to the promo's own ctaUrl).

   Audience rules are inherited, never re-decided: both feeds apply
   the P-61/P-63 server-side scoping (a commercial audience never
   receives a residential-priced item), and this script adds the same
   client-side second layer promos-embed.js uses — an item whose
   declared audience is not this surface's is dropped, and on a
   commercial surface any "$99 diagnostic" copy is dropped too.

   Behaviour:
     - Rotation pauses on hover, on keyboard focus inside the bar,
       on touch-hold, and while the tab is hidden; it resumes with
       the time left on the current item, never a reset.
     - Dismiss (×) removes the CURRENT item for the rest of the
       session (sessionStorage, same key as the old banner) and
       advances to the next; dismissing the last item removes the bar.
     - prefers-reduced-motion: no auto-rotation, no transitions, no
       progress animation — small prev/next buttons advance manually.
     - A single-item set renders exactly like the old static banner.
     - The feeds re-read every 15 minutes; a changed set re-renders
       in place, keeping the current item when it still exists.
     - HONEST DARK STATE (unchanged): no feed items → NO bar. Never
       a filler, never a placeholder promo, never a broken layout.
     - The bar's height is fixed by construction (fixed-height slide
       viewport, absolutely stacked slides), so rotation can never
       shift the page below it.
*/
(function () {
  if (window.__fwbLoaded) return;
  window.__fwbLoaded = true;

  var script = document.currentScript;
  var API = (script && script.getAttribute('data-api')) || 'https://top-speed-service-os.vercel.app/api/v1';
  var category = (script && script.getAttribute('data-category')) || '';
  var INTERVAL = (typeof window.__FWB_INTERVAL_MS === 'number' && window.__FWB_INTERVAL_MS > 0)
    ? window.__FWB_INTERVAL_MS : 60000;
  var REFRESH_MS = 15 * 60 * 1000;

  var REDUCED = false;
  try {
    REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { /* no matchMedia: treat as motion allowed */ }

  /* Audience resolution: the script tag's declared audience wins;
     otherwise the same host derivation promos-embed.js uses. */
  var declaredAud = (script && script.dataset) ? (script.dataset.audience || '') : '';
  var hostAud = /(^|\.)appliancepro\.(net|app)$/.test(location.hostname) ? 'commercial' : 'residential';
  var AUD = declaredAud || hostAud;

  function carriesResidentialPrice(text) { return /\$99\s*diagnostic/i.test(text || ''); }
  function forAudience(item) {
    if (!item) return false;
    if (item.audience && item.audience !== 'all' && item.audience !== AUD) return false;
    if (AUD === 'commercial' && carriesResidentialPrice((item.headline || '') + ' ' + (item.copy || ''))) return false;
    return true;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ping(bannerId, type) {
    if (!bannerId) return;
    try {
      fetch(API + '/marketing/banners/' + bannerId + '/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: type }),
        keepalive: true,
      });
    } catch (e) { /* counters are best-effort */ }
  }

  var css = [
    '.fwb-bar{box-sizing:border-box;width:100%;background:#0C162B;color:#fff;font-family:Manrope,Inter,system-ui,sans-serif;border-bottom:2px solid #d92f3f;position:relative}',
    '.fwb-in{max-width:1180px;margin:0 auto;padding:8px 14px;display:flex;align-items:center;gap:12px}',
    '.fwb-ad{flex:0 0 auto;font-size:9.5px;font-weight:800;letter-spacing:.14em;color:#F5C518;border:1px solid rgba(245,197,24,.55);border-radius:4px;padding:2px 5px}',
    '.fwb-view{position:relative;flex:1 1 auto;min-width:0;height:28px}',
    '.fwb-slide{position:absolute;inset:0;display:flex;align-items:center;gap:12px;opacity:0;visibility:hidden;transform:translateY(7px);transition:opacity .55s ease,transform .55s ease,visibility 0s linear .55s}',
    '.fwb-slide.is-on{opacity:1;visibility:visible;transform:none;transition:opacity .55s ease,transform .55s ease,visibility 0s}',
    '.fwb-txt{flex:1 1 auto;min-width:0;font-size:13.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;text-decoration:none}',
    '.fwb-txt b{font-weight:800}',
    '.fwb-txt .fwb-off{color:#B9CFF2}',
    '.fwb-cta{flex:0 0 auto;background:#d92f3f;color:#fff;text-decoration:none;font-weight:800;font-size:13px;line-height:1;padding:7px 14px;border-radius:999px;white-space:nowrap}',
    '.fwb-cta:hover{background:#d63a49}',
    '.fwb-nav{flex:0 0 auto;background:none;border:1px solid rgba(185,207,242,.35);color:#B9CFF2;border-radius:999px;width:24px;height:24px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0}',
    '.fwb-nav:hover{color:#fff;border-color:rgba(185,207,242,.7)}',
    '.fwb-x{flex:0 0 auto;background:none;border:none;color:#B9CFF2;cursor:pointer;padding:4px;display:flex;align-items:center}',
    '.fwb-x:hover{color:#fff}',
    '.fwb-prog{position:absolute;left:0;right:0;bottom:0;height:2px;pointer-events:none}',
    '.fwb-prog i{display:block;height:100%;background:#F5C518;transform-origin:0 50%;transform:scaleX(0)}',
    '@media(max-width:560px){.fwb-view{height:38px}.fwb-txt{font-size:12px;line-height:1.3;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.fwb-cta{font-size:12px;padding:6px 11px}.fwb-in{gap:8px;padding:7px 10px}}',
    '@media(max-width:360px){.fwb-view{height:52px}.fwb-txt{-webkit-line-clamp:3}}',
    '@media (prefers-reduced-motion: reduce){.fwb-slide{transition:none}.fwb-prog{display:none}}',
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ── Session dismissals (same key the static banner used; the old
        single-id value is honoured as a one-item set). ── */
  function dismissedSet() {
    var set = {};
    try {
      var raw = sessionStorage.getItem('fwbDismissed');
      if (raw) {
        var parsed = null;
        try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
        if (parsed && Object.prototype.toString.call(parsed) === '[object Array]') {
          parsed.forEach(function (id) { set[id] = 1; });
        } else {
          set[raw] = 1;
        }
      }
    } catch (e) { /* private mode: nothing persists */ }
    return set;
  }
  function rememberDismissed(id) {
    try {
      var set = dismissedSet();
      set[id] = 1;
      sessionStorage.setItem('fwbDismissed', JSON.stringify(Object.keys(set)));
    } catch (e) { /* ignore */ }
  }

  /* ── State ── */
  var items = [];
  var slides = [];
  var currentIds = '';
  var idx = 0;
  var bar = null;
  var view = null;
  var progFill = null;
  var timer = null;
  var refreshTimer = null;
  var resumeTimer = null;
  var startedAt = 0;
  var remaining = INTERVAL;
  var paused = false;

  function setProgress(frac, animateMs) {
    if (!progFill || REDUCED) return;
    progFill.style.transition = 'none';
    progFill.style.transform = 'scaleX(' + frac + ')';
    if (animateMs > 0) {
      void progFill.offsetWidth; /* reflow so the transition restarts cleanly */
      progFill.style.transition = 'transform ' + animateMs + 'ms linear';
      progFill.style.transform = 'scaleX(1)';
    }
  }
  function stopTimer() {
    if (timer) { clearTimeout(timer); timer = null; }
  }
  function startTimer() {
    stopTimer();
    if (REDUCED || items.length < 2 || paused) return;
    startedAt = Date.now();
    timer = setTimeout(advance, remaining);
    setProgress(1 - remaining / INTERVAL, remaining);
  }
  function pause() {
    if (paused || REDUCED || items.length < 2) return;
    paused = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
      remaining -= (Date.now() - startedAt);
      if (remaining < 0) remaining = 0;
    }
    setProgress(1 - remaining / INTERVAL, 0);
  }
  function resume() {
    if (!paused) return;
    paused = false;
    startTimer();
  }
  function advance() { show((idx + 1) % items.length); }

  function show(i) {
    if (!items.length) return;
    idx = ((i % items.length) + items.length) % items.length;
    slides.forEach(function (s, k) {
      var on = k === idx;
      if (on) s.classList.add('is-on'); else s.classList.remove('is-on');
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    remaining = INTERVAL;
    if (paused) setProgress(0, 0);
    else startTimer();
  }

  function buildSlide(item) {
    var slide = el('div', 'fwb-slide');
    slide.setAttribute('aria-hidden', 'true');
    var link = el('a', 'fwb-txt');
    link.href = item.href || '#';
    link.setAttribute('aria-label', (item.name ? item.name + ' — ' : '') + item.text);
    link.appendChild(el('b', null, item.name));
    link.appendChild(el('span', 'fwb-off', ' — ' + item.text));
    slide.appendChild(link);
    if (item.ctaText && item.href) {
      var cta = el('a', 'fwb-cta', item.ctaText);
      cta.href = item.href;
      slide.appendChild(cta);
    }
    if (item.bannerId && !item.clickPath) {
      /* Fallback counting for a feed with no clickPath (unchanged
         from the static banner): clicks ping the banner counter. */
      var handler = function () { ping(item.bannerId, 'click'); };
      link.addEventListener('click', handler);
      var ctaEl = slide.querySelector ? slide.querySelector('.fwb-cta') : null;
      if (ctaEl) ctaEl.addEventListener('click', handler);
    }
    return slide;
  }

  function rebuildSlides() {
    if (!view) return;
    while (view.firstChild) view.removeChild(view.firstChild);
    slides = items.map(buildSlide);
    slides.forEach(function (s) { view.appendChild(s); });
  }

  function teardown() {
    stopTimer();
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
    if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
    if (bar) { bar.remove(); bar = null; view = null; progFill = null; }
    items = [];
    slides = [];
    currentIds = '';
  }

  function dismissCurrent() {
    var item = items[idx];
    if (item) rememberDismissed(item.id);
    items.splice(idx, 1);
    currentIds = items.map(function (it) { return it.id; }).join(',');
    if (!items.length) { teardown(); return; }
    if (idx >= items.length) idx = 0;
    rebuildSlides();
    show(idx);
  }

  function buildBar() {
    bar = el('div', 'fwb-bar');
    bar.setAttribute('role', 'complementary');
    bar.setAttribute('aria-label', 'Advertisement');
    var inner = el('div', 'fwb-in');
    inner.appendChild(el('span', 'fwb-ad', 'AD'));
    view = el('div', 'fwb-view');
    view.setAttribute('aria-live', 'off');
    inner.appendChild(view);
    if (REDUCED && items.length > 1) {
      var prev = el('button', 'fwb-nav', '‹');
      prev.type = 'button';
      prev.setAttribute('aria-label', 'Previous advertisement');
      prev.addEventListener('click', function () { show(idx - 1); });
      var next = el('button', 'fwb-nav', '›');
      next.type = 'button';
      next.setAttribute('aria-label', 'Next advertisement');
      next.addEventListener('click', function () { show(idx + 1); });
      inner.appendChild(prev);
      inner.appendChild(next);
    }
    var x = el('button', 'fwb-x');
    x.type = 'button';
    x.setAttribute('aria-label', 'Dismiss this ad');
    x.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    x.addEventListener('click', dismissCurrent);
    inner.appendChild(x);
    bar.appendChild(inner);
    var prog = el('div', 'fwb-prog');
    progFill = el('i');
    prog.appendChild(progFill);
    bar.appendChild(prog);

    bar.addEventListener('mouseenter', pause);
    bar.addEventListener('mouseleave', resume);
    bar.addEventListener('focusin', pause);
    bar.addEventListener('focusout', resume);
    bar.addEventListener('touchstart', function () {
      if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
      pause();
    }, { passive: true });
    var delayedResume = function () {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(resume, 3000);
    };
    bar.addEventListener('touchend', delayedResume, { passive: true });
    bar.addEventListener('touchcancel', delayedResume, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else resume();
    });

    if (document.body) document.body.insertBefore(bar, document.body.firstChild);
    rebuildSlides();
    show(0);
    if (!refreshTimer) refreshTimer = setInterval(function () { load(true); }, REFRESH_MS);
  }

  function applySet(set, isRefresh) {
    var dismissed = dismissedSet();
    set = set.filter(function (it) { return !dismissed[it.id]; });
    if (!set.length) {
      if (isRefresh && bar) teardown();
      return; /* honest dark: nothing to show, no bar */
    }
    var ids = set.map(function (it) { return it.id; }).join(',');
    if (isRefresh && bar && ids === currentIds) return; /* unchanged set: keep circulating */
    var keepId = (isRefresh && items[idx]) ? items[idx].id : null;
    items = set;
    currentIds = ids;
    var startAt = 0;
    if (keepId) {
      for (var k = 0; k < items.length; k++) if (items[k].id === keepId) { startAt = k; break; }
    }
    if (!bar) buildBar();
    else { rebuildSlides(); show(startAt); }
  }

  function fetchJson(url) {
    return fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function load(isRefresh) {
    /* The display feed request is byte-for-byte the one the static
       banner made: category and (only when declared) audience. */
    var displayUrl = API + '/ad-studio/display' +
      (category ? '?category=' + encodeURIComponent(category) : '') +
      (declaredAud ? (category ? '&' : '?') + 'audience=' + encodeURIComponent(declaredAud) : '');
    var promoUrl = API + '/promotions?audience=' + encodeURIComponent(AUD);
    Promise.all([fetchJson(displayUrl), fetchJson(promoUrl)]).then(function (res) {
      var display = (res[0] && res[0].data) || [];
      var promoData = (res[1] && res[1].data) || {};
      var set = [];
      var seen = {};
      function pushAd(ad) {
        if (!ad || !ad.id || seen[ad.id] || !forAudience(ad)) return;
        seen[ad.id] = 1;
        set.push({
          id: ad.id,
          name: ad.advertiserName || 'Top Speed Appliance',
          text: ad.offering || ad.headline || '',
          ctaText: ad.ctaText || '',
          href: ad.clickPath ? API + ad.clickPath : (ad.ctaUrl || ''),
          bannerId: ad.bannerId || null,
          clickPath: ad.clickPath || null,
        });
      }
      function pushPromo(p) {
        if (!p || !p.id || seen[p.id] || !forAudience(p)) return;
        seen[p.id] = 1;
        set.push({
          id: p.id,
          name: p.advertiserName || 'Top Speed Appliance',
          text: p.headline || '',
          ctaText: p.ctaText || '',
          href: p.ctaUrl || '',
          bannerId: null,
          clickPath: null,
        });
      }
      display.forEach(pushAd);
      if (!set.length) ((promoData.ads) || []).forEach(pushAd);
      ((promoData.promos) || []).forEach(pushPromo);
      applySet(set, isRefresh);
    }).catch(function () { /* dark on any failure — never a broken bar */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { load(false); });
  else load(false);
})();
