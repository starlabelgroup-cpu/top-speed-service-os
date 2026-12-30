/**
 * Spider Web Ad Networks — connector registry (PT-893, Ramone's direct
 * order 2026-12-30 02:48 EST: "Now all these ads systems must have
 * connectors for other providers and partners integrations on their
 * platforms and on service OS"; named by Ramone 2026-12-30 02:49 EST:
 * the SPIDER WEB AD NETWORKS; scope confirmed 02:50 EST: "It covers
 * all ad systems and platforms" + "Including flywheel ai advertising
 * and advertising services").
 *
 * This module is the registry model for the connector layer: every Top
 * Speed ad system, the providers and partners that can connect to it,
 * the platforms Top Speed ads run on, and the named gaps where a
 * platform's hooks cannot be wired yet. Each connector is registered
 * against its system AND its platform reality.
 *
 * HONESTY RULES (estate standard, never violated here):
 *  - A connector reads NOT_CONFIGURED until a real credential or a real
 *    signed program exists. Env presence alone upgrades a state only
 *    to CREDENTIALS_PRESENT_UNVERIFIED — presence is not a connection.
 *  - Every NOT_CONFIGURED connector names its exact gate: the Ramone
 *    step (account, OAuth, agreement, funding, hosting) that unlocks
 *    it. Pepper's part is the built, ready connector; the account
 *    authorization is his.
 *  - NO MIXING (Ramone, 2026-12-30 02:47 EST: "Never mix ads systems
 *    unless authorized"): each connector serves its own system only.
 *    Nothing in this registry moves a creative, a feed, or a budget
 *    between systems.
 *
 * Connector credentials for the Spider Web intake/webhook layer itself
 * live ONLY in the API environment (SPIDER_WEB_<SYSTEM>_CONNECTOR_KEY /
 * SPIDER_WEB_<SYSTEM>_WEBHOOK_SECRET). No value is ever stored here.
 */

const NOT_CONFIGURED = 'NOT_CONFIGURED';
const PRESENT_UNVERIFIED = 'CREDENTIALS_PRESENT_UNVERIFIED';

/**
 * Connector shape:
 *   key         stable id within its system
 *   name        display name
 *   kind        provider | partner-program | platform | ad-serving
 *   auth        how the real connection authenticates
 *   env         env var NAMES that evidence a configured credential
 *               (empty for program/platform connectors, whose state is
 *               a signed agreement or a deployment, not a variable)
 *   stateSource 'env' | 'program' | 'platform' | 'registry' | 'local'
 *   state       fixed state for non-env sources (honest, hand-kept)
 *   gate        the exact step that unlocks it, naming whose step it is
 */
