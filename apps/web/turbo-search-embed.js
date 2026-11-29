/**
 * Turbo AI Powered Search — embed widget (Ramone directive 2026-11-28:
 * "Add turbo search to all platforms, apps, websites, landing pages and
 * city pages").
 *
 * One script tag adds Turbo Search to any Top Speed surface:
 *   <script src="https://topspeedserviceos.com/turbo-search-embed.js" defer></script>
 * It renders a floating "Turbo Search" button that opens a panel wired
 * to the public Turbo Search API (search + grounded Ask with citations).
 * All dynamic text is rendered with textContent — no innerHTML with
 * API data. Styles are self-contained and prefixed (tsw-) so the host
 * page's CSS cannot break the widget and vice versa.
 */
(function () {
  if (window.__turboSearchEmbed) return;
  window.__turboSearchEmbed = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1';

  var style = document.createElement('style');
  style.textContent = [
    '.tsw-btn{position:fixed;right:18px;bottom:96px;z-index:99990;background:#0A265C;color:#fff;border:2px solid #E31E24;border-radius:999px;padding:11px 18px;font:700 14.5px "Inter",system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(10,38,92,.35);display:flex;align-items:center;gap:8px}',
    '.tsw-btn:hover{background:#0E3276}',
    '.tsw-panel{position:fixed;right:18px;bottom:150px;z-index:99991;width:min(430px,calc(100vw - 24px));max-height:min(72vh,640px);background:#fff;border:1px solid #D9E3F2;border-radius:18px;box-shadow:0 24px 60px rgba(10,38,92,.30);display:none;flex-direction:column;overflow:hidden;font-family:"Inter",system-ui,sans-serif;color:#0C1B33}',
    '.tsw-panel.tsw-open{display:flex}',
    '.tsw-head{background:#0A265C;color:#fff;padding:13px 16px;display:flex;align-items:center;gap:9px}',
    '.tsw-head b{font-size:16px;letter-spacing:.01em}',
    '.tsw-head b span{color:#FF5A5F}',
    '.tsw-head button{margin-left:auto;background:none;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:2px 6px}',
    '.tsw-form{display:flex;gap:7px;padding:12px}',
    '.tsw-form input{flex:1;min-width:0;padding:11px 12px;border:1.5px solid #A9BEE0;border-radius:11px;font:inherit;font-size:15px}',
    '.tsw-form button{border:none;border-radius:10px;padding:0 14px;font-weight:700;cursor:pointer;font-size:14px}',
    '.tsw-go{background:#E31E24;color:#fff}',
    '.tsw-ask{background:#0A265C;color:#fff}',
    '.tsw-body{overflow-y:auto;padding:0 12px 12px}',
    '.tsw-status{color:#71809A;font-size:13px;min-height:16px;padding:0 2px}',
    '.tsw-recs{display:none;flex-direction:column;gap:6px;margin-bottom:10px}',
    '.tsw-rec-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#71809A}',
    '.tsw-rec{background:#FFF7E8;border:1px solid #F0DFAE;border-radius:11px;padding:8px 10px;font-size:13.5px;line-height:1.45}',
    '.tsw-rec b{color:#0A265C}',
    '.tsw-rec a{font-weight:800;color:#0B7CFF;text-decoration:none;white-space:nowrap}',
    '.tsw-answer{background:#EAF3FF;border:1px solid #D9E3F2;border-radius:12px;padding:11px 13px;font-size:14.5px;line-height:1.55;white-space:pre-wrap;margin-bottom:10px;display:none}',
    '.tsw-answer a{display:inline-block;margin:8px 6px 0 0;background:#fff;border:1px solid #D9E3F2;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700;color:#0B7CFF;text-decoration:none}',
    '.tsw-card{border:1px solid #D9E3F2;border-radius:12px;padding:10px 12px;margin-bottom:8px}',
    '.tsw-tag{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#0A265C;background:#EAF3FF;border-radius:5px;padding:2px 6px;margin-bottom:5px}',
    '.tsw-title{display:block;font-weight:700;font-size:15px;color:#0A265C;text-decoration:none;margin-bottom:3px}',
    '.tsw-snip{margin:0;color:#33445E;font-size:13.5px;line-height:1.5}',
    '@media(max-width:640px){.tsw-btn{bottom:88px;right:12px}.tsw-panel{right:12px;bottom:142px}}',
    '@media(max-width:760px){.tsw-btn.tsw-docked{bottom:calc(80px + env(safe-area-inset-bottom,0px));right:14px}.tsw-panel.tsw-docked{bottom:calc(140px + env(safe-area-inset-bottom,0px));right:12px}}',
  ].join('\n');
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var btn = el('button', 'tsw-btn', 'Turbo Search');
  btn.setAttribute('aria-label', 'Open Turbo AI Powered Search');
  var panel = el('div', 'tsw-panel');
  /* On pages with a bottom action bar (flagship .stickybar / .net
     .os-stickybar), join the single float row above the bar instead of
     stacking over the chat button. The bar may render after this script
     (React), so re-check briefly. */
  var dockTries = 0;
  (function dockCheck() {
    if (document.querySelector('.stickybar, .os-stickybar')) {
      btn.classList.add('tsw-docked');
      panel.classList.add('tsw-docked');
      return;
    }
    if (dockTries++ < 12) setTimeout(dockCheck, 400);
  })();
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Turbo AI Powered Search');

  var head = el('div', 'tsw-head');
  var headTitle = el('b');
  headTitle.appendChild(document.createTextNode('Turbo'));
  var headSpan = el('span', null, ' AI');
  headTitle.appendChild(headSpan);
  headTitle.appendChild(document.createTextNode(' Powered Search'));
  var closeBtn = el('button', null, '×');
  closeBtn.setAttribute('aria-label', 'Close Turbo Search');
  head.appendChild(headTitle);
  head.appendChild(closeBtn);

  var form = el('form', 'tsw-form');
  var input = el('input');
  input.type = 'search';
  input.placeholder = 'Try: dryer not heating';
  input.setAttribute('aria-label', 'Search Top Speed Appliance');
  var goBtn = el('button', 'tsw-go', 'Search');
  goBtn.type = 'submit';
  var askBtn = el('button', 'tsw-ask', 'Ask');
  askBtn.type = 'button';
  form.appendChild(input);
  form.appendChild(goBtn);
  form.appendChild(askBtn);

  var body = el('div', 'tsw-body');
  var status = el('div', 'tsw-status');
  var answer = el('div', 'tsw-answer');
  var recs = el('div', 'tsw-recs');
  var results = el('div');
  body.appendChild(status);
  body.appendChild(answer);
  body.appendChild(recs);
  body.appendChild(results);

  panel.appendChild(head);
  panel.appendChild(form);
  panel.appendChild(body);
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  function renderResults(list) {
    results.textContent = '';
    (list || []).forEach(function (r) {
      var card = el('div', 'tsw-card');
      card.appendChild(el('span', 'tsw-tag', r.type));
      var a = el('a', 'tsw-title', r.title);
      a.href = r.url;
      card.appendChild(a);
      card.appendChild(el('p', 'tsw-snip', r.snippet));
      results.appendChild(card);
    });
  }
  function renderRecs(list) {
    recs.textContent = '';
    if (!list || !list.length) { recs.style.display = 'none'; return; }
    recs.appendChild(el('div', 'tsw-rec-h', 'Speedy recommends'));
    list.forEach(function (r) {
      var card = el('div', 'tsw-rec');
      card.appendChild(el('b', null, r.t));
      card.appendChild(document.createTextNode(' — ' + r.d + ' '));
      if (r.a) {
        var a = el('a', null, (r.c || 'Open') + ' →');
        a.href = r.a;
        card.appendChild(a);
      }
      recs.appendChild(card);
    });
    recs.style.display = 'flex';
  }
  function doSearch(q, keepAnswer) {
    if (!q) return;
    if (!keepAnswer) answer.style.display = 'none';
    status.textContent = 'Searching everything…';
    fetch(API + '/turbo-search/search?sources=super&limit=6&q=' + encodeURIComponent(q))
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data.ok) { status.textContent = 'Search hit a problem — please try again.'; return; }
        status.textContent = data.count ? data.count + ' result' + (data.count === 1 ? '' : 's') : 'No matches — try different words, or call (844) 460-7038.';
        renderRecs(data.recommendations);
        renderResults(data.results);
      })
      .catch(function () { status.textContent = 'Search hit a problem — please try again.'; });
  }
  function doAsk(q) {
    if (!q) return;
    status.textContent = 'Turbo is checking published information…';
    fetch(API + '/turbo-search/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: q }),
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data.ok) { status.textContent = data.error || 'Ask hit a problem — please try again.'; return; }
        status.textContent = '';
        answer.textContent = '';
        answer.appendChild(document.createTextNode(data.answer || ''));
        (data.citations || []).slice(0, 3).forEach(function (c) {
          var a = el('a', null, c.title);
          a.href = c.url;
          answer.appendChild(a);
        });
        answer.style.display = 'block';
        renderRecs(data.recommendations);
        doSearch(q, true);
      })
      .catch(function () { status.textContent = 'Ask hit a problem — please try again.'; });
  }

  btn.addEventListener('click', function () {
    panel.classList.toggle('tsw-open');
    if (panel.classList.contains('tsw-open')) input.focus();
  });
  closeBtn.addEventListener('click', function () { panel.classList.remove('tsw-open'); });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); doSearch(input.value.trim()); });
  askBtn.addEventListener('click', function () { doAsk(input.value.trim()); });
})();
