"""Coming soon near you": funded or committed broadband buildouts, by county shard.

Usage:
  python3 build_future.py RAW_DIR --fetch     # download the sources this machine can reach into RAW_DIR, then build
  python3 build_future.py RAW_DIR             # build from files already saved in RAW_DIR
  options: --out DIR (default ../data/future)  --loc2block DIR (per-state {ST}.npz, arrays loc/block)
           --manifests DIR (default future_sources/)

Everything comes from files saved in RAW_DIR, so a build is reproducible. Manifests in
future_sources/ say where each file came from and when it was published.

Sources (see README_future.md for coverage):
  1. BEAD, NTIA state overviews: broadbandusa.ntia.gov award-recipient pages and the
     BEAD_FP_Overview_{ST}.pdf each links to. Statewide totals only (no geography), written to
     OUT/states.json. Never put into county shards. States without an NTIA overview (DC) come from
     future_sources/states_manual.json (each with its own sources).
  2. BEAD, state Final Proposal data in NTIA's template (fp_locations.csv, fp_deployment_projects.csv,
     fp_subgrantees.csv; NTIA Final Proposal Eligible Entity Guidance v2.1, tables 3-5). Save them as
     RAW_DIR/bead/{ST}/fp_*.csv and describe them in future_sources/bead_states.json. Locations are by
     FCC location_id, mapped to census blocks with loc2block/{ST}.npz. scope "location".
  3. RDOF (FCC Auction 904) authorized bids, by census block group: RAW_DIR/rdof/authorized.csv
     (+ optional defaults.csv), described in future_sources/rdof.json. scope "block_group".
  4. Announced private buildouts: future_sources/announced.json, one entry per named city/county and
     year from a dated, official announcement. scope "county" or "city".

Output: OUT/{county5}.json for counties with at least one item, OUT/index.json, OUT/states.json.
Shard: {"asof": "YYYY-MM-DD", "items": [{
   "kind", "provider", "tech", "scope", "status", "deadline", "amount_usd", "source", "source_date", "note",
   "n": <locations in this county or null>,
   "g": {"<block15 or blockgroup12>": <locations>}   # only for scope location/block/block_group
 }]}
future.js turns that into the per-household answer.
"""
import csv, datetime, glob, io, json, os, re, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
MAN = os.path.join(HERE, "future_sources")
NTIA = "https://broadbandusa.ntia.gov"
AWARDEES = NTIA + "/funding-programs/broadband-equity-access-and-deployment-bead-program/award-recipients"

FIPS = {"AL": "01", "AK": "02", "AZ": "04", "AR": "05", "CA": "06", "CO": "08", "CT": "09", "DE": "10", "DC": "11", "FL": "12",
        "GA": "13", "HI": "15", "ID": "16", "IL": "17", "IN": "18", "IA": "19", "KS": "20", "KY": "21", "LA": "22", "ME": "23",
        "MD": "24", "MA": "25", "MI": "26", "MN": "27", "MS": "28", "MO": "29", "MT": "30", "NE": "31", "NV": "32", "NH": "33",
        "NJ": "34", "NM": "35", "NY": "36", "NC": "37", "ND": "38", "OH": "39", "OK": "40", "OR": "41", "PA": "42", "RI": "44",
        "SC": "45", "SD": "46", "TN": "47", "TX": "48", "UT": "49", "VT": "50", "VA": "51", "WA": "53", "WV": "54", "WI": "55",
        "WY": "56", "AS": "60", "GU": "66", "MP": "69", "PR": "72", "VI": "78"}

# FCC BDC technology codes (used by the BEAD fp_locations.csv template)
TECH = {"0": "other", "10": "other", "40": "cable", "50": "fiber", "60": "satellite", "61": "satellite",
        "70": "fixed_wireless", "71": "fixed_wireless", "72": "fixed_wireless"}
