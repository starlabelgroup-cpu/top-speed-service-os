/* Ad Share player — Codex reference player, Service OS API.
   FlyStream text-only; PulseStream display/video. Same-origin until
   origin verification + dedicated iframe per approved publisher. */
(function () {
  var API = 'https://top-speed-service-os.vercel.app/api/v1/ad-share';
  document.querySelectorAll('[data-adport]').forEach(function (el) {
    function rotate() {
      fetch(API + '/ads/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ placement: el.dataset.adport }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var data = d.data || d;
          el.replaceChildren();
          if (!data.ad) { el.textContent = 'No eligible advertisement'; return; }
          var label = document.createElement('small'); label.textContent = 'Sponsored'; el.append(label);
          var a = document.createElement('a');
          a.href = 'https://top-speed-service-os.vercel.app' + data.click;
          a.rel = 'sponsored noopener';
          a.textContent = data.ad.headline + ' — ' + data.ad.body;
          el.append(document.createElement('br'), a);
          // Precise tracking: hold token for booking form + Book/Call CTAs.
          try { sessionStorage.setItem('ts_ad_ref', JSON.stringify({ adService: el.dataset.adport === 'top-text' ? 'flystream' : 'pulsestream', adId: data.ad.id || data.token, adToken: data.token })); } catch (e) {}
          var svc = el.dataset.adport === 'top-text' ? 'flystream' : 'pulsestream';
          var book = document.createElement('a');
          book.href = API + '/track/click/' + encodeURIComponent(data.token) + '?service=' + svc + '&ad_id=' + encodeURIComponent(data.ad.id || data.token) + '&placement=' + encodeURIComponent(el.dataset.adport);
          book.textContent = 'Book service'; book.style.marginLeft = '12px'; book.style.fontWeight = '800';
          var call = document.createElement('a');
          call.href = 'tel:+18444607038'; call.textContent = 'Call (844) 460-7038'; call.style.marginLeft = '12px'; call.style.fontWeight = '800';
          call.addEventListener('click', function () {
            try { navigator.sendBeacon(API + '/track/event', new Blob([JSON.stringify({ kind: 'call_click', service: svc, adId: data.ad.id || data.token, token: data.token, placement: el.dataset.adport, host: location.hostname })], { type: 'application/json' })); } catch (e) {}
          });
          el.append(book, call);
          if (data.ad.format !== 'text') {
            var m = document.createElement(data.ad.format === 'video' ? 'video' : 'img');
            m.src = data.ad.media;
            if (m.tagName === 'VIDEO') { m.controls = true; m.muted = true; m.playsInline = true; } else m.alt = data.ad.headline;
            m.style.maxWidth = '100%';
            el.append(m);
          }
          var observer = new IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting; }) && document.visibilityState === 'visible') {
              observer.disconnect();
              fetch(API + '/events/impression', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: data.token }) });
            }
          }, { threshold: 0.5 });
          observer.observe(el);
          setTimeout(function () { observer.disconnect(); }, 29000);
        })
        .catch(function () { el.textContent = 'Advertising unavailable'; });
    }
    rotate(); setInterval(rotate, 30000);
  });
})();
