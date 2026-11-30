/* Top Speed OS Hub embed — renders the full OS directory into any [data-os-hub] element.
   One source of truth for every workstation + hub surface. Prefix: osh- */
(function () {
  'use strict';
  var GROUPS = [
    ['Command & Dispatch', [
      ['Service OS — ApplianceMan', 'https://topspeedserviceos.com/applianceman', 'The manager workstation — platform links, approvals and controls in one place.'],
      ['Book OS + Service Book 2.0', 'https://topspeedserviceos.com/book-os', 'Every booking, and the live service book behind it.'],
      ['Service Setters — Dispatch', 'https://topspeedserviceos.com/service-setters-dispatch', 'The dispatch heart for Company Tech and Network Tech.'],
      ['Dispatch Dashboard', 'https://topspeedserviceos.com/dispatch-dashboard', 'The board: today\u2019s jobs, techs and stages at a glance.'],
      ['Remote Manager', 'https://topspeedserviceos.com/manager', 'Run the day from anywhere — jobs, people and approvals.'],
      ['Oversight', 'https://topspeedserviceos.com/oversight', 'Network-wide oversight, audit and session records.'],
      ['Turbo Boss', 'https://topspeedserviceos.com/turbo-boss', 'The owner\u2019s command view across the whole ecosystem.'],
      ['Pepper Console', 'https://topspeedserviceos.com/pepper', 'Pepper\u2019s operations console — systems, tasks and reports.'],
      ['CRM', 'https://topspeedserviceos.com/crm', 'The customer system of record.']
    ]],
    ['Money, Parts & Property', [
      ['Finance OS', 'https://topspeedserviceos.com/finance', 'Money in, money out — invoices, payments and the books.'],
      ['Sales OS', 'https://topspeedserviceos.com/sales-os', 'The shop and its orders.'],
      ['Parts OS — SpeedStock Pro', 'https://topspeedserviceos.com/parts', 'The OEM parts catalog and ordering.'],
      ['Office OS', 'https://top-speed-office-os.vercel.app', 'The office suite — workstations, printers and the daily setup.'],
      ['Equipment OS', 'https://top-speed-equipment-os.vercel.app', 'Company equipment, tracked and assigned.'],
      ['Turbo Vault — Owner Only', 'https://turbo-vault.vercel.app', 'The owner\u2019s vault. Master sign-in and authenticator required.']
    ]],
    ['Growth', [
      ['Marketing OS', 'https://topspeedserviceos.com/marketing-os', 'Campaigns, content and the marketing flywheel.'],
      ['Local OS', 'https://topspeedserviceos.com/local', 'Listings, the reviews engine and the local flywheel.'],
      ['Ads OS', 'https://topspeedserviceos.com/ads', 'The ad library and placements across customer surfaces.'],
      ['Ad Studio', 'https://topspeedserviceos.com/ad-studio', 'Build and compose ad creatives.'],
      ['Media OS', 'https://topspeedserviceos.com/media', 'Social media and the video library.'],
      ['Overdrive TV', 'https://overdrive-tv.vercel.app', 'Top Speed\u2019s streaming channel.']
    ]],
    ['Platforms & Tools', [
      ['Gaming OS — Speedy AI Games', 'https://speedy-ai-games.vercel.app', 'Speedy\u2019s game arcade.'],
      ['Academy', 'https://topspeedserviceos.com/academy', 'Training and certifications.'],
      ['Turbo AI Powered Search', 'https://turbo-ai-powered-search.vercel.app', 'Ask for anything — services, answers and parts.'],
      ['PepperLists', 'https://www.pepperlists.com', 'The marketplace — list it, sell it.'],
      ['Link Center', 'https://topspeedserviceos.com/links', 'Every public door and alias in one list.'],
      ['Help Center', 'https://topspeedserviceos.com/help', 'Guides and answers for customers and staff.'],
      ['Enterprise', 'https://topspeedserviceos.com/enterprise', 'The divisions and apps of the whole ecosystem.']
    ]]
  ];
  var CSS = '.osh{font-family:Barlow,system-ui,sans-serif;color:#12233F}'
    + '.osh-h{font-family:Archivo,Barlow,sans-serif;color:#0C1B33;font-size:22px;margin:0 0 4px}'
    + '.osh-sub{color:#43536B;font-size:14.5px;margin:0 0 16px}'
    + '.osh-g{font-family:Archivo,Barlow,sans-serif;color:#0C1B33;font-size:17px;margin:20px 0 10px}'
    + '.osh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}'
    + '.osh-card{background:#fff;border:1px solid #C9D6EE;border-radius:12px;padding:14px}'
    + '.osh-card h4{font-family:Archivo,Barlow,sans-serif;color:#0A265C;font-size:16px;margin:0 0 5px}'
    + '.osh-card p{color:#43536B;font-size:13.5px;line-height:1.45;margin:0 0 10px}'
    + '.osh-btn{display:inline-block;background:#0A265C;color:#fff;border-radius:999px;padding:8px 16px;font-weight:700;font-size:13.5px;text-decoration:none}';
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function render(host) {
    var root = el('div', 'osh');
    root.appendChild(el('h3', 'osh-h', 'OS Hub — every operating system in one place'));
    root.appendChild(el('p', 'osh-sub', 'All 28 platforms of the Top Speed ecosystem. Staff systems open at their own sign-in.'));
    GROUPS.forEach(function (g) {
      root.appendChild(el('h4', 'osh-g', g[0]));
      var grid = el('div', 'osh-grid');
      g[1].forEach(function (it) {
        var card = el('div', 'osh-card');
        card.appendChild(el('h4', null, it[0]));
        card.appendChild(el('p', null, it[2]));
        var a = el('a', 'osh-btn', 'Open');
        a.href = it[1];
        card.appendChild(a);
        grid.appendChild(card);
      });
      root.appendChild(grid);
    });
    host.appendChild(root);
  }
  function init() {
    if (!document.getElementById('osh-css')) {
      var s = document.createElement('style');
      s.id = 'osh-css';
      s.textContent = CSS;
      document.head.appendChild(s);
    }
    var hosts = document.querySelectorAll('[data-os-hub]');
    for (var i = 0; i < hosts.length; i++) {
      if (!hosts[i].hasAttribute('data-osh-done')) {
        hosts[i].setAttribute('data-osh-done', '1');
        render(hosts[i]);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
