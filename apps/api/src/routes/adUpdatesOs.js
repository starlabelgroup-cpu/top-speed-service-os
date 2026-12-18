/**
 * Ad Updates OS — operating console API (Area 156).
 *
 * Owner directive 2026-12-18 15:53 EST: "Create a ads updates os."
 * The operating console for the whole Ad Updates system (Area 153 —
 * the snippet/publishing system the Owner named "Ad Updates" on
 * 2026-12-18 13:06 EST). This router adds NO second registry: every
 * count below is computed at request time from the live Area 153
 * registry (data/topsUpdates.js — tuDb.promos, TU_PLACEMENTS,
 * TU_LAYOUTS, TU_REGISTRY), so creatives added to the registry —
 * the original six approved ads plus the per-platform app + portal
 * ads (Appliance Connect, Connect Pro, Appliance Pro, Appliance X,
 * Appliance Fix, Pepper Lists, and the Flywheel/Ad Share advertiser
 * set) — appear in the console with no code change. Appliance
 * Manager carries NO promo creatives (Owner exclusion, 2026-12-18
 * 15:59 EST) — staff surfaces are never ad surfaces.
 *
 * The only static data here is the PLACEMENT CENSUS: the verified
 * placement counts from the PT-651 production-byte census
 * (2026-12-18), labelled with its date and source. Live feed status
 * is probed by the console page itself against the real feed
 * endpoints — this router reports the registry truth, the page
 * probes the serving truth.
 *
 * Gate discipline: staff routes carry the per-route staff gate
 * (authenticate + requireCompany + STAFF_ROLES). There is
 * deliberately NO router-level auth middleware — this router mounts
 * at the shared /api/v1 prefix and an unscoped gate would wall
 * every router after it (2026-11-17 incident).
 */
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  TU_AREA, TU_LAYOUTS, TU_PLACEMENTS, TU_ROTATE_SECONDS, TU_REGISTRY,
  TU_PARTNERS, TU_PARTNER_NETWORK, tuDb, tuDoorOf,
} from '../data/topsUpdates.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

export const AUO_AREA = 156;

/** Verified placement census (PT-651, 2026-12-18 — production-byte
 * census re-run after the Ad Updates Everywhere push; report:
 * ~/workspace/tops-everywhere-fix/REPORT-2026-12-18.md). These are
 * recorded verification facts with a date, NOT live-computed counts:
 * the fleet's served HTML was counted page by page in that run. */
