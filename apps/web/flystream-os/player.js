// FlyStream text-only embed. Refreshes 60s; visibility after 1s at 50% (approximation, not billing proof).
(function(){var s=document.currentScript,p=s&&s.getAttribute('data-placement');if(!p)return;
var box=document.createElement('div');box.setAttribute('aria-label','Sponsored text advertisement');
box.style.cssText='font:16px system-ui;border:1px solid #ccc;border-radius:10px;padding:12px;max-width:640px';
s.parentNode.insertBefore(box,s.nextSibling);
function load(){fetch('https://top-speed-service-os.vercel.app/api/v1/flystream-os/ads/serve?placement='+encodeURIComponent(p))
.then(function(r){return r.json()}).then(function(d){var a=d.data.ad;
if(!a){box.textContent='SPONSORED | No eligible advertisement';return}
box.innerHTML='';var l=document.createElement('div');l.textContent='SPONSORED';l.style.cssText='font-size:11px;letter-spacing:.1em';
var link=document.createElement('a');link.href='https://top-speed-service-os.vercel.app/api/v1/flystream-os/click/'+a.token;
link.textContent=a.title+' — '+a.body;box.appendChild(l);box.appendChild(link);
setTimeout(function(){fetch('https://top-speed-service-os.vercel.app/api/v1/flystream-os/events/view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:a.token})})},1000);
}).catch(function(){box.textContent='SPONSORED | FlyStream unavailable'})}
load();setInterval(load,60000);})();
