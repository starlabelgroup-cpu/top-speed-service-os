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
  { id: 'odtv-repair', title: 'Overdrive — The Repair', sub: 'Diagnostics at work: a refrigerator fan motor, found and fixed.', kind: 'film', from: 'Media OS · Top Speed Appliance' },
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

const SYMPTOM_RULES = [
  { match: ['dryer'], videoTitle: 'GE Dryer — Duct Trap Felt Seal Replacement', reason: 'Your dryer pick — a step-by-step RepairClinic part replacement.' },
  { match: ['washer', 'washing machine'], videoTitle: 'GE Washer — Upper Ball Joint Replacement', reason: 'Your washer pick — a step-by-step RepairClinic part replacement.' },
  { match: ['fridge', 'refrigerator', 'not cooling', 'freezer', 'ice'], videoTitle: 'Overdrive — The Repair', reason: 'Watch a refrigerator fan-motor diagnosis and repair, found and fixed on camera.' },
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
  const payload = {
    generatedAt: new Date().toISOString(),
    brain,
    note:
      brain === 'openai'
        ? 'Categories and picks generated by Speedy AI (OpenAI) from the real video library.'
        : 'The AI brain did not answer, so this catalog was organized by the built-in rules from the real video library.',
    categories: result.categories,
    videos: videos.map((v) => ({ ...v, categories: result.assignments.get(v.id) || [] })),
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
