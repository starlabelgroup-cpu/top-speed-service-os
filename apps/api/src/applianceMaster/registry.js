/**
 * APPLIANCE MASTER (Area 160) — registry: the single source the console
 * and the app render from.
 *
 * Appliance Master is the industry-oversight brain of the Top Speed
 * ecosystem — "the crown jewel of the AI" (the Owner, 2026-12-19
 * 00:53 EST). It watches the APPLIANCE REPAIR INDUSTRY; Pepper Task
 * watches OUR systems; Speedy Task watches the CUSTOMER side.
 *
 * OPERATOR = Pepper (System Operations Manager runs it day to day).
 * BRAIN / ENGINE = Muse (the AI model powering its analysis) — the top
 * of the AI stack; Perplexity, Claude, ChatGPT (OpenAI) and Gemini work
 * under it (see STACK).
 *
 * FOUNDING DOCUMENTS (the Owner's own, on file in ~/workspace/user/files):
 * the "Top Speed Appliance Master AI" system prompt (2026-11-25) —
 * strategic research/analytics with verified-facts discipline — and its
 * batch mates (README_37 API starter + Codex brief, equipment_catalog_39
 * setup specification), BLUEPRINT_10 §11, MASTER_BLUEPRINT_17,
 * SPEC_32, SPEC_41 and the Network Master Blueprint. Section and domain
 * definitions follow THOSE documents; where they require data or
 * connections that do not exist yet, the state below says so plainly.
 *
 * DISCIPLINE (system prompt rules 1–3, 6): verified facts, sourced
 * claims, estimates and hypotheticals are always separated; nothing is
 * invented — no sources, prices, statistics, laws, balances or
 * connected data; no integration is claimed unless configured and
 * tested. Every domain below therefore carries its honest state.
 *
 * The Owner provides the production code files (2026-12-19 00:53 EST:
 * "I'll provide the code files for you to get it set up right now, so
 * you can upgrade it later"). The intake manifest at the bottom is the
 * upgrade map — each expected file replaces a NOT_CONFIGURED state
 * behind these same boundaries.
 */

export const SYSTEM = {
  id: 'appliance-master',
  area: 160,
  name: 'Appliance Master',
  fullName: 'Appliance Master — Industry Oversight & Intelligence OS',
  crownLine: 'The crown jewel of the AI (the Owner, 2026-12-19).',
  operator: 'Pepper — System Operations Manager (runs Appliance Master day to day)',
  brain: 'Muse — the AI model powering its analysis (top of the AI stack)',
  side: 'Professional side — staff only. Appliance Master watches the INDUSTRY; Pepper Task watches our systems; Speedy Task watches customers.',
  focus: 'Initial focus: Broward County, Florida (Master AI system prompt, 2026-11-25).',
  console: '/appliance-master',
  founded: '2026-12-19',
  directive: 'Ramone, voice call 2026-12-19 00:53–00:57 EST: "start working on the appliance master super intelligent system" · "needs to be run by Pepper. By Muse — Muse would be the brain of it" · "will work with all the other AIs" · "the crown jewel of the AI" · "With all the information, create the Appliance Master OS and the Appliance Master app" · super-advanced intelligence dashboards + decision layer, "from ads to different categories in appliance repair".',
};

/** The AI stack, top down (the Owner, 2026-12-19 00:53 EST). */
export const STACK = [
  { id: 'muse', name: 'Muse', role: 'Brain / orchestration — the top of the stack; powers Pepper and Appliance Master analysis.', state: 'ACTIVE', detail: 'Muse is the brain of this system and the engine Pepper runs on. This is the one engine live by architecture, not by API key.' },
  { id: 'perplexity', name: 'Perplexity', role: 'Live research with citations — industry news, regulations, competitor and market evidence.', state: 'PLANNED', detail: 'Named in the README_37 Codex brief as an optional provider adapter "gated by actual API support". No key or adapter exists yet; lands with the Owner\u2019s code files/keys.' },
  { id: 'claude', name: 'Claude', role: 'Deep analysis — long-form reasoning over gathered evidence.', state: 'PLANNED', detail: 'Named in the README_37 Codex brief as an optional provider adapter. Not connected; lands with the Owner\u2019s code files/keys.' },
  { id: 'openai', name: 'ChatGPT (OpenAI)', role: 'Generation + Speedy\u2019s existing engine — drafting, summarisation, structured output.', state: 'CONNECTED', detail: 'OpenAI is connected in the estate today: Speedy runs on it and a custom.openai connector exists. The Appliance Master adapter on top of it lands with the Owner\u2019s code files.' },
  { id: 'gemini', name: 'Gemini', role: 'Multimodal / large-context work — documents, images, long evidence sets.', state: 'PLANNED', detail: 'No Gemini key or adapter exists yet; lands with the Owner\u2019s code files/keys.' },
];

