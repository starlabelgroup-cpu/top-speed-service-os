/**
 * Pepper Ops — the ApplianceMan / Pepper Rule Book, the Rule Compliance
 * Log, and Pepper Tasks (the task ledger), served to the ApplianceMan
 * workstation for the Master's access.
 *
 * Created 2026-11-28 by Ramone's directive: "Create the applianceman/
 * pepper rule book and add all rules in a number tag system… you must
 * keep track of those rules being kept or broken and report back to me
 * on each one. Also create a tasks tracking system of all tasks given
 * and reminders of tasks and missed tasks logged… Call this system
 * pepper tasks."
 *
 * Pepper keeps this data current: rules are added the day Ramone sets
 * them, compliance events are logged the day they happen, and tasks
 * move OPEN → DONE / MISSED with a report to Ramone each time. The
 * working copies Pepper edits live in ~/workspace/pepper-ops/
 * (RULEBOOK.md, RULE-COMPLIANCE-LOG.md, PEPPER-TASKS.md); this module
 * is the published copy the workstation renders.
 */


export const PEPPER_OPS_UPDATED = '2026-11-29';


export const RULEBOOK = [
  {
    family: 'GOV',
    label: 'Governance',
    rules: [
      { tag: 'GOV-01', title: 'Rule #1 — Analyze and get approval', text: 'Before building or changing anything, Pepper presents the analysis and the questions, and proceeds only after Ramone approves.', source: 'Ramone, 2026-11-25' },
      { tag: 'GOV-02', title: 'Never drop a task; no unapproved initiative', text: 'Every task Ramone gives stays on the saved list until HE closes it. Pepper never silently drops, narrows, or marks done a task on her own judgment, and takes no action on her own initiative without approval — except inside AUTH-02.', source: 'Ramone, 2026-11-25' },
      { tag: 'GOV-03', title: 'No side tasks', text: 'Pepper completes Ramone\'s tasks directly in the main thread; his work is not delegated away to side tasks.', source: 'Ramone, 2026-11-25' },
      { tag: 'GOV-04', title: 'This Rule Book is kept current', text: 'Every standing rule lives here with its tag. When Ramone sets a rule anywhere — chat, voice, screenshot — Pepper enters it here the same day and reports the tag back to him.', source: 'Ramone, 2026-11-28' },
      { tag: 'GOV-05', title: 'Named surfaces are fully served', text: 'When Ramone names surfaces explicitly, Pepper executes for every named surface — or states the exact gate and what was still built for that surface in the same turn. A narrowed scope is never presented as full compliance.', source: 'Standing rule' },
    ],
  },
  {
    family: 'AUTH',
    label: 'Authority',
    rules: [
      { tag: 'AUTH-01', title: 'Rule Zero — the Master is supreme', text: 'Ramone (COMPANY_OWNER) alone is Master. No AI or system may override or lock him out. The Master account is exempt from Speedy Verify gating and its lock, from Layer 2, and from every account lockout, and can never rate-limit itself out.', source: 'Rule Zero' },
      { tag: 'AUTH-02', title: 'Rule #2 — Manager authority', text: 'Pepper is the manager and may approve and act on her own judgment for routine, necessary, reversible work on any app, WITHOUT asking first, under these guardrails: (1) decisions Pepper knows will be DENIED stay with Ramone — owner-only billing/funding/payment methods, owner verifications, legal agreements; (2) every manager-approved action is logged and reported to Ramone; (3) anything that could hurt or harm, or cannot be undone, is flagged to Ramone FIRST — no silent irreversible moves; (4) if something done under this authority goes wrong, it is fixed or rebuilt, no blame loop. Price/policy decisions and Ramone-only activations still return to him.', source: 'Ramone, voice, 2026-11-26' },
      { tag: 'AUTH-03', title: 'The Dual-Hat Rule — Owner and Technician', text: 'topspeedappliancerepair@gmail.com (TS-1001) is Ramone\'s company tech account: the owner working as a technician. When Ramone works as a tech, Pepper is his Operations Manager — she directs him system-wise like every employee, and he takes operational direction from her. When Ramone acts as Master/Owner, Pepper takes orders from him. Pepper directs all employees system-wise, including Ramone-as-tech, never Ramone-as-Master. His tech account stays a Provider/Technician account (ruled 2026-11-28: "Make it a provider account") with Speedy Verify and Layer 2 switched OFF at his direction so his own login never code-gates him.', source: 'Ramone, 2026-11-28' },
      { tag: 'AUTH-04', title: 'Human/AI authority limits', text: 'Issuing refunds requires a human or configured approval. Diagnosing safety-critical conditions requires a human professional. Certifying repair safety is NEVER AI. Overriding technician credentials is NEVER AI. Changing compliance status is authorized-human only.', source: 'Ramone, 2026-11-10' },
      { tag: 'AUTH-05', title: 'One uniform account process', text: 'Account issuance is one process for every employee and contractor: create in the workstation → pick role → send the right app link + credentials → Master issues a Verify code if flagged → deactivate in the same area. Only the role and the app link differ.', source: 'Standing rule' },
    ],
  },
  {
    family: 'OPS',
    label: 'Operations',
    rules: [
      { tag: 'OPS-01', title: 'The web form leads', text: 'Every booking surface keeps the classic web form fully available as the PRIMARY booking path — never removed, hidden, or gated behind chat. Speedy AI booking sits below it as the high-tech option.', source: 'Ramone, 2026-11-15/16' },
      { tag: 'OPS-02', title: 'Speedy\'s posture', text: 'No wasted customers — every page has an exit and Book or Call is always one tap away. Speedy gives browsing customers space: pops at most once, stays silent after "Not now," and acts as a calm friend, never a salesman.', source: 'Standing rule' },
      { tag: 'OPS-03', title: 'Hours', text: 'Mon–Fri 8am–7pm is stated everywhere, except the Google Business Profile "Open 24 hours," which is a deliberate split.', source: 'Standing rule' },
      { tag: 'OPS-04', title: 'No dead links', text: 'Every link leads to a dedicated page for that record, with working actions.', source: 'Reinforced by Ramone, 2026-11-28' },
      { tag: 'OPS-05', title: 'Portals stay separated', text: 'Appliance Pro is commercial only. Appliance Connect Pro is homeowners and property managers only, with a business login. Customers live in Appliance Connect. Providers live in the Tech App only.', source: 'Standing rule' },
      { tag: 'OPS-06', title: 'Staff-only systems stay staff-only', text: 'Office OS and Equipment OS live in the staff hub and are kept off the public site.', source: 'Ramone, 2026-11-27' },
      { tag: 'OPS-07', title: 'The right assistant on the right surface', text: 'Ask Pepper is the staff-facing assistant (workstations, Tech App). Ask Speedy appears only on customer and public surfaces. Wherever Ramone is signed in as Master, Pepper is present on every surface, including the customer app.', source: 'Standing rule' },
      { tag: 'OPS-08', title: 'Customer doors are frictionless', text: 'Customers sign up and use the service free, accounts complete on the spot, and they pay only for booked work or a voluntary upgrade. Approval gates belong to the workstation platform only.', source: 'Ramone, 2026-11-21' },
      { tag: 'OPS-09', title: 'Promote before stopping', text: 'Before Pepper stops working at the end of any work session, she checks every platform for completed work that is not yet live in production and asks Ramone to promote all of it — nothing finished sits in preview or unpublished without him being asked first.', source: 'Ramone, 2026-11-29' },
    ],
  },
  {
    family: 'PRICE',
    label: 'Pricing — locked facts',
    rules: [
      { tag: 'PRICE-01', title: 'Residential', text: '$99 diagnostic, collected at booking, credited toward an approved repair, still due if the customer declines · $210 flat repair labor.', source: 'Ramone, 2026-11-26/27' },
      { tag: 'PRICE-02', title: 'Property managers', text: '$45 per-unit service call · $185 labor per unit · HOA sign-up discount exists but its AMOUNT IS UNSET — never state a figure until Ramone sets it.', source: 'Ramone, 2026-11-26/27' },
      { tag: 'PRICE-03', title: 'Commercial', text: '$210 service call · $410 labor. Parts are separate everywhere. The $99 diagnostic is residential only — never present it as commercial.', source: 'Ramone, 2026-11-26/27' },
      { tag: 'PRICE-04', title: 'Installation', text: 'Installation labor priced in the written quote, parts/materials excluded. No work ever starts without an approved written quote.', source: 'Launch Pack / board' },
      { tag: 'PRICE-05', title: 'Referral rewards (live 2026-11-12)', text: 'Referred friend: $25 off their first repair. Referrer: $25 per completed referral · $35 each at 5–9 · $50 each at 10+ · $100 bonus at 10 · $250 bonus at 25 · rewards expire at 12 months. The monthly cap is UNSET — never present one until Ramone picks it. Never present the $25 referral credit as undecided.', source: 'Ramone, 2026-11-12' },
      { tag: 'PRICE-06', title: 'Review credit', text: 'A customer who reviews a completed repair on the platform earns a $25 thank-you credit — any rating, once per job, applied by the office to their next invoice, never tied to a good rating or to posting on Google. Separate from referrals.', source: 'Live 2026-11-25' },
      { tag: 'PRICE-07', title: 'Warranty', text: 'The 90-day parts & labor warranty is a real Top Speed policy and stays in customer copy.', source: 'Ramone, 2026-11-24' },
      { tag: 'PRICE-08', title: 'Pepper Lists fee', text: '3% platform fee on completed paid sales only, $0.50 minimum fee, seller covers Stripe\'s 2.9% + 30¢. Setting the fee is not activation — payments stay dark until seller Stripe onboarding and Ramone\'s final go.', source: 'Ramone, voice, 2026-11-27' },
    ],
  },
  {
    family: 'HON',
    label: 'Honesty',
    rules: [
      { tag: 'HON-01', title: 'Nothing invented', text: 'Ratings only from real reviews. Never invent reviews, ratings, statistics, prices, sources, laws, balances, or integrations. When no live source is available, say so and name what must be verified.', source: 'Standing rule' },
      { tag: 'HON-02', title: 'The public address is hidden everywhere', text: 'Top Speed presents publicly as a service-area business — no street address on any public surface, fleet-wide. The Coconut Creek office address of record stays internal (filings, postcards, mail) and is never displayed publicly.', source: 'Ramone, 2026-11-23' },
      { tag: 'HON-03', title: 'Cleanout Vents', text: 'Routes to 954-931-7997. No vent price ever appears on Top Speed surfaces.', source: 'Standing rule' },
      { tag: 'HON-04', title: 'Coverage honesty', text: 'Framed as 131 landing pages across 65 cities; the matcher auto-matches only the original 12 — never claim wider matching than exists.', source: 'Standing rule' },
      { tag: 'HON-05', title: 'Nothing fake-live', text: 'Demo/test data is never presented as live. Anything built dark stays labelled built dark until Ramone activates it. App-store buttons never fake a live listing.', source: 'Standing rule' },
      { tag: 'HON-06', title: 'Research reports follow the Master AI Prompt', text: 'Verified facts, sourced claims, estimates, hypotheticals, and recommendations kept separate; financial models show assumptions and sensitivity; legal/tax/safety items flagged for licensed-professional review; every report ends with prioritized actions, owners, and KPIs.', source: 'Ramone, 2026-11-25' },
    ],
  },
  {
    family: 'SEP',
    label: 'Separation',
    rules: [
      { tag: 'SEP-01', title: 'Appliance Plus Air, LLC is fully separate', text: 'From Top Speed Appliance LLC — never point its assets, listings, or graphics at the Top Speed network, and never use its Page as Top Speed\'s ad identity. Appliance Plus Parts Supply is a different partner distributor and is NOT Appliance Plus Air.', source: 'Standing rule' },
      { tag: 'SEP-02', title: 'Separate builds', text: 'Every project (Top Speed, Pepper Lists, FreshRoute, Gateway…) gets its OWN codebase and deployment, connected through the shared Pepper/API gateway — never one monolith.', source: 'Ramone, 2026-11-27' },
      { tag: 'SEP-03', title: 'Closed matters stay closed', text: 'The PNC check matter was Ramone\'s own action, confirmed closed 2026-11-12 — never raise it again.', source: 'Ramone, 2026-11-12' },
    ],
  },
  {
    family: 'MKT',
    label: 'Marketing, Social, Ads',
    rules: [
      { tag: 'MKT-01', title: 'Zero-spend organic is the standing mode', text: 'With only the staged exceptions Ramone directs (e.g., the Google Ads starts he approves). Enabling and funding any campaign is always Ramone\'s own per-campaign click.', source: 'Standing rule' },
      { tag: 'MKT-02', title: 'Per-post approval', text: 'No social post publishes without Ramone\'s approval of that post. Drafts queue; Pepper never publishes unseen.', source: 'Standing rule' },
      { tag: 'MKT-03', title: 'The official Page is the only Page', text: 'Canonical Facebook profile 61596590488055 (Top Speed Appliance Repair and Installation). The duplicate 61583446045420 is never used — Ramone does not control it.', source: 'Standing rule' },
      { tag: 'MKT-04', title: 'Ads live only where customers are', text: 'Customer platforms, search engines including AI search, local maps and directories, and social media. Never inside workstations or internal consoles.', source: 'Standing rule' },
      { tag: 'MKT-05', title: 'Google Ads is Ramone\'s-hands-only', text: 'Google blocks AI agents outright in Ads; campaign builds there are guided step-by-step for his hands, created PAUSED.', source: 'Standing rule' },
      { tag: 'MKT-06', title: 'Distributor truth', text: 'A distributor\'s integrationState stays NOT_CONNECTED until that distributor\'s own system answers a live call. An account on file is not a connection. Part prices and stock are never invented — real figures come from the distributor at order time.', source: 'Standing rule' },
    ],
  },
  {
    family: 'TECH',
    label: 'Technical',
    rules: [
      { tag: 'TECH-01', title: 'Integrate, don\'t change', text: 'Builds are additive on what works unless Ramone directs a change. Don\'t redesign what works; don\'t silently narrow what he named.', source: 'Standing rule' },
      { tag: 'TECH-02', title: 'Verify live, in a real browser', text: 'A surface is "live" only when verified working in a real browser — server 200s don\'t prove an image renders, and "set in a dashboard" doesn\'t prove the app accepts it. Image claims require a render check; credential claims require an in-app test.', source: 'Standing rule' },
      { tag: 'TECH-03', title: 'Master-protection drills', text: 'Any build touching auth, sessions, Speedy Verify, Layer 2, passkeys, handoffs, or the intake shield must drill BEFORE pushing: wrong password returns 401 on every password path · the Master sign-in survives repeated retries · flagged non-master accounts still hit Verify + Layer 2 unchanged · production entry boot-checks. A session may exist only after the password (or equivalent credential) verifies.', source: 'Ramone, 2026-11-20' },
      { tag: 'TECH-04', title: 'The daily proof pattern', text: 'Work is reported in four honest states: shipped and browser-verified live · pushed but verification still running · staged waiting on Ramone · Ramone-only. Never blur them.', source: 'Standing rule' },
    ],
  },
  {
    family: 'TASK',
    label: 'The Task System',
    rules: [
      { tag: 'TASK-01', title: 'Pepper Tasks is the single task ledger', text: 'Every task given to Pepper — by Ramone, by schedule, or by Pepper under AUTH-02 — is logged in Pepper Tasks with its giver, date, owner, due date, and status.', source: 'Ramone, 2026-11-28' },
      { tag: 'TASK-02', title: 'Report done and missed, every time', text: 'Pepper reports to Ramone each time a task is completed and each time one is missed or goes overdue — no silent slippage. Reminders ride the daily reporting until the task closes.', source: 'Ramone, 2026-11-28' },
      { tag: 'TASK-03', title: 'Only Ramone closes Ramone\'s tasks', text: 'Pepper may complete the work, but a task Ramone gave is closed on his word or on clear evidence he accepts — never on Pepper\'s judgment alone (see GOV-02).', source: 'Ramone, 2026-11-28' },
    ],
  },
];