export const SPIDER_WEB_SYSTEMS = [
  {
    key: 'super-fly',
    name: 'Super Fly AdStream (Google Ads system)',
    owner: 'AdStream Technologies',
    osSurface: 'Live on the Service OS: GET /api/v1/super-fly/health, /playlist, /go/:slug, /ad/:slug, staff /summary (routes/superFlyStream.js). Header player + sidebar box on the flagship; band on the satellite doors.',
    ownPlatform: 'Standalone Super Fly platform (own database, campaign approval workflow, Google Ads adapter) built locally; public hosting rides the PT-776 queue.',
    connectorKeyEnv: 'SPIDER_WEB_SUPER_FLY_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_SUPER_FLY_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'google-ads', name: 'Google Ads', kind: 'provider',
        auth: 'Developer token + OAuth (owner)',
        env: ['GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_LOGIN_CUSTOMER_ID'],
        stateSource: 'env',
        gate: 'Ramone completes the Google Ads developer-token + OAuth authorization. Campaign on/off and spend stay owner-only; nothing launches from a connector.',
      },
      {
        key: 'apple-search-ads', name: 'Apple Search Ads', kind: 'provider',
        auth: 'Apple Search Ads account + OAuth grant (owner)',
        env: [],
        stateSource: 'program', state: NOT_CONFIGURED,
        gate: 'Ramone opens an Apple Search Ads account for the business and grants API access.',
      },
    ],
  },
  {
    key: 'ad-visuals',
    name: 'Ad Visuals (incl. Ad Updates)',
    owner: 'Top Speed Advertising',
    osSurface: 'Live on the Service OS: GET /api/v1/ad-visuals (+ /search, /:id) library reads and the streaming rotation GET /api/v1/stream/playlist + /current + /art/:id with POST /api/v1/stream/events telemetry (routes/adVisuals.js, routes/stream.js). Footer-only on the flagship (Ramone, 2026-12-30 02:46 EST).',
    ownPlatform: 'Ad Visuals OS audience system is a local PT-770 system; the Service OS serves the library + rotation today.',
    connectorKeyEnv: 'SPIDER_WEB_AD_VISUALS_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_AD_VISUALS_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'zillow', name: 'Zillow (Ad Updates)', kind: 'provider',
        auth: 'Zillow advertising partner account (owner)',
        env: ['ZILLOW_PARTNER_ACCOUNT_ID'],
        stateSource: 'env',
        gate: 'Ramone opens/approves the Zillow advertising account and its funding; the drafted campaign stays unlaunched until he funds it.',
      },
      {
        key: 'realtor', name: 'Realtor.com (Ad Updates)', kind: 'provider',
        auth: 'Realtor.com advertising account (owner)',
        env: ['REALTOR_PARTNER_ACCOUNT_ID'],
        stateSource: 'env',
        gate: 'Ramone decides the Realtor.com county flight (a $5,000 floor was quoted 2026-12-21; a hold reply is drafted unsent) and opens the account.',
      },
      {
        key: 'accuweather', name: 'AccuWeather', kind: 'provider',
        auth: 'AccuWeather advertising account (owner)',
        env: ['ACCUWEATHER_PARTNER_ACCOUNT_ID'],
        stateSource: 'env',
        gate: 'Ramone decides the AccuWeather display buy (options from $7.50 CPM quoted 2026-12-21) and opens the account.',
      },
    ],
  },
  {
    key: 'pulsestream-x',
    name: 'PulseStream X (display + video)',
    owner: 'PulseStreet',
    osSurface: 'Live on the Service OS: routes/pulsestream.js (health with env gates, connect, catalog, rotation, advertiser-placements, house display/video) and routes/pulsestreamConnect.js (Enterprise + Corporate Connect, fully gated 503 until its keys exist).',
    ownPlatform: 'PulseStream full-code package is local; publisher distribution is Florida-only, prospects only — no agreements, none serving.',
    connectorKeyEnv: 'SPIDER_WEB_PULSESTREAM_X_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_PULSESTREAM_X_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'publisher-partners', name: 'Publisher partner program (16 prospects)', kind: 'partner-program',
        auth: 'Written consent + domain verification per publisher',
        env: [],
        stateSource: 'program', state: NOT_CONFIGURED,
        gate: 'Each publisher signs consent and verifies its domain before serving; today 16 prospects, zero agreements.',
      },
      {
        key: 'flystream-provider', name: 'FlyStream video provider', kind: 'provider',
        auth: 'Provider API key',
        env: ['FLYSTREAM_PROVIDER_KEY'],
        stateSource: 'env',
        gate: 'Ramone opens the video/broadcast provider account; text rotation works without it and no broadcast is claimed until it exists.',
      },
      {
        key: 'pulsestream-connect', name: 'PulseStream Connect Enterprise / Corporate Connect', kind: 'platform',
        auth: 'Admin key + service key + signing key',
        env: ['PULSESTREAM_CONNECT_ADMIN_KEY', 'PULSESTREAM_CONNECT_SERVICE_KEY', 'PULSESTREAM_CONNECT_SIGNING_KEY'],
        stateSource: 'env',
        gate: 'Ramone provisions the Connect keys plus a persistent hosted database behind TLS (the codex contract needs a persistent volume, not serverless storage).',
      },
      {
        key: 'stripe', name: 'Stripe (paid inventory)', kind: 'provider',
        auth: 'Stripe secret key',
        env: ['STRIPE_SECRET_KEY'],
        stateSource: 'env',
        gate: 'Owner bank-details step; no paid inventory until publisher consent, viewability, fraud and reconciliation checks pass.',
      },
      {
        key: 'pulsestream-database', name: 'PulseStream database', kind: 'platform',
        auth: 'Postgres connection (owner hosting step)',
        env: ['PULSESTREAM_DATABASE_URL'],
        stateSource: 'env',
        gate: 'Ramone provisions the PulseStream Postgres database; writes stay 503 until it exists — records are never faked in memory.',
      },
    ],
  },
  {
    key: 'low-fly',
    name: 'Low Fly Stream (partner / local-news tier)',
    owner: 'AdStream Technologies',
    osSurface: 'Live on the Service OS: routes/lowFlyStream.js (health, playlist, go/ad/convert with partner-tagged links, staff summary with the partner registry + embed snippets). Staff console /low-fly only; partner placements carry partner + placement codes into Ad GPS.',
    ownPlatform: 'The partner tier of the Top Speed ad network; partner websites embed one issued snippet — no partner code, no render.',
    connectorKeyEnv: 'SPIDER_WEB_LOW_FLY_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_LOW_FLY_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'partner-websites', name: 'Partner websites (local news + local sites)', kind: 'partner-program',
        auth: 'Signed placement agreement; console-issued partner + placement codes',
        env: [],
        stateSource: 'program', state: NOT_CONFIGURED,
        gate: 'Each partner signs the Low Fly placement agreement; placements are then issued from the staff console. The registry pattern is live — no partner is connected until one signs.',
      },
      {
        key: 'ad-gps-persistence', name: 'Ad GPS tracking persistence', kind: 'platform',
        auth: 'Ad GPS database (owner hosting step)',
        env: ['AD_GPS_DATABASE_URL'],
        stateSource: 'env',
        gate: 'Ramone provisions the Ad GPS database URL; until then Low Fly events are session-scoped — reported, never faked.',
      },
    ],
  },
  {
    key: 'retargeting',
    name: 'Retargeting Ad OS (Rebook AI + Rebuy AI)',
    owner: 'Top Speed Retargeting',
    osSurface: 'No Service OS router — the Retargeting platform is standalone (pixel events, decision API, S2S conversion postbacks with site secret + dedup keys). The Spider Web connector layer on the Service OS is this registry plus the per-system intake/webhook endpoints; the platform keeps its own plumbing.',
    ownPlatform: 'Standalone platform with its own database (retargeting), built + drilled locally 2026-12-24 (PT-801/804); public hosting rides the PT-776 gate family.',
    connectorKeyEnv: 'SPIDER_WEB_RETARGETING_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_RETARGETING_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'google-ads-export', name: 'Google Ads audience export', kind: 'provider',
        auth: 'Developer token + OAuth (owner), inside the Retargeting platform',
        env: [],
        stateSource: 'platform', state: NOT_CONFIGURED,
        gate: 'Ramone connects Google Ads in the Retargeting platform (developer token + OAuth); the export adapter stays NOT_CONFIGURED until then and audience packages are generated locally only.',
      },
      {
        key: 'meta-capi', name: 'Meta Conversions API audience export', kind: 'provider',
        auth: 'Meta CAPI access token + pixel/dataset ID (owner), inside the Retargeting platform',
        env: [],
        stateSource: 'platform', state: NOT_CONFIGURED,
        gate: 'Ramone provides the Meta CAPI access token + pixel/dataset ID in the Retargeting platform; the send path refuses until credentials exist.',
      },
      {
        key: 'standalone-hosting', name: 'Retargeting platform hosting', kind: 'platform',
        auth: 'Neon database + Vercel project (owner steps)',
        env: [],
        stateSource: 'platform', state: NOT_CONFIGURED,
        gate: 'Ramone creates the Neon retargeting database and the Vercel project per the platform RUNBOOK, then sets DATABASE_URL / JWT_SECRET / PUBLIC_API_BASE; collection stays in the PT-776 queue until then.',
      },
    ],
  },
  {
    key: 'flywheel-ai',
    name: 'Flywheel AI Advertising',
    owner: 'Flywheel AI Platform (Ad Central / AdShare / AdStream / AdField)',
    osSurface: 'Live on the Service OS: routes/flywheelBridge.js (health, playlist, event ingest, staff publish into the stream overlay) and routes/flywheel.js (referrals, reviews, metrics). Published Flywheel ads join the stream rotation additively; the base rotation is never modified.',
    ownPlatform: 'Flywheel AI Advertising Platform is a standalone platform built locally (flywheel-build); its production repo is one of the PT-803 owner-created repos (flywheel-ai-platform) — platform-side connector hooks are a named gap on that gate (see SPIDER_WEB_GAPS).',
    connectorKeyEnv: 'SPIDER_WEB_FLYWHEEL_AI_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_FLYWHEEL_AI_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'flywheel-platform-api', name: 'Flywheel standalone API', kind: 'platform',
        auth: 'Hosted Flywheel API URL',
        env: ['FLYWHEEL_API_URL'],
        stateSource: 'env',
        gate: 'Flywheel platform hosting — its production repo is created by Ramone (PT-803); the Service OS bridge works without it because publishing flows through the staff gate.',
      },
      {
        key: 'flywheel-database', name: 'Flywheel database (persistence)', kind: 'platform',
        auth: 'Postgres connection (owner hosting step)',
        env: ['FLYWHEEL_DATABASE_URL'],
        stateSource: 'env',
        gate: 'Ramone provisions the Flywheel database; overlay + bridge events are session-scoped until then.',
      },
      {
        key: 'kevel', name: 'Kevel (ad serving)', kind: 'ad-serving',
        auth: 'Kevel account + API key + network ID (owner)',
        env: [],
        stateSource: 'registry', state: NOT_CONFIGURED,
        gate: 'Ramone opens a Kevel account (kevel.com); the Ad Providers registry (Ad Studio, Phase 1 request workflow) tracks it — no provider API is called and no credentials are stored until Phase 2 per provider.',
      },
      {
        key: 'adbutler', name: 'AdButler (ad serving)', kind: 'ad-serving',
        auth: 'AdButler account + API key (owner)',
        env: [],
        stateSource: 'registry', state: NOT_CONFIGURED,
        gate: 'Ramone starts an AdButler account (adbutler.com); tracked in the Ad Providers registry — live serving starts when the API key is added in Phase 2.',
      },
      {
        key: 'google-ad-manager', name: 'Google Ad Manager (ad serving)', kind: 'ad-serving',
        auth: 'Approved Google Ad Manager account + network code (owner)',
        env: [],
        stateSource: 'registry', state: NOT_CONFIGURED,
        gate: 'A Google Ad Manager account must exist and be approved for the business (sign-up at admanager.google.com, approval is Google\u2019s call); tracked in the Ad Providers registry.',
      },
      {
        key: 'springserve', name: 'SpringServe (Magnite) — video/CTV', kind: 'ad-serving',
        auth: 'Enterprise agreement (owner-only)',
        env: [],
        stateSource: 'registry', state: NOT_CONFIGURED,
        gate: 'SpringServe is enterprise-only: an agreement with Magnite comes first (owner-only); tracked in the Ad Providers registry once it exists.',
      },
      {
        key: 'freewheel', name: 'FreeWheel — video/CTV', kind: 'ad-serving',
        auth: 'Enterprise agreement (owner-only)',
        env: [],
        stateSource: 'registry', state: NOT_CONFIGURED,
        gate: 'FreeWheel is enterprise-only and sales-led: an agreement with FreeWheel comes first (owner-only); tracked in the Ad Providers registry once it exists.',
      },
    ],
  },
  {
    key: 'advertising-services',
    name: 'Advertising Services (Top Speed Advertising Division, PT-864)',
    owner: 'Top Speed Advertising Division',
    osSurface: 'Not deployed on the Service OS — deployment is Ramone\u2019s separate word (PT-864). The Spider Web connector layer registers its connectors here as NOT_CONFIGURED, and its connector hooks are built to this same pattern inside the local package.',
    ownPlatform: 'Standalone FastAPI platform built + drilled locally 2026-12-28 (organizations, advertisers, publishers, rate cards, venues, placements, campaigns, creatives, approvals, print orders, inventory, distribution) at top-speed-advertising-os; ZIP delivered.',
    connectorKeyEnv: 'SPIDER_WEB_ADVERTISING_SERVICES_CONNECTOR_KEY',
    webhookSecretEnv: 'SPIDER_WEB_ADVERTISING_SERVICES_WEBHOOK_SECRET',
    connectors: [
      {
        key: 'spider-web-hooks-local', name: 'Spider Web connector hooks (local package)', kind: 'platform',
        auth: 'Per-system connector key inside the Advertising Services platform',
        env: [],
        stateSource: 'local', state: 'BUILT_LOCAL_NOT_DEPLOYED',
        gate: 'Hooks are built in the local PT-864 package under PT-893; they activate when Ramone orders the PT-864 deployment.',
      },
      {
        key: 'os-deployment', name: 'Service OS deployment', kind: 'platform',
        auth: 'Owner deployment order',
        env: [],
        stateSource: 'program', state: NOT_CONFIGURED,
        gate: 'Ramone orders the PT-864 Advertising Division deployment onto the Service OS; until then it runs locally only.',
      },
      {
        key: 'payments-accounting', name: 'Payments + accounting (Stripe / QuickBooks)', kind: 'provider',
        auth: 'Configured inside the Advertising Services platform at deployment',
        env: [],
        stateSource: 'program', state: NOT_CONFIGURED,
        gate: 'QuickBooks is connected at estate level; the Advertising Services payment + accounting sync activates with the PT-864 deployment on Ramone\u2019s word.',
      },
    ],
  },
];