/** Repair categories (the Owner, 2026-12-19 00:57 EST: "from ads to
 * different categories in appliance repair"). Category-sensitive domains
 * carry one panel per category. */
export const CATEGORIES = [
  { id: 'refrigeration', name: 'Refrigeration', scope: 'Refrigerators, freezers, ice makers, wine coolers' },
  { id: 'laundry', name: 'Laundry', scope: 'Washers and dryers, residential and coin/commercial laundry' },
  { id: 'cooking', name: 'Cooking', scope: 'Ranges, ovens, cooktops, microwaves' },
  { id: 'dishwashers', name: 'Dishwashers', scope: 'Built-in, portable and drawer dishwashers' },
  { id: 'hvac-adjacent', name: 'HVAC-Adjacent', scope: 'Appliance-adjacent climate equipment at the trade boundary — monitored, never booked as an appliance service beyond Top Speed scope' },
  { id: 'commercial', name: 'Commercial', scope: 'Commercial kitchen and laundry equipment (Appliance Pro door)' },
];

/**
 * Oversight domains. Definitions follow the Master AI system prompt's
 * responsibility list and the founding documents. `categories: true`
 * means the domain carries per-category panels (CATEGORIES above).
 * Every domain's data state is honest: nothing is connected yet.
 */
export const SECTIONS = [
  {
    id: 'trends-demand', name: 'Industry Trends & Demand', categories: true,
    purpose: 'Appliance repair trends and demand movement — what is breaking, what customers are asking for, where demand is rising or cooling, by category and territory.',
    source: 'Live research engine (Perplexity — PLANNED) + internal demand signals from Speedy Task and Nearby when their feeds land.',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: research adapter + internal signal feeds. No trend data exists yet — none is shown.',
  },
  {
    id: 'brands-models', name: 'Brands & Models Intelligence', categories: true,
    purpose: 'Technical repair knowledge by brand and model: fault patterns, service documentation, error codes, reliability signals — the knowledge the field runs on.',
    source: 'Manufacturer / service documentation and the Appliance Genome line in SPEC_41 (models, components, specifications, fault patterns, verified outcomes).',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files and documentation sources. No brand or model dataset is loaded.',
  },
  {
    id: 'parts-supply', name: 'Parts & Supply Chain', categories: true,
    purpose: 'Parts availability, lead times, supplier movement and supply risk across categories — watched against Appliance Plus Parts Supply and the Plug parts workflow.',
    source: 'Internal parts systems exist (Appliance Plus store, Plug) as separate Service OS systems; no Appliance Master feed is wired into them yet.',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: parts feed connectors. No live availability or lead-time data is shown.',
  },
  {
    id: 'competitor-watch', name: 'Competitor Watch', categories: false,
    purpose: 'Competitive intelligence: who is competing in the service area, their offers, positioning and movement — sourced claims only, never invented quotes (system prompt rule 2).',
    source: 'Live research engine (Perplexity — PLANNED).',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: research adapter. No competitor data exists yet — none is shown.',
  },
  {
    id: 'compliance', name: 'Regulations, Licensing & Compliance', categories: false,
    purpose: 'Legal and regulatory research for the trade: licensing, permits, refrigerant and safety rules, consumer-protection requirements. Research only — licensed-professional review is flagged wherever the system prompt requires it (rule 5).',
    source: 'Live research engine (Perplexity — PLANNED) + official sources when configured.',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: research adapter and source list. No legal or regulatory content is loaded.',
  },
  {
    id: 'pricing-finance', name: 'Pricing, Finance & Market Benchmarks', categories: true,
    purpose: 'Pricing and market benchmarks, accounting and finance oversight, and investment / stock-and-bond research (system prompt responsibilities). Financial models show assumptions, formulas and sensitivity ranges (rule 4). Top Speed\u2019s own adopted prices never change from this console — new prices are PROPOSED to the Owner only.',
    source: 'Accounting connector exists in the estate (QuickBooks); no Appliance Master feed is wired. Market data needs the research adapter (PLANNED).',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: finance feed + market adapter. No balances, prices or market statistics are shown.',
  },
  {
    id: 'ads-marketing', name: 'Ads & Marketing Intelligence', categories: true,
    purpose: 'Advertising and marketing intelligence across the industry and our own channels — "from ads to different categories in appliance repair" (the Owner, 2026-12-19). What the market is promoting, where attention is moving, and how Top Speed campaigns compare. Google Ads account reads remain under the Owner\u2019s 2026-12-18 HOLD — this domain does not lift it.',
    source: 'Internal marketing systems (FlyStream / Ad Updates OS) exist as separate systems; external ad intelligence needs the research adapter (PLANNED).',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: marketing feeds + research adapter. No campaign or market data is shown.',
  },
  {
    id: 'operations-strategy', name: 'Service Operations & Strategic Planning', categories: false,
    purpose: 'Service-operations oversight and strategic planning for Top Speed Appliance and its network (system prompt responsibilities): capacity, coverage, service mix and the prioritised actions every report must end with (rule 7 — actions carry owners and KPIs).',
    source: 'Service OS is the live operations authority; Appliance Master reads nothing from it yet.',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: Service OS read feeds. No operational metrics are shown.',
  },
  {
    id: 'technology-tools', name: 'Technology, Tools & Innovation', categories: false,
    purpose: 'Technology and tools oversight for the trade — diagnostics technology, platforms and innovation movement (SPEC_41 Innovation OS line: AI vision/acoustic/predictive diagnostics, appliance passports, digital twins — recorded as industry direction, not as Top Speed claims).',
    source: 'Live research engine (Perplexity — PLANNED) + SPEC_41 founding document.',
    state: 'NOT_CONFIGURED', gate: 'Awaiting the Owner\u2019s code files: research adapter. No technology feed is connected.',
  },
];

