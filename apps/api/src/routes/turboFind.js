// Turbo AI (Discovery) — the discovery layer formerly named TurboFind, over the one Service OS (the Owner, 2026-12-11; renamed 2026-12-19, PT-718:
// "build all ... If I search I should find what I want").
// Public: GET /turbofind/search — read-only aggregator over EXISTING
//   sources only (Turbo Search corpus, live listings catalog, city/service
//   registry, Speedy knowledge base, Everywhere/PulseStreet catalogs,
//   Pepper Lists local index/feed, price book, referral, active banners).
//   No parallel store, no private data, parts detail staff-only.
// Staff:  GET /turbofind/console — per-route gate ONLY (shared /api/v1
//   prefix; never an unscoped router.use auth wall).
// Florida-only: 12 covered cities bookable, 65 published cities page-covered,
// rest of Florida standby, global staff-only/gated. Ads labelled AD and
// kept separate from organic. TurboFind tier prices PROPOSED, not adopted.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { turboSearch, turboStatus, speedyRecommendations } from '../services/turboSearch.js';
import { SERVICE_CATALOG, PRICE_BOOK, LISTINGS_META, citySlug, priceTermsFor } from '../services/listingsCatalog.js';
import { SERVICE_AREAS, PUBLISHED_CITIES } from '../config/serviceAreas.js';
import { searchKnowledge, knowledgeStats } from '../knowledge/index.js';
import { searchLocal } from '../services/plCatalog.js';
import { EVERYWHERE_PLACEMENT_FORMATS } from '../data/everywhereRegistry.js';
import { PULSE_CHANNELS } from '../services/pulseStreet.js';
import { store } from '../data/store.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const SITE = 'https://topspeedserviceos.com';
const BOOK = SITE + '/book?via=turbofind&source=TURBOFIND';
const PEPPER_BOOK = 'https://book-ai-livid.vercel.app/';
const PHONE = '(844) 460-7038';

