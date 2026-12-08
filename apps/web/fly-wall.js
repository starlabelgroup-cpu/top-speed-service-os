/* FlyWall publisher embed — Speed Flyers Network (FLY), PT-375.
   Built, NOT placed on any live page. A publisher page includes:
   <script src="https://topspeedserviceos.com/fly-wall.js" data-placement="KEY" data-market="Lauderhill"></script>
   It asks the FLY serve endpoint for one sponsored delivery, renders a card
   after the script tag, records the signed impression, and on click records
   the click then navigates to the creative landing. If nothing is serving,
   it renders nothing. Campaign data is rendered with textContent only. */
(function () {
  var API = 'https://top-speed-service-os.vercel.app/api/v1';
  var SITE = 'https://topspeedserviceos.com';

  var tag = document.currentScript;
  if (!tag) {
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].src && scripts[i].src.indexOf('fly-wall.js') >= 0) { tag = scripts[i]; break; }
    }
  }
  if (!tag) return;

  var placementKey = tag.getAttribute('data-placement') || '';
  var market = tag.getAttribute('data-market') || '';
  if (!placementKey) return;

  function post(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json(); }).then(function (j) { return j && j.data ? j.data : j; });
  }

  post('/fly/serve', { placementKey: placementKey, market: market }).then(function (d) {
    if (!d || d.empty) return;
    var creative = d.creative || {};

    var card = document.createElement('div');
    card.setAttribute('style', 'border:1px solid #d8b13a;border-radius:12px;padding:14px 16px;max-width:420px;font-family:system-ui,sans-serif;background:#0B1B33;color:#F5F7FB;cursor:pointer;margin:12px 0;');

    var label = document.createElement('div');
    label.textContent = d.label || 'Sponsored';
    label.setAttribute('style', 'font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#F5B942;font-weight:700;');
    card.appendChild(label);

    var headline = document.createElement('div');
    headline.textContent = creative.headline || d.title || '';
    headline.setAttribute('style', 'font-size:17px;font-weight:700;margin:4px 0;');
    card.appendChild(headline);

    var adv = document.createElement('div');
    adv.textContent = creative.advertiser ? ('By ' + creative.advertiser) : '';
    adv.setAttribute('style', 'font-size:13px;color:#9DB4D0;');
    card.appendChild(adv);

    if (d.simulation) {
      var sim = document.createElement('div');
      sim.textContent = 'Simulation — nonbillable';
      sim.setAttribute('style', 'display:inline-block;margin-top:8px;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:700;border:1px solid #F5B942;color:#F5B942;');
      card.appendChild(sim);
    }

    card.addEventListener('click', function () {
      post('/fly/click', { campaignId: d.campaignId, nonce: d.nonce, token: d.token }).catch(function () {}).then(function () {
        var landing = creative.landing || '';
        if (!landing) return;
        if (landing.charAt(0) === '/') landing = SITE + landing;
        window.location.href = landing;
      });
    });

    if (tag.parentNode) tag.parentNode.insertBefore(card, tag.nextSibling);

    post('/fly/impression', { campaignId: d.campaignId, nonce: d.nonce, token: d.token }).catch(function () {});
  }).catch(function () { /* serving unavailable — render nothing */ });
})();
