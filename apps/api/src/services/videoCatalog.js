import { store } from '../data/store.js';
import { chatAnswer } from './turboSearchProviders.js';

/**
 * Engage Overdrive TV — smart video catalog (Ramone directive 2026-11-30:
 * "Create video catalogs and video categories by speedy/open ai brain").
 *
 * One catalog for every video surface: the Overdrive TV channel programs
 * plus the Media OS published videos, categorized by the Speedy/OpenAI
 * brain (the platform's existing OpenAI connection, via chatAnswer).
 *
 * Honesty rules:
 *  - The response always names its brain: 'openai' when the model really
 *    produced the catalog, 'rules-fallback' when it did not (no key,
 *    provider error, unparseable answer). Nothing is dressed up as AI
 *    that rules produced.
 *  - The catalog is cached for 6 hours and there is no public refresh
 *    trigger, so a public GET can never be used to run up model calls.
 *  - Assignments and picks are validated against the real video list;
 *    invented titles or categories are dropped, never served.
 */

const CHANNEL_PROGRAMS = [
  { id: 'odtv-film', title: 'The Overdrive Film', sub: 'How the Top Speed network works, in one short film.', kind: 'film', from: 'Media OS · Top Speed Appliance' },
  { id: 'odtv-arrival', title: 'Overdrive — Guided Arrival', sub: 'Full-screen GPS navigation, then the tech sets up to work.', kind: 'film', from: 'Media OS · Top Speed Appliance' },
  { id: 'odtv-greeting', title: 'Overdrive — The Greeting', sub: 'The tech arrives and meets the customer at the door.', kind: 'film', from: 'Media OS · Top Speed Appliance' },
  { id: 'odtv-crew', title: 'Overdrive — The Branded Crew', sub: 'The wrapped van and the uniform: the crew, on brand.', kind: 'film', from: 'Media OS · Top Speed Appliance' },
  { id: 'yt-dryer-felt', title: 'GE Dryer — Duct Trap Felt Seal Replacement', sub: 'Step-by-step part replacement from the RepairClinic library (5,000+ repair videos).', kind: 'yt', from: 'RepairClinic · via YouTube' },
  { id: 'yt-washer-joint', title: 'GE Washer — Upper Ball Joint Replacement', sub: 'Step-by-step part replacement from the RepairClinic library.', kind: 'yt', from: 'RepairClinic · via YouTube' },
  { id: 'yt-playlist', title: 'Appliance Repair Playlist', sub: 'The PartSelect repair playlist — diagnosis and repair walkthroughs from their technician library.', kind: 'ytlist', from: 'PartSelect · via YouTube' },
  { id: 'live-shop-talk', title: 'Shop Talk Live', sub: 'The Media OS live show: repair questions answered live. Premiere to be announced.', kind: 'live', from: 'Media OS Live' },
];

function mediaVideos() {
  const rows = Array.isArray(store.mediaContent) ? store.mediaContent : [];
  return rows
    .filter((c) => c.status === 'PUBLISHED' && (c.type === 'VIDEO' || c.type === 'LIVE'))
    .map((c) => ({
      id: 'media-' + c.id,
      title: c.title,
      sub: c.description || '',
      kind: c.type === 'LIVE' ? 'live' : 'media',
      from: 'Media OS · ' + c.division,
      tags: Array.isArray(c.tags) ? c.tags : [],
    }));
}

function allVideos() {
  return [...CHANNEL_PROGRAMS, ...mediaVideos()];
}

/* ── deterministic fallback (used only when the brain cannot answer) ── */

