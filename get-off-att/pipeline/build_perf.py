"""Carrier-specific measured mobile results per county, from the FCC Broadband Data Collection (BDC).

What this is (and is not): the only carrier-specific, location-specific mobile measurements that are both
public and free to reuse at national scale today are the FCC's resolved mobile challenge, verification and
audit files. They record, per H3 hexagon (resolution 8, about 0.7 km2) and per carrier, whether on-the-ground
speed tests met the speed the carrier claims on the National Broadband Map (4G LTE 5/1 Mbps, 5G-NR 7/1 or
35/3 Mbps, outdoors standing still or in a moving vehicle). They do NOT publish the measured speeds,
latency or test counts behind each verdict, so this dataset is pass/fail counts, not speed medians. The
scouting report (docs/research/why-att/A2-measured-performance.md) explains why no public source gives
carrier medians at scale and what it would take.

Rows used (everything else in those files is not a measurement and is skipped):
  Mobile Verification / Mobile Audit - Resolved, outcome_detail
      "On-the-ground speed tests confirm availability data"        -> pass
      "On-the-ground speed tests fail to confirm availability data" -> fail
    (rows decided by "Propagation model ...", "Other information ..." or "Provider revised ..." are not
    measurements of the network and are dropped.)
  Mobile Challenge - Resolved (consumer or government speed tests that disputed the map)
      "Challenge Upheld - ..." -> the tests showed the claimed speed was not there (provider conceded or the FCC
      agreed);  "Challenge Overturned" -> the provider rebutted it.
Files are re-published every month, so rows are de-duplicated (same carrier, hexagon, technology, speed tier,
environment and verification date; challenges by challenge id, hexagon and carrier).
A hexagon is assigned to the county that contains its centre (Census cartographic county boundaries, which
use Connecticut's planning regions like the rest of the site).

Usage:
  python3 build_perf.py OUT_DIR COUNTY_SHP              # download every resolved mobile file (FCC_USERNAME, FCC_HASH_VALUE)
  python3 build_perf.py OUT_DIR COUNTY_SHP --raw DIR    # use CSVs already extracted in DIR
  python3 build_perf.py OUT_DIR COUNTY_SHP --save DIR   # download and also keep the CSVs in DIR (for spot checks)
COUNTY_SHP: cb_2023_us_county_500k.shp (https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip).
Needs h3 (pip install h3), shapely, pyshp.

Output: OUT_DIR/counties.json (format: pipeline/README_perf.md)
  {"_meta": {...},
   "50007": {"att": {"g": {"4G 5/1": [tested, failed, pass_pct_or_null, vintage, first, last]},
                     "c": [upheld, overturned, first, last]}}}
pass_pct is null when fewer than MIN_HEX hexagons were tested (see README_perf.md for why 30).
"""
import argparse, collections, csv, datetime, glob, io, json, os, sys, zipfile
import h3, shapefile, shapely
from shapely.geometry import shape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

API = "https://broadbandmap.fcc.gov/api/public/map"
CATS = ("Mobile Challenge - Resolved", "Mobile Verification - Resolved", "Mobile Audit - Resolved")
CARRIERS = {"130077": "att", "131425": "vz", "130403": "tm"}  # same provider ids as build_fcc.py
BY_NAME = {"AT&T Inc.": "att", "Verizon Communications Inc.": "vz", "T-Mobile USA, Inc.": "tm"}  # 2023 challenge files have no provider_id
TECH = {"400": "4G", "500": "5G"}
MIN_HEX = 30
PASS = "On-the-ground speed tests confirm availability data"
FAIL = "On-the-ground speed tests fail to confirm availability data"


def get(path):
    from fcc_http import fcc_open  # credentials stay on the FCC host across redirects (SEC-09)
    with fcc_open(API + path, timeout=900) as r:
        return r.read()


def download(save):
    """Yield (name, csv text) for every resolved mobile file across all challenge as-of dates."""
    dates = sorted(d["as_of_date"] for d in json.loads(get("/listAsOfDates"))["data"] if d["data_type"] == "challenge")
    n = 0
    for dt in dates:
        for f in json.loads(get(f"/downloads/listChallengeData/{dt}"))["data"]:
            if f["category"] not in CATS:
                continue
            z = zipfile.ZipFile(io.BytesIO(get(f"/downloads/downloadFile/challenge/{f['file_id']}")))
            for nm in z.namelist():
                b = z.read(nm)
                if save:
                    open(os.path.join(save, f"{f['file_id']}__{nm}"), "wb").write(b)
                n += 1
                yield nm, b.decode("utf-8-sig")
    print("FCC files", n, "from", len(dates), "challenge as-of dates", dates[0], "to", dates[-1])


def from_dir(d):
    for p in sorted(glob.glob(os.path.join(d, "*.csv"))):
        yield os.path.basename(p), open(p, encoding="utf-8-sig").read()


