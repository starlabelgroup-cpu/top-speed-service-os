// ─── Network OS Directory (Top Speed Appliance Network Master Blueprint) ──
// the Owner directed 2026-12-05: restructure all operating systems and build
// all others in organized columns, added in the workstation. This is the
// blueprint's full directory — 8 foundational platforms and every named OS
// in its blueprint column — each with its TRUE state in the ecosystem
// today: LIVE (a real surface exists, linked), PARTIAL (a real slice
// exists inside another system), GATED (built, waiting on an owner or
// legal gate), PLANNED (named in the blueprint, a registry entry only —
// never dressed as built).

// [name, state, url, note]
const F = [
  ['Commerce OS', 'PARTIAL', '/campaigns', 'Transactions and omnichannel commerce — the Sales OS storefront and Pepper Lists carry it today.'],
  ['Service OS', 'LIVE', '/navigator', 'Repair and field service operations — the single authority every other system connects to.'],
  ['Sales OS', 'LIVE', '/lead-center', 'Lead-to-sale workflow: Lead Center, pipeline, quotes, product sales.'],
  ['ERP OS', 'PARTIAL', '/navigator', 'The Service OS acts as the ERP core (purchasing, workforce, locations, approvals, reporting) until a dedicated ERP slice is approved.'],
  ['CRM OS', 'LIVE', '/lead-center', 'Customer relationships on the same live records — no separate CRM store, by the architecture law.'],
  ['Speedy.io', 'GATED', '/call-center', 'Communications and recovery dialer — adopted into the Service OS; telephony waits on the Twilio ISV steps + TCPA review.'],
  ['Top Speed Intelligence', 'LIVE', '/intelligence', 'AI and business intelligence: the scoped assistants with their true engine states.'],
  ['Command Center', 'LIVE', '/navigator', 'Network administration: multi-brand, multi-company, permissions, tenant administration.'],
];

