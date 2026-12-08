# A2. Carrier-specific measured performance near an address (2026-12-08)

Goal: per-carrier measured speed, consistency and reliability near an address, to sit next to the FCC coverage
claims (`data/fcc/`) and the all-carrier Ookla speeds (`data/tiles/`).

## Bottom line

- **No public, reuse-licensed source gives carrier-specific download / upload / latency medians at county
  scale.** Every dataset that has them is either proprietary (Ookla Speedtest Intelligence, Opensignal,
  RootMetrics), one state only (California CalSPEED), not published in bulk (FCC crowdsourced speed tests), or
  needs a cloud account plus coarse IP geolocation (M-Lab).
- **Built:** `data/perf/counties.json` (9.4 KB) from the FCC's resolved mobile challenge, verification and
  audit files: per county and carrier, how many H3 hexagons the FCC's on-the-ground speed tests checked and how
  many failed, plus resolved consumer challenges. Carrier-specific, measured, public domain, but **pass/fail
  only, no speeds**, and only 8 states have tests (101 counties have any data). Pipeline `pipeline/build_perf.py`,
  notes `pipeline/README_perf.md`, validator `check_perf` in `pipeline/validate.py`.
- **Best route to real carrier medians:** M-Lab NDT via BigQuery (CC0, carrier by network ASN) at state or metro
  level, and CalSPEED for California at county level. Each needs one thing from the owner (below).

## Scouting table

