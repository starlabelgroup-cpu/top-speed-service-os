/**
 * Placemat Promotions — partnership flyer network (PT-809).
 *
 * Ramone's directives, 2026-12-24 EST:
 *   22:23 "Create a partnership flyer network called placemat Promotions"
 *   22:25 Foundation approved — APR-20261224-021 ("Approve — build the
 *         Placemat Promotions foundation")
 *   22:25 Integration directed + approved — APR-20261224-022 ("Intergate
 *         Both placemat and flybook cardstock top speed service os direct
 *         marketing platforms" + "And Systems")
 *
 * THE NETWORK: local venues with tables and waiting time — diners,
 * restaurants, cafés, laundromats, barbershops — carry the network's
 * printed placemats and flyers. Top Speed Appliance is the anchor
 * advertiser on every piece. Other local businesses may join as
 * advertising partners and take slots on shared placemats. It is the
 * physical-print counterpart of Low Fly Stream (Area: low-fly-stream),
 * which places Top Speed on low-visibility partner websites; Placemat
 * Promotions places Top Speed on partner tables. It plugs into the
 * Fly Book (Area 147) for creative, PulseStreet (Area 141) for
 * street-level placement records, Speed Print (Area 151) for
 * production and Circle Flyers (Area 152) for field distribution.
 *
 * TRACKING: every venue carries a code — the tracking identity for
 * that venue, the same discipline as the Low Fly partner codes. A
 * venue's pieces print with that venue's own QR:
 *   Super Booking + ?utm_source=placemat&utm_medium=print
 *     &utm_campaign=placemat-<venue-code>
 * so scans and bookings attribute to the exact venue in Book OS, the
 * single authority. This registry keeps no booking records of its own.
 *
 * HONESTY: only real, signed venues belong in PLACEMAT_VENUES. It is
 * EMPTY — no venue has been contacted, named or enrolled, and none is
 * invented here. Advertiser partners are 0: the slot grid is defined
 * so the network has a shape, but slots are NOT OFFERED and NOT PRICED
 * — partner slot pricing is the Owner's decision and none has been
 * set. Counts everywhere: venues 0, placements live 0, printed 0,
 * distributed 0, spend $0. Designs are ready; nothing has been
 * printed or placed.
 */

const SB = 'https://topspeedserviceos.com/super-booking';
const FACTS =
  'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038';

export const PLACEMAT_META = {
  name: 'Placemat Promotions — Partnership Flyer Network',
  area: 171,
  version: '2026-12-24',
  directive:
    'the Owner 2026-12-24 22:23 EST: "Create a partnership flyer network called placemat Promotions"; foundation approved 22:25 EST (APR-20261224-021); integration into the Service OS direct marketing platforms and systems directed + approved 22:25 EST (APR-20261224-022).',
  status:
    'REGISTERED — NETWORK DEFINED, NO VENUES SIGNED, NOTHING PRINTED OR PLACED',
  counts: {
    venues: 0,
    venueTypesPlanned: 7,
    anchorAdvertisers: 1,
    advertiserPartners: 0,
    slotsDefined: 7,
    slotsOffered: 0,
    pieces: 10,
    placementsLive: 0,
    printed: 0,
    distributed: 0,
    spend: 0,
  },
  trackingModel:
    'Every venue carries a code. Pieces printed for a venue carry that venue’s own QR to Super Booking with utm_source=placemat + utm_medium=print + utm_campaign=placemat-<venue-code>. Scans land on Super Booking; bookings attribute in Book OS — the single authority. The network keeps no records of its own.',
  killScaleRule:
    'Judge every venue on tracked calls and bookings only (scans are engagement, not bookings). A venue with zero tracked calls/bookings after its approved test window stops receiving restocks — no scale. A venue with tracked bookings scales only on Owner approval.',
  printGates: [
    'Physical phone-scan test of a printed proof before any venue run (every QR decode-verified from the digital file first)',
    'In-house proofs on the Epson XP-7100 (letter/legal cardstock via rear feed); full-size 11x17 placemats are a print-shop run — quantity, budget, paper stock and vendor are Owner approvals, none given yet',
    'CMYK proof check before any print-shop run',
    'No piece prints with a venue code until that venue is real and signed (see PLACEMAT_VENUES)',
  ],
  consentRules: [
    'Written venue permission before any placement — no permission, no placemats, no exceptions',
    'Venue staff may remove pieces at any time; removal ends the placement and is logged as a restock stop',
    'No misleading claims on any slot: locked facts only, no invented reviews, ratings, urgency or discounts — for Top Speed and for every partner advertiser',
    'Partner advertiser content is reviewed against the same locked-facts rule before print; the network never prints a claim it cannot stand behind',
    'Property-manager and commercial facts never appear on residential venue pieces (doors stay separate, the Fly Book rule)',
  ],
};

