/* Top Speed Intelligence 360 — flagship consent manager + SDK loader
   (PT-401 follow-through; Owner approval 2026-12-08 22:50 EST).

   The flagship property (TS-WEB-001) runs the Intelligence HQ
   browser SDK under the package's consent contract, enforced here
   on the client exactly as the server enforces it:

   - Nothing loads and nothing is sent before the visitor gives
     affirmative analytics consent. Declining stores the choice and
     the SDK is never even fetched.
   - The choice is asked ONCE: a slim in-flow bar at the top of the
     page (never a floating pill, never an overlay). Once answered,
     it does not appear again on any page.
   - Granted: the SDK loads from the platform API, consent(true) is
     recorded for the session, and a single page.viewed event is
     sent per page load. The session id is held in sessionStorage
     (per tab, gone when the tab closes) so consent and withdrawal
     act on the SAME session across page loads — matching the SDK's
     in-memory per-page session as closely as a multi-page site can.
   - Withdrawal: every page footer carries an "Analytics consent"
     link that re-opens the bar. Choosing Decline there after a
     grant calls consent(false), which makes the server delete that
     session's anonymous events, and clears the local session.
   - Events carry only the typed fields the page itself knows: the
     city from a /locations/<city>/ path, the appliance from a
     service-page path, and the channel class from the referrer.
     Never raw search terms, never form data, never the full URL. */