/**
 * Platforms where Top Speed ads run. state:
 *   WIRED         — the Spider Web connector layer covers this platform
 *                   through the Service OS endpoints for its systems.
 *   SURFACE_ONLY  — ads run there; Spider Web hooks are not built on
 *                   that surface itself (named gap, gate stated).
 *   NOT_DEPLOYED  — the platform itself is not publicly deployed yet.
 */
export const SPIDER_WEB_PLATFORMS = [
  {
    key: 'flagship', name: 'Flagship — topspeedserviceos.com', state: 'WIRED',
    systems: ['super-fly', 'ad-visuals', 'pulsestream-x', 'flywheel-ai', 'low-fly'],
    note: 'Super Fly header player (top of header, one place), Ad Visuals footer rotation, sidebar stream boxes, Flywheel overlay merged into the stream rotation, PulseStream house slots, Low Fly staff console. Connector layer: this registry + per-system intake/webhooks.',
    gap: null,
  },
  {
    key: 'satellite-doors', name: 'Satellite doors (appliancepro.net, applianceconnectpro.com, topspeedapplianceservice.com, appliancepro.app, topspeedrepairs.com, topspeedappliancerepair.com)', state: 'WIRED',
    systems: ['super-fly'],
    note: 'The Super Fly band runs on the fleet doors; their ads are served by the Service OS Super Fly endpoints, so the connector layer covers them through the Service OS.',
    gap: null,
  },
  {
    key: 'dotnet', name: 'topspeedappliance.net (.net)', state: 'SURFACE_ONLY',
    systems: ['super-fly'],
    note: 'The .net carries its own React Fly Stream surface.',
    gap: 'Spider Web hooks on the .net surface itself ride the orbit-haven promotion flow, which needs Ramone\u2019s Vercel authenticator step at promotion time.',
  },
  {
    key: 'partner-websites', name: 'Partner websites (local news + local sites)', state: 'WIRED',
    systems: ['low-fly', 'pulsestream-x'],
    note: 'Low Fly placements are issued with partner + placement codes from the Service OS; PulseStream publisher distribution is prospects-only until consent + domain verification.',
    gap: 'No partner is connected yet — each connection is that partner\u2019s signed agreement (program gate, named per connector).',
  },
  {
    key: 'shop', name: 'Top Speed Appliances shop — topspeedappliances.com', state: 'SURFACE_ONLY',
    systems: ['retargeting'],
    note: 'Rebuy AI sales surface.',
    gap: 'Rebuy pixel tags are prepared only, NOT installed on the live shop (PT-804); installing them is a directed change to that surface on Ramone\u2019s word.',
  },
  {
    key: 'pepper-lists', name: 'Pepper Lists (independent partner platform)', state: 'SURFACE_ONLY',
    systems: ['ad-visuals'],
    note: 'Pepper Lists runs its own ads module (pepperListsAds) as an independent partner; the Service OS links to it by promotion only.',
    gap: 'Spider Web hooks are not built inside the Pepper Lists platform itself; its connectors register here through the Service OS until its own platform build takes them.',
  },
  {
    key: 'mobile-apps', name: 'Top Speed apps (web apps + Expo apps)', state: 'SURFACE_ONLY',
    systems: ['super-fly'],
    note: 'Super Fly runs in the apps per PT-779; web apps are served from the flagship, so their ads flow through the Service OS endpoints.',
    gap: 'Native-app connector hooks ride Expo builds; submissions are held until billing resolves and Ramone confirms.',
  },
  {
    key: 'retargeting-platform', name: 'Retargeting platform (standalone)', state: 'NOT_DEPLOYED',
    systems: ['retargeting'],
    note: 'Own pixel, decision API and postbacks; adapters for Google Ads + Meta sit NOT_CONFIGURED inside the platform.',
    gap: 'Public hosting gated on Ramone\u2019s Neon database + Vercel project steps (platform RUNBOOK; PT-776 queue).',
  },
  {
    key: 'flywheel-platform', name: 'Flywheel AI platform (standalone)', state: 'NOT_DEPLOYED',
    systems: ['flywheel-ai'],
    note: 'The Service OS Flywheel Bridge is live meanwhile; published Flywheel ads reach the flagship stream through the staff publish gate.',
    gap: 'Its production repo is one of the PT-803 owner-created repos (flywheel-ai-platform) — Ramone creates it; platform-side connector hooks wire in when the platform is hosted.',
  },
  {
    key: 'advertising-services-platform', name: 'Advertising Services platform (PT-864, standalone)', state: 'NOT_DEPLOYED',
    systems: ['advertising-services'],
    note: 'Built + drilled locally; Spider Web connector hooks built into the local package under PT-893.',
    gap: 'OS deployment is Ramone\u2019s separate word (PT-864); nothing deploys under PT-893.',
  },
  {
    key: 'pt832-pair', name: 'overdrive-tv.vercel.app + speedy-ai-games.vercel.app', state: 'SURFACE_ONLY',
    systems: ['super-fly'],
    note: 'Surfaces exist; their deployment source is unlocated.',
    gap: 'PT-832: neither surface deploys from any repo in the GitHub org, so no connector hooks can be pushed there until Ramone identifies the source.',
  },
];

