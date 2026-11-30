/**
 * Layer 2 settings — authenticator enrollment panel (PT-229 Stage 2).
 *
 * Mounts into any workstation element with [data-l2-settings]
 * (ApplianceMan settings, Add Account). Talks to the LIVE Layer 2 API
 * with the workstation's own session token (window.tsosToken()):
 *   GET  /auth/layer2/status        — current state
 *   POST /auth/layer2/totp/begin    — { secret, otpauthUri, qrSvg }
 *   POST /auth/layer2/totp/confirm  — { code } → { recoveryCodes } ONCE
 *   POST /auth/layer2/totp/recovery — regenerate recovery codes (once)
 *   POST /auth/layer2/totp/disable  — remove the authenticator
 *
 * The Master account is exempt from the sign-in code layer by design
 * (Rule Zero): when the API reports the account exempt, the panel says
 * so and offers no enrollment — the Master's code step lives at the
 * Turbo Vault door instead.
 */
(function () {
  if (window.__l2Settings) return;
  window.__l2Settings = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1';

  var css = document.createElement('style');
  css.textContent = [
    '.l2s{font-family:Inter,system-ui,sans-serif;color:#0C1B33;max-width:520px}',
    '.l2s h3{margin:0 0 6px;font-size:17px;color:#0A265C}',
    '.l2s p{font-size:13.5px;color:#5A6B87;line-height:1.55;margin:0 0 10px}',
    '.l2s-btn{background:#E31E24;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:800;font-size:14px;cursor:pointer}',
    '.l2s-btn.navy{background:#0A265C}.l2s-btn.ghost{background:#EEF3FB;color:#0A265C}',
    '.l2s-btn:disabled{opacity:.55;cursor:default}',
    '.l2s-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}',
    '.l2s-pill{font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 10px;background:#EEF3FB;color:#0A265C}',
    '.l2s-pill.on{background:#E2F7E9;color:#128A43}.l2s-pill.off{background:#FDECEC;color:#B3261E}',
    '.l2s-qr{background:#fff;border:1.5px solid #D9E3F2;border-radius:14px;padding:14px;display:inline-block}',
    '.l2s-qr svg{width:180px;height:180px;display:block}',
    '.l2s-secret{font-family:ui-monospace,Menlo,monospace;font-size:14px;letter-spacing:.12em;background:#F2F7FF;border:1.5px dashed #9DB9E8;border-radius:10px;padding:10px 12px;word-break:break-all}',
    '.l2s-code{width:170px;padding:11px 12px;border:1.5px solid #C9D6EE;border-radius:12px;font-size:18px;letter-spacing:.25em;text-align:center}',
    '.l2s-codes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}',
    '.l2s-codes div{font-family:ui-monospace,Menlo,monospace;font-size:16px;font-weight:700;background:#FFF8E6;border:1.5px solid #EBD48A;border-radius:10px;padding:9px 12px;text-align:center;color:#6B5410}',
    '.l2s-err{color:#B3261E;font-size:13.5px;min-height:18px}',
    '.l2s-ok{color:#128A43;font-size:13.5px;font-weight:700}',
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
    }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }).catch(function () { return { status: r.status, j: {} }; }); });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pick(obj, keys) {
    for (var i = 0; i < keys.length; i++) if (obj && obj[keys[i]] != null) return obj[keys[i]];
    return null;
  }

  function mount(root) {
    root.innerHTML = '';
    var box = el('div', 'l2s');
    box.appendChild(el('h3', null, '2-step sign-in & authenticator'));
    var body = el('div');
    box.appendChild(body);
    root.appendChild(box);
    if (!token()) {
      body.appendChild(el('p', null, 'Sign in to manage your 2-step settings.'));
      var tries = 0;
      var watcher = setInterval(function () {
        tries++;
        if (token()) { clearInterval(watcher); mount(root); }
        else if (tries >= 20) clearInterval(watcher);
      }, 1500);
      return;
    }

    function showRecoveryCodes(codes, note) {
      body.innerHTML = '';
      body.appendChild(el('h3', null, 'Save your recovery codes'));
      body.appendChild(el('p', null, note || 'These codes are shown once. Each one signs you in a single time if you lose your phone. Store them somewhere safe — they are the only copy.'));
      var grid = el('div', 'l2s-codes');
      codes.forEach(function (c) { grid.appendChild(el('div', null, c)); });
      body.appendChild(grid);
      var row = el('div', 'l2s-row');
      var copyBtn = el('button', 'l2s-btn navy', 'Copy codes');
      copyBtn.addEventListener('click', function () {
        var text = codes.join('\n');
        if (navigator.clipboard) navigator.clipboard.writeText(text);
        copyBtn.textContent = 'Copied';
      });
      var dlBtn = el('button', 'l2s-btn ghost', 'Download .txt');
      dlBtn.addEventListener('click', function () {
        var blob = new Blob(['Top Speed — Layer 2 recovery codes\nSaved: ' + new Date().toLocaleString() + '\n\n' + codes.join('\n') + '\n'], { type: 'text/plain' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'top-speed-recovery-codes.txt';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      });
      var doneBtn = el('button', 'l2s-btn', "I've saved them");
      doneBtn.addEventListener('click', load);
      row.appendChild(copyBtn); row.appendChild(dlBtn); row.appendChild(doneBtn);
      body.appendChild(row);
    }

    function beginEnrollment() {
      body.innerHTML = '';
      body.appendChild(el('p', null, 'Starting enrollment…'));
      call('POST', '/auth/layer2/totp/begin', {}).then(function (r) {
        var d = (r.j && (r.j.data || r.j)) || {};
        if (r.status !== 200 || !d.secret) {
          body.innerHTML = '';
          body.appendChild(el('p', 'l2s-err', (d && d.error) || 'Enrollment could not start on this account.'));
          var back = el('button', 'l2s-btn ghost', 'Back');
          back.addEventListener('click', load);
          body.appendChild(back);
          return;
        }
        body.innerHTML = '';
        body.appendChild(el('p', null, '1. Open your authenticator app (Google Authenticator, Microsoft Authenticator, Authy, or your phone\u2019s built-in one) and scan this code:'));
        var qr = el('div', 'l2s-qr');
        if (d.qrSvg) qr.innerHTML = d.qrSvg; // our own API's QR markup
        body.appendChild(qr);
        body.appendChild(el('p', null, 'Can\u2019t scan? Type this secret into the app instead:'));
        body.appendChild(el('div', 'l2s-secret', d.secret));
        body.appendChild(el('p', null, '2. Enter the 6-digit code the app shows for Top Speed:'));
        var row = el('div', 'l2s-row');
        var input = el('input', 'l2s-code');
        input.setAttribute('inputmode', 'numeric');
        input.setAttribute('maxlength', '6');
        input.setAttribute('placeholder', '••••••');
        var confirmBtn = el('button', 'l2s-btn', 'Confirm & turn on');
        var err = el('div', 'l2s-err');
        confirmBtn.addEventListener('click', function () {
          var code = (input.value || '').replace(/[\s-]/g, '');
          if (!/^\d{6}$/.test(code)) { err.textContent = 'Enter the 6-digit code from the app.'; return; }
          confirmBtn.disabled = true;
          call('POST', '/auth/layer2/totp/confirm', { code: code }).then(function (r2) {
            confirmBtn.disabled = false;
            var d2 = (r2.j && (r2.j.data || r2.j)) || {};
            var codes = pick(d2, ['recoveryCodes', 'codes']);
            if (r2.status === 200 && Array.isArray(codes) && codes.length) { showRecoveryCodes(codes, 'Your authenticator is on. These recovery codes are shown once — each signs you in a single time if you lose your phone.'); return; }
            if (r2.status === 200) { load(); return; }
            err.textContent = d2.error || 'That code did not match — check the app and try again.';
          }).catch(function () { confirmBtn.disabled = false; err.textContent = 'Could not reach the sign-in service.'; });
        });
        var cancel = el('button', 'l2s-btn ghost', 'Cancel');
        cancel.addEventListener('click', load);
        row.appendChild(input); row.appendChild(confirmBtn); row.appendChild(cancel);
        body.appendChild(row);
        body.appendChild(err);
        input.focus();
      }).catch(function () {
        body.innerHTML = '';
        body.appendChild(el('p', 'l2s-err', 'Could not reach the sign-in service.'));
      });
    }

    function load() {
      body.innerHTML = '';
      body.appendChild(el('p', null, 'Loading your 2-step status…'));
      call('GET', '/auth/layer2/status').then(function (r) {
        var d = (r.j && (r.j.layer2 || r.j.data || r.j)) || {};
        body.innerHTML = '';
        if (r.status !== 200) { body.appendChild(el('p', 'l2s-err', d.error || 'Status could not be read.')); return; }
        var exempt = pick(d, ['exempt', 'isMaster', 'master']) === true;
        if (exempt) {
          body.appendChild(el('p', null, 'This is the Master account. Sign-in codes never gate the Master (Rule Zero) — your code step lives at the Turbo Vault door, with its own recovery codes. Nothing to set up here.'));
          return;
        }
        var enrolled = !!(d.authenticator && d.authenticator.enrolled === true);
        var l2on = d.required === true;
        var row = el('div', 'l2s-row');
        row.appendChild(el('span', 'l2s-pill ' + (l2on ? 'on' : 'off'), '2-step sign-in: ' + (l2on ? 'ON' : 'OFF')));
        row.appendChild(el('span', 'l2s-pill ' + (enrolled ? 'on' : 'off'), 'Authenticator app: ' + (enrolled ? 'ON' : 'NOT SET UP')));
        body.appendChild(row);
        if (!enrolled) {
          body.appendChild(el('p', null, 'Add an authenticator app for the strongest second step — a fresh 6-digit code every 30 seconds, works with no signal, no text, no email.'));
          var b = el('button', 'l2s-btn', 'Set up authenticator app');
          b.addEventListener('click', beginEnrollment);
          body.appendChild(b);
        } else {
          var remaining = d.authenticator && typeof d.authenticator.recoveryRemaining === 'number' ? d.authenticator.recoveryRemaining : null;
          body.appendChild(el('p', null, 'Your authenticator app is your second step at sign-in. If you lose the phone, a saved recovery code signs you in once.' + (remaining !== null ? ' You have ' + remaining + ' recovery code' + (remaining === 1 ? '' : 's') + ' left.' : '')));
          var row2 = el('div', 'l2s-row');
          var regen = el('button', 'l2s-btn navy', 'New recovery codes');
          var remove = el('button', 'l2s-btn ghost', 'Remove authenticator');
          var codeBox = el('div');
          function codeStep(path, confirmLabel, onOk) {
            codeBox.innerHTML = '';
            codeBox.appendChild(el('p', null, 'Enter the 6-digit code from your authenticator app to confirm:'));
            var crow = el('div', 'l2s-row');
            var cinput = el('input', 'l2s-code');
            cinput.setAttribute('inputmode', 'numeric');
            cinput.setAttribute('maxlength', '6');
            cinput.setAttribute('placeholder', '••••••');
            var go = el('button', 'l2s-btn', confirmLabel);
            var cxl = el('button', 'l2s-btn ghost', 'Cancel');
            var cerr = el('div', 'l2s-err');
            go.addEventListener('click', function () {
              var code = (cinput.value || '').replace(/[\s-]/g, '');
              if (!/^\d{6}$/.test(code)) { cerr.textContent = 'Enter the 6-digit code from the app.'; return; }
              go.disabled = true;
              call('POST', path, { code: code }).then(function (r2) {
                go.disabled = false;
                var d2 = (r2.j && (r2.j.data || r2.j)) || {};
                if (r2.status === 200) { onOk(d2); return; }
                cerr.textContent = d2.error || 'That code did not work — try again.';
              }).catch(function () { go.disabled = false; cerr.textContent = 'Could not reach the sign-in service.'; });
            });
            cxl.addEventListener('click', function () { codeBox.innerHTML = ''; });
            crow.appendChild(cinput); crow.appendChild(go); crow.appendChild(cxl);
            codeBox.appendChild(crow);
            codeBox.appendChild(cerr);
            cinput.focus();
          }
          regen.addEventListener('click', function () {
            codeStep('/auth/layer2/totp/recovery', 'Get new codes', function (d2) {
              var codes = pick(d2, ['recoveryCodes', 'codes']);
              if (Array.isArray(codes) && codes.length) { showRecoveryCodes(codes, 'Your new recovery codes — the old ones no longer work. Shown once: save them now.'); return; }
              load();
            });
          });
          remove.addEventListener('click', function () {
            codeStep('/auth/layer2/totp/disable', 'Remove authenticator', function () { load(); });
          });
          row2.appendChild(regen); row2.appendChild(remove);
          body.appendChild(row2);
          body.appendChild(codeBox);
        }
      }).catch(function () {
        body.innerHTML = '';
        body.appendChild(el('p', 'l2s-err', 'Could not reach the sign-in service.'));
      });
    }
    load();
  }

  document.querySelectorAll('[data-l2-settings]').forEach(mount);
  window.TSRefreshLayer2Settings = function () {
    document.querySelectorAll('[data-l2-settings]').forEach(mount);
  };
})();
