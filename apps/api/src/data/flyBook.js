// Fly Book — Flyer Campaigns Playbook (Area 147) — the Owner 2026-12-17.
// The register of the 14 print pieces created 2026-12-17 (5 creative Speed
// Flyers + 3 Speed Home Speed Flyers + 3 Speed Hangers + 3 app flyers), each
// mapped to its Speed Home campaign play, its door, its QR destination and
// its PulseStreet street-level distribution play. Print files are served
// byte-exact from assets/flyBookFiles.js via GET /fly-book/files/:name.
// Honest state everywhere: READY TO PRINT — NOT PRINTED. printed 0,
// distributed 0, placements live 0, partners 0, spend $0. Nothing here is a
// result; every metric is zero because nothing has been printed or launched.

import { FLY_OS_LIBRARY } from './flyOsLibrary.js';

const FILES = '/api/v1/fly-book/files/';
const SB = 'https://topspeedserviceos.com/super-booking';
const DL = 'https://topspeedserviceos.com/app-download';

export const FLY_BOOK_META = {
  name: 'Fly Book — Flyer Campaigns Playbook',
  area: 147,
  version: '2026-12-17',
  directive: 'the Owner 2026-12-17 22:22 EST: "Add them fly book flyer campaigns playbook" + "And update in flyos" + "And pulse street".',
  status: 'REGISTERED — READY TO PRINT, NOT PRINTED, NOT DISTRIBUTED, NOT LAUNCHED',
  counts: { pieces: 14, flyers: 11, hangers: 3, doors: 3, plays: 10, printed: 0, distributed: 0, placementsLive: 0, partners: 0, spend: 0 },
  trackingModel: 'Every piece carries a unique QR to Super Booking (app flyers to Get Apps /app-download) with utm_source + utm_medium=print + a per-piece utm_campaign slug. Scans land on Super Booking, bookings attribute in Book OS — the single authority. The Fly Book keeps no records of its own.',
  killScaleRule: 'Judge every play on tracked calls and bookings only (call clicks are taps, not completed calls). A play with zero tracked calls/bookings after its approved test window stops — no scale, no reprint. A play with tracked bookings scales only on Owner approval.',
  printGates: [
    'Bleed + crop marks if the printer requires them (files are trim-size CMYK PDFs)',
    'CMYK proof check before any run',
    'Physical phone-scan test of a printed proof (every QR was decode-verified from the digital previews on 2026-12-17)',
    'Hanger die-line confirmation against the reserved top 1.75in die-cut zone',
    'Quantity, budget, paper stock and distribution areas — Owner approval, none given yet',
  ],
  consentRules: [
    'Verify city solicitation rules + permits before any door route',
    'Respect no-soliciting signs and private-property permission — no permission, no placement',
    'Never place unstamped material in mailboxes (mail pieces go through the mail, stamped)',
    'Marketing consent for calls/texts; honor opt-outs immediately',
    'No misleading claims: locked facts only, no invented reviews, ratings, urgency or discounts',
    'Property-manager and commercial pieces are delivered to businesses, never mixed onto residential doors',
  ],
};

