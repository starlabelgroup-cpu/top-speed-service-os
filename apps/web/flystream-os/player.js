// FlyStream partner website network — clickable, trackable text ads.
// Embed: <script src="https://topspeedserviceos.com/flystream-os/player.js"
//   data-placement="YOUR_PLACEMENT" async></script>
// Optional: data-rotate="30" (seconds).
// Tracking: viewable impression (50% visible, 1s), headline click,
// Book click and Call tap all carry one click token; Book lands on
// Super Booking with ad_service/ad_id/ad_token so the Book OS booking
// records the exact ad. Call taps are not completed calls.
(function () {
  var s = document.currentScript;
  if (!s) return;
  var placement = s.getAttribute('data-placement') || 'partner-network';
  var rotate = Math.max(10, parseInt(s.getAttribute('data-rotate') || '30', 10) || 30) * 1000;
  var API = 'https://top-speed-service-os.vercel.app/api/v1/flystream-os';
  var box = document.createElement('div');
  box.setAttribute('aria-label', 'Sponsored text advertisement');
  box.style.cssText = 'font:16px system-ui,-apple-system,sans-serif;border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;max-width:640px;background:#fff;color:#0f172a;box-sizing:border-box;line-height:1.45';
  s.parentNode.insertBefore(box, s.nextSibling);
  var seen = {};
  function beacon(path, body) {
    try {
      fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), keepalive: true }).catch(function () {});
    } catch (e) { /* tracking never breaks the partner page */ }
  }
  function render(a) {
    box.innerHTML = '';
    var label = document.createElement('div');
    label.textContent = 'SPONSORED · FLYSTREAM TEXT AD';
    label.style.cssText = 'font-size:11px;letter-spacing:.12em;color:#b45309;font-weight:700;margin-bottom:6px';
    var link = document.createElement('a');
    link.href = a.clickUrl;
    link.target = '_blank';
    link.rel = 'sponsored noopener';
    link.style.cssText = 'color:#0f172a;text-decoration:none;display:block';
    var title = document.createElement('span');
    title.textContent = a.title;
    title.style.cssText = 'font-weight:700;font-size:18px;color:#1d4ed8;text-decoration:underline';
    var body = document.createElement('span');
    body.textContent = ' — ' + a.body;
    link.appendChild(title); link.appendChild(body);
    var row = document.createElement('div');
    row.style.cssText = 'margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center';
    var book = document.createElement('a');
    book.href = a.bookUrl; book.target = '_blank'; book.rel = 'sponsored noopener';
    book.textContent = 'Book Service';
    book.style.cssText = 'background:#dc2626;color:#fff;font-weight:700;padding:9px 16px;border-radius:999px;text-decoration:none';
    var call = document.createElement('a');
    call.href = a.callUrl || 'tel:+18444607038';
    call.textContent = 'Call ' + (a.callDisplay || '(844) 460-7038');
    call.style.cssText = 'border:2px solid #16a34a;color:#15803d;font-weight:700;padding:7px 14px;border-radius:999px;text-decoration:none';
    if (a.token) call.addEventListener('click', function () { beacon('/events/event', { token: a.token, kind: 'call_click' }); });
    var hours = document.createElement('span');
    hours.textContent = 'Mon-Fri 8am-7pm';
    hours.style.cssText = 'color:#475569;font-size:14px';
    row.appendChild(book); row.appendChild(call); row.appendChild(hours);
    box.appendChild(label); box.appendChild(link); box.appendChild(row);
    if (a.token && !seen[a.token]) {
      var fire = function () {
        if (seen[a.token]) return; seen[a.token] = 1;
        beacon('/events/view', { token: a.token });
      };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting && e.intersectionRatio >= 0.5) {
              setTimeout(function () { fire(); io.disconnect(); }, 1000);
            }
          });
        }, { threshold: [0.5] });
        io.observe(box);
      } else { setTimeout(fire, 1000); }
    }
  }
  function fallback() {
    var u = 'https://topspeedserviceos.com/super-booking?utm_source=flystream&utm_medium=partner-network&utm_campaign=HOUSE-FLY-FALLBACK&ad_service=flystream&ad_id=HOUSE-FLY-FALLBACK';
    render({ token: '', title: 'Appliance Repair in South Florida',
      body: '$99 diagnostic credited / $210 flat labor / 90-day parts+labor.',
      clickUrl: u, bookUrl: u, callUrl: 'tel:+18444607038', callDisplay: '(844) 460-7038' });
  }
  function load() {
    if (document.hidden) return;
    fetch(API + '/ads/serve?placement=' + encodeURIComponent(placement) +
      '&host=' + encodeURIComponent(location.hostname))
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.data && d.data.ad) render(d.data.ad); else fallback(); })
      .catch(fallback);
  }
  load();
  setInterval(load, rotate);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
})();
