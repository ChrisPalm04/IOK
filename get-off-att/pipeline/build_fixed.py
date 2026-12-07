"""Address-level (Census block) home-internet availability from the FCC Broadband Data Collection.

Source: FCC National Broadband Map public API, "State / Location Coverage / Fixed Broadband" CSVs
(one per state per technology; every broadband serviceable location (BSL) a provider says it can
serve, with max advertised speeds), plus the "Provider Summary by Geography Type" CSV for the
satellite share of residential locations per county.

Usage:
  python3 build_fixed.py LIST_JSON SUMMARY_CSV OUT_DIR [--states 01,11] [--workers 4]
           [--scratch DIR] [--loc2block DIR] [--no-sat]
    LIST_JSON   saved response of /downloads/listAvailabilityData/2026-06-30
    SUMMARY_CSV bdc_us_provider_summary_by_geography_*.csv (from the same filing)
  Needs FCC_USERNAME and FCC_HASH_VALUE (free: broadbandmap.fcc.gov, Manage API Access).

Per state: download each file, stream it (pandas chunks), delete the zip, aggregate, then write
OUT_DIR/{county5}.json for every county (large counties as a head plus OUT_DIR/{county5}/{i}.json block
parts, shards.write_fixed; README_shards.md) and LOC2BLOCK/{ST}.npz (location_id -> block_geoid).
Then run python3 pipeline/reshard.py --version to refresh data/version.json.
Satellite per-location files are streamed but only reduced to per-county max speeds per provider
(and used for the location -> block map); they are not stored per block.

Shard format (all arrays plain JSON; see README_fixed.md):
  asof, county, files[], summary_file, tot (locations with >=1 residential terrestrial offer),
  p   [[provider_id, brand], ...]                       provider dictionary
  o   [[p_idx, tech_code, down, up, low_latency], ...]  distinct offers (block-level maxima)
  c   [[o_idx, ...], ...]   distinct offer lists ("combos"), ascending, delta-encoded, most used first
  b   block suffixes (last 10 GEOID digits) as ints, sorted, delta-encoded
  n   locations per block (aligned with b)
  k   combo index per block
  s   partial service, flat: for each block where some offer serves fewer than n locations:
      block_idx_delta (from previous such block), mask (bit q = combo position q is partial),
      then the served count for each set bit in ascending order. If mask < 0, -mask
      (position, served) pairs follow instead. Offers not listed serve all n locations.
  cp  [[p_idx, tech_code, locations_served_in_county], ...]
  sat [[provider_id, brand, tech_code(60|61), down, up, low_latency, res_share], ...]
  flags (only when non-empty) [[o_idx, provider_id, tech_code, down, up, code], ...]: offers whose filed
      speed is outside PLAUSIBLE_MAX for the technology (code "speed_implausible"). The offer in o keeps
      the FCC value; a block's provider+tech is flagged when its combo contains a listed o_idx.
"""
import argparse, collections, json, os, sys, time, urllib.request, zipfile
from fcc_http import fcc_open  # credentials stay on the FCC host across redirects (SEC-09)
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shards

import numpy as np
import pandas as pd

API = "https://broadbandmap.fcc.gov/api/public/map/downloads/downloadFile/availability/"
ASOF = "2026-06-30"
TERR = {"Cable", "Fiber to the Premises", "Copper", "Licensed Fixed Wireless",
        "Unlicensed Fixed Wireless", "LBR Fixed Wireless", "Other"}
SAT = {"GSO Satellite", "NGSO Satellite"}
TERRITORIES = {"60", "66", "69", "72", "78"}
COLS = ["provider_id", "brand_name", "location_id", "technology", "max_advertised_download_speed",
        "max_advertised_upload_speed", "low_latency", "business_residential_code", "state_usps",
        "block_geoid"]
DT = {"provider_id": np.int32, "brand_name": "category", "location_id": np.int64, "technology": np.int16,
      "max_advertised_download_speed": np.float32, "max_advertised_upload_speed": np.float32,
      "low_latency": np.int8, "business_residential_code": "category", "state_usps": "category",
      "block_geoid": np.int64}
A = None  # args, set in main / worker init