(function () {
  if (window.TSOSIntelligenceConsent) return;

  var ENDPOINT = 'https://top-speed-service-os.vercel.app/api/v1';
  /* Property parameterisation (fleet wiring, Owner approval
     2026-12-08 22:59 EST): a satellite page may set
     window.TSOS_IQ_PROPERTY before this file loads to run the same
     consent contract under its own Intelligence HQ property. The
     flagship sets nothing and keeps TS-WEB-001 with its original
     storage keys, so existing visitors' choices are untouched;
     other properties derive their own keys from the property id. */
  var PROPERTY = window.TSOS_IQ_PROPERTY || 'TS-WEB-001';
  var KEY_SLUG = PROPERTY.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var CHOICE_KEY = PROPERTY === 'TS-WEB-001' ? 'tsos_intelligence_consent' : 'tsiq_' + KEY_SLUG + '_consent';
  var SESSION_KEY = PROPERTY === 'TS-WEB-001' ? 'tsos_intelligence_session' : 'tsiq_' + KEY_SLUG + '_session';

  var APPLIANCES = {
    'refrigerator-repair': 'refrigerator',
    'washer-repair': 'washer',
    'dryer-repair': 'dryer',
    'dishwasher-repair': 'dishwasher',
    'oven-stove-repair': 'oven',
    'oven-range-repair': 'oven',
  };
  /* Service-directory slugs whose NEXT segment is a city slug
     (the .net registry routes: /appliance-repair/<city>/ …). */
  var CITY_SERVICES = {
    'appliance-repair': 1,
    'home-appliance-repair': 1,
    'commercial-appliance-repair': 1,
    'appliance-installation': 1,
    'appliance-delivery': 1,
    'dryer-vent-cleaning': 1,
  };

  function titleCaseSlug(slug) {
    return String(slug || '').split('-').map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(' ');
  }

  var sdkPromise = null;
  var barEl = null;
  var barObserver = null; /* P-130 D-104: keep --tsiq-h measured live */

  function getChoice() {
    try { return window.localStorage.getItem(CHOICE_KEY); } catch (e) { return null; }
  }
  function setChoice(value) {
    try { window.localStorage.setItem(CHOICE_KEY, value); } catch (e) { /* private mode: ask again next visit */ }
  }
  function getSession() {
    try { return window.sessionStorage.getItem(SESSION_KEY); } catch (e) { return null; }
  }
  function setSession(value) {
    try {
      if (value) window.sessionStorage.setItem(SESSION_KEY, value);
      else window.sessionStorage.removeItem(SESSION_KEY);
    } catch (e) { /* best-effort */ }
  }

  function loadSdk() {
    if (!sdkPromise) {
      sdkPromise = import(ENDPOINT + '/intelligence-hq/sdk.js').then(function (mod) {
        var sdk = new mod.TopSpeedIntelligence({ endpoint: ENDPOINT, property: PROPERTY });
        var held = getSession();
        if (held) sdk.session = held;
        return sdk;
      });
    }
    return sdkPromise;
  }

  function pageFields() {
    var fields = {};
    var parts = String(window.location.pathname || '').split('/').filter(function (s) { return s.length > 0; });
    if (parts.length > 0 && APPLIANCES[parts[0]]) fields.appliance = APPLIANCES[parts[0]];
    /* /services/<service>/ shape (topspeedrepairs.com). */
    if (parts.length > 1 && parts[0] === 'services' && APPLIANCES[parts[1]]) fields.appliance = APPLIANCES[parts[1]];
    if (parts.length > 1 && parts[0] === 'locations') {
      var city = titleCaseSlug(parts[1]);
      if (city) fields.city = city;
    }
    /* /<service>/<city>/ shape (topspeedappliance.net registry). */
    if (!fields.city && parts.length > 1 && CITY_SERVICES[parts[0]]) {
      var registryCity = titleCaseSlug(parts[1]);
      if (registryCity) fields.city = registryCity;
    }
    var ref = String(document.referrer || '');
    if (!ref) fields.channel = 'direct';
    else if (/google\.|bing\.|duckduckgo\.|yahoo\./.test(ref)) fields.channel = 'organic search';
    else if (/facebook\.|instagram\.|threads\./.test(ref)) fields.channel = 'social';
    else fields.channel = 'referral';
    return fields;
  }

  function grantAndTrack() {
    return loadSdk().then(function (sdk) {
      return sdk.consent(true).then(function () {
        setSession(sdk.session);
        return sdk.track('page.viewed', pageFields());
      });
    }).catch(function () { /* analytics must never break a page */ });
  }

  function withdraw() {
    return loadSdk().then(function (sdk) {
      if (!sdk.session) { setSession(null); return null; }
      return sdk.consent(false).then(function () { setSession(null); });
    }).catch(function () { /* best-effort: the local choice is already stored */ });
  }

  function removeBar() {
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    barEl = null;
    /* P-109 D-81: release the reserved top space. */
    if (document.body) document.body.style.paddingTop = '';
    /* P-130 D-104c: sticky headers offset by --tsiq-h; clear it. */
    document.documentElement.style.removeProperty('--tsiq-h');
    if (barObserver) { barObserver.disconnect(); barObserver = null; }
  }
  function reserveTop() {
    /* P-109 D-81: fixed overlay must not clip the header logo -
       reserve exactly the bar's measured height while it shows. */
    if (barEl && document.body) {
      document.body.style.paddingTop = barEl.offsetHeight + 'px';
      /* P-130 D-104c: publish the bar height so sticky headers sit
         fully below the fixed consent bar on scroll instead of
         sliding under it and cropping the banner/header line. */
      document.documentElement.style.setProperty('--tsiq-h', barEl.offsetHeight + 'px');
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function ensureStyle() {
    if (document.getElementById('tsiq-style')) return;
    var style = document.createElement('style');
    style.id = 'tsiq-style';
    style.textContent = [
      '.tsiq-bar{position:fixed;top:0;left:0;right:0;z-index:99994;background:#060D1D;color:#F5F7FB;font:14px/1.45 inherit;padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;border-bottom:2px solid #E94E5C;box-shadow:0 12px 32px rgba(2,8,23,.45)}',
      '.tsiq-bar p{margin:0;flex:1 1 260px}',
      '.tsiq-btn{cursor:pointer;border-radius:6px;padding:7px 16px;font:600 14px inherit}',
      '.tsiq-accept{background:#E94E5C;border:1px solid #E94E5C;color:#FFFFFF}',
      '.tsiq-decline{background:transparent;border:1px solid rgba(245,247,251,.45);color:#F5F7FB}',
      '.tsiq-footlink{display:inline-block;margin-top:10px;font-size:13px;color:inherit;text-decoration:underline;cursor:pointer}',
      '.tsiq-footwrap{white-space:nowrap}',
    ].join('');
    document.head.appendChild(style);
  }

  function showBar() {
    if (barEl) return;
    ensureStyle();
    barEl = el('div', 'tsiq-bar');
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Analytics consent');
    barEl.appendChild(el('p', null,
      'We use first-party analytics to see which pages help customers book — only with your OK. No advertising trackers, and nothing is collected if you decline.'));
    var accept = el('button', 'tsiq-btn tsiq-accept', 'Accept');
    accept.type = 'button';
    accept.addEventListener('click', function () {
      setChoice('granted');
      removeBar();
      grantAndTrack();
    });
    var decline = el('button', 'tsiq-btn tsiq-decline', 'Decline');
    decline.type = 'button';
    decline.addEventListener('click', function () {
      var wasGranted = getChoice() === 'granted';
      setChoice('denied');
      removeBar();
      if (wasGranted) withdraw();
    });
    barEl.appendChild(accept);
    barEl.appendChild(decline);
    if (document.body) document.body.insertBefore(barEl, document.body.firstChild);
    reserveTop();
    window.addEventListener('resize', reserveTop);
    /* P-130 D-104: the bar can re-wrap after fonts load or the viewport
       settles; a one-time measurement left --tsiq-h stale and scrolled
       text ghosted through the slit under the bar. Re-measure live. */
    if (window.ResizeObserver && barEl) {
      barObserver = new ResizeObserver(reserveTop);
      barObserver.observe(barEl);
    }
    if (window.requestAnimationFrame) window.requestAnimationFrame(reserveTop);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveTop);
  }

  function addFooterLink() {
    var host = document.querySelector('footer') || document.body;
    if (!host || host.querySelector('.tsiq-footlink')) return;
    ensureStyle();
    var link = el('a', 'tsiq-footlink', 'Analytics consent');
    link.href = '#';
    link.addEventListener('click', function (ev) {
      ev.preventDefault();
      showBar();
      if (barEl) barEl.scrollIntoView();
    });
    var wrap = el('span', 'tsiq-footwrap', '');
    wrap.appendChild(el('span', 'tsiq-footsep', ' \u00b7 '));
    wrap.appendChild(link);
    host.appendChild(wrap);
  }

  window.TSOSIntelligenceConsent = {
    /* Re-open the consent bar (the footer link calls this too). */
    manage: showBar,
    /* The stored choice: 'granted', 'denied', or null when unasked. */
    choice: getChoice,
  };

  addFooterLink();
  var choice = getChoice();
  if (choice === 'granted') grantAndTrack();
  else if (choice !== 'denied') showBar();
})();
