// Fly Stream by AdStream — 1,000 Google Search-style appliance repair
// campaigns running weekly (the Owner 2026-12-16), AdStream OS by Ad Share.
// Pool: 25 services x 65 coverage cities = 1,625 campaigns. Each ISO week a
// deterministic rotation of exactly 1,000 runs on the Fly Stream network
// (all embed platforms); the rest stand by and rotate in following weeks.
// House/partner-credit serving only: no cash spend, no invented impressions,
// clicks, revenue or partner ads. Locked facts only.
const SERVICES = [
  ['refrigerator-repair','Refrigerator Repair'],['freezer-repair','Freezer Repair'],
  ['ice-maker-repair','Ice Maker Repair'],['washer-repair','Washer Repair'],
  ['dryer-repair','Dryer Repair'],['oven-repair','Oven Repair'],
  ['range-repair','Range Repair'],['stove-repair','Stove Repair'],
  ['cooktop-repair','Cooktop Repair'],['dishwasher-repair','Dishwasher Repair'],
  ['microwave-repair','Microwave Repair'],['garbage-disposal-repair','Garbage Disposal Repair'],
  ['wine-cooler-repair','Wine Cooler Repair'],['double-oven-repair','Double Oven Repair'],
  ['front-load-washer-repair','Front-Load Washer Repair'],['top-load-washer-repair','Top-Load Washer Repair'],
  ['stackable-laundry-repair','Stackable Laundry Repair'],['trash-compactor-repair','Trash Compactor Repair'],
  ['range-hood-repair','Range Hood Repair'],['built-in-refrigerator-repair','Built-In Refrigerator Repair'],
  ['commercial-refrigerator-repair','Commercial Refrigerator Repair'],['walk-in-cooler-repair','Walk-In Cooler Repair'],
  ['commercial-ice-machine-repair','Commercial Ice Machine Repair'],['commercial-oven-repair','Commercial Oven Repair'],
  ['appliance-repair','Appliance Repair']];
const CITIES = [
  ['fort-lauderdale','Fort Lauderdale','Broward'],
  ['coral-springs','Coral Springs','Broward'],
  ['plantation','Plantation','Broward'],
  ['sunrise','Sunrise','Broward'],
  ['lauderhill','Lauderhill','Broward'],
  ['lauderdale-lakes','Lauderdale Lakes','Broward'],
  ['north-lauderdale','North Lauderdale','Broward'],
  ['tamarac','Tamarac','Broward'],
  ['davie','Davie','Broward'],
  ['pompano-beach','Pompano Beach','Broward'],
  ['oakland-park','Oakland Park','Broward'],
  ['margate','Margate','Broward'],
  ['hollywood','Hollywood','Broward'],
  ['pembroke-pines','Pembroke Pines','Broward'],
  ['miramar','Miramar','Broward'],
  ['deerfield-beach','Deerfield Beach','Broward'],
  ['coconut-creek','Coconut Creek','Broward'],
  ['dania-beach','Dania Beach','Broward'],
  ['cooper-city','Cooper City','Broward'],
  ['weston','Weston','Broward'],
  ['parkland','Parkland','Broward'],
  ['hallandale-beach','Hallandale Beach','Broward'],
  ['wilton-manors','Wilton Manors','Broward'],
  ['lighthouse-point','Lighthouse Point','Broward'],
  ['lauderdale-by-the-sea','Lauderdale by-the-Sea','Broward'],
  ['southwest-ranches','Southwest Ranches','Broward'],
  ['west-park','West Park','Broward'],
  ['pembroke-park','Pembroke Park','Broward'],
  ['hillsboro-beach','Hillsboro Beach','Broward'],
  ['sea-ranch-lakes','Sea Ranch Lakes','Broward'],
  ['lazy-lake','Lazy Lake','Broward'],
  ['west-palm-beach','West Palm Beach','Palm Beach'],
  ['boca-raton','Boca Raton','Palm Beach'],
  ['boynton-beach','Boynton Beach','Palm Beach'],
  ['delray-beach','Delray Beach','Palm Beach'],
  ['wellington','Wellington','Palm Beach'],
  ['jupiter','Jupiter','Palm Beach'],
  ['palm-beach-gardens','Palm Beach Gardens','Palm Beach'],
  ['lake-worth-beach','Lake Worth Beach','Palm Beach'],
  ['riviera-beach','Riviera Beach','Palm Beach'],
  ['greenacres','Greenacres','Palm Beach'],
  ['royal-palm-beach','Royal Palm Beach','Palm Beach'],
  ['palm-beach','Palm Beach','Palm Beach'],
  ['belle-glade','Belle Glade','Palm Beach'],
  ['palm-springs','Palm Springs','Palm Beach'],
  ['north-palm-beach','North Palm Beach','Palm Beach'],
  ['lake-park','Lake Park','Palm Beach'],
  ['miami','Miami','Miami-Dade'],
  ['hialeah','Hialeah','Miami-Dade'],
  ['miami-gardens','Miami Gardens','Miami-Dade'],
  ['miami-beach','Miami Beach','Miami-Dade'],
  ['north-miami','North Miami','Miami-Dade'],
  ['homestead','Homestead','Miami-Dade'],
  ['doral','Doral','Miami-Dade'],
  ['coral-gables','Coral Gables','Miami-Dade'],
  ['aventura','Aventura','Miami-Dade'],
  ['cutler-bay','Cutler Bay','Miami-Dade'],
  ['hialeah-gardens','Hialeah Gardens','Miami-Dade'],
  ['sunny-isles-beach','Sunny Isles Beach','Miami-Dade'],
  ['north-miami-beach','North Miami Beach','Miami-Dade'],
  ['sweetwater','Sweetwater','Miami-Dade'],
  ['florida-city','Florida City','Miami-Dade'],
  ['key-biscayne','Key Biscayne','Miami-Dade'],
  ['surfside','Surfside','Miami-Dade'],
  ['bal-harbour','Bal Harbour','Miami-Dade']];
