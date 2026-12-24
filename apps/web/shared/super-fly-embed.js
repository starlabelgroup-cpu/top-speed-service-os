/* Super Fly Stream — sponsored stream player (PT-779, Ramone directives
 * 2026-12-22: replaces the Fly Stream rotation on all platforms, apps,
 * websites, landing pages and city pages; every ad carries its own
 * clickable landing link).
 *
 * Drop-in for every customer surface:
 *   <div data-ts-superfly></div>
 *   <script src="/shared/super-fly-embed.js" defer></script>
 * (satellite hosts use the absolute flagship URL for the script:
 *  https://topspeedserviceos.com/shared/super-fly-embed.js)
 *
 * Renders the rotating catalog from GET /api/v1/super-fly/playlist in
 * the approved Super Fly Stream design: dark card, LIVE badge,
 * "ADSTREAM • SPONSORED CONTENT", Sponsored pill, headline, red
 * BOOK SERVICE button (the ad's own click link), countdown to the
 * next ad, and the next-up preview. Impressions and clicks report to
 * POST /api/v1/ad-gps/events under the super-fly-stream stream.
 *
 * Honesty rules: an empty or unreachable playlist renders NOTHING —
 * no placeholder, no invented ads. Staff workstations never include
 * this script (customer surfaces only).
 */