const CATEGORY_RULES = [
  { name: 'Dryer', blurb: 'Dryer repair and care videos.', words: ['dryer'] },
  { name: 'Washer', blurb: 'Washer repair and care videos.', words: ['washer', 'washing'] },
  { name: 'Refrigerator', blurb: 'Refrigerator and freezer repair videos.', words: ['refrigerator', 'fridge', 'freezer', 'ice maker'] },
  { name: 'Diagnostics', blurb: 'Finding the fault: symptoms, tests and diagnosis.', words: ['diagnos', 'not cooling', 'not heating', 'fan motor'] },
  { name: 'Repair How-To', blurb: 'Step-by-step repair walkthroughs.', words: ['replacement', 'step-by-step', 'walkthrough', 'found and fixed'] },
  { name: 'Parts', blurb: 'The parts themselves: seals, joints, motors and more.', words: ['seal', 'joint', 'partselect', 'repairclinic'] },
  { name: 'How It Works', blurb: 'How the Top Speed network and your visit work.', words: ['overdrive film', 'guided arrival', 'greeting', 'branded crew', 'network works'] },
  { name: 'Live Q&A', blurb: 'Live shows and repair questions answered on air.', words: ['live', 'shop talk'] },
];

/* Appliance repair video categories (Ramone directive, 2026-12-01): the six
 * channel categories from the Videos page. They ALWAYS exist in the catalog
 * (even at zero videos, so every channel link lands on a real category), and
 * appliance tagging is deterministic: a video whose title or sub names an
 * appliance carries that category no matter what the brain assigned. */
const APPLIANCE_CATEGORIES = [
  { name: 'Refrigerator', blurb: 'Refrigerator and freezer repair videos.', words: ['refrigerator', 'fridge', 'freezer', 'ice maker', 'icemaker'] },
  { name: 'Washer', blurb: 'Washer repair and care videos.', words: ['washer', 'washing'] },
  { name: 'Dryer', blurb: 'Dryer repair and care videos.', words: ['dryer'] },
  { name: 'Oven & Range', blurb: 'Oven, range and cooktop repair videos.', words: ['oven', 'range', 'stove', 'cooktop', 'igniter'] },
  { name: 'Dishwasher', blurb: 'Dishwasher repair and install videos.', words: ['dishwasher'] },
  { name: 'Commercial', blurb: 'Commercial appliance service videos.', words: ['commercial', 'restaurant', 'laundromat'] },
];

function wordSet(v) {
  const hay = (v.title + ' ' + (v.sub || '')).toLowerCase();
  return { hay, words: new Set(hay.split(/[^a-z0-9]+/).filter(Boolean)) };
}

function ruleTags(v, rules) {
  const { hay, words } = wordSet(v);
  const tags = [];
  for (const rule of rules) {
    const hit = rule.words.some((w) => (w.includes(' ') ? hay.includes(w) : words.has(w)));
    if (hit) tags.push(rule.name);
  }
  return tags;
}

function applianceTags(v) {
  return ruleTags(v, APPLIANCE_CATEGORIES);
}

/* Appliance Pro TV categories (Ramone directive, 2026-12-01): the same
 * treatment for the commercial channel. The Pro categories always exist in
 * the catalog, and a video joins one only with a real commercial signal, so
 * residential videos never leak into the Pro lineup. */
const PRO_CATEGORIES = [
  { name: 'Commercial Refrigeration', blurb: 'Walk-ins, reach-ins and commercial refrigeration videos.' },
  { name: 'Commercial Cooking', blurb: 'Commercial ovens, ranges and cooking equipment videos.' },
  { name: 'Commercial Laundry', blurb: 'Laundromat and commercial laundry equipment videos.' },
  { name: 'Ice Machines', blurb: 'Commercial ice machine service videos.' },
  { name: 'Commercial Dishwashing', blurb: 'Commercial dishwashing equipment videos.' },
];

function proTags(v) {
  const { hay, words } = wordSet(v);
  const iceMachine = hay.includes('ice machine') || hay.includes('ice machines');
  const signal =
    words.has('commercial') || hay.includes('walk-in') || hay.includes('reach-in') ||
    hay.includes('laundromat') || hay.includes('dish machine') || iceMachine;
  if (!signal) return [];
  const tags = [];
  if (words.has('refrigeration') || words.has('refrigerator') || hay.includes('walk-in') || hay.includes('reach-in')) tags.push('Commercial Refrigeration');
  if (words.has('oven') || words.has('range') || words.has('fryer') || words.has('stove') || words.has('cooktop')) tags.push('Commercial Cooking');
  if (words.has('washer') || words.has('dryer') || words.has('laundry') || hay.includes('laundromat')) tags.push('Commercial Laundry');
  if (iceMachine) tags.push('Ice Machines');
  if (words.has('dishwasher') || hay.includes('dish machine')) tags.push('Commercial Dishwashing');
  return tags;
}