/**
 * The decision layer (the Owner, 2026-12-19 00:57 EST: "super
 * intelligent knowledge to making decisions"). Findings roll up into
 * RECOMMENDED decisions. Appliance Master recommends; the Owner
 * decides and authorizes. Nothing here auto-executes.
 */
export const DECISION_LAYER = {
  rule: 'Appliance Master RECOMMENDS. Ramone decides and authorizes. A recommendation is presented to management with its reasoning and evidence labels — it is never executed by the system.',
  evidenceLabels: [
    { id: 'VERIFIED_FACT', name: 'Verified fact', detail: 'Established from a connected, identified source.' },
    { id: 'SOURCED_CLAIM', name: 'Sourced claim', detail: 'A third-party claim, always shown with its source.' },
    { id: 'ESTIMATE', name: 'Estimate', detail: 'A computed estimate — assumptions and formula shown (system prompt rule 4).' },
    { id: 'HYPOTHETICAL', name: 'Hypothetical', detail: 'An illustrative scenario, never presented as a forecast or a fact.' },
  ],
  shape: 'Every recommendation carries: the finding, its evidence items (each labelled above), the recommended decision, the reasoning, the owner who would execute it, and the KPI it moves (system prompt rule 7).',
  state: 'AWAITING_INTELLIGENCE',
  detail: 'The decision queue is empty — honestly. No oversight domain has a connected source yet, so no findings exist and no recommendations are presented. The queue fills when the Owner\u2019s code files connect the first sources.',
  queue: [],
};

/** Ask-the-brain — the Master AI system prompt's question surface. */
export const ASK = {
  name: 'Ask Appliance Master',
  purpose: 'Ask the brain a question across every oversight domain. Answers follow the system prompt: executive summary, verified evidence, market implications, risks, opportunities, financial scenarios, prioritised actions, sources and data gaps.',
  state: 'NOT_CONFIGURED',
  detail: 'The question surface is designed and present in both the OS console and the app. The answering endpoint is the production Master AI build (README_37 starter + Codex brief) and lands with the Owner\u2019s code files — until then no answer is generated and nothing is faked.',
};

/** Coordination map — every AI system Appliance Master works with
 * (the Owner, 2026-12-19 00:53 EST: "will work with all the other AIs").
 * States are honest: FOUNDATION = both systems exist, the link lands
 * with the code files; PLANNED = documented in his documents, not built;
 * NOT_LINKED = adjacency recorded, deliberately not merged. */
