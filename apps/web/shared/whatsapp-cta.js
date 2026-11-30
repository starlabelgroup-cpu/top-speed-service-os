/* PT-245 (2026-11-30): Click-to-WhatsApp for new leads.
   WhatsApp stays on the 954 number by design (2026-11-19 number routing);
   the public call number is the 844. Inline only — NO floating button,
   per the PT-224 mobile layout rule (one Turbo Search, one Ask Speedy,
   one Guide, one Offers & Promos above Call, no overlaps). */
(function () {
  var WA = 'https://wa.me/19549317997?text=Hi%20Top%20Speed%20Appliance%2C%20I%20need%20appliance%20repair';
  var SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  ready(function () {
    /* 1) Upgrade any bare wa.me/<number> anchor (e.g. the homepage hero
       WhatsApp button) to carry the pre-filled repair message. Share
       links (wa.me/?text=...) are untouched. */
    var links = document.querySelectorAll('a[href="https://wa.me/19549317997"]');
    for (var i = 0; i < links.length; i++) links[i].href = WA;

    /* 2) Inline CTA row on /book and /app, only where no click-to-chat
       anchor already exists. */
    if (document.querySelector('a[href^="https://wa.me/19549317997"]')) return;
    var path = window.location.pathname.replace(/\/+$/, '');
    var anchor = null;
    if (path === '/book') anchor = document.querySelector('[data-tsos-zip-booking]');
    else if (path === '/app') anchor = document.querySelector('.tse-insight') || document.querySelector('.tse-panel');
    if (!anchor) return;
    var row = document.createElement('div');
    row.className = 'ts-wa-row';
    row.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:22px auto 4px;max-width:640px;text-align:center';
    row.innerHTML = '<span style="font-size:14.5px;opacity:.85">Prefer to chat?</span>' +
      '<a href="' + WA + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:9px;background:#22c05e;color:#fff;font-weight:700;font-size:15px;padding:12px 22px;border-radius:999px;text-decoration:none">' + SVG + 'Chat on WhatsApp</a>' +
      '<span style="font-size:13.5px;opacity:.75;width:100%">Send a photo of the issue and we will help you book.</span>';
    anchor.insertAdjacentElement('afterend', row);
  });
})();