(function () {
  var API_BASE = 'https://top-speed-service-os.vercel.app/api/v1';
  var PLAYLIST_URL = API_BASE + '/super-fly/playlist';
  var EVENTS_URL = API_BASE + '/ad-gps/events';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sendEvent(type, ad) {
    try {
      var body = JSON.stringify({
        stream: 'super-fly-stream',
        type: type,
        adId: ad.slug,
        link: ad.landingUrl || '',
        surface: location.hostname + location.pathname,
        ts: new Date().toISOString(),
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(EVENTS_URL, new Blob([body], { type: 'application/json' }));
      } else {
        fetch(EVENTS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) { /* tracking never breaks the page */ }
  }

  var styleDone = false;
  function injectStyle() {
    if (styleDone) return;
    styleDone = true;
    var css =
      '.ts-sfs{max-width:560px;margin:24px auto;padding:0 16px;font-family:Inter,system-ui,sans-serif}' +
      '.ts-sfs-card{background:linear-gradient(180deg,#1a0d10,#120a0c);border:1px solid #2c1a1e;border-radius:20px;padding:20px;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.35)}' +
      '.ts-sfs-top{display:flex;justify-content:space-between;align-items:center}' +
      '.ts-sfs-title{font-weight:800;font-size:20px;letter-spacing:.02em}' +
      '.ts-sfs-live{background:#0f2e1c;color:#35d07f;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;letter-spacing:.08em}' +
      '.ts-sfs-sub{color:#e8e8e8;font-size:12.5px;letter-spacing:.06em;margin:10px 0 12px}' +
      '.ts-sfs-pill{background:#0f2e1c;color:#35d07f;font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px}' +
      '.ts-sfs-headline{font-size:27px;line-height:1.18;margin:12px 0 8px;font-weight:800}' +
      '.ts-sfs-body{color:#e6e1e3;font-size:16px;line-height:1.5;margin:0}' +
      '.ts-sfs-book{display:block;text-align:center;background:#e63946;color:#fff;font-weight:800;letter-spacing:.04em;font-size:16px;padding:15px;border-radius:12px;text-decoration:none;margin:16px 0 12px}' +
      '.ts-sfs-meta{display:flex;justify-content:space-between;gap:10px;color:#b9b3b6;font-size:12.5px}' +
      '.ts-sfs-next{display:block;background:#232326;border-radius:14px;padding:13px 15px;margin-top:14px;text-decoration:none;color:#fff}' +
      '.ts-sfs-next span{display:block;color:#a7a3a6;font-size:12.5px;margin-bottom:5px}' +
      '.ts-sfs-next b{display:block;font-size:17px}' +
      '.ts-sfs-next small{color:#a7a3a6}';
    var el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
  }

  function mount(container, ads) {
    if (!ads.length || container.getAttribute('data-ts-superfly-on')) return;
    container.setAttribute('data-ts-superfly-on', '1');
    injectStyle();
    container.classList.add('ts-sfs');
    container.innerHTML =
      '<div class="ts-sfs-card">' +
      '<div class="ts-sfs-top"><span class="ts-sfs-title"><svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" style="width:15px;height:15px;vertical-align:-3px;margin-right:5px"><circle cx="32" cy="10" r="4.2"/><path d="M30.2 14h3.6l1 14-1.2 24.5c-.1 2.2-3.1 2.2-3.2 0L29.2 28z"/><path d="M29 20C20 12 8 10 3.5 14.5 8 21 20 24 29.6 23.4z"/><path d="M35 20c9-8 21-10 25.5-5.5C56 21 44 24 34.4 23.4z"/><path d="M29.4 30c-7.5-5.5-17-6.5-20.5-3 3.5 5.5 13 8 20.9 6.6z"/><path d="M34.6 30c7.5-5.5 17-6.5 20.5-3-3.5 5.5-13 8-20.9 6.6z"/></svg>SUPER FLY STREAM</span><span class="ts-sfs-live">LIVE</span></div>' +
      '<div class="ts-sfs-sub">ADSTREAM • SPONSORED CONTENT</div>' +
      '<span class="ts-sfs-pill">Sponsored</span>' +
      '<div class="ts-sfs-headline"></div>' +
      '<p class="ts-sfs-body"></p>' +
      '<a class="ts-sfs-book" href="#">BOOK SERVICE</a>' +
      '<div class="ts-sfs-meta"><span class="ts-sfs-id"></span><span class="ts-sfs-count"></span></div>' +
      '<a class="ts-sfs-next" href="#"><span>Next sponsored advertisement</span><b></b><small></small></a>' +
      '</div>';
    var headline = container.querySelector('.ts-sfs-headline');
    var body = container.querySelector('.ts-sfs-body');
    var book = container.querySelector('.ts-sfs-book');
    var idEl = container.querySelector('.ts-sfs-id');
    var count = container.querySelector('.ts-sfs-count');
    var next = container.querySelector('.ts-sfs-next');
    var nextB = next.querySelector('b');
    var nextS = next.querySelector('small');
    var idx = 0;
    var left = ads[0].durationSec || 30;
    var timer = null;

    function fmt(s) {
      var m = Math.floor(s / 60), r = s % 60;
      return 'Next ad in ' + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }
    function show(i) {
      idx = i;
      var ad = ads[idx];
      left = ad.durationSec || 30;
      headline.textContent = ad.headline || '';
      body.textContent = ad.body || '';
      book.href = ad.clickUrl || '#';
      idEl.textContent = (ad.slug || '') + ' · ' + (ad.campaign || '');
      count.textContent = fmt(left);
      if (ads.length > 1) {
        var n = ads[(idx + 1) % ads.length];
        next.style.display = '';
        next.href = n.clickUrl || '#';
        nextB.textContent = n.headline || '';
        nextS.textContent = 'Sponsored' + (n.city ? ' · ' + n.city : '');
      } else {
        next.style.display = 'none';
      }
      sendEvent('impression', ad);
    }
    book.addEventListener('click', function () { sendEvent('click', ads[idx]); });
    next.addEventListener('click', function () { sendEvent('click', ads[(idx + 1) % ads.length]); });
    function tick() {
      left -= 1;
      if (left <= 0) { show((idx + 1) % ads.length); return; }
      count.textContent = fmt(left);
    }
    function start() { if (!timer && ads.length > 1) timer = setInterval(tick, 1000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    show(0);
    start();
  }

  var cachedAds = null;
  function init() {
    var mounts = document.querySelectorAll('[data-ts-superfly]:not([data-ts-superfly-on])');
    if (!mounts.length) return;
    if (cachedAds) {
      for (var i = 0; i < mounts.length; i++) mount(mounts[i], cachedAds);
      return;
    }
    fetch(PLAYLIST_URL, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (json) {
        var ads = json && json.data && json.data.ads;
        if (!ads || !ads.length) return;
        cachedAds = ads;
        var fresh = document.querySelectorAll('[data-ts-superfly]:not([data-ts-superfly-on])');
        for (var i = 0; i < fresh.length; i++) mount(fresh[i], ads);
      })
      .catch(function () { /* honest empty on failure */ });
  }

  /* SPA surfaces (React city/landing pages) render slots after load:
     watch for new mounts and fill them as they appear. */
  window.TSSuperFlyInit = init;
  if (window.MutationObserver) {
    new MutationObserver(function () { init(); }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
