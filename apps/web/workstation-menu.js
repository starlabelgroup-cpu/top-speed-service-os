/*
 * Workstation Menu — shared staff navigation embed (Owner directive
 * 2026-12-19, PT-719: "Add workstation menu in every workstation
 * consoles"). One script tag adds a Workstation button + console
 * directory to a workstation console page.
 *
 * Staff-only by construction: it renders NOTHING unless a staff
 * session exists on this device (localStorage tsos_token or the
 * tsos_sessions_v1 session vault). Signed out, workstation pages keep
 * showing only the customer front door, exactly as the Owner requires.
 * Every console behind a link keeps its own server-side gate — this
 * menu is navigation only, never access.
 */
(function () {
  if (window.__tsWorkstationMenu) return;
  window.__tsWorkstationMenu = true;

  function hasStaffSession() {
    try {
      if (localStorage.getItem('tsos_token')) return true;
      var raw = localStorage.getItem('tsos_sessions_v1');
      if (raw) {
        var vault = JSON.parse(raw);
        var list = Array.isArray(vault) ? vault : Object.values(vault || {});
        for (var i = 0; i < list.length; i++) {
          var s = list[i];
          if (s && (s.token || s.accessToken || s.jwt)) return true;
          if (s && s.session && (s.session.token || s.session.accessToken)) return true;
        }
      }
    } catch (e) { /* storage unavailable — stay hidden */ }
    return false;
  }

  var GROUPS = [
    ['Command', [
      ['Appliance Manager', '/applianceman'],
      ['System Navigator', '/navigator'],
      ['Appliance Master', '/appliance-master'],
      ['Pepper', '/pepper'],
      ['Management Oversight', '/oversight'],
      ['Turbo Boss', '/turbo-boss'],
      ['Remote Manager', '/manager'],
      ['Workstation X', '/workstation-x'],
      ['Pepper Tasks', '/pepper-tasks'],
      ['Speedy Task', '/speedy-task'],
      ['Pepper Intelligence System', '/pepper-tasks'],
      ['Approval Log', '/approval-log'],
      ['Management Verification Log', '/management-log'],
      ['OS Directory', '/os-directory'],
      ['OS Updates', '/os-updates']
    ]],
    ['Dispatch & Service', [
      ['Book OS', '/book-os'],
      ['Biz Alerts', '/biz-alerts'],
      ['Book Alerts', '/book-alerts'],
      ['BookPOS', '/bookpos'],
      ['Dispatch Dash', '/dispatch-dashboard'],
      ['Setters Dash', '/service-setters-dispatch'],
      ['CRM 360', '/crm'],
      ['Call Center', '/call-center'],
      ['Lead Center', '/lead-center'],
      ['Communications', '/communications'],
      ['Chats', '/chats'],
      ['Notifications', '/notifications'],
      ['Track Console', '/track-console'],
      ['Pro Booking', '/pro-booking'],
      ['Customer Recovery', '/recovery'],
      ['Link Center', '/link-center'],
      ['Parts Supply OS', '/parts'],
      ['Pro Tech', '/pro-tech'],
      ['Top Speed Centers', '/centers']
    ]],
    ['Marketing & Ads', [
      ['Marketing OS', '/marketing-os'],
      ['Flyer Search — Fly Book', '/fly-book'],
      ['Fly Ecosystem', '/fly-ecosystem'],
      ['Ad Spend AI', '/ad-spend-ai'],
      ['Pepper Print Agent', '/pepper-print'],
      ['Ad Visuals Library', '/ad-visuals'],
      ['Ads Super System', '/ads-super-system'],
      ['Ad Network', '/ad-network'],
      ['Ad Studio', '/ad-studio'],
      ['Ad Updates OS', '/ad-updates-os'],
      ['AdStream OS', '/adstream-os'],
      ['Super Ads OS', '/super-ads'],
      ['FlyStream OS', '/flystream-os'],
      ['Facebook OS', '/facebook-os'],
      ['Insights', '/insights'],
      ['Flywheel', '/flywheel'],
      ['Media OS', '/media'],
      ['Media Kit', '/media-kit'],
      ['Publish Center', '/publish-center'],
      ['Speed Local', '/speed-local'],
      ['Top Speed Local', '/local'],
      ['Campaigns', '/campaigns'],
      ['Two-Way Marketing', '/two-way-marketing'],
      ['MegaMap Reviews', '/megamap-reviews'],
      ['Speed Reviews', '/speed-reviews'],
      ['Top Reviews Console', '/top-reviews-console'],
      ['Traffic Truth', '/traffic-truth'],
      ['SEO Command', '/seo-command'],
      ['Speed IndexNow', '/speed-indexnow']
    ]],
    ['Systems, AI & Admin', [
      ['AI Search Manager', '/ai-search-manager'],
      ['Turbo AI — Discovery', '/turbofind'],
      ['AI Calendar', '/ai-calendar'],
      ['Interconnect', '/interconnect'],
      ['Interconnect OS', '/interconnect-os'],
      ['Innovation OS', '/innovation-os'],
      ['Integrations Hub', '/integrations'],
      ['Wave Platform', '/wave-platform'],
      ['Wave Growth', '/wave-growth'],
      ['Nearby', '/nearby'],
      ['Top Connect', '/top-connect'],
      ['Web Apps', '/web-apps'],
      ['PulseStream', '/pulsestream'],
      ['Speed Print', '/speed-print'],
      ['Partner Network', '/partner-network'],
      ['Jobs OS', '/jobs-os'],
      ['Finance OS', '/finance'],
      ['Sales OS', '/sales-os'],
      ['Training Academy', '/academy'],
      ['Admin', '/admin'],
      ['Work Time Access', '/work-time-access']
    ]]
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var built = false;
  function build() {
    if (built) return;
    built = true;
    var style = el('style');
    style.textContent = [
      '.tswm-btn{position:fixed;top:74px;right:14px;z-index:99990;display:flex;align-items:center;gap:8px;',
      'background:#0b1f3a;color:#fff;border:1px solid #c8111a;border-radius:999px;padding:9px 16px;',
      'font:600 14px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer;',
      'box-shadow:0 6px 22px rgba(2,12,30,.35)}',
      '.tswm-btn:hover{background:#12305c}',
      '.tswm-btn svg{flex:0 0 auto}',
      '.tswm-scrim{position:fixed;inset:0;z-index:99991;background:rgba(3,10,24,.45);display:none}',
      '.tswm-panel{position:fixed;top:0;right:0;bottom:0;z-index:99992;width:min(348px,92vw);',
      'background:#0b1f3a;color:#eef3fa;display:none;flex-direction:column;',
      'font:400 15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
      'box-shadow:-14px 0 40px rgba(2,12,30,.45)}',
      '.tswm-panel.open,.tswm-scrim.open{display:flex}',
      '.tswm-scrim.open{display:block}',
      '.tswm-head{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 10px}',
      '.tswm-title{font-size:19px;font-weight:800;letter-spacing:.02em}',
      '.tswm-title em{font-style:normal;color:#ff5a4e}',
      '.tswm-close{background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:2px 6px}',
      '.tswm-search{margin:0 18px 8px;padding:10px 12px;border-radius:10px;border:1px solid #33507c;',
      'background:#0e2a4f;color:#fff;font-size:15px;width:calc(100% - 36px);box-sizing:border-box}',
      '.tswm-body{overflow-y:auto;padding:2px 10px 22px}',
      '.tswm-group{margin:14px 8px 6px;font-size:12px;font-weight:800;letter-spacing:.14em;',
      'text-transform:uppercase;color:#8fb4e8}',
      '.tswm-link{display:block;padding:10px 12px;border-radius:10px;color:#eef3fa;text-decoration:none;font-weight:600}',
      '.tswm-link:hover{background:#14335f}',
      '.tswm-link.current{background:#c8111a;color:#fff}',
      '.tswm-foot{padding:10px 18px 16px;font-size:12px;color:#8fb4e8;border-top:1px solid #1d3a63}'
    ].join('');
    document.head.appendChild(style);

    var btn = el('button', 'tswm-btn');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open the workstation menu');
    var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('width', '16'); icon.setAttribute('height', '16');
    icon.setAttribute('viewBox', '0 0 16 16'); icon.setAttribute('aria-hidden', 'true');
    var rects = [[0, 0], [9, 0], [0, 9], [9, 9]];
    for (var r = 0; r < rects.length; r++) {
      var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', rects[r][0]); rect.setAttribute('y', rects[r][1]);
      rect.setAttribute('width', '7'); rect.setAttribute('height', '7');
      rect.setAttribute('rx', '1.6'); rect.setAttribute('fill', '#ff5a4e');
      icon.appendChild(rect);
    }
    btn.appendChild(icon);
    btn.appendChild(document.createTextNode('Workstation'));

    var scrim = el('div', 'tswm-scrim');
    var panel = el('aside', 'tswm-panel');
    panel.setAttribute('aria-label', 'Workstation menu');
    var head = el('div', 'tswm-head');
    var title = el('div', 'tswm-title');
    title.appendChild(document.createTextNode('Top Speed '));
    var em = el('em', null, 'Workstation');
    title.appendChild(em);
    var close = el('button', 'tswm-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close the workstation menu');
    head.appendChild(title); head.appendChild(close);
    var search = el('input', 'tswm-search');
    search.type = 'search';
    search.placeholder = 'Find a console…';
    search.setAttribute('aria-label', 'Find a workstation console');
    var body = el('div', 'tswm-body');
    var here = window.location.pathname.replace(/\/+$/, '') || '/';
    var linkRefs = [];
    GROUPS.forEach(function (g) {
      var gh = el('div', 'tswm-group', g[0]);
      gh.dataset.group = g[0];
      body.appendChild(gh);
      g[1].forEach(function (item) {
        var a = el('a', 'tswm-link', item[0]);
        a.href = item[1];
        if (here === item[1]) a.classList.add('current');
        body.appendChild(a);
        linkRefs.push({ a: a, gh: gh, text: item[0].toLowerCase() });
      });
    });
    var foot = el('div', 'tswm-foot', 'Staff only — every console keeps its own sign-in gate.');
    panel.appendChild(head); panel.appendChild(search); panel.appendChild(body); panel.appendChild(foot);

    function setOpen(open) {
      panel.classList.toggle('open', open);
      scrim.classList.toggle('open', open);
      if (open) { try { search.focus(); } catch (e) {} }
    }
    btn.addEventListener('click', function () { setOpen(true); });
    close.addEventListener('click', function () { setOpen(false); });
    scrim.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var groupHas = {};
      linkRefs.forEach(function (r) {
        var show = !q || r.text.indexOf(q) !== -1;
        r.a.style.display = show ? '' : 'none';
        if (show) groupHas[r.gh.dataset.group] = true;
      });
      linkRefs.forEach(function (r) {
        r.gh.style.display = groupHas[r.gh.dataset.group] ? '' : 'none';
      });
    });

    document.body.appendChild(btn);
    document.body.appendChild(scrim);
    document.body.appendChild(panel);
  }

  function tryBuild() {
    if (!hasStaffSession()) return false;
    if (document.body) { build(); return true; }
    return false;
  }
  if (!tryBuild()) {
    // A sign-in may complete in-page (or the body was not ready yet):
    // re-check briefly, then stay invisible for signed-out visitors.
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (tryBuild() || tries >= 10) clearInterval(timer);
    }, 1500);
    document.addEventListener('DOMContentLoaded', tryBuild);
  }
})();
