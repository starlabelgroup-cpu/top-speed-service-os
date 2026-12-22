/* Top Speed Ad Visuals — streaming ad placements (PT-770/PT-771,
 * Ramone directive 2026-12-22: placements on all platforms, apps,
 * websites and landing pages).
 *
 * One shared include for every customer surface: drop
 *   <div data-ts-stream></div>
 *   <script src="/shared/stream-embed.js" defer></script>
 * (satellite hosts use the absolute flagship URL for the script:
 *  https://topspeedserviceos.com/shared/stream-embed.js)
 * and the block renders the live streaming playlist from
 * GET /api/v1/stream/playlist — the Racing Ads + real repair-photo
 * masters — rotating at the playlist's own pace, each card carrying
 * its real booking/referral link and the (844) 460-7038 call link.
 * Impressions and clicks report to POST /api/v1/stream/events.
 *
 * Honesty rules baked in:
 *  - when the playlist is empty or unreachable, this renders NOTHING
 *    (no section, no placeholder, no invented ads);
 *  - every card links where its playlist record says it links;
 *  - staff workstations never include this script (customer surfaces
 *    only, per the standing ads rule).
 */
(function () {
  var API_BASE = 'https://top-speed-service-os.vercel.app/api/v1';
  var PLAYLIST_URL = API_BASE + '/stream/playlist';
  var EVENTS_URL = API_BASE + '/ad-gps/events';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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

  function sendEvent(type, adId, link) {
    try {
      var body = JSON.stringify({
        stream: 'ad-visuals',
        type: type,
        adId: adId,
        link: link || '',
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
      '.ts-stream{max-width:560px;margin:24px auto;padding:0 16px;font-family:Inter,system-ui,sans-serif}' +
      '.ts-stream-card{background:#0b0b0f;border:1px solid rgba(255,255,255,.14);border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.35)}' +
      '.ts-stream-art{display:block;width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;background:#111;transition:opacity .45s ease}' +
      '.ts-stream-body{padding:14px 16px 16px;color:#fff}' +
      '.ts-stream-kicker{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffb3b3;margin:0 0 4px}' +
      '.ts-stream-name{font-size:19px;font-weight:800;line-height:1.25;margin:0 0 12px}' +
      '.ts-stream-actions{display:flex;gap:10px;flex-wrap:wrap}' +
      '.ts-stream-cta{flex:1 1 180px;text-align:center;background:#e01e26;color:#fff;font-weight:800;font-size:15px;padding:12px 14px;border-radius:12px;text-decoration:none}' +
      '.ts-stream-call{flex:1 1 160px;text-align:center;background:#fff;color:#0b0b0f;font-weight:800;font-size:15px;padding:12px 14px;border-radius:12px;text-decoration:none}' +
      '.ts-stream-dots{display:flex;gap:6px;justify-content:center;padding:10px 0 2px}' +
      '.ts-stream-dot{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.28)}' +
      '.ts-stream-dot.on{background:#e01e26}';
    var el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
  }

  function artSrc(ad) {
    var u = String(ad.artUrl || '');
    if (/^https?:\/\//i.test(u)) return u;
    return API_BASE.replace(/\/api\/v1$/, '') + u;
  }

  function mount(container, playlist) {
    var ads = (playlist && playlist.ads) || [];
    if (!ads.length) return; // honest empty: no section at all
    injectStyle();
    var rotationMs = Math.max(10, Number(playlist.rotationSeconds) || 60) * 1000;
    var idx = 0;
    var timer = null;

    container.classList.add('ts-stream');
    container.innerHTML =
      '<div class="ts-stream-card">' +
      '<a class="ts-stream-artlink" href="#" target="_blank" rel="noopener"><img class="ts-stream-art" alt=""></a>' +
      '<div class="ts-stream-body">' +
      '<p class="ts-stream-kicker">Top Speed Appliance</p>' +
      '<p class="ts-stream-name"></p>' +
      '<div class="ts-stream-actions">' +
      '<a class="ts-stream-cta" href="#" target="_blank" rel="noopener"></a>' +
      '<a class="ts-stream-call" href="#"></a>' +
      '</div>' +
      '<div class="ts-stream-dots"></div>' +
      '</div></div>';

    var artLink = container.querySelector('.ts-stream-artlink');
    var art = container.querySelector('.ts-stream-art');
    var name = container.querySelector('.ts-stream-name');
    var cta = container.querySelector('.ts-stream-cta');
    var call = container.querySelector('.ts-stream-call');
    var dots = container.querySelector('.ts-stream-dots');
    ads.forEach(function () {
      var d = document.createElement('span');
      d.className = 'ts-stream-dot';
      dots.appendChild(d);
    });
    var dotEls = dots.querySelectorAll('.ts-stream-dot');

    function show(i) {
      var target = i, tries = 0;
      while (tries < ads.length && tsOtherClaimed('adstream-ra', tsKey(ads[target].link))) { target = (target + 1) % ads.length; tries++; }
      var ad = ads[target];
      idx = target;
      art.style.opacity = '0';
      var next = new Image();
      next.onload = function () {
        art.src = next.src;
        art.alt = ad.name || 'Top Speed Appliance';
        art.style.opacity = '1';
      };
      next.onerror = function () { art.src = artSrc(ad); };
      next.src = artSrc(ad);
      artLink.href = ad.link || '#';
      name.textContent = ad.name || '';
      cta.href = ad.link || '#';
      cta.textContent = ad.cta || 'Book Your Repair';
      call.href = ad.callLink || 'tel:+18444607038';
      call.textContent = ad.callCta || 'Call (844) 460-7038';
      for (var k = 0; k < dotEls.length; k++) dotEls[k].classList.toggle('on', k === target);
      tsSetClaim('adstream-ra', tsKey(ad.link), ad.id);
      sendEvent('impression', ad.id, ad.link);
    }

    function trackClick() { sendEvent('click', ads[idx].id, ads[idx].link); }
    artLink.addEventListener('click', trackClick);
    cta.addEventListener('click', trackClick);
    call.addEventListener('click', trackClick);

    function start() {
      if (timer || ads.length < 2) return;
      timer = setInterval(function () { show((idx + 1) % ads.length); }, rotationMs);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    show(0);
    start();
  }

  function init() {
    var mounts = document.querySelectorAll('[data-ts-stream]');
    if (!mounts.length) return;
    fetch(PLAYLIST_URL, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (json) {
        var playlist = json && (json.data || json);
        if (!playlist) return;
        for (var i = 0; i < mounts.length; i++) mount(mounts[i], playlist);
      })
      .catch(function () { /* honest empty on failure */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