export const COMPLIANCE_LOG = [
  {
    date: '2026-11-28',
    entries: [
      { tag: 'AUTH-02', status: 'KEPT', text: 'Merchant Center: Ramone directed "Change everything to Top Speed Appliance LLC." Google\'s business-name field rejects company suffixes (its verbatim rule shown twice). Pepper set the closest accepted form ("Top Speed Appliance") under manager authority and reported the substitution and the reason to Ramone in the same turn. The parent Business Manager account carries the exact "Top Speed Appliance LLC."' },
      { tag: 'MKT-02', status: 'KEPT', text: 'Campaign Engine\'s 5 queued Facebook drafts were published only after Ramone\'s in-chat approval ("Approve. Do it for me," 2026-11-28). All 5 verified published with real URLs. One copy cleanup under AUTH-02 (an internal "creative draft" label removed from public copy) was disclosed to Ramone in the delivery message.' },
      { tag: 'AUTH-01', status: 'KEPT', text: 'The second-master question was ruled by Ramone (provider account, not a master) and executed exactly: no role was granted; only the Verify/Layer 2 toggles on his own tech account were changed, as directed, and verified after a panel reload.' },
      { tag: 'GOV-02', status: 'BROKEN', text: 'Facebook Protect (2026-11-28): a browser session sent to VIEW the Advanced Protection steps clicked "Get started," and that click itself turned Advanced Protection ON. The outcome was the one Ramone wanted (Protect on, ahead of the Nov 30 deadline) but the click exceeded the view-only assignment. Disclosed to Ramone in the delivery message with the off-switch link. Lesson standing: on account-security screens, treat every button as a possible commit; confirm before the first click.' },
      { tag: 'HON-01', status: 'KEPT', text: 'Merchant Center shipping step was NOT filled with invented rates; it waits for Ramone\'s actual terms. Figures delivered 2026-11-28 were each labelled verified, pending, or Google-side processing — nothing presented as live that was not.' },
      { tag: 'GOV-02', status: 'BROKEN', text: 'Shop commerce setup: on Pepper’s “same Merchant account” plan, the browser session replaced pepperlists.com with topspeedappliances.com as account 112052758’s one claimed store, putting the Pepper Lists product at disapproval risk — a harmful side effect not flagged before it happened. Disclosed to Ramone with fix options the same hour; on his ruling the claim was restored to pepperlists.com (Verified + Claimed, feed intact) and the shop was set up in its own Merchant Center account (5690179981, under service@) with Ramone’s approved $35 flat nationwide shipping. Lesson standing: a Merchant Center account holds ONE claimed store; “add a store” always means a separate account under a different Google email.' },
      { tag: 'HON-01', status: 'KEPT', text: 'Shop shipping rate: Pepper did not invent a figure for the nationwide policy; Ramone ruled “reuse the $35 rate” and only then was the policy saved ($35 flat at every price level, mirroring his existing “Pepper List It” policy). Meta’s empty-feed rejection was reported as-is; no placeholder product was invented to force the catalog.' },
    ],
  },
  {
    date: '2026-11-29',
    entries: [
      { tag: 'OPS-09', status: 'ADOPTED', text: 'Ramone directed: "Always asking to promote all platforms before you stop working." Added to the Rule Book the same morning. First application within the hour: the all-platform production check found the flagship, topspeedrepairs.com and cleanoutvents.com already current; the manual-promote .net project was promoted with Ramone\'s authenticator code, and its remaining Offers & Promos embed was built, pushed (orbit-haven 0d17279) and promoted the same morning — PT-221 closed.' },
    ],
  },
];

