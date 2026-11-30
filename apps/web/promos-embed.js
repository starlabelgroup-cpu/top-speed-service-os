/**
 * Top Speed Promotions + Ads — embed widget (Ramone directive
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
 * empty the button never renders — no filler, ever.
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
  var CLICK_BASE = 'https://top-speed-service-os.vercel.app/api/v1';

  var css = [
    '.tsp-btn{position:fixed;left:16px;bottom:16px;z-index:99990;display:none;align-items:center;gap:8px;',
    'background:#0a1428;color:#fff;border:1px solid #2b4a7f;border-radius:999px;padding:11px 18px;',
    'font:600 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(2,8,23,.45)}',
    '.tsp-btn .tsp-dot{width:9px;height:9px;border-radius:50%;background:#e63946;flex:none}',
    '.tsp-btn.tsp-on{display:inline-flex}',
    '.tsp-panel{position:fixed;left:16px;bottom:70px;z-index:99991;width:min(380px,calc(100vw - 32px));',
    'max-height:min(70vh,560px);overflow:auto;background:#0a1428;color:#eef2f7;border:1px solid #2b4a7f;',
    'border-radius:16px;box-shadow:0 18px 48px rgba(2,8,23,.55);display:none;font-family:Inter,system-ui,sans-serif}',
    '.tsp-panel.tsp-on{display:block}',
    '@media(max-width:760px){.tsp-btn.tsp-docked{left:50%;transform:translateX(-50%);bottom:calc(80px + env(safe-area-inset-bottom,0px))}.tsp-panel.tsp-docked{left:50%;transform:translateX(-50%);bottom:calc(140px + env(safe-area-inset-bottom,0px))}}',
    '.tsp-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 8px}',
    '.tsp-head b{font-size:16px;letter-spacing:.02em}',
    '.tsp-x{background:none;border:0;color:#9fb4d0;font-size:20px;cursor:pointer;line-height:1;padding:2px 4px}',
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

  function render(items) {
    if (!items.length) return;
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);

    var btn = el('button', 'tsp-btn tsp-on');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open offers and promotions');
    var dot = el('span', 'tsp-dot');
    btn.appendChild(dot);
    btn.appendChild(el('span', null, 'Offers & Promos'));
    document.body.appendChild(btn);

    var panel = el('div', 'tsp-panel');
    panel.setAttribute('role', 'dialog');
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
    panel.setAttribute('aria-label', 'Offers and promotions');
    var head = el('div', 'tsp-head');
    head.appendChild(el('b', null, 'Offers & Promotions'));
    var x = el('button', 'tsp-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    head.appendChild(x);
    panel.appendChild(head);
    items.forEach(function (it) { panel.appendChild(card(it)); });
    document.body.appendChild(panel);

    btn.addEventListener('click', function () { panel.classList.toggle('tsp-on'); });
    x.addEventListener('click', function () { panel.classList.remove('tsp-on'); });

    document.querySelectorAll('[data-ts-promos]').forEach(function (host) {
      var strip = el('div', 'tsp-strip');
      items.forEach(function (it) { strip.appendChild(card(it)); });
      host.appendChild(strip);
    });
  }

  /* Pages may reserve the pill's space with a [data-tsp-reserve]
     placeholder so the button does not pop in late (P-14, 2026-11-29).
     The moment the feed settles — items, empty, or error — the
     placeholder goes away: the real button replaces it, or the page
     stays honestly dark with no dead pill. */
  function clearReserve() {
    document.querySelectorAll('[data-tsp-reserve]').forEach(function (n) { n.remove(); });
  }

  function load() {
    fetch(API, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        clearReserve();
        if (!j || !j.data) return;
        var items = (j.data.promos || []).concat(j.data.ads || []);
        render(items);
      })
      .catch(function () { clearReserve(); /* honest dark: no feed, no display */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