export const TURBOFIND_CATEGORIES = ['Business','Manufacturing','Suppliers','Retail','Home services','Technology','Software','Agriculture','Logistics','Advertising','Finance','Real estate','Healthcare','Education','Media','Government','Research','Opportunities','Marketplaces','Open data'];
const V = (name, status, data, gate) => ({ name, status, data, gate: gate || null });
export const TURBOFIND_VIEWS = [
  V('Turbo AI Discovery','REAL','Console shell: views, coverage rings, source counts'),
  V('Web','REAL','Turbo AI Search corpus (public docs)','External web index gated: crawler egress isolation'),
  V('Deep','REAL','Corpus long-tail keyword results; no popularity claims'),
  V('Atlas','REAL','65 published cities / 131 landing pages / 12 covered cities'),
  V('Business','REAL','Live listings + Pepper Lists businesses'),
  V('Local','REAL','12 covered Florida cities first, then 65 published'),
  V('Factory','GATED','No real manufacturer records yet','Gated external index (TurboShield egress isolation first)'),
  V('Supply','GATED','Parts divisions manual-access (Marcone/Encompass); parts detail staff-only','No live supplier API'),
  V('Tech','REAL','Own platforms in corpus/knowledge'),
  V('API','REAL','Own documented APIs (Turbo AI Search, Turbo AI Discovery)','External API catalog gated'),
  V('Software','REAL','Own software surfaces in corpus/knowledge'),
  V('Market','REAL','Pepper Lists real listings + catalog feed'),
  V('Partner','REAL','Partner Network pilot framing','Outreach gated: lawyer review + city BTR + written contract'),
  V('Opportunity','GATED','No invented opportunities','Gated external index + legal review'),
  V('New','REAL','Freshest real records (active banners, listings)'),
  V('Alternative','REAL','Corpus-internal alternatives'),
  V('Intelligence','GATED','Staff-only: Traffic Truth + SEO Command','Staff console; external intel gated'),
  V('Enterprise','GATED','Needs RBAC + billing','Stripe NOT_CONNECTED; prices PROPOSED'),
  V('Ads','REAL','Everywhere/Ad Share formats + active banners, labelled AD'),
  V('Data','GATED','Own aggregate counts only','Third-party data licensing legal review'),
  V('Publisher','REAL','Everywhere embed kit / placement formats'),
  V('Monitor','REAL','Own-surface source counts/health in console'),
  V('Agents','GATED','12 agents named; staff-supervised proposals only','Approval-bound runtime'),
  V('Research','REAL','Speedy knowledge base + corpus','External sources gated'),
  V('Media','REAL','Own media surfaces in corpus/knowledge'),
  V('Archive','GATED','Own snapshots only','Web archives gated by source terms'),
  V('Open','REAL','Public pages + open listings/catalog feeds'),
];
export const TURBOFIND_GATES = [
  'Public web crawling: TurboShield restricted-egress isolation + SSRF/rebinding defense + malware screening + privacy-removal workflow',
  'Common Crawl adapter: build + terms/robots review, evidence per record',
  'Licensed search APIs: Owner-approved vendor + contract + budget (owner)',
  'ICANN CZDS zone files: ICANN approval per TLD (owner application)',
  'Certificate-transparency/registry/directory adapters: build + source terms review',
  'AI classification/query expansion at scale: provider cost approval, evidence-backed labels',
  'TurboGraph edges: evidence per edge, none inferred as fact',
  'Billing: Stripe NOT_CONNECTED (bank details owner step) + the Owner adopts PROPOSED prices',
  'turbofind.com/.ai domains: availability + trademark check + purchase approval (owner)',
  'Partner outreach: lawyer review + city business tax receipt + written contract',
];
const PROPOSED_PRICING = [
  { tier: 'Free', price: '$0', status: 'PROPOSED' },
  { tier: 'Discover Pro', price: '$19/mo', status: 'PROPOSED' },
  { tier: 'Business Pro', price: '$49/mo', status: 'PROPOSED' },
  { tier: 'Intelligence Pro', price: '$149/mo', status: 'PROPOSED' },
  { tier: 'Developer API', price: '$299/mo', status: 'PROPOSED' },
  { tier: 'Enterprise', price: 'Custom', status: 'PROPOSED' },
];

