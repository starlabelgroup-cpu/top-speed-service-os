/**
 * Low Fly Stream — partner registry (PT-786, Ramone directive
 * 2026-12-23: "add it to the partnership website... integrate it with
 * what we have with the partnership network... brand everything so we
 * recognize everything with tracking — every platform, everything has
 * to have tracking").
 *
 * One registry row per partner website in the low-visibility tier
 * (local news outlets, local websites). Each partner carries:
 *   code        — the tracking identity used in every Low Fly URL
 *                 (?p=<code>) and every Ad GPS event for that partner;
 *   placements  — named slots on that partner's site, each with its
 *                 own placement code, so tracking breaks down per
 *                 partner AND per placement;
 *   embed       — the exact one-line snippet the partner pastes; the
 *                 partner code and placement ride in data attributes,
 *                 so an untracked Low Fly placement cannot exist.
 *
 * HONESTY: only real, onboarded partners belong here. The seed holds
 * the partnership network's own showcase placement (our own platform)
 * so the system can be demonstrated and drilled end-to-end; outside
 * partners are added as they are onboarded through the partnership
 * website — never invented.
 */
export const LOW_FLY_PARTNERS = [
  {
    code: 'partner-network',
    name: 'Top Speed Partnership Network — Showcase',
    type: 'partnership-website',
    site: 'https://topspeedserviceos.com',
    status: 'active',
    placements: [
      { code: 'showcase-header', label: 'Partnership page — header player', format: 'header' },
    ],
  },
];

export function findLowFlyPartner(code) {
  return LOW_FLY_PARTNERS.find((p) => p.code === code) || null;
}

export function lowFlyEmbedSnippet(partnerCode, placementCode) {
  return `<div data-ts-lowfly data-partner="${partnerCode}" data-placement="${placementCode || ''}"></div>\n<script src="https://topspeedserviceos.com/shared/low-fly-embed.js" defer></script>`;
}
