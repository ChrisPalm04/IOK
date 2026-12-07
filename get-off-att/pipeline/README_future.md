# "Coming soon near you" data (`build_future.py`)

What faster internet is funded or committed to reach a household's area, by whom, and by when.
Only sourced commitments: every item carries `source` (URL) and `source_date`. Nothing is estimated.

## Build

```
python3 pipeline/build_future.py RAW_DIR --fetch   # download what this machine can reach, then build
python3 pipeline/build_future.py RAW_DIR           # rebuild from saved files
  [--out data/future] [--loc2block DIR] [--manifests pipeline/future_sources]
```

Needs `pdftotext` (poppler) and, for BEAD location files, numpy plus `loc2block/{ST}.npz`
(arrays `loc` uint64 sorted, `block` int64 aligned: FCC location_id to 2020 census block).

## Outputs

- `data/future/{county5}.json`: one shard per county with at least one item.
  `{"asof", "items":[{kind, provider, tech, scope, status, deadline, amount_usd, source, source_date, note, n, g}]}`.
  `n` = locations in the county (null if not published). `g` = `{block15 or blockgroup12: locations}` for
  scope `location`/`block`/`block_group`.
- `data/future/index.json`: `{asof, sources:[{name,url,date}], counties:[...]}`.
- `data/future/states.json`: statewide BEAD Final Proposal totals from NTIA (allocation, BEAD cost,
  funded locations by technology, NTIA "updated" date, source PDF). Not used by `future.js`; no geography.
  Entries from `states_manual.json` (DC) also carry `locations_source`, `locations_source_date` and `note`;
  `bead_cost_usd` may be null.
- `future.js`: `goaFuture.lookup({block, county})` reads the county shard and sets `here` (the
  household's block, or block group for RDOF, is in `g`) and `locations` (in that block if `here`, else
  in the county). A missing shard means no items. Sorted: here first, then status
  (under_construction, awarded, announced, completed, defaulted), then deadline.

## Sources and manifests (`future_sources/`)

| Program | Source | Geography | Manifest | Status (2026-12-07) |
|---|---|---|---|---|
| BEAD statewide | NTIA award-recipient pages, `BEAD_FP_Overview_{ST}.pdf` (broadbandusa.ntia.gov) | state | built in | 53 of 56 states/territories from NTIA overviews (none posted for DC, PR, VI) |
| BEAD statewide, no NTIA overview | NTIA awardee page (allocation, approval) + a cited source for the location count | state | `states_manual.json` | DC (46 fixed-wireless locations); PR, VI not found |
| BEAD awards | Each state's NTIA-template Final Proposal files `fp_locations.csv` (location_id, project_id, technology), `fp_deployment_projects.csv` (project, UEI, bead_support, estimated_performance_end), `fp_subgrantees.csv` (UEI, name) | location (FCC location_id -> block) | `bead_states.json` (state BEAD page for every state) | **none saved**: no state broadband office host is reachable from the build container |
| RDOF (Auction 904) | FCC authorized-bids list and defaults | census block group | `rdof.json` | **not built**: www.fcc.gov returns 403 (Akamai) to the container |
| ReConnect, CPF | no clean area-level download reachable | - | - | skipped |
| Announced private builds | official, dated press releases naming a city/county and a year | county / city | `announced.json` | **empty**: carrier newsrooms not reachable |

Rules the build applies:
- BEAD `deadline` = the project's `estimated_performance_end` (YYYY-MM) from the state's file; null if absent.
  (BEAD requires deployment within 4 years of the subgrant; we do not compute dates the state did not publish.)
  `amount_usd` = BEAD support for the whole project (the note says so). Technology from the BDC code per location.
- RDOF `deadline` = authorization year + 6 (47 CFR 54.802(c): all required locations by the end of the
  sixth year after authorization). Block groups on the default list are `defaulted` with no deadline.
  `tech` is `other` unless `provider_tech` maps the assignee from an FCC document.

## Coverage today

Only statewide totals are built: 53 NTIA overviews plus DC from `states_manual.json` (3.79M funded locations nationally: 2.39M fiber,
0.83M LEO satellite, 0.50M fixed wireless, 0.07M cable). There are **no county shards**, so
`lookup` currently resolves `{asof, items: []}` everywhere. The code paths for BEAD location files, RDOF,
and announcements are tested against a synthetic fixture only, not real files.

Source search on 2026-12-07 is in `docs/research/infrastructure.md`. The single most useful host to allow is
`broadbandexpanded.com` (one zip of every state's NTIA-template `fp_*.csv`); otherwise the state broadband office hosts
(listed in `bead_states.json`). For RDOF, allow `www.fcc.gov` (Auction 904 page) or `broadbandmap.fcc.gov` (funding map).
The BroadbandExpanded zip holds national SUBGRANTEE/PROJECT/LOCATION tables with a `state` column: split them into
`RAW_DIR/bead/{ST}/fp_*.csv` (and cite the zip, as a compilation of the states' files, in `bead_states.json`). Then save the files under RAW_DIR as described in each manifest, flip `files_saved`, set
`source`/`source_date`, and rerun. RDOF column names are matched against the aliases in `RDOF_COLS`;
the build stops with the headers it saw if one is missing.

## Limitations

- BEAD Final Proposal data are provisional subgrantee selections approved by NTIA; awards can still change.
- Location matching depends on the FCC fabric version behind `loc2block`; locations not found are counted
  and reported by the build, not guessed.
- Statewide NTIA figures are "based upon Final Proposal submissions and subject to change" (NTIA's wording);
  their "Updated" dates run from 2025-11 to 2026-07.