/** Named coverage gaps — registered, never silently narrowed. */
export const SPIDER_WEB_GAPS = SPIDER_WEB_PLATFORMS
  .filter((p) => p.gap)
  .map((p) => ({ platform: p.key, name: p.name, gap: p.gap }));

const SYSTEM_BY_KEY = new Map(SPIDER_WEB_SYSTEMS.map((s) => [s.key, s]));

export function findSpiderWebSystem(key) {
  return SYSTEM_BY_KEY.get(String(key || '')) || null;
}

/**
 * A connector's honest current state. Env-sourced connectors compute
 * from the live environment; every other source carries its kept
 * state. Nothing here can produce CONNECTED — a connection is only
 * ever claimed by the owning system's own verified surface.
 */
export function connectorState(connector) {
  if (connector.stateSource === 'env') {
    const missing = (connector.env || []).filter((n) => !process.env[n]);
    if ((connector.env || []).length && missing.length === 0) {
      return { state: PRESENT_UNVERIFIED, missingEnv: [] };
    }
    return { state: NOT_CONFIGURED, missingEnv: missing };
  }
  return { state: connector.state || NOT_CONFIGURED, missingEnv: [] };
}

export function systemConnectorLayer(system) {
  const keySet = Boolean(process.env[system.connectorKeyEnv]);
  const hookSet = Boolean(process.env[system.webhookSecretEnv]);
  return {
    intakeCredential: keySet ? PRESENT_UNVERIFIED : NOT_CONFIGURED,
    intakeCredentialEnv: system.connectorKeyEnv,
    webhookSecret: hookSet ? PRESENT_UNVERIFIED : NOT_CONFIGURED,
    webhookSecretEnv: system.webhookSecretEnv,
    endpoints: {
      events: `POST /api/v1/spider-web/${system.key}/events`,
      intake: `POST /api/v1/spider-web/${system.key}/intake`,
      webhook: `POST /api/v1/spider-web-hooks/${system.key}`,
      connectors: `GET /api/v1/spider-web/systems/${system.key}/connectors (staff)`,
    },
    note: 'Intake and webhooks fail closed (503) until the system\u2019s own credential is set in the API environment. Received items are recorded for staff review only — intake never publishes, launches, or spends.',
  };
}

