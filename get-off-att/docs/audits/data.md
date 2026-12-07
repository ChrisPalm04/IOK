# Data audit

Audit date 2026-12-07. Validator: `pipeline/validate.py`. Freshness record: `data/manifest.json`.

Run: `python3 pipeline/validate.py` (CI, about 25 s) or `--full` (about 55 s; decodes all 6.24 M blocks with a
Python port of `fixed.js` and compares about 23,000 blocks with `fixed.js` itself in node). `--fcc-list
<listAvailabilityData json>` also checks every priced provider_id against the FCC provider list. `--json OUT`
writes a machine-readable report. Exit 1 on errors; warnings print but do not fail the run unless you pass `--strict`.

**Result today: 1 error, 36 warnings.** The error is a real data problem (D3). No validator false positives
are left. The early ones I fixed were: "5G" read as 5 Gbps in plan names, "VTX1" not matching "VTX", and
tiles over the Great Lakes and Long Island Sound counted as out of state.

The data was not edited. Every fix below belongs in a pipeline script or in the hand-collected source files.

## What the validator checks

| Dataset | Checks |
|---|---|
| plans.json | 5 prices per plan (1-5 lines), positive, non-decreasing in lines where published; family price <= n single lines; $10-150 a line; a null price needs `flag:1`; `net` from {V,T,A,B}, no AT&T network in the alternatives list, only AT&T in `att`; tax is a bool; fee $0-10; activation $0-50; https `u`/`cov`/`src`; ISO `checked`, warning if more than 120 days old; `flag`/`bund` are 1 or absent; `pre` = 12 x 1-line price; duplicates |
| taxes.json | exactly 50 states + DC, 10% < rate < 45%, avg inside the state range, https source, year |
| isp_plans.json | 6-digit provider_id present in the FCC provider list and in the data/fixed dictionaries; brand names match FCC brands; tech family; price $10-400; down/up plausible per tech; up <= down; typical <= max; name speed vs `down` (10% tolerance); intro/after coherence (after >= promo, after needs intro and the reverse, promo wording without intro); fees, cap and contract ranges; https src, third-party sources, staleness; plan tech present in the provider's FCC filing; wired plan faster than the provider's FCC maximum (never shown); duplicates; faster-but-cheaper inversions; national_share/missing consistency |
| data/fixed | every field; county = file name; b/n/k aligned, suffixes strictly ascending, n >= 1, tot = sum(n); offers (provider index, terrestrial tech, speeds, low_latency); combos strictly ascending, no provider+tech twice; partial-service array decodes, served is between 1 and n-1; `cp` recomputed from blocks matches exactly; satellite rows; tech-plausible speeds (copper <= 140, cable <= 2000, unlicensed/LBR FW <= 1000, licensed FW <= 2000, fiber <= 10000 Mbps; an error above 100 Gbps); 0-Mbps offers; every map county has a shard (CT regions via ct_regions.json); one asof and summary file; Python port vs real `fixed.js` in node |
| fcc/counties.json | `_asof`, `_nat` (3 carriers, in-car <= outdoor), every county 0-100 with in-car <= outdoor, `e` only in CT, no former CT counties, every map county present except `KNOWN_MISSING_FCC` = {02282 Yakutat} |
| fcc/tiles | 51 files, z = 14, asof, length % 3, grid range, strict y-then-x order (address.js stops scanning early otherwise), packed value range, in-car <= outdoor per carrier, squares inside the state's box (0.5 deg for water), no square in two states (`--full`) |
| counties.json + tiles | keys = map counties, state/name match, 6-number arrays, ranges, tests/devices/tiles consistency, thin samples, tile x/y range and state box, duplicate tiles, tile tests per state = county tests per state |
| zip2county.json | 5-digit keys, every value a map county (or territory, warned), CT values are planning regions, ZIP first digit vs state |
| places.json | [name, ST, lat, lon], point inside the state box, duplicate and ambiguous search names |
| future/ | index/shard agreement, item schema, states.json tech split = locations, cost <= allocation, sources |
| donate.json | https-or-empty URLs, positive amounts |
| cross-dataset | fixed `asof` = FCC counties `_asof` = FCC tiles `asof` = 2026-06-30; same FCC summary file; date printed in fixed.js; plan/tax/ISP checked dates; manifest schema, paths, and `as_of`/`checked` against each dataset's own dates |

