# Round 2: independent data verification

Inspector: Data Verification. Date: 2026-12-07. Inspect-only; no site, data or pipeline file was changed.

**Snapshot.** `data/` was copied at git rev `57757539a6ea` (04:31 UTC). By the end of the audit HEAD was
`c04c0278df4c`. Between the two revs, `fixed.js`, `data/fixed/`, `data/fcc/` and `data/counties.json` did not
change (`git diff --stat` empty, `diff -rq` against the snapshot clean for those paths), so the results below apply
to the current HEAD as well.

**Method.** No pipeline code or intermediate was reused. Raw files were downloaded fresh from the FCC public API
(`listAvailabilityData/2026-06-30`, release `J26_24nov2026`), from Ookla's S3 bucket and from the Census Bureau.
Each was aggregated with new code (DuckDB, h3, shapely) and compared with what the site serves. For fixed broadband
the comparison runs through the site's own `fixed.js`, loaded in Node with a `fetch` shim that reads the snapshot.
The scripts and results are in `/tmp/claude-0/s/565997543250/scratchpad/dataverify/` (`scripts/`, `cmp_*.json`).
The downloads were deleted after use.

## Summary

| Dataset | Checked | Result |
|---|---|---|
| Fixed, per block (`data/fixed` via `fixed.js`) | DE, AL, CT: 300 random blocks each, then **every** block (199,594 blocks, 896k block-offer pairs) | **100% exact** (providers, tech, max down/up, low-latency, served, block locations, brand) |
| Fixed, county totals (`tot`, `cp`) | all 78 shards of DE/AL/CT | 100% exact |
| Fixed, satellite share (`sat`) | 231 entries in DE/AL/CT | 100% match to `res_st_pct` |
| Mobile squares (`data/fcc/tiles`) | DE and AL, 50 random squares each, then every square | 100/100 within one 5% step; 57/100 exact; differences are systematic (DV-01) |
| Mobile counties (`data/fcc/counties.json`) | **all** 9,424 county×carrier values nationwide | 100% exact; CT labeling note (DV-02) |
| Ookla (`data/counties.json`) | 20 counties × mobile/fixed = 40 rows | 21/40 exact with Census 500k shapes, 30/40 with 5m; max speed diff 0.15% (DV-03) |

There are no High or Medium findings. The one systematic error is DV-01, a small upward bias in the mobile coverage squares.

## Findings

### DV-01: mobile coverage squares read up to one 5% step high (Low)

**Evidence.** I recomputed every square from the FCC Provider / Hexagon Coverage / 4G LTE files for AT&T 130077,
Verizon 131425 and T-Mobile 130403. Each hexagon's true area came from `h3.cell_area`; the square area is the exact
spherical area of the Web-Mercator tile.
- **DE.** Neighbor-state files (MD, PA, NJ) were included, because border squares pool them. All 1,802 squares are
  within 1 step. Exact: 742. Off by 1: 1,060. 50-square sample: 26 exact, 50 within 1.
- **AL.** Own-state files only. Interior squares: 18,858 exact, 12,033 off by 1, none off by more. 50-square sample:
  31 exact, 50 within 1, max diff 1. The 2–10 step gaps on 357 border squares come from neighbor-state hexagons,
  which I did not download for AL (DE shows the effect: those gaps disappear once neighbors are added).
- **Direction.** Over interior DE values (published minus mine): 7,124 are equal, 2,164 are +1 and none are −1. AL:
  161,115 equal, 16,160 at +1, 8,071 at −1.
- **Cause.** The builder multiplies hexagon counts by `h3.average_hexagon_area(9)` (0.10533 km²). At US latitudes,
  real res-9 cells are about 0.100–0.101 km² (DE 0.1012, AL 0.0999), so covered area is overstated by about 4–5%.
  When I rerun with the pipeline's convention (average area, cos² square), all 1,548 DE interior squares and all
  30,891 AL interior squares match exactly. So the decoding, the binning and the in-car/outdoor split are correct;
  only the area constant is biased.
- **Impact.** Partly covered squares read about 4–5% (relative) high, enough to move a value up one 5% step about a
  third of the time. Fully covered squares are unaffected (clipped at 100%). This favors carriers with patchy
  coverage, AT&T included.
- **Fix (for engineers).** Sum `h3.cell_area(id)` per hexagon instead of count × average.
- **Also confirmed.** Hexagons are not double-counted across state files: the AT&T DE and MD files share 0 of
  57,483 / 292,675 hexagon IDs. Each hexagon appears once per file, with `environmnt` 0 (outdoors) or 1 (in car), so
  treating env=1 as both in-car and outdoors is consistent with the raw data. Note that the FCC zips are listed as
  `*_24nov2026` but contain files named `*_24oct2026` (FCC packaging; informational).

### DV-02: CT planning regions inside a single former county carry no estimate flag (Low)

