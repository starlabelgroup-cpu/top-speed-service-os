/**
 * Guided Sessions — staff console (PT-232).
 *
 * Mounts into any workstation element with [data-gs-console]
 * (Service Setters, ApplianceMan, Oversight). Uses the workstation's
 * own session token (window.tsosToken()) — staff authority comes from
 * the login session; relay tokens are never accepted here.
 *
 * The mirror renders the visitor's sanitized snapshot inside a
 * SANDBOXED iframe (no scripts, no forms, opaque origin): it can
 * display, never act. Pointer mode puts a transparent capture layer
 * over the mirror; clicks become pointer events for the visitor.
 */
(function () {
  if (window.__gsConsole) return;
  window.__gsConsole = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1';

  var css = document.createElement('style');
  css.textContent = [
    '.gsc{font-family:Inter,system-ui,sans-serif;color:#0C1B33}',
    '.gsc h3{margin:0 0 6px;font-size:17px;color:#0A265C}',
    '.gsc p{font-size:13.5px;color:#5A6B87;line-height:1.5;margin:0 0 10px}',
    '.gsc-btn{background:#E31E24;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:800;font-size:14px;cursor:pointer}',
    '.gsc-btn.navy{background:#0A265C}.gsc-btn.ghost{background:#EEF3FB;color:#0A265C}',
    '.gsc-code{font-size:42px;font-weight:800;letter-spacing:.3em;color:#0A265C;background:#F2F7FF;border:1.5px dashed #9DB9E8;border-radius:14px;text-align:center;padding:14px;margin:10px 0}',
    '.gsc-status{font-size:13.5px;font-weight:700;color:#5A6B87}',
    '.gsc-status.live{color:#128A43}',
    '.gsc-mirrorwrap{position:relative;border:1.5px solid #D9E3F2;border-radius:14px;overflow:hidden;background:#fff;margin-top:10px}',
    '.gsc-mirror{display:block;border:0;width:100%;height:560px;background:#fff}',
    '.gsc-capture{position:absolute;inset:0;cursor:crosshair;background:transparent}',
    '.gsc-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}',
    '.gsc-bar input{flex:1;min-width:140px;padding:9px 12px;border:1.5px solid #C9D6EE;border-radius:10px;font-size:14px}',
    '.gsc-list{margin-top:16px;border-top:1px solid #E3EAF5;padding-top:12px}',
    '.gsc-row{display:flex;gap:10px;font-size:13px;padding:7px 0;border-bottom:1px solid #EEF3FB;flex-wrap:wrap}',
    '.gsc-row b{color:#0A265C}',
    '.gsc-pill{font-size:11px;font-weight:800;border-radius:999px;padding:2px 9px;background:#EEF3FB;color:#0A265C}',
    '.gsc-pill.live{background:#E2F7E9;color:#128A43}.gsc-pill.ended{background:#FDECEC;color:#B3261E}',
  ].join('\n');
  document.head.appendChild(css);

  function token() {
    try { if (window.tsosToken) { var t = window.tsosToken(); if (t) return t; } } catch (e) {}
    try { var lt = window.localStorage.getItem('tsos_token'); if (lt) return lt; } catch (e) {}
    try {
      var raw = window.localStorage.getItem('tsos_sessions_v1');
      if (raw) {
        var v = JSON.parse(raw);
        var a = v && v.active && v.accounts && v.accounts[v.active];
        if (a && a.token) return a.token;
      }
    } catch (e) {}
    return null;
  }
  function call(method, path, body) {
    return fetch(API + path, {
      method: method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function mountConsole(root) {
    root.innerHTML = '';
    var box = el('div', 'gsc');
    box.appendChild(el('h3', null, 'Guided Session'));
    box.appendChild(el('p', null, 'Start a session, read the code to the visitor, and guide them on their own page once they allow it. You can point — never type or tap for them. Passwords and card fields stay hidden.'));
    var startBtn = el('button', 'gsc-btn', 'Start a guided session');
    var status = el('div', 'gsc-status', 'No session running.');
    var stage = el('div');
    box.appendChild(startBtn);
    box.appendChild(stage);
    box.appendChild(status);
    var listWrap = el('div', 'gsc-list');
    box.appendChild(listWrap);
    root.appendChild(box);

    var current = null; // { id, timer }
    function setStatus(msg, live) {
      status.textContent = msg;
      status.className = 'gsc-status' + (live ? ' live' : '');
    }
    function stopPolling() { if (current && current.timer) clearInterval(current.timer); }

    function renderMirror(data) {
      stage.innerHTML = '';
      var head = el('p', null, 'Live — ' + (data.pageUrl || 'visitor page'));
      stage.appendChild(head);
      var wrap = el('div', 'gsc-mirrorwrap');
      var snap = typeof data.snapshot === 'string' ? data.snapshot : '';
      var appState = null;
      try { var parsed = JSON.parse(snap); if (parsed && parsed.appState) appState = parsed; } catch (e) {}
      if (appState) {
        // App sessions share a state snapshot, not HTML: render it as a
        // readable card (values arrive already masked from the device).
        var card = el('div');
        card.style.cssText = 'padding:16px;font-size:14px;line-height:1.55;min-height:300px';
        var scr = el('b', null, appState.screen || 'App screen');
        scr.style.cssText = 'display:block;font-size:16px;color:#0A265C;margin-bottom:10px';
        card.appendChild(scr);
        (appState.fields || []).forEach(function (f) {
          var rowEl = el('div');
          rowEl.style.cssText = 'display:flex;gap:10px;padding:6px 0;border-bottom:1px solid #EEF3FB';
          var lab = el('span', null, f.label + ':');
          lab.style.cssText = 'font-weight:700;color:#5A6B87;min-width:130px';
          rowEl.appendChild(lab);
          rowEl.appendChild(el('span', null, f.value == null ? '' : String(f.value)));
          card.appendChild(rowEl);
        });
        wrap.appendChild(card);
      } else {
        var frame = document.createElement('iframe');
        frame.className = 'gsc-mirror';
        frame.setAttribute('sandbox', '');
        frame.setAttribute('title', 'Guided session mirror (display only)');
        var m = /<!--gsvp:(\d+)x(\d+)-->/.exec(snap);
        if (m) frame.style.maxWidth = m[1] + 'px';
        frame.srcdoc = snap.replace(/<!--gsvp:\d+x\d+-->/, '');
        wrap.appendChild(frame);
      }
      var capture = el('div', 'gsc-capture');
      capture.style.display = 'none';
      wrap.appendChild(capture);
      stage.appendChild(wrap);
      var bar = el('div', 'gsc-bar');
      var label = el('input');
      label.setAttribute('placeholder', 'Pointer label (optional) — e.g. Tap here');
      var pointerBtn = el('button', 'gsc-btn navy', 'Pointer: off');
      var pointing = false;
      pointerBtn.addEventListener('click', function () {
        pointing = !pointing;
        capture.style.display = pointing ? 'block' : 'none';
        pointerBtn.textContent = pointing ? 'Pointer: ON — click the mirror' : 'Pointer: off';
      });
      capture.addEventListener('click', function (ev) {
        var r = wrap.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width;
        var y = (ev.clientY - r.top) / r.height;
        call('POST', '/guided-sessions/' + current.id + '/pointer', { x: x, y: y, label: label.value || '' });
      });
      var clearBtn = el('button', 'gsc-btn ghost', 'Clear pointer');
      clearBtn.addEventListener('click', function () {
        call('POST', '/guided-sessions/' + current.id + '/pointer', { clear: true });
      });
      var endBtn = el('button', 'gsc-btn', 'End session');
      endBtn.addEventListener('click', function () {
        call('POST', '/guided-sessions/' + current.id + '/end-staff', {}).then(function () {
          stopPolling();
          stage.innerHTML = '';
          setStatus('Session ended.');
          current = null;
          loadList();
        });
      });
      bar.appendChild(label);
      bar.appendChild(pointerBtn);
      bar.appendChild(clearBtn);
      bar.appendChild(endBtn);
      stage.appendChild(bar);
    }

    function poll() {
      if (!current) return;
      call('GET', '/guided-sessions/' + current.id + '/mirror').then(function (r) {
        if (!current || r.status !== 200 || !r.j.data) return;
        var d = r.j.data;
        if (d.status === 'WAITING') setStatus('Waiting — the visitor enters the code and taps Allow…');
        else if (d.status === 'LIVE') {
          setStatus('Live — you are viewing the visitor\u2019s page.', true);
          if (d.snapshot) renderMirror(d);
        } else {
          stopPolling();
          stage.innerHTML = '';
          setStatus('Session ' + d.status.toLowerCase() + (d.endReason ? ' (' + d.endReason + ')' : '') + '.');
          current = null;
          loadList();
        }
      }).catch(function () {});
    }

    startBtn.addEventListener('click', function () {
      if (!token()) { setStatus('Sign in to the workstation first.'); return; }
      startBtn.disabled = true;
      call('POST', '/guided-sessions', {}).then(function (r) {
        startBtn.disabled = false;
        if (r.status !== 201 || !r.j.data) { setStatus('Could not start a session. (' + r.status + ((r.j && r.j.error) ? ' — ' + r.j.error : '') + ')'); return; }
        current = { id: r.j.data.id, timer: null };
        stage.innerHTML = '';
        stage.appendChild(el('p', null, 'Read this code to the visitor — it works for 10 minutes:'));
        stage.appendChild(el('div', 'gsc-code', r.j.data.code));
        setStatus('Waiting — the visitor enters the code and taps Allow…');
        current.timer = setInterval(poll, 1500);
        poll();
      }).catch(function (err) { startBtn.disabled = false; setStatus('Could not start a session. (' + ((err && err.message) || 'network error') + ')'); });
    });

    function loadList() {
      if (!token()) { listWrap.innerHTML = ''; return; }
      call('GET', '/guided-sessions').then(function (r) {
        listWrap.innerHTML = '';
        if (r.status !== 200 || !r.j.data) return;
        listWrap.appendChild(el('h3', null, 'Sessions'));
        if (!r.j.data.length) { listWrap.appendChild(el('p', null, 'No sessions yet.')); return; }
        r.j.data.forEach(function (s) {
          var row = el('div', 'gsc-row');
          var pill = el('span', 'gsc-pill' + (s.status === 'LIVE' ? ' live' : (s.status === 'ENDED' || s.status === 'EXPIRED') ? ' ended' : ''), s.status);
          row.appendChild(pill);
          row.appendChild(el('b', null, s.staffName || 'Staff'));
          row.appendChild(el('span', null, (s.visitorKind || 'visitor') + ' · ' + new Date(s.createdAt).toLocaleString()));
          if (s.endReason) row.appendChild(el('span', null, '· ' + s.endReason));
          listWrap.appendChild(row);
        });
      }).catch(function () {});
    }
    loadList();
  }

  document.querySelectorAll('[data-gs-console]').forEach(mountConsole);
  window.TSRefreshGuidedConsoles = function () {
    document.querySelectorAll('[data-gs-console]').forEach(mountConsole);
  };
})();