export const FLY_BOOK_PIECES = [
  {
    id: 'FB-01', name: 'Fridge Down = Food Down', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Homeowners with a failing refrigerator',
    play: 'Rescue', secondaryPlay: 'Express',
    hook: 'Giant fridge + rising thermometer — "Milk turns. Meat spoils. Groceries are money." Emergency refrigerator hook: book a diagnostic this week.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=fridge-down', utmCampaign: 'fridge-down',
    pdf: FILES + 'speed-flyer-fridge-down-8.5x11.pdf', png: FILES + 'speed-flyer-fridge-down-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Hand-out + station display',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-02', name: 'The $99 That Comes Back', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Homeowners comparing repair quotes',
    play: 'Direct',
    hook: 'Boomerang arc over a giant $99 — the diagnostic is credited toward the $210 flat labor when you repair with us; the fee is never wasted.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=99-comes-back', utmCampaign: '99-comes-back',
    pdf: FILES + 'speed-flyer-99-comes-back-8.5x11.pdf', png: FILES + 'speed-flyer-99-comes-back-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Hand-out + stamped mail',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-03', name: 'Property Manager / HOA Edition', type: 'Flyer', size: '8.5x11',
    door: 'Property Manager', audience: 'Property managers, landlords and HOAs with multiple units',
    play: 'Group',
    hook: '"ONE CALL. EVERY PROPERTY." One number for every unit, portfolio and tenant call.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=property-manager', utmCampaign: 'property-manager',
    pdf: FILES + 'speed-flyer-property-manager-8.5x11.pdf', png: FILES + 'speed-flyer-property-manager-8.5x11-preview.png',
    facts: 'Property managers $45 diagnostic / $185 flat labor · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038 — PM facts on this door only',
    distribution: 'Business hand-out — delivered to property management offices, never residential doors',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-04', name: "Guests Coming? Don't Let the Oven Quit", type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Homeowners hosting gatherings',
    play: 'Seasonal',
    hook: 'Holiday/seasonal oven piece — oven, range + ice maker checked before the house fills up.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=guests-coming', utmCampaign: 'guests-coming',
    pdf: FILES + 'speed-flyer-guests-coming-8.5x11.pdf', png: FILES + 'speed-flyer-guests-coming-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Station display + market/mall seasonal placement',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-05', name: 'QR-First — SCAN. BOOK. FIXED.', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Passers-by at stations and screens',
    play: 'Local',
    hook: 'Minimal poster-flyer hybrid (SpeedStation / FlyStream): one giant QR is the hero. One scan to Super Booking.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=qr-first', utmCampaign: 'qr-first',
    pdf: FILES + 'speed-flyer-qr-first-8.5x11.pdf', png: FILES + 'speed-flyer-qr-first-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Station display (hero piece)',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-06', name: 'Move-In / Welcome to the Neighborhood', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'New homeowners in the 65-city service area',
    play: 'Move-In',
    hook: 'New-homeowner appliance check — meet every appliance in the new home before one fails.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=move-in', utmCampaign: 'move-in',
    pdf: FILES + 'speed-flyer-move-in-8.5x11.pdf', png: FILES + 'speed-flyer-move-in-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Welcome-kit hand-out + stamped mail',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-07', name: 'Members Refer Members', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Existing customers and their neighbors',
    play: 'Referral',
    hook: 'Friend gets $25 off their first repair; referrer earns $25 credit after the friend\'s completed paid repair, $35 at 5 referrals, $50 at 10; credits expire 12 months after earned.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=refer-members', utmCampaign: 'refer-members',
    pdf: FILES + 'speed-flyer-refer-members-8.5x11.pdf', png: FILES + 'speed-flyer-refer-members-8.5x11-preview.png',
    facts: 'Adopted referral economics only · residential $99 / $210 · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Post-service hand-out + station display',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-08', name: 'Speed Home Station', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Neighborhoods where SpeedStations will launch',
    play: 'Local',
    hook: 'QR-first station flyer. Honest copy: stations are launching in South Florida neighborhoods — no station is claimed live at any named location; the QR books today.',
    qr: SB + '?utm_source=flyer&utm_medium=print&utm_campaign=speed-home-station', utmCampaign: 'speed-home-station',
    pdf: FILES + 'speed-flyer-speed-home-station-8.5x11.pdf', png: FILES + 'speed-flyer-speed-home-station-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Station display (the station\'s own piece)',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-09', name: 'Sorry We Missed You — Your Appliance Still Needs Help', type: 'Door hanger', size: '4.25x11',
    door: 'Residential', audience: 'Homes where a visit was missed',
    play: 'Repeat',
    hook: 'Rescue hanger left at the door after a missed visit — book the diagnostic we came for. Top 1.75in is a reserved die-cut zone (no critical content inside it).',
    qr: SB + '?utm_source=hanger&utm_medium=print&utm_campaign=missed-you', utmCampaign: 'missed-you',
    pdf: FILES + 'speed-hanger-missed-you-4.25x11.pdf', png: FILES + 'speed-hanger-missed-you-4.25x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Door hanger route — left at serviced/missed doors only',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-10', name: 'Move-In Welcome Hanger — New Home? Your Appliances Are Strangers', type: 'Door hanger', size: '4.25x11',
    door: 'Residential', audience: 'New move-ins on approved routes',
    play: 'Move-In',
    hook: 'Welcome/check-up hanger for new move-ins. Shares the move-in campaign slug with FB-06; the QR differs by utm_source=hanger, so attribution stays separate.',
    qr: SB + '?utm_source=hanger&utm_medium=print&utm_campaign=move-in', utmCampaign: 'move-in',
    pdf: FILES + 'speed-hanger-move-in-4.25x11.pdf', png: FILES + 'speed-hanger-move-in-4.25x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Door hanger route — move-in heavy complexes, permission + solicitation check first',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-11', name: 'Washer AND Dryer — Book the Pair', type: 'Door hanger', size: '4.25x11',
    door: 'Residential', audience: 'Homes on laundry-dense routes',
    play: 'Cluster',
    hook: 'Laundry pair hanger — book both machines in one visit cluster.',
    qr: SB + '?utm_source=hanger&utm_medium=print&utm_campaign=washer-dryer-pair', utmCampaign: 'washer-dryer-pair',
    pdf: FILES + 'speed-hanger-washer-dryer-pair-4.25x11.pdf', png: FILES + 'speed-hanger-washer-dryer-pair-4.25x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · parts separate · written quote first · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Door hanger route + laundromat-adjacent placement (permission first)',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-12', name: 'App Flyer — Appliance Connect', type: 'Flyer', size: '8.5x11',
    door: 'Residential', audience: 'Customers — book, track, garage, offers',
    play: 'Membership',
    hook: 'The customer app flyer: book a repair, track your tech, keep your appliance garage, see offers. QR lands on Get Apps for the Connect door.',
    qr: DL + '?app=connect&utm_source=flyer&utm_campaign=app-connect', utmCampaign: 'app-connect',
    pdf: FILES + 'app-flyer-appliance-connect-8.5x11.pdf', png: FILES + 'app-flyer-appliance-connect-8.5x11-preview.png',
    facts: 'Residential $99 diagnostic credited toward $210 flat labor · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Station display + hand-out',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-13', name: 'App Flyer — Appliance Connect Pro', type: 'Flyer', size: '8.5x11',
    door: 'Property Manager', audience: 'Homeowners/property managers with a business account',
    play: 'Direct',
    hook: 'The PM app flyer: portfolio, properties, bulk requests, billing. QR lands on Get Apps for the Connect Pro door.',
    qr: DL + '?app=connect-pro&utm_source=flyer&utm_campaign=app-connect-pro', utmCampaign: 'app-connect-pro',
    pdf: FILES + 'app-flyer-appliance-connect-pro-8.5x11.pdf', png: FILES + 'app-flyer-appliance-connect-pro-8.5x11-preview.png',
    facts: 'Property managers $45 diagnostic / $185 flat labor ONLY · 90-day parts+labor · Mon–Fri 8am–7pm · (844) 460-7038 — PM facts on this door only',
    distribution: 'Business hand-out — property management offices, never residential doors',
    status: 'READY TO PRINT — NOT PRINTED',
  },
  {
    id: 'FB-14', name: 'App Flyer — Appliance Pro', type: 'Flyer', size: '8.5x11',
    door: 'Commercial', audience: 'Commercial facilities',
    play: 'Direct',
    hook: 'The commercial app flyer. Written quote only — no prices anywhere on the piece. QR lands on Get Apps for the Pro door.',
    qr: DL + '?app=pro&utm_source=flyer&utm_campaign=app-pro', utmCampaign: 'app-pro',
    pdf: FILES + 'app-flyer-appliance-pro-8.5x11.pdf', png: FILES + 'app-flyer-appliance-pro-8.5x11-preview.png',
    facts: 'Commercial: written quote only, no prices · Mon–Fri 8am–7pm · (844) 460-7038',
    distribution: 'Business hand-out — commercial facility visits only',
    status: 'READY TO PRINT — NOT PRINTED',
  },
];

