/* PT-738 — Movable floating controls (Ramone, APR-20261220-014/-015).
   The four customer floating controls — Guide (.sg-btn), Offers & Promos
   (.tsp-btn), Turbo AI (.tsq-btn), Ask Speedy (.tsw-btn / #speedyBtn) —
   become drag-to-move on every surface that carries them:
   - touch + mouse drag via pointer events;
   - a tap still opens the control (drag and tap are separated by a
     movement threshold; the click after a real drag is suppressed);
   - the position is remembered per control on this device (localStorage,
     per origin) and restored on load;
   - defaults are unchanged until a visitor moves a control.
   A moved control carries the .ts-moved class; the Speedy Guide dock
   coordinator (speedy-guide.js dockLayout) skips .ts-moved controls so a
   visitor's placement is never snapped back. */
(function () {
  'use strict';
  if (window.__tsMovableLoaded) return;
  window.__tsMovableLoaded = true;

  var CONTROLS = [
    { sel: '.sg-btn', key: 'guide' },
    { sel: '.tsp-btn', key: 'offers' },
    { sel: '.tsq-btn', key: 'turbo' },
    { sel: '.tsw-btn', key: 'speedy' },
    { sel: '#speedyBtn', key: 'speedy' }
  ];
  var LS_PREFIX = 'tsmv1:';
  var THRESHOLD = 7; /* px of movement before a tap becomes a drag */

  var style = document.createElement('style');
  style.setAttribute('data-pt738', 'movable-controls');
  style.textContent = '.ts-moved{touch-action:none!important}';
  (document.head || document.documentElement).appendChild(style);

  function load(key) {
    try {
      var raw = localStorage.getItem(LS_PREFIX + key);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (typeof p.x === 'number' && typeof p.y === 'number') return p;
    } catch (e) {}
    return null;
  }
  function save(key, x, y) {
    try { localStorage.setItem(LS_PREFIX + key, JSON.stringify({ x: Math.round(x), y: Math.round(y) })); } catch (e) {}
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function applyPos(el, x, y) {
    var w = el.offsetWidth || 120, h = el.offsetHeight || 44;
    x = clamp(x, 0, Math.max(0, window.innerWidth - w));
    y = clamp(y, 0, Math.max(0, window.innerHeight - h));
    /* !important so no dock rule or late layout pass can re-pin an edge
       and stretch the pill between two anchors (seen in the first drag
       test: top moved, bottom stayed, pill stretched). */
    el.style.setProperty('left', x + 'px', 'important');
    el.style.setProperty('top', y + 'px', 'important');
    el.style.setProperty('right', 'auto', 'important');
    el.style.setProperty('bottom', 'auto', 'important');
    el.style.setProperty('transform', 'none', 'important');
    el.style.setProperty('height', 'auto', 'important');
    el.classList.add('ts-moved');
  }

  function wire(el, key) {
    if (!el || el.dataset.tsMovable) return;
    el.dataset.tsMovable = '1';

    var saved = load(key);
    if (saved) applyPos(el, saved.x, saved.y);

    var drag = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var r = el.getBoundingClientRect();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < THRESHOLD) return;
      drag.moved = true;
      e.preventDefault();
      applyPos(el, drag.ox + dx, drag.oy + dy);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var wasDrag = drag.moved;
      drag = null;
      if (wasDrag) {
        var r = el.getBoundingClientRect();
        save(key, r.left, r.top);
        /* Re-assert the dropped position after any late layout pass. */
        var fx = r.left, fy = r.top;
        requestAnimationFrame(function () { applyPos(el, fx, fy); });
        setTimeout(function () { applyPos(el, fx, fy); }, 80);
        /* Swallow the click that follows a drag so the control does not
           also open. Capture phase on document fires before the pill's
           own click handler. */
        var swallow = function (ev) {
          ev.stopPropagation();
          ev.preventDefault();
          document.removeEventListener('click', swallow, true);
        };
        document.addEventListener('click', swallow, true);
        setTimeout(function () { document.removeEventListener('click', swallow, true); }, 350);
      }
    }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  function scan() {
    for (var i = 0; i < CONTROLS.length; i++) {
      var el = document.querySelector(CONTROLS[i].sel);
      if (el) wire(el, CONTROLS[i].key);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan);
  } else {
    scan();
  }
  /* Pills can be injected after load; wire them as they appear. */
  var mo = new MutationObserver(function () { scan(); });
  function observe() {
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observe);
  } else {
    observe();
  }
  /* Keep moved controls inside the viewport when it changes size. */
  window.addEventListener('resize', function () {
    for (var i = 0; i < CONTROLS.length; i++) {
      var el = document.querySelector(CONTROLS[i].sel);
      if (el && el.classList.contains('ts-moved')) {
        var r = el.getBoundingClientRect();
        applyPos(el, r.left, r.top);
      }
    }
  });
})();
