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
