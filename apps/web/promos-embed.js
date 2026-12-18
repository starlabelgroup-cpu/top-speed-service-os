/**
 * Top Speed Promotions + Ads — embed widget (Owner directive
 * 2026-11-29: "Create apps display promotions and ads in all
 * platforms" — customer apps + all public sites, promos + approved
 * ads).
 *
 * One script tag adds the promotions display to any customer surface:
 *   <script src="https://topspeedserviceos.com/promos-embed.js" defer></script>
 * It renders a floating "Offers" button (bottom-left, clear of the
 * Speedy chat) that opens a panel fed by the public promotions feed
 * (GET /api/v1/promotions): standing house promotions first, then the
 * ACTIVE, owner-approved Ad Studio banner campaigns. If the feed is
 * empty the button never stays — no filler, ever.
 *
 * P-62 (approved 2026-12-05): first-paint preload. The pill shell now
 * paints immediately when this script executes — styles, button and
 * panel skeleton — while the feed fetch runs in parallel (with a
 * preconnect to the API origin). When the feed settles, the panel
 * fills with the real cards; if the feed is empty or unreachable the
 * shell removes itself, so the honest-dark rule still holds and no
 * dead pill ever lingers.
 *
 * Pages may also add an inline strip anywhere:
 *   <div data-ts-promos></div>
 * and the same cards render there as a horizontal strip.
 *
 * All dynamic text is rendered with textContent — no innerHTML with
 * API data. Styles are self-contained and prefixed (tsp-).
 */
