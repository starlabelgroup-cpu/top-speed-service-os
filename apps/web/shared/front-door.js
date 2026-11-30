/**
 * Top Speed — Customer Front Door (PT-244, Ramone directive
 * 2026-11-29/30: "Create a customer Pages before all workstation
 * homepages so user don't access workspace pages by hiding from
 * customer due to being a public platform. Also hide status at for
 * all workstations").
 *
 * Every workstation page loads this script FIRST in <head>:
 *   <script src="/shared/front-door.js" data-mode="gate"></script>
 *   <script src="/shared/front-door.js" data-mode="signin"></script>
 *
 * - WITH a session (tsos_token present, or a vault session on this
 *   origin): the script does nothing — the workstation boots as
 *   always. The signed-in experience never changes.
 * - WITHOUT a session: the workstation never shows. The page's own
 *   content is visibility-locked from first paint and a clean
 *   customer page stands in front of it — Book / Call / Ask Speedy /
 *   Turbo Search / Refer & Earn, plus one discreet Staff sign-in
 *   door. No console names, counts, queues, suite grids, tier badges
 *   or any other workstation status render for the public.
 *
 * Door modes:
 * - "gate":   the page carries its own full sign-in gate (its portal
 *             stays hidden until sign-in) — the door dismisses and
 *             the native gate takes over, Verify / Layer 2 intact.
 * - "signin": the page has no self-contained gate — the door routes
 *             to the central sign-in with ?next=<this path>, and the
 *             holder lands back here already signed in.
 *
 * All copy is this file's own static chrome, rendered with DOM
 * methods and textContent. Prefix: fd-.
 */
(function () {
  'use strict';

  function hasSession() {
    try {
      if (window.localStorage.getItem('tsos_token')) return true;
      if (window.sessionStorage && window.sessionStorage.getItem('tv_token')) return true;
      var raw = window.localStorage.getItem('tsos_sessions_v1');
      if (raw) {
        var v = JSON.parse(raw);
        if (v && v.active && v.accounts && v.accounts[v.active]) return true;
      }
    } catch (e) { /* storage unavailable: treat as signed out */ }
    return false;
  }

  if (hasSession()) return;

  var script = document.currentScript;
  var mode = (script && script.getAttribute('data-mode')) || 'signin';
  var path = window.location.pathname || '/';
  var realTitle = document.title;

  /* Lock the workstation from first paint: body content stays
     invisible until the door is built (the door itself opts back in
     with visibility:visible). The tab title goes generic too. */
  var lockStyle = document.createElement('style');
  lockStyle.textContent = 'html.fd-lock body{visibility:hidden!important}';
  document.head.appendChild(lockStyle);
  document.documentElement.classList.add('fd-lock');
  document.title = 'Top Speed Appliance — Appliance Repair in Broward County, FL';

  var css = [
    '.fd-door{position:fixed;inset:0;z-index:999999;visibility:visible;overflow:auto;',
    'background:linear-gradient(160deg,#060d1d 0%,#0a1a33 55%,#0d2242 100%);color:#eef2f7;',
    'font-family:Inter,system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;',
    'align-items:center;padding:28px 20px 40px;box-sizing:border-box}',
    '.fd-brand{text-align:center;margin-top:4vh}',
    '.fd-logo{font-size:15px;font-weight:800;letter-spacing:.34em;color:#fff}',
    '.fd-logo span{color:#e94e5c}',
    '.fd-slogan{margin-top:6px;font-size:12px;letter-spacing:.18em;color:#9fb4d0;text-transform:uppercase}',
    '.fd-h1{margin:34px 0 10px;font-size:clamp(28px,5.2vw,44px);line-height:1.12;font-weight:800;text-align:center;color:#fff;max-width:640px}',
    '.fd-sub{margin:0;font-size:16px;line-height:1.55;color:#c4d2e4;text-align:center;max-width:520px}',
    '.fd-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:30px 0 8px;max-width:560px}',
    '.fd-btn{display:inline-flex;align-items:center;gap:8px;text-decoration:none;font-weight:700;font-size:15px;',
    'border-radius:999px;padding:13px 24px;border:1px solid #2b4a7f;background:#101f3a;color:#fff}',
    '.fd-btn.fd-primary{background:#e94e5c;border-color:#e94e5c}',
    '.fd-btn.fd-call{background:#1280ff;border-color:#1280ff}',
    '.fd-facts{margin-top:22px;font-size:13.5px;color:#9fb4d0;text-align:center;line-height:1.7}',
    '.fd-staff{margin-top:auto;padding-top:34px}',
    '.fd-staff button{background:none;border:1px solid #33507e;color:#9fb4d0;font:600 13px Inter,system-ui,sans-serif;',
    'border-radius:999px;padding:9px 18px;cursor:pointer;letter-spacing:.04em}',
    '.fd-staff button:hover{color:#fff;border-color:#e94e5c}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function link(cls, href, text) {
    var a = el('a', cls, text);
    a.href = href;
    return a;
  }

  function dismiss() {
    var door = document.querySelector('.fd-door');
    if (door) door.remove();
    document.documentElement.classList.remove('fd-lock');
    document.title = realTitle;
  }

  function build() {
    if (document.querySelector('.fd-door')) return;
    var style = el('style');
    style.textContent = css;
    document.head.appendChild(style);

    var door = el('div', 'fd-door');
    door.setAttribute('role', 'region');
    door.setAttribute('aria-label', 'Top Speed Appliance — customer home');

    var brand = el('div', 'fd-brand');
    var logo = el('div', 'fd-logo');
    logo.appendChild(document.createTextNode('TOP SPEED '));
    var sp = el('span', null, 'APPLIANCE');
    logo.appendChild(sp);
    brand.appendChild(logo);
    brand.appendChild(el('div', 'fd-slogan', 'The Faster, The Better.'));
    door.appendChild(brand);

    door.appendChild(el('h1', 'fd-h1', 'Appliance repair, done fast.'));
    door.appendChild(el('p', 'fd-sub',
      'Refrigerators, washers, dryers, ovens and more — repaired at your home or business across Broward County. Mon–Fri 8am–7pm.'));

    var actions = el('div', 'fd-actions');
    actions.appendChild(link('fd-btn fd-primary', 'https://topspeedserviceos.com/book', 'Book a Repair'));
    actions.appendChild(link('fd-btn fd-call', 'tel:+18444607038', 'Call (844) 460-7038'));
    actions.appendChild(link('fd-btn', 'https://topspeedserviceos.com/speedy', 'Ask Speedy'));
    actions.appendChild(link('fd-btn', 'https://turbo-ai-powered-search.vercel.app/', 'Turbo Search'));
    actions.appendChild(link('fd-btn', 'https://www.appliancereferral.com/appliance-referral', 'Refer & Earn'));
    door.appendChild(actions);

    door.appendChild(el('p', 'fd-facts',
      '$99 diagnostic, credited toward your repair · $210 flat repair labor · 90-day parts & labor warranty'));

    var staff = el('div', 'fd-staff');
    var btn = el('button', null, 'Staff sign-in →');
    btn.type = 'button';
    btn.addEventListener('click', function () {
      if (mode === 'gate') { dismiss(); }
      else { window.location.href = '/sign-in?next=' + encodeURIComponent(path); }
    });
    staff.appendChild(btn);
    door.appendChild(staff);

    document.body.appendChild(door);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }

  /* Signed in from another tab while the door is up: follow it. */
  window.addEventListener('storage', function () {
    if (!hasSession()) return;
    if (mode === 'gate') dismiss();
    else window.location.reload();
  });
})();