export const COORDINATION = [
  { id: 'speedy', name: 'Speedy (customer AI)', side: 'Customer', exchanges: 'IN: customer questions, symptom and diagnosis patterns, unanswered-question signals. OUT: verified industry knowledge and repair-guidance boundaries for customer answers.', state: 'FOUNDATION', detail: 'Speedy is live on OpenAI today. The Master link lands with the Owner\u2019s code files.' },
  { id: 'speedy-task', name: 'Speedy Task', side: 'Customer side — monitoring', exchanges: 'IN: customer behaviour, booking-funnel and friction signals from every website, platform and app. OUT: — (Speedy Task reports to management; Master consumes its signals).', state: 'FOUNDATION', detail: 'Speedy Task was established 2026-12-19 (APR-20261219-003). Its feed into Master is part of the code-file upgrade.' },
  { id: 'pepper-task', name: 'Pepper Task category agents', side: 'Professional side — our systems', exchanges: 'IN: the health state of our own systems, so an internal outage is never mistaken for a market signal. OUT: industry context for operations decisions.', state: 'FOUNDATION', detail: 'Pepper Task was established 2026-12-19 (APR-20261219-003) with an agent per category. Pepper operates both systems.' },
  { id: 'applianceman-agents', name: 'Appliance Man agent family (diagnostic / parts / pricing agents)', side: 'Professional — field intelligence', exchanges: 'IN: field diagnostic outcomes, parts usage, pricing outcomes. OUT: brand & model intelligence, parts and benchmark intelligence for the field.', state: 'FOUNDATION', detail: 'The agent family is live inside Appliance Intelligence. The Master link lands with the Owner\u2019s code files.' },
  { id: 'turbo-search', name: 'Turbo AI Search', side: 'Customer / discovery', exchanges: 'IN: search demand and query patterns. OUT: taxonomy and keyword intelligence (SPEC_32 search family).', state: 'FOUNDATION', detail: 'Turbo Search is live on the flagship. The Master link lands with the Owner\u2019s code files.' },
  { id: 'nearby', name: 'Nearby (Area 158)', side: 'Professional — local demand', exchanges: 'IN: local demand signals and qualified opportunities by territory. OUT: territory and market intelligence for targeting.', state: 'FOUNDATION', detail: 'Nearby\u2019s foundation is live (Area 158); its own automated sources are NOT_CONFIGURED. The Master link lands with the Owner\u2019s code files.' },
  { id: 'platform-ai-family', name: 'Platform AI family (SPEC_32)', side: 'Professional — domain AIs', exchanges: 'IN: operational signals from SpeedDiag AI, Dispatch AI, Book AI, Parts AI, Stock AI, Price AI, Media AI, Marketing AI, Property AI, Commercial AI, Finance AI and Quality AI. OUT: domain intelligence back to each.', state: 'PLANNED', detail: 'The family is documented in SPEC_32 (Top Speed 360 master specification). Links are planned with the code-file upgrade; no link is claimed live.' },
  { id: 'intelligence-hq', name: 'Intelligence HQ — Top Speed Intelligence 360', side: 'Professional — adjacent', exchanges: 'Adjacency recorded only. Intelligence HQ is the consent-first first-party data layer inside the Appliance Manager portal; Appliance Master is industry oversight. They are NOT merged.', state: 'NOT_LINKED', detail: 'Left unintegrated until the Owner directs it (establish-pass scope, 2026-12-19).' },
];

/**
 * Installation channels — where the Muse agent (Appliance Master's
 * brain) gets installed as those channels' approvals land (the Owner,
 * 2026-12-19 00:58 EST: "with Muse agent, installing there with
 * approval from Facebook"). States are the REAL gates, verified against
 * ~/workspace/facebook-developer-check/STATUS-2026-12-19.md. Nothing in
 * this system assumes channel access exists before its approvals land.
 */
export const INSTALLATION_CHANNELS = [
  {
    id: 'facebook', name: 'Facebook (Meta)', state: 'GATED — NOT INSTALLED',
    purpose: 'The Muse agent installed into Facebook under Meta\u2019s approval — the agent presence on the Meta surface, proceeding only as Meta\u2019s own approvals land.',
    gates: [
      { id: 'fb-reactivation', label: 'Owner reactivation tap — Meta Accounts Center connect link', state: 'SENT — AWAITING THE OWNER', detail: 'The connect link was sent to the Owner; the tap is his alone. Verified 2026-12-19: the Facebook connector is disconnected (dark since the 2026-12-05 lock/security event) and no Page data is reachable.' },
      { id: 'fb-business-verification', label: 'Meta business verification', state: 'IN REVIEW — NO DECISION', detail: 'Submitted 2026-11-27 for Top Speed Appliance, LLC (business ID 255137467445186). Last directly confirmed "In review" on 2026-12-01 / 2026-12-03; no approval or rejection has been recorded since. A Meta-side timeline, not a breakage.' },
      { id: 'fb-app-review', label: 'Meta App Review', state: 'NEVER SUBMITTED', detail: 'The one developer app on record is "Pepper Lists" (App ID 1692637982446729), still in Development mode, with no Facebook Login product or redirect URIs ever added. App Review has never been submitted; the Muse agent\u2019s Facebook installation proceeds only after reactivation, verification and review land in that order.' },
    ],
  },
];

