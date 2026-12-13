// Pepper Approval Log entries (P-132 / D-107, 2026-12-12).
// Staff-only data: served ONLY by the authenticated route in
// routes/approvalLog.js. Never embed these entries in public HTML.
// Source of truth: ~/workspace/pepper-ops/approval-log/approvals.json
// (Pepper's CLI log); this snapshot refreshes on each approval-log deploy.
export const APPROVAL_LOG_ENTRIES = [
 {
  "id": "APR-20261212-001",
  "datetime_est": "2026-12-12 09:17",
  "item": "P-126 + P-127 + P-128 + P-129 overlap/contrast/sitemap fix packs",
  "wording": "Approve P-126 + P-127 + P-128 + P-129 (option tap)",
  "scope": "Flagship, satellites, .net Preview, Overdrive staging; D-100/D-101/D-102",
  "status": "EXECUTED_PARTIAL",
  "evidence": "Flagship 72058ae9 sw v94; repairs bcab71da; cleanout a333c46f; shop d78b94d9; turbo 72a0eb46; .net Preview f6615145; Overdrive staged Vercel re-auth; phone proof owed"
 },
 {
  "id": "APR-20261212-002",
  "datetime_est": "2026-12-12 10:21",
  "item": ".net Preview promotion",
  "wording": "Promote .net Preview (option tap)",
  "scope": "Promote orbit-haven Preview f6615145 to www.topspeedappliance.net production",
  "status": "EXECUTED_LIVE",
  "evidence": "Production deployment 326oETHVsQ1pfoVVqfieTCtwdUQV Ready 10:22 EST; hero/MEET SPEEDY/Jobs footer/no g.page verified"
 },
 {
  "id": "APR-20261212-003",
  "datetime_est": "2026-12-12 11:43",
  "item": "Apple Developer documents setup",
  "wording": "Setup now / Send to apple / Open in browser",
  "scope": "Prepare Apple enrollment FDHS5X8P4Q document upload; Ramone signs/pays/verifies",
  "status": "IN_PROGRESS_BLOCKED",
  "evidence": "Exact list found service@ Gmail; Managed Apple Account blocked; packet + employment letter ready; nothing uploaded"
 },
 {
  "id": "APR-20261212-004",
  "datetime_est": "2026-12-12 14:32",
  "item": "LSA restore research",
  "wording": "Show me what restoring LSA would take before I decide (option tap)",
  "scope": "Research only, no GBP recreation at that step",
  "status": "EXECUTED",
  "evidence": "Report: GBP recreation required, up to 5 business days, screening 3-4 weeks if redo, $390/week budget"
 },
 {
  "id": "APR-20261212-005",
  "datetime_est": "2026-12-12 14:32",
  "item": "P-130 + P-131 fix packs",
  "wording": "Approve P-130 + P-131 (option tap)",
  "scope": "D-103/D-104/D-105: Total Home dead GBP links, clearance, .net pill stack, fleet guard",
  "status": "EXECUTED_PARTIAL",
  "evidence": "Total Home 9a285921; shop c1a7e6b4; flagship de49c95c sw v95; .net edcfa65c Preview only not promoted; phone proof owed"
 },
 {
  "id": "APR-20261212-006",
  "datetime_est": "2026-12-12 14:32",
  "item": "Sunbiz Certificate of Status payment preparation",
  "wording": "Open Sunbiz so I can pay the $5 Certificate of Status (option tap)",
  "scope": "Prepare order to payment for TOP SPEED APPLIANCE, LLC; Ramone pays himself",
  "status": "BLOCKED_PAYMENT",
  "evidence": "Entity L26000549117 ACTIVE; total $5.00; delivery service@topspeedappliance.net; payment failed AVS billing-address mismatch, retry owed"
 },
 {
  "id": "APR-20261212-007",
  "datetime_est": "2026-12-12 14:32",
  "item": "Campaign GBP cleanup",
  "wording": "Approve campaign GBP cleanup (option tap)",
  "scope": "Remove stale GBP spec from 6 MAPS_PROFILES campaign records/factory",
  "status": "EXECUTED",
  "evidence": "Commit 3c4e9ab9; counts GBP/Google Business/g.page 0; today's 6 drafts blocked, tomorrow clean; zero spend"
 },
 {
  "id": "APR-20261212-008",
  "datetime_est": "2026-12-12 14:34",
  "item": "GBP recreation + LSA dashboard read",
  "wording": "Authorize GBP recreation + LSA dashboard read (option tap)",
  "scope": "Recreate Top Speed Appliance GBP service-area, read LSA 473-487-5749, no budget/billing change",
  "status": "EXECUTED_PARTIAL",
  "evidence": "GBP recreated ID 13198738789351155752 verification required not visible; LSA only GBP link blocks, $390/week, toggle on, no spend changed; Ramone verification owed"
 },
 {
  "id": "APR-20261212-009",
  "datetime_est": "2026-12-12 14:39",
  "item": "Broward dead GBP link fix",
  "wording": "Approve Broward dead-link fix (option tap)",
  "scope": "Remove PEAE/g.page home+llms+llms-full, point to /top-reviews",
  "status": "EXECUTED_LIVE",
  "evidence": "Commit 32844254; live counts 0/0/0; guards 0/0"
 },
 {
  "id": "APR-20261212-010",
  "datetime_est": "2026-12-12 15:26",
  "item": "Pepper Approval Log System",
  "wording": "Create a approval log system by pepper approve",
  "scope": "Durable searchable approval log, backfill today, workstation/System Map if platform surface built",
  "status": "EXECUTED_LIVE",
  "evidence": "~/workspace/pepper-ops/approval-log/ (json+md+CLI+console); platform deployed 2026-12-12 commit e08965b4 live /approval-log area 119 sw v96 (APR-20261212-011); phone proof owed"
 },
 {
  "id": "APR-20261212-011",
  "datetime_est": "2026-12-12 15:58",
  "item": "Deploy Approval Log live to flagship",
  "wording": "Deploy Approval Log live",
  "scope": "Flagship /approval-log staff-gated (PT-244 signed-out front door) + System Map area (OPS-13), searchable entries, guards 0/0, push readback, live verify, SW bump if needed",
  "status": "EXECUTED_LIVE",
  "evidence": "Commit e08965b4; live https://topspeedserviceos.com/approval-log 200 MD5 fb84e256=staged, 11 entries searchable+status filter, front-door signin PT-244, System Map area 119, access-badge STAFF ONLY, sw v96, guards 0/0, neighbours / /jobs-os /navigator 200, API health ok; Ramone phone/signed-in proof owed"
 },
 {
  "id": "APR-20261212-012",
  "datetime_est": "2026-12-12 19:06",
  "item": "P-132 / PT-482 approval-log privacy + audience-scope pack (D-107+D-108+D-109)",
  "wording": "Approve P-132",
  "scope": "Gate /approval-log entries behind staff auth (no public HTML entries), robots disallow, AppliancePro llms-full commercial scope no residential $99, Broward og/twitter tags, TECH-05 verify",
  "status": "APPROVED",
  "evidence": "pending"
 }
];
