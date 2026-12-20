import { Router } from 'express';
import { FLY_BOOK } from '../data/flyBook.js';
import { FLYER_CAMPAIGNS, FLYER_META } from '../data/flyerCampaigns.js';
import { AD_VISUALS } from '../data/adVisuals.js';
import { CIRCLE_FLYERS } from '../data/circleFlyers.js';

/**
 * Fly Ecosystem — ONE ecosystem for the whole flyer/print family
 * (PT-722, Owner directive 2026-12-19: "Integrate speed print, speed
 * flyers, fly book, fly os with all division into one ecosystem").
 *
 *   GET /fly-ecosystem/overview — the unified picture: the four core
 *     systems (Fly Book, Speed Flyers, Fly OS, Speed Print) and every
 *     division (the three doors, Circle Flyers distribution,
 *     PulseStreet street, FlyStream streaming), each with its live
 *     counts from its own register and its console/API pointers.
 *
 * Public read (a map of public systems; staff data stays behind the
 * staff gates of the systems themselves). Mounted at /api/v1, no
 * unscoped gate.
 */
const router = Router();

router.get('/fly-ecosystem/overview', (req, res) => {
  const byDoor = {};
  for (const p of FLYER_CAMPAIGNS) byDoor[p.door] = (byDoor[p.door] || 0) + 1;
  const ps = (FLY_BOOK && FLY_BOOK.pulsestreet) || {};
  res.json({
    data: {
      name: 'Fly Ecosystem',
      principle: 'One ecosystem: Fly Book creates and registers the campaigns, Speed Flyers carries the brand, Fly OS runs the digital flyer surfaces, Speed Print produces the print, Circle Flyers and PulseStreet distribute, FlyStream streams — one register, one set of locked facts, every division connected.',
      systems: [
        {
          id: 'fly-book', name: 'Fly Book', area: 147, role: 'The campaigns playbook and register',
          console: '/fly-book', api: '/api/v1/fly-book',
          status: (FLY_BOOK && FLY_BOOK.meta && FLY_BOOK.meta.status) || 'REGISTERED',
          counts: { campaigns: FLYER_META.total, originals: FLYER_META.originals, generated: FLYER_META.generated, plays: (FLY_BOOK && FLY_BOOK.plays ? FLY_BOOK.plays.length : 0) },
        },
        {
          id: 'flyer-search', name: 'Flyer Search', area: 162, role: 'Super advanced search over all flyer campaigns',
          console: '/fly-book', api: '/api/v1/flyers/search',
          status: 'LIVE',
          counts: { searchable: FLYER_META.total, cities: FLYER_META.cities.length, services: FLYER_META.services.length },
        },
        {
          id: 'speed-flyers', name: 'Speed Flyers', area: null, role: 'The flyer brand and public flyer surfaces',
          console: '/fly', api: null,
          status: 'REGISTERED — ready, not launched (per Fly Book)',
          counts: { playbookPieces: 'SF-13..SF-26' },
        },
        {
          id: 'fly-os', name: 'Fly OS', area: null, role: 'The digital flyer operating system (Speed Flyers FlyOS)',
          console: 'https://speed-flyers-flyos.vercel.app', api: null,
          status: (FLY_BOOK && FLY_BOOK.flyos && FLY_BOOK.flyos.status) || 'REGISTERED',
          counts: {},
        },
        {
          id: 'speed-print', name: 'Speed Print', area: 151, role: 'Internal Branding & Print Production Operations: brands, templates, assets, uniforms, vehicles, print requests, jobs, inventory, vendors',
          console: '/speed-print', api: '/api/v1/speed-print/dashboard',
          status: 'LIVE — approvals human, recorded',
          counts: { produciblePieces: FLYER_META.total },
        },
        {
          id: 'pepper-print-agent', name: 'Pepper Print Agent', area: 164, role: 'The agent system managing all printing',
          console: '/pepper-print', api: '/api/v1/pepper-print/overview',
          status: 'LIVE',
          counts: {},
        },
        {
          id: 'ad-visuals-library', name: 'Pepper Ad Visuals Library', area: 163, role: 'Every ad visual registered once, curated by Pepper',
          console: '/ad-visuals', api: '/api/v1/ad-visuals',
          status: 'LIVE',
          counts: { visuals: AD_VISUALS.length },
        },
      ],
      divisions: [
        { id: 'residential', name: 'Residential Door', detail: 'Homeowners — flyers, hangers, city campaigns', campaigns: byDoor['Residential'] || 0 },
        { id: 'property-manager', name: 'Property Manager Door', detail: 'Property managers & HOAs — PM rate card on every piece', campaigns: byDoor['Property Manager'] || 0 },
        { id: 'commercial', name: 'Commercial Door', detail: 'Businesses & facilities — written quote first', campaigns: byDoor['Commercial'] || 0 },
        { id: 'circle-flyers', name: 'Circle Flyers', area: 152, detail: 'Field marketing & flyer distribution division — ' + (((CIRCLE_FLYERS || {}).meta || {}).status || ''), console: '/circle-flyers', campaigns: (((CIRCLE_FLYERS || {}).meta || {}).counts || {}).campaignsRegisteredNotLaunched || 0 },
        { id: 'pulsestreet', name: 'PulseStreet', area: 141, detail: 'Street placements network — placements live: ' + (((ps.counts || {}).placementsLive) || 0) + ', partners: ' + (((ps.counts || {}).partners) || 0), console: '/pulsestreet', campaigns: (ps.entries || []).length || (ps.counts && ps.counts.entries) || 0 },
        { id: 'everywhere', name: 'Top Speed Everywhere', area: null, detail: 'The Everywhere network — partner screens, displays and moderated records carry Top Speed flyers and ads beyond print', console: '/everywhere', campaigns: null },
        { id: 'flystream', name: 'FlyStream', detail: 'Live streaming of the flyer/ad rotation on customer platforms', console: '/flystream-os', campaigns: null },
      ],
      flow: 'Campaign created in Fly Book → print-ready sheet (QR) → Speed Print request (human approval) → production job → Circle Flyers field distribution + PulseStreet placements + Top Speed Everywhere screens → scans and bookings attribute in Book OS',
      printed: FLYER_META.printed, distributed: FLYER_META.distributed, spend: FLYER_META.spend,
      generatedAt: new Date().toISOString(),
    },
  });
});

export default router;