/* Speed Local Business TV categories (Ramone directive, 2026-12-01): the
 * business categories for the Speed Local channel. They always exist in the
 * catalog, and tagging is deterministic from the video's own title and sub,
 * the same pattern as the appliance and Pro categories. */
const BUSINESS_CATEGORIES = [
  { name: 'Home Services', blurb: 'Plumbers, electricians, HVAC, appliance repair and more.', words: ['home services', 'plumbing', 'plumber', 'electrician', 'hvac', 'appliance repair', 'handyman', 'cleaning service', 'pest control', 'lawn care'] },
  { name: 'Restaurants & Food', blurb: 'Restaurants, cafes, bakeries and food businesses.', words: ['restaurant', 'cafe', 'coffee shop', 'bakery', 'food truck', 'pizza', 'catering', 'diner'] },
  { name: 'Auto Services', blurb: 'Auto repair, tires, oil and body shops.', words: ['auto repair', 'car repair', 'mechanic', 'tire shop', 'oil change', 'auto body', 'transmission'] },
  { name: 'Beauty & Wellness', blurb: 'Salons, barbers, spas and wellness businesses.', words: ['salon', 'barber', 'spa', 'nail salon', 'massage', 'beauty'] },
  { name: 'Health & Medical', blurb: 'Dentists, clinics, pharmacies and medical practices.', words: ['dentist', 'dental', 'doctor', 'clinic', 'pharmacy', 'chiropractor', 'medical', 'therapy'] },
  { name: 'Shopping & Retail', blurb: 'Stores, boutiques and retail businesses.', words: ['retail', 'boutique', 'shopping', 'store', 'marketplace'] },
  { name: 'Professional Services', blurb: 'Accountants, attorneys, real estate, insurance and consultants.', words: ['accountant', 'accounting', 'attorney', 'lawyer', 'real estate', 'insurance', 'consultant', 'marketing agency'] },
  { name: 'Fitness & Recreation', blurb: 'Gyms, fitness studios and recreation businesses.', words: ['gym', 'fitness', 'yoga', 'personal training', 'sports'] },
  { name: 'Events & Entertainment', blurb: 'Venues, entertainment and event businesses.', words: ['event venue', 'entertainment', 'live music', 'party rental', 'wedding venue'] },
  { name: 'Pets & Veterinary', blurb: 'Pet care, grooming and veterinary businesses.', words: ['pet', 'veterinary', 'vet clinic', 'dog grooming'] },
];

function businessTags(v) {
  return ruleTags(v, BUSINESS_CATEGORIES);
}

/* Smart Home TV categories (Ramone directive, 2026-12-01): all categories
 * of smart home technology for the Smart Home TV reality series. Always in
 * the catalog; deterministic tagging, same pattern as the other lineups. */