export const AUO_PLACEMENT_CENSUS = {
  source: 'PT-651 Ad Updates Everywhere — production-byte census re-run',
  verifiedAt: '2026-12-18',
  totalStaticSlots: 1912,
  totalStaticSlotsLabel: '~1,900 static placements created across the fleet',
  families: [
    {
      id: 'flagship', name: 'Flagship — topspeedserviceos.com',
      pages: 185, staticSlots: 541, delivery: 'static',
      state: 'live',
      note: '185 customer pages transformed: 156 embed tags added (rest pre-existing), 174 top leaderboard + 182 in-content rectangle + 185 footer slots, plus pre-existing slots (homepage card, PulseStream, Appliance Express, track, Speedy Video, PDF hub, Get Apps, Fly Book). Booking pages carry rectangle + footer only — never blocking the form or the call button.',
    },
    {
      id: 'city-pages', name: 'City pages (inside the flagship count)',
      pages: 65, staticSlots: 195, delivery: 'static',
      state: 'live',
      note: 'All 65 city pages + /locations index carry tag + top leaderboard + rectangle + footer stream (3 slots each), live-verified on Fort Lauderdale, Coral Springs, Boca Raton, Margate, Pompano Beach + the index. Counted inside the flagship 185 pages / 541 slots — listed separately because the Owner asked for the city-page truth explicitly.',
      countedIn: 'flagship',
    },
    {
      id: 'satellites', name: 'Satellite websites (11 repos)',
      pages: null, staticSlots: 273, delivery: 'static',
      state: 'live',
      note: 'Top + rectangle + footer slots live-verified (slots=3) on browardapplianceservice.com, floridappliancerepair.com, topspeedappliancerepair.com, topspeedappliances.com, totalhomeappliance.com, us1-appliance-repair.vercel.app, us1-appliances.vercel.app, applianceprocommercial.vercel.app, topspeed360.vercel.app and topspeedrepairs.com (81 generated pages incl. city pages). GreaterZone slots are repo-side; its custom-domain DNS is the Owner\u2019s Name.com gate. Cleanout Vents is TAG-ONLY by design (registered vendor partner — no in-content appliance ad slots). appliancepro.net carries the tag; its slots ride its own SPA build pipeline (not yet added). Pepper Lists is excluded (independent partner, Dec-16 rule). topspeedappliance.com + turbofind.com unreachable — repo/host unidentified.',
    },
    {
      id: 'dotnet', name: 'topspeedappliance.net (.net)',
      pages: 366, staticSlots: 1098, delivery: 'static (template)',
      state: 'branch-only',
      note: 'Template carries leaderboard + rectangle + footer slots OUTSIDE #root on branch orbit-haven (commit b941522b; repo build verified 366/366 routes), so React hydration cannot discard them. Production changes only when the Owner promotes the branch — until then .net production serves the single embed tag + auto-footer.',
    },
    {
      id: 'apps', name: 'Expo apps (13 codebases)',
      pages: null, staticSlots: null, delivery: 'runtime (live feed)',
      state: 'code-committed',
      note: 'App components read the same Ad Updates feed, so the approved ad set applies automatically; the visible label fallback was renamed "HOUSE PROMO — AD UPDATES" in the 7 projects that render one. Ships on the PT-650 rebuilds — no static slots exist in apps, the feed is the placement. Appliance Manager carries NO promo creatives (Owner exclusion, 2026-12-18 15:59 EST).',
    },
    {
      id: 'partner-network', name: 'FlyStream Partner Network',
      pages: null, staticSlots: null, delivery: 'partner embed kit (fail-dark)',
      state: 'registered-only',
      note: 'The same ad structure packaged for partner sites (Area 153 partner kit). Approved-partner registry is EMPTY — partners live 0, the partner feed answers serving:false and partner slots render nothing (fail dark) until a partner passes every publisher gate and the Owner approves that partner.',
    },
  ],
};

function landingKey(p) {
  const url = String(p.ctaUrl || '');
  if (!url) return '(no landing)';
  try {
    const u = new URL(url, 'https://topspeedserviceos.com');
    const seg = u.pathname.split('/').filter(Boolean)[0];
    if (!seg) return u.hostname === 'topspeedserviceos.com' ? '/ (homepage)' : u.hostname;
    return '/' + seg;
  } catch {
    return url.slice(0, 60);
  }
}

function inventorySummary() {
  const promos = tuDb.promos || [];
  const byStatus = {}, byLayout = {}, byDoor = {}, byPlacement = {}, byLanding = {};
  let impressions = 0, clicks = 0;
  for (const p of promos) {
    byStatus[p.status] = (byStatus[p.status] || 0) + 1;
    for (const l of p.layouts || []) byLayout[l] = (byLayout[l] || 0) + 1;
    for (const d of tuDoorOf(p)) byDoor[d] = (byDoor[d] || 0) + 1;
    for (const pl of p.placements || []) byPlacement[pl] = (byPlacement[pl] || 0) + 1;
    const lk = landingKey(p);
    if (!byLanding[lk]) byLanding[lk] = { landing: lk, total: 0, active: 0 };
    byLanding[lk].total += 1;
    if (p.status === 'active') byLanding[lk].active += 1;
    impressions += p.impressions || 0;
    clicks += p.clicks || 0;
  }
  return {
    total: promos.length,
    active: promos.filter((p) => p.status === 'active').length,
    byStatus, byLayout, byDoor, byPlacement,
    byLanding: Object.values(byLanding).sort((a, b) => b.total - a.total),
    impressions, clicks,
    matrix: tuDb.inventory ? { counts: tuDb.inventory.counts, builtAt: tuDb.inventory.builtAt, note: 'Generated matrix inventory stays console/library inventory in Area 153 — it does NOT stream on platforms (Owner 2026-12-18 13:07 EST: only the approved ads stream).' } : null,
    campaigns: tuDb.campaigns ? { counts: tuDb.campaigns.counts, builtAt: tuDb.campaigns.builtAt } : null,
  };
}