// Playbook layer — one guidance block per Speed Home play that has pieces in
// this book. The other 7 plays (Surround, Community, Reactivate, Protect,
// Smart, Express as a standalone, Route Fill) have no print pieces yet.
export const FLY_BOOK_PLAYS = [
  { play: 'Rescue', pieces: ['FB-01'], objective: 'Turn an active appliance failure into a booked diagnostic this week.', audience: 'Homeowners with a failing refrigerator', distribution: 'Hand-out on service routes + station display', tracking: 'QR utm_campaign=fridge-down → Super Booking → Book OS attribution; judge on tracked calls/bookings', killScale: 'Zero tracked calls/bookings in the test window = stop; tracked bookings = scale on Owner approval only', consent: 'Hand out in person or at serviced doors only; no mailbox placement' },
  { play: 'Direct', pieces: ['FB-02', 'FB-13', 'FB-14'], objective: 'One clear offer, one direct response — scan or call now.', audience: 'Quote-comparing homeowners (FB-02); property managers (FB-13); commercial facilities (FB-14) — each piece stays on its own door', distribution: 'Hand-out; FB-02 also stamped mail', tracking: 'Per-piece utm_campaign (99-comes-back / app-connect-pro / app-pro) → Book OS attribution', killScale: 'Zero tracked response in the test window = stop that piece; doors are judged separately, never pooled', consent: 'Mail only when stamped; business pieces delivered to businesses only' },
  { play: 'Group', pieces: ['FB-03'], objective: 'Win multi-unit accounts: one call covers every property.', audience: 'Property managers, landlords, HOAs', distribution: 'Field-rep delivery to property management offices', tracking: 'QR utm_campaign=property-manager → Super Booking → Book OS; account sign-ups tracked per office visit log', killScale: 'No account conversations from a route of office visits = rework the route, not the price', consent: 'Business visits only; never on residential doors; PM facts never appear on residential pieces' },
  { play: 'Seasonal', pieces: ['FB-04'], objective: 'Book pre-gathering checks before ovens and ice makers fail under load.', audience: 'Homeowners hosting gatherings', distribution: 'Station displays + market/mall seasonal placements (permission first)', tracking: 'QR utm_campaign=guests-coming → Super Booking → Book OS', killScale: 'Season-bound: the play ends with the season; results decide next season, no evergreen reprint', consent: 'Market/mall placement only with written location permission' },
  { play: 'Local', pieces: ['FB-05', 'FB-08'], objective: 'Make the neighborhood station the booking point: scan where you stand.', audience: 'Passers-by at SpeedStations and partner displays', distribution: 'Station displays — SpeedStation, Street Pulse Market, Street Pulse Mall (Location Expansion model)', tracking: 'QR utm_campaign=qr-first / speed-home-station → Super Booking → Book OS, per-station source once stations exist', killScale: 'Stations live 0 today: this play cannot scale until a real station with written permission exists', consent: 'No station claimed live at any location until it is real and permitted' },
  { play: 'Move-In', pieces: ['FB-06', 'FB-10'], objective: 'Be the first call a new homeowner saves: check every appliance in the new home.', audience: 'New move-ins across the 65-city service area', distribution: 'Welcome-kit hand-out + stamped mail (FB-06); door hanger route in move-in complexes (FB-10)', tracking: 'utm_campaign=move-in split by utm_source (flyer vs hanger) → Book OS', killScale: 'Zero tracked bookings from a complex = leave that complex out of the next route', consent: 'Complex permission + city solicitation rules verified before hanger routes; mail stamped only' },
  { play: 'Referral', pieces: ['FB-07'], objective: 'Turn completed jobs into neighbor bookings with the adopted referral economics.', audience: 'Existing customers and their neighbors', distribution: 'Post-service hand-out by techs/reps + station display', tracking: 'QR utm_campaign=refer-members → Super Booking → Book OS; referral credits only after a completed paid repair', killScale: 'Credits follow the adopted program ($25 / $35 at 5 / $50 at 10, 12-month expiry); a piece that produces scans but no completed repairs is reworked, not scaled', consent: 'Handed to real customers after real service; no invented reviews or ratings anywhere on the piece' },
  { play: 'Repeat', pieces: ['FB-09'], objective: 'Recover the missed visit: the appliance still needs help, the booking is one scan away.', audience: 'Homes where a visit was missed', distribution: 'Door hanger left at serviced/missed doors by the visiting rep/tech', tracking: 'QR utm_campaign=missed-you → Super Booking → Book OS', killScale: 'Recovery rate judged per route; a route with zero rebookings is reviewed before more hangers print', consent: 'Left only at doors the company actually visited; never blanketed on unvisited streets' },
  { play: 'Cluster', pieces: ['FB-11'], objective: 'Book both laundry machines in one visit — denser routes, fewer trips.', audience: 'Homes on laundry-dense routes', distribution: 'Door hanger route + laundromat-adjacent placement (permission first)', tracking: 'QR utm_campaign=washer-dryer-pair → Super Booking → Book OS; paired bookings counted as cluster wins', killScale: 'If pair bookings do not beat single bookings on the same route, the piece stops', consent: 'Laundromat placement only with owner permission; solicitation rules on every route' },
  { play: 'Membership', pieces: ['FB-12'], objective: 'Move customers into the Appliance Connect app: book, track, garage, offers in one place.', audience: 'Residential customers', distribution: 'Station display + hand-out', tracking: 'QR → /app-download?app=connect with utm_campaign=app-connect; app installs and in-app bookings judged in Book OS', killScale: 'Scans without installs/bookings = rework the piece; no download numbers are claimed until the stores/backend report them', consent: 'Residential facts only; no PM or commercial content on this door' },
];