/** Founding documents — the foundation was built FROM these. */
export const FOUNDING_DOCUMENTS = [
  { id: 'system-prompt-38', name: 'Top Speed Appliance Master AI — System Instructions', ref: '~/workspace/user/files/system-prompt_38_dd37.md (uploaded 2026-11-25)', gives: 'The system\u2019s responsibilities (repair trends, competitive intelligence, technical repair knowledge, service operations, marketing, accounting, finance, investments, stock/bond research, legal/regulatory research, strategic planning), its eight honesty rules, and its report shape. The console\u2019s domains and evidence labels follow it.' },
  { id: 'readme-37', name: 'Master AI API starter — README + Codex development brief', ref: '~/workspace/user/files/README_37_xla1.md (batch mate, 2026-11-25)', gives: 'The working OpenAI chat-API starter (POST /api/chat) and the Codex brief for the production platform: dashboard + persistent threads, PostgreSQL/Prisma store, RBAC + audit, provider adapters for Claude / Perplexity / Muse AI gated by actual API support, Service OS / Ads / accounting / dispatch / CRM integrations, report jobs and PDF exports. The README states plainly the starter is NOT production-ready — this console does not claim otherwise.' },
  { id: 'equipment-catalog-39', name: 'Setup equipment specification (CSV)', ref: '~/workspace/user/files/equipment_catalog_39_y4is.csv (batch mate, 2026-11-25)', gives: 'The physical setup specification the Master AI batch shipped with (corporate office, computers & IT, call center, dispatch command center, with budget ranges) — recorded as a founding document; it specifies facilities/equipment, not appliance data.' },
  { id: 'blueprint-10', name: 'Top Speed Live Search 3.0 — Master development blueprint', ref: '~/workspace/user/files/BLUEPRINT_10_v2d6.md · §11', gives: 'The ecosystem integration map: "Service OS is authoritative operations; Live Search is acquisition; Speedy AI assists" — and Appliance Master AI is a named integration of the search ecosystem.' },
  { id: 'master-blueprint-17', name: 'Engage Overdrive TV — Media OS blueprint', ref: '~/workspace/user/files/MASTER_BLUEPRINT_17_iag7.md', gives: 'The sibling media surface: channel 02 "Appliance Master TV — technician education" and the proposed "Appliance Master Live" programming block. A media sibling, not part of this oversight console.' },
  { id: 'spec-32', name: 'Top Speed 360 — Master specification', ref: '~/workspace/user/files/SPEC_32_y254.md', gives: '"Appliance Master AI research" in the AI family, alongside Speedy AI (universal assistant) and the domain AIs named in the coordination map. Also the Dec-18 master spec (sections 1–102) lists Appliance Master among the nine flagship media apps — a separate media deliverable, recorded here as a sibling, not built by this console.' },
  { id: 'spec-41', name: 'Top Speed Innovation OS', ref: '~/workspace/user/files/SPEC_41_3dtx.md', gives: '"Appliance Master provides intelligence" in the enterprise architecture (Service OS manages work orders; Speedy AI assists diagnostics; Appliance Master provides intelligence). Plus the diagnostics/research line (Appliance Genome, verified outcomes) behind Brands & Models, and an illustrative $79 tier — illustrative only, never an adopted price.' },
  { id: 'network-blueprint', name: 'Top Speed Appliance Network — Master Blueprint (PDF)', ref: '~/workspace/user/files/Top_Speed_Appliance_Network_Master_Blueprint_1_938z.pdf', gives: 'The network architecture the oversight serves. Recorded honestly: its extracted text carries no Appliance-Master-specific section — the Master role comes from the documents above.' },
  { id: 'news-channel-2026-12-01', name: 'Appliance Master news & business news channel (chat directive)', ref: 'Ramone, 2026-12-01: "Create the applianc master appliance news& business news channel with all categories and ask speedy ai"', gives: 'A documented sibling surface (news channel with all categories + Ask Speedy). Not part of this oversight console; awaits the Owner\u2019s direction as its own build.' },
];

