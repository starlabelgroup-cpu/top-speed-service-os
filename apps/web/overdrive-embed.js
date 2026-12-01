/**
 * Engage Overdrive TV — embed widget (Ramone directive 2026-11-30:
 * "Build the next slice: Overdrive embed + 7 named channels").
 *
 * One script tag adds the Overdrive TV channel player to any surface:
 *   <script src="https://topspeedserviceos.com/overdrive-embed.js" data-channel="appliance-tv" defer></script>
 *
 * Options (data attributes on the script tag):
 *   data-channel  one of: appliance-tv (live), master-tv, smart-home-tv,
 *                 marketplace-tv, pro-tv, ts360-tv, speed-local-tv
 *                 (non-live channels show their honest in-production slate)
 *   data-title    optional heading shown above the player
 *
 * The player itself is served from the flagship /overdrive/embed view in an
 * iframe, so every embed stays current with the real channel. Styles are
 * self-contained and prefixed (ode-) so host CSS cannot break the widget.
 */
(function () {
  if (window.__overdriveEmbed) return;
  window.__overdriveEmbed = true;

  var ORIGIN = 'https://topspeedserviceos.com';
  var CHANNELS = ['appliance-tv', 'master-tv', 'smart-home-tv', 'marketplace-tv', 'pro-tv', 'ts360-tv', 'speed-local-tv'];

  var style = document.createElement('style');
  style.textContent = [
    '.ode-wrap{max-width:880px;margin:0 auto;background:#060d1d;border:1px solid #26355c;border-radius:16px;overflow:hidden}',
    '.ode-title{color:#f5f7fb;font:700 13px "Michroma","Inter",system-ui,sans-serif;letter-spacing:.08em;padding:12px 16px 0}',
    '.ode-frame{display:block;width:100%;border:0;aspect-ratio:16/10.4;background:#060d1d}',
    '@media (max-width:560px){.ode-frame{aspect-ratio:16/13}}'
  ].join('');
  document.head.appendChild(style);

  function mount(script) {
    var channel = script.getAttribute('data-channel') || 'appliance-tv';
    if (CHANNELS.indexOf(channel) < 0) channel = 'appliance-tv';
    var wrap = document.createElement('div');
    wrap.className = 'ode-wrap';
    var title = script.getAttribute('data-title');
    if (title) {
      var h = document.createElement('div');
      h.className = 'ode-title';
      h.textContent = title;
      wrap.appendChild(h);
    }
    var frame = document.createElement('iframe');
    frame.className = 'ode-frame';
    frame.src = ORIGIN + '/overdrive/embed?channel=' + encodeURIComponent(channel);
    frame.title = 'Engage Overdrive TV channel player';
    frame.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('loading', 'lazy');
    wrap.appendChild(frame);
    script.parentNode.insertBefore(wrap, script);
  }

  var scripts = document.querySelectorAll('script[src*="overdrive-embed.js"]');
  Array.prototype.forEach.call(scripts, mount);
})();