## Findings, by user impact

### D1. 41.7 M location-offers are stored with 0 Mbps; the site prints "up to 0 Mbps" (high)
- Where: `data/fixed/*.json`, offers `o` with `down == 0` (11,555 offer rows in nearly every county).
  Location-offers: T-Mobile licensed fixed wireless 24.4 M, AT&T fixed wireless 6.2 M, AT&T DSL 4.1 M,
  CenturyLink DSL 2.2 M, Brightspeed DSL 1.7 M, TWN Communications 1.0 M. In 90,931 locations every offer is 0 Mbps.
- Cause: the FCC CSVs themselves carry `0` (the DC fiber file has rows such as Allied Telecom Group 0/0).
  build_fixed.py keeps the block maximum as filed.
- Impact: the provider card says "5G/4G home internet: up to 0 Mbps down / 0 Mbps up advertised" for T-Mobile at
  about one in five U.S. addresses that T-Mobile files for. AT&T DSL at 0 Mbps still counts as "wired", which can
  produce "AT&T is the only wired internet provider on your block" where AT&T files no usable speed.
- Fix (pipeline): in `build_fixed.py`, write `down`/`up` as `null` when the filed maximum is 0 (or < 0.2 Mbps)
  and document it in README_fixed.md. Then `mbps(null)` renders "–", and the page code can say "speed not
  reported". Optionally leave a 0-Mbps copper offer out of the "wired" count. Confirm the meaning of 0 in the FCC
  BDC data specification before choosing between those wordings.

### D2. Promotional prices compared as "regular price" (high: overstates savings)
`index.html` computes the regular price as `price_after`, or `price` when that is null. In isp_plans.json:
- 13 plans have `intro_months` but no `price_after`, so the promo price is used as the regular price: Spectrum
  Internet Advantage $30, Cox 100/500/1 Gig/2 Gig ($30-80), Frontier Fiber 500 $44.99 and 5 Gig $129.99, Astound
  300 Mbps $30, Mediacom 300 $30 and 1 Gig $50, TDS Fiber 1 Gig $49.99, altafiber Fioptics 500 $49.99,
  VTX1 $39.99. These are among the largest cable companies (Spectrum, Cox), so the "save $X/yr vs AT&T" headline
  is too high for many users.
- 21 plans whose `price_note` says promo, limited-time or new-customer have neither `intro_months` nor `price_after`:
  Optimum 300/500, Brightspeed Fiber 500/1 Gig/2 Gig ("limited-time"), Astound 1 Gig, Ziply Fiber 2 Gig,
  Glo Fiber 200/1.5 Gig, WOW! 1 Gig, Nextlink, Midco, Vyve, Bertram, Mercury and Starlink. For Starlink the wording
  is about hardware promotions, so those three are false positives.
- 5 plans have `price_after` without `intro_months`, so the site uses the right regular price but never prints
  "then $X": Quantum Fiber 1 Gig/3 Gig, Fidium 1 Gig/2 Gig, AtLink Go 100.