const FEED_ENDPOINTS = {
  delivery: '/api/v1/adstream-os/tops-updates/feed',
  fallback: '/api/v1/tops-updates/active',
  registry: '/api/v1/tops-updates/registry',
  health: '/api/v1/tops-updates/health',
  adstreamHealth: '/api/v1/adstream-os/health',
  events: 'POST /api/v1/adstream-os/events (channel: tops)',
  click: '/api/v1/tops-updates/click/:id',
  partnerFeed: '/api/v1/tops-updates/partner-feed',
  embed: 'https://topspeedserviceos.com/tops-updates-embed.js',
};

// ------------------------------------------------------------- public
router.get('/ad-updates-os/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const inv = inventorySummary();
  res.json({ data: {
    status: 'ok', system: 'ad-updates-os', area: AUO_AREA, registryArea: TU_AREA,
    name: 'Ad Updates OS',
    console: '/ad-updates-os',
    promos: inv.total, active: inv.active,
    placements: TU_PLACEMENTS.length, layouts: TU_LAYOUTS.length,
    rotateSeconds: TU_ROTATE_SECONDS,
    census: { verifiedAt: AUO_PLACEMENT_CENSUS.verifiedAt, totalStaticSlots: AUO_PLACEMENT_CENSUS.totalStaticSlots },
    partnersLive: TU_PARTNERS.length,
  } });
});

// ------------------------------------------------------------- staff
router.get('/ad-updates-os/overview', ...staffGate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ data: {
    system: 'ad-updates-os', area: AUO_AREA, registryArea: TU_AREA,
    name: 'Ad Updates OS — operating console for the Ad Updates system (Area 153)',
    rotateSeconds: TU_ROTATE_SECONDS,
    census: AUO_PLACEMENT_CENSUS,
    inventory: inventorySummary(),
    placements: TU_PLACEMENTS,
    layouts: TU_LAYOUTS,
    registry: TU_REGISTRY,
    feed: {
      endpoints: FEED_ENDPOINTS,
      rotateSeconds: TU_ROTATE_SECONDS,
      doors: ['customer', 'pm', 'commercial'],
      doorIsolation: 'Enforced server-side in the Area 153 feed: the PM rectangle serves only with door=pm; price-bearing promos never leak to a door that did not ask for them (verified live in PT-651).',
      failDark: 'Slots render nothing when the feed is empty or a surface is excluded — no placeholder, no broken box. The partner feed answers serving:false until a partner is approved.',
      exclusions: [
        'Cleanout Vents — tag-only by design (registered vendor partner surface)',
        'Pepper Lists — excluded (independent partner, own menu, Dec-16 rule)',
        'STAFF / PROVIDER / INTERNAL SURFACES — NO promo creatives (Owner exclusion list, 2026-12-18 15:59 + 16:00 EST): Appliance Manager app, Top Speed Field Pro, Network Pro, Top Speed FieldOS, Turbo Vault. Staff, provider and internal surfaces are never ad surfaces.',
        'Price-free surfaces (Broward satellites, Cleanout Vents) — price-bearing promos excluded server-side',
      ],
    },
    partnerNetwork: { id: TU_PARTNER_NETWORK.id, state: TU_PARTNER_NETWORK.state, partnersLive: TU_PARTNERS.length },
    adsManager: { adminEndpoint: '/api/v1/tops-updates/admin', statusEndpoint: 'POST /api/v1/tops-updates/promos/:id/status', note: 'The Ads Manager reads the full live registry from the Area 153 admin endpoint and previews each creative through the real embed — the same tops-updates-embed.js that serves customers.' },
  } });
});

export default router;
