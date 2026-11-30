/**
 * Guided Sessions — visitor client (PT-232).
 *
 * The visitor side of Top Speed cobrowsing for every web surface.
 * Bank-pattern rules, enforced HERE, on the visitor's own device:
 *  - Nothing is captured or sent before an explicit Allow tap on a
 *    consent card that names the staff member.
 *  - Password, payment and one-time-code fields are masked in the
 *    clone BEFORE serialization — the server never receives them.
 *  - Scripts and event handlers are stripped from every snapshot; the
 *    staff mirror is display-only by construction.
 *  - A persistent banner names the staff viewer for the whole session,
 *    with a one-tap End that works at any moment.
 *
 * Entry points (no new floating pill by default — Turbo's float set is
 * settled): any element with [data-gs-open], a call to
 * window.TSOpenGuided(), or a ?guided=CODE link.
 * Styles are self-contained, prefix gs-.
 */
(function () {
  if (window.__gsGuided) return;
  window.__gsGuided = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1';
  var state = { sid: null, joinToken: null, relay: null, live: false, lastEvent: 0, timers: [] };

  var css = document.createElement('style');
  css.textContent = [
    '.gs-veil{position:fixed;inset:0;background:rgba(5,12,26,.62);z-index:100200;display:flex;align-items:center;justify-content:center;padding:18px;font-family:Inter,system-ui,sans-serif}',
    '.gs-card{background:#fff;border-radius:18px;max-width:430px;width:100%;padding:24px;box-shadow:0 24px 60px rgba(3,10,24,.5);color:#0C1B33}',
    '.gs-card h3{margin:0 0 8px;font-size:20px;color:#0A265C}',
    '.gs-card p{margin:0 0 12px;font-size:14.5px;line-height:1.55;color:#3D5170}',
    '.gs-card ul{margin:0 0 14px;padding-left:18px;font-size:14px;line-height:1.6;color:#3D5170}',
    '.gs-code{width:100%;box-sizing:border-box;font-size:22px;letter-spacing:.35em;text-align:center;padding:12px;border:1.5px solid #C9D6EE;border-radius:12px;margin:4px 0 12px}',
    '.gs-row{display:flex;gap:10px;flex-wrap:wrap}',
    '.gs-btn{flex:1;border:0;border-radius:999px;padding:12px 18px;font-weight:800;font-size:15px;cursor:pointer;background:#E31E24;color:#fff}',
    '.gs-btn.ghost{background:#EEF3FB;color:#0A265C}',
    '.gs-err{color:#C81E1E;font-size:13.5px;min-height:18px;margin-top:8px}',
    '.gs-banner{position:fixed;top:0;left:0;right:0;z-index:100190;background:#0A265C;color:#fff;font-family:Inter,system-ui,sans-serif;font-size:13.5px;font-weight:700;display:flex;align-items:center;gap:10px;padding:8px 14px;box-shadow:0 4px 16px rgba(3,10,24,.35)}',
    '.gs-banner .dot{width:9px;height:9px;border-radius:50%;background:#37D67A;flex:none}',
    '.gs-banner button{margin-left:auto;background:#E31E24;color:#fff;border:0;border-radius:999px;padding:6px 14px;font-weight:800;cursor:pointer}',
    '.gs-pointer{position:fixed;z-index:100180;pointer-events:none;transform:translate(-4px,-4px);transition:left .25s ease,top .25s ease}',
    '.gs-pointer .ring{width:34px;height:34px;border:3px solid #E31E24;border-radius:50%;box-shadow:0 0 0 3px rgba(227,30,36,.25);position:relative}',
    '.gs-pointer .ring:after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;background:#E31E24;border-radius:50%}',
    '.gs-pointer .lbl{position:absolute;left:38px;top:4px;background:#0A265C;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:4px 9px;border-radius:999px;white-space:nowrap}',
    '.gs-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:100210;background:#0A265C;color:#fff;font:700 14px Inter,system-ui,sans-serif;padding:11px 18px;border-radius:999px;box-shadow:0 10px 30px rgba(3,10,24,.4)}',
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    n.setAttribute('data-gs-ui', '1');
    return n;
  }
  function toast(msg) {
    var t = el('div', 'gs-toast', msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3400);
  }
  function post(path, token, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body || {}),
    }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); });
  }

  /* ── Masking + sanitizing: the heart of the safety contract ── */
  var SENSITIVE = /pass(word)?|cc-|card|cvv|cvc|pin|otp|one-time|ssn|secret/i;
  function isSensitive(input) {
    if (input.type === 'password') return true;
    var ac = (input.getAttribute('autocomplete') || '').toLowerCase();
    if (ac.indexOf('cc-') === 0 || ac === 'one-time-code') return true;
    if (input.hasAttribute('data-private')) return true;
    return SENSITIVE.test((input.name || '') + ' ' + (input.id || ''));
  }
  function sanitizeSnapshot() {
    var clone = document.documentElement.cloneNode(true);
    // Drop our own session UI and anything executable.
    clone.querySelectorAll('[data-gs-ui],script,noscript,iframe,object,embed').forEach(function (n) { n.remove(); });
    clone.querySelectorAll('*').forEach(function (n) {
      for (var i = n.attributes.length - 1; i >= 0; i--) {
        var a = n.attributes[i].name.toLowerCase();
        if (a.indexOf('on') === 0 || a === 'href' && (n.attributes[i].value || '').toLowerCase().indexOf('javascript:') === 0) {
          n.removeAttribute(n.attributes[i].name);
        }
      }
      if (n.tagName === 'FORM') { n.removeAttribute('action'); n.removeAttribute('method'); }
      if (n.tagName === 'A') { n.removeAttribute('href'); }
    });
    // Sync live form state into the clone, masking as we go.
    var live = document.querySelectorAll('input,textarea,select');
    var copies = clone.querySelectorAll('input,textarea,select');
    live.forEach(function (src, i) {
      var dst = copies[i];
      if (!dst) return;
      if (src.tagName === 'INPUT') {
        if (isSensitive(src)) { dst.setAttribute('value', '•••'); dst.value = '•••'; }
        else if (src.type === 'checkbox' || src.type === 'radio') { if (src.checked) dst.setAttribute('checked', ''); else dst.removeAttribute('checked'); }
        else dst.setAttribute('value', src.value || '');
      } else if (src.tagName === 'TEXTAREA') {
        dst.textContent = isSensitive(src) ? '•••' : src.value;
      } else if (src.tagName === 'SELECT') {
        dst.querySelectorAll('option').forEach(function (o, j) { if (j === src.selectedIndex) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
      }
    });
    var head = '<!--gsvp:' + window.innerWidth + 'x' + window.innerHeight + '-->\n<!DOCTYPE html>\n';
    var html = head + clone.outerHTML;
    if (html.length > 340 * 1024) {
      // Shed image payloads (alt text stays) until it fits the cap.
      clone.querySelectorAll('img').forEach(function (img) { img.removeAttribute('src'); img.removeAttribute('srcset'); });
      html = head + clone.outerHTML;
    }
    return html;
  }

  /* ── Live session ── */
  function sendSnapshot() {
    if (!state.live) return;
    post('/guided-sessions/' + state.sid + '/snapshot', state.relay, {
      snapshot: sanitizeSnapshot(),
      pageUrl: location.href,
    }).then(function (r) {
      if (r.status === 410) teardown('The guided session has ended.');
    }).catch(function () {});
  }
  var snapQueued = false;
  function queueSnapshot() {
    if (snapQueued) return;
    snapQueued = true;
    setTimeout(function () { snapQueued = false; sendSnapshot(); }, 600);
  }
  function showPointer(e) {
    hidePointer();
    var p = el('div', 'gs-pointer');
    p.style.left = Math.round(e.x * window.innerWidth) + 'px';
    p.style.top = Math.round(e.y * window.innerHeight) + 'px';
    var ring = el('div', 'ring');
    p.appendChild(ring);
    if (e.label) p.appendChild(el('span', 'lbl', e.label));
    document.body.appendChild(p);
    setTimeout(hidePointer, 6000);
  }
  function hidePointer() {
    document.querySelectorAll('.gs-pointer').forEach(function (n) { n.remove(); });
  }
  function pollEvents() {
    if (!state.live) return;
    fetch(API + '/guided-sessions/' + state.sid + '/events?since=' + state.lastEvent, {
      headers: { Authorization: 'Bearer ' + state.relay },
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) return;
      if (j.data.status === 'ENDED' || j.data.status === 'EXPIRED') { teardown('The guided session has ended.'); return; }
      (j.data.events || []).forEach(function (e) {
        state.lastEvent = Math.max(state.lastEvent, e.t || 0);
        if (e.type === 'pointer') showPointer(e);
        if (e.type === 'pointer-clear') hidePointer();
      });
    }).catch(function () {});
  }
  function startLive(staffName) {
    state.live = true;
    var banner = el('div', 'gs-banner');
    var dot = el('span', 'dot');
    banner.appendChild(dot);
    banner.appendChild(el('span', null, staffName + ' from Top Speed is viewing this page with you'));
    var endBtn = el('button', null, 'End session');
    endBtn.addEventListener('click', function () {
      post('/guided-sessions/' + state.sid + '/end', state.relay, {}).finally(function () { teardown('Guided session ended.'); });
    });
    banner.appendChild(endBtn);
    document.body.appendChild(banner);
    sendSnapshot();
    state.timers.push(setInterval(sendSnapshot, 4000));
    state.timers.push(setInterval(pollEvents, 1500));
    var mo = new MutationObserver(queueSnapshot);
    mo.observe(document.body, { childList: true, subtree: true, attributes: false });
    state.timers.push({ disconnect: function () { mo.disconnect(); } });
    window.addEventListener('scroll', queueSnapshot, { passive: true });
    var lastUrl = location.href;
    state.timers.push(setInterval(function () {
      if (location.href !== lastUrl) { lastUrl = location.href; queueSnapshot(); }
    }, 1000));
  }
  function teardown(msg) {
    if (!state.live && !state.sid) return;
    state.live = false;
    state.timers.forEach(function (t) { if (t && t.disconnect) t.disconnect(); else clearInterval(t); });
    state.timers = [];
    document.querySelectorAll('.gs-banner,.gs-pointer').forEach(function (n) { n.remove(); });
    window.removeEventListener('scroll', queueSnapshot);
    state.sid = null; state.relay = null; state.joinToken = null;
    if (msg) toast(msg);
  }

  /* ── Entry: code → join → consent ── */
  function openGuided(prefillCode) {
    if (state.live) { toast('A guided session is already running.'); return; }
    var veil = el('div', 'gs-veil');
    var card = el('div', 'gs-card');
    card.appendChild(el('h3', null, 'Guided Help'));
    card.appendChild(el('p', null, 'Enter the 6-digit code your Top Speed team member gave you. You will see exactly who is asking and approve before anything is shared.'));
    var input = el('input', 'gs-code');
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('maxlength', '6');
    input.setAttribute('placeholder', '••••••');
    if (prefillCode) input.value = prefillCode;
    card.appendChild(input);
    var err = el('div', 'gs-err');
    var row = el('div', 'gs-row');
    var cancel = el('button', 'gs-btn ghost', 'Cancel');
    cancel.addEventListener('click', function () { veil.remove(); });
    var go = el('button', 'gs-btn', 'Continue');
    row.appendChild(cancel); row.appendChild(go);
    card.appendChild(row);
    card.appendChild(err);
    veil.appendChild(card);
    document.body.appendChild(veil);
    input.focus();
    go.addEventListener('click', function () {
      var code = (input.value || '').trim();
      if (!/^\d{6}$/.test(code)) { err.textContent = 'That code is 6 digits — check it and try again.'; return; }
      go.disabled = true;
      post('/guided-sessions/join', null, { code: code }).then(function (r) {
        go.disabled = false;
        if (r.status !== 200 || !r.j.data) { err.textContent = (r.j && r.j.error) || 'That code is not active.'; return; }
        state.sid = r.j.data.session.id;
        state.joinToken = r.j.data.visitorToken;
        consentCard(veil, card, r.j.data.session.staffName);
      }).catch(function () { go.disabled = false; err.textContent = 'Could not reach the session service. Try again.'; });
    });
  }
  function consentCard(veil, card, staffName) {
    card.innerHTML = '';
    card.appendChild(el('h3', null, staffName + ' would like to view this page with you'));
    card.appendChild(el('p', null, 'If you allow it:'));
    var ul = el('ul');
    ['They see this page and can point at things to guide you.',
     'They cannot type, tap, or submit anything for you.',
     'Passwords, card fields, and sign-in codes are hidden automatically.',
     'A banner stays at the top the whole time, and you can end it whenever you like.',
    ].forEach(function (line) { ul.appendChild(el('li', null, line)); });
    card.appendChild(ul);
    var err = el('div', 'gs-err');
    var row = el('div', 'gs-row');
    var deny = el('button', 'gs-btn ghost', 'Not now');
    deny.addEventListener('click', function () { veil.remove(); state.sid = null; state.joinToken = null; });
    var allow = el('button', 'gs-btn', 'Allow');
    allow.addEventListener('click', function () {
      allow.disabled = true;
      post('/guided-sessions/' + state.sid + '/consent', state.joinToken, {
        accept: true,
        visitorKind: 'web',
        pageUrl: location.href,
      }).then(function (r) {
        if (r.status !== 200 || !r.j.data) { err.textContent = (r.j && r.j.error) || 'This session is no longer waiting.'; allow.disabled = false; return; }
        state.relay = r.j.data.relayToken;
        veil.remove();
        startLive(staffName);
        toast('Guided session started — ' + staffName + ' can see this page.');
      }).catch(function () { allow.disabled = false; err.textContent = 'Could not start the session. Try again.'; });
    });
    row.appendChild(deny); row.appendChild(allow);
    card.appendChild(row);
    card.appendChild(err);
  }

  window.TSOpenGuided = openGuided;
  document.querySelectorAll('[data-gs-open]').forEach(function (n) {
    n.addEventListener('click', function () { openGuided(); });
  });
  try {
    var q = new URLSearchParams(location.search).get('guided');
    if (q && /^\d{6}$/.test(q)) openGuided(q);
  } catch (e) {}
})();
