/* Top Speed Service OS — Dual Sidebar System (PT-878, Ramone 2026-12-29; rev 2 same night)
   LEFT: Speedy Assist — Customer Engagement (red), streaming Super Fly Stream.
   RIGHT: Pepper Assist — Customer Care (blue), streaming Fly Live (Fly TV One).
   Two independent customer-facing navigation systems. On desktop the sidebars sit in
   the page layout: when a sidebar is open the center content MOVES OVER for it (the
   shell menu pill and the Engage Overdrive TV section shift with the page) — nothing
   is covered. On smaller screens each sidebar opens as its own slide-out drawer.
   Every item lands on a real, verified Service OS surface. */
(function () {
  if (window.__tsbDualLoaded) return;
  window.__tsbDualLoaded = true;

  /* Staff / workstation surfaces never carry customer sidebars. */
  var p = location.pathname.replace(/\/+$/, '');
  var STAFF = ['/workstation', '/manager', '/admin', '/book-os', '/facebook-os', '/low-fly',
    '/navigator', '/os-directory', '/service-setters', '/dispatch', '/pepper', '/intake',
    '/management-log', '/payments-settings', '/tech', '/field-pro', '/network-pro'];
  for (var i = 0; i < STAFF.length; i++) {
    if (p === STAFF[i] || p.indexOf(STAFF[i] + '/') === 0) return;
  }

  var IC = {
    tag: '<path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4Z"/><circle cx="7" cy="7" r="1.6"/>',
    coupon: '<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5Z"/><path d="M13 5v2m0 4v2m0 4v2"/>',
    bag: '<path d="M6 7h15l-1.5 9h-12z"/><path d="M6 7l-1-4H2"/><path d="M9 10a3 3 0 0 0 6 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    pin: '<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    gift: '<rect x="3" y="8" width="18" height="4"/><path d="M12 8v13M5 12v9h14v-9M12 8s-4 0-4-2.5C8 4 9.5 3 11 3.5 12.5 4 12 8 12 8Zm0 0s4 0 4-2.5C16 4 14.5 3 13 3.5 11.5 4 12 8 12 8Z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 15.3c2 .6 3.5 2.2 4 4.7"/>',
    userplus: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.7-3.2 3.3-5 6.5-5 1.5 0 2.9.4 4 1.2M19 8v6m3-3h-6"/>',
    download: '<path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5M4 19h16"/>',
    bell: '<path d="M6 9.5a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13.5 6 9.5M10 19a2.2 2.2 0 0 0 4 0"/>',
    mega: '<path d="m3 11 18-6v14L3 13v-2Z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    zap: '<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5Z"/>',
    pulse: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9.5 5 2.5-5 2.5z"/>',
    building: '<rect x="4" y="3" width="16" height="18"/><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2"/>',
    chart: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c1-3.8 4-5.7 7.5-5.7s6.5 1.9 7.5 5.7"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6m-6 4h6"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
    wrench: '<path d="M14.5 6.5a4.2 4.2 0 0 1 5.6-4L17.5 5l2.5 2.5 2.6-2.6a4.2 4.2 0 0 1-5.5 5.6L8 19.6a2 2 0 0 1-2.8 0l-1.4-1.4a2 2 0 0 1 0-2.8Z" transform="scale(0.92) translate(1 1)"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 1 2.5 6M3.5 12H7m-3.5 0V8.5M12 7.5V12l3.5 2"/>',
    shield: '<path d="M12 2.5 5 5v6c0 5 3 8.5 7 10.5 4-2 7-5.5 7-10.5V5Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    box: '<path d="m12 2.5 9 5v9l-9 5-9-5v-9Z"/><path d="M3 7.5l9 5 9-5M12 12.5V22"/>',
    fridge: '<rect x="6" y="2.5" width="12" height="19" rx="1.5"/><path d="M6 10h12M9 6v2m0 6v3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2.5H6.5A2.5 2.5 0 0 0 4 5Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    heart: '<path d="M12 20.5C7 16.5 3 13.3 3 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3.3c0 4-4 7.2-9 11.2Z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z"/>',
    headset: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="2.5" y="13" width="4" height="7" rx="2"/><rect x="17.5" y="13" width="4" height="7" rx="2"/><path d="M19.5 20a3 3 0 0 1-3 2.5h-3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 0 1 12 7.8c1.4 0 2.5 1 2.5 2.2 0 1.7-2.4 2-2.4 3.5M12 17.2v.3"/>',
    claim: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M12 10.5a2.4 2.4 0 1 1 1.7 4.1c-.7.3-1 .8-1 1.7M12 19v.3"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 12l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z"/>'
  };
  function icon(name, color) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || IC.tag) + '</svg>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  var RED = '#ff3b47', BLUE = '#35b6ff';
  var LEFT = {
    side: 'left', brand: 'SPEEDY ASSIST', pill: 'AI powered', color: RED, icon: 'zap',
    headline: 'Discover More. Save More. Earn More.',
    foot1: 'POWERED BY SPEEDY + SUPER FLY STREAM',
    foot2: 'Speedy AI \u2022 Turbo AI \u2022 Infodex \u2022 Top Speed Ad Network',
    groups: [
      { title: 'DISCOVER', items: [
        ['Offers & Deals', 'tag', '/offers'], ['Coupons', 'coupon', '/offers'],
        ['Shopping Marketplace', 'bag', 'https://pepperlists.com'],
        ['Turbo AI Search', 'search', '/turbo-search'], ['Nearby Local', 'pin', '/nearby-local']] },
      { title: 'ENGAGE', items: [
        ['Rewards Center', 'gift', '/refer'], ['Referral Center', 'users', '/appliance-referral'],
        ['Signups & Memberships', 'userplus', '/memberships'], ['Downloads Center', 'download', '/download'],
        ['Notifications', 'bell', '/notifications']] },
      { title: 'ADVERTISING', items: [
        ['Sponsored Ads', 'mega', '/ad-network', 'AD'], ['Super Fly Stream', 'zap', '/super-fly'],
        ['Pulse Stream', 'pulse', '/pulsestream'], ['Advertiser Marketplace', 'building', '/advertiser'],
        ['Campaign Insights', 'chart', '/insights']] }
    ]
  };
  var RIGHT = {
    side: 'right', brand: 'PEPPER ASSIST', pill: 'AI assistant', color: BLUE, icon: 'headset',
    headline: 'Your Service. Your Information. Your Control.',
    foot1: 'POWERED BY PEPPER ASSIST',
    foot2: 'Pepper AI \u2022 Customer CRM \u2022 Book AI \u2022 Service Management',
    groups: [
      { title: 'MY ACCOUNT', items: [
        ['My Profile', 'user', '/account'], ['Customer Dashboard', 'grid', '/account'],
        ['My Documents', 'doc', '/account'], ['Payments & Billing', 'card', '/account']] },
      { title: 'SERVICE CENTER', items: [
        ['Appointments', 'cal', '/account'], ['Technician Tracking', 'pin', '/track'],
        ['Repair Requests', 'wrench', '/book'], ['Service History', 'history', '/account'],
        ['Warranty Center', 'shield', '/account'], ['Parts & Orders', 'box', '/parts']] },
      { title: 'APPLIANCE CARE', items: [
        ['My Appliances', 'fridge', '/account'], ['Maintenance Reminders', 'clock', '/account'],
        ['Care Guides', 'book', '/speedy-video'], ['Maintenance Plans', 'heart', '/memberships']] },
      { title: 'CUSTOMER SUPPORT', items: [
        ['Live Chat', 'chat', '#tsb-live-chat'], ['Contact Support', 'phone', '/contact'],
        ['Help Center', 'help', '/help'], ['Claims & Disputes', 'claim', '/contact']] }
    ]
  };

  var css = ''
    + 'body{transition:padding .28s ease}'
    + '.tsb-rail{position:fixed;top:calc(104px + var(--tsiq-h,0px));bottom:0;width:296px;max-width:88vw;background:#0b0e14;color:#fff;z-index:1250;overflow-y:auto;overscroll-behavior:contain;font-family:inherit;box-shadow:0 0 40px rgba(0,0,0,.5);transition:transform .28s ease;scrollbar-width:thin}'
    + '.tsb-rail.tsb-left{left:0;border-right:1px solid rgba(255,59,71,.35)}'
    + '.tsb-rail.tsb-right{right:0;border-left:1px solid rgba(53,182,255,.35)}'
    + '.tsb-rail.tsb-closed-l{transform:translateX(-105%)}.tsb-rail.tsb-closed-r{transform:translateX(105%)}'
    + '.tsb-inner{padding:18px 16px 22px}'
    + '.tsb-brand{display:flex;align-items:center;gap:10px}'
    + '.tsb-brand .tsb-bicon{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex:none}'
    + '.tsb-brand .tsb-bicon svg{width:22px;height:22px}'
    + '.tsb-brand b{font-size:16.5px;letter-spacing:.05em;line-height:1.1}'
    + '.tsb-pill{margin-left:auto;background:#123d24;color:#3ddc84;font-size:10.5px;font-weight:700;padding:4px 9px;border-radius:999px;white-space:nowrap}'
    + '.tsb-headline{font-size:22px;font-weight:800;line-height:1.22;margin:14px 0 6px}'
    + '.tsb-close{position:absolute;top:12px;right:12px;background:rgba(255,255,255,.08);border:0;color:#fff;width:30px;height:30px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center}'
    + '.tsb-right .tsb-close{right:auto;left:12px}'
    + '.tsb-left .tsb-brand{padding-right:42px}'
    + '.tsb-right .tsb-brand{padding-left:42px}'
    /* stream blocks */
    + '.tsb-stream{margin-top:12px;border-radius:14px;overflow:hidden;background:#060a12}'
    + '.tsb-stream .tsb-sbar{display:flex;align-items:center;gap:7px;padding:8px 11px;font-size:11px;font-weight:800;letter-spacing:.12em;color:#fff}'
    + '.tsb-live{width:8px;height:8px;border-radius:50%;background:#ff3b47;box-shadow:0 0 8px #ff3b47;flex:none}'
    + '.tsb-stream .tsb-sbody{padding:11px 13px 13px}'
    + '.tsb-stream h5{margin:0 0 5px;font-size:16.5px;line-height:1.3;color:#fff}'
    + '.tsb-stream p{margin:0 0 10px;font-size:12.5px;line-height:1.5;color:#a9bdd4}'
    + '.tsb-sbtn{display:inline-block;background:#e5161a;color:#fff;font-weight:800;font-size:12.5px;letter-spacing:.05em;padding:8px 14px;border-radius:9px;text-decoration:none}'
    + '.tsb-stream video{width:100%;display:block;background:#000;aspect-ratio:16/9}'
    + '.tsb-prog{padding:9px 12px 11px}'
    + '.tsb-prog .now{font-size:13.5px;font-weight:700;color:#fff;line-height:1.35}'
    + '.tsb-prog .next{font-size:11.5px;color:#8fa8c4;margin-top:3px}'
    + '.tsb-group{margin-top:18px;border-top:1px solid rgba(255,255,255,.09);padding-top:14px}'
    + '.tsb-group h4{margin:0 0 8px;font-size:12px;letter-spacing:.14em;font-weight:800}'
    + '.tsb-item{display:flex;align-items:center;gap:12px;padding:9px 8px;border-radius:10px;color:#fff;text-decoration:none;font-size:15.5px;font-weight:600}'
    + '.tsb-item:hover{background:rgba(255,255,255,.06)}'
    + '.tsb-item svg{width:21px;height:21px;flex:none}'
    + '.tsb-badge{margin-left:auto;background:#3a2b00;color:#ffd23d;font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:5px;letter-spacing:.08em}'
    + '.tsb-foot{margin-top:20px;border-top:1px solid rgba(255,255,255,.09);padding-top:14px}'
    + '.tsb-foot .f1{font-size:11.5px;font-weight:800;letter-spacing:.1em}'
    + '.tsb-foot .f2{font-size:12px;color:#9fb2c8;margin-top:6px;line-height:1.5}'
    + '.tsb-tab{position:fixed;top:44%;z-index:1245;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:12.5px;letter-spacing:.08em;padding:12px 7px;writing-mode:vertical-rl;box-shadow:0 4px 18px rgba(0,0,0,.45)}'
    + '.tsb-tab.tsb-tab-l{left:0;border-radius:0 10px 10px 0;background:linear-gradient(180deg,#d9232e,#a3121c)}'
    + '.tsb-tab.tsb-tab-r{right:0;top:64%;border-radius:10px 0 0 10px;background:linear-gradient(180deg,#0f7fd4,#0a5da0)}'
    + '.tsb-tab[hidden]{display:none}'
    + 'body.fp-float .tsb-rail{top:calc(118px + var(--tsiq-h,0px))}'
    + '.tsb-backdrop{position:fixed;inset:0;background:rgba(2,6,12,.6);z-index:1240;opacity:0;pointer-events:none;transition:opacity .25s}'
    + '.tsb-backdrop.tsb-on{opacity:1;pointer-events:auto}'
    /* Box layout (desktop, Ramone illustration 2026-12-29 23:09): three boxes fill
       the width under the header — LEFT SIDEBAR box | MAIN SCREEN | RIGHT SIDEBAR box —
       14px outer padding, 12px gaps, Super Fly Stream box styling. The center moves
       over for an open box; nothing is covered and no space is left open. */
    + '@media (min-width:1024px){'
    + '.tsb-rail{bottom:10px;width:300px;border-radius:18px}'
    + '.tsb-rail.tsb-left{left:10px;border:1px solid rgba(255,59,71,.5)}'
    + '.tsb-rail.tsb-right{right:10px;border:1px solid rgba(53,182,255,.5)}'
    + '.tsb-tab.tsb-tab-l{left:10px}'
    + '.tsb-tab.tsb-tab-r{right:10px}'
    + 'html.tsb-push-l body{padding-left:318px}'
    + 'html.tsb-push-r body{padding-right:318px}'
    + 'html.tsb-push-l body.fp-float #fpBar{left:328px!important}'
    + 'html.tsb-push-l #fpDrop{left:328px!important;right:auto!important}'
    + 'html.tsb-push-r #speedy-fab,html.tsb-push-r .speedy-launcher,html.tsb-push-r #speedy-widget-button{right:332px!important}'
    + '}'
    + '@media (max-width:340px){.tsb-headline{font-size:20px}.tsb-item{font-size:14.5px}}';

  function streamHTML(cfg) {
    if (cfg.side === 'left') {
      return '<div class="tsb-stream" style="border:1px solid rgba(255,59,71,.45)">'
        + '<div class="tsb-sbar" style="background:rgba(255,59,71,.14)"><span class="tsb-live"></span>SUPER FLY STREAM</div>'
        + '<div class="tsb-sbody" id="tsb-sfs"><p>Loading the live stream\u2026</p></div></div>'
        + '<div class="tsb-stream" style="border:1px solid rgba(54,184,121,.5);margin-top:12px">'
        + '<div class="tsb-sbar" style="background:rgba(54,184,121,.13)"><span class="tsb-live"></span>NEARBY LOCAL</div>'
        + '<div class="tsb-sbody" id="tsb-nearby"><p>Loading Nearby Local\u2026</p></div></div>';
    }
    return '<div class="tsb-stream" style="border:1px solid rgba(53,182,255,.45)">'
      + '<div class="tsb-sbar" style="background:rgba(53,182,255,.13)"><span class="tsb-live"></span>FLY LIVE \u2022 FLY TV ONE</div>'
      + '<video id="tsb-flyvid" muted autoplay playsinline preload="auto"></video>'
      + '<div class="tsb-prog" id="tsb-flyprog"><div class="now">Loading Fly Live\u2026</div></div></div>';
  }

  function railHTML(cfg) {
    var h = '<div class="tsb-inner"><button class="tsb-close" data-tsb-close="' + cfg.side + '" aria-label="Close ' + cfg.brand + ' sidebar"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>'
      + '<div class="tsb-brand"><span class="tsb-bicon" style="background:' + cfg.color + '22;border:1px solid ' + cfg.color + '55">' + icon(cfg.icon, cfg.color) + '</span><b>' + cfg.brand + '</b><span class="tsb-pill">' + cfg.pill + '</span></div>'
      + '<div class="tsb-headline" style="color:' + cfg.color + '">' + cfg.headline + '</div>'
      + streamHTML(cfg);
    cfg.groups.forEach(function (g) {
      h += '<div class="tsb-group"><h4 style="color:' + cfg.color + '">' + g.title + '</h4>';
      g.items.forEach(function (it) {
        h += '<a class="tsb-item" href="' + it[2] + '">' + icon(it[1], cfg.color) + '<span>' + it[0] + '</span>'
          + (it[3] ? '<span class="tsb-badge">' + it[3] + '</span>' : '') + '</a>';
      });
      h += '</div>';
    });
    h += '<div class="tsb-foot"><div class="f1" style="color:' + cfg.color + '">' + cfg.foot1 + '</div><div class="f2">' + cfg.foot2 + '</div></div></div>';
    return h;
  }

  /* --- Super Fly Stream (left): rotate the live sponsored playlist --- */
  var sfsStarted = false;
  function startSfs() {
    if (sfsStarted) return; sfsStarted = true;
    var box = document.getElementById('tsb-sfs');
    if (!box) return;
    fetch('/api/v1/super-fly/playlist').then(function (r) { return r.json(); }).then(function (j) {
      var ads = (j && j.data && j.data.ads) || [];
      if (!ads.length) { box.innerHTML = '<p>Stream is live \u2014 new sponsored spots loading.</p>'; return; }
      var idx = 0, timer = null;
      function show() {
        var ad = ads[idx % ads.length]; idx++;
        box.innerHTML = '<h5>' + esc(ad.headline) + '</h5><p>' + esc(ad.body) + '</p>'
          + '<a class="tsb-sbtn" href="' + esc(ad.clickUrl || '/book') + '">' + (ad.url ? 'OPEN NEARBY LOCAL' : 'BOOK SERVICE') + '</a>'
          + '<p style="margin:9px 0 0;font-size:10.5px;color:#7e93ad">' + esc(ad.label || 'Sponsored') + ' \u2022 ' + esc(ad.campaign || '') + (ads.length > 1 ? ' \u2022 Next spot in ' + (ad.durationSec || 30) + 's' : '') + '</p>';
        if (ads.length > 1) { clearTimeout(timer); timer = setTimeout(show, (ad.durationSec || 30) * 1000); }
      }
      show();
    }).catch(function () { box.innerHTML = '<p>Stream is live \u2014 new sponsored spots loading.</p>'; });
  }

  /* --- Fly Live (right): play the current Fly TV One program film --- */
  var flyStarted = false;
  var nearbyStarted = false;
  function startNearby() {
    if (nearbyStarted) return; nearbyStarted = true;
    var box = document.getElementById('tsb-nearby');
    if (!box) return;
    var cards = [
      { t: 'Local discovery for South Florida', d: 'Businesses, services and events around you \u2014 the local discovery layer of the Top Speed network.', b: 'EXPLORE NEARBY', u: '/nearby-local' },
      { t: 'Directory categories', d: 'Appliance Repair \u2022 Plumbing \u2022 Electrical \u2022 Cleaning Services \u2022 Locksmith \u2022 Handyman \u2022 Auto Repair \u2022 Roofing \u2022 Pest Control.', b: 'BROWSE CATEGORIES', u: '/nearby-local#categories' },
      { t: '65 cities near you', d: 'Broward \u2022 Palm Beach \u2022 Miami-Dade \u2014 see the local feed for your city.', b: 'VIEW CITIES', u: '/nearby-local#cities' },
      { t: 'The Nearby Local App', d: 'The live local feed in your pocket \u2014 get the Nearby Local app.', b: 'GET THE APP', u: '/nearby-local#app' }
    ];
    var idx = 0;
    function show() {
      var c = cards[idx % cards.length]; idx++;
      box.innerHTML = '<h5>' + esc(c.t) + '</h5><p>' + esc(c.d) + '</p>'
        + '<a class="tsb-sbtn" style="background:#36B879" href="' + esc(c.u) + '">' + esc(c.b) + '</a>'
        + '<p style="margin:9px 0 0;font-size:10.5px;color:#7e93ad">Nearby Local \u2022 Top Speed network</p>';
      setTimeout(show, 12000);
    }
    show();
  }

  function startFly() {
    if (flyStarted) return; flyStarted = true;
    var vid = document.getElementById('tsb-flyvid');
    var prog = document.getElementById('tsb-flyprog');
    if (!vid || !prog) return;
    function loadGuide() {
      fetch('/api/v1/super-fly-tv/guide').then(function (r) { return r.json(); }).then(function (j) {
        var d = (j && j.data) || {};
        var cur = d.program || {};
        var nxt = d.next || {};
        prog.innerHTML = '<div class="now">' + esc(cur.t || 'Fly TV One') + '</div>'
          + (nxt.t ? '<div class="next">Next: ' + esc(nxt.t) + '</div>' : '');
        if (cur.film) {
          var src = '/api/v1/super-fly-tv/film/' + encodeURIComponent(cur.film);
          if (!vid.src || vid.src.indexOf(src) === -1) { vid.src = src; }
          var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {});
        }
      }).catch(function () {
        prog.innerHTML = '<div class="now">Fly TV One</div><div class="next">Stream reconnecting\u2026</div>';
      });
    }
    vid.addEventListener('ended', loadGuide);
    loadGuide();
    setInterval(loadGuide, 5 * 60 * 1000);
  }

  function build() {
    var style = document.createElement('style');
    style.id = 'tsb-dual-css';
    style.textContent = css;
    document.head.appendChild(style);

    var backdrop = document.createElement('div');
    backdrop.className = 'tsb-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);

    [LEFT, RIGHT].forEach(function (cfg) {
      var rail = document.createElement('aside');
      rail.className = 'tsb-rail tsb-' + cfg.side;
      rail.id = 'tsb-' + cfg.side;
      rail.setAttribute('aria-label', cfg.brand + ' sidebar');
      rail.innerHTML = railHTML(cfg);
      document.body.appendChild(rail);

      var tab = document.createElement('button');
      tab.className = 'tsb-tab tsb-tab-' + cfg.side[0];
      tab.id = 'tsb-tab-' + cfg.side;
      tab.textContent = cfg.brand;
      tab.setAttribute('aria-label', 'Open ' + cfg.brand + ' sidebar');
      document.body.appendChild(tab);
    });

    var desk = window.matchMedia('(min-width: 1024px)');
    function isOpen(side) {
      return !document.getElementById('tsb-' + side).classList.contains(side === 'left' ? 'tsb-closed-l' : 'tsb-closed-r');
    }
    function syncPush() {
      var root = document.documentElement;
      if (desk.matches) {
        root.classList.toggle('tsb-push-l', isOpen('left'));
        root.classList.toggle('tsb-push-r', isOpen('right'));
      } else {
        root.classList.remove('tsb-push-l'); root.classList.remove('tsb-push-r');
      }
    }
    function layout() {
      var L = document.getElementById('tsb-left'), R = document.getElementById('tsb-right');
      var tL = document.getElementById('tsb-tab-left'), tR = document.getElementById('tsb-tab-right');
      if (desk.matches) {
        if (!L.dataset.userClosed) { L.classList.remove('tsb-closed-l'); tL.hidden = true; startSfs(); startNearby(); }
        if (!R.dataset.userClosed) { R.classList.remove('tsb-closed-r'); tR.hidden = true; startFly(); }
      } else {
        L.classList.add('tsb-closed-l'); R.classList.add('tsb-closed-r');
        tL.hidden = false; tR.hidden = false;
        backdrop.classList.remove('tsb-on');
      }
      syncPush();
    }
    function open(side) {
      var rail = document.getElementById('tsb-' + side);
      rail.classList.remove(side === 'left' ? 'tsb-closed-l' : 'tsb-closed-r');
      delete rail.dataset.userClosed;
      document.getElementById('tsb-tab-' + side).hidden = true;
      if (side === 'left') { startSfs(); startNearby(); } else startFly();
      if (!desk.matches) backdrop.classList.add('tsb-on');
      syncPush();
    }
    function close(side, byUser) {
      var rail = document.getElementById('tsb-' + side);
      rail.classList.add(side === 'left' ? 'tsb-closed-l' : 'tsb-closed-r');
      if (byUser && desk.matches) rail.dataset.userClosed = '1';
      document.getElementById('tsb-tab-' + side).hidden = false;
      if (!isOpen('left') && !isOpen('right')) backdrop.classList.remove('tsb-on');
      syncPush();
    }
    document.addEventListener('click', function (e) {
      var t = e.target;
      var tab = t.closest ? t.closest('.tsb-tab') : null;
      if (tab) { open(tab.id.replace('tsb-tab-', '')); return; }
      var cl = t.closest ? t.closest('[data-tsb-close]') : null;
      if (cl) { close(cl.getAttribute('data-tsb-close'), true); return; }
      if (t === backdrop) { close('left', false); close('right', false); }
      var item = t.closest ? t.closest('.tsb-item') : null;
      if (item) {
        if (item.getAttribute('href') === '#tsb-live-chat') {
          e.preventDefault();
          close('right', false);
          var launcher = document.querySelector('#speedy-fab, .speedy-launcher, [data-speedy-open], #speedy-widget-button');
          if (launcher) { launcher.click(); } else { location.href = '/speedy'; }
          return;
        }
        if (!desk.matches) { close('left', false); close('right', false); }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close('left', false); close('right', false); }
    });
    if (desk.addEventListener) desk.addEventListener('change', layout);
    layout();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else { build(); }
})();
