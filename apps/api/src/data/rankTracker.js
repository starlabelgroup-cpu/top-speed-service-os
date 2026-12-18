// City Rank Tracker data (P-142 / D-122, the Owner approved 2026-12-13
// 17:21 EST, APR-20261213-009).
// Staff-only data: served ONLY by the authenticated route in
// routes/rankTracker.js. Never embed this baseline in public HTML —
// /rank-tracker is a shell that fetches it behind staff sign-in.
// Source of truth: ~/workspace/rank-tracker/data/rank-entries.json;
// refresh via scripts/build_console.py (publishes shell + this module).
export const RANK_TRACKER_DATA = {
 "approval": "APR-20261213-006 \u2014 the Owner approved rank tracker + Tier 1 audit 2026-12-13",
 "baselineDate": "2026-12-13",
 "baselineSummary": "2026-12-13 baseline: Lauderhill / Fort Lauderdale / Sunrise, query 'appliance repair <city> FL' \u2014 Top Speed not in the top returned organic results for any of the three cities. Google Business Profile unverified, so Top Speed is not in the map pack. Competitors seen ranking: Express Xpert, Berne, Oleg. Bing and Apple had not been checked at baseline.",
 "engines": [
  "Google",
  "Bing",
  "Apple"
 ],
 "entries": [
  {
   "checkedDepth": null,
   "city": "Lauderhill",
   "competitorsSeen": [
    "Express Xpert",
    "Berne",
    "Oleg"
   ],
   "date": "2026-12-13",
   "engine": "Google",
   "id": "2026-12-13-lauderhill-google-appliance-repair-lauderhill-fl",
   "notes": "Top Speed not in top returned organic results. GBP unverified / not in map pack, so no pack position exists to record.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Lauderhill FL",
   "source": "Baseline check 2026-12-13 (APR-20261213-006 brief)",
   "state": "FL",
   "status": "not_found_in_returned_results",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Fort Lauderdale",
   "competitorsSeen": [
    "Express Xpert",
    "Berne",
    "Oleg"
   ],
   "date": "2026-12-13",
   "engine": "Google",
   "id": "2026-12-13-fort-lauderdale-google-appliance-repair-fort-lauderdale-fl",
   "notes": "Top Speed not in top returned organic results. GBP unverified / not in map pack, so no pack position exists to record.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Fort Lauderdale FL",
   "source": "Baseline check 2026-12-13 (APR-20261213-006 brief)",
   "state": "FL",
   "status": "not_found_in_returned_results",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Sunrise",
   "competitorsSeen": [
    "Express Xpert",
    "Berne",
    "Oleg"
   ],
   "date": "2026-12-13",
   "engine": "Google",
   "id": "2026-12-13-sunrise-google-appliance-repair-sunrise-fl",
   "notes": "Top Speed not in top returned organic results. GBP unverified / not in map pack, so no pack position exists to record.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Sunrise FL",
   "source": "Baseline check 2026-12-13 (APR-20261213-006 brief)",
   "state": "FL",
   "status": "not_found_in_returned_results",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Lauderhill",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Bing",
   "id": "2026-12-13-lauderhill-bing-appliance-repair-lauderhill-fl",
   "notes": "No Bing observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Lauderhill FL",
   "source": "Placeholder created at baseline \u2014 Bing not checked yet (Bing Places PIN pending)",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Fort Lauderdale",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Bing",
   "id": "2026-12-13-fort-lauderdale-bing-appliance-repair-fort-lauderdale-fl",
   "notes": "No Bing observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Fort Lauderdale FL",
   "source": "Placeholder created at baseline \u2014 Bing not checked yet (Bing Places PIN pending)",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Sunrise",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Bing",
   "id": "2026-12-13-sunrise-bing-appliance-repair-sunrise-fl",
   "notes": "No Bing observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Sunrise FL",
   "source": "Placeholder created at baseline \u2014 Bing not checked yet (Bing Places PIN pending)",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Lauderhill",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Apple",
   "id": "2026-12-13-lauderhill-apple-appliance-repair-lauderhill-fl",
   "notes": "No Apple observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Lauderhill FL",
   "source": "Placeholder created at baseline \u2014 Apple Maps not claimed / not checked yet",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Fort Lauderdale",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Apple",
   "id": "2026-12-13-fort-lauderdale-apple-appliance-repair-fort-lauderdale-fl",
   "notes": "No Apple observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Fort Lauderdale FL",
   "source": "Placeholder created at baseline \u2014 Apple Maps not claimed / not checked yet",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  },
  {
   "checkedDepth": null,
   "city": "Sunrise",
   "competitorsSeen": [],
   "date": "2026-12-13",
   "engine": "Apple",
   "id": "2026-12-13-sunrise-apple-appliance-repair-sunrise-fl",
   "notes": "No Apple observation yet. First weekly check fills this in; do not read null as a rank.",
   "organicPos": null,
   "packPos": null,
   "query": "appliance repair Sunrise FL",
   "source": "Placeholder created at baseline \u2014 Apple Maps not claimed / not checked yet",
   "state": "FL",
   "status": "not_yet_checked",
   "tier": 1
  }
 ],
 "honestyRule": "null position = not seen in the returned results that were checked. It is never a guessed rank. not_yet_checked = no observation has been made on that engine yet.",
 "queriesPerCity": [
  "appliance repair <city> FL",
  "appliance repair near me"
 ],
 "tier1Cities": [
  "Lauderhill",
  "Fort Lauderdale",
  "Sunrise"
 ],
 "tracker": "Top Speed City Rank Tracker",
 "console": {
  "banner": "HONEST BASELINE 2026-12-13: for \u201cappliance repair <city> FL\u201d in Lauderhill, Fort Lauderdale and Sunrise, Top Speed was NOT in the top returned organic results, and the Google Business Profile is unverified, so Top Speed is not in the map pack. \u201c\u2014\u201d below means not seen in the returned results that were checked \u2014 it is never a guessed rank. Bing and Apple had not been checked at baseline.",
  "blockers": [
   {
    "title": "Google \u2014 GBP unverified",
    "chip": "OWNER GATE",
    "body": "Profile recreated 2026-12-12, verification required, not visible. Until the Owner completes \u201cGet verified\u201d, there is no map pack position to track and LSA stays blocked. Tracker records pack = \u2014 honestly until then."
   },
   {
    "title": "Bing \u2014 Places PIN pending",
    "chip": "OWNER GATE",
    "body": "Bing Places listing built; postcard PIN still to enter. Bing also feeds Yahoo, DuckDuckGo and Copilot, so the first Bing weekly check matters even before the PIN lands."
   },
   {
    "title": "Apple \u2014 Maps not claimed",
    "chip": "OWNER GATE",
    "body": "Apple Business Connect claim still open (Siri / Apple Maps searches). Tracker holds Apple rows as not-yet-checked until the first real observation."
   },
   {
    "title": "Competitors seen at baseline",
    "chip": "",
    "body": "Express Xpert, Berne, Oleg \u2014 ranking in the Tier 1 cities with neighborhood/ZIP depth, reviews, pricing tables and FAQ depth. Names recorded; their exact positions were not, so none are claimed here."
   }
  ],
  "procedure": [
   "Run <code>python3 scripts/rank_tracker.py due</code> \u2014 it lists every city \u00d7 engine \u00d7 query never checked or last checked over 7 days ago.",
   "For each due row, search the exact query signed out (or in a clean profile), location set to that city. Check the map pack first, then organic results to a recorded depth (20 is the standard).",
   "Record only what you actually see: pack position if Top Speed is in the pack, organic position if a Top Speed page appears, competitor names seen, and the source (engine, signed-out, location, depth). If Top Speed is absent, record it absent \u2014 never estimate a rank.",
   "Log it: <code>python3 scripts/rank_tracker.py add --city Lauderhill --engine Google --query \"appliance repair Lauderhill FL\" --depth 20 --competitors \"Express Xpert,Berne,Oleg\" --source \"manual SERP check, signed out, Lauderhill location\"</code> (add <code>--pack N</code> / <code>--organic N</code> only when seen).",
   "Republish from the data (<code>python3 scripts/build_console.py</code> writes the shell page + the staff API data module), validate (<code>python3 scripts/rank_tracker.py validate</code>), then push + live-verify. Report movement city by city: pack top-3 count, organic #1 count, review trend.",
   "Cross-check with Search Console + Bing Webmaster clicks/impressions per city page in <a href=\"/seo-command\">SEO Command</a>. No SERP scraping: it breaks engine terms and returns bot-skewed data."
  ]
 }
};
