# Broadband infrastructure sources: "Coming to your area" (2026-12-07)

Goal: below-state data on funded builds (BEAD awards by location, RDOF Auction 904 by block group) for
`data/future/{county}.json`, plus a DC statewide figure (QA-05). Pipeline: `pipeline/build_future.py`,
manifests in `pipeline/future_sources/`, notes in `pipeline/README_future.md`.

## Result

| What | Built? | Count | Source (date) |
|---|---|---|---|
| BEAD statewide, NTIA overviews | yes (unchanged) | 53 states/territories, 3.79M locations | NTIA `BEAD_FP_Overview_{ST}.pdf` (updated 2025-11 to 2026-07) |
| BEAD statewide, DC | **yes (new)** | 46 locations, all fixed wireless; $100,694,786.93 allocation; BEAD cost not found | NTIA DC awardee page (fetched 2026-12-07; "Final Proposal: Approved"); location count from Benton Institute (2025-11-07), matched by the BroadbandExpanded compilation (2026-12-05) |
| BEAD statewide, PR and VI | no | - | NTIA pages still have no overview PDF (checked 2026-12-07) |
| BEAD awards by location | **no** | 0 county shards | no reachable host publishes `fp_locations.csv` |
| RDOF Auction 904 by block group | **no** | 0 | no reachable FCC host or mirror |
| Announced private builds | no | 0 | carrier newsrooms not reachable |

So `data/future/` has no county shards yet. `goaFuture.lookup({block, county})` is unchanged and still returns
`{asof, items: []}`. `states.json` now has 54 entries and `as_of` stays **2026-07-17**.

## DC (QA-05)

- NTIA, <https://broadbandusa.ntia.gov/funding-programs/broadband-equity-access-and-deployment-program/awardee/district-columbia>
  (fetched 2026-12-07): funding amount $100,694,786.93; Final Proposal "Approved"; no overview PDF; links to
  DC's Initial Proposal volumes on techtogetherdc.com.
- Benton Institute, "Nearly all BEAD Final Proposals Submitted for Review" (2025-11-07),
  <https://www.benton.org/blog/nearly-all-bead-final-proposals-submitted-review>: DC lists 46 eligible locations and
  55 community anchor institutions, all licensed fixed wireless, with all deployment funding to Constituent Services
  Worldwide PBC. Found by web search; benton.org itself is not reachable from the container.
- The BroadbandExpanded BEAD Final Proposal data, as processed in
  <https://github.com/JustinOros/got-fiber> (`data/bead/projects/DC.json`, generated 2026-12-05), has the same
  subgrantee and 46 licensed fixed-wireless BSLs. This is an independent check, not the cited source.
- Approval date 2026-03-11 and submission 2025-10-31 come from DC's own BEAD page (techtogetherdc.com/bead), seen
  only in search results. It is used as DC's `ntia_updated` because NTIA gives no date.
- Broadband Breakfast (Oct 2025) says the Initial Proposal found 109 unserved/underserved locations, and that the plan
  serves "nearly 60" schools, health and long-term-care sites. Those are earlier or different units, so they aren't used.

How it is built: `pipeline/future_sources/states_manual.json` holds entries for states with no NTIA overview, and
`build_future.py` merges them only when NTIA has no overview for that state. They carry `locations_source`,
`locations_source_date` and `note`. `page` for DC is DC's own BEAD page, so the UI's "NTIA" link (source) and the
"see …'s BEAD page" link differ. **Follow-up for app.js (not owned here):** the statewide note credits "NTIA" for the
count. For DC the count comes from `locations_source`, so it should be linked when present. `bead_cost_usd` is null for DC,
which app.js already handles. **Follow-up for tests/address.spec.js:** the QA-05 `knownBug` test can be un-fixmed
(it passes now; `tests/future.spec.js` covers the same thing).

## Reachability from the build container (2026-12-07, curl through the proxy)

