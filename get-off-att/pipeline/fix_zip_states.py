"""Re-point ZIPs in data/zip2county.json that were assigned to a county across a state line.

The base ZIP -> county build picked the county holding the largest land share of each ZCTA. For border
ZCTAs that is sometimes a mostly empty part in the neighbouring state (72338 Frenchmans Bayou AR had been
sent to Tipton County TN). This pass uses the Census 2010 ZCTA-to-county relationship file, which has
population per ZCTA-county part (POPPT; the 2020 file has land area only):

  for every ZIP whose mapped county is in a different state from the ZCTA part with the most people,
  move it to the most-populous ZCTA part inside the ZIP's own USPS state (the majority state of its
  3-digit prefix in zip2county.json); if that is the county it already has, leave it.

Usage (from get-off-att/): python3 pipeline/fix_zip_states.py zcta_county_rel_10.txt
Source: https://www2.census.gov/geo/docs/maps-data/data/rel/zcta_county_rel_10.txt
Connecticut ZIPs are not touched (fix_ct_zips.mjs maps them to planning regions).
"""
import collections, csv, json, sys

FN = "data/zip2county.json"


def main():
    zips = json.load(open(FN))
    parts = collections.defaultdict(list)
    with open(sys.argv[1], newline="") as f:
        for r in csv.DictReader(f):
            parts[r["ZCTA5"]].append((int(r["POPPT"]), r["GEOID"]))
    prefix_state = {}
    by_prefix = collections.defaultdict(collections.Counter)
    for z, c in zips.items():
        by_prefix[z[:3]][c[:2]] += 1
    for p, cnt in by_prefix.items():
        prefix_state[p] = cnt.most_common(1)[0][0]
    moved = []
    for z, c in sorted(zips.items()):
        p = sorted(parts.get(z, []), reverse=True)
        if not p or p[0][0] == 0 or p[0][1][:2] == c[:2] or c.startswith("09"):
            continue
        home = [x for x in p if x[1][:2] == prefix_state[z[:3]]]
        if home and home[0][1] != c:
            zips[z] = home[0][1]
            moved.append(f"{z}: {c} -> {home[0][1]}")
    with open(FN, "w") as f:
        f.write(json.dumps(zips, separators=(",", ":")))
    print(len(moved), "ZIPs moved:", "; ".join(moved) or "none")


if __name__ == "__main__":
    main()