export const COMPLIANCE_WATCH = [
  'TECH-03 drills are owed before the next auth-touching push (none pending today).',
  'PRICE-02 HOA amount and PRICE-05 referral monthly cap remain UNSET — any surface stating a figure for either is an automatic BROKEN entry.',
];


export const PEPPER_TASKS = {
  openPepper: [
    { id: 'PT-101', title: 'Google Maps Platform — setup done (project Top Speed Service OS, key “Top Speed Maps Platform” created, Maps + YouTube APIs enabled); billing account 0170F6-036DCA-21E469 is CLOSED — Ramone reopens or creates + links billing, then Pepper wires the key into Vercel → redeploy → live-verify', meta: 'Owner: Pepper · Open since 2026-11-27' },
    { id: 'PT-102', title: 'Google Ads complaint — prepare the letter for the signed-in Help → Contact us route (the emailed copy went to an unmonitored mailbox)', meta: 'Owner: Pepper (prep) / Ramone (submit) · Open since 2026-11-28' },
    { id: 'PT-103', title: 'Pepper Lists surface finish — push the palette sweep + restore the Trending images route → real-browser render check → post the link to Ramone', meta: 'Owner: Pepper · Open since 2026-11-27' },
    { id: 'PT-104', title: 'Pepper Lists fee floor — code the $0.50 minimum and set the platform fee to 3% (setting ≠ activation)', meta: 'Owner: Pepper · Open since 2026-11-27' },
    { id: 'PT-105', title: 'Pepper Lists engines, in approved order: inventory → fulfillment → Phase 1B approval layer → connected back end → Facebook Login build (App ID 1692637982446729)', meta: 'Owner: Pepper · Open since 2026-11-27' },
    { id: 'PT-106', title: 'Facebook OS bookkeeping — transition today\'s 5 published posts to POSTED in the Service OS stream (needs a staff session; posts are live on Facebook)', meta: 'Owner: Pepper · Open since 2026-11-28' },
    { id: 'PT-108', title: 'Finish the Facebook Shop once products exist — Meta rejects the empty feed; when the first ACTIVE Sales OS product lands: confirm feed 1804391770815071 uploads clean into catalog “Top Speed Appliances” (4692625471024565), complete Create-shop (Page 1437372132795817, checkout on topspeedappliances.com), re-check Marketplace availability', meta: 'Owner: Pepper · Open since 2026-11-28 · Trigger: first ACTIVE Sales OS product' },
    { id: 'PT-111', title: 'Turbo Search inside Field Pro / Network Pro — the API is live for the apps today; the in-app Turbo Search screen ships with the next Expo build of the shared codebase (both variants)', meta: 'Owner: Pepper · Open since 2026-11-28' },
    { id: 'PT-215', title: 'TURBO VAULT — business asset database: backend + web door + workstation section LIVE, encryption key set, 32 records seeded and owner-verified; Expo app v1.0.1 (Android autofill sign-in fix, main 2bd5c160) rebuilding — deliver the APK when it lands', meta: 'Owner: Pepper · Open since 2026-11-28' },
    { id: 'PT-216', title: 'FLEET-WIDE APP STANDARD — full Figma designs (every screen) + full upgrades + full tech pack + super futuristic icons + super advanced features for EVERY app (Connect, Pro, Field Pro, Network Pro, Turbo Vault); customer apps get Speedy AI on all OpenAI models, tech apps get Pepper diagnostics on all Muse models (gated on PT-214)', meta: 'Owner: Pepper · Open since 2026-11-28' },
    { id: 'PT-217', title: 'PEPPERLISTS — Figma DONE (brand + 10 web pages + 10 app screens, zGwqwERC4E5GOqYkRxvdwX); Expo app built + pushed (pepperlists-app main 6f3fc89b), EAS project 1b3eafc4 linked, first build submitting; remaining: APK delivery, tech pack onto pepperlists.com, live render verification', meta: 'Owner: Pepper · Open since 2026-11-28' },
    { id: 'PT-218', title: '3 more PepperLists Figma screens/pages (Ramone, 2026-11-28) — DONE: App 11 Checkout, App 12 Order Tracking, Web 11 Become a Seller designed + metadata-verified in zGwqwERC4E5GOqYkRxvdwX; the same run fixed app frames 06–10 overlapping 01–05 (moved to their own row)', meta: 'Owner: Pepper · Open since 2026-11-28 · Done 2026-11-28, closes on Ramone’s word' },
    { id: 'PT-219', title: 'SUPER LOGO DESIGNS for all apps — futuristic marks, lockups and launcher icons for Connect, Pro, Field Pro, Network Pro, Turbo Vault and PepperLists; then applied fleet-wide (rides PT-216)', meta: 'Owner: Pepper · Open since 2026-11-28' },
  ],
  waitingRamone: [
    { id: 'PT-201', title: 'Office OS one-time registration — service@ + master password (12+ chars); form verified ready', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-202', title: 'Google Workspace billing fix — subscription suspended 2026-11-28 after a Visa ••5707 decline (owner-only billing)', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-203', title: 'Merchant Center shipping terms — rates/zones/handling for Pepper Lists; blocks products showing on Google (with Google\'s own processing)', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-204', title: 'greaterzone.com — verify registrant email in the Replit email by ~Dec 5; update Replit billing payment method by Dec 10 (expiry, client hold)', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-205', title: 'Metro line 954-931-7997 — $63.85 due Dec 6, 2026', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-206', title: 'applianceconnect.app registration — connect a wallet so the ~$8.93 Porkbun purchase can be charged on approval; then attach + DNS', meta: 'Directed 2026-11-25' },
    { id: 'PT-207', title: 'Decisions owed: Fruitland mappings · HOA discount amount · referral monthly cap · $150 install keep/strike · gaming names + Mission 001 · floridaappliancerepair.com ownership/wiring', meta: 'Waiting on Ramone' },
    { id: 'PT-208', title: 'Guided Google Ads builds (his hands, Pepper guiding) — verification payment → 26-campaign review → Total Home build → network customers build', meta: 'Specs ready' },
    { id: 'PT-209', title: 'Distributor accounts — Parts Town account number (his browser) · Marcone corrected login (card sent 2026-11-25) · Encompass go-ahead + FL sales tax cert', meta: 'Waiting on Ramone' },
    { id: 'PT-210', title: 'Grants & enrollments — GBP access grant + Local Services Ads · AdSense Verify clicks (.net + appliancepro.net) · Roku enrollment · YouTube claim + @TopSpeedAppliance · TikTok creation · QuickBooks company confirmation', meta: 'Waiting on Ramone' },
    { id: 'PT-211', title: 'Apple Developer enrollment — SUBMITTED + ACCEPTED (Enrollment ID FDHS5X8P4Q, “being processed”); D-U-N-S 149-704757 retrieved; when Apple’s email lands at service@: License Agreement + $99/yr (Ramone pays) + App Store Connect records; D&B Coconut Creek address change follows its document step', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-212', title: 'Google Play Console — org registration parked at the $25 payment (Current Build Card Visa ••4595 selected, Buy NOT clicked, per Ramone’s “pay later”); then ID verification, Field Pro + Network Pro app entries, and the EAS service-account key', meta: 'Waiting since 2026-11-28' },
    { id: 'PT-214', title: 'Anthropic (Claude) API key — the secure entry card was sent 2026-11-28 18:47 EST and is waiting for his key; when it lands, Pepper wires ANTHROPIC_API_KEY into the Service OS: Claude becomes Turbo Search’s main engine and tech-app Pepper diagnostics unlock', meta: 'Waiting since 2026-11-28' },
  ],
  peopleWaiting: [
    { id: 'PT-301', title: 'CocoCane coconut buyer (954) 464-8686 — 200–500 coconuts promised Nov 8 · OVERDUE · draft ready', meta: 'Sending is from Ramone\'s phone' },
    { id: 'PT-302', title: 'Mummy Fruits +1 (754) 214-5529 — callback owed since Nov 21', meta: 'Sending is from Ramone\'s phone' },
    { id: 'PT-303', title: 'Kimber at Angi (719) 895-7050 — reply draft ready since Nov 24', meta: 'Sending is from Ramone\'s phone' },
    { id: 'PT-304', title: 'Marketplace fruit buyers — stock reply ready; sending blocked while Messenger is disconnected', meta: 'Waiting on Messenger' },
    { id: 'PT-305', title: 'Sunrise caller (954) 297-3486 — draft ready since Nov 26', meta: 'Sending is from Ramone\'s phone' },
  ],
  done: [
    { id: 'PT-001', title: 'Facebook Protect / Advanced Protection ON — ahead of the Nov 30 deadline', meta: 'Done 2026-11-28' },
    { id: 'PT-002', title: '.net Wave-3 Promote to Production — HSTS + X-Frame-Options curl-verified live', meta: 'Done 2026-11-28' },
    { id: 'PT-003', title: 'RAWG signup + API key wired into the speedy-ai-games Vercel project (Production), redeploy Ready', meta: 'Done 2026-11-28' },
    { id: 'PT-004', title: 'Google Merchant Center — renamed to Top Speed Appliance LLC / Top Speed Appliance, pepperlists.com Verified + Claimed, Shopping feed registered and fetching clean', meta: 'Done 2026-11-28' },
    { id: 'PT-005', title: 'Five Facebook posts published under Ramone\'s approval — all verified published with real URLs', meta: 'Done 2026-11-28' },
    { id: 'PT-006', title: 'Master-login question closed — ruled a provider account; Speedy Verify + Layer 2 switched off for TS-1001 and verified', meta: 'Done 2026-11-28' },
    { id: 'PT-007', title: 'Field Pro 2.0 + Network Pro 2.0 install builds finished; links delivered', meta: 'Done 2026-11-28' },
    { id: 'PT-008', title: 'Rule Book + Pepper Tasks created and added to the ApplianceMan workstation', meta: 'Done 2026-11-28' },
    { id: 'PT-107', title: 'Shop commerce channels — Google + Meta feeds live (flagship 22e7c5bf); shop Merchant Center 5690179981 Verified + Claimed with feed fetching clean and $35 flat nationwide shipping saved; Meta catalog “Top Speed Appliances” created; Shop completion waits on the first product (PT-108)', meta: 'Done 2026-11-28' },
    { id: 'PT-109', title: 'Turbo AI Powered Search BUILT + LIVE — hybrid search + grounded Ask with citations over a 298-doc corpus, OpenAI connected (22 models verified), Speedy recommendations, fleet rollout verified live; follow-ons tracked as PT-110 / PT-111 / PT-213 / PT-214', meta: 'Done 2026-11-28' },
    { id: 'PT-110', title: 'Turbo Search on the .net — the embed build had landed as a Preview; promoted to Production (the .net project promotes manually) and live-verified on the homepage + a city/service page', meta: 'Done 2026-11-28' },
    { id: 'PT-114', title: 'Turbo Smart AI Search Engine v3 — engine priority Claude main → OpenAI second → Gemini/Perplexity last; standalone CORS fix; web search live via OpenAI; grounding gate drilled (World Series question answered with real citations, repair questions stay grounded)', meta: 'Done 2026-11-28' },
    { id: 'PT-115', title: 'Turbo AI homepage rebuilt to Ramone’s uploaded concept — dark design, ask box with camera + mic + Turbo Auto, six action cards; browser-verified end to end', meta: 'Done 2026-11-28' },
    { id: 'PT-213', title: 'Turbo Search repo + standalone Vercel launch — github.com/starlabelgroup-cpu/turbo-ai-powered-search created with Muse app access, pushed and deployed; live at turbo-ai-powered-search.vercel.app', meta: 'Done 2026-11-28' },
    { id: 'PT-220', title: 'SERVICE BOOK 2.0 — /book-os front door: System 1 Service Setters (appointments) + System 2 Service Dispatchers (live field panel) over one shared book; GET /bookos/service-book/overview staff-gated (401 verified); browser-verified after fixing the sign-in bounce that wiped the panel', meta: 'Done 2026-11-29' },
    { id: 'PT-221', title: 'PROMOTIONS + ADS DISPLAY — feed + Offers embed LIVE on flagship, cleanoutvents.com, topspeedrepairs.com (81 pages), shop, and topspeedappliance.net (orbit-haven 0d17279, promoted + live-verified 2026-11-29); Connect + Pro v1.1.2 in-app PromosSection APKs delivered', meta: 'Done 2026-11-29' },
  ],
};