export function spiderWebRegistry() {
  return {
    name: 'Spider Web Ad Networks',
    task: 'PT-893',
    rule: 'Never mix ads systems unless authorized (Ramone, 2026-12-30). Each connector serves its own system only.',
    systems: SPIDER_WEB_SYSTEMS.map((s) => ({
      key: s.key,
      name: s.name,
      owner: s.owner,
      osSurface: s.osSurface,
      ownPlatform: s.ownPlatform,
      connectorLayer: systemConnectorLayer(s),
      connectors: s.connectors.map((c) => ({
        key: c.key, name: c.name, kind: c.kind, auth: c.auth,
        ...connectorState(c),
        gate: c.gate,
      })),
    })),
    platforms: SPIDER_WEB_PLATFORMS,
    gaps: SPIDER_WEB_GAPS,
  };
}

export function spiderWebSummary() {
  const reg = spiderWebRegistry();
  let connectors = 0;
  let configured = 0;
  for (const s of reg.systems) {
    for (const c of s.connectors) {
      connectors += 1;
      if (c.state !== NOT_CONFIGURED) configured += 1;
    }
  }
  return {
    systems: reg.systems.length,
    connectors,
    notConfigured: connectors - configured,
    platforms: reg.platforms.length,
    namedGaps: reg.gaps.length,
  };
}