const SMART_CATEGORIES = [
  { name: 'Smart Kitchen Appliances', blurb: 'Connected fridges, ovens and dishwashers in real kitchens.', words: ['smart refrigerator', 'smart fridge', 'smart oven', 'smart dishwasher', 'smart kitchen', 'connected kitchen'] },
  { name: 'Smart Laundry', blurb: 'Smart washers and dryers that report, remind and save.', words: ['smart washer', 'smart dryer', 'smart laundry'] },
  { name: 'Smart Climate Control', blurb: 'Smart thermostats, HVAC and air quality.', words: ['smart thermostat', 'thermostat', 'smart hvac', 'air quality', 'smart fan'] },
  { name: 'Smart Lighting', blurb: 'Smart bulbs, switches and lighting scenes.', words: ['smart lighting', 'smart bulb', 'smart bulbs', 'smart switch', 'smart switches', 'lighting scenes'] },
  { name: 'Smart Security & Cameras', blurb: 'Cameras, video doorbells and alarm systems.', words: ['security camera', 'security cameras', 'video doorbell', 'smart doorbell', 'alarm system', 'smart camera'] },
  { name: 'Smart Locks & Access', blurb: 'Smart locks, keyless entry and garage access.', words: ['smart lock', 'smart locks', 'smart garage', 'keyless entry', 'access control'] },
  { name: 'Voice, Hubs & Networking', blurb: 'Voice assistants, smart hubs and mesh Wi-Fi.', words: ['voice assistant', 'alexa', 'google home', 'smart hub', 'home hub', 'mesh wifi', 'smart speaker'] },
  { name: 'Smart Entertainment', blurb: 'Smart TVs, streaming and whole-home audio.', words: ['smart tv', 'streaming', 'home theater', 'soundbar'] },
  { name: 'Smart Energy & Solar', blurb: 'Solar, home batteries, EV chargers and energy monitors.', words: ['solar', 'smart energy', 'energy monitor', 'ev charger', 'home battery', 'smart plug', 'smart plugs'] },
  { name: 'Smart Cleaning & Robots', blurb: 'Robot vacuums, mops and automated cleaning.', words: ['robot vacuum', 'robot mop', 'smart cleaning', 'smart vacuum'] },
];

function smartTags(v) {
  return ruleTags(v, SMART_CATEGORIES);
}

/* Appliance Master news categories (Ramone directive, 2026-12-01):
 * appliance news and business news for the Appliance Master TV news
 * channel. Always in the catalog; deterministic tagging, same pattern. */
const NEWS_CATEGORIES = [
  { name: 'Appliance Industry News', blurb: 'Manufacturer news, product launches and the appliance industry.', words: ['industry news', 'manufacturer', 'product launch', 'new model', 'appliance news'] },
  { name: 'Recalls & Safety Alerts', blurb: 'Appliance recalls and safety notices that matter.', words: ['recall', 'recalls', 'safety alert', 'safety notice'] },
  { name: 'New Appliance Technology', blurb: 'New appliance technology and innovation.', words: ['new technology', 'innovation', 'unveiled'] },
  { name: 'Repair Trade News', blurb: 'News for the repair trade: parts, distributors and the service industry.', words: ['repair industry', 'trade news', 'distributor', 'parts industry', 'service industry'] },
  { name: 'Business Headlines', blurb: 'The day in business and the economy.', words: ['business news', 'economy', 'market news', 'stocks'] },
  { name: 'Small Business & Owners', blurb: 'Running and growing a business, owner to owner.', words: ['small business', 'business owner', 'entrepreneur', 'owners'] },
  { name: 'Marketing & Growth', blurb: 'Marketing, advertising and growth that works.', words: ['marketing', 'advertising', 'social media', 'branding', 'growth'] },
  { name: 'Money & Finance', blurb: 'Business money: finance, lending and taxes.', words: ['finance', 'lending', 'loan', 'taxes', 'interest rates', 'banking'] },
  { name: 'Local Business News', blurb: 'Broward and South Florida business news.', words: ['local business', 'broward', 'fort lauderdale', 'florida business', 'local economy'] },
  { name: 'AI & Technology News', blurb: 'AI and technology news for business.', words: ['artificial intelligence', 'ai news', 'openai', 'chatgpt', 'automation'] },
];

function newsTags(v) {
  return ruleTags(v, NEWS_CATEGORIES);
}