// Candidate venue categories — planning vocabulary only. No business is
// named, contacted or enrolled; a category here is not a partner.
export const PLACEMAT_VENUE_TYPES = [
  { code: 'diner', label: 'Diners & family restaurants', fit: 'Table placemats — longest dwell time' },
  { code: 'restaurant', label: 'Restaurants & cafés', fit: 'Table placemats + counter flyers' },
  { code: 'laundromat', label: 'Laundromats', fit: 'Counter + folding-table flyers — the Cluster play audience (FB-11)' },
  { code: 'barbershop', label: 'Barbershops & salons', fit: 'Waiting-area flyers' },
  { code: 'auto-waiting', label: 'Tire, lube & auto-waiting rooms', fit: 'Waiting-area flyers' },
  { code: 'market', label: 'Markets & grocery counters', fit: 'Counter flyers at checkout' },
  { code: 'coffee', label: 'Coffee & bakery shops', fit: 'Table tents + counter flyers' },
];

// Real signed venues only. EMPTY by design — see the honesty note above.
// Row shape when a venue is signed (added only with the signed agreement
// on file): { code, name, type, city, status: 'signed'|'active'|'stopped',
//   placements: [{ code, label, format }], signedOn }
export const PLACEMAT_VENUES = [];

export function findPlacematVenue(code) {
  return PLACEMAT_VENUES.find((v) => v.code === code) || null;
}

export function placematQrFor(venueCode) {
  return (
    SB +
    '?utm_source=placemat&utm_medium=print&utm_campaign=placemat-' +
    encodeURIComponent(venueCode || 'unassigned')
  );
}

// The anchor advertiser — Top Speed is on every piece the network makes.
export const PLACEMAT_ADVERTISERS = [
  {
    code: 'top-speed',
    name: 'Top Speed Appliance LLC',
    role: 'anchor',
    status: 'ANCHOR — ON EVERY PIECE',
    facts: FACTS,
  },
];

// The shared-placemat slot grid (PP-01). Defined so the network has a
// shape; NOT OFFERED and NOT PRICED — partner slot pricing is the
// Owner's decision and none has been set. Slots open only on his word.
export const PLACEMAT_SLOTS = [
  { code: 'anchor-main', label: 'Anchor — Top Speed main block', holder: 'top-speed', status: 'ANCHOR — ALWAYS TOP SPEED' },
  { code: 'slot-1', label: 'Partner slot 1 (top strip)', holder: null, status: 'DEFINED — NOT OFFERED' },
  { code: 'slot-2', label: 'Partner slot 2 (top strip)', holder: null, status: 'DEFINED — NOT OFFERED' },
  { code: 'slot-3', label: 'Partner slot 3 (side column)', holder: null, status: 'DEFINED — NOT OFFERED' },
  { code: 'slot-4', label: 'Partner slot 4 (side column)', holder: null, status: 'DEFINED — NOT OFFERED' },
  { code: 'slot-5', label: 'Partner slot 5 (bottom strip)', holder: null, status: 'DEFINED — NOT OFFERED' },
  { code: 'slot-6', label: 'Partner slot 6 (bottom strip)', holder: null, status: 'DEFINED — NOT OFFERED' },
];