# Outlier rule (docs/audits/data-fixes.md): highest max advertised speed, down or up, that is plausible for a
# residential offer of each terrestrial technology, in Mbps. Same limits as validate.py TECH_WARN_DOWN. The
# FCC value is never changed; an offer above its technology's limit is listed in the shard's "flags" table so
# the page can mark it instead of presenting it as the speed the user will get.
PLAUSIBLE_MAX = {10: 140, 40: 2000, 50: 10000, 71: 2000, 70: 1000, 72: 1000, 0: 10000}
FLAG_SPEED = "speed_implausible"  # filed down or up above PLAUSIBLE_MAX[tech] (e.g. 800 Gbps fiber, 1 Gbps DSL)


def outlier_flags(p, o):
    """Shard "flags" rows [o_idx, provider_id, tech_code, down, up, code] for offers outside PLAUSIBLE_MAX.
    o_idx is the offer's index in o; provider_id/tech/down/up repeat the offer so a reader of goaFixed.lookup()
    results (which carry pid, tech, down, up but not o_idx) can match without decoding."""
    rows = []
    for i, (pi, tech, down, up, _ll) in enumerate(o):
        lim = PLAUSIBLE_MAX.get(tech)
        if lim is not None and ((down or 0) > lim or (up or 0) > lim):
            rows.append([i, p[pi][0], tech, down, up, FLAG_SPEED])
    return rows


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def download(fid, dest):
    for attempt in range(5):
        try:
            with fcc_open(API + str(fid), timeout=900) as r, open(dest, "wb") as f:
                while True:
                    b = r.read(1 << 20)
                    if not b:
                        break
                    f.write(b)
            zipfile.ZipFile(dest).testzip()
            return
        except Exception as e:  # noqa
            log("retry", fid, e)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("download failed %s" % fid)


def chunks(entry):
    """Yield DataFrame chunks of one FCC file; zip is deleted afterwards."""
    path = os.path.join(A.scratch, "%s.zip" % entry["file_id"])
    download(entry["file_id"], path)
    try:
        z = zipfile.ZipFile(path)
        name = [n for n in z.namelist() if n.endswith(".csv")][0]
        with z.open(name) as fh:
            for df in pd.read_csv(fh, usecols=COLS, dtype=DT, chunksize=4_000_000):
                yield df
    finally:
        os.remove(path)


def num(x):
    x = float(x)
    return int(x) if x == int(x) else round(x, 3)