| Host | Result | Why it mattered |
|---|---|---|
| broadbandusa.ntia.gov, www.ntia.gov | 200 | NTIA overviews, awardee pages, BEAD progress dashboard (all 56 FPs approved, NIST-approved, award agreements signed, per dashboard dated 2026-11-03). No location-level files. `broadbandusa.ntia.gov/node/9646` (approved FPs) answers 403 "Access denied". |
| www.fcc.gov, broadbandmap.fcc.gov | 403 | Auction 904 page, Broadband Funding Map (RDOF/ReConnect/CPF by location) |
| auctiondata.fcc.gov, docs.fcc.gov, apps.fcc.gov, data.fcc.gov, opendata.fcc.gov | no DNS | Auction 904 results, FCC Socrata |
| opendata.usac.org, data.usac.org, www.usac.org | no DNS | HUBB / RDOF deployment data |
| web.archive.org, archive.org | no DNS | Wayback copies of FCC files and state CSVs |
| catalog.data.gov, data.ntia.gov, nbam.ntia.gov | no DNS | federal catalog / NTIA map |
| broadbandexpanded.com (and broadbandportal.netlify.app) | no DNS | **best single BEAD source**: one zip of every state's NTIA-template FP tables (subgrantees, projects, locations by FCC location_id) |
| State sites: comptroller.texas.gov, cpuc.ca.gov, register.bead.cpuc.ca.gov, data.virginia.gov, services.gis.nc.gov, ncbroadband.gov, mn.gov, ors.sc.gov, broadband.georgia.gov, register.broadband.dc.gov, techtogetherdc.com, octo.dc.gov | no DNS | state FP files and portals (TX, CA, MO, MI, WI are the largest by BEAD locations) |
| services.arcgis.com, hub.arcgis.com, zenodo.org, huggingface.co, kaggle.com, dataverse.harvard.edu | no DNS | open-data mirrors |
| api.github.com, raw.githubusercontent.com, github.com (git clone) | 200 | mirrors, see below |
| www2.census.gov | 200 | not a funding source |

The web-fetch tool follows the same allowlist (techtogetherdc.com and benton.org failed DNS). Web search works and
is how the DC facts were found.

## GitHub mirrors checked

- `JustinOros/got-fiber`: builds from the BroadbandExpanded zip. It publishes only derived data: per-state project
  lists (provider, technology, BSL count) and H3 res-8/res-6 cells. There are no FCC location_ids, and the raw zip is
  in `.gitignore`. H3 cells can't be mapped to census blocks without guessing, so it isn't ingested. Used only to
  cross-check DC.
- `mconlow/fcc_rdof`: code only. It expects `all_bid_results.zip` from auctiondata.fcc.gov, which isn't in the repo.
- `AlexSimmonsFCC/RDOF_Phase_II`/`_III` (2020): pre-auction eligible areas, not winning bids. Not used.
- `bbcommons/bfm-explorer`, `ignacionunezf/IO_RDOF_Datasets`, `SarahM95/RDOF`: notebooks or unrelated, no data.
- `kirkaab-prog/AS-BEAD-Funded-Locations` (American Samoa web maps) and `Jed-GitHub-5352042/NSVRC-All-Points-Broadband`
  (Virginia, "independent dataset") were not used. Provenance is unclear, and AS/VA locations were not the priority.

## Gaps and what unblocks them

1. **BEAD by location (all states).** Allow `broadbandexpanded.com` and download
   `files/data/bead/BEAD_FP_Data_BroadbandExpanded_{YYYYMMDD}.zip` from `/funding/beadfinalproposaldata`. Split it by
   state into `RAW_DIR/bead/{ST}/fp_*.csv` and cite it in `bead_states.json`. The other route is each state broadband
   office host in `bead_states.json`, largest first: CA 270,571; TX 242,903; MO 204,366; MI 197,964; WI 175,464;
   WA 166,564; AZ 161,648; IL 142,546; PA 129,356; LA 127,108 locations. `loc2block/{ST}.npz` exists for 50 states + DC,
   but not for AS, GU, MP, PR or VI.
2. **RDOF.** Allow `www.fcc.gov` (Auction 904 authorized and default public notices) or `broadbandmap.fcc.gov`
   (Broadband Funding Map downloads, which also cover ReConnect and CPF by location).
3. **PR, VI statewide.** These need an NTIA overview, or a cited figure like DC's. Not found.
4. **DC BEAD cost.** Not found in a reachable source, so it is null.