// The network's pieces. PP = the placemat designs (Flybook-branded,
// created 2026-12-24). FC = the Flybook Cardstock Flyers set, cross-
// registered here as the network's counter + hand-out companion pieces
// (the same set carries its own System Map entry, Area 172; its print
// file is the Flybook Cardstock Flyers HTML in the marketing library).
export const PLACEMAT_PIECES = [
  {
    id: 'PP-01', name: 'Placemat Master — GET TOP SPEED + Partner Slot Grid', type: 'Placemat', size: '11x17',
    door: 'Residential', audience: 'Diners and restaurant guests at partner venue tables',
    play: 'Local',
    hook: 'The full table sheet: GET TOP SPEED anchor block (offer, services, giant phone) framed by six defined partner slots and the venue’s own QR.',
    qr: SB + '?utm_source=placemat&utm_medium=print&utm_campaign=placemat-master', utmCampaign: 'placemat-master',
    facts: FACTS,
    distribution: 'Partner venue tables — only at signed venues, written permission first',
    status: 'DESIGN READY — NOT PRINTED',
  },
  {
    id: 'PP-02', name: 'Placemat Letter Test — In-House Proof Edition', type: 'Placemat (proof)', size: '8.5x11',
    door: 'Residential', audience: 'In-house proofing on the Epson XP-7100',
    play: 'Local',
    hook: 'The PP-01 layout at letter size for cardstock proof prints (rear feed, one sheet at a time) before any venue run.',
    qr: SB + '?utm_source=placemat&utm_medium=print&utm_campaign=placemat-letter-test', utmCampaign: 'placemat-letter-test',
    facts: FACTS,
    distribution: 'In-house proof only — not a venue piece',
    status: 'DESIGN READY — NOT PRINTED',
  },
  ...['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'White'].map(
    (color, i) => ({
      id: 'FC-0' + (i + 1),
      name: 'Flybook Cardstock Flyer — ' + color + ' Cardstock',
      type: 'Cardstock Flyer', size: '8.5x11',
      door: 'Residential', audience: 'Venue counters, waiting areas and hand-out points',
      play: 'Direct',
      hook:
        color === 'White'
          ? 'The full brand-color edition of the GET TOP SPEED cardstock flyer.'
          : 'The GET TOP SPEED cardstock flyer in bold black ink on ' + color.toLowerCase() + ' cardstock — designed the way it actually prints.',
      qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=cardstock-flybook-' + color.toLowerCase(),
      utmCampaign: 'cardstock-flybook-' + color.toLowerCase(),
      facts: FACTS,
      distribution: 'Partner venue counters + hand-out via the Placemat Promotions network; station display',
      status: 'DESIGN READY — NOT PRINTED',
    })
  ),
];

// PulseStreet registration — the network's pieces as street-level
// campaign entries (Area 141). Registered, not launched: placements
// live 0, partners 0, distributed 0, spend $0.
export const PLACEMAT_PULSESTREET = [
  { id: 'PP-01', piece: 'Placemat Master 11x17', door: 'Residential', play: 'Local', streetPlay: 'Venue table placement at signed diners/restaurants — restocked on field-rep routes (Circle Flyers), venue code on every sheet', utmCampaign: 'placemat-master' },
  { id: 'PP-02', piece: 'Placemat Letter Test (proof)', door: 'Residential', play: 'Local', streetPlay: 'In-house proof only — no street placement', utmCampaign: 'placemat-letter-test' },
  { id: 'FC-SET', piece: 'Flybook Cardstock Flyers — 8-color set', door: 'Residential', play: 'Direct', streetPlay: 'Venue counter + waiting-area stock at signed Placemat Promotions venues; hand-out on field routes', utmCampaign: 'cardstock-flybook' },
];

export const PLACEMAT_PROMOTIONS = {
  meta: PLACEMAT_META,
  venueTypes: PLACEMAT_VENUE_TYPES,
  venues: PLACEMAT_VENUES,
  advertisers: PLACEMAT_ADVERTISERS,
  slots: PLACEMAT_SLOTS,
  pieces: PLACEMAT_PIECES,
  pulsestreet: {
    area: 141,
    surface: 'PulseStreet Marketing OS — Top Connect (/pulsestreet-marketing) + /pulsestreet',
    status: 'REGISTERED — NOT LAUNCHED',
    counts: { entries: 3, placementsLive: 0, partners: 0, distributed: 0, spend: 0 },
    model:
      'Venue placements ride the Location Expansion model beside the Fly Book street entries: written venue permission first, per-venue QR attribution into Book OS, restocks logged per venue by the field workforce (Circle Flyers). Venues are 0 until real sites + written permission exist.',
    entries: PLACEMAT_PULSESTREET,
  },
  flybook: {
    area: 147,
    surface: 'Fly Book — Flyer Campaigns Playbook (/fly-book)',
    status:
      'CROSS-REGISTERED here (PP/FC pieces above). The Fly Book FB-01..FB-14 registry itself is unchanged by this build; converting the cardstock set to byte-exact PDFs and registering FB pieces for it is a named next slice, never faked with placeholder file paths.',
  },
  production: {
    surface: 'Speed Print (Area 151) + in-house Epson XP-7100 proofs',
    status:
      'In-house proof path ready (Flybook Cardstock Flyers print file, letter cardstock, rear feed). Volume placemat production is a Speed Print / print-shop gate: quantities, budget and vendor are Owner approvals — none given.',
  },
  gates: [
    'Venue partner list — the Owner’s list or his approval of a proposed target list (the Dec 13 flyer pilot gate, still open)',
    'Partner slot pricing — Owner’s decision; slots stay DEFINED — NOT OFFERED until he sets it',
    'Volume printing — quantities, budget, paper stock, vendor: Owner approval before any spend',
    'API route + staff console for this registry (rides the Low Fly Stream route pattern) — next build slice after this registration',
  ],
};