const STOP = new Set('the a an and or for to in of my me i is it how much do does can near please find search'.split(' '));
const SYN = { fridge:'refrigerator', freezer:'freezer ice maker', washer:'washing machine washer', dryer:'dryer', oven:'oven range stove', stove:'oven range', ac:'air conditioning', part:'parts', parts:'parts', price:'diagnostic cost price', cost:'diagnostic cost price', diagnostic:'diagnostic price', book:'book schedule appointment', repair:'repair fix' };
function tokens(q) { return String(q||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter((t)=>t && !STOP.has(t)); }
function expanded(q) { const t = tokens(q); const extra = t.flatMap((x)=>(SYN[x]||'').split(' ')).filter(Boolean); return [...new Set([...t, ...extra])]; }
function scoreText(qTokens, text) { const s = ' ' + String(text||'').toLowerCase() + ' '; let n = 0; for (const t of qTokens) if (s.includes(t)) n++; return n; }
function card(o) { return { title:o.title, snippet:o.snippet||'', url:o.url||SITE+'/turbofind', source:o.source, type:o.type||'result', coverage:o.coverage||'COVERED', category:o.category||'Home services', bookUrl:o.bookUrl||BOOK, score:o.score||0, sponsored:!!o.sponsored }; }

function listingsResults(qt) {
  const out = [];
  for (const s of SERVICE_CATALOG) {
    const sc = scoreText(qt, s.name+' '+s.slug+' '+s.blurb);
    if (sc>=2) out.push(card({ title:s.name, snippet:s.blurb+' '+priceTermsFor(s.segment), url:SITE+'/listings/services/'+s.slug, source:'live-listings', type:'service', score:sc+2 }));
  }
  return out.sort((a,b)=>b.score-a.score).slice(0,8);
}
function cityResults(q, qt) {
  const covered = new Set(SERVICE_AREAS.map((c)=>c.city.toLowerCase()));
  const out = [];
  for (const c of PUBLISHED_CITIES) {
    const sc = scoreText(qt, c.name+' '+c.county+' florida appliance repair');
    const named = q.toLowerCase().includes(c.name.toLowerCase());
    if (named || (sc>=2 && qt.some((t)=>c.name.toLowerCase().includes(t)))) {
      const isCovered = covered.has(c.name.toLowerCase());
      out.push(card({ title:'Appliance Repair in '+c.name+', FL', snippet:(isCovered?'Covered city — bookable now. ':'Published service page — booking confirmed by office. ')+c.county+' County, Florida. $99 diagnostic credited toward approved repair; flat $210 labor, parts separate.', url:SITE+'/locations/'+c.slug, source:'city-registry', type:'city', coverage:isCovered?'COVERED':'PAGE-ONLY', score:named?10:sc }));
    }
  }
  return out.sort((a,b)=>b.score-a.score).slice(0,8);
}
function priceResults(qt, q) {
  const rows = [
    { k:'diagnostic price cost how much fee repair labor', title:'Repair pricing — $99 diagnostic credited, $210 flat labor', snippet:PRICE_BOOK.residential+' Property managers: '+PRICE_BOOK.propertyManagers, url:SITE+'/schedule-service' },
    { k:'property manager landlord rental unit price', title:'Property-manager pricing — $45 / $185', snippet:PRICE_BOOK.propertyManagers, url:SITE+'/property-managers' },
    { k:'commercial business restaurant price quote', title:'Commercial pricing — custom written quote', snippet:PRICE_BOOK.commercial, url:SITE+'/commercial' },
    { k:'installation install price', title:'Installation pricing', snippet:PRICE_BOOK.installation||'Installation priced at the written quote.', url:SITE+'/appliance-installation' },
    { k:'referral refer friend earn credit', title:'Refer & Earn — you both save', snippet:'Your friend gets $25 off their first repair; you earn $25 per completed referral, $35 each at 5-9, $50 each at 10+, $100 bonus at 10 and $250 at 25. Credits good 12 months.', url:'https://www.appliancereferral.com/appliance-referral' },
    { k:'warranty guarantee', title:'90-day parts & labor warranty', snippet:'Every completed repair is backed by our 90-day parts & labor warranty.', url:SITE+'/faqs' },
    { k:'book schedule appointment oven refrigerator washer dryer repair', title:'Book a repair — Pepper Book / Book OS', snippet:'Book online in minutes, or let Pepper Book (AI booking manager) book it with you. Mon-Fri 8am-7pm. Call '+PHONE+'.', url:BOOK },
  ];
  return rows.filter((r)=>scoreText(qt, r.k+' '+r.title)>0).map((r)=>card({ title:r.title, snippet:r.snippet, url:r.url, source:r.k.includes('referral')?'referral':'price-book', type:'price', score:scoreText(qt,r.k)+3 })).sort((a,b)=>b.score-a.score).slice(0,6);
}
function catalogResults(qt) {
  const formats = Array.isArray(EVERYWHERE_PLACEMENT_FORMATS) ? EVERYWHERE_PLACEMENT_FORMATS : [];
  const channels = Array.isArray(PULSE_CHANNELS) ? PULSE_CHANNELS : [];
  const out = [];
  for (const f of formats) { const txt = JSON.stringify(f); const sc = scoreText(qt, txt+' advertising ads placement everywhere publisher'); if (sc>=2) out.push(card({ title:'Ad Share placement: '+(f.name||f.id||'format'), snippet:String(f.description||f.note||'Everywhere/Ad Share placement format. Sponsored inventory is labelled AD and never buys organic rank.'), url:SITE+'/everywhere', source:'everywhere-catalog', type:'advertising', category:'Advertising', score:sc })); }
  for (const c of channels) { const txt = typeof c==='string'?c:JSON.stringify(c); const sc = scoreText(qt, txt+' pulsestreet advertising screen'); if (sc>=2) out.push(card({ title:'PulseStreet channel: '+(c.name||c.id||c), snippet:'PulseStreet delivery channel in the owned advertising network. Labelled sponsored; organic rank untouched.', url:SITE+'/pulsestreet', source:'pulsestreet-catalog', type:'advertising', category:'Advertising', score:sc })); }
  return { results: out.sort((a,b)=>b.score-a.score).slice(0,8), formats: formats.length, channels: channels.length };
}
function bannerResults(qt) {
  const banners = (store.banners||[]).filter((b)=>b.active);
  const out = banners.filter((b)=>scoreText(qt, b.headline+' '+(b.copy||'')+' '+b.advertiserName)>0)
    .map((b)=>card({ title:'AD: '+b.headline, snippet:b.copy||'', url:b.ctaUrl||BOOK, source:'promotions-active-banners', type:'ad', category:'Advertising', sponsored:true, score:scoreText(qt,b.headline) }));
  return { results: out.slice(0,6), total: banners.length };
}

async function aggregate(q, opts={}) {
  const qt = expanded(q);
  const groups = [];
  const addGroup = (source, label, totalAvailable, results, note) => groups.push({ source, label, count: results.length, totalAvailable, note: note||null, results });

  // 1 Turbo Search corpus (public; parts filtered staff-only)
  let corpus = { results: [], sponsored: [], recommendations: [] }; let corpusTotal = 0; let partsHeld = 0;
  try {
    const st = turboStatus(); corpusTotal = st.documents || 0;
    const out = await turboSearch(q, { limit: 25 });
    corpus = out;
    const pub = (out.results||[]).filter((r)=>{ if (r.type==='part') { partsHeld++; return false; } return (r.kwScore||0)>0; });
    addGroup('turbo-search-corpus','Turbo AI Search corpus', corpusTotal, pub.slice(0,10).map((r)=>card({ title:r.title, snippet:r.snippet, url:r.url, source:'turbo-search-corpus', type:r.type, score:r.kwScore })), 'Public docs only; parts detail is staff-only ('+partsHeld+' part docs held from this public view). Embedded: '+(st.embeddedDocuments??'unknown')+'/'+corpusTotal+'.');
  } catch (e) { addGroup('turbo-search-corpus','Turbo AI Search corpus', corpusTotal, [], 'Unavailable this request: '+String(e.message||e)); }

  // 2 Live listings
  addGroup('live-listings','Live service listings', SERVICE_CATALOG.length, listingsResults(qt), SERVICE_CATALOG.length+' services · '+SERVICE_AREAS.length+' covered cities · providers read live on /listings.');
  // 3 City/service registry
  addGroup('city-registry','City & service registry (Florida)', PUBLISHED_CITIES.length, cityResults(q, qt), '12 COVERED bookable · 65 PAGE-ONLY published · rest of Florida STANDBY · global STAFF-ONLY.');
  // 4 Speedy knowledge
  try {
    const ks = knowledgeStats();
    const hits = searchKnowledge(q, 6).filter((h)=>h.score>=4);
    addGroup('speedy-knowledge','Speedy knowledge base', ks.total, hits.map((h)=>card({ title:h.entry.topic||h.entry.title||'Speedy knowledge', snippet:String(h.entry.answer||'').slice(0,320), url:SITE+'/ask-speedy', source:'speedy-knowledge', type:'knowledge', score:h.score })), 'Packs: '+JSON.stringify(ks.packs)+'. Full knowledge base searched read-only.');
  } catch (e) { addGroup('speedy-knowledge','Speedy knowledge base', 0, [], 'Unavailable: '+String(e.message||e)); }
  // 5 Pepper Lists feed/index
  try {
    const local = searchLocal(q, { limit: 10 });
    const res = (local.results||[]).filter((r)=>(r.score||0)>0).slice(0,8).map((r)=>card({ title:r.title, snippet:(r.blurb||'')+(r.priceGuide?' Typical price guide: '+r.priceGuide+'.':''), url:r.url||'https://pepperlists.com/', source:'pepper-lists-feed', type:r.kind||'listing', category:'Marketplaces', score:r.score }));
    addGroup('pepper-lists-feed','Pepper Lists listings & catalog feed', null, res, 'Real seller listings first in Pepper Lists search; catalog entries are product knowledge, not a seller price.');
  } catch (e) { addGroup('pepper-lists-feed','Pepper Lists listings & catalog feed', null, [], 'Unavailable: '+String(e.message||e)); }
  // 6 Everywhere/PulseStreet catalogs
  const cat = catalogResults(qt);
  addGroup('everywhere-pulsestreet-catalogs','Everywhere / PulseStreet catalogs', cat.formats+cat.channels, cat.results, cat.formats+' Everywhere placement formats · '+cat.channels+' PulseStreet channels. Sponsored labelled AD, separate from organic.');
  // 7 Promotions (active banners) — sponsored, separate
  const ban = bannerResults(qt);
  addGroup('promotions','Promotions (active campaigns, AD)', ban.total, ban.results, 'Active banner campaigns only, labelled AD.');
  // 8 Price book + referral
  const pr = priceResults(qt, q);
  addGroup('price-book-referral','Price book & referral', 7, pr, 'Locked repair book: $99 diagnostic credited / $210 flat labor; PM $45/$185; commercial custom quote; parts separate.');

  const organic = groups.filter((g)=>g.source!=='promotions').flatMap((g)=>g.results);
  // Dedupe by title+url, keep highest score
  const seen = new Map();
  for (const r of organic) { const k=(r.title+'|'+r.url).toLowerCase(); if(!seen.has(k)||seen.get(k).score<r.score) seen.set(k,r); }
  const results = [...seen.values()].sort((a,b)=>b.score-a.score).slice(0,30);
  const sponsored = [...(corpus.sponsored||[]).map((s)=>card({ title:'AD: '+(s.headline||s.title||'Sponsored'), snippet:s.copy||s.snippet||'', url:s.ctaUrl||s.url||BOOK, source:'everywhere-sponsored', type:'ad', sponsored:true })), ...ban.results];
  const partIntent = /\bpart|parts|element|motor|pump|belt|board|igniter\b/i.test(q);
  const bookIntent = /\bbook|schedule|appointment|repair|fix|not heating|not cooling|broken\b/i.test(q);
  const guidance = results.length ? null : {
    message: 'No exact match in the Florida index yet — never a dead end. Try the appliance + symptom (e.g. "dryer not heating"), add your Florida city, or tell Speedy what happened and we will route you.',
    suggestions: ['dryer not heating','refrigerator repair Fort Lauderdale','washer not draining','how much is the diagnostic','book oven repair'],
  };
  return {
    ok: true, query: q, engine: 'Turbo AI Discovery over Turbo AI Search + Service OS (read-only, one index authority)',
    count: results.length, results, groups: groups.map(({results:_,...g})=>({ ...g, results: g.results })),
    sponsored, recommendations: corpus.recommendations || speedyRecommendations(q, corpus.results||[]),
    coverage: { coveredCities: SERVICE_AREAS.map((c)=>c.city), publishedCities: PUBLISHED_CITIES.length, rings: [
      { ring:1, label:'COVERED', promise:'Bookable now', cities:SERVICE_AREAS.length },
      { ring:2, label:'PAGE-ONLY', promise:'Service pages live; booking confirmed by office', cities:PUBLISHED_CITIES.length },
      { ring:3, label:'STANDBY', promise:'Rest of Florida — waitlist/Ask Speedy, no booking promise' },
      { ring:4, label:'STAFF-ONLY', promise:'Global standby — internal research only' },
    ]},
    actions: { book: BOOK, pepperBook: PEPPER_BOOK, call: 'tel:+18444607038', phone: PHONE, askSpeedy: SITE+'/ask-speedy', tellSpeedy: SITE+'/tell-speedy', turboSearch: SITE+'/turbo-search?q='+encodeURIComponent(q), pepperAssist: 'Guided booking (Pepper Assist) on landing pages; TurboFind context: '+q },
    intent: { partIntent, bookIntent, partsNote: partIntent ? 'Parts detail/pricing is staff-only and priced at the written quote after diagnostic — book the $99 diagnostic (credited) or call '+PHONE+' and a technician confirms the exact part. No part price is invented here.' : null },
    guidance, categories: TURBOFIND_CATEGORIES, views: TURBOFIND_VIEWS,
  };
}

router.get('/turbofind/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 300);
  if (!q) return res.status(400).json({ ok:false, error:'q is required', guidance:{ message:'Search an appliance, symptom, city, service or price — e.g. "dryer not heating".', suggestions:['dryer not heating','refrigerator repair Fort Lauderdale','how much is the diagnostic'] }, actions:{ book:BOOK, pepperBook:PEPPER_BOOK, call:'tel:+18444607038', askSpeedy:SITE+'/ask-speedy', tellSpeedy:SITE+'/tell-speedy' } });
  try { res.json(await aggregate(q)); } catch (e) { res.status(500).json({ ok:false, error:'turbofind search failed', detail:String(e.message||e) }); }
});