"Verified" = checked from this session (2026-12-08). Many hosts are blocked by the session's network policy
(www.fcc.gov returns an Akamai 403; cpuc.ca.gov, help.bdc.fcc.gov, opendata.fcc.gov, data.ca.gov,
broadbandmap.ca.gov, its.ntia.gov, opensignal.com, rootmetrics.com, M-Lab's GCS bucket without credentials).
Rows marked "not verified" rely on prior knowledge or search-result snippets and must be re-checked before use.

| Source | Carrier-specific? | Measures | Granularity | Access | License / commercial or donation use | Verdict |
|---|---|---|---|---|---|---|
| FCC BDC public API, availability files (`/downloads/listAvailabilityData/2026-06-30`) | yes | **claims, not measurements**: coverage, plus "Supporting Data" = propagation-model link budgets (e.g. AT&T 5G-NR: Forsk Atoll models, cell-edge probability) | hexagon / county | verified: categories Provider (Hexagon, Location, Raw Coverage, Supporting Data), State, Summary. No crowdsource or speed-test category | public domain (17 U.S.C. 105); yes | already used (`data/fcc/`); nothing measured here |
| FCC BDC crowdsourced speed tests (FCC Speed Test app "Crowdsource" tests, bulk crowdsource filings) | yes | down, up, latency, jitter, packet loss per test | point | verified: `/listAsOfDates` has only `availability` and `challenge` data types; no crowdsource download endpoint (guessed endpoints return 405). Users can export only their own tests from the app | public domain if ever published | **not available** in bulk |
| FCC BDC mobile challenge data (`/downloads/listChallengeData/{date}`, 49 as-of dates 2022-11-30 to 2026-11-30) | yes | verdict per H3 res-8 hexagon: "On-the-ground speed tests confirm / fail to confirm" (verification, audit); challenge upheld / overturned. **No speeds, latency or test counts** | hexagon (~0.7 km²) | verified: 102 Mobile Challenge-Resolved files (390 rows), 24 Verification-Resolved (52,252 rows), 13 Audit-Resolved (168,761 rows); in-progress files too. Only ~15.8k hexagon verdicts are speed-test based; the rest are propagation-model or "provider revised" outcomes | public domain; yes | **built** (pass/fail) |
| FCC Measuring Broadband America, Mobile | yes (carrier recorded per test) | down, up, latency per test from volunteer phones | point (coarse) | not verified: fcc.gov blocked (403). From prior knowledge: raw data releases covered roughly 2014-2020, small national samples; the MBA mobile app has since been replaced by the FCC Speed Test app | public domain; yes | stale and too thin for counties; not built |
| California CPUC CalSPEED mobile drive tests | yes (AT&T, T-Mobile, Verizon) | down, up, latency, jitter, MOS at ~1,900-2,000 fixed sites, each round | site point, California only | not verified: cpuc.ca.gov blocked. Search snippets show "summarized data" files on the CPUC Mobile Broadband Testing page (latest named: Summer 2020 cumulative) and map layers on broadbandmap.ca.gov | state public record; no explicit open license seen. Ask calspeed@cpuc.ca.gov for reuse terms | **best single-state prototype**; blocked here |
| Ookla open data (`ookla-open-data` S3, quarterly tiles) | **no** | down, up, latency, tests, devices | zoom-16 tile | verified: Q3 2026 mobile parquet columns are quadkey, tile, avg_d_kbps, avg_u_kbps, avg_lat_ms, avg_lat_down_ms, avg_lat_up_ms, tests, devices. No carrier column; no other carrier files in the bucket | CC BY-NC-SA 4.0 (non-commercial; share-alike). Donation-funded free site is arguably non-commercial, but donations are a grey area; confirm with Ookla | already used, all carriers combined |
| Ookla Speedtest Intelligence / Ookla for Good | yes | everything | any | paid license (Ookla for Good grants exist for nonprofits/researchers) | commercial license; terms per contract | owner would need to apply |
| Opensignal (Ookla-owned since 2025), RootMetrics (Ookla-owned) public reports | yes | per state / metro: download, upload, availability, consistency, reliability awards | state, metro | not verified (hosts blocked); public web reports only, no bulk data | copyrighted; quoting a few figures with attribution may be fair use, no bulk reuse | optional hand-curated summary table later; nothing gathered here (no numbers without a checked source) |
| NTIA (National Broadband Availability Map, Indicators of Broadband Need) | no | blends Ookla + M-Lab, fixed focus | county / tract | not verified (blocked). NBAM is restricted to state partners | mixed (inherits Ookla NC terms) | not useful for carrier comparison |
| NTIA ITS (Institute for Telecommunication Sciences) | n/a | research measurements and methods (propagation, drive-test methods) | campaign-specific | not verified (blocked); no known national carrier dataset | public domain | no dataset to use |
| M-Lab NDT (`measurement-lab.ndt.unified_downloads` / `unified_uploads` in BigQuery) | **yes, by client ASN**: AT&T Mobility AS20057, Verizon Wireless AS6167/AS22394, T-Mobile AS21928 (ASNs from prior knowledge; check) | down, up, min RTT per test; Google's search speed test runs NDT, so mobile volume is large | IP-geolocated (MaxMind): reliable at state, rough at metro, poor at county for mobile carrier-grade NAT | not verified here: `bq` has no project and anonymous GCS access returns 401 | CC0 (no rights reserved, from prior knowledge); yes | **best national route** to carrier medians; needs a Google Cloud project |

## Decision

1. Build what is public, reusable and carrier-specific now: FCC on-the-ground verdicts. It is the only source
   from which a sentence like "In Windham County, VT, the FCC's 2023 field tests failed to find AT&T's claimed
   4G LTE (5/1 Mbps) in all 637 tested hexagons" can be stated with a public-domain citation. It cannot answer
   "how fast is each carrier here".
2. Do not build speed medians from anything unverified or proprietary.
3. Next steps for real carrier medians are below; each is a small job once access exists.

## What was built

- `pipeline/build_perf.py`: walks every challenge as-of date, downloads the three "Mobile ... - Resolved"
  categories with `fcc_open` (credentials never leave the FCC host), keeps only speed-test-based outcomes and
  resolved challenges, de-duplicates monthly re-publications, maps each hexagon centre to a Census 2023 county
  (CT planning regions), keeps the latest map vintage per county/carrier/tier.
- `data/perf/counties.json`, 9,360 bytes: 101 counties; 15,759 hexagon verdicts (11,305 distinct hexagons);
  383 resolved challenges; period 2023-02-28 to 2026-07-31; FCC files published up to 2026-06-18.
- Minimum sample: pass % only when at least 30 hexagons were tested (worst-case 95% interval ±18 points; hexagons
  along one drive route are correlated, so this is a floor). Counts are always published. 15
  county/carrier/tier cells reach 30.
- What the data says, plainly: every speed-test verdict in NY, WI, KS, NE and SD confirmed the carrier's map
  (AT&T, T-Mobile, Verizon 5G in NY; T-Mobile and Verizon in WI; T-Mobile 7/1 and 35/3 in KS, NE, SD). Every one
  in VT, NH and MA (2023, 4G LTE 5/1) failed, for both AT&T (642 hexagons) and Verizon (663). Of resolved
  challenges, AT&T had 260 upheld and 7 overturned, Verizon 39 / 43, T-Mobile 26 / 7; AT&T's are mostly in
  Alaska (156 upheld in the Chugach and Copper River census areas). Challenges are self-selected bad spots, not a sample.
- Validator: `check_perf` in `pipeline/validate.py` (additive; skipped if `data/perf/` is absent).
  `python3 pipeline/validate.py`: 0 errors. Negative test (wrong pass %, pass % under the minimum, bogus GEOID)
  produced the 3 expected errors.

## Spot check: 16 values against the raw FCC CSVs

An independent script re-read the 139 raw CSVs, filtered by carrier name, tier, map vintage and outcome, and
tested each hexagon centre against that one county polygon (separate code path from the build). All matched.

| County | Carrier | Tier / kind | data/perf | Raw recount |
|---|---|---|---|---|
| 50003 Bennington VT | vz | 4G 5/1 | 4 tested, 4 failed | 4, 4 |
| 33019 Sullivan NH | vz | 4G 5/1 | 1, 1 | 1, 1 |
| 25011 Franklin MA | vz | 4G 5/1 | 3, 3 | 3, 3 |
| 50003 Bennington VT | att | 4G 5/1 | 3, 3 | 3, 3 |
| 36053 Madison NY | tm | 5G | 17, 0 | 17, 0 |
| 33005 Cheshire NH | att | 4G 5/1 | 1, 1 | 1, 1 |
| 46059 Hand SD | tm | 5G 35/3 | 4, 0 | 4, 0 |
| 72153 Yauco PR | tm | challenges | 0 upheld, 2 overturned | 0, 2 |
| 42007 Beaver PA | tm | challenges | 8, 1 | 8, 1 |
| 04013 Maricopa AZ | vz | challenges | 0, 4 | 0, 4 |
| 50025 Windham VT | att | 4G 5/1 | 637, 637, 0.0% | 637, 637 |
| 50025 Windham VT | vz | 4G 5/1 | 654, 654, 0.0% | 654, 654 |
| 36017 Chenango NY | att | 5G | 2386, 0, 100.0% | 2386, 0 |
| 46115 Spink SD | tm | 5G 35/3 | 2024, 0, 100.0% | 2024, 0 |
| 55105 Rock WI | vz | 5G | 743, 0, 100.0% | 743, 0 |
| 36077 Otsego NY | tm | 5G | 35, 0, 100.0% | 35, 0 |

County names are from the Census file. The raw downloads were deleted after the check.

## What it would take to get carrier speed medians

1. **M-Lab (national, state or metro level).** Owner creates a Google Cloud project (free tier: 1 TB of
   BigQuery scans a month; M-Lab has offered free query access to registered users; check current terms). Allow
   `bigquery.googleapis.com` and `oauth2.googleapis.com` for the pipeline machine. Query NDT downloads and
   uploads for the three mobile ASNs, last 90 days, grouped by `client.Geo.Subdivision1ISOCode` (state) and
   optionally CBSA; medians via `APPROX_QUANTILES`, minimum 300 tests per cell. Caveats: NDT is one TCP stream
   (reads lower than multi-stream Ookla); IP geolocation of carrier NAT is coarse, so no county values; the
   mobile ASNs also carry fixed-wireless home internet (T-Mobile Home Internet, Verizon 5G Home, AT&T Internet
   Air), which must be stated or filtered. License CC0: commercial and donation use fine.
2. **CalSPEED (California, county level).** Allow `www.cpuc.ca.gov` and `files.cpuc.ca.gov` (and
   `broadbandmap.ca.gov` for the map layers), download the latest round's per-site results, and email
   calspeed@cpuc.ca.gov to confirm reuse terms. Per-site carrier medians map cleanly to counties (sites are
   points; very roughly 30-35 sites per county on average, from prior knowledge of the site count). The `data/perf` schema can add a `s` (speed) block next to
   `g` without breaking `check_perf`'s structure (the validator would need one more branch).
3. **Ookla carrier data.** Apply to Ookla for Good (nonprofit/research access) or license Speedtest
   Intelligence. Contract terms decide display rights; the open data's CC BY-NC-SA terms do not cover it.
4. **FCC crowdsourced tests.** Nothing to do but watch: if the FCC starts publishing crowdsource data through the
   BDC API, it would appear as a new `data_type` in `/listAsOfDates`; `build_perf.py` already walks that list.

## Caveats for any use on the site

- Pass/fail verdicts say whether the claimed minimum speed was found, outdoors, at test time. A 100% pass rate
  does not mean fast; a fail does not say how slow.
- The VT/NH/MA failures are against the June 2023 map; carriers may have revised that map since (the FCC
  outcome list has a separate "Provider revised availability data" category, which this dataset drops).
- Verification and audit areas are chosen by the FCC, so they are not random samples of a county either.
- Not wired into the site: no loader reads `data/perf/`, so it is not in `data/version.json` or
  `data/manifest.json` yet.