export const FLY_BOOK_PLAYS_WITHOUT_PIECES = ['Surround', 'Community', 'Reactivate', 'Protect', 'Smart', 'Express (standalone)', 'Route Fill'];

// PulseStreet registration — the same 14 pieces as street-level campaign
// entries (Area 141). Registered, not launched: placements live 0,
// partners 0, distributed 0, spend $0.
export const FLY_BOOK_PULSESTREET = [
  { id: 'FB-01', piece: 'Fridge Down = Food Down', door: 'Residential', play: 'Rescue', streetPlay: 'SpeedStation flyer display + field-rep hand-outs on supermarket-adjacent routes (permission first)', utmCampaign: 'fridge-down' },
  { id: 'FB-02', piece: 'The $99 That Comes Back', door: 'Residential', play: 'Direct', streetPlay: 'Station display + rep hand-outs at serviced doors on active routes', utmCampaign: '99-comes-back' },
  { id: 'FB-03', piece: 'Property Manager / HOA Edition', door: 'Property Manager', play: 'Group', streetPlay: 'Field-rep office route: hand-delivered to property management offices (Mon apartments/PM slot in the PulseStreet weekly rhythm)', utmCampaign: 'property-manager' },
  { id: 'FB-04', piece: "Guests Coming? Don't Let the Oven Quit", door: 'Residential', play: 'Seasonal', streetPlay: 'Street Pulse Market + Street Pulse Mall seasonal displays (written location permission first)', utmCampaign: 'guests-coming' },
  { id: 'FB-05', piece: 'QR-First — SCAN. BOOK. FIXED.', door: 'Residential', play: 'Local', streetPlay: 'Station hero display — the giant-QR piece fronts the SpeedStation flyer rack', utmCampaign: 'qr-first' },
  { id: 'FB-06', piece: 'Move-In / Welcome to the Neighborhood', door: 'Residential', play: 'Move-In', streetPlay: 'Welcome-kit stock at stations + rep hand-outs in move-in complexes (permission first)', utmCampaign: 'move-in' },
  { id: 'FB-07', piece: 'Members Refer Members', door: 'Residential', play: 'Referral', streetPlay: 'Post-service hand-out by field reps/techs + station display stock', utmCampaign: 'refer-members' },
  { id: 'FB-08', piece: 'Speed Home Station', door: 'Residential', play: 'Local', streetPlay: 'The station\'s own display piece at SpeedStation / Market / Mall placements once permitted', utmCampaign: 'speed-home-station' },
  { id: 'FB-09', piece: 'Sorry We Missed You (hanger)', door: 'Residential', play: 'Repeat', streetPlay: 'Field-rep door route: left at serviced/missed doors during route work', utmCampaign: 'missed-you' },
  { id: 'FB-10', piece: 'Move-In Welcome Hanger', door: 'Residential', play: 'Move-In', streetPlay: 'Field-rep door route in move-in heavy complexes (permission + solicitation check first)', utmCampaign: 'move-in' },
  { id: 'FB-11', piece: 'Washer AND Dryer — Book the Pair (hanger)', door: 'Residential', play: 'Cluster', streetPlay: 'Door route + laundromat-adjacent placement on the Wed laundry slot (permission first)', utmCampaign: 'washer-dryer-pair' },
  { id: 'FB-12', piece: 'App Flyer — Appliance Connect', door: 'Residential', play: 'Membership', streetPlay: 'Station display + rep hand-outs at residential placements', utmCampaign: 'app-connect' },
  { id: 'FB-13', piece: 'App Flyer — Appliance Connect Pro', door: 'Property Manager', play: 'Direct', streetPlay: 'Field-rep office route with FB-03: PM offices only', utmCampaign: 'app-connect-pro' },
  { id: 'FB-14', piece: 'App Flyer — Appliance Pro', door: 'Commercial', play: 'Direct', streetPlay: 'Commercial facility visits (Thu shopping/commercial slot): hand-delivered, quote-only', utmCampaign: 'app-pro' },
];