**Evidence.** In `data/fcc/counties.json`, 09120 (Greater Bridgeport) is exactly 09001 Fairfield's FCC values, and
09170 (South Central) is exactly 09009 New Haven's, both without `"e": 1`. Both regions nest entirely inside one
former county. Their values are still the whole county's coverage applied to part of it, not the region's own
coverage, but `map.js:205` shows the "estimated from former counties" note only when `e` is set. The seven other
regions carry `e`, and their values fall between those of their former counties (for example, 09110 AT&T 97.1 lies
between Hartford 98.1 and Tolland 95.5).

**Suggested change.** Flag every CT region `e: 1`, or reword the note.

### DV-03: Ookla county means are correct; small boundary-tile differences (Info)

**Evidence.** I recomputed 20 counties: 18 picked at random (seed 42), plus 09110 Capitol Planning Region and 06037
Los Angeles. Method: decode each quadkey to the tile centre myself, assign it with point-in-polygon against Census
cartographic county boundaries, and compute test-weighted means of `avg_d_kbps`, `avg_u_kbps` and `avg_lat_ms`.
Source: Ookla 2026 Q3 parquet, `2026-07-01_performance_{mobile,fixed}_tiles.parquet`.
- **`cb_2023_us_county_500k`:** 21/40 exact; max download difference 1.1%, max test-count difference 1.7%.
- **`cb_2023_us_county_5m`:** 30/40 exact; max download difference 0.15%, max test-count difference 0.44%. The
  remaining 10 differ by a few edge tiles (LA fixed: 511,451 vs 511,443 tests).
- **`20m`:** 19/40, max 7.5%. The pipeline therefore appears to use a 5m-class boundary file. Its vintage is not
  recorded in the pipeline or the manifest.

The quarter (Q3 2026, July–Sept) matches the manifest. The "devices" field is summed across tiles, so it overcounts
unique devices. The site does not display it.

### DV-04: fixed broadband shards match the raw FCC files exactly (Info, positive)

**Evidence.** My aggregation read every terrestrial State / Location Coverage CSV:
- DE: 5 files. AL: 7. CT: 4.
- Only `business_residential_code` R or X rows were kept.
- Per block and (provider, tech): max down, max up, any low-latency, and distinct locations served.
- Block locations: distinct R/X terrestrial locations.

Results against `fixed.js` lookups:

| | DE | AL | CT |
|---|---|---|---|
| Blocks | 16,358 | 139,848 | 43,388 |
| Locations | 409,093 | 2,129,944 | 1,085,387 |
| Block-offer pairs | 65,858 | 616,071 | 214,035 |
| Mismatches | 0 | 0 | 0 |

- **Block set.** Missing blocks 0, extra blocks 0.
- **Samples.** The 300-block random samples (seed 20261207) and the full-state comparison both give 0 mismatching
  blocks.
- **County totals.** County `tot` and every `cp` provider×tech total match.
- **Brands.** All 87 provider brand strings equal the provider's most frequent R/X `brand_name`. One AL provider
  (150254) would differ if B rows were counted; R/X is the documented rule.
- **Duplicates.** The raw AL files have 35 duplicate (provider, tech, location) rows. Counting distinct locations
  handles them; the published counts agree.
- **CT quirk.** The live Census geocoder (`Current_Current`, as `geo-bridge.js` uses) returns `2020 Census Blocks`
  GEOIDs with the former-county prefix (Hartford test address: block `09003…`, county `09110`). Block lookups
  therefore hit the 09001–09015 shards correctly, even though the county layer is a planning region. Only
  `goaFixed.lookup` is used by the site; `goaFixed.county('091x0')` would return null, but nothing calls it.

### DV-05: FCC county mobile values match the Provider Summary exactly (Info, positive)

**Evidence.** `bdc_us_provider_summary_by_geography_J26_24nov2026.csv`, rows `data_type = Mobile Broadband`,
`geography_type = County`, the 3 carriers: 9,424 values (`res_st_pct` as outdoors, `bus_iv_pct` as in car, ×100,
1 decimal). 0 mismatches nationwide, including all 67 AL and all 3 DE counties.
- **Zero values.** Counties or carriers with no FCC row are published as `[0, 0]` (197 cases, mostly AK; for
  example 02013 Aleutians East has no row for any of the three). This matches the documented rule that "no filing
  means no coverage".
- **Yakutat.** 02282 Yakutat is absent from the published file rather than `[0, 0]`, because the FCC has no row of
  any kind for it. This is consistent with the manifest note, though inconsistent with the zero rule (Info).

## Not covered

- Satellite max speeds in `sat` (satellite location files were not downloaded); shares were verified.
- AL border squares with neighbor states (explained by DE).
- Ookla per-square `data/tiles`.
- States other than DE, AL and CT for fixed broadband.
