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
 * API data. Styles are self-contained and prefixed (tsq-) so the host
 * page's CSS cannot break the widget and vice versa.
 */
(function () {
  if (window.__turboSearchEmbed) return;
  window.__turboSearchEmbed = true;
  var API = 'https://top-speed-service-os.vercel.app/api/v1';
    /* P-116 host scoping (pattern: P-110 speedy-widget cleanout branch):
       cleanoutvents = vent-safe recs, never a $99 recommendation, calls
       stay 954-931-7997; broward = price-free recs/results. Both ride the
       commercial audience (server scrubs residential $99) plus the client
       filters below. Flagship/appliancepro unchanged. */
    var HOST = String(location.hostname || '').toLowerCase();
    var CLEANOUT = HOST.indexOf('cleanoutvents') > -1;
    var BROWARD = HOST.indexOf('broward') > -1;
    var AUD = (/(^|\.)appliancepro\.(net|app)$/.test(HOST) || CLEANOUT || BROWARD) ? 'commercial' : 'residential';
    function bannedText(text) {
      if (CLEANOUT) return /\$\s?99\b/.test(text);
      if (BROWARD) return /\$\s?\d/.test(text);
      return false;
    }
    function scopedRecs(list) {
      if (CLEANOUT) return [
        { t: 'Dryer vent cleaning', d: 'Lint buildup makes dryers run long and hot \u2014 a full vent cleaning restores airflow.', a: 'tel:+19549317997', c: 'Call 954-931-7997' },
        { t: 'Not sure what\u2019s wrong?', d: 'Ask Speedy about your vent, or call the Cleanout Vents team.', a: 'tel:+19549317997', c: 'Call 954-931-7997' }
      ];
      if (BROWARD) return (list || []).filter(function (r) {
        return !bannedText((r.t || '') + ' ' + (r.d || '')) && !/commercial/i.test((r.t || '') + ' ' + (r.d || ''));
      });
      return list;
    }
    function scopedText(text) {
      if (!CLEANOUT && !BROWARD) return text;
      return String(text || '').split(/(?<=[.!?])\s+/).filter(function (s) { return !bannedText(s); }).join(' ');
    }

  var style = document.createElement('style');
  style.textContent = [
    '.tsq-btn{position:fixed;right:18px;bottom:96px;z-index:99990;background:#071d47;color:#fff;border:2px solid #c81119;border-radius:999px;padding:11px 18px;font:700 14.5px "Inter",system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(10,38,92,.35);display:flex;align-items:center;gap:8px}',
    '.tsq-btn:hover{background:#0a2560}',
    'body:has(.tsw-panel.open) .tsq-btn{opacity:0;visibility:hidden;pointer-events:none}',
    '.tsq-panel{position:fixed;right:18px;bottom:150px;z-index:99991;width:min(430px,calc(100vw - 24px));max-height:min(72vh,640px);background:#fff;border:1px solid #bfd4ee;border-radius:18px;box-shadow:0 24px 60px rgba(10,38,92,.30);display:none;flex-direction:column;overflow:hidden;font-family:"Inter",system-ui,sans-serif;color:#0C1B33}',
    '.tsq-panel.tsq-open{display:flex}',
    '.tsq-head{background:#071d47;color:#fff;padding:13px 16px;display:flex;align-items:center;gap:9px;position:sticky;top:0;z-index:2;flex:none}',
    '.tsq-head b{font-size:16px;letter-spacing:.01em}',
    '.tsq-head b span{color:#FF5A5F}',
    '.tsq-head button{margin-left:auto;background:none;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:2px 6px}',
    '.tsq-form{display:flex;gap:7px;padding:12px;flex:none}',
    '.tsq-form input{flex:1;min-width:0;padding:11px 12px;border:1.5px solid #A9BEE0;border-radius:11px;font:inherit;font-size:15px}',
    '.tsq-form button{border:none;border-radius:10px;padding:0 14px;font-weight:700;cursor:pointer;font-size:14px}',
    '.tsq-go{background:#c81119;color:#fff}',
    '.tsq-ask{background:#071d47;color:#fff}',
    '.tsq-body{overflow-y:auto;padding:0 12px 12px;min-height:0;flex:1 1 auto}',
    /* P-156 D-160: panel can never grow past the viewport top, so the head + close X stay visible after results render. */
    'body .tsq-panel{max-height:min(72vh,640px,calc(100dvh - 166px))!important}',
    '.tsq-status{color:#48597a;font-size:13px;min-height:16px;padding:0 2px}',
    '.tsq-recs{display:none;flex-direction:column;gap:6px;margin-bottom:10px}',
    '.tsq-rec-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#48597a}',
    '.tsq-rec{background:#ffefd4;border:1px solid #e8cf8e;border-radius:11px;padding:8px 10px;font-size:13.5px;line-height:1.45}',
    '.tsq-rec b{color:#071d47}',
    '.tsq-rec a{font-weight:800;color:#0768d8;text-decoration:none;white-space:nowrap}',
    '.tsq-answer{background:#d3e5fc;border:1px solid #bfd4ee;border-radius:12px;padding:11px 13px;font-size:14.5px;line-height:1.55;white-space:pre-wrap;margin-bottom:10px;display:none}',
    '.tsq-answer a{display:inline-block;margin:8px 6px 0 0;background:#fff;border:1px solid #bfd4ee;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700;color:#0768d8;text-decoration:none}',
    '.tsq-card{border:1px solid #bfd4ee;border-radius:12px;padding:10px 12px;margin-bottom:8px}',
    '.tsq-tag{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#071d47;background:#d3e5fc;border-radius:5px;padding:2px 6px;margin-bottom:5px}',
    '.tsq-title{display:block;font-weight:700;font-size:15px;color:#071d47;text-decoration:none;margin-bottom:3px}',
    '.tsq-snip{margin:0;color:#26364e;font-size:13.5px;line-height:1.5}',
    '.tsq-local-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#48597a;margin:2px 0 7px}',
    '.tsq-top{border:1.5px solid #071d47;background:#F4F8FF;border-radius:12px;padding:10px 12px;margin-bottom:8px}',
    '.tsq-top .tsq-title{font-size:15.5px}',
    '.tsq-badge{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.05em;color:#fff;background:#c81119;border-radius:5px;padding:2px 6px;margin-left:6px;vertical-align:2px}',
    '.tsq-num{display:inline-block;font-size:10.5px;font-weight:800;color:#071d47;background:#DCE8FA;border-radius:5px;padding:2px 6px;margin-bottom:5px}',
    '.tsq-meta{margin:0;color:#26364e;font-size:13px;line-height:1.5}',
    '.tsq-meta a{font-weight:800;color:#0768d8;text-decoration:none;white-space:nowrap}',
    '.tsq-pager{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:2px 0 10px}',
    '.tsq-pager span{font-size:12.5px;color:#48597a;font-weight:700;margin-right:2px}',
    '.tsq-pg{border:1px solid #A9BEE0;background:#fff;color:#071d47;border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer;font-size:13px}',
    '.tsq-pg.on{background:#071d47;color:#fff;border-color:#071d47}',
    '@media(max-width:760px){.tsq-btn{bottom:88px;right:12px;padding:10px 15px;font-size:13.5px;white-space:nowrap}.tsq-panel{left:12px;right:12px;width:auto;bottom:142px;max-height:min(74dvh,640px)}}',
    '@media(max-width:760px){.tsq-btn.tsq-docked{bottom:calc(80px + env(safe-area-inset-bottom,0px));right:14px}.tsq-panel.tsq-docked{bottom:calc(140px + env(safe-area-inset-bottom,0px));right:12px}}',
  ].join('\n');
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var btn = el('button', 'tsq-btn', 'Turbo Search');
  btn.setAttribute('aria-label', 'Open Turbo AI Powered Search');
  var panel = el('div', 'tsq-panel');
  /* On pages with a bottom action bar (flagship .stickybar / .net
     .os-stickybar), join the single float row above the bar instead of
     stacking over the chat button. The bar may render after this script
     (React), so re-check briefly. */
  var dockTries = 0;
  /* Free-space rule (PT-227 D-5): never sit on a host page's own floating
     button. The .net's native red "Tell Speedy" pill (.os-float-btn) moves
     to bottom:88px at <=640px, directly under this pill's slot, so the two
     landed on top of each other. Measure the host button's real geometry
     and stack this pill 12px above its top whenever they would collide. */
  function stackAboveFloat() {
    /* Stack this pill above whatever it would actually land on.
       Geometry, not guesses (PT-227 D-8/D-12): a candidate counts when
       its rect INTERSECTS the pill's rect — the old right-column-only
       rule skipped wide launchers (a full-width Ask Speedy / Chat bar
       starts left of mid-screen), and on a tablet that left this pill
       sitting on top of the Ask Speedy option. Candidates: the host
       page's own float (.os-float-btn), the Speedy chat button in all
       its forms (.tsw-btn, #speedyBtn), and the bottom bars
       (.stickybar, .os-stickybar). The Speedy panel itself is never a
       candidate — while it is open the D-9 rule hides this pill.
       Capped at 45% of the viewport so nothing can stack it away. */
    var pill = btn.getBoundingClientRect();
    if (!pill.height) return;
    var need = 0;
    var floats = document.querySelectorAll('.os-float-btn, .tsw-btn, #speedyBtn, .stickybar, .os-stickybar');
    for (var i = 0; i < floats.length; i++) {
      var f = floats[i];
      if (f === btn || f === panel) continue;
      var r = f.getBoundingClientRect();
      if (!r.height || !r.width) continue;
      var cs = window.getComputedStyle(f);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (r.right <= pill.left || r.left >= pill.right) continue; // no horizontal overlap
      if (r.bottom <= pill.top || r.top >= pill.bottom) continue; // no vertical overlap
      var n = (window.innerHeight - r.top) + 12;
      if (n > need) need = n;
    }
    if (!need) return;
    var max = Math.round(window.innerHeight * 0.45);
    if (need > max) need = max;
    var cur = parseInt(btn.style.bottom, 10) || (btn.classList.contains('tsq-docked') ? 80 : 96);
    if (need > cur) {
      btn.style.bottom = need + 'px';
      panel.style.bottom = (need + 56) + 'px';
    }
  }
  (function dockCheck() {
    if (document.querySelector('.stickybar, .os-stickybar')) {
      btn.classList.add('tsq-docked');
      panel.classList.add('tsq-docked');
    }
    stackAboveFloat();
    if (dockTries++ < 12) setTimeout(dockCheck, 400);
  })();
  if (window.MutationObserver) {
    var stackDeb = null;
    var stackObs = new MutationObserver(function () {
      if (stackDeb) return;
      stackDeb = setTimeout(function () { stackDeb = null; stackAboveFloat(); }, 300);
    });
    stackObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    setTimeout(function () { stackObs.disconnect(); }, 90000);
  }
  window.addEventListener('orientationchange', function () { setTimeout(stackAboveFloat, 350); });
  var stackWatch = 0;
  var stackTimer = setInterval(function () {
    stackAboveFloat();
    if (++stackWatch >= 20) clearInterval(stackTimer);
  }, 1000);
  window.addEventListener('resize', stackAboveFloat);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Turbo AI Powered Search');

  var head = el('div', 'tsq-head');
  var headTitle = el('b');
  headTitle.appendChild(document.createTextNode('Turbo'));
  var headSpan = el('span', null, ' AI');
  headTitle.appendChild(headSpan);
  headTitle.appendChild(document.createTextNode(' Powered Search'));
  var closeBtn = el('button', 'tsq-close', '×');
  closeBtn.setAttribute('aria-label', 'Close Turbo Search');
  head.appendChild(headTitle);
  head.appendChild(closeBtn);

  var form = el('form', 'tsq-form');
  var input = el('input');
  input.type = 'search';
  input.placeholder = 'Try: dryer not heating';
  input.setAttribute('aria-label', 'Search Top Speed Appliance');
  var goBtn = el('button', 'tsq-go', 'Search');
  goBtn.type = 'submit';
  var askBtn = el('button', 'tsq-ask', 'Ask');
  askBtn.type = 'button';
  form.appendChild(input);
  form.appendChild(goBtn);
  form.appendChild(askBtn);

  var body = el('div', 'tsq-body');
  var status = el('div', 'tsq-status');
  var answer = el('div', 'tsq-answer');
  var recs = el('div', 'tsq-recs');
  var localBox = el('div');
  var results = el('div');
  body.appendChild(status);
  body.appendChild(answer);
  body.appendChild(recs);
  body.appendChild(localBox);
  body.appendChild(results);

  panel.appendChild(head);
  panel.appendChild(form);
  panel.appendChild(body);
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  function renderResults(list) {
    results.textContent = '';
    (list || []).filter(function (r) { return !bannedText((r.title || '') + ' ' + (r.snippet || '')); }).forEach(function (r) {
      var card = el('div', 'tsq-card');
      card.appendChild(el('span', 'tsq-tag', r.type));
      var a = el('a', 'tsq-title', r.title);
      a.href = r.url;
      card.appendChild(a);
      card.appendChild(el('p', 'tsq-snip', r.snippet));
      results.appendChild(card);
    });
  }
  function renderRecs(list) {
    list = scopedRecs(list);
    recs.textContent = '';
    if (!list || !list.length) { recs.style.display = 'none'; return; }
    recs.appendChild(el('div', 'tsq-rec-h', 'Speedy recommends'));
    list.forEach(function (r) {
      var card = el('div', 'tsq-rec');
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
  // One automatic retry behind a timeout: a cold function or a dropped
  // connection on the visitor's network must not dead-end the panel on
  // the first try (PT-227 D-11).
  function fetchJson(url, opts, timeoutMs, retries) {
    function attempt(left) {
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs) : null;
      var o = opts || {};
      if (ctl) o.signal = ctl.signal;
      return fetch(url, o)
        .then(function (res) { return res.json(); })
        .then(function (data) { if (timer) clearTimeout(timer); return data; })
        .catch(function (err) {
          if (timer) clearTimeout(timer);
          if (left > 0) return new Promise(function (res2) { setTimeout(res2, 900); }).then(function () { return attempt(left - 1); });
          throw err;
        });
    }
    return attempt(retries == null ? 1 : retries);
  }
  var myCoords = null;
  var coordsSettled = false;
  var lastQuery = '';
  // Near-me searches may use the visitor's shared location for real
  // distances. It is only requested for near-me wording, the search runs
  // either way after a short wait, and a denial simply falls back to the
  // default service area (the results say which center was used).
  function withCoords(q, cb) {
    if (!/near me|nearby/i.test(q) || !navigator.geolocation) { cb(); return; }
    if (myCoords || coordsSettled) { cb(); return; }
    var done = false;
    var finish = function () { if (!done) { done = true; coordsSettled = true; cb(); } };
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        myCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        finish();
      }, finish, { timeout: 1500, maximumAge: 300000 });
    } catch (e) { finish(); }
    setTimeout(finish, 1700);
  }
  function listingMeta(r) {
    var bits = [];
    if (r.address) bits.push(r.address);
    if (r.distanceMi != null) bits.push(r.distanceMi + ' mi away');
    if (r.phone) bits.push(r.phone);
    return bits.join(' · ');
  }
  function renderLocal(loc, q) {
    localBox.textContent = '';
    if (!loc || !loc.listings || !loc.listings.length) return;
    localBox.appendChild(el('div', 'tsq-local-h', 'Nearby — ' + loc.centerLabel));
    (loc.top || []).forEach(function (r, i) {
      var card = el('div', 'tsq-top');
      card.appendChild(el('span', 'tsq-num', 'Top ' + (i + 1) + ' recommendation'));
      var title = el('span', 'tsq-title', r.name);
      if (r.network) title.appendChild(el('span', 'tsq-badge', 'Top Speed Network'));
      card.appendChild(title);
      var meta = el('p', 'tsq-meta', listingMeta(r));
      if (r.url) {
        meta.appendChild(document.createTextNode(' '));
        var a = el('a', null, (r.action || 'Open') + ' →');
        a.href = r.url;
        meta.appendChild(a);
      }
      card.appendChild(meta);
      localBox.appendChild(card);
    });
    var skip = loc.page === 1 ? (loc.top || []).length : 0;
    loc.listings.slice(skip).forEach(function (r) {
      var card = el('div', 'tsq-card');
      var tagRow = el('div');
      tagRow.appendChild(el('span', 'tsq-tag', 'Listing'));
      if (r.network) tagRow.appendChild(el('span', 'tsq-badge', 'Top Speed Network'));
      card.appendChild(tagRow);
      var a = el('a', 'tsq-title', r.name);
      a.href = r.url;
      card.appendChild(a);
      card.appendChild(el('p', 'tsq-snip', listingMeta(r)));
      localBox.appendChild(card);
    });
    if (loc.pages > 1) {
      var pager = el('div', 'tsq-pager');
      pager.appendChild(el('span', null, 'Page ' + loc.page + ' of ' + loc.pages));
      for (var n = 1; n <= loc.pages; n++) {
        (function (n) {
          var b = el('button', 'tsq-pg' + (n === loc.page ? ' on' : ''), String(n));
          b.type = 'button';
          b.addEventListener('click', function () { doSearch(q, n, true); });
          pager.appendChild(b);
        })(n);
      }
      localBox.appendChild(pager);
    }
  }
  var searchSeq = 0;
  function countLine(data) {
    return data.count ? data.count + ' result' + (data.count === 1 ? '' : 's') : 'No matches — try different words, or call ' + (CLEANOUT ? '954-931-7997' : '(844) 460-7038') + '.';
  }
  function renderFull(data, q) {
    lastQuery = q;
    status.textContent = countLine(data);
    renderRecs(data.recommendations);
    renderLocal(data.local, q);
    renderResults(data.results);
  }
  // Results-first rendering (PT-227 D-17, PT-289): the platform leg
  // answers in about a second and paints immediately; the federated
  // super leg (shop, open web, nearby listings) runs in parallel and
  // re-renders the full merged set when it lands. The panel never
  // blocks on the slowest source, and if the super leg times out the
  // platform results stay standing. Final content and ranking are the
  // super response's, exactly as before — only the wait changes.
  function doSearch(q, page, keepAnswer) {
    if (!q) return;
    if (typeof page === 'boolean') { keepAnswer = page; page = 1; }
    page = page || 1;
    if (!keepAnswer) answer.style.display = 'none';
    status.textContent = 'Searching everything…';
    var seq = ++searchSeq;
    if (page > 1) {
      // Pager taps re-run the federated leg alone, as before — the
      // nearby listings they page through live only in that response.
      withCoords(q, function () {
        var url = API + '/turbo-search/search?sources=super&limit=6&page=' + page + '&audience=' + AUD + '&q=' + encodeURIComponent(q);
        if (myCoords) url += '&lat=' + myCoords.lat + '&lng=' + myCoords.lng;
        fetchJson(url, null, 25000)
          .then(function (data) {
            if (seq !== searchSeq) return;
            if (!data.ok) { status.textContent = 'Search hit a problem — please try again.'; return; }
            renderFull(data, q);
          })
          .catch(function () { if (seq === searchSeq) status.textContent = 'Search hit a problem — please try again.'; });
      });
      return;
    }
    var st = { fastOk: false, fastFailed: false, superOk: false, superSettled: false };
    function superFailed() {
      st.superSettled = true;
      if (st.fastOk) {
        status.textContent = status.textContent.replace(' · still searching the web and nearby…', '');
      } else if (st.fastFailed) {
        status.textContent = 'Search hit a problem — please try again.';
      }
    }
    // Fast leg: platform results, fired at once — no geolocation wait.
    fetchJson(API + '/turbo-search/search?limit=6&page=1&audience=' + AUD + '&q=' + encodeURIComponent(q), null, 12000)
      .then(function (data) {
        if (seq !== searchSeq || st.superOk) return;
        if (!data.ok) {
          st.fastFailed = true;
          if (st.superSettled) status.textContent = 'Search hit a problem — please try again.';
          return;
        }
        st.fastOk = true;
        lastQuery = q;
        status.textContent = countLine(data) + (st.superSettled ? '' : ' · still searching the web and nearby…');
        renderRecs(data.recommendations);
        renderLocal(null, q);
        renderResults(data.results);
      })
      .catch(function () {
        st.fastFailed = true;
        if (seq === searchSeq && st.superSettled && !st.superOk) status.textContent = 'Search hit a problem — please try again.';
      });
    // Full leg: the federated super search, in parallel. No retry —
    // a retry would double the web leg's cost and the visitor's wait;
    // the platform results above already cover the visitor.
    withCoords(q, function () {
      var url = API + '/turbo-search/search?sources=super&limit=6&page=' + page + '&audience=' + AUD + '&q=' + encodeURIComponent(q);
      if (myCoords) url += '&lat=' + myCoords.lat + '&lng=' + myCoords.lng;
      fetchJson(url, null, 20000, 0)
        .then(function (data) {
          if (seq !== searchSeq) return;
          if (!data.ok) { superFailed(); return; }
          st.superOk = true;
          st.superSettled = true;
          renderFull(data, q);
        })
        .catch(function () { if (seq === searchSeq) superFailed(); });
    });
  }
  function doAsk(q) {
    if (!q) return;
    status.textContent = 'Turbo is checking published information…';
    fetchJson(API + '/turbo-search/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: q, audience: AUD }),
    }, 45000)
      .then(function (data) {
        if (!data.ok) { status.textContent = data.error || 'Ask hit a problem — please try again.'; return; }
        status.textContent = '';
        answer.textContent = '';
        answer.appendChild(document.createTextNode(scopedText(data.answer || '')));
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
    panel.classList.toggle('tsq-open');
    if (panel.classList.contains('tsq-open')) input.focus();
  });
  closeBtn.addEventListener('click', function () { panel.classList.remove('tsq-open'); });
  /* P-156 D-160: Escape closes the Turbo Search panel. */
  document.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Escape' || ev.keyCode === 27) && panel.classList.contains('tsq-open')) {
      panel.classList.remove('tsq-open');
      try { btn.focus(); } catch (e) {}
    }
  });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); doSearch(input.value.trim()); });
  askBtn.addEventListener('click', function () { doAsk(input.value.trim()); });
})();