def process_state(job):
    st_fips, entries, sat_share = job
    t0 = time.time()
    usps = None
    parts = collections.defaultdict(list)
    maplocs, mapblocks = [], []
    brand_ct = collections.Counter()
    satagg = []
    files = []
    nrows = 0
    for e in entries:
        is_sat = e["technology_code_desc"] in SAT
        if is_sat and A.no_sat:
            continue
        files.append(e["file_name"])
        for df in chunks(e):
            nrows += len(df)
            if usps is None and len(df):
                usps = str(df["state_usps"].iloc[0])
            # location -> block map: every row, every technology, all business codes
            lu, li = np.unique(df["location_id"].to_numpy(), return_index=True)
            maplocs.append(lu)
            mapblocks.append(df["block_geoid"].to_numpy()[li])
            rx = df["business_residential_code"].astype(str).isin(["R", "X"]).to_numpy()
            d = df[rx]
            g = d.groupby(["provider_id", "brand_name"], observed=True).size()
            for (pid, br), c in g.items():
                brand_ct[(int(pid), str(br))] += int(c)
            if is_sat:
                s = pd.DataFrame({"county": (d["block_geoid"].to_numpy() // 10**10).astype(np.int32),
                                  "pid": d["provider_id"].to_numpy(), "tech": d["technology"].to_numpy(),
                                  "down": d["max_advertised_download_speed"].to_numpy(),
                                  "up": d["max_advertised_upload_speed"].to_numpy(),
                                  "ll": d["low_latency"].to_numpy()})
                satagg.append(s.groupby(["county", "pid", "tech"]).max().reset_index())
            else:
                parts["loc"].append(d["location_id"].to_numpy())
                parts["block"].append(d["block_geoid"].to_numpy())
                parts["pid"].append(d["provider_id"].to_numpy())
                parts["tech"].append(d["technology"].to_numpy())
                parts["down"].append(d["max_advertised_download_speed"].to_numpy())
                parts["up"].append(d["max_advertised_upload_speed"].to_numpy())
                parts["ll"].append(d["low_latency"].to_numpy())
            del df, d
    if usps is None:
        usps = st_fips

    # ---- location -> block map
    loc = np.concatenate(maplocs) if maplocs else np.zeros(0, np.int64)
    blk = np.concatenate(mapblocks) if mapblocks else np.zeros(0, np.int64)
    del maplocs, mapblocks
    u, i = np.unique(loc, return_index=True)
    os.makedirs(A.loc2block, exist_ok=True)
    tmp = os.path.join(A.loc2block, ".%s.tmp.npz" % usps)
    np.savez(tmp, loc=u.astype(np.uint64), block=blk[i].astype(np.int64))
    os.replace(tmp, os.path.join(A.loc2block, "%s.npz" % usps))
    n_map = len(u)
    del loc, blk, u, i

    brand = {}
    for (pid, br), c in sorted(brand_ct.items(), key=lambda kv: -kv[1]):
        brand.setdefault(pid, br)

    # ---- terrestrial aggregation
    T = {k: np.concatenate(v) for k, v in parts.items()} if parts else None
    del parts
    county_out = collections.defaultdict(dict)
    if T is not None and len(T["loc"]):
        ub, bi = np.unique(T["block"], return_inverse=True)
        up_, pi = np.unique(T["pid"], return_inverse=True)
        ut, ti = np.unique(T["tech"], return_inverse=True)
        key = (bi.astype(np.int64) * len(up_) + pi) * len(ut) + ti
        df = pd.DataFrame({"k": key, "down": T["down"], "up": T["up"], "ll": T["ll"]})
        agg = df.groupby("k", sort=True).max()
        del df
        served = pd.DataFrame({"k": key, "l": T["loc"]}).drop_duplicates().groupby("k", sort=True).size()
        assert (served.index == agg.index).all()
        # locations per block (a location sits in one block)
        lu, li = np.unique(T["loc"], return_index=True)
        nloc = np.bincount(bi[li], minlength=len(ub))
        del T, key, lu, li, bi, pi, ti
        K = agg.index.to_numpy()
        g_t = K % len(ut); K2 = K // len(ut)
        g_p = K2 % len(up_); g_b = K2 // len(up_)
        g_down = agg["down"].to_numpy(); g_up = agg["up"].to_numpy(); g_ll = agg["ll"].to_numpy()
        g_srv = served.to_numpy()
        g_pid = up_[g_p]; g_tech = ut[g_t]
        blocks_full = ub
        county_of_block = (ub // 10**10)
        # group rows by county (rows sorted by block index, blocks sorted -> counties contiguous)
        g_cty = county_of_block[g_b]
        bounds = np.flatnonzero(np.diff(g_cty)) + 1
        starts = np.concatenate([[0], bounds]); ends = np.concatenate([bounds, [len(g_cty)]])
        for s0, e0 in zip(starts, ends):
            cty = int(g_cty[s0])
            county_out[cty] = dict(b=g_b[s0:e0], pid=g_pid[s0:e0], tech=g_tech[s0:e0], down=g_down[s0:e0],
                                   up=g_up[s0:e0], ll=g_ll[s0:e0], srv=g_srv[s0:e0])
    else:
        blocks_full = np.zeros(0, np.int64); nloc = np.zeros(0, np.int64)

    # ---- satellite: per county per (pid, tech) max speeds
    satmax = {}
    if satagg:
        s = pd.concat(satagg).groupby(["county", "pid", "tech"]).max().reset_index()
        for r in s.itertuples(index=False):
            satmax.setdefault(int(r.county), []).append((int(r.pid), int(r.tech), num(r.down), num(r.up), int(r.ll)))

    counties = set(county_out) | {c for c in sat_share if c // 1000 == int(st_fips)}
    summary = {}
    total_bytes = 0
    for cty in sorted(counties):
        c5 = "%05d" % cty
        sh = encode_county(c5, county_out.get(cty), blocks_full, nloc, brand, satmax.get(cty, []),
                           sat_share.get(cty, {}), files)
        total_bytes += shards.write_fixed(sh, A.out)[1]
        summary[c5] = {"tot": sh["tot"], "cp": [[sh["p"][p][0], t, n] for p, t, n in sh["cp"]], "nb": len(sh["n"])}
    with open(os.path.join(A.scratch, "summary_%s.json" % usps), "w") as f:
        json.dump(summary, f)
    log("done", usps, "rows", nrows, "blocks", len(blocks_full), "locs", int(nloc.sum()), "map", n_map,
        "counties", len(counties), "MB", round(total_bytes / 1e6, 2), "s", round(time.time() - t0))
    return usps, nrows, len(blocks_full), int(nloc.sum()), total_bytes


def encode_county(c5, g, blocks_full, nloc, brand, satmax, satshare, files):
    out = {"asof": ASOF, "county": c5, "files": files, "summary_file": A.summary_name,
           "note": "locations = FCC broadband serviceable locations with at least one residential "
                   "(R or X) terrestrial offer; satellite-only locations are not counted",
           "tot": 0, "p": [], "o": [], "c": [], "b": [], "n": [], "k": [], "s": [], "cp": [], "sat": []}
    pidx = {}

    def P(pid):
        if pid not in pidx:
            pidx[pid] = len(out["p"])
            out["p"].append([str(pid), brand.get(pid, "")])
        return pidx[pid]

    if g is not None:
        rows = sorted(zip(g["pid"].tolist(), g["tech"].tolist(), g["down"].tolist(), g["up"].tolist(),
                          g["ll"].tolist()), key=lambda r: (r[0], r[1], r[2], r[3], r[4]))
        for pid in sorted({r[0] for r in rows}):
            P(pid)
        oidx = {}
        for r in rows:
            o = (pidx[r[0]], int(r[1]), num(r[2]), num(r[3]), int(r[4]))
            if o not in oidx:
                oidx[o] = len(out["o"])
                out["o"].append(list(o))
        comb = {}
        cp = collections.Counter()
        b_arr = g["b"]
        bnd = np.flatnonzero(np.diff(b_arr)) + 1
        st = np.concatenate([[0], bnd]); en = np.concatenate([bnd, [len(b_arr)]])
        pid_l = g["pid"].tolist(); tech_l = g["tech"].tolist(); down_l = g["down"].tolist()
        up_l = g["up"].tolist(); ll_l = g["ll"].tolist(); srv_l = g["srv"].tolist()
        prev_suffix = 0; prev_exc = 0
        for bi_, (a, z) in enumerate(zip(st.tolist(), en.tolist())):
            b = int(b_arr[a])
            n = int(nloc[b])
            items = sorted((oidx[(pidx[pid_l[j]], int(tech_l[j]), num(down_l[j]), num(up_l[j]), int(ll_l[j]))],
                            int(srv_l[j])) for j in range(a, z))
            combo = tuple(o for o, _ in items)
            if combo not in comb:
                comb[combo] = len(out["c"])
                out["c"].append(list(combo))
            suffix = int(blocks_full[b] % 10**10)
            out["b"].append(suffix - prev_suffix); prev_suffix = suffix
            out["n"].append(n)
            out["k"].append(comb[combo])
            exc = [(pos, sv) for pos, (o, sv) in enumerate(items) if sv != n]
            if exc:
                out["s"].append(bi_ - prev_exc); prev_exc = bi_
                if exc[-1][0] < 52:  # bitmask of combo positions, then served counts in position order
                    out["s"].append(sum(1 << q for q, _ in exc))
                    out["s"].extend(sv for _, sv in exc)
                else:  # very long combo: -count, then (position, served) pairs
                    out["s"].append(-len(exc))
                    for q, sv in exc:
                        out["s"].extend([q, sv])
            for o, sv in items:
                ov = out["o"][o]
                cp[(ov[0], ov[1])] += sv
            out["tot"] += n
        out["cp"] = [[p, t, v] for (p, t), v in sorted(cp.items(), key=lambda kv: -kv[1])]
        # renumber combos by frequency so common ones get short indices
        freq = collections.Counter(out["k"])
        order = sorted(range(len(out["c"])), key=lambda i: (-freq[i], i))
        remap = {old: new for new, old in enumerate(order)}
        out["c"] = [[c[0]] + [c[j] - c[j - 1] for j in range(1, len(c))] if c else []
                    for c in (out["c"][i] for i in order)]  # ascending offer indices, delta-encoded
        out["k"] = [remap[i] for i in out["k"]]
    # satellite: providers in the FCC county summary; speeds from the per-location satellite files
    sm = collections.defaultdict(list)
    for pid, tech, d, u, ll in satmax:
        sm[pid].append((tech, d, u, ll))
    for pid, share in sorted(satshare.items(), key=lambda kv: -kv[1]):
        techs = sm.get(pid) or [(A.sat_tech.get(pid, 60), None, None, None)]
        for tech, d, u, ll in sorted(techs):
            out["sat"].append([str(pid), brand.get(pid) or A.sat_names.get(pid, ""), tech, d, u, ll, share])
    flags = outlier_flags(out["p"], out["o"])
    if flags:  # only in shards that have flagged offers; readers use (raw.flags || [])
        out["flags"] = flags
        log("flagged", c5, len(flags), "offers above the plausible speed for their technology")
    return out


def init(a):
    global A
    A = a


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("list_json"); ap.add_argument("summary_csv"); ap.add_argument("out")
    ap.add_argument("--states", default="")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--big-workers", type=int, default=2)
    ap.add_argument("--scratch", default="/tmp/claude-0/s/565997543250/scratchpad/fixed")
    ap.add_argument("--loc2block", default="/tmp/claude-0/s/565997543250/scratchpad/shared/loc2block")
    ap.add_argument("--no-sat", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True); os.makedirs(a.scratch, exist_ok=True)
    data = json.load(open(a.list_json))["data"]
    ent = [x for x in data if x.get("category") == "State" and x.get("subcategory") == "Location Coverage"
           and x.get("technology_type") == "Fixed Broadband" and x["state_fips"] not in TERRITORIES
           and x["technology_code_desc"] in TERR | SAT]
    sat_ent = [x for x in data if x.get("category") == "Provider" and x.get("technology_code_desc") in SAT]
    a.sat_tech = {int(x["provider_id"]): int(x["technology_code"]) for x in sat_ent}
    a.sat_names = {int(x["provider_id"]): x["provider_name"] for x in sat_ent}
    a.summary_name = os.path.basename(a.summary_csv)
    # satellite share of residential locations per county (FCC Provider Summary by Geography Type)
    share = collections.defaultdict(dict)
    sdf = pd.read_csv(a.summary_csv, dtype={"geography_id": str, "provider_id": np.int64})
    sdf = sdf[(sdf.geography_type == "County") & (sdf.data_type == "Fixed Broadband")
              & sdf.provider_id.isin(list(a.sat_tech)) & (sdf.res_st_pct > 0)]
    for r in sdf.itertuples(index=False):
        share[int(r.geography_id)][int(r.provider_id)] = float(r.res_st_pct)
    by_state = collections.defaultdict(list)
    for x in ent:
        by_state[x["state_fips"]].append(x)
    states = sorted(by_state)
    if a.states:
        states = [s for s in states if s in a.states.split(",")]
    size = {s: sum(int(x["record_count"]) for x in by_state[s] if x["technology_code_desc"] in TERR) for s in states}
    states.sort(key=lambda s: -size[s])
    jobs = [(s, sorted(by_state[s], key=lambda x: x["file_name"]),
             {c: v for c, v in share.items() if c // 1000 == int(s)}) for s in states]
    # memory: ~70 bytes per terrestrial row at peak (California ~7 GB), so run the largest alone
    huge = [j for j in jobs if size[j[0]] > 30_000_000]
    big = [j for j in jobs if 12_000_000 < size[j[0]] <= 30_000_000]
    small = [j for j in jobs if size[j[0]] <= 12_000_000]
    res = []
    for js, w in ((huge, 1), (big, a.big_workers), (small, a.workers)):
        if not js:
            continue
        with Pool(w, initializer=init, initargs=(a,), maxtasksperchild=1) as pool:
            for r in pool.imap_unordered(process_state, js):
                res.append(r)
    tot = sum(r[4] for r in res)
    log("ALL states", len(res), "rows", sum(r[1] for r in res), "blocks", sum(r[2] for r in res),
        "locations", sum(r[3] for r in res), "MB", round(tot / 1e6, 1))


if __name__ == "__main__":
    main()