TECH_WORD = {"fiber": "fiber", "cable": "cable", "satellite": "satellite", "fixed_wireless": "fixed wireless", "other": "funded"}
KINDS = {"BEAD", "RDOF", "ReConnect", "CPF", "state_grant", "announced"}
TECHS = {"fiber", "fixed_wireless", "satellite", "cable", "other"}
STATUSES = {"awarded", "under_construction", "completed", "defaulted", "announced"}
SCOPES = {"location", "block", "block_group", "county", "city"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "goa-future-pipeline/1.0"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def load(name, default):
    p = os.path.join(MAN, name)
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else default


def check_date(d):
    datetime.date.fromisoformat(d)
    return d


# ---------------------------------------------------------------- 1. NTIA statewide overviews

def fetch_ntia(raw):
    d = os.path.join(raw, "ntia")
    os.makedirs(os.path.join(d, "awardee"), exist_ok=True)
    page = get(AWARDEES).decode("utf-8")
    open(os.path.join(d, "award-recipients.html"), "w", encoding="utf-8").write(page)
    for slug in sorted(set(re.findall(r'href="/funding-programs/broadband-equity-access-and-deployment-program/awardee/([a-z-]+)"', page))):
        url = NTIA + "/funding-programs/broadband-equity-access-and-deployment-program/awardee/" + slug
        html = get(url).decode("utf-8")
        open(os.path.join(d, "awardee", slug + ".html"), "w", encoding="utf-8").write(html)
        for p in sorted(set(re.findall(r'href="(/sites/default/files/[^"]*BEAD_FP_Overview_[^"]*\.pdf)"', html))):
            out = os.path.join(d, os.path.basename(p))
            if not os.path.exists(out):
                open(out, "wb").write(get(NTIA + p))
        print("NTIA", slug)


def pdf_text(path):
    return subprocess.run(["pdftotext", "-raw", path, "-"], capture_output=True, check=True, text=True).stdout


def tech_label(label):
    l = label.lower()
    if "fiber-to" in l or "fiber to" in l:
        return "fiber"
    if "satellite" in l:
        return "satellite"
    if "wireless" in l:
        return "fixed_wireless"
    if "coax" in l or "cable" in l:
        return "cable"
    return "other"


def parse_overview(path):
    t = pdf_text(path)
    money = lambda k: int(re.search(k + r":\s*\$\s*([\d,]+)", t).group(1).replace(",", ""))
    upd = re.search(r"Updated\s+(\d+)/(\d+)/(\d{4})", t)
    out = {"allocation_usd": money("Total Allocation"), "bead_cost_usd": money("Total Deployment Cost"),
           "locations": int(re.search(r"Eligible Broadband\s+Serviceable\s+Locations:\s*([\d,]+)", t).group(1).replace(",", "")),
           "ntia_updated": "%s-%02d-%02d" % (upd.group(3), int(upd.group(1)), int(upd.group(2))) if upd else None,
           "tech": {}}
    m = re.search(r"% of\s+Locations\s+(.*?)All Technologies\s+([\d,]+)", t, re.S)
    for label, n in re.findall(r"(.*?)\s+([\d,]+)\s+[\d.]+%", m.group(1), re.S):
        k = tech_label(label)
        out["tech"][k] = out["tech"].get(k, 0) + int(n.replace(",", ""))
    assert sum(out["tech"].values()) == int(m.group(2).replace(",", "")), path
    return out


def build_states(raw):
    d = os.path.join(raw, "ntia")
    states = {}
    for f in sorted(glob.glob(os.path.join(d, "awardee", "*.html"))):
        html = open(f, encoding="utf-8").read()
        name = re.search(r"State\(s\):\s*(?:<[^>]+>\s*)*([^<]+)", html)
        pdfs = re.findall(r'href="(/sites/default/files/[^"]*BEAD_FP_Overview_([A-Z]{2})[^"]*\.pdf)"', html)
        if not pdfs:
            continue
        p, st = pdfs[0]
        info = parse_overview(os.path.join(d, os.path.basename(p)))
        info.update({"name": name.group(1).strip() if name else st, "source": NTIA + p,
                     "page": NTIA + "/funding-programs/broadband-equity-access-and-deployment-program/awardee/" + os.path.basename(f)[:-5]})
        states[st] = info
    return states


# ---------------------------------------------------------------- 2. BEAD state Final Proposal files

class Loc2Block:
    def __init__(self, d):
        self.d, self.cache = d, {}

    def lookup(self, st, ids):
        import numpy as np
        if st not in self.cache:
            p = os.path.join(self.d, st + ".npz")
            if not os.path.exists(p):
                sys.exit(f"missing {p}: need location_id -> block for {st}")
            z = np.load(p)
            self.cache[st] = (z["loc"], z["block"])
        loc, block = self.cache[st]
        ids = np.asarray(ids, dtype=np.uint64)
        i = np.searchsorted(loc, ids)
        i[i >= len(loc)] = 0
        ok = loc[i] == ids
        return ["%015d" % b if k else None for b, k in zip(block[i].tolist(), ok.tolist())]


def rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            yield {(k or "").strip().lower().replace(" ", "_"): (v or "").strip() for k, v in r.items()}


def bead_state(raw, st, cfg, l2b, add):
    d = os.path.join(raw, "bead", st)
    subs = {r["uei"]: r for r in rows(os.path.join(d, "fp_subgrantees.csv"))}
    projects = {r["project_id"]: r for r in rows(os.path.join(d, "fp_deployment_projects.csv"))}
    locs = [r for r in rows(os.path.join(d, "fp_locations.csv")) if r.get("location_id")]
    blocks = l2b.lookup(st, [int(r["location_id"]) for r in locs])
    groups, missing = {}, 0
    for r, b in zip(locs, blocks):
        if b is None:
            missing += 1
            continue
        key = (r["project_id"], TECH.get(r.get("technology", ""), "other"))
        g = groups.setdefault(key, {})
        g[b] = g.get(b, 0) + 1
    print(f"BEAD {st}: {len(locs)} locations, {missing} not in the location fabric file")
    for (pid, tech), blk in groups.items():
        p = projects.get(pid, {})
        s = subs.get(p.get("uei", ""), {})
        provider = cfg.get("provider_names", {}).get(p.get("uei", "")) or s.get("uei_name") or p.get("uei") or "Unknown provider"
        end = p.get("estimated_performance_end", "")[:7] or None
        total = sum(blk.values())
        amount = float(p["bead_support"]) if p.get("bead_support") else None
        note = f"{st} BEAD project {pid}: {total:,} {TECH_WORD[tech]} location{'s' if total != 1 else ''} statewide"
        if amount is not None:
            note += "; the amount is BEAD funding for the whole project"
        add(blk, {"kind": "BEAD", "provider": provider, "tech": tech, "scope": "location",
                  "status": cfg.get("status", "awarded"), "deadline": end, "amount_usd": amount,
                  "source": cfg["source"], "source_date": check_date(cfg["source_date"]), "note": note + "."})


# ---------------------------------------------------------------- 3. RDOF

RDOF_COLS = {  # accepted header spellings, lower-cased with spaces as underscores
    "cbg": ["cbg", "census_block_group", "cbg_id", "block_group"],
    "provider": ["assignee", "applicant", "bidder", "winning_bidder", "company"],
    "locations": ["locations", "number_of_locations", "location_count"],
    "support": ["support", "implied_support", "authorized_support", "total_support"],
    "authorized": ["authorized_date", "authorization_date", "date_authorized"],
}


def col(r, name):
    for k in RDOF_COLS[name]:
        if k in r:
            return r[k]
    sys.exit(f"RDOF file: no column for {name} (tried {RDOF_COLS[name]}); headers: {list(r)}")


def rdof(raw, cfg, add):
    defaults = set()
    dp = os.path.join(raw, "rdof", "defaults.csv")
    if os.path.exists(dp):
        defaults = {col(r, "cbg").zfill(12) for r in rows(dp)}
    for r in rows(os.path.join(raw, "rdof", "authorized.csv")):
        cbg = col(r, "cbg").zfill(12)
        n = int(float(col(r, "locations") or 0))
        auth = col(r, "authorized")[:10]
        # 47 CFR 54.802(c): 100% of required locations by the end of the sixth year after authorization
        deadline = str(int(auth[:4]) + 6) if auth else None
        provider = col(r, "provider")
        add({cbg: n}, {"kind": "RDOF", "provider": cfg.get("provider_names", {}).get(provider, provider),
                       "tech": cfg.get("provider_tech", {}).get(provider, "other"), "scope": "block_group",
                       "status": "defaulted" if cbg in defaults else "awarded",
                       "deadline": None if cbg in defaults else deadline,
                       "amount_usd": float(col(r, "support") or 0) or None,
                       "source": cfg["source"], "source_date": check_date(cfg["source_date"]),
                       "note": "Federal RDOF support for this block group; build-out due by the end of the sixth year after authorization."
                       if cbg not in defaults else "The winning bidder defaulted on this block group, so this RDOF build will not happen."})


# ---------------------------------------------------------------- build

def main():
    args = sys.argv[1:]
    raw = args[0]
    out = os.path.join(HERE, "..", "data", "future")
    l2b_dir = "/tmp/claude-0/s/565997543250/scratchpad/shared/loc2block"
    if "--out" in args:
        out = args[args.index("--out") + 1]
    if "--loc2block" in args:
        l2b_dir = args[args.index("--loc2block") + 1]
    if "--manifests" in args:  # for testing against other manifests
        global MAN
        MAN = args[args.index("--manifests") + 1]
    if "--fetch" in args:
        fetch_ntia(raw)

    sources, shards = [], {}

    def add(geo, item):
        """geo: {block15|bg12: locations} for fine scopes, or {county5: locations or None} for county/city."""
        assert item["kind"] in KINDS and item["tech"] in TECHS and item["status"] in STATUSES and item["scope"] in SCOPES, item
        fine = item["scope"] in ("location", "block", "block_group")
        by_county = {}
        for g, n in geo.items():
            by_county.setdefault(g[:5], {})[g] = n
        for c, gs in by_county.items():
            it = dict(item)
            if fine:
                it["g"] = gs
                it["n"] = sum(gs.values())
            else:
                it["n"] = gs[c]
            shards.setdefault(c, []).append(it)

    states = build_states(raw)
    # States with no NTIA overview PDF (DC): sourced entries from future_sources/states_manual.json
    for st, v in load("states_manual.json", {}).get("states", {}).items():
        if st not in states:
            check_date(v["ntia_updated"])
            assert v.get("source", "").startswith("https://") and sum((v.get("tech") or {}).values()) == (v.get("locations") or 0), st
            states[st] = v
    os.makedirs(out, exist_ok=True)
    json.dump({"asof": max((s["ntia_updated"] or "") for s in states.values()) if states else None,
               "note": "Statewide BEAD Final Proposal totals from NTIA's per-state overviews. No geography below the state.",
               "states": states}, open(os.path.join(out, "states.json"), "w"), separators=(",", ":"), sort_keys=True)
    if states:
        sources.append({"name": "NTIA BEAD Final Proposal overviews (statewide totals)", "url": AWARDEES,
                        "date": max(s["ntia_updated"] or "" for s in states.values())})
    for st, v in sorted(load("states_manual.json", {}).get("states", {}).items()):
        if states.get(st) == v:
            sources.append({"name": f"{st} BEAD statewide figures (no NTIA overview)", "url": v["source"], "date": v["ntia_updated"]})
            if v.get("locations_source"):
                sources.append({"name": f"{st} BEAD Final Proposal location count", "url": v["locations_source"],
                                "date": check_date(v["locations_source_date"])})
    print(f"statewide BEAD: {len(states)} states/territories ({sum(1 for v in states.values() if 'note' not in v)} from NTIA overviews)")

    l2b = Loc2Block(l2b_dir)
    for st, cfg in sorted(load("bead_states.json", {}).get("states", {}).items()):
        if cfg.get("files_saved") and os.path.exists(os.path.join(raw, "bead", st, "fp_locations.csv")):
            bead_state(raw, st, cfg, l2b, add)
            sources.append({"name": f"{st} BEAD Final Proposal locations", "url": cfg["source"], "date": cfg["source_date"]})

    rc = load("rdof.json", {})
    if rc.get("files_saved") and os.path.exists(os.path.join(raw, "rdof", "authorized.csv")):
        rdof(raw, rc, add)
        sources.append({"name": "FCC RDOF (Auction 904) authorized bids", "url": rc["source"], "date": rc["source_date"]})

    for a in load("announced.json", {"items": []})["items"]:
        add({a["county5"]: a.get("locations")}, {k: a.get(k) for k in
            ("kind", "provider", "tech", "scope", "status", "deadline", "amount_usd", "source", "source_date", "note")})
        sources.append({"name": f"{a['provider']} announcement", "url": a["source"], "date": a["source_date"]})

    for f in glob.glob(os.path.join(out, "[0-9]" * 5 + ".json")):
        os.remove(f)
    for c, items in shards.items():
        json.dump({"asof": max(i["source_date"] for i in items), "items": items},
                  open(os.path.join(out, c + ".json"), "w"), separators=(",", ":"))
    dedup = {(s["name"], s["url"]): s for s in sources}
    asof = max([s["date"] for s in dedup.values()] or [datetime.date.today().isoformat()])
    json.dump({"asof": asof, "sources": sorted(dedup.values(), key=lambda s: s["name"]), "counties": sorted(shards)},
              open(os.path.join(out, "index.json"), "w"), indent=1)
    print(f"wrote {len(shards)} county shards, {len(dedup)} sources, asof {asof}")


if __name__ == "__main__":
    main()
