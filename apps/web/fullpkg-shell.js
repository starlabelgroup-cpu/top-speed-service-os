/* Top Speed Full-Package Interface Shell (APR-20261215-008, Ramone 2026-12-15)
   "Build all pages as full package interface not scroll pages. Access all pages
   from menu Dropbox [dropdown] for all platforms, apps, systems, websites"
   + "No scrolling" + each category its own page via dropdown, deep links own page.
   Viewport-fit shell: body never scrolls; one panel at a time; panel content
   scrolls internally only if needed. All content stays in the DOM (SEO).
   Menu dropdown lists Customer Pages + all 134 System Map areas, grouped +
   searchable; every item deep-links to its own page.
   Dropdown-only redesign (Ramone 2026-12-15 02:58 EST): "Create Dropbox
   menu only due to menu options lost or hidden. Do not create that setup
   again. Find super advanced placement and setup" + correction "No not
   change other setups/design. Only dropdown menu redesign/setup. Keep all
   else exactly." Tab-row removed; ONE dropdown holds This Page panels +
   all pages. Nothing else changed. */
(function(){
'use strict';
if(window.__fpShell)return;window.__fpShell=1;
var REG=[{"name":"Book OS \u2014 Service Setters & Dispatch","group":"\u2605 Book OS \u2014 Service Setters & Dispatch (Start Here)","url":"/book-os"},{"name":"Home \u2014 Top Speed Appliance","group":"Customer Pages \u2014 Own Page Each","url":"/"},{"name":"Book Service","group":"Customer Pages \u2014 Own Page Each","url":"/book"},{"name":"Appliance Repair","group":"Customer Pages \u2014 Own Page Each","url":"/appliance-repair"},{"name":"Refrigerator Repair","group":"Customer Pages \u2014 Own Page Each","url":"/refrigerator-repair"},{"name":"Washer Repair","group":"Customer Pages \u2014 Own Page Each","url":"/washer-repair"},{"name":"Dryer Repair","group":"Customer Pages \u2014 Own Page Each","url":"/dryer-repair"},{"name":"Dishwasher Repair","group":"Customer Pages \u2014 Own Page Each","url":"/dishwasher-repair"},{"name":"Oven & Stove Repair","group":"Customer Pages \u2014 Own Page Each","url":"/oven-stove-repair"},{"name":"Commercial Appliance Services","group":"Customer Pages \u2014 Own Page Each","url":"/commercial"},{"name":"Property Managers","group":"Customer Pages \u2014 Own Page Each","url":"/property-managers"},{"name":"Appliance Connect (Customers)","group":"Customer Pages \u2014 Own Page Each","url":"/connect"},{"name":"Appliance Connect Pro","group":"Customer Pages \u2014 Own Page Each","url":"/connect-pro"},{"name":"Appliance Pro (Commercial)","group":"Customer Pages \u2014 Own Page Each","url":"/appliance-pro"},{"name":"Customer App","group":"Customer Pages \u2014 Own Page Each","url":"/app"},{"name":"Ask Speedy","group":"Customer Pages \u2014 Own Page Each","url":"/speedy"},{"name":"Track My Tech","group":"Customer Pages \u2014 Own Page Each","url":"/track"},{"name":"Software / Service OS","group":"Customer Pages \u2014 Own Page Each","url":"/software"},{"name":"Offers & Rewards","group":"Customer Pages \u2014 Own Page Each","url":"/offers-rewards"},{"name":"Service Areas","group":"Customer Pages \u2014 Own Page Each","url":"/service-areas"},{"name":"Reviews","group":"Customer Pages \u2014 Own Page Each","url":"/reviews"},{"name":"About Us","group":"Customer Pages \u2014 Own Page Each","url":"/about"},{"name":"FAQs","group":"Customer Pages \u2014 Own Page Each","url":"/faqs"},{"name":"Contact Us","group":"Customer Pages \u2014 Own Page Each","url":"/contact-us"},{"name":"Estimate","group":"Customer Pages \u2014 Own Page Each","url":"/estimate"},{"name":"Request a Quote","group":"Customer Pages \u2014 Own Page Each","url":"/request-a-quote"},{"name":"Schedule Service","group":"Customer Pages \u2014 Own Page Each","url":"/schedule-service"},{"name":"Parts","group":"Customer Pages \u2014 Own Page Each","url":"/parts"},{"name":"Memberships / Plans","group":"Customer Pages \u2014 Own Page Each","url":"/memberships"},{"name":"Gift Cards","group":"Customer Pages \u2014 Own Page Each","url":"/gift-cards"},{"name":"Refer a Friend","group":"Customer Pages \u2014 Own Page Each","url":"/refer"},{"name":"Provider Join","group":"Customer Pages \u2014 Own Page Each","url":"/provider-join"},{"name":"Jobs","group":"Customer Pages \u2014 Own Page Each","url":"/jobs"},{"name":"Academy / Training","group":"Customer Pages \u2014 Own Page Each","url":"/academy"},{"name":"PulseStream","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestream"},{"name":"PulseStream Connect","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestream-connect"},{"name":"PulseStreet","group":"Customer Pages \u2014 Own Page Each","url":"/pulsestreet"},{"name":"Fly / Fly Stream","group":"Customer Pages \u2014 Own Page Each","url":"/fly"},{"name":"Everywhere Ads","group":"Customer Pages \u2014 Own Page Each","url":"/everywhere"},{"name":"Web Apps","group":"Customer Pages \u2014 Own Page Each","url":"/web-apps"},{"name":"OS Directory","group":"Customer Pages \u2014 Own Page Each","url":"/os-directory"},{"name":"Navigator (Staff)","group":"Customer Pages \u2014 Own Page Each","url":"/navigator"},{"name":"ApplianceMan (Staff)","group":"Customer Pages \u2014 Own Page Each","url":"/applianceman"},{"name":"Sign In","group":"Customer Pages \u2014 Own Page Each","url":"/sign-in"},{"name":"Create Account","group":"Customer Pages \u2014 Own Page Each","url":"/signup"},{"name":"Legal / Privacy","group":"Customer Pages \u2014 Own Page Each","url":"/privacy"},{"name":"ApplianceMan","group":"Command & Consoles","url":"/applianceman"},{"name":"AI Search Database Manager","group":"Command & Consoles","url":"/ai-search-manager"},{"name":"Super Speedy AI Calendar","group":"Command & Consoles","url":"/ai-calendar"},{"name":"Wave Platform \u2014 Desktop Organization, Portal Parity & Companies","group":"Command & Consoles","url":"/wave-platform"},{"name":"Integrations Hub","group":"Command & Consoles","url":"/integrations"},{"name":"Call Center \u2014 Speedy Dialer","group":"Command & Consoles","url":"/call-center"},{"name":"Lead Center","group":"Command & Consoles","url":"/lead-center"},{"name":"Wave Ops \u2014 Dispatch, Intake, Work Orders","group":"Command & Consoles","url":"/wave-ops"},{"name":"Communications Center","group":"Command & Consoles","url":"/communications"},{"name":"Campaigns Console","group":"Command & Consoles","url":"/campaigns"},{"name":"Top Speed Direct","group":"Command & Consoles","url":"/direct"},{"name":"Top Speed GeoSearch","group":"Command & Consoles","url":"/geosearch"},{"name":"Ad Network","group":"Command & Consoles","url":"/ad-network"},{"name":"FLY Network (FlyOS)","group":"Command & Consoles","url":"/fly"},{"name":"Top Speed Everywhere","group":"Command & Consoles","url":"/everywhere"},{"name":"PulseStreet","group":"Command & Consoles","url":"/pulsestreet"},{"name":"Top Speed 360 Care","group":"Command & Consoles","url":"/360-care"},{"name":"Top Speed Laundromat \u2014 Commercial Division","group":"Command & Consoles","url":"/laundry"},{"name":"BookPOS \u2014 Booking & Qualification Terminals","group":"Bookings, Dispatch & Customers","url":"/bookpos"},{"name":"BookNex \u2014 Architecture & Operations Layer","group":"Bookings, Dispatch & Customers","url":"/booknex"},{"name":"Top Speed Ignition \u2014 Predict","group":"Command & Consoles","url":"/sensor"},{"name":"Discovery OS \u2014 Top Speed 360","group":"Command & Consoles","url":"/discovery-os"},{"name":"Top Speed Intelligence\u2122","group":"Command & Consoles","url":"/intelligence"},{"name":"Customer Recovery","group":"Command & Consoles","url":"/recovery"},{"name":"Ads Super System","group":"Command & Consoles","url":"/ads-super-system"},{"name":"Network OS Directory","group":"Command & Consoles","url":"/os-directory"},{"name":"Turbo Boss","group":"Command & Consoles","url":"/turbo-boss"},{"name":"Management Oversight","group":"Command & Consoles","url":"/oversight"},{"name":"Remote Manager","group":"Command & Consoles","url":"/manager"},{"name":"Email Manager","group":"Bookings, Dispatch & Customers","url":"/book-os"},{"name":"Link Center \u2014 Send Links","group":"Bookings, Dispatch & Customers","url":"/link-center"},{"name":"Dispatch Dashboard","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Exception Queue \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Recovery Queues \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Dispatch Capacity \u2014 Service Setters","group":"Bookings, Dispatch & Customers","url":"/dispatch-dashboard"},{"name":"Service Setters","group":"Bookings, Dispatch & Customers","url":"/service-setters-dispatch"},{"name":"Top Speed CRM 360","group":"Bookings, Dispatch & Customers","url":"/crm"},{"name":"Chat Insights","group":"Bookings, Dispatch & Customers","url":"/chats"},{"name":"Notifications","group":"Bookings, Dispatch & Customers","url":"/notifications"},{"name":"Track My Tech Console","group":"Bookings, Dispatch & Customers","url":"/track-console"},{"name":"Speedy Pro Booking","group":"Bookings, Dispatch & Customers","url":"/pro-booking"},{"name":"Work Time Account Access","group":"Accounts & Access","url":"/work-time-access"},{"name":"Speedy Verify \u2014 Access Codes","group":"Accounts & Access","url":"/applianceman#sec-verify"},{"name":"Layer 2 \u2014 2-Step Sign-In","group":"Accounts & Access","url":"/login"},{"name":"Multi-Account Sessions & Handoffs","group":"Accounts & Access","url":"/add-account"},{"name":"System Navigator X","group":"Accounts & Access","url":"/navigator"},{"name":"Workstation X","group":"Command & Consoles","url":"/workstation-x"},{"name":"Pepper \u2014 Systems Manager","group":"Command & Consoles","url":"/pepper"},{"name":"Platform Interconnect","group":"Command & Consoles","url":"/interconnect"},{"name":"Innovation OS \u2014 Portfolio Registry","group":"Command & Consoles","url":"/innovation-os"},{"name":"Finance OS","group":"Money","url":"/finance"},{"name":"Payments \u2014 Stripe Status","group":"Money","url":"https://top-speed-service-os.vercel.app/api/v1/payments/status"},{"name":"Top Speed Sales OS","group":"Money","url":"/sales-os"},{"name":"Wave Growth \u2014 Finance, Customer 360, Reputation and Sales","group":"Money","url":"/wave-growth"},{"name":"OS Systems \u2014 Updates","group":"Command & Consoles","url":"/os-updates"},{"name":"Marketing OS","group":"Marketing, Media & Ads","url":"/marketing-os"},{"name":"Top Speed Local OS","group":"Marketing, Media & Ads","url":"/local"},{"name":"Speed Local \u2014 Merchant Lead Center","group":"Marketing, Media & Ads","url":"/speed-local"},{"name":"Page Studio","group":"Marketing, Media & Ads","url":"/marketing-os/studio"},{"name":"SEO Dashboard","group":"Marketing, Media & Ads","url":"/marketing-os/seo"},{"name":"Google Accounts Registry","group":"Marketing, Media & Ads","url":"/marketing-os/google-accounts"},{"name":"Ad Studio","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Top Speed Facebook OS Manager","group":"Marketing, Media & Ads","url":"/facebook-os"},{"name":"Streaming Ads (Flywheel AI Advertising)","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Top Speed Ads","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Display Ads Streaming \\u2014 Ads Library","group":"Marketing, Media & Ads","url":"/"},{"name":"AdStream Providers (Top Speed Ads)","group":"Marketing, Media & Ads","url":"/ad-studio"},{"name":"Service OS Insights","group":"Marketing, Media & Ads","url":"/insights"},{"name":"Flywheel AI Advertising","group":"Marketing, Media & Ads","url":"/flywheel"},{"name":"Media OS","group":"Marketing, Media & Ads","url":"/media"},{"name":"Publish Center","group":"Marketing, Media & Ads","url":"/publish-center"},{"name":"Advertiser Console","group":"Marketing, Media & Ads","url":"/advertiser"},{"name":"Advertiser Plans & Billing (Flywheel)","group":"Marketing, Media & Ads","url":"/advertiser"},{"name":"Ad Specialist Accounts","group":"Marketing, Media & Ads","url":"/ad-specialist"},{"name":"Training Academy","group":"Training","url":"/academy"},{"name":"Pepper Lists","group":"Pepper Lists","url":"https://www.pepperlists.com"},{"name":"Pepper Lists Channel Connections","group":"Pepper Lists","url":"https://www.pepperlists.com"},{"name":"Review Moderation Queue","group":"Pepper Lists","url":"/book-os"},{"name":"Parts Supply OS","group":"Parts","url":"/parts"},{"name":"Appliance Plus Parts Supply (Vendor Partner)","group":"Parts","url":"https://applianceplus.vercel.app"},{"name":"Plus Select \u2014 Parts Update Center","group":"Parts","url":"/plus-select"},{"name":"SpeedStock Pro Parts \u2014 House Division Console","group":"Parts","url":"/speedstock-pro"},{"name":"Appliance Referral","group":"Network & Referrals","url":"/refer"},{"name":"Provider Network Site","group":"Network & Referrals","url":"https://topspeedapplianceservice.com"},{"name":"Pro Tech \u2014 Workforce Registry","group":"Network & Referrals","url":"/pro-tech"},{"name":"Appliance Pro Commercial \u2014 Service Network Site","group":"Network & Referrals","url":"https://appliancepro.net"},{"name":"Speedy Pro \u2014 Tech App","group":"Network & Referrals","url":"/speedy-pro"},{"name":"Tech App \u2014 Company Tech","group":"Network & Referrals","url":"/tech"},{"name":"Network Tech","group":"Network & Referrals","url":"/tech-network"},{"name":"Provider Join","group":"Network & Referrals","url":"/provider-join"},{"name":"Service OS Flagship","group":"Customer Surfaces","url":"https://topspeedserviceos.com"},{"name":"Book a Repair \u2014 Web Form","group":"Customer Surfaces","url":"/book"},{"name":"Appliance Connect \u2014 Customer App","group":"Customer Surfaces","url":"/app"},{"name":"Appliance Connect \u2014 App Website","group":"Customer Surfaces","url":"/app"},{"name":"Turbo AI Powered Search \u2014 turbo.ai","group":"Customer Surfaces","url":"https://turbo.ai"},{"name":"Appliance Connect Pro","group":"Customer Surfaces","url":"https://www.applianceconnectpro.com"},{"name":"Appliance Pro \u2014 Commercial Portal","group":"Customer Surfaces","url":"https://appliancepro.net"},{"name":"TopSpeedAppliance.net \u2014 Customer Website","group":"Customer Surfaces","url":"https://www.topspeedappliance.net"},{"name":"Cleanout Vents \u2014 Partner","group":"Customer Surfaces","url":"/cleanout-vents-site"},{"name":"The Four Engines \u2014 Explore","group":"Customer Surfaces","url":"/explore"},{"name":"Speedy \u2014 Customer AI","group":"Customer Surfaces","url":"/speedy"},{"name":"Vercel Dashboard","group":"External Dashboards","url":"https://vercel.com"},{"name":"GitHub","group":"External Dashboards","url":"https://github.com/starlabelgroup-cpu"},{"name":"Stripe Dashboard","group":"External Dashboards","url":"https://dashboard.stripe.com"},{"name":"Porkbun","group":"External Dashboards","url":"https://porkbun.com"},{"name":"Network Solutions","group":"External Dashboards","url":"https://www.networksolutions.com"},{"name":"Resend","group":"External Dashboards","url":"https://resend.com"},{"name":"Meta Business Suite","group":"External Dashboards","url":"https://business.facebook.com"},{"name":"Google \u2014 Ads, Business, Workspace","group":"External Dashboards","url":"https://ads.google.com"},{"name":"Top Speed Centers \u2014 Pilot Console","group":"Network & Referrals","url":"/centers"},{"name":"PulseStreet Partner Network \u2014 Pilot Console","group":"Network & Referrals","url":"/partner-network"},{"name":"Jobs \u2014 Careers Platform","group":"People & Hiring","url":"/jobs"},{"name":"Jobs OS \u2014 Applications Console","group":"People & Hiring","url":"/jobs-os"},{"name":"Traffic Truth \u2014 Visitor Verification","group":"Marketing & Growth","url":"/traffic-truth"},{"name":"SEO Command \u2014 PulseStreet SEO Engine","group":"Marketing & Growth","url":"/seo-command"},{"name":"TurboFind \u2014 Florida Discovery (Area 116)","group":"Marketing & Growth","url":"/turbofind"},{"name":"Super MegaMap Pack Reviews (Area 117)","group":"Marketing & Growth","url":"/megamap-reviews"},{"name":"Pepper Approval Log (Area 119)","group":"Command & Consoles","url":"/approval-log"},{"name":"City Rank Tracker (Area 120)","group":"Marketing & Growth","url":"/rank-tracker"},{"name":"Appliance Plus OS \u2014 Store + Parts Supply (Area 121)","group":"Parts","url":"https://appliance-plus-app.vercel.app"},{"name":"LiveSphere \u2014 Live Commerce (Area 122)","group":"Marketing & Growth","url":"https://livesphere-bay.vercel.app"},{"name":"Speed Flyers FlyOS + Fly Stream (Area 123)","group":"Marketing & Growth","url":"https://speed-flyers-flyos.vercel.app"},{"name":"Top Speed AdStream OS (Area 124)","group":"Marketing & Growth","url":"https://top-speed-adstream-os.vercel.app"},{"name":"Advertising Center (Area 125)","group":"Marketing & Growth","url":"https://top-speed-adstream-os.vercel.app/advertising-center"},{"name":"SpeedStation Super OS (Area 126)","group":"Marketing & Growth","url":"https://speedstation-os.vercel.app"},{"name":"Speed Flyers Playbook Campaigns (Area 127)","group":"Marketing & Growth","url":"https://speed-flyers-flyos.vercel.app/#playbook"},{"name":"API Gateway Upgrade \u2014 All Platform APIs (Area 128)","group":"Command & Consoles","url":"https://top-speed-service-os.vercel.app/api/v1/docs"},{"name":"Top Speed Customer OS \u2014 Customer Home (Area 129)","group":"Customer Surfaces","url":"/customer-os"},{"name":"Top Speed Web Apps \u2014 Separate Installable Apps (Area 130)","group":"Command & Consoles","url":"/web-apps"},{"name":"SpeedBoard SB-01..SB-12 (Area 131)","group":"Marketing & Growth","url":"/speedboard"},{"name":"SpeedBoard OS \u2014 Boards, QR Slots, Requests (Area 132)","group":"Marketing & Growth","url":"/speedboard-os"},{"name":"PulseStream 5.0 \u2014 Publisher Distribution (Area 133)","group":"Marketing & Growth","url":"/pulsestream"},{"name":"PulseStream Connect Enterprise 5.0 (Area 134)","group":"Marketing & Growth","url":"/pulsestream-connect"}];
var css=[
':root{--fp-bar:52px}',
'html.fp-on,html.fp-on body{height:100dvh!important;overflow:hidden!important;margin:0}',
'#fpBar{position:fixed;top:0;left:0;right:0;height:var(--fp-bar);z-index:1300;display:flex;align-items:center;gap:8px;padding:0 10px;background:#071A3D;color:#fff;border-bottom:3px solid #E5161A;box-sizing:border-box;font-family:inherit}',
'#fpBar .fp-brand{display:flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-weight:900;letter-spacing:.02em;white-space:nowrap;overflow:hidden}',
'#fpBar .fp-brand img{height:36px;width:auto;border-radius:6px;background:#fff}',
'#fpBar .fp-brand small{display:block;font-weight:700;color:#bcd2f5;font-size:10px;letter-spacing:.14em}',
'#fpMenuBtn,#fpBookBtn,#fpSpeedyBtn{border:0;border-radius:999px;padding:9px 14px;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:7px;text-decoration:none}',
'#fpMenuBtn{background:#E5161A;color:#fff}',
'#fpBookBtn{background:#fff;color:#071A3D;margin-left:auto}',
'#fpSpeedyBtn{background:#123a7d;color:#fff}',
'#fpDrop{position:fixed;top:calc(var(--fp-bar) + 4px);left:8px;z-index:1310;width:min(540px,96vw);max-height:calc(100dvh - var(--fp-bar) - 14px);background:#fff;color:#0b1b33;border:1px solid #c9d6ea;border-radius:16px;box-shadow:0 24px 60px rgba(3,12,30,.45);display:none;flex-direction:column;overflow:hidden}',
'#fpDrop.open{display:flex}',
'#fpDrop .fp-search{padding:12px;border-bottom:1px solid #e2eaf6;background:#f4f8ff}',
'#fpDrop input{width:100%;box-sizing:border-box;padding:12px 14px;border:2px solid #123a7d;border-radius:12px;font-size:16px}',
'#fpDrop .fp-count{font-size:12px;color:#46608c;margin-top:6px;font-weight:700}',
'#fpList{overflow-y:auto;padding:6px 0 14px;-webkit-overflow-scrolling:touch}',
'#fpList h3{margin:14px 16px 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#E5161A}',
'#fpList a{display:flex;justify-content:space-between;gap:10px;padding:10px 16px;color:#0b1b33;text-decoration:none;font-weight:650;border-top:1px solid #eef3fa}',
'#fpList a:hover,#fpList a:focus{background:#eef4ff}',
'#fpList a span{color:#6b82a6;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%}',
'#fpView{position:fixed;top:var(--fp-bar);left:0;right:0;bottom:0;overflow:hidden}',
'#fpCur{flex:1;min-width:0;text-align:center;font-weight:800;font-size:13px;color:#bcd2f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#fpList .fp-panels{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px 16px 6px}',
'#fpList .fp-panels button{border:2px solid #123a7d;background:#fff;color:#071A3D;border-radius:12px;padding:11px 10px;font-weight:800;font-size:13.5px;cursor:pointer;text-align:left}',
'#fpList .fp-panels button[aria-selected="true"]{background:#E5161A;border-color:#E5161A;color:#fff}',
'.fp-panel{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;display:none;padding-bottom:120px;box-sizing:border-box}',
'.fp-panel.fp-active{display:block}',
'body.fp-home .ts-header,body.fp-home header.site,body.fp-home .ribbon,body.fp-home [data-appliance-plus-snippet="header"],body.fp-home [data-livesphere-snippet="header"],body.fp-home [data-fly-stream-snippet="header"],body.fp-home [data-speedstation-snippet="header"],body.fp-home .flag-rail{display:none!important}',
'@media(max-width:640px){#fpBar .fp-brand small{display:none}#fpBar .fp-brand b{font-size:13px}#fpSpeedyBtn{display:none}#fpMenuBtn,#fpBookBtn{padding:8px 11px;font-size:13px}}'
].join('\n');
var st=document.createElement('style');st.id='fpShellCss';st.textContent=css;document.head.appendChild(st);
document.documentElement.classList.add('fp-on');
var isHome=(location.pathname==='/'||location.pathname==='/index.html');
if(isHome)document.body.classList.add('fp-home');
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
/* ---- top bar + dropdown ---- */
var bar=document.createElement('div');bar.id='fpBar';bar.setAttribute('data-fullpkg','bar');
bar.innerHTML='<button id="fpMenuBtn" aria-haspopup="true" aria-expanded="false" aria-controls="fpDrop"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menu ▾</button>'
+'<a class="fp-brand" href="/"><img src="/logo-header.jpg" alt="Top Speed Appliance"><span><b>TOP SPEED</b><small>ALL PLATFORMS · SYSTEMS · APPS</small></span></a>'
+'<span id="fpCur" aria-live="polite"></span>'
+'<a id="fpBookBtn" href="/book">Book Service</a>'
+'<button id="fpSpeedyBtn" type="button">Ask Speedy</button>';
document.body.appendChild(bar);
var drop=document.createElement('div');drop.id='fpDrop';drop.setAttribute('role','menu');drop.setAttribute('aria-label','All Top Speed pages and systems');
drop.innerHTML='<div class="fp-search"><input id="fpQ" type="search" placeholder="Search all pages, systems, apps…" aria-label="Search all pages"><div class="fp-count" id="fpCount"></div></div><div id="fpList"></div>';
document.body.appendChild(drop);
var listEl=drop.querySelector('#fpList'),qEl=drop.querySelector('#fpQ'),countEl=drop.querySelector('#fpCount');
function renderList(q){
  q=(q||'').trim().toLowerCase();var groups={},order=[],shown=0;
  REG.forEach(function(r){
    if(q && (r.name+' '+r.group+' '+r.url).toLowerCase().indexOf(q)<0)return;
    if(!groups[r.group]){groups[r.group]=[];order.push(r.group);}
    groups[r.group].push(r);shown++;
  });
  var html='';
  var pn=window.__fpPanels||[];
  var pm=pn.filter(function(n){return !q||n.toLowerCase().indexOf(q)>=0;});
  if(pm.length){
    html+='<h3>This Page</h3><div class="fp-panels">';
    pm.forEach(function(n){html+='<button type="button" data-fp-panel-btn="'+esc(n)+'" aria-selected="'+(window.__fpActivePanel===n?'true':'false')+'">'+esc(n)+'</button>';});
    html+='</div>';
  }
  order.forEach(function(g){
    html+='<h3>'+esc(g)+'</h3>';
    groups[g].forEach(function(r){html+='<a role="menuitem" href="'+esc(r.url)+'">'+esc(r.name)+'<span>'+esc(r.url)+'</span></a>';});
  });
  listEl.innerHTML=html||'<p style="padding:16px">No page matches. Try “book”, “dispatch”, “ads”.</p>';
  countEl.textContent=pm.length+' sections on this page · '+shown+' pages & systems — each opens its own page';
}
renderList('');
qEl.addEventListener('input',function(){renderList(qEl.value);});
listEl.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('[data-fp-panel-btn]'):null;
  if(b&&window.__fpActivate){window.__fpActivate(b.getAttribute('data-fp-panel-btn'),true);setDrop(false);}
});
var menuBtn=bar.querySelector('#fpMenuBtn');
function setDrop(open){drop.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',open?'true':'false');if(open){renderList(qEl.value);setTimeout(function(){qEl.focus();},30);}}
menuBtn.addEventListener('click',function(e){e.stopPropagation();setDrop(!drop.classList.contains('open'));});
document.addEventListener('click',function(e){if(drop.classList.contains('open')&&!drop.contains(e.target))setDrop(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape')setDrop(false);});
bar.querySelector('#fpSpeedyBtn').addEventListener('click',function(){
  var b=document.getElementById('speedyBtn');
  if(b){b.click();}else{location.href='/speedy';}
});
/* ---- panel interface: one panel at a time, no page scroll ---- */
var HOME_MAP={top:'Home',need:'Home',stories:'Home',services:'Services',masterpiece:'Why Top Speed',
 offers:'Offers & Pricing',promise:'Why Top Speed',recentRepairs:'Reviews','ask-speedy':'Speedy AI',
 diagnose:'Diagnose',track:'Track My Tech',book:'Book Service',garage:'My Garage',plans:'Offers & Pricing',
 brands:'Services',reviews:'Reviews',areas:'Service Areas',tips:'Tips & Guides',providers:'Providers',
 'app-access':'Apps & Ecosystem'};
var panels=[],panelByName={};
var view=document.createElement('div');view.id='fpView';view.setAttribute('data-fullpkg','panels');
function getPanel(name){
  if(panelByName[name])return panelByName[name];
  var p=document.createElement('div');p.className='fp-panel';p.setAttribute('role','tabpanel');
  p.setAttribute('data-fp-panel',name);p.setAttribute('aria-label',name);
  view.appendChild(p);panelByName[name]=p;panels.push({name:name,el:p});return p;
}
function headingName(el,fallback){
  var h=el.querySelector&&el.querySelector('h1,h2');
  var t=h?h.textContent.trim().replace(/\s+/g,' '):'';
  if(t.length>34)t=t.slice(0,34)+'…';
  return t||fallback;
}
var skipSel='script,style,link,#fpBar,#fpDrop,#speedyBtn,#speedyPanel,.tsq-btn,.tsw-btn,.tsp-btn,.sg-btn';
function collect(){
  var blocks=[];
  if(isHome){
    var cur='Home';
    Array.prototype.forEach.call(document.body.children,function(el){
      if(el===bar||el===drop||el.matches(skipSel))return;
      if(el.classList&&(el.classList.contains('ts-header')||el.classList.contains('ribbon')||el.classList.contains('flag-rail')))return;
      if(el.tagName==='HEADER'&&el.classList.contains('site'))return;
      if(el.hasAttribute&&/header$/.test(el.getAttribute('data-appliance-plus-snippet')||''))return;
      if(el.id&&HOME_MAP[el.id])cur=HOME_MAP[el.id];
      else if(el.classList&&el.classList.contains('tse-panel'))cur='Apps & Ecosystem';
      else if(el.hasAttribute&&(el.hasAttribute('data-appliance-plus-snippet')||el.hasAttribute('data-livesphere-snippet')||el.hasAttribute('data-fly-stream-snippet')||el.hasAttribute('data-speedstation-snippet')||el.hasAttribute('data-web-apps-snippet')))cur='Apps & Ecosystem';
      else if(el.tagName==='FOOTER')cur='Apps & Ecosystem';
      blocks.push({el:el,panel:cur});
    });
  }else{
    var sections=document.querySelectorAll('main > section, body > section');
    if(sections.length>=2){
      var used={};
      Array.prototype.forEach.call(document.body.children,function(el){
        if(el===bar||el===drop||el.matches(skipSel))return;
        if(el.tagName==='MAIN'){
          Array.prototype.forEach.call(el.children,function(ch){
            if(ch.matches(skipSel))return;
            if(ch.tagName==='SECTION'){
              var nm=headingName(ch,ch.id||'Section');
              if(used[nm])nm=nm+' '+(++used[nm]);else used[nm]=1;
              blocks.push({el:ch,panel:nm});
            }else blocks.push({el:ch,panel:'Overview'});
          });
        }else if(el.tagName==='SECTION'){
          var nm2=headingName(el,el.id||'Section');
          if(used[nm2])nm2=nm2+' '+(++used[nm2]);else used[nm2]=1;
          blocks.push({el:el,panel:nm2});
        }else blocks.push({el:el,panel:'Overview'});
      });
    }else{
      Array.prototype.forEach.call(document.body.children,function(el){
        if(el===bar||el===drop||el.matches(skipSel))return;
        blocks.push({el:el,panel:'Overview'});
      });
    }
  }
  return blocks;
}
var blocks=collect();
blocks.forEach(function(b){getPanel(b.panel).appendChild(b.el);});
document.body.appendChild(view);
/* tab order: Home, Book first (1-click booking), then appearance order */
var PRIORITY=['Home','Overview','Book Service','Services','Diagnose','Speedy AI','Track My Tech','Offers & Pricing'];
panels.sort(function(a,b){
  var ia=PRIORITY.indexOf(a.name),ib=PRIORITY.indexOf(b.name);
  if(ia<0)ia=99;if(ib<0)ib=99;return ia-ib;
});
/* No tab row (Ramone 02:58): panels live inside the one dropdown. */
function activate(name,pushHash){
  if(!panelByName[name])name=panels[0].name;
  panels.forEach(function(p){
    p.el.classList.toggle('fp-active',p.name===name);
  });
  var cur=document.getElementById('fpCur');if(cur)cur.textContent=name;
  if(pushHash){try{history.replaceState(null,'','#panel='+encodeURIComponent(name));}catch(e){}}
  window.__fpActivePanel=name;
}
function panelForTarget(el){
  var n=el;
  while(n&&n!==document.body){
    if(n.classList&&n.classList.contains('fp-panel'))return n.getAttribute('data-fp-panel');
    n=n.parentElement;
  }
  return null;
}
function goHash(){
  var h=decodeURIComponent((location.hash||'').slice(1));
  if(!h)return false;
  if(h.indexOf('panel=')===0){activate(h.slice(6),false);return true;}
  var el=document.getElementById(h);
  if(el){var pn=panelForTarget(el);if(pn){activate(pn,false);
    setTimeout(function(){el.scrollIntoView({block:'start'});},30);return true;}}
  return false;
}
document.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('a[href^="#"]'):null;
  if(!a)return;
  var id=a.getAttribute('href').slice(1);
  if(!id)return;
  var el=document.getElementById(decodeURIComponent(id));
  if(el){var pn=panelForTarget(el);if(pn){e.preventDefault();activate(pn,false);
    try{history.replaceState(null,'','#'+id);}catch(err){}
    setTimeout(function(){el.scrollIntoView({block:'start'});},30);}}
});
var bookBtn=bar.querySelector('#fpBookBtn');
if(isHome&&panelByName['Book Service']){
  bookBtn.addEventListener('click',function(e){e.preventDefault();activate('Book Service',true);
    var bk=document.getElementById('book');if(bk)setTimeout(function(){bk.scrollIntoView({block:'start'});},30);});
}
if(!goHash())activate(panels[0].name,false);
window.__fpPanels=panels.map(function(p){return p.name;});window.__fpActivate=activate;renderList(qEl.value);
window.__fpRegistryCount=REG.length;
})();
