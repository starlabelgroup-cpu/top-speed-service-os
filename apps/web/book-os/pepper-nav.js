/**
 * Pepper — Book OS system navigator (PT-256 slice 6, the Owner's design:
 * "Pepper is the system navigator — present at all times inside each
 * platform as a pop-up guide, sensing where the employee is and
 * guiding them to the right place").
 *
 * One shared script for the Book OS platforms (Service Center,
 * Dispatch, Live Stats & Intake). It detects which sections the page
 * actually shows, watches which one the employee is looking at, and
 * its pop-up card names that place, gives the working tip for it, and
 * offers one-tap jumps to the platform's other sections. It never
 * links across platforms — the guide map only ever contains sections
 * present on the current page.
 *
 * Staff-only by construction: the navigator stays hidden until a
 * staff session exists on this device, so signed-out visitors keep
 * seeing only the customer front door (PT-244).
 */
(function () {
  'use strict';

  var GUIDE = [
    { id: 'staffPanel', name: 'Staff Sign-In', tip: 'Sign in with your Service OS account to work the live book. If your account uses an access code, that step appears right here after your password.' },
    { id: 'scLookup', name: 'Customer Lookup', tip: 'Search the CRM book by name or phone. Start work order opens a new job for that customer with their details carried in.' },
    { id: 'scQueue', name: 'Setter Queue', tip: 'New requests land here, oldest first. Tap a booking card to open it — Confirm, Reschedule and Edit live inside, and a processed record stays right where it is.' },
    { id: 'scGuide', name: 'Call Guide', tip: 'The 60-second setter script. Keep it in view while you are on a confirmation call.' },
    { id: 'scAppts', name: "Today's Appointments", tip: "Today's confirmed jobs by arrival window. Tap a status chip on a job to advance it." },
    { id: 'dpBoard', name: 'Dispatch Board', tip: 'Every active tech is a candidate — match scores sort the list, they never block an assignment. Setters approve before a tech rolls.' },
    { id: 'sb2FieldPanel', name: 'Techs & Capacity', tip: "Techs in the field, their capacity and the day's board state — live from the same book the setters work." },
    { id: 'sb2FieldExc', name: 'Exceptions', tip: 'Exceptions need a human first: unassigned jobs, late arrivals, conflicts. Work these before anything else.' },
    { id: 'areaDayPanel', name: 'Area Day — Route View', tip: 'One area, one day: its jobs in window order, so the route can be sanity-checked before dispatch.' },
    { id: 'lsMetrics', name: 'Today', tip: "Today's headline numbers across web, ads, form, QR and phone." },
    { id: 'scorePanel', name: 'Launch Scorecard', tip: 'Real numbers from the Service OS database — the launch baseline starts at zero and every booking, confirmation and dispatch moves it.' },
    { id: 'intakePanel', name: 'Intake Records', tip: 'Every public form submission, newest first. A customer lead here also created its booking on the Setter Queue.' },
  ];

  function present(el) {
    if (!el) return false;
    if (el.offsetParent !== null) return true;
    // position:fixed/sticky elements report a null offsetParent too
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && (cs.position === 'fixed' || cs.position === 'sticky');
  }

  function sections() {
    var found = [];
    for (var i = 0; i < GUIDE.length; i++) {
      var el = document.getElementById(GUIDE[i].id);
      if (el && present(el)) found.push({ meta: GUIDE[i], el: el });
    }
    return found;
  }

  function hasSession() {
    try {
      return !!(localStorage.getItem('tsos_token') || localStorage.getItem('tsos_sessions_v1'));
    } catch (e) {
      return false;
    }
  }

  if (!document.body) return;
  if (!sections().length) return;

  var style = document.createElement('style');
  style.textContent =
    '.pnav-btn{position:fixed;left:14px;bottom:14px;z-index:9000;display:none;align-items:center;gap:8px;background:#0B1F3A;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:10px 16px 10px 11px;font:700 14px/1.1 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 26px rgba(6,17,34,.35)}' +
    '.pnav-btn .pnav-dot{width:22px;height:22px;border-radius:50%;background:#E8322E;display:flex;align-items:center;justify-content:center;flex:none}' +
    '.pnav-card{position:fixed;left:14px;bottom:66px;z-index:9000;width:min(330px,calc(100vw - 28px));background:#0B1F3A;color:#EAF1FB;border:1px solid rgba(255,255,255,.18);border-radius:16px;box-shadow:0 18px 44px rgba(6,17,34,.45);padding:16px;display:none;font-family:Inter,system-ui,sans-serif}' +
    '.pnav-card.open{display:block}' +
    '.pnav-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}' +
    '.pnav-head b{font-size:15px;letter-spacing:.02em}' +
    '.pnav-head span{color:#FF8A8E;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}' +
    '.pnav-x{margin-left:auto;background:none;border:none;color:#B9D2FF;font-size:18px;cursor:pointer;line-height:1;padding:2px 4px}' +
    '.pnav-where{font-size:13px;color:#B9D2FF;margin:0 0 4px}' +
    '.pnav-where b{color:#fff}' +
    '.pnav-tip{font-size:13.5px;line-height:1.5;margin:0 0 12px}' +
    '.pnav-jumps{display:flex;flex-wrap:wrap;gap:6px}' +
    '.pnav-jump{background:rgba(255,255,255,.08);color:#DCE8FA;border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:6px 11px;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.pnav-jump:hover{background:rgba(255,255,255,.16);color:#fff}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pnav-btn';
  btn.setAttribute('aria-label', 'Open the Pepper system navigator');
  var dot = document.createElement('span');
  dot.className = 'pnav-dot';
  dot.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="#fff" stroke="none"/></svg>';
  btn.appendChild(dot);
  var btnLabel = document.createElement('span');
  btnLabel.textContent = 'Pepper · Guide';
  btn.appendChild(btnLabel);

  var card = document.createElement('div');
  card.className = 'pnav-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Pepper system navigator');
  var head = document.createElement('div');
  head.className = 'pnav-head';
  var headB = document.createElement('b');
  headB.textContent = 'Pepper';
  var headSpan = document.createElement('span');
  headSpan.textContent = 'System navigator';
  var x = document.createElement('button');
  x.type = 'button';
  x.className = 'pnav-x';
  x.setAttribute('aria-label', 'Close the navigator');
  x.textContent = '×';
  head.appendChild(headB);
  head.appendChild(headSpan);
  head.appendChild(x);
  var where = document.createElement('p');
  where.className = 'pnav-where';
  var tip = document.createElement('p');
  tip.className = 'pnav-tip';
  var jumps = document.createElement('div');
  jumps.className = 'pnav-jumps';
  card.appendChild(head);
  card.appendChild(where);
  card.appendChild(tip);
  card.appendChild(jumps);

  document.body.appendChild(btn);
  document.body.appendChild(card);

  var currentId = null;

  function render() {
    var list = sections();
    var current = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].meta.id === currentId) current = list[i];
    }
    if (!current && list.length) current = list[0];
    where.textContent = '';
    where.appendChild(document.createTextNode('You are looking at: '));
    var wb = document.createElement('b');
    wb.textContent = current ? current.meta.name : '—';
    where.appendChild(wb);
    tip.textContent = current ? current.meta.tip : '';
    jumps.textContent = '';
    list.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pnav-jump';
      b.textContent = s.meta.name;
      b.addEventListener('click', function () {
        s.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      jumps.appendChild(b);
    });
  }

  var observer = null;
  function watch() {
    if (observer) observer.disconnect();
    var ratios = {};
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { ratios[e.target.id] = e.intersectionRatio; });
      var best = null, bestRatio = 0.18;
      Object.keys(ratios).forEach(function (id) {
        if (ratios[id] > bestRatio) { bestRatio = ratios[id]; best = id; }
      });
      if (best && best !== currentId) {
        currentId = best;
        if (card.classList.contains('open')) render();
      }
    }, { threshold: [0, 0.2, 0.4, 0.6] });
    sections().forEach(function (s) { observer.observe(s.el); });
  }

  btn.addEventListener('click', function () {
    var opening = !card.classList.contains('open');
    card.classList.toggle('open', opening);
    if (opening) { watch(); render(); }
  });
  x.addEventListener('click', function () { card.classList.remove('open'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') card.classList.remove('open');
  });

  function syncVisibility() {
    btn.style.display = hasSession() ? 'flex' : 'none';
    if (!hasSession()) card.classList.remove('open');
  }
  syncVisibility();
  setInterval(syncVisibility, 1500);
})();