export const FLY_BOOK = {
  meta: FLY_BOOK_META,
  pieces: FLY_BOOK_PIECES,
  plays: FLY_BOOK_PLAYS,
  playsWithoutPieces: FLY_BOOK_PLAYS_WITHOUT_PIECES,
  pulsestreet: {
    area: 141,
    surface: 'PulseStreet Marketing OS — Top Connect (/pulsestreet-marketing) + /pulsestreet',
    status: 'REGISTERED — NOT LAUNCHED',
    counts: { entries: 14, placementsLive: 0, partners: 0, distributed: 0, spend: 0 },
    model: 'Street-level distribution per the Location Expansion model: SpeedStations at Appliance Plus stores, GreaterZone micro hubs, Street Pulse Market, Street Pulse Mall — each with flyer display, PulseStream screen, QR/NFC and BookPOS point, tracked by source + station ID back to Book OS. Locations are 0 until real sites + written permission exist.',
    entries: FLY_BOOK_PULSESTREET,
  },
  flyos: {
    surface: 'Speed Flyers FlyOS (speed-flyers-flyos.vercel.app) — Playbook register',
    status: 'REGISTERED in the FlyOS playbook library as SF-13..SF-26, status ready-not-launched. NOT added to the public 139-flyer rotation.',
  },
  library: FLY_OS_LIBRARY,
};
