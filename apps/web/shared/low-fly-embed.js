/* Low Fly Stream — partner website embed (PT-786, Ramone directive
 * 2026-12-23: the ad stream system for low-visibility partner
 * websites — local news outlets, local websites — branded Low Fly
 * Stream, tracking on everything).
 *
 * A partner pastes ONE snippet (issued from the staff console at
 * topspeedserviceos.com/low-fly, so the partner code and placement
 * always come from the registry):
 *   <div data-ts-lowfly data-partner="<code>" data-placement="<code>"></div>
 *   <script src="https://topspeedserviceos.com/shared/low-fly-embed.js" defer></script>
 *
 * The block renders the Low Fly rotation from
 * GET /api/v1/low-fly/playlist?p=<partnerCode> — text ads with the
 * Low Fly Stream brand strip — rotating at the playlist's pace.
 * Impressions and clicks report to POST /api/v1/ad-gps/events with
 * stream=low-fly-stream, the partner surface and the placement, so
 * every placement is tracked per partner, per placement.
 *
 * Honesty rules baked in:
 *  - no partner code, no render: an untracked Low Fly placement
 *    cannot exist (Ramone: "everything has to have tracking");
 *  - when the playlist is empty or unreachable, this renders NOTHING
 *    (no section, no placeholder, no invented ads);
 *  - every card links through the tracked /low-fly/go/ click path;
 *  - staff workstations never include this script (partner websites
 *    only, per the standing ads rule).
 */
(function () {
  var API_BASE = 'https://top-speed-service-os.vercel.app/api/v1';
  var EVENTS_URL = API_BASE + '/ad-gps/events';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Cross-system ad coordination: every ad system on the page
     publishes the destination link it is currently showing in
     window.__tsAdClaims; before showing an ad, a system skips any ad
     another system is already showing. */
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

  function sendEvent(partner, placement, type, adId, link) {
    try {
      var body = JSON.stringify({
        stream: 'low-fly-stream',
        type: type,
        adId: adId,
        link: link || '',
        surface: 'low-fly/' + partner,
        placement: placement || '',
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
      '.ts-lowfly{max-width:560px;margin:24px auto;padding:0 16px;font-family:Inter,system-ui,sans-serif}' +
      '.ts-lowfly-card{background:#0b0b0f;border:1px solid rgba(255,255,255,.14);border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.35)}' +
      '.ts-lowfly-brand{display:flex;justify-content:space-between;align-items:center;background:#17171f;padding:8px 16px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffd23f}' +
      '.ts-lowfly-brand span:last-child{color:rgba(255,255,255,.55);letter-spacing:.08em}' +
      '.ts-lowfly-body{padding:14px 16px 16px;color:#fff}' +
      '.ts-lowfly-kicker{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffb3b3;margin:0 0 4px}' +
      '.ts-lowfly-name{font-size:19px;font-weight:800;line-height:1.25;margin:0 0 6px}' +
      '.ts-lowfly-text{font-size:14px;line-height:1.5;color:#cfd2dc;margin:0 0 12px}' +
      '.ts-lowfly-actions{display:flex;gap:10px;flex-wrap:wrap}' +
      '.ts-lowfly-cta{flex:1 1 180px;text-align:center;background:#e01e26;color:#fff;font-weight:800;font-size:15px;padding:12px 14px;border-radius:12px;text-decoration:none}' +
      '.ts-lowfly-call{flex:1 1 160px;text-align:center;background:#fff;color:#0b0b0f;font-weight:800;font-size:15px;padding:12px 14px;border-radius:12px;text-decoration:none}' +
      '.ts-lowfly-dots{display:flex;gap:6px;justify-content:center;padding:10px 0 2px}' +
      '.ts-lowfly-dot{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.28)}' +
      '.ts-lowfly-dot.on{background:#ffd23f}';
    var el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
  }

  function mount(container, playlist, partner, placement) {
    var ads = (playlist && playlist.ads) || [];
    if (!ads.length) return; // honest empty: no section at all
    injectStyle();
    var rotationMs = Math.max(10, Number(playlist.rotationSeconds) || 30) * 1000;
    var idx = 0;
    var timer = null;

    container.classList.add('ts-lowfly');
    container.innerHTML =
      '<div class="ts-lowfly-card">' +
      '<div class="ts-lowfly-brand"><span>Low Fly Stream</span><span>Sponsored</span></div>' +
      '<div class="ts-lowfly-body">' +
      '<p class="ts-lowfly-kicker">Top Speed Appliance</p>' +
      '<p class="ts-lowfly-name"></p>' +
      '<p class="ts-lowfly-text"></p>' +
      '<div class="ts-lowfly-actions">' +
      '<a class="ts-lowfly-cta" href="#" target="_blank" rel="noopener">Book Your Repair</a>' +
      '<a class="ts-lowfly-call" href="tel:+18444607038">Call (844) 460-7038</a>' +
      '</div>' +
      '<div class="ts-lowfly-dots"></div>' +
      '</div></div>';

    var name = container.querySelector('.ts-lowfly-name');
    var text = container.querySelector('.ts-lowfly-text');
    var cta = container.querySelector('.ts-lowfly-cta');
    var call = container.querySelector('.ts-lowfly-call');
    var dots = container.querySelector('.ts-lowfly-dots');
    ads.forEach(function () {
      var d = document.createElement('span');
      d.className = 'ts-lowfly-dot';
      dots.appendChild(d);
    });
    var dotEls = dots.querySelectorAll('.ts-lowfly-dot');

    function show(i) {
      var target = i, tries = 0;
      while (tries < ads.length && tsOtherClaimed('low-fly', tsKey(ads[target].landingUrl))) { target = (target + 1) % ads.length; tries++; }
      var ad = ads[target];
      idx = target;
      name.textContent = ad.headline || '';
      text.textContent = ad.body || '';
      cta.href = ad.clickUrl || '#';
      for (var k = 0; k < dotEls.length; k++) dotEls[k].classList.toggle('on', k === target);
      tsSetClaim('low-fly', tsKey(ad.landingUrl), ad.slug);
      sendEvent(partner, placement, 'impression', ad.slug, ad.landingUrl);
    }

    function trackClick() { sendEvent(partner, placement, 'click', ads[idx].slug, ads[idx].landingUrl); }
    cta.addEventListener('click', trackClick);
    call.addEventListener('click', function () { sendEvent(partner, placement, 'call', ads[idx].slug, ads[idx].landingUrl); });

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
    var mounts = document.querySelectorAll('[data-ts-lowfly]');
    for (var i = 0; i < mounts.length; i++) {
      (function (container) {
        var partner = container.getAttribute('data-partner') || '';
        var placement = container.getAttribute('data-placement') || '';
        if (!partner) return; // no partner code = no tracking = no render
        fetch(API_BASE + '/low-fly/playlist?p=' + encodeURIComponent(partner), { headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (json) {
            var playlist = json && (json.data || json);
            if (playlist) mount(container, playlist, partner, placement);
          })
          .catch(function () { /* honest empty on failure */ });
      })(mounts[i]);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