def tier(r):
    t = TECH.get(r["technology"], r["technology"])
    d, u = r.get("minimum_download_speed", ""), r.get("minimum_upload_speed", "")
    return f"{t} {d}/{u}" if d and u else t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out"); ap.add_argument("shp")
    ap.add_argument("--raw"); ap.add_argument("--save")
    a = ap.parse_args()
    if a.save: os.makedirs(a.save, exist_ok=True)

    tests, chals, published, files = {}, {}, set(), 0
    for name, text in (from_dir(a.raw) if a.raw else download(a.save)):
        files += 1
        for r in csv.DictReader(io.StringIO(text)):
            k = CARRIERS.get(r.get("provider_id", "")) or BY_NAME.get(r["holding_company_name"])
            if not k or r["h3_resolution"] != "8":
                continue
            if "challenge_id" in r:
                if not r["outcome"].startswith(("Challenge Upheld", "Challenge Overturned")):
                    continue
                key = (r["challenge_id"], r["h3_cell_id"], k, r["technology"])
                chals[key] = (r["h3_cell_id"], r["h3_cell_state"], k, r["outcome"].startswith("Challenge Upheld"), r["challenge_date"])
            elif r["outcome_detail"] in (PASS, FAIL):
                key = (k, r["h3_cell_id"], r["technology"], r["minimum_download_speed"], r["minimum_upload_speed"], r["environment"], r["verification_date"])
                tests[key] = (r["h3_cell_id"], r["h3_cell_state"], k, tier(r), r["outcome_detail"] == FAIL, r["data_vintage"], r["verification_date"])
                published.add(r["fcc_published_date"])
    if not files:
        sys.exit("no input files")

    # county polygons
    sr = shapefile.Reader(a.shp)
    fields = [f[0] for f in sr.fields[1:]]
    geoms, meta = [], []
    for s in sr.iterShapeRecords():
        rec = dict(zip(fields, s.record))
        geoms.append(shape(s.shape.__geo_interface__)); meta.append((rec["GEOID"], rec["STUSPS"]))
    tree = shapely.STRtree(geoms)
    hexes = sorted({v[0] for v in tests.values()} | {v[0] for v in chals.values()})
    pts = shapely.points([h3.cell_to_latlng(h)[::-1] for h in hexes])
    pi, ci = tree.query(pts, predicate="within")
    county = {hexes[p]: meta[c] for p, c in zip(pi, ci)}
    lost, wrong_state = 0, 0

    # latest map vintage per county / carrier / tier wins (a newer check of a newer filing supersedes)
    g = collections.defaultdict(lambda: collections.defaultdict(dict))
    rows = collections.defaultdict(list)
    for hx, st, k, t, failed, vint, vd in tests.values():
        if hx not in county: lost += 1; continue
        geoid, usps = county[hx]
        if usps != st: wrong_state += 1
        rows[(geoid, k, t)].append((vint, hx, failed, vd))
    for (geoid, k, t), lst in rows.items():
        vint = max(x[0] for x in lst)
        cur = {}
        for v, hx, failed, vd in lst:
            if v == vint:  # one verdict per hexagon: a fail on any date counts as a fail
                cur[hx] = (cur.get(hx, (False, vd))[0] or failed, vd)
        n = len(cur); f = sum(1 for x in cur.values() if x[0]); ds = sorted(x[1] for x in cur.values())
        pct = round(100 * (n - f) / n, 1) if n >= MIN_HEX else None
        g[geoid][k].setdefault("g", {})[t] = [n, f, pct, vint, ds[0], ds[-1]]
    crow = collections.defaultdict(list)
    for hx, st, k, upheld, cd in chals.values():
        if hx not in county: lost += 1; continue
        geoid, usps = county[hx]
        if usps != st: wrong_state += 1
        crow[(geoid, k)].append((upheld, cd))
    for (geoid, k), lst in crow.items():
        ds = sorted(x[1] for x in lst)
        g[geoid][k]["c"] = [sum(1 for x in lst if x[0]), sum(1 for x in lst if not x[0]), ds[0], ds[-1]]

    all_dates = sorted([v[6] for v in tests.values()] + [v[4] for v in chals.values()])
    res = {"_meta": {
        "source": "FCC Broadband Data Collection, resolved mobile challenge, verification and audit files",
        "source_url": "https://broadbandmap.fcc.gov/data-download/challenge-data",
        "license": "US federal government work (17 U.S.C. 105): public domain, commercial and donation-funded use allowed",
        "built": datetime.date.today().isoformat(),
        "published": max(published) if published else None,
        "period": [all_dates[0], all_dates[-1]],
        "min_hex": MIN_HEX,
        "files": files,
        "hexes_tested": len({v[0] for v in tests.values()}),
        "challenges": len(chals),
        "fields": {"g": "tier: [hexagons tested, hexagons failed, pass % (null under min_hex), map vintage checked, first verification date, last]",
                   "c": "[challenges upheld, challenges overturned, first challenge date, last]"}}}
    res.update({c: {k: dict(v) for k, v in d.items()} for c, d in sorted(g.items())})
    os.makedirs(a.out, exist_ok=True)
    p = os.path.join(a.out, "counties.json")
    json.dump(res, open(p, "w"), separators=(",", ":"), sort_keys=True)
    print(f"{len(g)} counties, {len(tests)} test verdicts, {len(chals)} challenges, "
          f"{lost} outside every county, {wrong_state} in a county of another state; {os.path.getsize(p)} bytes")


main()
