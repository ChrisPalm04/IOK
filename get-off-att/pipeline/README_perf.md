# Carrier-specific measured mobile results (`build_perf.py`)

Per county and per carrier (AT&T `att`, Verizon `vz`, T-Mobile `tm`): how the FCC's own on-the-ground
mobile speed tests, and resolved consumer challenges, came out. Source choice and the alternatives are in
`docs/research/why-att/A2-measured-performance.md`.

**This is pass/fail, not speed.** The FCC publishes the verdict for each tested H3 hexagon (did the carrier's
claimed 4G 5/1, 5G 7/1 or 5G 35/3 Mbps service show up in the tests?) but not the download, upload, latency or
test counts behind it. No public, reusable source gives carrier-specific medians at county scale today (see the
research note). Do not present these numbers as speeds.

## Build

```
python3 pipeline/build_perf.py data/perf COUNTY_SHP                 # download (needs FCC_USERNAME, FCC_HASH_VALUE)
python3 pipeline/build_perf.py data/perf COUNTY_SHP --save RAW_DIR  # same, keep the raw CSVs for spot checks
python3 pipeline/build_perf.py data/perf COUNTY_SHP --raw RAW_DIR   # rebuild from saved CSVs
```

`COUNTY_SHP` is the Census cartographic county file `cb_2023_us_county_500k.shp` (has Connecticut's planning
regions, like the map). Needs `h3` (v4), `shapely`, `pyshp`. The FCC token is free (broadbandmap.fcc.gov, sign
in, Manage API Access). It walks every challenge as-of date from `/listAsOfDates` (`data_type == "challenge"`),
lists files with `/downloads/listChallengeData/{date}`, keeps the categories `Mobile Challenge - Resolved`,
`Mobile Verification - Resolved` and `Mobile Audit - Resolved`, and downloads each with
`/downloads/downloadFile/challenge/{file_id}` (139 files, 45 MB unzipped, about 5 minutes, as of 2026-12-08).

## Output: `data/perf/counties.json` (9.4 KB)

```
{"_meta": {"source", "source_url", "license", "built", "published", "period": [first, last],
           "min_hex": 30, "files", "hexes_tested", "challenges", "fields"},
 "50025": {"att": {"g": {"4G 5/1": [637, 637, 0.0, "2023-06-30", "2023-10-26", "2023-10-26"]}},
           "vz":  {"g": {"4G 5/1": [654, 654, 0.0, "2023-06-30", "2023-10-26", "2023-10-26"]}}},
 "42007": {"tm": {"c": [8, 1, "2023-11-30", "2024-08-31"]}}}
```

- `g[tier]` = `[hexagons tested, hexagons failed, pass % or null, map vintage checked, first verification date, last]`.
  Tier is `4G 5/1`, `5G 7/1`, `5G 35/3`, or plain `5G` when the FCC file leaves the speed blank (2023 audits).
  Only rows whose `outcome_detail` is "On-the-ground speed tests confirm / fail to confirm availability data"
  count. Rows decided by propagation models, "other information" or a provider revising its map are not
  measurements and are dropped. When a county/carrier/tier was checked against more than one map vintage, only
  the latest vintage is kept. A hexagon that failed on any date of that vintage counts as failed.
- `c` = `[challenges upheld, challenges overturned, first challenge date, last]`. Upheld means the challengers'
  speed tests stood (the carrier conceded or the FCC agreed); overturned means the carrier rebutted them.
  Challengers pick places where service is bad, so this is not a sample of the county.
- Counties with no measured row are absent (that is most of the country: 101 counties have any data).
- A hexagon goes to the county containing its centre. 1 hexagon fell outside every county (offshore) and is
  dropped; none landed in a county of a different state from the FCC's `h3_cell_state`.

## Minimum sample: `min_hex` = 30

`pass %` is null when fewer than 30 hexagons were tested; the counts are still published. With n hexagons the
95% interval on a pass rate is about ±1.96·sqrt(p(1−p)/n): ±31 points at n = 10 and ±18 points at n = 30 in the
worst case (p = 0.5). Hexagons in one test campaign lie along the same drive routes and are not independent, so
the real uncertainty is larger; 30 is a floor, not a guarantee. Challenge counts never get a rate (they are not a
sample).

## Coverage (build of 2026-12-08)

15,759 hexagon verdicts (11,305 distinct hexagons) and 383 resolved challenges, from FCC files published up to
2026-06-18 (verification and audit rows) and challenges dated 2023-02-28 to 2026-07-31. Measured tests exist in
only 8 states: NY (2023 audit, 5G, all three carriers), WI (2023 audit, 5G, T-Mobile and Verizon), KS, NE, SD (T-Mobile 5G verification,
2024), VT, NH, MA (AT&T and Verizon 4G verification, 2023: every tested hexagon failed). 15 county/carrier/tier
cells reach 30 hexagons. Challenges are scattered over 30 states, DC plus Puerto Rico (counts are small: 1 to 82 per county and carrier).

## License

FCC data are works of the US federal government (17 U.S.C. 105): public domain, so commercial and
donation-funded use is fine. Credit "FCC Broadband Data Collection" as a courtesy.

## Checks

`pipeline/validate.py` (`check_perf`, skipped if `data/perf/` is absent): `_meta` fields, GEOIDs on the map
(or territory), carrier keys, array shapes, `0 <= failed <= tested`, no pass % under `min_hex`, pass % matches
the counts, dates inside `_meta.period`, size warning over 500 KB. Not in `data/version.json` or the manifest
yet because no loader reads it; add both when the site starts using it.