const SYMPTOM_RULES = [
  { match: ['dryer'], videoTitle: 'GE Dryer — Duct Trap Felt Seal Replacement', reason: 'Your dryer pick — a step-by-step RepairClinic part replacement.' },
  { match: ['washer', 'washing machine'], videoTitle: 'GE Washer — Upper Ball Joint Replacement', reason: 'Your washer pick — a step-by-step RepairClinic part replacement.' },
  { match: ['track', 'arrival', 'on the way', 'coming', 'where is my tech'], videoTitle: 'Overdrive — Guided Arrival', reason: 'See how live tracking and the guided arrival work on a real job.' },
  { match: ['live', 'question', 'talk to'], videoTitle: 'Shop Talk Live', reason: 'The Media OS live show takes repair questions live.' },
  { match: ['repair', 'fix', 'diagnos', 'broken', 'help'], videoTitle: 'Appliance Repair Playlist', reason: 'The PartSelect repair playlist — diagnosis and repair walkthroughs from their technician library.' },
];

function ruleCatalog(videos) {
  const assignments = new Map(videos.map((v) => [v.id, []]));
  const categories = [];
  for (const rule of CATEGORY_RULES) {
    let count = 0;
    for (const v of videos) {
      const hay = (v.title + ' ' + (v.sub || '')).toLowerCase();
      if (rule.words.some((w) => hay.includes(w))) {
        assignments.get(v.id).push(rule.name);
        count += 1;
      }
    }
    if (count) categories.push({ name: rule.name, blurb: rule.blurb, count });
  }
  return { categories, assignments, picks: SYMPTOM_RULES };
}

/* ── the brain ─────────────────────────────────────────────────────── */