const COLUMNS = [
  { title: 'Commerce, retail and revenue', items: [
    ['Commerce OS', 'PARTIAL', '/campaigns', ''], ['Sales OS', 'LIVE', '/lead-center', ''], ['Retail OS', 'PLANNED', null, ''],
    ['Marketplace OS', 'PARTIAL', null, 'Pepper Lists is the live marketplace.'], ['Storefront OS', 'PARTIAL', null, 'The satellite storefront fleet.'],
    ['Ecommerce OS', 'PARTIAL', null, ''], ['POS OS', 'PLANNED', null, ''], ['B2B Commerce OS', 'PARTIAL', null, 'Commercial surfaces.'],
    ['Subscription OS', 'PLANNED', null, ''], ['Pricing OS', 'PARTIAL', null, 'The platform rate card.'], ['Promotions OS', 'LIVE', '/communications', 'Offers & promos run on the platform today.'],
    ['Product Discovery OS', 'PARTIAL', '/intelligence', 'Turbo AI Powered Search.'], ['Order OS', 'LIVE', '/campaigns', 'Sales OS orders.'],
    ['Customer Account OS', 'LIVE', null, 'Customer accounts complete on the spot, free.'], ['Returns OS', 'PLANNED', null, ''],
    ['Tax OS', 'PLANNED', null, 'Tax rate is owner-set config — never invented.'], ['Gift Card OS', 'PLANNED', null, ''],
    ['Financing Integration OS', 'PLANNED', null, ''], ['Affiliate OS', 'PLANNED', null, ''], ['Commission OS', 'PARTIAL', null, ''],
    ['Franchise OS', 'PLANNED', null, ''], ['Reseller OS', 'PLANNED', null, ''], ['Loyalty OS', 'PARTIAL', null, 'Referral rewards carry loyalty today.'],
  ]},
  { title: 'Service and technical operations', items: [
    ['Service OS', 'LIVE', '/navigator', ''], ['Dispatch OS', 'LIVE', '/call-center', ''], ['Field Service OS', 'LIVE', null, 'Field Pro + Network Pro.'],
    ['Technician OS', 'LIVE', null, 'Pro Tech registry and divisions.'], ['Booking OS', 'LIVE', null, 'Book OS.'], ['Scheduling OS', 'LIVE', '/ai-calendar', 'Super Speedy AI Calendar.'],
    ['Diagnostics OS', 'PARTIAL', null, 'Speedy diagnostics + Appliance Plug.'], ['Installation OS', 'PARTIAL', null, ''],
    ['Maintenance OS', 'PLANNED', null, ''], ['Warranty OS', 'PARTIAL', null, 'The Warranty Management System inside the OS.'],
    ['Claims OS', 'PLANNED', null, ''], ['Parts OS', 'PARTIAL', null, '186-part OEM catalog + parts divisions.'],
    ['Repair Estimate OS', 'LIVE', null, 'Estimates system.'], ['Work Order OS', 'LIVE', null, 'The work-order standard (PT-310).'],
    ['Quality OS', 'PLANNED', null, ''], ['Customer Support OS', 'PARTIAL', null, 'Speedy chat on every surface.'],
    ['Property OS', 'PARTIAL', null, 'Property-manager surfaces.'], ['Commercial Service OS', 'LIVE', null, 'Appliance Pro — commercial only.'],
  ]},
  { title: 'Inventory, supply chain and procurement', items: [
    ['Inventory OS', 'PARTIAL', null, ''], ['Warehouse OS', 'PLANNED', null, ''], ['Procurement OS', 'PLANNED', null, ''],
    ['Supplier OS', 'PARTIAL', null, 'Marcone / Encompass / Parts Town — manual access today.'], ['Vendor OS', 'PARTIAL', null, ''],
    ['Supply Chain OS', 'PLANNED', null, ''], ['Product Information OS', 'PARTIAL', null, ''],
    ['Catalog OS', 'LIVE', null, 'Parts, Pepper Lists and Sales OS catalogs.'], ['Purchasing OS', 'PLANNED', null, ''],
    ['Receiving OS', 'PLANNED', null, ''], ['Replenishment OS', 'PLANNED', null, ''], ['Asset OS', 'PLANNED', null, ''],
    ['Serial Number OS', 'PLANNED', null, ''], ['Model Number OS', 'PLANNED', null, ''], ['Forecasting OS', 'PLANNED', null, ''],
  ]},
  { title: 'Logistics and transportation', items: [
    ['Logistics OS', 'PLANNED', null, ''], ['Delivery OS', 'PARTIAL', null, ''], ['Fleet OS', 'PARTIAL', null, 'The tech app fleet.'],
    ['Route OS', 'PARTIAL', null, 'Dispatch mapping.'], ['Driver OS', 'PARTIAL', null, ''], ['Transport Dispatch OS', 'PARTIAL', null, ''],
    ['Installation Routing OS', 'PLANNED', null, ''], ['Last Mile OS', 'PLANNED', null, ''], ['Tracking OS', 'LIVE', null, 'Track My Tech.'],
    ['Pickup OS', 'PLANNED', null, ''], ['Haul-Away OS', 'PLANNED', null, ''], ['Reverse Logistics OS', 'PLANNED', null, ''], ['3PL OS', 'PLANNED', null, ''],
  ]},
  { title: 'Customer, marketing and communications', items: [
    ['CRM OS', 'LIVE', '/lead-center', ''], ['Customer 360 OS', 'PARTIAL', '/recovery', 'PT-315 in the wave; the Recovery board carries history today.'],
    ['CDP OS', 'PLANNED', null, ''], ['Lead OS', 'LIVE', '/lead-center', ''], ['Marketing OS', 'LIVE', '/campaigns', ''],
    ['Advertising OS', 'LIVE', '/ads-super-system', 'The Ads Super System.'], ['SEO OS', 'PARTIAL', null, 'The PT-298 fleet program.'],
    ['Reputation OS', 'LIVE', '/communications', 'Review funnel + responder + GBP Flywheel.'], ['Referral OS', 'LIVE', null, 'ApplianceReferral rewards.'],
    ['Loyalty OS', 'PARTIAL', null, ''], ['Email OS', 'LIVE', '/communications', ''], ['SMS OS', 'GATED', '/communications', 'Twilio ISV + TCPA gates.'],
    ['Contact Center OS', 'PARTIAL', '/call-center', ''], ['Call Center OS', 'LIVE', '/call-center', ''], ['Dialer OS', 'GATED', '/call-center', 'Speedy.io — telephony disabled until the gates clear.'],
    ['Recovery OS', 'LIVE', '/recovery', 'PT-319, adopted 2026-12-04.'], ['Social Media OS', 'LIVE', null, 'Facebook OS + connected social.'],
    ['Content OS', 'PARTIAL', '/campaigns', 'Campaign engine + Flywheel drafting.'], ['Booking Conversion OS', 'PARTIAL', '/ads-super-system', 'The THA conversion tag is captured; wiring is P-58.'],
  ]},
  { title: 'Finance and administration', items: [
    ['Finance OS', 'PARTIAL', null, 'Top Speed Finance — payments + QuickBooks under one name.'], ['Accounting OS', 'PARTIAL', null, 'QuickBooks connected; sync unverified.'],
    ['Billing OS', 'LIVE', null, ''], ['Payments OS', 'PARTIAL', null, 'Card payments configured; Stripe stays NOT_CONNECTED until the Owner\u2019s bank step.'],
    ['Invoicing OS', 'LIVE', null, ''], ['Tax OS', 'PLANNED', null, ''], ['Payroll OS', 'PARTIAL', null, 'Pro Tech payroll design — employee payroll separate from contractor settlements.'],
    ['Commission OS', 'PARTIAL', null, ''], ['Expense OS', 'PLANNED', null, ''], ['Budget OS', 'PLANNED', null, ''],
    ['Cash Flow OS', 'PLANNED', null, ''], ['Profitability OS', 'PLANNED', null, ''], ['Credit Workflow OS', 'PLANNED', null, ''],
    ['Financing Integration OS', 'PLANNED', null, ''], ['Reconciliation OS', 'PLANNED', null, ''],
    ['Accounts Payable OS', 'PLANNED', null, ''], ['Accounts Receivable OS', 'PARTIAL', null, ''],
  ]},
  { title: 'Workforce and organization', items: [
    ['HR OS', 'PLANNED', null, ''], ['Employee OS', 'PARTIAL', null, 'Pro Tech personnel records.'], ['Recruitment OS', 'PLANNED', null, ''],
    ['Onboarding OS', 'PARTIAL', null, ''], ['Training OS', 'LIVE', null, 'The Academy.'], ['Certification OS', 'PARTIAL', null, 'Academy certifications.'],
    ['Performance OS', 'PARTIAL', null, ''], ['Time Clock OS', 'PLANNED', null, ''], ['Labor OS', 'PLANNED', null, ''],
    ['Safety OS', 'PLANNED', null, ''], ['Knowledge OS', 'LIVE', '/intelligence', '437-document knowledge corpus + Academy.'],
    ['Employee Communication OS', 'PARTIAL', null, ''], ['Permission OS', 'LIVE', null, 'Roles, Speedy Verify + Layer 2, Rule Zero.'],
  ]},
  { title: 'AI, automation and intelligence', items: [
    ['AI OS', 'LIVE', '/intelligence', ''], ['Automation OS', 'PARTIAL', null, 'Event alerts + Flywheel cycles.'], ['Agent OS', 'PARTIAL', '/intelligence', 'Pepper, the operations agent.'],
    ['Intelligence OS', 'LIVE', '/intelligence', ''], ['Analytics OS', 'PARTIAL', null, ''], ['Predictive OS', 'PLANNED', null, ''],
    ['Recommendation OS', 'LIVE', '/intelligence', 'Speedy recommendations.'], ['Matching OS', 'LIVE', '/recovery', 'Dispatch matching (sort-only) + recovery matching with human review.'],
    ['Knowledge OS', 'LIVE', '/intelligence', ''], ['Voice AI OS', 'GATED', '/call-center', 'The dialer voice layer waits on Twilio + legal.'],
    ['Vision AI OS', 'PARTIAL', null, 'Photo diagnosis + Plug reads.'], ['Diagnostic AI OS', 'PARTIAL', '/intelligence', 'Full-strength Claude diagnostics wait on PT-214.'],
    ['Forecasting AI OS', 'PLANNED', null, ''], ['Fraud Detection OS', 'PARTIAL', null, 'The Intake Shield.'], ['Decision Support OS', 'PARTIAL', null, ''],
  ]},
  { title: 'Enterprise technology and governance', items: [
    ['ERP OS', 'PARTIAL', '/navigator', ''], ['Integration OS', 'LIVE', '/integrations', 'The Integrations Hub.'], ['API OS', 'LIVE', '/integrations', ''],
    ['Data OS', 'PARTIAL', null, ''], ['Database Administration OS', 'PLANNED', null, ''], ['Identity OS', 'LIVE', null, 'Auth, Verify, Layer 2.'],
    ['Security OS', 'LIVE', null, 'Rule Zero + Intake Shield.'], ['Compliance OS', 'PARTIAL', '/recovery', 'Consent, suppression, eligibility, TCPA gates.'],
    ['Audit OS', 'LIVE', null, 'Platform events are the audit trail.'], ['Document OS', 'PARTIAL', null, ''], ['Contract OS', 'PARTIAL', null, 'Commercial agreements.'],
    ['Legal Operations OS', 'PLANNED', null, ''], ['IT OS', 'PARTIAL', null, ''], ['Cloud Operations OS', 'PARTIAL', null, ''],
    ['Monitoring OS', 'LIVE', null, 'Daily systems-health sweeps.'], ['Backup OS', 'PLANNED', null, ''], ['Developer OS', 'PARTIAL', null, ''],
  ]},
  { title: 'Executive and multi-company', items: [
    ['Command Center OS', 'LIVE', '/navigator', ''], ['Executive OS', 'PARTIAL', null, ''], ['Business Management OS', 'LIVE', null, 'The back-end management system (PT-262 line).'],
    ['Location OS', 'PARTIAL', null, ''], ['Multi-Tenant OS', 'PARTIAL', '/integrations', 'PT-323 — strict tenant isolation.'], ['Franchise Management OS', 'PLANNED', null, ''],
    ['Partner OS', 'PARTIAL', null, 'The provider network.'], ['License OS', 'PLANNED', null, ''], ['Strategy OS', 'PARTIAL', null, 'Innovation OS — the 900-slot registry.'],
    ['KPI OS', 'PARTIAL', null, 'Business Dashboard actuals.'], ['Reporting OS', 'LIVE', null, 'Daily briefs, health sweeps, ads reviews.'], ['Governance OS', 'LIVE', null, 'The Pepper Rule Book + compliance log.'],
  ]},
  { title: 'Appliance industry extensions', items: [
    ['Manufacturer OS', 'PLANNED', null, ''], ['Distribution OS', 'PARTIAL', null, 'Parts divisions.'], ['Dealer OS', 'PLANNED', null, ''],
    ['Property Management OS', 'PARTIAL', null, ''], ['Appliance Lifecycle OS', 'PARTIAL', '/recovery', 'Register, maintain, repair, refurbish, resell, recycle.'],
    ['Rental OS', 'PLANNED', null, ''], ['Leasing OS', 'PLANNED', null, ''], ['Financing OS', 'PLANNED', null, ''],
    ['Warranty and Protection OS', 'PARTIAL', null, ''], ['Insurance/Risk Workflow OS', 'PLANNED', null, ''], ['Smart Appliance OS', 'PLANNED', null, ''],
    ['Refurbishment OS', 'PLANNED', null, ''], ['Trade-In OS', 'PLANNED', null, ''], ['Recycling OS', 'PLANNED', null, ''],
    ['Resale OS', 'PARTIAL', null, 'Pepper Lists + Marketplace.'],
  ]},
];

function mapItem([name, state, url, note]) { return { name, state, url: url || null, note: note || '' }; }

export function osDirectory() {
  const columns = COLUMNS.map((c) => ({ title: c.title, items: c.items.map(mapItem) }));
  const counts = { LIVE: 0, PARTIAL: 0, GATED: 0, PLANNED: 0 };
  for (const c in counts) { /* noop guard */ }
  const tally = (items) => items.forEach((i) => { counts[i.state] = (counts[i.state] || 0) + 1; });
  columns.forEach((c) => tally(c.items));
  const foundations = F.map(mapItem);
  tally(foundations);
  return {
    generatedAt: new Date().toISOString(),
    network: 'Top Speed Appliance Network',
    principle: 'One network, shared identity, connected records and modular operating systems — the blueprint\u2019s core principle, and the ecosystem\u2019s architecture law.',
    foundations,
    columns,
    counts,
    totalSystems: foundations.length + columns.reduce((a, c) => a + c.items.length, 0),
    honestyRule: 'LIVE means a real surface exists today. PARTIAL means a real slice lives inside another system. PLANNED systems are registry entries from the blueprint — structure only, never presented as built.',
  };
}
