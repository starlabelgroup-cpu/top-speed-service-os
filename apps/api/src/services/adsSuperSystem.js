// ─── Ads Super System (the Owner's sketch, 2026-12-04 23:01 EST) ─────────────
// The multi-brand Google system from the Owner's notebook: every brand gets
// its own Gmail + Google Ads account under a manager account, run by
// Pepper through the Google Ads API MCP connector and Ryze, and every
// website feeds the ONE booking system (Service OS / Book OS / CRM) with
// Flywheel retargeting across accounts.
//
// Truth discipline: an entry shows a real account number only where one
// exists and Pepper has verified it. Everything else is TO CREATE — the
// per-brand Google-side creation (Gmail signup, ads account creation,
// billing, verification) is the Owner's step, sequenced on the console.

export const SUPER_SYSTEM_BRANDS = [
  { brand: 'Total Home Appliance Repair', website: 'totalhomeappliance.com', gmail: 'totalhomeappliancerepair624@gmail.com', adsAccount: '1578206186', manager: '4578560184', state: 'LIVE', note: 'The worked example from the sketch, already real: billing verified, 3 campaigns built + paused awaiting the Owner\u2019s unpause, PepperLists Brand Defense live. Bookings land in Book OS + CRM with full attribution.' },
  { brand: 'Top Speed Appliance (flagship)', website: 'topspeedserviceos.com', gmail: 'starlabelgroup@gmail.com', adsAccount: '6489914065', manager: '2632405117', state: 'PARTIAL', note: 'The main Top Speed ads account (26 campaigns, all paused) sits under a different manager and is not readable through the Total Home manager connection — linking it under one roof is a manager-side step for the Owner.' },
  { brand: 'US1 Appliance (Repair)', website: 'us1appliance.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Site live on its vercel host; the custom domain awaits ownership confirmation before ads can point at it.' },
  { brand: 'US1 Appliances (Sales)', website: 'us1appliances.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Shop live with the honest empty catalog until the first real product is activated in Sales OS.' },
  { brand: 'Appliance Pro', website: 'appliancepro.net', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Commercial-only brand; site + app live.' },
  { brand: 'Appliance Connect', website: 'applianceconnect.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Homeowner + property-manager brand; site + app live.' },
  { brand: 'Appliance Referral', website: 'appliancereferral.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'The referral program\u2019s public home; ads follow the referral launch.' },
  { brand: 'Broward Appliance Source', website: 'browardapplianceservice.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Domain held (renews 2027-01-02); satellite site in the PT-298 fleet queue.' },
  { brand: 'Florida Appliance Repair', website: 'floridappliancerepair.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Satellite site live; ads account not yet created.' },
  { brand: 'Max Appliance', website: 'maxappliance.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Domain ownership to confirm before any account work.' },
  { brand: 'Appliance Fix', website: 'topspeedappliance.net', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Brand row from the sketch; rides the .net flagship until its own account exists.' },
  { brand: 'Appliance Man', website: 'topspeedserviceos.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Brand row from the sketch.' },
  { brand: 'Appliance Plug', website: 'topspeedserviceos.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Brand row from the sketch; the Plug platform itself is live inside the Service OS.' },
  { brand: 'Fix My Appliance FL', website: 'fixmyappliancefl.com', gmail: 'TO CREATE', adsAccount: 'TO CREATE', manager: 'TO CREATE', state: 'PLANNED', note: 'Domain ownership to confirm before any account work.' },
];

export const SUPER_SYSTEM_FLOW = [
  'One manager roof: brand Ads accounts link under the manager account so Pepper runs every brand from one connection (the Google Ads API MCP connector + Ryze).',
  'Every brand website books into the ONE Service OS — Book OS + CRM — with the brand, source and click attribution (UTM + gclid) carried on the booking, so the Recovery board and Lead Center see which brand produced every customer.',
  'Flywheel retargeting: audiences built from real booking and recovery records flow back into the brand accounts as retargeting — no audience is ever invented.',
  'Pepper is ads manager on every account: builds and monitors daily; enabling, funding, budgets and verifications stay the Owner\u2019s taps.',
];

export const SUPER_SYSTEM_CREATION_SEQUENCE = [
  'the Owner creates the brand Gmail (his identity + phone verification — Google only allows the owner).',
  'the Owner creates the brand Google Ads account (or Pepper prepares it and the Owner completes billing + business verification).',
  'The account links under the manager roof; Pepper verifies read access through the MCP connector.',
  'Pepper builds the brand campaigns PAUSED from the approved strategy pattern, verifies by read-back, and the Owner unpauses.',
];

export function superSystemRegistry() {
  return {
    generatedAt: new Date().toISOString(),
    brands: SUPER_SYSTEM_BRANDS,
    flow: SUPER_SYSTEM_FLOW,
    creationSequence: SUPER_SYSTEM_CREATION_SEQUENCE,
    liveCount: SUPER_SYSTEM_BRANDS.filter((b) => b.state === 'LIVE').length,
    partialCount: SUPER_SYSTEM_BRANDS.filter((b) => b.state === 'PARTIAL').length,
    plannedCount: SUPER_SYSTEM_BRANDS.filter((b) => b.state === 'PLANNED').length,
  };
}