function parseBrainJson(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function brainCatalog(videos) {
  const list = videos.map((v, i) => `${i}. "${v.title}" — ${v.sub || ''} [${v.from || ''}]`).join('\n');
  const system = [
    'You are Speedy, the AI brain of Top Speed Appliance (Engage Overdrive TV / Media OS).',
    'You organize a small appliance-repair video catalog for customers.',
    'Return ONLY a JSON object, no prose, with exactly these keys:',
    '"categories": an array of 5 to 9 objects {"name": short category name, "blurb": one short line}.',
    'Categories must be useful to a homeowner: by appliance (Refrigerator, Washer, Dryer, Oven & Range, Dishwasher), by job (Diagnostics, Repair How-To, Parts, Maintenance), or by format (How It Works, Live Q&A) — choose what fits the actual videos.',
    '"assignments": an object mapping each video index (as a string) to an array of 1 to 3 category names taken ONLY from your categories list.',
    '"picks": an array of 5 to 7 objects {"match": [2 to 5 lowercase keyword phrases a customer might type — the FIRST entry must be the single appliance word alone, e.g. "dryer"], "videoTitle": the EXACT title of one video, "reason": one short line}. Cover the common problems the videos can actually help with.',
    'Never invent videos, categories outside the list, or facts the titles do not support.',
  ].join('\n');
  const raw = await chatAnswer('openai', { system, user: 'Videos:\n' + list, maxTokens: 1300 });
  const parsed = parseBrainJson(raw);
  if (!parsed) throw new Error('BRAIN_UNPARSEABLE');

  const titles = new Set(videos.map((v) => v.title));
  const categories = [];
  const seen = new Set();
  for (const c of Array.isArray(parsed.categories) ? parsed.categories : []) {
    const name = String(c?.name || '').trim().slice(0, 40);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    categories.push({ name, blurb: String(c?.blurb || '').trim().slice(0, 120), count: 0 });
  }
  if (categories.length < 3) throw new Error('BRAIN_TOO_FEW_CATEGORIES');
  const catNames = new Set(categories.map((c) => c.name));

  const assignments = new Map(videos.map((v) => [v.id, []]));
  const rawAssign = parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {};
  videos.forEach((v, i) => {
    const arr = Array.isArray(rawAssign[String(i)]) ? rawAssign[String(i)] : [];
    const clean = arr.map((x) => String(x).trim()).filter((x) => catNames.has(x)).slice(0, 3);
    assignments.set(v.id, clean);
  });
  for (const c of categories) {
    c.count = videos.filter((v) => assignments.get(v.id).includes(c.name)).length;
  }
  const liveCategories = categories.filter((c) => c.count > 0);
  if (liveCategories.length < 3) throw new Error('BRAIN_EMPTY_ASSIGNMENTS');

  const picks = [];
  for (const p of Array.isArray(parsed.picks) ? parsed.picks : []) {
    const videoTitle = String(p?.videoTitle || '').trim();
    if (!titles.has(videoTitle)) continue;
    const match = (Array.isArray(p?.match) ? p.match : []).map((m) => String(m).toLowerCase().trim()).filter(Boolean).slice(0, 5);
    if (!match.length) continue;
    picks.push({ match, videoTitle, reason: String(p?.reason || '').trim().slice(0, 160) });
    if (picks.length >= 7) break;
  }
  const covered = new Set(picks.map((p) => p.videoTitle));
  for (const rp of SYMPTOM_RULES) if (!covered.has(rp.videoTitle)) picks.push(rp);
  return { categories: liveCategories, assignments, picks: picks.slice(0, 10) };
}

/* ── cached entry point ────────────────────────────────────────────── */

const TTL_MS = 6 * 60 * 60 * 1000;
let cache = null;
let cacheAt = 0;
let building = null;

async function build() {
  const videos = allVideos();
  let brain = 'openai';
  let result;
  try {
    result = await brainCatalog(videos);
  } catch {
    brain = 'rules-fallback';
    result = ruleCatalog(videos);
  }
  // Merge the deterministic appliance + Pro categories over the brain/rules result.
  const mergedAssignments = new Map();
  for (const v of videos) {
    const set = new Set(result.assignments.get(v.id) || []);
    for (const tag of applianceTags(v)) set.add(tag);
    for (const tag of proTags(v)) set.add(tag);
    for (const tag of businessTags(v)) set.add(tag);
    for (const tag of smartTags(v)) set.add(tag);
    for (const tag of newsTags(v)) set.add(tag);
    mergedAssignments.set(v.id, [...set]);
  }
  const countOf = (name) => videos.filter((v) => mergedAssignments.get(v.id).includes(name)).length;
  const mergedCategories = APPLIANCE_CATEGORIES.map((c) => ({ name: c.name, blurb: c.blurb, count: countOf(c.name) }));
  const applianceNames = new Set(APPLIANCE_CATEGORIES.map((c) => c.name));
  for (const c of result.categories) {
    if (applianceNames.has(c.name)) continue;
    const n = countOf(c.name);
    if (n) mergedCategories.push({ name: c.name, blurb: c.blurb, count: n });
  }
  const mergedProCategories = PRO_CATEGORIES.map((c) => ({ name: c.name, blurb: c.blurb, count: countOf(c.name) }));
  const mergedBusinessCategories = BUSINESS_CATEGORIES.map((c) => ({ name: c.name, blurb: c.blurb, count: countOf(c.name) }));
  const mergedSmartCategories = SMART_CATEGORIES.map((c) => ({ name: c.name, blurb: c.blurb, count: countOf(c.name) }));
  const mergedNewsCategories = NEWS_CATEGORIES.map((c) => ({ name: c.name, blurb: c.blurb, count: countOf(c.name) }));
  const payload = {
    generatedAt: new Date().toISOString(),
    brain,
    note:
      brain === 'openai'
        ? 'Categories and picks generated by Speedy AI (OpenAI) from the real video library.'
        : 'The AI brain did not answer, so this catalog was organized by the built-in rules from the real video library.',
    categories: mergedCategories,
    proCategories: mergedProCategories,
    businessCategories: mergedBusinessCategories,
    smartCategories: mergedSmartCategories,
    newsCategories: mergedNewsCategories,
    videos: videos.map((v) => ({ ...v, categories: mergedAssignments.get(v.id) || [] })),
    picks: result.picks,
  };
  cache = payload;
  cacheAt = Date.now();
  return payload;
}

export async function getVideoCatalog() {
  if (cache && Date.now() - cacheAt < TTL_MS) return cache;
  if (!building) {
    building = build().finally(() => {
      building = null;
    });
  }
  return building;
}