router.get('/turbofind/console', ...staffGate, async (req, res) => {
  let sources = [];
  try { const st = turboStatus(); sources.push({ source:'turbo-search-corpus', total:st.documents, embedded:st.embeddedDocuments, byType:st.byType }); } catch(e){ sources.push({source:'turbo-search-corpus', error:String(e.message||e)}); }
  try { sources.push({ source:'speedy-knowledge', ...knowledgeStats() }); } catch(e){ sources.push({source:'speedy-knowledge', error:String(e.message||e)}); }
  sources.push(
    { source:'live-listings', services:SERVICE_CATALOG.length, coveredCities:SERVICE_AREAS.length, meta:LISTINGS_META },
    { source:'city-registry', publishedCities:PUBLISHED_CITIES.length, coveredCities:SERVICE_AREAS.length },
    { source:'everywhere-catalog', placementFormats:(EVERYWHERE_PLACEMENT_FORMATS||[]).length },
    { source:'pulsestreet-catalog', channels:(PULSE_CHANNELS||[]).length },
    { source:'promotions-active-banners', active:(store.banners||[]).filter((b)=>b.active).length },
    { source:'price-book', priceBook:PRICE_BOOK },
    { source:'pepper-lists-feed', note:'Searched live via searchLocal; real listings first.' },
  );
  res.json({ ok:true, name:'Turbo AI Discovery', area:116, views:TURBOFIND_VIEWS, categories:TURBOFIND_CATEGORIES,
    services:['TurboCrawler (GATED)','TurboRadar (GATED)','TurboIndex (REAL)','TurboClass (REAL keyword)','TurboDNA (partial)','TurboRank (REAL)','TurboGraph (GATED)','TurboVerify (partial)','TurboScan (GATED)','TurboFresh (partial)','TurboTranslate (Phase 3)','TurboAgent (staff-supervised)','TurboLink (REAL own corpus)','TurboSync (documented APIs)','TurboShield (gatekeeper)','TurboExplore (real corpus)'],
    agents:['Discovery','Classification','Verification','Relationships','Opportunity','Supplier','Competitor','Translation','Freshness','Security','Deduplication','Research'],
    divisions:['Search','Discovery','Intelligence','Data','Enterprise','Advertising','Infrastructure','Research'],
    modes:['All','Deep/low-visibility','Category','Capability/reverse','Popularity-independent (gated on measured data)','Global (staff-only)','Continuous','Paginated exploration','AI query expansion (gated)','Opportunities (gated)','Random','Unseen','Alternatives'],
    proposedPricing: PROPOSED_PRICING, gates: TURBOFIND_GATES, sources,
    floridaOnly:true, adsLabelled:true, partsStaffOnly:true, noParallelStore:true });
});

export default router;