(function () {
  'use strict';
  var API = 'https://top-speed-service-os.vercel.app/api/v1/promotions';
  /* Audience scoping (P-61 / D-22): commercial hosts never render
     residential-only offers. The feed filters server-side; this is the
     client-side second layer. */
  /* P-116 host scoping (pattern: P-110 speedy-widget cleanout branch):
     cleanoutvents = vent-only, never the $99 diagnostic card/ad;
     broward = price-free (its footer publishes no prices on purpose).
     Both ride the commercial feed (server scrubs residential $99) plus
     the client filter below. Flagship/appliancepro unchanged. */
  var HOST = String(location.hostname || '').toLowerCase();
  var CLEANOUT = HOST.indexOf('cleanoutvents') > -1;
  var BROWARD = HOST.indexOf('broward') > -1;
  var AUD = (/(^|\.)appliancepro\.(net|app)$/.test(HOST) || CLEANOUT || BROWARD) ? 'commercial' : 'residential';
  function scopedItem(it) {
    if (!CLEANOUT && !BROWARD) return true;
    var text = ((it.headline || '') + ' ' + (it.copy || '') + ' ' + (it.tag || '')).toLowerCase();
    if (BROWARD) return !/\$\s?\d/.test(text);
    if (/\$\s?99\b|diagnostic/.test(text)) return false;
    return /vent|dryer|turbo/.test(text);
  }
  var CLICK_BASE = 'https://top-speed-service-os.vercel.app/api/v1';

  var css = [
    '.tsp-btn{position:fixed;left:16px;bottom:16px;z-index:99990;display:none;align-items:center;gap:8px;',
    'background:#0a1428;color:#fff;border:1px solid #2b4a7f;border-radius:999px;padding:11px 18px;',
    'font:600 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(2,8,23,.45)}',
    '.tsp-btn .tsp-dot{width:9px;height:9px;border-radius:50%;background:#e63946;flex:none}',
    '.tsp-btn.tsp-on{display:inline-flex}',
    '.tsp-btn.tsp-loading .tsp-dot{animation:tsp-pulse 1s ease-in-out infinite}',
    '@keyframes tsp-pulse{0%,100%{opacity:1}50%{opacity:.25}}',
    '.tsp-panel{position:fixed;left:16px;bottom:70px;z-index:99991;width:min(380px,calc(100vw - 32px));',
    'max-height:min(70vh,560px);overflow:auto;background:#0a1428;color:#eef2f7;border:1px solid #2b4a7f;',
    'border-radius:16px;box-shadow:0 18px 48px rgba(2,8,23,.55);display:none;font-family:Inter,system-ui,sans-serif}',
    '.tsp-panel.tsp-on{display:block}',
    '@media(max-width:760px){.tsp-btn{padding:10px 15px;font-size:13.5px;white-space:nowrap}.tsp-btn.tsp-docked{left:50%;transform:translateX(-50%);bottom:calc(80px + env(safe-area-inset-bottom,0px))}.tsp-panel{left:12px;right:12px;top:12px;bottom:12px;width:auto;max-height:calc(100dvh - 24px);overscroll-behavior:contain}.tsp-panel.tsp-docked{left:12px;right:12px;transform:none;top:12px;bottom:12px}.tsp-head{position:sticky;top:0;background:#0a1428;color:#fff;z-index:2;padding:12px 14px 6px}.tsp-card{margin:8px 10px;padding:10px 12px}.tsp-card p{font-size:12.5px;margin-bottom:7px}.tsp-cta{padding:7px 12px}}',
    '.tsp-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px;background:#0a1428;color:#fff}',
    '.tsp-head b{font-size:16px;letter-spacing:.02em;color:#fff}',
    '.tsp-x{background:none;border:0;color:#cfe0f5;font-size:20px;cursor:pointer;line-height:1;padding:2px 4px}',
    '.tsp-loading-line{margin:10px 12px;padding:13px 14px;font-size:13px;color:#9fb4d0}',
    '.tsp-card{margin:10px 12px;padding:13px 14px;background:#101f3a;border:1px solid #22385e;border-radius:12px}',
    '.tsp-tag{display:inline-block;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;',
    'color:#ffd166;border:1px solid #6b5518;border-radius:999px;padding:2px 8px;margin-bottom:7px}',
    '.tsp-tag.tsp-ad{color:#9fb4d0;border-color:#33507e}',
    '.tsp-card h4{margin:0 0 5px;font-size:15px;line-height:1.3;color:#fff}',
    '.tsp-card p{margin:0 0 10px;font-size:13px;line-height:1.45;color:#c4d2e4}',
    '.tsp-cta{display:inline-block;background:#e63946;color:#fff;text-decoration:none;font-weight:700;',
    'font-size:13px;border-radius:9px;padding:8px 14px}',
    '.tsp-strip{display:flex;gap:12px;overflow-x:auto;padding:6px 2px}',
    '.tsp-strip .tsp-card{margin:0;min-width:270px;max-width:320px;flex:none}',
    '@media (prefers-color-scheme:light){.tsp-panel{background:#fff;color:#12233f;border-color:#c9d6ea}',
    '.tsp-card{background:#f2f6fc;border-color:#d5e0ef}.tsp-card h4{color:#0a1428}.tsp-card p{color:#3c4f6b}}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function card(item) {
    var c = el('div', 'tsp-card');
    var isAd = item.kind === 'ad';
    c.appendChild(el('span', 'tsp-tag' + (isAd ? ' tsp-ad' : ''), isAd ? 'Ad' : (item.tag || 'Offer')));
    c.appendChild(el('h4', null, item.headline || ''));
    if (item.copy) c.appendChild(el('p', null, item.copy));
    var href = isAd && item.clickPath ? CLICK_BASE + item.clickPath : item.ctaUrl;
    if (href && item.ctaText) {
      var a = el('a', 'tsp-cta', item.ctaText);
      a.href = href;
      c.appendChild(a);
    }
    return c;
  }

  /* Pages may reserve the pill's space with a [data-tsp-reserve]
     placeholder (P-14, 2026-11-29). With first-paint preload the real
     shell replaces it the moment this script runs. */
  function clearReserve() {
    document.querySelectorAll('[data-tsp-reserve]').forEach(function (n) { n.remove(); });
  }

  var btn = null;
  var panel = null;
  var loadingLine = null;

  /* Paint the shell immediately — no waiting on the network. */
  function paintShell() {
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);

    btn = el('button', 'tsp-btn tsp-on tsp-loading');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open offers and promotions');
    btn.setAttribute('aria-busy', 'true');
    btn.appendChild(el('span', 'tsp-dot'));
    btn.appendChild(el('span', null, 'Offers & Promos'));
    document.body.appendChild(btn);

    panel = el('div', 'tsp-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Offers and promotions');
    var head = el('div', 'tsp-head');
    head.appendChild(el('b', null, 'Offers & Promotions'));
    var x = el('button', 'tsp-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    head.appendChild(x);
    panel.appendChild(head);
    loadingLine = el('p', 'tsp-loading-line', 'Loading offers…');
    panel.appendChild(loadingLine);
    document.body.appendChild(panel);

    /* On pages with a bottom action bar, center the pill above the bar
       (over its middle Call button) instead of covering the bar's left
       button. The bar may render after this script, so re-check. */
    var dockTries = 0;
    (function dockCheck() {
      if (document.querySelector('.stickybar, .os-stickybar')) {
        btn.classList.add('tsp-docked');
        panel.classList.add('tsp-docked');
        return;
      }
      if (dockTries++ < 12) setTimeout(dockCheck, 400);
    })();

    btn.addEventListener('click', function () { panel.classList.toggle('tsp-on'); if (panel.classList.contains('tsp-on')) panel.scrollTop = 0; });
    x.addEventListener('click', function () { panel.classList.remove('tsp-on'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.keyCode === 27) panel.classList.remove('tsp-on'); });
    clearReserve();
  }

  function removeShell() {
    if (btn) btn.remove();
    if (panel) panel.remove();
    btn = null;
    panel = null;
  }

  function populate(items) {
    if (!items.length) { removeShell(); return; }
    btn.classList.remove('tsp-loading');
    btn.removeAttribute('aria-busy');
    if (loadingLine) loadingLine.remove();
    items.forEach(function (it) { panel.appendChild(card(it)); });
    document.querySelectorAll('[data-ts-promos]').forEach(function (host) {
      var strip = el('div', 'tsp-strip');
      items.forEach(function (it) { strip.appendChild(card(it)); });
      host.appendChild(strip);
    });
  }

  function load() {
    /* Warm the API connection in parallel with the first paint. */
    try {
      var pre = document.createElement('link');
      pre.rel = 'preconnect';
      pre.href = 'https://top-speed-service-os.vercel.app';
      document.head.appendChild(pre);
    } catch (e) { /* preconnect is an optimisation only */ }
    fetch(API + '?audience=' + AUD, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.data) { removeShell(); return; }
        var items = (j.data.promos || []).concat(j.data.ads || []).filter(function (it) {
          return (!it.audience || it.audience === 'all' || it.audience === AUD) && scopedItem(it);
        });
        populate(items);
      })
      .catch(function () { removeShell(); /* honest dark: no feed, no display */ });
  }

  function start() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', start); return; }
    paintShell();
    load();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Web Apps launcher link (APR-20261214-028, the Owner 2026-12-14:
   "every platforms systems apps websites landing city pages full
   package no demo"). Every surface that loads this fleet embed gets
   one honest footer link to the separate-web-apps launcher, unless
   the page already links it or IS the launcher/an app page. */
(function () {
  function addWebAppsLink() {
    try {
      var path = location.pathname || '/';
      if (path.indexOf('/web-apps') === 0 || path.indexOf('/apps/') === 0) return;
      if (document.querySelector('a[href="/web-apps"],a[href="https://topspeedserviceos.com/web-apps"]')) return;
      var bar = document.createElement('div');
      bar.setAttribute('data-web-apps-link', 'fleet');
      bar.style.cssText = 'background:#071d47;border-top:4px solid #c8111a;padding:18px 20px;text-align:center;font-family:system-ui,sans-serif';
      var a = document.createElement('a');
      a.href = 'https://topspeedserviceos.com/web-apps';
      a.textContent = 'Top Speed Web Apps — every platform as its own installable app';
      a.style.cssText = 'color:#fff;font-weight:800;text-decoration:underline;font-size:16px';
      bar.appendChild(a);
      var foot = document.querySelector('footer');
      if (foot && foot.parentNode) foot.parentNode.insertBefore(bar, foot);
      else document.body.appendChild(bar);
    } catch (e) { /* never break the host page */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addWebAppsLink);
  else addWebAppsLink();
})();
