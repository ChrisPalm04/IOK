# Affordability programs: sources and gaps

Checked 2026-12-07. Output: `data/assistance.json` (17 entries). `providers: null` means the program works
with any participating company (Lifeline, state add-ons, the NY Affordable Broadband Act). Otherwise
`providers` holds exact keys from `data/isp_plans.json`.

## How this was verified (read first)
The container could not load primary pages directly. fcc.gov returned HTTP 403. usac.org, lifelinesupport.org,
docs.fcc.gov, michigan.gov and others did not resolve under the session network policy. web.archive.org was
refused by the proxy. Every figure therefore comes from the web search index's current text of the provider's
or agency's **own page** (search limited to the owner's domain), listed in each entry's `source`.
`source_date` is the date of that check, not the date the page was published. Before launch, someone with
normal network access should open each `source` URL and re-check the price.

## Program status
- **Affordable Connectivity Program (ACP): ended, not listed.** No new enrollments after 2024-02-08, last full
  benefit April 2024, ended 2024-06-01 (fcc.gov/acp, FCC ACP consumer FAQ). Bills to revive it (e.g. a $30/mo
  Secure and Affordable Broadband Extension Act) were introduced but not enacted. The House Appropriations
  Committee rejected an ACP amendment to the FY26 FCC bill in Sept 2025, and an Aug 2026 CRS brief still calls it
  lapsed. No restoration was found as of 2026-12-07. Many ISP pages still mention ACP; ignore those parts.
- **Lifeline: active.** Up to $9.25/mo for broadband or bundles, $5.25/mo for voice only, and $34.25/mo on Tribal
  lands. Eligibility: income ≤135% FPG, or SNAP, Medicaid, SSI, FPHA or Veterans Pension. Apply through the
  National Verifier at lifelinesupport.org (Texas residents apply through Texas Lifeline). Sources: FCC consumer
  page and a USAC March 2026 webinar.
  - **Pending:** the FCC Lifeline NPRM (FCC 26-8, adopted Feb 2026, WC Docket 11-42) proposes limiting Lifeline
    to citizens and qualified noncitizens, with full-SSN and DHS checks. As of this check it had not been adopted.
    A July 2026 Bureau order (DA 26-651) paused the phase-out of voice-only support. The mobile voice minimum
    stays at 1,000 minutes from 2026-12-01. Re-check the docket before quoting the voice amounts.
- **State add-ons (largest states):** California LifeLine is $19/mo, fixed through 2026-12-31, so it **may change
  for 2027**. A CA broadband pilot pays $20 or $30. Texas adds up to $3.50. The NY Affordable Broadband Act
  requires $15 for 25 Mbps or $20 for 200 Mbps. Florida has no state add-on in scope, and none was checked.

## Provider mapping (isp_plans.json id -> program)
130317 Xfinity: Internet Essentials · 130235 Spectrum: Internet Assist · 130077 AT&T: Access ·
131425 Verizon + 130258 Frontier: Verizon Forward · 130360 Cox: ConnectAssist · 130370 Optimum: Advantage ·
130228 Quantum Fiber: Simply Fiber · 130079 Astound: Internet First · 130804 Mediacom: Xtream Connect ·
130183 Sparklight: Lift · 280001 Breezeline: Internet Assist · 130403 T-Mobile: Project 10Million.

## Gaps and conflicts
- **No dedicated low-income plan found** (Lifeline only, where the company participates): Starlink 430076
  (has only the NY ABA plan, $15 for 25 Mbps, plus a case-by-case hardship policy), Hughesnet 130627 (not
  checked), Viasat 290111 (Lifeline on CAF II plans in about 20 states), Brightspeed 470022, Kinetic 131413
  (NY Income Assist is $20 for 200 Mbps), WOW! 131480 (Lifeline in AL/GA/FL), Ziply 420173, Midco 130821,
  altafiber 130254 (its Fioptics Internet Assistance offer ended 2025-12-31), Google Fiber 240041 (only local
  public-housing partnerships), and T-Mobile Home Internet (an ABA plan in NY only). No program was searched
  for the smaller ids in isp_plans.json.
- **Conflicts to recheck:**
  - Mediacom Xtream Connect: current pages say $29.99, older ones $14.99 or $28.99.
  - Optimum Advantage upload: 100 Mbps on the offer page, 20 Mbps on the rate card.
  - Cox eligibility: some pages accept income alone, others require program enrollment.
  - AT&T Access: the old FAQ says Internet Air is excluded, but the 2026 AT&T newsroom post adds a $25/mo
    Internet Air discount. The newsroom post was used.
  - Sparklight: its pages disagree on whether it offers Lifeline.
  - Verizon Forward state caps differ between page versions.
- **Phone side:** wireless Lifeline carriers (e.g. SafeLink, Assurance Wireless) are covered by the provider-null
  Lifeline entry. No carrier-specific low-income mobile plans were researched.
- Income dollar cutoffs are not stored because they change every year. Point users to the program's page instead.