const NEGATIVES = ['free','diy','parts only','manual','jobs','hiring','salary','wholesale','used for sale','rental'];
const CALLOUTS = ['$99 Diagnostic Credited','$210 Flat Labor','90-Day Parts + Labor','Mon-Fri 8am-7pm','Book Online Fast','Track My Tech'];
const SITELINKS = [
  { text:'Book Service', url:'https://topspeedserviceos.com/super-booking' },
  { text:'Create Account', url:'https://topspeedserviceos.com/signup' },
  { text:'Track My Tech', url:'https://topspeedserviceos.com/track' },
  { text:'Snap Diagnostics', url:'https://topspeedserviceos.com/speedy' },
  { text:'Service Areas', url:'https://topspeedserviceos.com/service-areas' },
  { text:'Offers & Rewards', url:'https://topspeedserviceos.com/offers-rewards' }];
const clip = (s,n)=>String(s).slice(0,n);
export function isoWeekKey(d=new Date()){
  const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y=t.getUTCFullYear(); const jan1=new Date(Date.UTC(y,0,1));
  const w=Math.ceil((((t-jan1)/86400000)+1)/7);
  return y+'-W'+String(w).padStart(2,'0');
}
function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
export const POOL_SIZE = SERVICES.length * CITIES.length; // 1625
export const WEEKLY_RUNNING = 1000;
function campaignAt(idx, week){
  const svc=SERVICES[Math.floor(idx/CITIES.length)], city=CITIES[idx%CITIES.length];
  const id='FS-'+String(idx+1).padStart(4,'0');
  const S=svc[1], C=city[1], commercial=S.startsWith('Commercial')||S.startsWith('Walk-In');
  const price = commercial ? 'Written Quote First' : '$99 Diagnostic Credited';
  const headlines=[clip(S+' in '+C,30),clip(C+' '+S,30),price,'Top Speed Appliance','Book Online in Minutes','90-Day Parts + Labor',clip('Fast '+S,30),'Mon-Fri 8am-7pm','Track My Tech Live','Snap Diagnostics',clip(S+' Near Me',30),'Create Free Account','The Faster, The Better','Call (844) 460-7038',clip(C+' Appliance Pros',30)];
  const descriptions=[
    clip(S+' in '+C+', FL. '+(commercial?'Approved written quote before work. ':'$99 diagnostic credited toward $210 flat labor. ')+'90-day parts+labor.',90),
    clip('Book '+S.toLowerCase()+' online, track your tech, Mon-Fri 8am-7pm. Call (844) 460-7038.',90),
    clip('Top Speed Appliance serves '+C+' ('+city[2]+' County). Snap Diagnostics with Speedy AI.',90),
    clip('Create a free account, book fast, get offers and rewards. '+price+'.',90)];
  const kw=S.toLowerCase(), cl=C.toLowerCase();
  const finalUrl='https://topspeedserviceos.com/super-booking?'+new URLSearchParams({
    utm_source:'flystream',utm_medium:'adstream-os',utm_campaign:id,ad_service:'flystream',
    ad_id:id,service:svc[0],city:city[0],week}).toString();
  return { id, name:'FlyStream | '+S+' | '+C+' | Search-Style Text', status:'RUNNING_WEEKLY',
    network:'Fly Stream by AdStream', platform:'AdStream OS by Ad Share', type:'Search-style responsive text ad',
    service:svc[0], serviceName:S, city:city[0], cityName:C, county:city[2]+' County, FL', week,
    adGroup:S+' — '+C, bidding:'Maximize conversions (house/partner credits, no cash spend set)',
    schedule:'Mon-Fri 8:00am-7:00pm America/New_York', rotation:'30-second Fly Stream rotation, all embed platforms',
    keywords:[{text:kw+' '+cl,match:'exact'},{text:kw+' near me',match:'exact'},
      {text:cl+' '+kw,match:'phrase'},{text:'appliance repair '+cl,match:'phrase'}],
    negativeKeywords:NEGATIVES, headlines, descriptions, finalUrl,
    displayUrl:'topspeedserviceos.com/'+city[0], call:'(844) 460-7038', callUrl:'tel:+18444607038',
    assets:{ callouts:CALLOUTS, sitelinks:SITELINKS,
      structuredSnippets:{ header:'Services', values:SERVICES.slice(0,10).map(s=>s[1]) },
      callAsset:'(844) 460-7038' },
    tracking:{ ad_service:'flystream', ad_id:id, impression:'/api/v1/adstream-os/events',
      booking:'Super Booking -> Book OS (single authority)', call:'call-click tracked; answered-call proof gated' } };
}
export function weeklyCampaigns(week=isoWeekKey()){
  const order=Array.from({length:POOL_SIZE},(_,i)=>i)
    .sort((a,b)=>hash(week+':'+a)-hash(week+':'+b));
  const running=new Set(order.slice(0,WEEKLY_RUNNING));
  return { week, pool:POOL_SIZE, runningCount:WEEKLY_RUNNING, standbyCount:POOL_SIZE-WEEKLY_RUNNING,
    services:SERVICES.length, cities:CITIES.length,
    campaigns:order.slice(0,WEEKLY_RUNNING).sort((a,b)=>a-b).map(i=>campaignAt(i,week)),
    isRunning:(idx)=>running.has(idx) };
}
export function campaignById(id, week=isoWeekKey()){
  const m=/^FS-(\d{1,4})$/i.exec(String(id||'')); if(!m) return null;
  const idx=Number(m[1])-1; if(idx<0||idx>=POOL_SIZE) return null;
  const c=campaignAt(idx,week); c.status=weeklyCampaigns(week).isRunning(idx)?'RUNNING_WEEKLY':'STANDBY_ROTATES_IN';
  return c;
}
export function campaignsSummary(week=isoWeekKey()){
  const w=weeklyCampaigns(week);
  return { week:w.week, pool:w.pool, running:w.runningCount, standby:w.standbyCount,
    services:w.services, cities:w.cities, network:'Fly Stream by AdStream (all embed platforms)',
    type:'Google Search-style responsive text campaigns', schedule:'Mon-Fri 8am-7pm ET, weekly rotation',
    feed:'/api/v1/adstream-os/campaigns/feed', list:'/api/v1/adstream-os/campaigns',
    note:'House/partner-credit serving. No cash spend set; no invented impressions, clicks or revenue.' };
}
