/* Top Speed Ads — first-touch attribution capture (2026-11-17).
   When a visitor lands from an ad, the landing URL carries the
   campaign's fingerprints: utm_source / utm_medium / utm_campaign
   and the platform click ID (Google gclid, Meta fbclid, Microsoft
   msclkid). This script reads them ONCE — the first touch inside a
   30-day window wins and later plain visits never overwrite it —
   stores them in localStorage, and booking forms attach them
   (invisibly, optionally) to the booking submission, so Ad Studio
   can count which ads produced which bookings.

   Nothing here is required for booking: with no stored attribution,
   attach() is a no-op and every form behaves exactly as before.
   No fingerprinting, no cross-site tracking — only the parameters
   the ad platforms themselves put in the landing URL. */
(function () {
  if (window.TSOSAttribution) return;
  var KEY = 'tsos_attribution';
  var MAX_AGE = 30 * 24 * 60 * 60 * 1000;
  var PARAMS = [
    ['utm_source', 'utmSource'],
    ['utm_medium', 'utmMedium'],
    ['utm_campaign', 'utmCampaign'],
    ['utm_term', 'utmTerm'],
    ['utm_content', 'utmContent'],
    ['gclid', 'gclid'],
    ['gbraid', 'gbraid'],
    ['wbraid', 'wbraid'],
    ['fbclid', 'fbclid'],
    ['msclkid', 'msclkid'],
  ];
  var KEYS = ['page', 'utmSource', 'utmMedium', 'utmCampaign', 'utmTerm', 'utmContent', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'adService', 'adId', 'adToken'];

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function capture() {
    var params;
    try { params = new URLSearchParams(window.location.search || ''); } catch (e) { return; }
    var found = {};
    var any = false;
    for (var i = 0; i < PARAMS.length; i += 1) {
      var v = params.get(PARAMS[i][0]);
      if (v) { found[PARAMS[i][1]] = String(v).slice(0, 500); any = true; }
    }
    // ApplianceReferral interconnection: a referral code arriving on ANY
    // page (share links use ?c=, some surfaces use ?ref=) is held under
    // the same session key the referral pages write, so the booking
    // forms pick it up wherever the visitor lands.
    var refCode = params.get('c') || params.get('ref');
    if (refCode && /^[A-Za-z0-9_-]{4,32}$/.test(refCode)) {
      try { sessionStorage.setItem('tsos_referral_code', refCode); } catch (e) { /* best-effort */ }
    }
    // Precise ad tracking (2026-12-16): ad_service/ad_id/ad_token are
    // LAST-touch — the exact ad clicked into booking is the one counted.
    var adService = params.get('ad_service'), adId = params.get('ad_id'), adToken = params.get('ad_token');
    if (adService && adId) {
      try {
        var prev = read() || {};
        prev.adService = String(adService).slice(0, 40);
        prev.adId = String(adId).slice(0, 120);
        if (adToken) prev.adToken = String(adToken).slice(0, 200);
        prev.utmSource = prev.adService; prev.utmCampaign = prev.adId;
        if (adToken) prev.utmContent = prev.adToken;
        prev.ts = Date.now();
        localStorage.setItem(KEY, JSON.stringify(prev));
      } catch (e) { /* best-effort */ }
    }
    if (!any) return;
    var existing = read();
    if (existing && existing.ts && (Date.now() - existing.ts) < MAX_AGE) return; // first touch stands
    found.page = String(window.location.href || '').split('#')[0].slice(0, 1000);
    found.ts = Date.now();
    try {
      var held = read() || {};
      ['adService','adId','adToken'].forEach(function (k) { if (held[k]) found[k] = held[k]; });
      if (found.adService) { found.utmSource = found.adService; found.utmCampaign = found.adId; if (found.adToken) found.utmContent = found.adToken; }
      localStorage.setItem(KEY, JSON.stringify(found));
    } catch (e) { /* private mode: capture is best-effort */ }
  }

  window.TSOSAttribution = {
    /* The stored first-touch fields (no timestamp), or null. */
    get: function () {
      var rec = read();
      if (!rec) return null;
      var out = {};
      for (var i = 0; i < KEYS.length; i += 1) {
        if (rec[KEYS[i]]) out[KEYS[i]] = rec[KEYS[i]];
      }
      return Object.keys(out).length ? out : null;
    },
    /* Fill any attribution keys the payload does not already carry
       (values already on the payload — e.g. read from the current
       URL by the form itself — always win). Returns the payload. */
    attach: function (payload) {
      try {
        if (payload && !payload.referralCode) {
          var heldCode = sessionStorage.getItem('tsos_referral_code');
          if (heldCode) payload.referralCode = heldCode;
        }
      } catch (e) { /* best-effort */ }
      var at = window.TSOSAttribution.get();
      if (at && payload) {
        for (var k in at) {
          if (!(k in payload)) payload[k] = at[k];
        }
      }
      return payload;
    },
  };

  capture();

  /* Conversion event (2026-11-20): every booking surface calls this
     once the Service OS has accepted a booking, so the measurement
     layer (Google Tag Manager / gtag, whenever the Owner connects one)
     sees one consistent event with the booking reference. A no-op
     beyond the dataLayer push itself — no tag is loaded by this. */
  window.TSOSBookingSubmitted = function (referenceCode, extra) {
    try {
      window.dataLayer = window.dataLayer || [];
      /* PT-903 (2026-12-30): extra carries non-PII context only
         (service category + city) for the booking_confirmed event;
         never name, phone or address. */
      window.dataLayer.push({ event: 'booking_submitted', reference_code: referenceCode || null, service_category: (extra && extra.service_category) || null, city: (extra && extra.city) || null });
    } catch (e) { /* measurement must never break a booking */ }
  };
})();

/* PT-702 fleet wiring (2026-12-27): wherever the first-party
   attribution capture rides, the first-party traffic beacon rides
   too — page views + interactions counted on our own Service OS.
   The beacon guards itself against double-loading, and this loader
   must never break the page it rides on. */
(function () {
  try {
    if (window.__tsTraffic) return;
    var s = document.createElement('script');
    s.src = 'https://topspeedserviceos.com/shared/traffic-beacon.js';
    s.defer = true;
    (document.head || document.documentElement).appendChild(s);
  } catch (e) { /* measurement must never break a page */ }
})();