- Fix: re-collect these plans and fill in `price_after` (the broadband label's post-promo price is a required field).
  The ISP collection script (currently only in a scratch folder, not in pipeline/) should refuse an intro without
  an after-price, or store `"price_after": "unknown"`, and the page should then say "promo price; regular price
  not published". Move that script into pipeline/ so the data can be rebuilt.

### D3. OpenCape advertises 800 Gbps (validator error)
- Where: `data/fixed/25001.json` (Barnstable County, MA), offer `[5, 50, 800000, 800000, 1]` (OpenCape fiber).
  Other extreme maxima: EPB 100 Gbps, Summit Broadband 40 Gbps, Vero Fiber 30 Gbps, Etheric 25 Gbps,
  Tekify unlicensed FW 20 Gbps, Zentro licensed FW 10 Gbps (103 provider+tech outliers in total).
- Impact: an address in those blocks sees "up to 800000 Mbps". These look like business or dark-fiber tiers filed
  under code R/X.
- Fix: in `build_fixed.py`, cap the displayed residential maximum per technology (for example fiber 10 Gbps,
  fixed wireless 2 Gbps) or drop offers above a cap, and log them. Report the OpenCape row to the FCC.

### D4. Copper (DSL) above 140 Mbps (warning)
- 284,180 locations are in blocks with a "DSL" offer above 140 Mbps: Astound 1000, Consolidated/Fidium 150-500,
  Windstream 200-300, Andrena 200-1000, Douglas County PUD, Native Network.
- Likely G.fast in apartment buildings, or fiber/Ethernet filed as technology 10. The site labels them "DSL over
  copper phone lines, up to 1 Gbps".
- Fix: keep the data but have the label say "copper (DSL/G.fast)" when > 140 Mbps. Ask the providers if it is
  material.

### D5. Provider ID mapping and brand problems in isp_plans.json (medium)
- **300025 "Cellcom"**: in the FCC data this ID is brand *Bug Tussel Wireless* in all 92 counties (holding company
  Hilbert Communications; fixed wireless max 25-50 Mbps, small fiber footprint). Cellcom/Nsight filings most likely
  sit under **130937 "Nsight Telservices"** (verify). So Bug Tussel customers see the name "Cellcom" and Cellcom fiber
  prices. Fix: move the Cellcom plans to 130937, and give 300025 Bug Tussel's own name and prices (or none).
- **131016 in `missing[]`**: the reason given is "could not identify consumer brand", but the FCC brand is
  *TWN Communications*. It is the largest unpriced terrestrial provider (1.02 M locations, all unlicensed fixed
  wireless, filed at 0 Mbps; see D1). **370141 Wifiber** (725 k) is the second largest.
- **Puerto Rico providers are dead entries**: Claro (170001), Liberty PR (130741), Neptuno (150290), DM Wireless
  (390155) and AeroNet (370151) never appear, because data/fixed excludes territories. Either add PR to
  build_fixed.py (and the map) or drop them.
- Brand display: Kinetic (131413) is filed under 16 legal-entity brands ("Valor Telecommunications of Texas, LP",
  "Windstream Georgia Communications, LLC"...). The page shows isp_plans `name` when the provider is priced, so
  only the satellite and tag paths are affected. Watch Communications is filed as "W A T C H TV".
- Other IDs check out against `list.json` holding-company names: AT&T, Verizon, T-Mobile, Comcast, Charter, Lumen,
  Cox, Frontier, Optimum, Connect Holding II = Brightspeed, Radiate = Astound, JAB = Rise, AMG = Nextlink,
  Uniti = Kinetic, Cable One = Sparklight, Cogeco = Breezeline, Telapex = C Spire, Cincinnati Bell = altafiber,
  Northwest Fiber = Ziply, Mega Broadband = Vyve, Valley Telephone Coop = VTX1, and others.

### D6. Plan contents in isp_plans.json (medium/low)
- Inversion: Ziply Fiber "Fiber 2 Gig" $60 (a promo) is cheaper than "Fiber Gig" $80 (the tariff standard price).
  The two prices are on different bases.
- Fixed-wireless speeds contradict the FCC data: T-Mobile Rely/Amplified/All-In `down` 318/498 Mbps (these are the
  top of the *typical* range), while T-Mobile files at most 100 Mbps (and 0 at 24 M locations). AT&T Internet Air
  300 vs a filed maximum of 100. The site shows both numbers on the same card.
- 8 plans have `down: null` (Verizon 5G Home/Plus, Cal.net, Unwired, Cellcom FW, Mercury Foundation/Essential,
  AirFiber). The page shows "– down", and with a speed entered these plans always count as "too slow".
- 11 fiber plans have no upload speed (Kinetic x3, Optimum 1 Gig, Rise, Wisper and others).
- 18 of 139 plans come from third-party comparison sites (HughesNet Select/Elite, unWired, isp.net, DM Wireless,
  Brown Dog, Believe, Rapid Systems, AirFiber, GigFire and others).
- Low-quality but not wrong: Quantum Fiber 500 and 1 Gig both cost $50 (the 1 Gig price is a promo); Vyve Gig is
  $117.44 (probably $117.49); Brightspeed "1 Gig" has down 940 (fine).
- There are no duplicates, no prices outside $10-400, no upload above download, and no wired plan faster than the
  provider's FCC maximum.

### D7. plans.json (wireless) (medium: unverified baseline)
- No schema errors. Prices are non-decreasing in lines, no AT&T-network plan is in the alternatives list, and
  `pre` matches.
- 10 of 23 plans are `flag:1`, including **all three AT&T plans**, which are the "AT&T today" baseline every savings
  figure is measured against. Metro and T-Mobile Essentials Saver publish only some line counts. That is allowed
  because they are flagged.
- The fees in the file match its notes. I checked T-Mobile's Experience plans: taxes and fees are excluded and the
  fee is up to $5.49, so `tax:false, fee:5.49` is consistent with current reporting.
- Fix: re-check the flagged plans in a browser, AT&T first. The validator warns once `checked` is more than 120 days old.

### D8. Map geometry gaps (low)
- `us.topo.json` drops Block Island (Washington County RI is one polygon) and most of Hatteras Island (Dare County
  NC ends at -75.53). As a result, Ookla tiles (RI 56, NC 72), FCC squares and the places Rodanthe, Salvo and Waves
  fall outside the drawn outline, and searching for them marks a point at sea. Fix: rebuild the topology with a
  lower simplification threshold or keep small islands.

### D9. Lookups (low)
- zip2county: 149 territory ZIPs (132 in PR) point to counties that are on no map and in no dataset. 4 ZIPs map
  across a state line: 72338 Frenchmans Bayou AR -> 47167 Tipton TN looks wrong (its ZCTA point is in Arkansas);
  42223, 79837 and 89421 are border ZCTAs. 18 Virginia independent cities have no ZIP pointing at them (expected).
  The base ZIP build is not in the repo; only `fix_ct_zips.mjs` is.
- places: 84 names occur twice in the same state (for example two "Mount Olive CDP" in AL). `map.js search()` always
  takes the first.
- Ookla: 16 counties have no mobile tests and 180 county mobile averages rest on fewer than 10 tests. The map
  colours them like any other county. Fix: in build_ookla.py or map.js, mark counties under about 30 tests as
  "too few tests".

### D10. Coverage gaps that are expected
- fcc/counties: 02282 Yakutat has no FCC row (known exception). 8 Alaska boroughs have 0% for all three
  carriers, which matches the filings.
- fcc/tiles: about 1,520 squares are stored with all values 0 (harmless). Squares over the Great Lakes and sounds are
  expected.
- future: no county shards, so "coming soon" is empty everywhere (documented in README_future.md).
- donate: no payment links and `costs_confirmed: false` (documented in docs/donate-plan.md).

## Cross-dataset dates
All FCC-derived data (fixed, fcc/counties, fcc/tiles) is as of 2026-06-30 and comes from the same 24 Nov 2026
release and summary file. `fixed.js` states the same date. Plan, ISP and tax checks are all dated 2026-12-07.
The Ookla quarter (July-Sept 2026) appears only in page copy; build_ookla.py should write it into counties.json.
These dates are recorded in data/manifest.json, which the validator checks against the data.
