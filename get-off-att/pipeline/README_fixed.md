## Address-level home internet (data/fixed, fixed.js)

**What it answers:** for a 2020 Census block (15-digit GEOID from the Census geocoder), every
terrestrial home-internet provider the FCC says serves that block, with technology, max advertised
download/upload speed, low-latency flag and how many of the block's locations it serves; plus the
satellite providers covering the county.

**Source:** FCC Broadband Data Collection (National Broadband Map) public API, filing as of
2026-06-30 (files dated 24 Nov 2026):
- `State / Location Coverage / Fixed Broadband` CSVs, one per state per technology
  (`bdc_{fips}_{Tech}_fixed_broadband_J26_24nov2026`), 50 states + DC. Each row is one provider
  offering one technology at one broadband serviceable location (BSL).
- `bdc_us_provider_summary_by_geography_J26_24nov2026.csv` (Provider Summary by Geography Type),
  county rows, `data_type` Fixed Broadband: `res_st_pct` = share of the county's residential
  locations a satellite provider covers.

Build: `python3 pipeline/build_fixed.py list.json summary.csv data/fixed` (needs `FCC_USERNAME`,
`FCC_HASH_VALUE`; `list.json` is the saved `listAvailabilityData/2026-06-30` response). It downloads
one file at a time, streams it, deletes the zip, writes one shard per county as each state finishes,
and also writes a location_id -> block_geoid map per state (`--loc2block`, `.npz`, arrays `loc`
uint64 sorted and `block` int64). Run time about 20-30 minutes on 4 cores; peak memory about 7 GB
(California).

**Processing rules**
- Only `business_residential_code` R (residential) and X (both) rows; B (business only) dropped.
- Per block and (provider_id, technology): max download, max upload, low_latency if any location
  is low-latency, and the number of distinct locations served.
- Block `locations` = distinct locations in the block with at least one residential terrestrial
  offer. **Locations served only by satellite (or only business offers) are not counted**, so
  `share` = served / locations is "share of locations that have some terrestrial option".
- Brand = the provider's most frequent `brand_name` in the state.
- Technology codes: 50 fiber, 40 cable, 10 copper (DSL), 71 licensed fixed wireless (e.g. T-Mobile /
  Verizon / AT&T home internet), 72 licensed-by-rule FW (CBRS), 70 unlicensed FW, 0 other,
  60 GSO satellite, 61 NGSO satellite.
- Satellite: the per-location satellite files list almost every location, so they are not stored
  per block. They are streamed only to get each satellite provider's max speeds and low-latency flag
  per county (and for the location map). Which satellite providers appear in a county and their
  coverage share come from the FCC county summary (`res_st_pct`, providers with share > 0).
- Connecticut: blocks use 2020 GEOIDs whose county part is the former county (09001-09015), which
  is also what the FCC summary uses, so shards are keyed by the block's own first 5 digits.

**Layout:** counties up to 31 KB are one file in the format below; larger counties are a county head plus block parts `data/fixed/{county5}/{i}.json` (pipeline/README_shards.md). Every data URL carries `?v=<hash>` from `data/version.json`.

**Shard format** `data/fixed/{county5}.json` (compact JSON, decoded by `fixed.js`): `asof`, `county`,
`files` (FCC file names), `summary_file`, `note`, `tot` (locations with a terrestrial offer in the
county), `p` provider dictionary `[provider_id, brand]`, `o` distinct offers
`[p_idx, tech, down, up, low_latency]`, `c` distinct offer lists (delta-encoded ascending offer
indices, most used first), `b` block suffixes (GEOID digits 6-15 as integers, sorted,
delta-encoded), `n` locations per block, `k` offer-list index per block, `s` partial service
(per block with partially served offers: block-index delta, bitmask of combo positions, served
counts; a negative mask means -mask (position, served) pairs follow), `cp` county totals
`[p_idx, tech, locations served]`, `sat` `[provider_id, brand, tech, down, up, low_latency, share]`,
and, only in shards that need it, `flags` `[o_idx, provider_id, tech, down, up, code]`: offers whose
filed max speed (down or up) is above the plausible maximum for the technology (`PLAUSIBLE_MAX` in
build_fixed.py: copper 140, cable 2000, fiber 10000, licensed FW 2000, unlicensed/LBR FW 1000, other
10000 Mbps; code `speed_implausible`). The offer in `o` keeps the FCC value. A block's provider+tech is
flagged when its combo holds a listed `o_idx`. Existing shards get the table from
`python3 pipeline/flag_fixed_outliers.py` (no download; idempotent).
Exact details are in the build script docstring.

**API** (`fixed.js`, plain script): `goaFixed.lookup(block15)` resolves to `null` when the county
shard is missing, otherwise `{asof, block, county, locations, offers[], satellite[]}`. A block with
no residential terrestrial location returns `locations: 0, offers: []` with the county's satellite
list. `goaFixed.county(county5)` resolves to the decoded shard plus `providers` (per provider+tech
locations served and share of `tot`) and `satellite`. Up to 6 county files and 12 block parts are cached. A lookup in a split county downloads the head (about 1 KB brotli) and one part (about 6 KB).

**Limitations**
- Availability is what providers filed with the FCC ("could serve within 10 business days"), not
  verified service; max advertised speeds, not measured speeds; no prices.
- Speeds are maxima over a block: one location in the block may get less.
- Block granularity: a provider listed with `served` < `locations` serves only part of the block;
  the site cannot tell which addresses.
- Satellite speeds are per-county maxima; satellite share is per county, not per block.
- Blocks added or split after 2020 are not handled; the Census geocoder returns 2020 blocks, which
  is what the FCC uses.