/** Intake manifest — what the Owner's code files will upgrade. */
export const INTAKE = {
  location: '~/workspace/appliance-master-build/intake/',
  state: 'AWAITING_OWNER_CODE',
  detail: 'The Owner (2026-12-19 00:53 EST): "I\u2019ll provide the code files for you to get it set up right now, so you can upgrade it later." Each expected item below names the state it replaces when it lands. Keys and credentials are always the Owner\u2019s step — they are never collected in chat or stored in this repo.',
  expected: [
    { slot: 'engine-adapters/', item: 'Provider adapters + keys for Perplexity, Claude and Gemini (README_37 brief: adapters gated by actual API support)', upgrades: 'STACK rows Perplexity / Claude / Gemini: PLANNED → CONNECTED; unlocks live research and deep analysis.' },
    { slot: 'platform/', item: 'The production Master AI platform code (extends the README_37 starter: dashboard + persistent chat threads, PostgreSQL/Prisma store, RBAC, audit logging, report jobs, PDF exports)', upgrades: 'ASK surface: NOT_CONFIGURED → live; report generation per the system prompt\u2019s report shape.' },
    { slot: 'research-feeds/', item: 'Research feed configuration and source lists (industry, regulatory, competitor, market sources)', upgrades: 'Trends & Demand, Competitor Watch, Compliance, Technology & Tools: NOT_CONFIGURED → live data.' },
    { slot: 'data-connectors/', item: 'Data connectors: Service OS read feeds, accounting (QuickBooks), parts systems, marketing systems, Speedy Task / Nearby signal feeds', upgrades: 'Parts & Supply Chain, Pricing & Finance, Ads & Marketing, Operations & Strategy: NOT_CONFIGURED → live data; coordination links: FOUNDATION → LIVE.' },
    { slot: 'reports/', item: 'Report templates, schedules and KPI definitions (system prompt rule 7: actions with owners and KPIs)', upgrades: 'The decision layer: AWAITING_INTELLIGENCE → findings roll up into recommended decisions for management.' },
  ],
};

/** Honest gates, shown on the console — never hidden. */
export const GATES = [
  { id: 'owner-code-files', label: 'Owner production code files', state: 'AWAITING_OWNER_CODE', detail: 'Per the Owner (2026-12-19 00:53 EST): "I\u2019ll provide the code files." The OS, app, dashboards and decision framework are built to receive them behind the existing boundaries.' },
  { id: 'live-research', label: 'Live research engine', state: 'NOT_CONFIGURED', detail: 'No live research connector is configured (system prompt rules 3 + 6). Perplexity is PLANNED; nothing in this console performs live web research today.' },
  { id: 'perplexity', label: 'Perplexity adapter', state: 'PLANNED', detail: 'Lands with the Owner\u2019s code files/keys.' },
  { id: 'claude-engine', label: 'Claude adapter', state: 'PLANNED', detail: 'Lands with the Owner\u2019s code files/keys. (Muse the brain is ACTIVE by architecture — this gate is the separate Claude API adapter in the stack.)' },
  { id: 'gemini', label: 'Gemini adapter', state: 'PLANNED', detail: 'Lands with the Owner\u2019s code files/keys.' },
  { id: 'production-platform', label: 'Production Master AI platform', state: 'NOT_BUILT', detail: 'The README_37 starter is a working API starter that states plainly it is not production-ready. The production platform (auth, RBAC, persistent store, audit) is the code-file upgrade.' },
  { id: 'figma-logo', label: 'Appliance Master logo (Figma)', state: 'AWAITING_FIGMA', detail: 'No Appliance Master board exists in the Super App Logos Figma file yet — the Figma creation pass is adding one. The app carries a neutral placeholder tile until that export lands; the Dec-17 script-suite artwork is NOT used.' },
];

export const HONESTY = [
  'No oversight domain has a connected data source yet — every panel renders its designed NOT_CONFIGURED state naming what is missing. No statistics, prices, quotes or laws are invented (Master AI system prompt, rules 1–3).',
  'Of the AI stack, only Muse (the brain, by architecture) is ACTIVE and OpenAI is CONNECTED in the estate. Perplexity, Claude and Gemini are PLANNED — they are never presented as connected (rule 6).',
  'The decision queue is empty because no findings exist yet. Appliance Master will RECOMMEND; Ramone decides and authorizes.',
  'This console is staff-only. Signed out, the workstation shows only the customer front door; no customer menu carries this system.',
];
