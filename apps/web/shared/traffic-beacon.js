/* Top Speed first-party traffic beacon (PT-702, 2026-12-27).
   Counts page views and key interactions on Top Speed's OWN Service
   OS — no Google Analytics, no third-party trackers. Sends only the
   page path, the site host, the referrer HOST and campaign tags from
   the landing URL. Never sends names, phone numbers, emails,
   addresses or anything typed into a form. Fails silently: a beacon
   problem must never affect the page it rides on. */
(function () {
  if (window.__tsTraffic) return;
  window.__tsTraffic = 1;
  var API = 'https://top-speed-service-os.vercel.app/api/v1/traffic/event';
  function query() {
    try { return new URLSearchParams(window.location.search || ''); } catch (e) { return new URLSearchParams(); }
  }
  function base() {
    var p = query(), ref = '';
    try { ref = document.referrer ? new URL(document.referrer).host : ''; } catch (e) {}
    var out = { page: window.location.pathname, host: window.location.host, referrer: ref };
    var s = p.get('utm_source'), m = p.get('utm_medium'), c = p.get('utm_campaign');
    if (s) out.utmSource = s;
    if (m) out.utmMedium = m;
    if (c) out.utmCampaign = c;
    return out;
  }
  function send(kind, extra) {
    try {
      var payload = base();
      payload.kind = kind;
      if (extra) { for (var k in extra) payload[k] = extra[k]; }
      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }
  send('pageview');
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target;
      var a = t && t.closest ? t.closest('a,button') : null;
      if (!a) return;
      var href = (a.getAttribute && a.getAttribute('href')) || '';
      var marker = String((a.id || '') + ' ' + (a.className || ''));
      var action = null;
      if (/^tel:/.test(href)) action = 'call_click';
      else if (/\/book/.test(href)) action = 'book_click';
      else if (/speedy|chat/i.test(marker)) action = 'speedy_open';
      if (action) send('interaction', { action: action });
    } catch (e) {}
  }, true);
})();
