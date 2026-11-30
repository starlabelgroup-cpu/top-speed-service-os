/**
 * Top Speed Live Service Listings — embed (PT-228).
 *
 * IN-FLOW by design: renders a listings strip inside any element with
 * [data-tsl-listings] — never a floating button, so it can never
 * overlap the float set (Turbo Search / Ask Speedy / Guide / Offers).
 * Data comes live from the Service OS listings exchange
 * (GET /api/v1/listings), so every host page shows the same real
 * services, cities and providers the booking system serves.
 *
 * Usage:
 *   <div data-tsl-listings></div>
 *   <div data-tsl-listings data-tsl-city="Fort Lauderdale"></div>
 *   <script src="https://topspeedserviceos.com/listings-embed.js" defer></script>
 *
 * All dynamic text is rendered with textContent — no innerHTML with
 * API data. Styles are self-contained and prefixed (tsl-).
 */
(function () {
  if (window.__tslListingsEmbed) return;
  window.__tslListingsEmbed = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1/listings';
  var SITE = 'https://topspeedserviceos.com';

  var style = document.createElement('style');
  style.textContent = [
    '.tsl-strip{font-family:Inter,system-ui,sans-serif;color:#0C1B33;background:#fff;border:1px solid #D9E3F2;border-radius:16px;padding:18px;margin:18px 0}',
    '.tsl-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px}',
    '.tsl-head b{font-size:19px;color:#0A265C}',
    '.tsl-head span{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#E31E24}',
    '.tsl-sub{font-size:14px;color:#5A6B87;margin:0 0 12px}',
    '.tsl-row{display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;scrollbar-width:thin}',
    '.tsl-card{flex:0 0 230px;border:1px solid #D9E3F2;border-radius:12px;padding:12px;background:#F8FAFE}',
    '.tsl-card b{display:block;font-size:15px;color:#0A265C;margin-bottom:4px}',
    '.tsl-card p{font-size:12.8px;color:#5A6B87;line-height:1.45;margin:0 0 10px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.tsl-card a{display:inline-block;background:#E31E24;color:#fff;font-weight:800;font-size:13px;border-radius:999px;padding:7px 14px;text-decoration:none;margin-right:6px}',
    '.tsl-card a.tsl-alt{background:#0A265C}',
    '.tsl-foot{margin-top:10px;font-size:13.5px}',
    '.tsl-foot a{font-weight:800;color:#0B7CFF;text-decoration:none}',
    '.tsl-err{font-size:13.5px;color:#5A6B87}',
  ].join('\n');
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function render(host, data) {
    var city = host.getAttribute('data-tsl-city') || '';
    host.innerHTML = '';
    var strip = el('div', 'tsl-strip');
    var head = el('div', 'tsl-head');
    head.appendChild(el('b', null, city ? 'Live Service Listings in ' + city : 'Top Speed Live Service Listings'));
    head.appendChild(el('span', null, 'Live'));
    strip.appendChild(head);
    var counts = (data.meta && data.meta.counts) || {};
    strip.appendChild(el('p', 'tsl-sub',
      (counts.services || 0) + ' services · ' + (counts.cities || 0) + ' bookable cities · ' +
      (counts.providers || 0) + ' providers — real listings from the Service OS, booking on every card.'));
    var row = el('div', 'tsl-row');
    (data.services || []).forEach(function (s) {
      var card = el('div', 'tsl-card');
      card.appendChild(el('b', null, s.name));
      card.appendChild(el('p', null, s.blurb));
      var book = el('a', null, 'Book');
      book.href = s.bookingUrl || (SITE + '/book');
      card.appendChild(book);
      var det = el('a', 'tsl-alt', 'Details');
      det.href = s.url || (SITE + '/listings');
      card.appendChild(det);
      row.appendChild(card);
    });
    strip.appendChild(row);
    var foot = el('div', 'tsl-foot');
    var all = el('a', null, 'See all live listings →');
    all.href = SITE + '/listings';
    foot.appendChild(all);
    strip.appendChild(foot);
    host.appendChild(strip);
  }

  var mountedHosts = [];
  function mount() {
    var hosts = [];
    document.querySelectorAll('[data-tsl-listings]').forEach(function (h) {
      if (mountedHosts.indexOf(h) === -1 && !h.getAttribute('data-tsl-mounted')) hosts.push(h);
    });
    if (!hosts.length) return;
    hosts.forEach(function (h) { h.setAttribute('data-tsl-mounted', '1'); mountedHosts.push(h); });
    fetch(API, { headers: { 'Content-Type': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.data) throw new Error('bad-listings');
        hosts.forEach(function (h) { render(h, j.data); });
      })
      .catch(function () {
        hosts.forEach(function (h) {
          if (h.childNodes.length) return;
          var p = el('p', 'tsl-err', 'Live listings are on the Top Speed listings hub: ');
          var a = el('a', null, 'topspeedserviceos.com/listings');
          a.href = SITE + '/listings';
          p.appendChild(a);
          h.appendChild(p);
        });
      });
  }

  // SPA hosts (the .net React app) render the mount div after the
  // script loads and swap it on route changes — watch for hosts.
  function watch() {
    mount();
    if (window.MutationObserver && document.documentElement) {
      var pending = false;
      var obs = new MutationObserver(function () {
        if (pending) return;
        pending = true;
        setTimeout(function () { pending = false; mount(); }, 80);
      });
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();
