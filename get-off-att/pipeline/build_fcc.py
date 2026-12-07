"""County carrier coverage from the FCC National Broadband Map (Broadband Data Collection).

Source: the FCC's "Provider Summary by Geography Type" file, built from the mobile coverage
every carrier must file with the FCC twice a year. For mobile broadband it gives, per provider
and county, the share of land area covered by 4G LTE or better:
  res_st_pct  outdoors, standing still (5/1 Mbps LTE, 7/1 or 35/3 5G as filed)
  bus_iv_pct  in a moving vehicle
(The column names are shared with the fixed-broadband rows, where they mean residential and
business locations. For mobile rows the FCC's data dictionary defines them as above, and they add
up to each carrier's national 4G LTE area in the Mobile Broadband Provider Summary file.)

Usage:
  python3 build_fcc.py OUT_DIR                 # download the latest filing (needs FCC_USERNAME, FCC_HASH_VALUE)
  python3 build_fcc.py OUT_DIR summary.csv AS_OF   # use a CSV you already have, AS_OF like 2026-06-30
FCC API tokens are free: broadbandmap.fcc.gov, sign in, Manage API Access.

Output: OUT_DIR/counties.json
  {"_asof": "2026-06-30", "_file": "...", "_nat": {"att": [st, iv], ...},
   "01089": {"att": [90.3, 70.7], "vz": [96.3, 63.1], "tm": [86.4, 56.3]}, ...}
Values are percent of county land area. A carrier the FCC lists nothing for in a county gets 0,
because providers file every place they claim coverage.

Connecticut: the FCC still reports CT by its eight former counties, while Census maps (and this
site) use the nine planning regions that replaced them in 2022. Towns nest in both, so
ct_regions.json (built from the Census 2020 and 2023 county subdivision gazetteers) gives each
region's land by former county. A region's value is the land-weighted mean of its former counties'
values. Every region is flagged "e": 1 (estimate): even a region inside a single former county gets
that whole county's value, which covers more land than the region (audit DV-02).
"""
import csv, io, json, os, sys, urllib.request, zipfile
from fcc_http import fcc_open  # credentials stay on the FCC host across redirects (SEC-09)

API = "https://broadbandmap.fcc.gov/api/public/map"
CARRIERS = {"130077": "att", "131425": "vz", "130403": "tm"}  # AT&T Inc., Verizon Communications Inc., T-Mobile USA, Inc.


def get(path):
    with fcc_open(API + path, timeout=600) as r:
        return r.read()


def download_latest():
    dates = [d["as_of_date"] for d in json.loads(get("/listAsOfDates"))["data"] if d["data_type"] == "availability"]
    for as_of in sorted(dates, reverse=True):
        files = json.loads(get(f"/downloads/listAvailabilityData/{as_of}"))["data"]
        hit = [f for f in files if f["category"] == "Summary" and f["subcategory"] == "Provider Summary by Geography Type"]
        if hit:
            f = hit[0]
            print("FCC file", f["file_name"], "as of", as_of)
            z = zipfile.ZipFile(io.BytesIO(get(f"/downloads/downloadFile/availability/{f['file_id']}")))
            return z.read(z.namelist()[0]).decode("utf-8"), as_of, f["file_name"]
    sys.exit("No Provider Summary by Geography Type file found")


def main():
    out = sys.argv[1]
    if len(sys.argv) > 3:
        text, as_of, name = open(sys.argv[2], encoding="utf-8").read(), sys.argv[3], os.path.basename(sys.argv[2])
    else:
        text, as_of, name = download_latest()

    res = {"_asof": as_of, "_file": name, "_nat": {}}
    counties = set()
    for r in csv.DictReader(io.StringIO(text)):
        if r["data_type"] != "Mobile Broadband":
            continue
        g, k = r["geography_type"], CARRIERS.get(r["provider_id"])
        if g == "County":
            counties.add(r["geography_id"])
        if not k:
            continue
        v = [round(float(r["res_st_pct"]) * 100, 1), round(float(r["bus_iv_pct"]) * 100, 1)]
        if g == "County":
            res.setdefault(r["geography_id"], {})[k] = v
        elif g == "National":
            res["_nat"][k] = v
    for c in counties:
        d = res.setdefault(c, {})
        for k in CARRIERS.values():
            d.setdefault(k, [0.0, 0.0])
    xw = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ct_regions.json")))
    for region, parts in xw.items():
        if all(c in res for c in parts):
            res[region] = {k: [round(sum(w * res[c][k][i] for c, w in parts.items()), 1) for i in (0, 1)] for k in CARRIERS.values()}
            res[region]["e"] = 1  # always an estimate, even when one former county holds the whole region (DV-02)
    for c in {c for parts in xw.values() for c in parts}:
        res.pop(c, None)
    if len(res["_nat"]) != 3 or len(counties) < 3000:
        sys.exit(f"Unexpected file: {len(counties)} counties, national rows {res['_nat']}")

    os.makedirs(out, exist_ok=True)
    json.dump(res, open(os.path.join(out, "counties.json"), "w"), separators=(",", ":"), sort_keys=True)
    print(len(counties), "counties; national outdoor/in-car %:", res["_nat"])


main()
