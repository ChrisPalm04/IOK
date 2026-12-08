#!/usr/bin/env python3
"""Schema and sanity checks for every dataset the site serves (data/).

Usage:
  python3 pipeline/validate.py              # CI mode, well under 2 minutes
  python3 pipeline/validate.py --full       # also decode every block of every fixed shard (Python port of
                                            #   fixed.js) and compare many more blocks against fixed.js in node
  options: --root DIR (site root, default: parent of this file's folder)  --json OUT  --strict (warnings fail)
           --today YYYY-MM-DD (staleness reference; default today)  --quiet (only the summary)

Exit status: 0 = no errors (warnings allowed), 1 = errors (or warnings with --strict), 2 = crashed.
Needs Python 3.9+ and numpy. node (optional) cross-checks the Python port of fixed.js against fixed.js itself.

Errors are things that are wrong or would break the site (bad schema, impossible values, contradictions,
broken keys). Warnings are things a person should look at (implausible but possible values, incomplete
data the front end silently papers over, stale prices). Every check is listed in docs/audits/data.md.
"""
import argparse, collections, datetime, json, math, os, re, shutil, subprocess, sys, tempfile, time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shards  # noqa: E402  small-file layouts (tile chunks, fixed parts, version.json)

# ----------------------------------------------------------------------------------------------- constants
STFIPS = {"01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC",
          "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS", "21": "KY",
          "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT",
          "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND", "39": "OH",
          "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT",
          "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI", "56": "WY"}
USPS = set(STFIPS.values())
TERRITORY_FIPS = {"60", "66", "69", "72", "78"}
FCC_ASOF = "2026-06-30"           # BDC filing every FCC-derived dataset must share
# Map counties with no row in the FCC mobile county summary. 02282 Yakutat City and Borough: the FCC file has
# no county row for it (no carrier files 4G there); the map shows it as "no data".
KNOWN_MISSING_FCC = {"02282": "Yakutat, AK: no row in the FCC Provider Summary by Geography Type"}
# Map counties without a data/fixed shard. CT planning regions are handled via ct_regions.json (shards use the
# former counties, as FCC block GEOIDs do), so nothing else is expected to be missing.
KNOWN_MISSING_FIXED = {}
# fixed.js technology codes and plausible max advertised download (Mbps): above warn -> warning
TECH = {50: "fiber", 40: "cable", 10: "copper", 71: "fw_licensed", 70: "fw_unlicensed", 72: "fw_lbr", 0: "other",
        60: "gso", 61: "ngso"}
TECH_WARN_DOWN = {10: 140, 40: 2000, 50: 10000, 71: 2000, 70: 1000, 72: 1000, 0: 10000, 60: 300, 61: 1000}
ISP_TECH_FAMILY = {"fiber": {50}, "cable": {40}, "copper": {10}, "fixed_wireless": {70, 71, 72}, "satellite": {60, 61}}
ISP_DOWN_MAX = {"fiber": 10000, "cable": 2500, "copper": 300, "fixed_wireless": 2000, "satellite": 500}
THIRD_PARTY = ("broadbandnow.com", "highspeedinternet.com", "ispreports.org", "broadbandsearch.net",
               "highspeedoptions.com", "allconnect.com", "bestneighborhood.org")
NET_LETTERS = {"V": "Verizon", "T": "T-Mobile", "A": "AT&T"}  # Boost runs on AT&T since 2025-11-15: net "A" + via
# Brands AT&T owns: an alternatives-list plan from one of these must say so (owned_by "AT&T", via "Owned by AT&T...")
ATT_OWNED = re.compile(r"\bcricket\b", re.I)
PAYOFF_KEYS = {"name", "per_line", "max_lines", "min_lines", "per_account", "form", "terms", "new_accounts_only", "src", "checked"}
NP_PRIORITY = {"same as postpaid", "below postpaid", "lowest", "unknown"}
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


# ----------------------------------------------------------------------------------------------- reporting
class Report:
    def __init__(self, quiet=False):
        self.items = []          # (level, section, code, message, examples)
        self.section = "-"
        self.quiet = quiet
        self.stats = collections.OrderedDict()
        self._agg = {}

    def sec(self, name):
        self.section = name
        if not self.quiet:
            print(f"\n== {name}", flush=True)

    def _add(self, level, code, msg, ex=None):
        self.items.append((level, self.section, code, msg, ex or []))
        if not self.quiet:
            print(f"  {level.upper():5s} [{code}] {msg}" + (f"  e.g. {'; '.join(map(str, ex[:5]))}" if ex else ""))

    def err(self, code, msg, ex=None): self._add("error", code, msg, ex)
    def warn(self, code, msg, ex=None): self._add("warn", code, msg, ex)
    def info(self, msg):
        if not self.quiet:
            print("  info  " + msg)

    # aggregated findings: many instances of one problem become one line with a count and examples
    def agg(self, level, code, msg, example):
        k = (self.section, level, code)
        if k not in self._agg:
            self._agg[k] = [msg, 0, []]
        a = self._agg[k]
        a[1] += 1
        if len(a[2]) < 8:
            a[2].append(example)

    def flush(self):
        for (sec, level, code), (msg, n, ex) in sorted(self._agg.items(), key=lambda kv: kv[0]):
            if sec == self.section:
                self._add(level, code, f"{msg} ({n}x)", ex)
        self._agg = {k: v for k, v in self._agg.items() if k[0] != self.section}

    def stat(self, k, v):
        self.stats[f"{self.section}: {k}"] = v
        if not self.quiet:
            print(f"  stat  {k}: {v}")

    def counts(self):
        e = sum(1 for i in self.items if i[0] == "error")
        return e, len(self.items) - e


def load(R, path, required=True):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        (R.err if required else R.warn)("missing-file", f"{path} not found")
    except json.JSONDecodeError as e:
        R.err("bad-json", f"{path}: {e}")
    return None


def is_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def is_date(s):
    if not isinstance(s, str) or not DATE_RE.match(s):
        return False
    try:
        datetime.date.fromisoformat(s)
        return True
    except ValueError:
        return False


def https(u):
    return isinstance(u, str) and u.startswith("https://") and " " not in u and len(u) > 12


# ----------------------------------------------------------------------------------------------- topo
def topo_index(R, topo):
    """County GEOIDs, state FIPS, and per-state lon/lat bounding boxes decoded from the TopoJSON arcs."""
    tr = topo.get("transform")
    arcs = []
    for a in topo["arcs"]:
        a = np.asarray(a, dtype=np.float64)
        if tr:
            a = np.cumsum(a, axis=0) * tr["scale"] + tr["translate"]
        arcs.append(a)

    def bbox(geom):
        idx = []
        def walk(x):
            if isinstance(x, int):
                idx.append(x if x >= 0 else ~x)
            else:
                for y in x:
                    walk(y)
        walk(geom.get("arcs", []))
        if not idx:
            return None
        pts = np.concatenate([arcs[i] for i in idx])
        return (*pts.min(axis=0), *pts.max(axis=0))

    counties, cbox = {}, {}
    for g in topo["objects"]["counties"]["geometries"]:
        p = g.get("properties", {})
        counties[p.get("GEOID")] = p
        cbox[p.get("GEOID")] = bbox(g)
    sbox = {}
    for g in topo["objects"]["states"]["geometries"]:
        fp = g.get("properties", {}).get("STATEFP")
        sbox[STFIPS.get(fp, fp)] = bbox(g)
    return counties, cbox, sbox


def in_box(box, lon, lat, m):
    return (lon >= box[0] - m) & (lon <= box[2] + m) & (lat >= box[1] - m) & (lat <= box[3] + m)


def check_topo(R, topo):
    R.sec("us.topo.json (map geometry)")
    counties, cbox, sbox = topo_index(R, topo)
    R.stat("counties", len(counties)); R.stat("states", len(sbox))
    bad = [g for g in counties if not (isinstance(g, str) and re.fullmatch(r"\d{5}", g))]
    if bad: R.err("topo-geoid", "county GEOIDs not 5 digits", bad)
    st = {g[:2] for g in counties if g}
    if st != set(STFIPS): R.err("topo-states", f"county state FIPS differ from 50+DC: extra {sorted(st - set(STFIPS))} missing {sorted(set(STFIPS) - st)}")
    if set(sbox) != USPS: R.err("topo-states", f"state shapes differ from 50+DC: {sorted(set(sbox) ^ USPS)}")
    for g, p in counties.items():
        if g and p.get("STATEFP") != g[:2]: R.agg("error", "topo-statefp", "STATEFP does not match GEOID", g)
        if not p.get("NAME"): R.agg("warn", "topo-name", "county without NAME", g)
    ct = sorted(g for g in counties if g.startswith("09"))
    if ct != ["09110", "09120", "09130", "09140", "09150", "09160", "09170", "09180", "09190"]:
        R.warn("topo-ct", f"Connecticut is not the nine 2022 planning regions: {ct}")
    R.flush()
    return counties, cbox, sbox


# ----------------------------------------------------------------------------------------------- plans.json
def check_plans(R, d, today):
    R.sec("plans.json (wireless plans)")
    if not isinstance(d, dict): return R.err("schema", "not an object")
    if not is_date(d.get("checked")): R.err("date", "top-level checked missing or not YYYY-MM-DD")
    seen = set()
    rows = [("plans", p) for p in d.get("plans", [])] + [("att", p) for p in d.get("att", [])]
    R.stat("plans", len(d.get("plans", []))); R.stat("AT&T plans", len(d.get("att", [])))
    if not d.get("plans") or not d.get("att"): R.err("schema", "plans and att must be non-empty lists")
    flagged = []
    for grp, p in rows:
        nm = f"{p.get('c')} / {p.get('p')}"
        for k in ("c", "p", "net", "t", "tax", "fee", "act", "u", "cov", "src", "checked", "n"):
            if k not in p: R.err("plan-field", f"{nm}: missing {k}")
        if (p.get("c"), p.get("p")) in seen: R.err("plan-dup", f"duplicate plan {nm}")
        seen.add((p.get("c"), p.get("p")))
        net = p.get("net", "")
        if not (isinstance(net, str) and net and set(net) <= set(NET_LETTERS) and len(set(net)) == len(net)):
            R.err("plan-net", f"{nm}: net {net!r} not built from {sorted(NET_LETTERS)}")
        if grp == "att" and net != "A": R.err("plan-net", f"{nm}: AT&T list entry with net {net!r}")
        check_plan_label(R, grp, p, nm, net)
        t = p.get("t")
        if not (isinstance(t, list) and len(t) == 5):
            R.err("plan-t", f"{nm}: t must have 5 entries (1-5 lines)"); continue
        if any(v is not None and not (is_num(v) and v > 0) for v in t):
            R.err("plan-t", f"{nm}: prices must be positive numbers or null: {t}")
            continue
        if t[0] is None: R.err("plan-t", f"{nm}: 1-line price missing")
        pub = [(i, v) for i, v in enumerate(t) if v is not None]
        for (i, a), (j, b) in zip(pub, pub[1:]):
            if b < a: R.err("plan-mono", f"{nm}: {j+1} lines (${b}) cheaper than {i+1} lines (${a})")
        for i, v in pub:
            if t[0] and v > (i + 1) * t[0] + 0.01:
                R.warn("plan-family", f"{nm}: {i+1} lines (${v}) cost more than {i+1} separate single lines (${(i+1)*t[0]})")
            if v / (i + 1) < 10 or v / (i + 1) > 150: R.warn("plan-range", f"{nm}: ${v/(i+1):.2f}/line at {i+1} lines is outside $10-150")
        ml = p.get("maxl", len(t))  # a plan sold only up to maxl lines leaves the rest null on purpose
        if any(v is not None for v in t[ml:]): R.err("plan-maxl", f"{nm}: priced beyond maxl={ml}")
        if None in t[:ml] and not p.get("flag"):
            R.err("plan-gap", f"{nm}: unpublished line counts {[(i+1) for i, v in enumerate(t[:ml]) if v is None]} but not flagged")
        if not isinstance(p.get("tax"), bool): R.err("plan-tax", f"{nm}: tax must be true/false")
        # null fee/act = unknown; only allowed on a flagged plan whose note says the fees are unconfirmed
        for k, hi in (("fee", 10), ("act", 50)):
            v = p.get(k)
            if v is None and k in p:
                if not p.get("flag"): R.err(f"plan-{k}", f"{nm}: {k} is null (unknown) but the plan is not flagged")
                elif not re.search(r"fees?\b.*(unknown|unconfirmed)|(unknown|unconfirmed).*\bfees?\b", p.get("n") or "", re.I):
                    R.err(f"plan-{k}", f"{nm}: {k} is null but the note does not say the fees are unknown/unconfirmed")
            elif not (is_num(v) and 0 <= v <= hi): R.err(f"plan-{k}", f"{nm}: {k} {v!r} not in $0-{hi}")
        if p.get("tax") and p.get("fee"): R.warn("plan-fee", f"{nm}: taxes-included plan also charges a per-line fee")
        for k in ("u", "cov", "src"):
            if not https(p.get(k)): R.err("plan-url", f"{nm}: {k} must be an https URL: {p.get(k)!r}")
        if not is_date(p.get("checked")): R.err("plan-date", f"{nm}: checked must be YYYY-MM-DD")
        elif (today - datetime.date.fromisoformat(p["checked"])).days > 120:
            R.warn("plan-stale", f"{nm}: price checked {p['checked']}, over 120 days ago")
        for k in ("flag", "bund"):
            if k in p and p[k] != 1: R.err("plan-flag", f"{nm}: {k} must be 1 or absent, got {p[k]!r}")
        if p.get("flag"): flagged.append(nm)
        if "pre" in p and not (is_num(p["pre"]) and abs(p["pre"] - 12 * t[0]) < 1):
            R.err("plan-pre", f"{nm}: prepaid total {p.get('pre')} is not 12 x ${t[0]}")
        if "kp" in p and not (is_num(p["kp"]) and 0 < p["kp"] <= 1500): R.err("plan-kp", f"{nm}: kp {p.get('kp')}")
        check_payoff(R, grp, p, nm, today)
        # quoted dollar amounts in the note that contradict t
        n_txt = p.get("n") or ""
        m = re.search(r"\$(\d+(?:\.\d\d)?) a line", n_txt)
        if m and t[0] and float(m.group(1)) not in [round(v / (i + 1), 2) for i, v in pub] and "first" not in n_txt and "new customers" not in n_txt.lower():
            R.warn("plan-note", f"{nm}: note says ${m.group(1)} a line but t is {t}")
    # same carrier, same line count: a plan with a richer name should not be cheaper at every count (info)
    if flagged: R.warn("plan-flagged", f"{len(flagged)} of {len(rows)} plans are flagged as conflicting/incomplete in primary sources", flagged)
    if (today - datetime.date.fromisoformat(d.get("checked", "1970-01-01"))).days > 120:
        R.warn("plan-stale", f"plans.json checked {d.get('checked')}, over 120 days ago")
    R.flush()


def check_plan_label(R, grp, p, nm, net):
    """AT&T-network brands may sit in the alternatives list only when labelled: via (user-facing line naming AT&T)
    and via_src (https proof). owned_by names the parent company; AT&T-owned brands (Cricket) must carry
    owned_by "AT&T" and a via that starts "Owned by AT&T"."""
    via, vsrc, own = p.get("via"), p.get("via_src"), p.get("owned_by")
    if own is not None and not (isinstance(own, str) and own.strip()): R.err("plan-own", f"{nm}: owned_by must be a non-empty string")
    if grp == "att":
        if via is not None or own is not None: R.err("plan-own", f"{nm}: AT&T's own plans take no via/owned_by label")
        return
    if "A" in net:
        if not (isinstance(via, str) and "AT&T" in via):
            R.err("plan-via", f"{nm}: an AT&T-network plan in the alternatives list needs a via label that names AT&T")
        if not https(vsrc): R.err("plan-via", f"{nm}: via needs an https via_src, got {vsrc!r}")
        if net != "A": R.err("plan-net", f"{nm}: AT&T-network plans must be net 'A' (list other networks as a separate plan), got {net!r}")
    elif via is not None or vsrc is not None:
        R.err("plan-via", f"{nm}: via/via_src are only for AT&T-network plans (net {net!r})")
    if ATT_OWNED.search(p.get("c") or "") or own == "AT&T":
        if own != "AT&T": R.err("plan-own", f"{nm}: brand owned by AT&T must carry owned_by 'AT&T', got {own!r}")
        if not (isinstance(via, str) and via.startswith("Owned by AT&T")):
            R.err("plan-own", f"{nm}: AT&T-owned brand's via must start with 'Owned by AT&T'")
        if net != "A": R.err("plan-own", f"{nm}: AT&T-owned brand with net {net!r}")


def check_payoff(R, grp, p, nm, today):
    """payoff = {name, per_line, max_lines, min_lines, per_account, form, terms, new_accounts_only, src[], checked}.
    per_account null = per_line x max_lines. Payout for L lines owing B in total: 0 if L < min_lines, else
    min(B/L, per_line) x min(L, max_lines), capped at per_account. kp (older code) must mirror per_line and is
    only allowed where min_lines is 1, because older code ignores min_lines."""
    po = p.get("payoff")
    if po is None:
        if "kp" in p: R.err("plan-kp", f"{nm}: kp without a payoff object (per-line cap, line limits, source)")
        return
    if grp == "att": R.err("plan-payoff", f"{nm}: AT&T plans carry no switcher payoff"); return
    if not isinstance(po, dict): R.err("plan-payoff", f"{nm}: payoff must be an object"); return
    miss, extra = PAYOFF_KEYS - set(po), set(po) - PAYOFF_KEYS
    if miss: R.err("plan-payoff", f"{nm}: payoff missing {sorted(miss)}")
    if extra: R.err("plan-payoff", f"{nm}: payoff has unknown keys {sorted(extra)}")
    pl, mx, mn, pa = po.get("per_line"), po.get("max_lines"), po.get("min_lines"), po.get("per_account")
    isint = lambda x: isinstance(x, int) and not isinstance(x, bool)
    if not (is_num(pl) and 0 < pl <= 1500): R.err("plan-payoff", f"{nm}: payoff per_line {pl!r} not in $1-1500"); return
    if not (isint(mx) and 1 <= mx <= 12): R.err("plan-payoff", f"{nm}: payoff max_lines {mx!r} not an integer 1-12"); return
    if not (isint(mn) and 1 <= mn <= mx): R.err("plan-payoff", f"{nm}: payoff min_lines {mn!r} not an integer 1..max_lines")
    if pa is not None and not (is_num(pa) and pl <= pa <= pl * mx):
        R.err("plan-payoff", f"{nm}: payoff per_account {pa!r} must be null or between per_line ${pl} and per_line x max_lines ${pl * mx}")
    if "kp" in p:
        if p["kp"] != pl: R.err("plan-kp", f"{nm}: kp {p['kp']} differs from payoff.per_line {pl}")
        if mn != 1: R.err("plan-kp", f"{nm}: kp set on a payoff needing {mn}+ lines; older code would pay 1-line switchers")
    ml = p.get("maxl")
    if ml and isint(mn) and mn > ml: R.err("plan-payoff", f"{nm}: payoff needs {mn} lines but the plan sells at most {ml}")
    for k in ("name", "form", "terms"):
        if not (isinstance(po.get(k), str) and po[k].strip()): R.err("plan-payoff", f"{nm}: payoff {k} must be a non-empty string")
    if po.get("new_accounts_only") not in (True, False, None): R.err("plan-payoff", f"{nm}: payoff new_accounts_only must be true/false/null")
    src = po.get("src")
    if not (isinstance(src, list) and src and all(https(u) for u in src)): R.err("plan-payoff", f"{nm}: payoff src must be a non-empty list of https URLs")
    if not is_date(po.get("checked")): R.err("plan-payoff", f"{nm}: payoff checked must be YYYY-MM-DD")
    elif (today - datetime.date.fromisoformat(po["checked"])).days > 120: R.warn("plan-stale", f"{nm}: payoff terms checked {po['checked']}, over 120 days ago")


# ----------------------------------------------------------------------------------------------- research datasets
def src_urls(s):
    return [u.strip() for u in (s or "").split(";") if u.strip()]


def check_research(R, root, today):
    """switching.json, lockin.json, segments.json, network_priority.json: schema, https sources, payoff fields."""
    R.sec("research datasets (switching, lockin, segments, network_priority)")
    D = lambda f: load(R, os.path.join(root, "data", f), required=False)
    asof = lambda v: isinstance(v, str) and re.fullmatch(r"\d{4}(-\d{2}(-\d{2})?)?", v)
    isint = lambda v: isinstance(v, int) and not isinstance(v, bool)

    def srcs(where, s):
        us = src_urls(s)
        if not us or not all(https(u) for u in us): R.err("res-src", f"{where}: source must be https URL(s) separated by ' ; ', got {s!r}")
    sw = D("switching.json")
    if sw is not None:
        if not is_date(sw.get("checked")): R.err("res-date", "switching.json: checked missing")
        for x in sw.get("steps", []):
            srcs(f"switching step {x.get('id')}", x.get("source"))
            if not asof(x.get("as_of")): R.err("res-date", f"switching step {x.get('id')}: as_of {x.get('as_of')!r}")
            det = x.get("detail", "")
            if re.search(r"FCC rule|FCC requires|one business day", det) and "landline" not in det:
                R.err("res-port", f"switching step {x.get('id')}: the FCC one-business-day rule covers landline ports only; say so")
        for x in sw.get("tests", []):
            srcs(f"switching test {x.get('brand')}", x.get("source"))
            if not isinstance(x.get("requires_port_in"), bool): R.err("res-test", f"switching test {x.get('brand')}: requires_port_in must be true/false")
        for x in sw.get("payoff_programs", []):
            b = x.get("brand")
            for k in ("per_line_max", "max_lines", "min_lines", "per_account_max"):
                if k not in x: R.err("res-payoff", f"payoff {b}: missing {k} (null if not stated)")
            pl, mx, mn, pa = x.get("per_line_max"), x.get("max_lines"), x.get("min_lines"), x.get("per_account_max")
            if pl is not None and not (is_num(pl) and 0 <= pl <= 1500): R.err("res-payoff", f"payoff {b}: per_line_max {pl!r}")
            if mx is not None and not (isint(mx) and 1 <= mx <= 12): R.err("res-payoff", f"payoff {b}: max_lines {mx!r}")
            if mn is not None and not (isint(mn) and 1 <= mn <= (mx or 12)): R.err("res-payoff", f"payoff {b}: min_lines {mn!r}")
            if pa is not None and not (is_num(pa) and pa > 0): R.err("res-payoff", f"payoff {b}: per_account_max {pa!r}")
            if is_num(pl) and isint(mx) and is_num(pa) and not (pl <= pa <= pl * mx): R.err("res-payoff", f"payoff {b}: per_account_max {pa} outside ${pl}-${pl * mx}")
            srcs(f"payoff {b}", x.get("source"))
            if not asof(x.get("as_of")): R.err("res-date", f"payoff {b}: as_of {x.get('as_of')!r}")
    li = D("lockin.json")
    if li is not None:
        for x in li.get("items", []):
            for k in ("id", "lock", "who_it_affects", "cost_to_exit", "how_to_exit", "source", "as_of", "confidence"):
                if k not in x: R.err("res-field", f"lockin {x.get('id')}: missing {k}")
            srcs(f"lockin {x.get('id')}", x.get("source"))
            if x.get("confidence") not in ("high", "medium", "low"): R.err("res-field", f"lockin {x.get('id')}: confidence {x.get('confidence')!r}")
    sg = D("segments.json")
    if sg is not None:
        for x in sg.get("segments", []):
            srcs(f"segment {x.get('id')}", x.get("source"))
            for a in x.get("best_alternatives", []):
                srcs(f"segment {x.get('id')} / {a.get('brand')}", a.get("source"))
            v = x.get("att_value_monthly")
            if v is not None and not is_num(v): R.err("res-field", f"segment {x.get('id')}: att_value_monthly {v!r}")
    npj = D("network_priority.json")
    if npj is not None:
        for b in npj.get("brands", []):
            if b.get("network") not in NET_LETTERS: R.err("np-net", f"{b.get('brand')}: network {b.get('network')!r}")
            if b.get("priority") not in NP_PRIORITY: R.err("np-priority", f"{b.get('brand')}: priority {b.get('priority')!r} not in {sorted(NP_PRIORITY)}")
            if "contested" in (b.get("detail") or "").lower() and b.get("priority") != "unknown":
                R.err("np-priority", f"{b.get('brand')}: contested tier must be 'unknown', not {b.get('priority')!r}")
            srcs(f"priority {b.get('brand')}", b.get("source"))
    R.flush()


# ----------------------------------------------------------------------------------------------- taxes.json
def check_taxes(R, d, today):
    R.sec("taxes.json (wireless taxes and fees)")
    if not isinstance(d, dict): return R.err("schema", "not an object")
    r = d.get("rates", {})
    if set(r) != USPS: R.err("tax-states", f"rates must cover 50 states + DC: extra {sorted(set(r) - USPS)} missing {sorted(USPS - set(r))}")
    bad = {k: v for k, v in r.items() if not (is_num(v) and 10 < v < 45)}
    if bad: R.err("tax-range", "rates outside 10%-45%", [f"{k}={v}" for k, v in bad.items()])
    vals = [v for v in r.values() if is_num(v)]
    if vals:
        R.stat("min/median/max %", f"{min(vals)}/{sorted(vals)[len(vals)//2]}/{max(vals)}")
        if not (is_num(d.get("avg")) and min(vals) <= d["avg"] <= max(vals)): R.err("tax-avg", f"avg {d.get('avg')} outside state range")
    if not https(d.get("source")): R.err("tax-src", "source must be https")
    if not is_date(d.get("checked")): R.err("tax-date", "checked must be YYYY-MM-DD")
    if not (isinstance(d.get("year"), int) and 2020 <= d["year"] <= today.year): R.err("tax-year", f"year {d.get('year')}")
    elif d["year"] < today.year - 1: R.warn("tax-stale", f"tax table is for {d['year']}")
    R.flush()


# ----------------------------------------------------------------------------------------------- fixed shards
def py_decode(raw):
    """Line-for-line port of fixed.js decode(): returns {suffix10: (n, combo_idx, {pos: served} or None)}, combos."""
    blocks = {}
    idx = []
    suffix = 0
    for i, (db, n, k) in enumerate(zip(raw["b"], raw["n"], raw["k"])):
        suffix += db
        rec = [n, k, None]
        idx.append(rec)
        blocks[str(suffix).zfill(10)] = rec
    s, bi, j = raw["s"], 0, 0
    while j < len(s):
        bi += s[j]; j += 1
        rec, m = idx[bi], s[j]; j += 1
        rec[2] = {}
        if m < 0:
            for _ in range(-m):
                rec[2][s[j]] = s[j + 1]; j += 2
        else:
            pos = 0
            while m > 0:
                if m % 2 == 1:
                    rec[2][pos] = s[j]; j += 1
                m //= 2; pos += 1
    combos = []
    for c in raw["c"]:
        out, acc = [], 0
        for t in c:
            acc += t; out.append(acc)
        combos.append(out)
    return blocks, combos


def py_lookup(raw, blocks, combos, block15):
    rec = blocks.get(block15[5:])
    if rec is None:
        return {"locations": 0, "offers": []}
    n, k, s = rec
    offers = []
    for j, oi in enumerate(combos[k] if k < len(combos) else []):
        o = raw["o"][oi]; p = raw["p"][o[0]]
        served = s[j] if s is not None and j in s else n
        offers.append({"pid": p[0], "brand": p[1], "tech": TECH.get(o[1], "other"), "down": o[2], "up": o[3],
                       "lowLat": o[4] == 1, "served": served})
    rank = {"fiber": 0, "cable": 1, "fw_licensed": 2, "fw_lbr": 3, "fw_unlicensed": 4, "copper": 5, "other": 6}
    offers.sort(key=lambda o: (rank.get(o["tech"], 9), -o["down"], -o["up"], -o["served"]))
    return {"locations": n, "offers": offers}


def check_fixed_shard(R, c5, raw, acc, full):
    """Vectorised structural checks on one shard; acc accumulates national stats."""
    where = c5
    for k in ("asof", "county", "files", "summary_file", "tot", "p", "o", "c", "b", "n", "k", "s", "cp", "sat"):
        if k not in raw:
            R.agg("error", "fixed-field", "shard missing field", f"{c5}:{k}"); return
    acc["asof"][raw["asof"]] += 1
    acc["summary_file"][raw["summary_file"]] += 1
    if raw["county"] != c5: R.agg("error", "fixed-county", "county field differs from file name", f"{c5}={raw['county']}")
    if not raw["files"] and raw["n"]: R.agg("error", "fixed-files", "shard lists no FCC source files", c5)
    P, O, C = raw["p"], raw["o"], raw["c"]
    for pid, br in P:
        acc["brands"][pid][br] += 1
        if not (isinstance(pid, str) and pid.isdigit()): R.agg("error", "fixed-pid", "provider id not a digit string", f"{c5}:{pid}")
        if not br: R.agg("warn", "fixed-brand", "provider with empty brand (site shows 'Unknown provider' unless isp_plans names it)", f"{c5}:{pid}")
    if len({p[0] for p in P}) != len(P): R.agg("error", "fixed-pdup", "duplicate provider in dictionary", c5)
    b = np.asarray(raw["b"], dtype=np.int64); n = np.asarray(raw["n"], dtype=np.int64); k = np.asarray(raw["k"], dtype=np.int64)
    if not (len(b) == len(n) == len(k)):
        R.agg("error", "fixed-len", "b/n/k lengths differ", c5); return
    if len(b):
        suf = np.cumsum(b)
        if b[0] < 0 or (len(b) > 1 and b[1:].min() <= 0): R.agg("error", "fixed-order", "block suffixes not strictly ascending", c5)
        if suf[-1] >= 10**10: R.agg("error", "fixed-suffix", "block suffix over 10 digits", c5)
        if n.min() < 1: R.agg("error", "fixed-n", "block with < 1 location", c5)
        if k.min() < 0 or k.max() >= len(C): R.agg("error", "fixed-k", "combo index out of range", c5); return
        if raw["tot"] != int(n.sum()): R.agg("error", "fixed-tot", "tot != sum of block locations", f"{c5}: {raw['tot']} vs {int(n.sum())}")
        # 2020 tabulation blocks: tract (6) + block (4); block 0000 does not exist, tract 000000 does not exist
        if (suf // 10**4).min() < 1: R.agg("warn", "fixed-tract", "tract 000000 in block GEOIDs", c5)
    elif raw["tot"]:
        R.agg("error", "fixed-tot", "tot > 0 but no blocks", c5)
    # offers
    for oi, o in enumerate(O):
        if len(o) != 5 or not (0 <= o[0] < len(P)) or o[1] not in TECH or o[1] in (60, 61):
            R.agg("error", "fixed-offer", "bad offer (length, provider index or terrestrial tech)", f"{c5}:{o}"); continue
        d, u = o[2], o[3]
        if not (is_num(d) and is_num(u) and d >= 0 and u >= 0) or o[4] not in (0, 1):
            R.agg("error", "fixed-offer", "offer speed/low-latency not valid", f"{c5}:{o}"); continue
        pid = P[o[0]][0]
        acc["maxd"][(pid, o[1])] = max(acc["maxd"].get((pid, o[1]), 0), d)
        if d < 0.2: R.agg("warn", "fixed-zero", "offer with < 0.2 Mbps advertised download (site shows 'up to 0 Mbps')", f"{c5}:{P[o[0]][1]} {TECH[o[1]]} {d}/{u}")
        if d > TECH_WARN_DOWN[o[1]]:
            acc["outlier"][(P[o[0]][1] or pid, TECH[o[1]])] = max(acc["outlier"].get((P[o[0]][1] or pid, TECH[o[1]]), 0), d)
        if d > 100000 or u > 100000:
            # flagged outliers are FCC values kept as filed; the site labels them as likely filing errors
            flagged = any(f[0] == oi for f in raw.get("flags", []))
            R.agg("warn" if flagged else "error", "fixed-speed", "speed over 100 Gbps" + (" (flagged as filed)" if flagged else ""), f"{c5}:{o}")
        if u > d * 1.0001 and o[1] in (40, 10): R.agg("warn", "fixed-upgtdown", "cable/DSL offer with upload faster than download", f"{c5}:{P[o[0]][1]} {TECH[o[1]]} {d}/{u}")
    # combos: strictly ascending offer indices, each provider+tech once
    dec = []
    for ci, c in enumerate(C):
        acc_ = np.cumsum(np.asarray(c, dtype=np.int64)) if c else np.zeros(0, np.int64)
        if len(c) and (c[0] < 0 or min(c[1:], default=1) <= 0 or acc_[-1] >= len(O)):
            R.agg("error", "fixed-combo", "combo not strictly ascending or offer out of range", f"{c5}:#{ci}"); return
        if not len(c): R.agg("error", "fixed-combo", "empty combo", f"{c5}:#{ci}")
        pt = [(O[i][0], O[i][1]) for i in acc_.tolist()]
        if len(set(pt)) != len(pt): R.agg("error", "fixed-combo-dup", "combo lists one provider+technology twice (double count)", f"{c5}:#{ci}")
        dec.append(acc_.tolist())
    if len(b):
        used = np.bincount(k, minlength=len(C))
        if (used == 0).any(): R.agg("warn", "fixed-unused", "unused combos", c5)
    # partial service records
    s = raw["s"]; j = 0; bi = -1; deficit = collections.Counter(); prev_bi = None
    try:
        first = True
        while j < len(s):
            delta = s[j]; j += 1
            if (delta <= 0 and not first) or delta < 0: raise ValueError("block delta not ascending")
            first = False
            bi = delta if bi < 0 else bi + delta
            if bi >= len(n): raise ValueError("block index out of range")
            combo = dec[k[bi]]; nb = int(n[bi]); m = s[j]; j += 1
            pairs = []
            if m < 0:
                for _ in range(-m):
                    pairs.append((s[j], s[j + 1])); j += 2
            else:
                if m == 0: raise ValueError("zero mask")
                pos = 0
                while m > 0:
                    if m & 1:
                        pairs.append((pos, s[j])); j += 1
                    m >>= 1; pos += 1
            for pos, sv in pairs:
                if not (0 <= pos < len(combo)): raise ValueError("position beyond combo")
                if not (isinstance(sv, int) and 1 <= sv < nb): raise ValueError(f"served {sv} not in 1..{nb - 1}")
                deficit[combo[pos]] += nb - sv
    except (ValueError, IndexError) as e:
        R.agg("error", "fixed-s", "partial-service array does not decode", f"{c5}: {e}"); return
    # recompute county totals cp from blocks and compare
    full_by_combo = np.bincount(k, weights=n, minlength=len(C)) if len(b) else np.zeros(len(C))
    per_offer = collections.Counter()
    for ci, c in enumerate(dec):
        for oi in c:
            per_offer[oi] += int(full_by_combo[ci])
    cp_calc = collections.Counter()
    for oi, v in per_offer.items():
        cp_calc[(O[oi][0], O[oi][1])] += v - deficit[oi]
    cp_file = collections.Counter({(r[0], r[1]): r[2] for r in raw["cp"]})
    if +cp_calc != +cp_file: R.agg("error", "fixed-cp", "county provider totals cp do not match the blocks", c5)
    for r in raw["cp"]:
        if r[2] > raw["tot"]: R.agg("error", "fixed-cp", "provider serves more locations than the county has", f"{c5}:{r}")
        acc["served"][(P[r[0]][0], r[1])] += r[2]
    acc["tot"] += raw["tot"]; acc["blocks"] += len(b)
    # satellite
    for r in raw["sat"]:
        if len(r) != 7 or r[2] not in (60, 61) or not (is_num(r[6]) and 0 < r[6] <= 1.0000001):
            R.agg("error", "fixed-sat", "bad satellite row", f"{c5}:{r}"); continue
        acc["brands"][r[0]][r[1]] += 1
        if r[3] is None or r[4] is None:
            R.agg("warn", "fixed-sat-speed", "satellite provider without speeds (site prints 'up to — / —')", f"{c5}:{r[1]}")
        elif r[3] > TECH_WARN_DOWN[r[2]]:
            R.agg("warn", "fixed-sat-speed", "satellite speed implausible", f"{c5}:{r}")
    if not raw["sat"]: R.agg("warn", "fixed-sat-none", "county with no satellite provider", c5)
    if full:
        blocks, combos = py_decode(raw)
        suf = np.cumsum(b).tolist()
        for sfx in suf:
            res = py_lookup(raw, blocks, combos, c5 + str(sfx).zfill(10))
            for o in res["offers"]:
                if not (1 <= o["served"] <= res["locations"]):
                    R.agg("error", "fixed-served", "decoded served > locations or < 1", f"{c5}{sfx}"); break
        acc["decoded"] += len(suf)


def node_crosscheck(R, root, samples):
    """Run the real fixed.js in node on sample blocks and compare with the Python port."""
    node = shutil.which("node")
    if not node:
        R.warn("node", "node not found: fixed.js itself not exercised (Python port only)"); return
    js = r"""
const fs=require('fs'),path=require('path');const root=process.argv[2];const req=JSON.parse(fs.readFileSync(0,'utf8'));
global.window={};global.fetch=u=>{const p=path.join(root,String(u).split('?')[0]);return Promise.resolve(fs.existsSync(p)?{ok:true,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(p,'utf8')))}:{ok:false,json:()=>Promise.reject()})};
eval(fs.readFileSync(path.join(root,'fixed.js'),'utf8'));
(async()=>{const out={};for(const b of req){const r=await window.goaFixed.lookup(b);out[b]=r&&{locations:r.locations,offers:r.offers.map(o=>({pid:o.pid,brand:o.brand,tech:o.tech,down:o.down,up:o.up,lowLat:o.lowLat,served:o.served}))};}
process.stdout.write(JSON.stringify(out));})();"""
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
        f.write(js); jsf = f.name
    try:
        want = {}
        for c5, raw, blocks15 in samples:
            blocks, combos = py_decode(raw)
            for b in blocks15:
                want[b] = py_lookup(raw, blocks, combos, b)
        p = subprocess.run([node, jsf, root], input=json.dumps(list(want)), capture_output=True, text=True, timeout=300)
        if p.returncode:
            R.err("node", f"fixed.js harness failed: {p.stderr[-400:]}"); return
        got = json.loads(p.stdout)
        bad = [b for b in want if got.get(b) != want[b]]
        R.stat("blocks compared with fixed.js in node", len(want))
        if bad: R.err("port-mismatch", f"Python port and fixed.js disagree on {len(bad)} blocks", bad[:5])
    finally:
        os.unlink(jsf)


def check_fixed_layout(R, d, keys):
    """data/fixed/{c5}.json is a whole shard or a head with "parts"; data/fixed/{c5}/{i}.json are its parts."""
    nparts = 0
    for c5 in sorted(keys):
        head = load(R, os.path.join(d, c5 + ".json"))
        if head is None: continue
        pdir = os.path.join(d, c5)
        have = sorted(os.listdir(pdir)) if os.path.isdir(pdir) else []
        if "parts" not in head:
            if have: R.agg("error", "fixed-stray", "part files for a county stored whole (fixed.js never reads them)", c5)
            if not all(k in head for k in shards.BLOCK_KEYS): R.agg("error", "fixed-field", "whole shard without block arrays", c5)
            continue
        if any(k in head for k in shards.BLOCK_KEYS): R.agg("error", "fixed-head", "county head also carries block arrays", c5)
        st = head["parts"]
        if not (isinstance(st, list) and all(isinstance(x, int) and 0 <= x < 10**10 for x in st) and all(a < b for a, b in zip(st, st[1:]))):
            R.agg("error", "fixed-head", "parts is not an ascending list of block suffixes", c5); continue
        want = [f"{i}.json" for i in range(len(st) + 1)]
        if sorted(have, key=lambda f: int(f.split(".")[0]) if f.split(".")[0].isdigit() else -1) != want:
            R.agg("error", "fixed-partfiles", "part files differ from the head's parts list", f"{c5}: {len(have)} files, {len(want)} expected"); continue
        nparts += len(want)
        bounds = [0] + st + [10**10]
        for i in range(len(want)):
            p = load(R, os.path.join(pdir, f"{i}.json"))
            if p is None: continue
            if set(p) != set(shards.BLOCK_KEYS): R.agg("error", "fixed-part", "part keys", f"{c5}/{i}: {sorted(p)}"); continue
            if not p["b"]: R.agg("error", "fixed-part", "empty part", f"{c5}/{i}"); continue
            first, last = p["b"][0], sum(p["b"])
            # fixed.js picks part i for suffixes in [parts[i-1], parts[i]): every block must sit in its range
            if not (bounds[i] <= first and last < bounds[i + 1]) or (i and first != bounds[i]):
                R.agg("error", "fixed-part-range", "part holds blocks outside its range (lookups would miss them)", f"{c5}/{i}")
            if len(p["c"]) and max(p["k"], default=-1) >= len(p["c"]): R.agg("error", "fixed-k", "combo index out of range in part", f"{c5}/{i}")
    stray = sorted(x for x in os.listdir(d) if os.path.isdir(os.path.join(d, x)) and x not in keys)
    if stray: R.err("fixed-stray", "part folders without a county file", stray[:10])
    R.stat("block part files", nparts)


def check_fixed(R, root, counties, full, ct_regions):
    R.sec("data/fixed shards (FCC BDC fixed broadband by block)")
    d = os.path.join(root, "data", "fixed")
    files = sorted(f for f in os.listdir(d) if re.fullmatch(r"\d{5}\.json", f))
    keys = {f[:-5] for f in files}
    check_fixed_layout(R, d, keys)
    acc = dict(asof=collections.Counter(), summary_file=collections.Counter(), brands=collections.defaultdict(collections.Counter),
               maxd={}, outlier={}, served=collections.Counter(), tot=0, blocks=0, decoded=0)
    t0 = time.time()
    rng = np.random.default_rng(20261207)
    samples = []
    want_samples = 60 if full else 8
    pick = set(rng.choice(len(files), size=min(want_samples, len(files)), replace=False).tolist()) if files else set()
    copper_locs = collections.Counter(); zero_locs = collections.Counter(); zero_only = [0]
    for i, f in enumerate(files):
        c5 = f[:-5]
        try:
            raw = shards.read_fixed(d, c5)  # a split county is joined back into the one-shard format
        except Exception as e:
            R.agg("error", "fixed-parts", "county head or part does not load", f"{c5}: {e}"); continue
        check_fixed_shard(R, c5, raw, acc, full)
        # copper offers above 140 Mbps: count block locations affected (for the audit)
        hot = {oi for oi, o in enumerate(raw["o"]) if o[1] == 10 and o[2] > TECH_WARN_DOWN[10]}
        zero = {oi for oi, o in enumerate(raw["o"]) if o[2] < 0.2}
        if (hot or zero) and raw["b"]:
            n_by_combo = np.bincount(np.asarray(raw["k"]), weights=np.asarray(raw["n"]), minlength=len(raw["c"]))
            for ci, c in enumerate(raw["c"]):
                offs = np.cumsum(c).tolist() if c else []
                for oi in offs:
                    o = raw["o"][oi]
                    if oi in hot:
                        copper_locs[raw["p"][o[0]][1] or raw["p"][o[0]][0]] += int(n_by_combo[ci])
                    if oi in zero:
                        zero_locs[(raw["p"][o[0]][1] or raw["p"][o[0]][0], TECH[o[1]])] += int(n_by_combo[ci])
                if offs and all(oi in zero for oi in offs):
                    zero_only[0] += int(n_by_combo[ci])
        if i in pick and raw.get("b"):
            suf = np.cumsum(raw["b"]).tolist()
            idx = rng.choice(len(suf), size=min(len(suf), 400 if full else 120), replace=False)
            bl = [c5 + str(suf[q]).zfill(10) for q in idx]
            bl.append(c5 + "9999999999")  # a block not in the shard -> satellite only
            samples.append((c5, raw, bl))
    R.flush()
    R.stat("shards", len(files)); R.stat("blocks", acc["blocks"]); R.stat("locations with a terrestrial offer", acc["tot"])
    if full: R.stat("blocks decoded with the fixed.js port", acc["decoded"])
    R.stat("seconds", round(time.time() - t0, 1))
    # coverage against the map
    expected = set(counties)
    for region, parts in ct_regions.items():
        if region in expected:
            expected.discard(region)
            expected |= {c for c, w in parts.items()}
    missing = sorted(expected - keys - set(KNOWN_MISSING_FIXED))
    extra = sorted(keys - expected)
    if missing: R.err("fixed-missing", f"{len(missing)} map counties have no shard (address lookups there show 'not available yet')", missing[:20])
    if extra: R.warn("fixed-extra", f"{len(extra)} shards for counties not on the map", extra[:20])
    if len(acc["asof"]) != 1 or FCC_ASOF not in acc["asof"]: R.err("fixed-asof", f"shard asof values {dict(acc['asof'])}, expected {FCC_ASOF}")
    if len(acc["summary_file"]) != 1: R.err("fixed-summary", f"shards cite different summary files {dict(acc['summary_file'])}")
    # tech outliers
    for (br, tech), v in sorted(acc["outlier"].items(), key=lambda kv: -kv[1]):
        R.agg("warn", "fixed-outlier", f"max advertised download above the plausible range for the technology (copper > 140, cable > 2000, unlicensed/LBR wireless > 1000, licensed > 2000, fiber > 10000 Mbps)", f"{br} {tech} {v:g}")
    if zero_locs:
        R.warn("fixed-zero-locs", f"{sum(zero_locs.values()):,} location-offers are filed at 0 Mbps down (the FCC file itself holds 0; the site prints 'up to 0 Mbps'); "
               f"{zero_only[0]:,} locations have only 0-Mbps offers", [f"{a} {t}: {v:,}" for (a, t), v in zero_locs.most_common(6)])
    if copper_locs:
        R.stat("locations in blocks offered copper/DSL > 140 Mbps", f"{sum(copper_locs.values())} ({', '.join(f'{k}: {v}' for k, v in copper_locs.most_common(6))})")
    R.flush()
    if samples:
        node_crosscheck(R, root, samples)
    return acc


# ----------------------------------------------------------------------------------------------- isp_plans.json
SPEED_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(gig\w*|gbps|mbps|m\b|g\b(?! *home))", re.I)  # not "5G Home"


def name_speed(name):
    m = SPEED_RE.search(name or "")
    if not m:
        m2 = re.search(r"(?:internet|fiber|next|vyve|starry|fibernext|homenet|basic|essential|standard|pro|go)\s*(\d{2,5})\b", name or "", re.I)
        return float(m2.group(1)) if m2 else None
    v = float(m.group(1))
    return v * 1000 if m.group(2).lower().startswith("g") else v


def tokens(s):
    return {w.rstrip("0123456789") or w for w in re.findall(r"[a-z0-9]+", (s or "").lower().replace("&", "")) if w not in
            {"inc", "llc", "lp", "the", "communications", "internet", "broadband", "wireless", "fiber", "co", "of", "networks",
             "network", "services", "telecom", "corp", "company", "home", "ltd", "isp", "cable", "phone", "tv", "and"}}


def check_isp(R, d, acc, fcc_names, today):
    R.sec("isp_plans.json (home internet prices)")
    if not isinstance(d, dict): return R.err("schema", "not an object")
    if not is_date(d.get("checked")): R.err("date", "checked missing")
    P = d.get("providers", {})
    R.stat("providers", len(P)); R.stat("plans", sum(len(p.get("plans", [])) for p in P.values()))
    fixed_pids = set(acc["brands"]) if acc else set()
    techs_by_pid = collections.defaultdict(set)
    if acc:
        for (pid, t), v in acc["served"].items():
            techs_by_pid[pid].add(t)
        for pid, br in acc["brands"].items():
            pass
    third = 0; nplans = 0
    for pid, p in P.items():
        nm = p.get("name") or pid
        if not re.fullmatch(r"\d{6}", pid): R.err("isp-pid", f"{nm}: provider id {pid!r} is not a 6-digit FCC provider_id")
        if acc and pid not in fixed_pids:
            R.agg("warn", "isp-unused", "provider never appears in data/fixed (no shard lists it), so its prices are never shown", f"{pid} {nm}")
        if fcc_names is not None and pid not in fcc_names:
            R.err("isp-fcc-id", f"{nm}: provider_id {pid} not in the FCC filing's provider list")
        # brand cross-check: some word of the name/brands should appear in an FCC brand or holding-company name
        fb = acc["brands"].get(pid, {}) if acc else {}
        mine = tokens(nm) | set().union(*[tokens(b) for b in p.get("brands", [])] or [set()])
        theirs = set().union(*[tokens(b) for b in fb] or [set()]) | set().union(*[tokens(x) for x in (fcc_names or {}).get(pid, [])] or [set()])
        if fb and not (mine & set().union(*[tokens(b) for b in fb])):
            top = sorted(fb.items(), key=lambda kv: -kv[1])[0][0]
            R.warn("isp-brand", f"{pid} {nm}: none of its names {sorted(p.get('brands', []))} match the brand the FCC data shows ({top!r}); check the provider_id mapping")
        if not https(p.get("plans_url")): R.err("isp-url", f"{nm}: plans_url must be https")
        if p.get("labels_url") is not None and not https(p.get("labels_url")): R.err("isp-url", f"{nm}: labels_url must be https")
        plans = p.get("plans", [])
        if not plans: R.err("isp-empty", f"{nm}: no plans")
        sigs = collections.Counter()
        for x in plans:
            nplans += 1
            pn = f"{nm} / {x.get('name')}"
            for k in ("name", "tech", "down", "up", "price", "intro_months", "price_after", "equipment", "one_time", "src", "checked"):
                if k not in x: R.err("isp-field", f"{pn}: missing {k}")
            t = x.get("tech")
            if t not in ISP_TECH_FAMILY: R.err("isp-tech", f"{pn}: tech {t!r}"); continue
            pr = x.get("price")
            if not (is_num(pr) and 10 <= pr <= 400): R.err("isp-price", f"{pn}: price {pr!r} outside $10-400")
            pa = x.get("price_after"); im = x.get("intro_months")
            if pa is not None and not (is_num(pa) and 10 <= pa <= 400): R.err("isp-price", f"{pn}: price_after {pa!r} outside $10-400")
            if im is not None and not (isinstance(im, int) and 1 <= im <= 60): R.err("isp-intro", f"{pn}: intro_months {im!r}")
            if is_num(pr) and is_num(pa) and pa < pr: R.err("isp-intro", f"{pn}: price after promo (${pa}) below promo price (${pr})")
            if is_num(pr) and is_num(pa) and pa == pr: R.warn("isp-intro", f"{pn}: price_after equals price")
            if im and pa is None:
                R.agg("warn", "isp-intro-noafter", "intro_months set but no price_after: the site treats the promo price as the regular price", pn)
            if pa is not None and not im:
                R.agg("warn", "isp-after-nointro", "price_after set without intro_months: the site never shows the 'then $X' line", pn)
            note = (x.get("price_note") or "").lower()
            if not im and pa is None and re.search(r"\bpromo|intro|first[- ]year|limited[- ]time|new[- ]customer|12[- ]mo", note) and "no promo" not in note:
                R.agg("warn", "isp-promo-unmarked", "note says promotional but no intro_months/price_after: the site compares it as a regular price", pn)
            # "starting": true marks a floor price ("starting at", a range, quote by address); the site labels it and
            # keeps it out of the best-alternative pick.
            if "starting" in x and not isinstance(x["starting"], bool):
                R.err("isp-starting", f"{pn}: starting must be a boolean, got {x['starting']!r}")
            elif x.get("starting") is not True and re.search(r"\bstarting\b", note + " " + (x.get("name") or "").lower()):
                R.agg("warn", "isp-starting-unmarked", "note or name says 'starting' but the plan lacks starting: true", pn)
            dn, up = x.get("down"), x.get("up")
            if dn is None:
                R.agg("warn", "isp-down-null", "download speed unknown (site shows a dash; plan cannot be matched to the user's speed)", pn)
            elif not (is_num(dn) and 1 <= dn <= ISP_DOWN_MAX[t]):
                R.err("isp-down", f"{pn}: down {dn!r} implausible for {t}")
            if up is not None and not (is_num(up) and 0.5 <= up <= ISP_DOWN_MAX[t]): R.err("isp-up", f"{pn}: up {up!r}")
            if is_num(dn) and is_num(up) and up > dn * 1.0001: R.err("isp-up", f"{pn}: upload {up} faster than download {dn}")
            if t == "fiber" and dn and up is None: R.agg("warn", "isp-up-null", "fiber plan without upload speed", pn)
            ns = name_speed(x.get("name"))
            if ns and is_num(dn) and abs(ns - dn) / max(ns, dn) > 0.1:
                R.warn("isp-name-speed", f"{pn}: name says {ns:g} Mbps, down is {dn:g}")
            for k, hi in (("equipment", 30), ("one_time", 1000)):
                v = x.get(k)
                if v is not None and not (is_num(v) and 0 <= v <= hi): R.err("isp-fee", f"{pn}: {k} {v!r} outside $0-{hi}")
            cap = x.get("data_cap_gb")
            if cap is not None and not (is_num(cap) and cap >= 10): R.err("isp-cap", f"{pn}: data_cap_gb {cap!r}")
            cm = x.get("contract_months")
            if cm is not None and cm not in (0, 12, 24, 36): R.warn("isp-contract", f"{pn}: contract_months {cm!r}")
            for k in ("typical_down", "typical_up"):
                v = x.get(k)
                if v is not None and not (is_num(v) and (dn is None or v <= dn)): R.err("isp-typical", f"{pn}: {k} {v!r} above max")
            if re.search(r"typical\w* \d", note) and x.get("typical_down") is None:
                R.agg("warn", "isp-typical-in-note", "typical speed only in the note, typical_down empty", pn)
            pb = x.get("price_bundle")  # price only with another service from the same company (shown as a note)
            if pb is not None and not (is_num(pb) and is_num(pr) and 10 <= pb < pr): R.err("isp-bundle", f"{pn}: price_bundle {pb!r} must be below price {pr!r}")
            wd = x.get("wireless_discount")  # monthly discount only with the same company's wireless (shown on switch.html)
            reg_ = x["price_after"] if is_num(x.get("price_after")) else pr
            if wd is not None and not (is_num(wd) and is_num(reg_) and 0 < wd < reg_): R.err("isp-bundle", f"{pn}: wireless_discount {wd!r} must be between 0 and the regular price {reg_!r}")
            if "flag" in x and x["flag"] != 1: R.err("isp-flag", f"{pn}: flag must be 1 or absent")
            if "cap_src" in x and not https(x["cap_src"]): R.err("isp-src", f"{pn}: cap_src must be https")
            if not https(x.get("src")): R.err("isp-src", f"{pn}: src must be https")
            elif any(h in x["src"] for h in THIRD_PARTY):
                third += 1; R.agg("warn", "isp-third-party", "price sourced from a third-party comparison site, not the provider", pn)
            if not is_date(x.get("checked")): R.err("isp-date", f"{pn}: checked")
            elif (today - datetime.date.fromisoformat(x["checked"])).days > 120: R.agg("warn", "isp-stale", "price checked over 120 days ago", pn)
            # FCC data has this technology for this provider? Otherwise pickPlan() never offers it.
            if acc and pid in fixed_pids and t != "satellite" and not (ISP_TECH_FAMILY[t] & techs_by_pid[pid]):
                R.agg("warn", "isp-tech-absent", "plan technology not in the provider's FCC filing, so the plan is never shown", f"{pn} ({t}; FCC has {sorted(TECH[c] for c in techs_by_pid[pid])})")
            if acc and t != "satellite" and is_num(dn):
                mx = max([acc["maxd"].get((pid, c), 0) for c in ISP_TECH_FAMILY[t]] or [0])
                if mx and dn > mx * 1.1 and t != "fixed_wireless":
                    R.agg("warn", "isp-faster-than-fcc", "plan faster than anything the provider files with the FCC for that technology (never shown)", f"{pn} {dn:g} > FCC max {mx:g}")
                if mx and dn > mx * 1.1 and t == "fixed_wireless":
                    R.agg("warn", "isp-fw-faster-than-fcc", "fixed-wireless plan speed above the provider's FCC-filed maximum (shown anyway: the site exempts 5G/satellite)", f"{pn} {dn:g} > FCC max {mx:g}")
            sigs[(x.get("name"),)] += 1; sigs[(t, dn, pr)] += 1
        for s, c in sigs.items():
            if c > 1: R.err("isp-dup", f"{nm}: duplicate plan {s}")
        # within one technology, a faster plan should not be cheaper (regular price basis)
        by_t = collections.defaultdict(list)
        for x in plans:
            if is_num(x.get("down")) and is_num(x.get("price")):
                reg = x["price_after"] if is_num(x.get("price_after")) else x["price"]
                by_t[x["tech"]].append((x["down"], reg, x["price"], x["name"]))
        for t, L in by_t.items():
            L.sort()
            for a, b in zip(L, L[1:]):
                if b[0] > a[0] and b[1] < a[1] - 0.01:
                    R.warn("isp-inversion", f"{nm}: {b[3]} ({b[0]:g} Mbps, ${b[1]}) costs less than slower {a[3]} ({a[0]:g} Mbps, ${a[1]}) - mixed promo/standard prices?")
    R.stat("plans from third-party sites", f"{third} of {nplans}")
    ns = d.get("national_share", {})
    miss = {m.get("provider_id") for m in d.get("missing", [])}
    for pid, v in ns.items():
        if not (is_num(v) and 0 <= v <= 1): R.err("isp-share", f"national_share {pid}={v}")
        if pid not in P and pid not in miss: R.err("isp-share", f"national_share lists {pid}, which is neither priced nor listed as missing")
    for pid in P:
        if pid not in ns: R.warn("isp-share", f"{pid} has no national_share")
    for m in d.get("missing", []):
        if not m.get("reason"): R.err("isp-missing", f"missing entry {m} without reason")
    # biggest providers without prices
    if acc:
        loc_by_pid = collections.Counter()
        for (pid, t), v in acc["served"].items():
            loc_by_pid[pid] = max(loc_by_pid[pid], v)
        unpriced = [(pid, v) for pid, v in loc_by_pid.most_common() if pid not in P][:10]
        top = lambda pid: sorted(acc["brands"][pid].items(), key=lambda kv: -kv[1])[0][0]
        R.info("largest terrestrial providers without prices: " + ", ".join(f"{top(pid)} ({pid}, {v:,} locations{', in missing[]' if pid in miss else ''})" for pid, v in unpriced))
        for m in d.get("missing", []):
            pid = m.get("provider_id")
            if pid in acc["brands"] and "brand" in (m.get("reason") or "").lower():
                R.warn("isp-missing-brand", f"missing[] says no consumer brand for {pid} {m.get('name')!r}, but the FCC data brands it {top(pid)!r}")
    R.flush()


# ----------------------------------------------------------------------------------------------- FCC counties
def check_fcc_counties(R, d, counties):
    R.sec("fcc/counties.json (carrier coverage by county)")
    if not isinstance(d, dict): return R.err("schema", "not an object")
    if d.get("_asof") != FCC_ASOF: R.err("fcc-asof", f"_asof {d.get('_asof')} != {FCC_ASOF}")
    nat = d.get("_nat", {})
    if set(nat) != {"att", "vz", "tm"}: R.err("fcc-nat", f"_nat carriers {sorted(nat)}")
    for k, v in nat.items():
        if not (isinstance(v, list) and len(v) == 2 and all(is_num(x) and 0 < x <= 100 for x in v) and v[1] <= v[0]):
            R.err("fcc-nat", f"_nat {k}={v}: need [outdoor, in-car] in 0-100 with in-car <= outdoor")
        elif not 20 <= v[0] <= 90: R.warn("fcc-nat", f"_nat {k} outdoor {v[0]}% of US area is outside 20-90%")
    keys = {k for k in d if not k.startswith("_")}
    R.stat("counties", len(keys))
    for g in sorted(keys):
        v = d[g]
        if not re.fullmatch(r"\d{5}", g): R.agg("error", "fcc-key", "bad county key", g); continue
        for c in ("att", "vz", "tm"):
            x = v.get(c)
            if not (isinstance(x, list) and len(x) == 2 and all(is_num(y) and 0 <= y <= 100 for y in x)):
                R.agg("error", "fcc-range", "value missing or outside 0-100", f"{g}.{c}={x}"); continue
            if x[1] > x[0] + 0.15: R.agg("error", "fcc-incar", "in-car coverage above outdoor coverage", f"{g}.{c}={x}")
        extra = set(v) - {"att", "vz", "tm", "e"}
        if extra: R.agg("error", "fcc-field", "unknown fields", f"{g}:{sorted(extra)}")
        if "e" in v and (v["e"] != 1 or not g.startswith("09")): R.agg("error", "fcc-e", "estimate flag outside Connecticut", g)
        if g.startswith("09") and g in counties and v.get("e") != 1:
            R.agg("error", "fcc-e", "CT planning region without the estimate flag (every region is estimated from former counties: DV-02)", g)
        if g[:2] in TERRITORY_FIPS: R.agg("warn", "fcc-territory", "territory county not on the map (harmless, unused)", g)
        elif g not in counties: R.agg("error", "fcc-unknown", "county not on the map", g)
    miss = sorted(set(counties) - keys)
    unexpected = [g for g in miss if g not in KNOWN_MISSING_FCC]
    if unexpected: R.err("fcc-missing", f"map counties without FCC values", unexpected)
    for g in miss:
        if g in KNOWN_MISSING_FCC: R.info(f"known missing: {g} ({KNOWN_MISSING_FCC[g]})")
    for g in KNOWN_MISSING_FCC:
        if g in keys: R.warn("fcc-known", f"{g} is listed as known-missing but now has data; drop it from KNOWN_MISSING_FCC")
    if any(k.startswith("09") and k in {"09001", "09003", "09005", "09007", "09009", "09011", "09013", "09015"} for k in keys):
        R.err("fcc-ct", "former CT counties present (should be planning regions)")
    zero = [g for g in keys if g in counties and all(d[g][c][0] == 0 for c in ("att", "vz", "tm"))]
    if zero: R.warn("fcc-zero", f"{len(zero)} map counties where no carrier files any 4G coverage", zero[:10])
    R.flush()


# ----------------------------------------------------------------------------------------------- FCC tiles
def near_any_state(sbox, lon, lat, m):
    """True where the point lies within m degrees of some state's bounding box"""
    ok = np.zeros(len(lon), dtype=bool)
    for b in sbox.values():
        if b: ok |= in_box(b, lon, lat, m)
    return ok


def check_chunks(R, d, ix, kinds, cols, tz, sub):
    """index.json vs chunk files; per-chunk shape. -> {kind: array rows [x, y, cols...]} (absolute tiles)"""
    out = {}
    n = 1 << ix["z"]; sh = tz - ix["z"]
    if ix.get("tz") != tz: R.err("chunk-tz", f"{d}: index tz {ix.get('tz')} != {tz}")
    for k, key in kinds.items():
        keys = shards.undelta(ix.get(key) or [])
        if any(b <= a for a, b in zip(keys, keys[1:])) or (keys and keys[0] < 0): R.err("chunk-index", f"{d} {k}: index keys not ascending")
        folder = os.path.join(d, sub(k))
        files = {f for f in os.listdir(folder) if re.fullmatch(r"\d+-\d+\.json", f)}
        want = {f"{q % n}-{q // n}.json" for q in keys}
        if files != want: R.err("chunk-files", f"{folder}: {len(files - want)} chunk files not in the index, {len(want - files)} listed but missing", sorted(files ^ want)[:5])
        rows = []
        for q in keys:
            cx, cy = q % n, q // n
            c = load(R, os.path.join(folder, f"{cx}-{cy}.json"))
            if c is None: continue
            L = len(c.get("x", []))
            if not L or any(len(c.get(x, [])) != L for x in ["y"] + [x for x in cols if x != "q"]) or ("q" in cols and (len(c["q"]) != 6 or any(len(a) != L for a in c["q"]))):
                R.agg("error", "chunk-shape", "empty chunk or columns of different length", f"{sub(k)}/{cx}-{cy}"); continue
            xy = shards.chunk_xy(c)
            if any(b < 0 for b in c["y"]) or any(a <= 0 and b == 0 and i for i, (a, b) in enumerate(zip(c["x"], c["y"]))) or any(a < 0 for a in c["x"]):
                R.agg("error", "chunk-order", "squares not strictly sorted by row then column", f"{sub(k)}/{cx}-{cy}")
            if max(x for x, _ in xy) >= 1 << sh or max(y for _, y in xy) >= 1 << sh:
                R.agg("error", "chunk-range", "square outside its chunk", f"{sub(k)}/{cx}-{cy}")
            vals = [c[x] for x in cols if x != "q"] + (c["q"] if "q" in cols else [])
            for i, (x, y) in enumerate(xy):
                rows.append([(cx << sh) + x, (cy << sh) + y] + [v[i] for v in vals])
        out[k] = np.asarray(rows, dtype=np.float64).reshape(-1, 2 + len(cols) + (5 if "q" in cols else 0))
    return out


def check_fcc_tiles(R, root, sbox, full):
    R.sec("fcc/tiles (carrier coverage squares, zoom 14, zoom-9 chunks)")
    d = os.path.join(root, "data", "fcc", "tiles")
    legacy = [f for f in os.listdir(d) if re.fullmatch(r"[A-Z]{2}\.json", f)]
    if legacy: R.err("fcct-legacy", f"old state files left next to the chunks (no loader reads them): {sorted(legacy)[:5]}")
    ix = load(R, os.path.join(d, "index.json"))
    if ix is None: return
    if ix.get("asof") != FCC_ASOF: R.err("fcct-asof", f"index asof {ix.get('asof')} != {FCC_ASOF}")
    a = check_chunks(R, d, ix, {"c": "k"}, ["q"], 14, lambda k: "")["c"]
    asofs = collections.Counter()
    for f in glob_chunks(d):
        asofs[json.load(open(f)).get("asof")] += 1
    if set(asofs) != {FCC_ASOF}: R.err("fcct-asof", f"chunk asof values {dict(asofs)}")
    R.flush()
    if not len(a): R.err("fcct-empty", "no squares"); return
    x, y = a[:, 0].astype(np.int64), a[:, 1].astype(np.int64); q = a[:, 2:8].astype(np.int64)
    N = 1 << 14
    if x.min() < 0 or x.max() >= N or y.min() < 0 or y.max() >= N: R.err("fcct-range", "x/y outside zoom-14 grid")
    if q.min() < 0 or q.max() > 20: R.err("fcct-v", "share step outside 0..20")
    bad = (q[:, 3:] > q[:, :3]).any(axis=1)
    if bad.any(): R.err("fcct-incar", f"{int(bad.sum())} squares with in-car share above outdoor share")
    z0 = int((q.sum(axis=1) == 0).sum())
    if z0: R.warn("fcct-zero", f"{z0} squares stored with all six values 0 (coverage rounds to 0%; harmless, could be dropped)")
    u = np.unique(y * N + x)
    if len(u) != len(x): R.err("fcct-dup", f"{len(x) - len(u)} duplicate squares")
    lon = (x + 0.5) / N * 360 - 180
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 0.5) / N))))
    # coverage legitimately extends over lakes, bays and sounds the land-only map shapes leave out
    far = ~near_any_state(sbox, lon, lat, 0.5)
    if far.any(): R.err("fcct-geo", f"{int(far.sum())} squares more than 0.5 deg outside every state's bounding box")
    R.stat("squares", len(x)); R.stat("chunks", len(shards.undelta(ix["k"])))
    R.flush()


def glob_chunks(d):
    return [os.path.join(d, f) for f in os.listdir(d) if re.fullmatch(r"\d+-\d+\.json", f)]


# ----------------------------------------------------------------------------------------------- Ookla
def check_ookla(R, root, counties, sbox):
    R.sec("counties.json + tiles (Ookla measured speeds)")
    c = load(R, os.path.join(root, "data", "counties.json"))
    if not c: return
    if set(c) != set(counties): R.err("ookla-keys", f"county keys differ from the map: {sorted(set(c) ^ set(counties))[:10]}")
    tests_by_state = collections.Counter()
    for g, v in c.items():
        if v.get("s") != STFIPS.get(g[:2]): R.agg("error", "ookla-state", "state code does not match GEOID", g)
        if not v.get("n"): R.agg("error", "ookla-name", "no county name", g)
        if counties.get(g, {}).get("NAME") and not v["n"].startswith(counties[g]["NAME"].split(" ")[0]):
            R.agg("warn", "ookla-name", "county name differs from the map's", f"{g}: {v['n']} vs {counties[g]['NAME']}")
        for k, lim in (("m", 3000), ("f", 5000)):
            a = v.get(k)
            if a is None: R.agg("warn", "ookla-none", f"no {'mobile' if k == 'm' else 'home'} speed tests in the county", g); continue
            if not (isinstance(a, list) and len(a) == 6 and all(is_num(x) for x in a)):
                R.agg("error", "ookla-shape", "array is not 6 numbers", f"{g}.{k}"); continue
            dn, upl, lat, tests, dev, tiles = a
            if not (0 <= dn <= lim and 0 <= upl <= lim and 0 <= lat <= 3000): R.agg("error", "ookla-range", "speed/latency out of range", f"{g}.{k}={a}")
            if not (tests >= 1 and 1 <= dev and tiles >= 1 and tiles <= tests): R.agg("error", "ookla-counts", "tests/devices/tiles inconsistent", f"{g}.{k}={a}")
            if dev > tests: R.agg("warn", "ookla-dev", "more devices than tests", f"{g}.{k}={a}")
            if tests < 10: R.agg("warn", "ookla-thin", f"county {'mobile' if k == 'm' else 'home'} average from fewer than 10 tests", f"{g}.{k} ({int(tests)} tests)")
            tests_by_state[(v.get("s"), k)] += tests
    R.flush()
    d = os.path.join(root, "data", "tiles")
    legacy = [f for f in os.listdir(d) if re.fullmatch(r"[A-Z]{2}\.json", f)]
    if legacy: R.err("ookt-legacy", f"old state files left next to the chunks (no loader reads them): {sorted(legacy)[:5]}")
    ix = load(R, os.path.join(d, "index.json"))
    if ix is None: return
    rows = check_chunks(R, d, ix, {"m": "m", "f": "f"}, ["d", "u", "n"], 16, lambda k: k)
    N = 1 << 16; tot = 0
    for k in ("m", "f"):
        a = rows[k].astype(np.int64); tot += len(a)
        if not len(a): R.err("ookt-empty", f"{k}: no squares"); continue
        x, y, dn, upl, tests = a.T
        if x.min() < 0 or x.max() >= N or y.min() < 0 or y.max() >= N: R.err("ookt-range", f"{k}: x/y outside zoom-16 grid")
        if (tests < 1).any(): R.err("ookt-tests", f"{k}: tile with < 1 test")
        if (dn < 0).any() or (upl < 0).any(): R.err("ookt-speed", f"{k}: negative speed")
        hi = int((dn > 5000).sum())
        if hi: R.warn("ookt-speed", f"{k}: {hi} tiles average over 5 Gbps down")
        u = np.unique(y * N + x)
        if len(u) != len(x): R.err("ookt-dup", f"{k}: {len(x) - len(u)} duplicate tiles")
        want = sum(v for (st, kk), v in tests_by_state.items() if kk == k)
        if int(tests.sum()) != int(want):
            R.err("ookt-sum", f"{k}: tile tests {int(tests.sum())} != county tests {int(want)}")
        lon = (x + 0.5) / N * 360 - 180
        lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 0.5) / N))))
        far = ~near_any_state(sbox, lon, lat, 0.3)
        if far.any(): R.err("ookt-geo", f"{k}: {int(far.sum())} tiles more than 0.3 deg outside every state's bounding box")
    R.stat("chunks", len(shards.undelta(ix["m"])) + len(shards.undelta(ix["f"])))
    R.stat("tiles", tot)
    R.flush()


# ----------------------------------------------------------------------------------------------- data/perf
def check_perf(R, root, counties):
    """data/perf/counties.json: FCC on-the-ground mobile test and challenge outcomes per county and carrier
    (pipeline/build_perf.py, format in pipeline/README_perf.md). Optional: skipped when the folder is absent."""
    p = os.path.join(root, "data", "perf", "counties.json")
    if not os.path.exists(p): return
    R.sec("perf/counties.json (FCC measured mobile outcomes)")
    d = load(R, p)
    if not isinstance(d, dict): return
    meta = d.get("_meta") or {}
    mh = meta.get("min_hex")
    if not (isinstance(mh, int) and mh >= 1): R.err("perf-meta", f"_meta.min_hex must be a positive int, got {mh!r}")
    per = meta.get("period")
    if not (isinstance(per, list) and len(per) == 2 and all(is_date(x) for x in per) and per[0] <= per[1]):
        R.err("perf-meta", f"_meta.period must be [first, last] dates, got {per!r}")
    for k in ("source", "license", "built"):
        if not meta.get(k): R.err("perf-meta", f"_meta.{k} missing")
    if not https(meta.get("source_url")): R.err("perf-meta", "_meta.source_url must be https")
    size = os.path.getsize(p)
    if size > 500_000: R.warn("perf-size", f"{size} bytes: split by state before the site loads it")
    hexes = 0
    for g, v in d.items():
        if g == "_meta": continue
        if not re.fullmatch(r"\d{5}", g) or not (g in counties or g[:2] in TERRITORY_FIPS):
            R.agg("error", "perf-geoid", "key is not a map county or territory county", g); continue
        if not isinstance(v, dict) or not v or set(v) - {"att", "vz", "tm"}:
            R.agg("error", "perf-carrier", "carriers must be att/vz/tm and non-empty", g); continue
        for k, x in v.items():
            if not isinstance(x, dict) or not x or set(x) - {"g", "c"}:
                R.agg("error", "perf-shape", "carrier entry must hold g and/or c", f"{g}.{k}"); continue
            for t, a in (x.get("g") or {}).items():
                ok = (isinstance(a, list) and len(a) == 6 and all(isinstance(n, int) for n in a[:2])
                      and is_date(a[3]) and is_date(a[4]) and is_date(a[5]) and a[4] <= a[5])
                if not ok or not re.fullmatch(r"[45]G( \d+/\d+)?", t):
                    R.agg("error", "perf-shape", "tier must be [tested, failed, pct|null, vintage, first, last]", f"{g}.{k}.{t}={a}"); continue
                n, f, pct = a[0], a[1], a[2]
                if not (n >= 1 and 0 <= f <= n): R.agg("error", "perf-counts", "need tested >= 1 and 0 <= failed <= tested", f"{g}.{k}.{t}={a}")
                if n < (mh or 1) and pct is not None:
                    R.agg("error", "perf-minsample", f"pass % published under the {mh}-hexagon minimum", f"{g}.{k}.{t}={a}")
                if n >= (mh or 1) and not (is_num(pct) and abs(pct - round(100 * (n - f) / n, 1)) < 0.05):
                    R.agg("error", "perf-pct", "pass % does not match tested/failed", f"{g}.{k}.{t}={a}")
                if isinstance(per, list) and len(per) == 2 and not (per[0] <= a[4] and a[5] <= per[1]):
                    R.agg("error", "perf-period", "dates outside _meta.period", f"{g}.{k}.{t}={a}")
                hexes += n
            c = x.get("c")
            if c is not None:
                if not (isinstance(c, list) and len(c) == 4 and all(isinstance(n, int) and n >= 0 for n in c[:2])
                        and c[0] + c[1] >= 1 and is_date(c[2]) and is_date(c[3]) and c[2] <= c[3]):
                    R.agg("error", "perf-shape", "challenges must be [upheld, overturned, first, last]", f"{g}.{k}.c={c}")
    R.stat("counties", len(d) - 1)
    R.stat("hexagon verdicts", hexes)
    R.flush()


# ----------------------------------------------------------------------------------------------- zip2county, places
def check_zip(R, z, counties):
    R.sec("zip2county.json")
    if not isinstance(z, dict): return R.err("schema", "not an object")
    R.stat("ZIPs", len(z))
    bad = [k for k in z if not re.fullmatch(r"\d{5}", k)]
    if bad: R.err("zip-key", "ZIP keys not 5 digits", bad[:10])
    terr = collections.Counter(v[:2] for v in z.values() if v[:2] in TERRITORY_FIPS)
    unk = sorted({v for v in z.values() if v not in counties and v[:2] not in TERRITORY_FIPS})
    if unk: R.err("zip-county", f"{len(unk)} county values not on the map", unk[:10])
    if terr: R.warn("zip-territory", f"{sum(terr.values())} territory ZIPs map to counties that are not on the map or in any dataset (PR {terr.get('72', 0)}, others {sum(terr.values()) - terr.get('72', 0)}): ZIP search there finds nothing", )
    old_ct = sorted({v for v in z.values() if v in {"09001", "09003", "09005", "09007", "09009", "09011", "09013", "09015"}})
    if old_ct: R.err("zip-ct", "CT ZIPs map to former counties, not planning regions", old_ct)
    unused = sorted(set(counties) - set(z.values()))
    if unused: R.info(f"{len(unused)} map counties have no ZIP pointing at them (VA independent cities etc.): {unused[:8]}...")
    # ZIP's state prefix sanity: first digit ranges by state (USPS); flag ZIPs whose county state is far off
    zp = {"0": {"CT", "MA", "ME", "NH", "NJ", "PR", "RI", "VT", "VI", "NY"}, "1": {"DE", "NY", "PA"}, "2": {"DC", "MD", "NC", "SC", "VA", "WV"},
          "3": {"AL", "FL", "GA", "MS", "TN"}, "4": {"IN", "KY", "MI", "OH"}, "5": {"IA", "MN", "MT", "ND", "SD", "WI"},
          "6": {"IL", "KS", "MO", "NE"}, "7": {"AR", "LA", "OK", "TX"}, "8": {"AZ", "CO", "ID", "NM", "NV", "UT", "WY"},
          "9": {"AK", "CA", "HI", "OR", "WA"}}
    for k, v in z.items():
        st = STFIPS.get(v[:2])
        if st and st not in zp.get(k[0], set()): R.agg("warn", "zip-state", "ZIP's first digit does not match its county's state", f"{k}->{v} ({st})")
    R.flush()


def check_places(R, p, sbox):
    R.sec("places.json (place-name search)")
    if not isinstance(p, list): return R.err("schema", "not a list")
    R.stat("places", len(p))
    seen = set(); norm = collections.Counter()
    for r in p:
        if not (isinstance(r, list) and len(r) == 4 and isinstance(r[0], str) and r[1] in USPS and is_num(r[2]) and is_num(r[3])):
            R.agg("error", "place-shape", "row is not [name, state, lat, lon] in 50+DC", str(r)[:60]); continue
        if (r[0], r[1]) in seen: R.agg("warn", "place-dup", "two places with the same name in one state: map search always picks the first", f"{r[0]}, {r[1]}")
        seen.add((r[0], r[1]))
        b = sbox.get(r[1])
        if b and not in_box(b, r[3], r[2], 0.3): R.agg("error", "place-geo", "point far outside its state's bounding box", f"{r[0]}, {r[1]} ({r[2]}, {r[3]})")
        elif b and not in_box(b, r[3], r[2], 0.02): R.agg("warn", "place-geo-gap", "place outside the map's state outline (island the simplified map drops); the map marks a point on blank sea", f"{r[0]}, {r[1]} ({r[2]}, {r[3]})")
        key = (re.sub(r" (city|town|village|cdp|borough|municipality)$", "", r[0].lower()), r[1])
        norm[key] += 1
    amb = sum(1 for k, c in norm.items() if c > 1)
    R.stat("search names shared by 2+ places in a state (after map.js drops 'city', 'CDP', ...)", amb)
    R.flush()


# ----------------------------------------------------------------------------------------------- future, donate
def check_future(R, root):
    R.sec("future/ (funded builds)")
    d = os.path.join(root, "data", "future")
    ix = load(R, os.path.join(d, "index.json"))
    stt = load(R, os.path.join(d, "states.json"))
    if ix:
        if not is_date(ix.get("asof")): R.err("fut-asof", "index asof")
        for s in ix.get("sources", []):
            if not (s.get("name") and https(s.get("url")) and is_date(s.get("date"))): R.err("fut-src", f"bad source {s}")
        shards = {f[:-5] for f in os.listdir(d) if re.fullmatch(r"\d{5}\.json", f)}
        listed = set(ix.get("counties", []))
        if shards != listed: R.err("fut-index", f"index counties and shard files differ: {sorted(shards ^ listed)[:10]}")
        R.stat("county shards", len(shards))
        if not shards: R.warn("fut-empty", "no county shards: 'coming soon' is empty for every address (see README_future.md)")
        for c in sorted(shards):
            sh = load(R, os.path.join(d, c + ".json")) or {}
            for it in sh.get("items", []):
                ok = (it.get("kind") in {"BEAD", "RDOF", "ReConnect", "CPF", "state_grant", "announced"} and
                      it.get("tech") in {"fiber", "fixed_wireless", "satellite", "cable", "other"} and
                      it.get("status") in {"awarded", "under_construction", "completed", "defaulted", "announced"} and
                      it.get("scope") in {"location", "block", "block_group", "county", "city"} and https(it.get("source")) and is_date(it.get("source_date")))
                if not ok: R.agg("error", "fut-item", "item fails schema", f"{c}:{it.get('provider')}")
    if stt:
        if ix and stt.get("asof") != ix.get("asof"): R.warn("fut-asof", f"states.json asof {stt.get('asof')} != index asof {ix.get('asof')}")
        for st, v in stt.get("states", {}).items():
            tsum = sum((v.get("tech") or {}).values())
            if v.get("locations") and abs(tsum - v["locations"]) > max(5, 0.01 * v["locations"]):
                R.agg("warn", "fut-tech-sum", "technology split does not add up to funded locations", f"{st}: {tsum} vs {v['locations']}")
            if is_num(v.get("bead_cost_usd")) and is_num(v.get("allocation_usd")) and v["bead_cost_usd"] > v["allocation_usd"] * 1.001:
                R.agg("error", "fut-cost", "BEAD cost above allocation", st)
            if not (https(v.get("source")) and is_date(v.get("ntia_updated"))): R.agg("error", "fut-src", "state without https source / date", st)
        R.stat("states with BEAD totals", len(stt.get("states", {})))
    R.flush()


def check_donate(R, d):
    R.sec("donate.json")
    if not isinstance(d, dict): return R.err("schema", "not an object")
    urls = []
    def walk(x, path):
        if isinstance(x, dict):
            for k, v in x.items():
                if k == "url" or k.endswith("_url"): urls.append((path + "." + k, v))
                walk(v, path + "." + k)
        elif isinstance(x, list):
            for i, v in enumerate(x): walk(v, f"{path}[{i}]")
    walk(d, "")
    for p, u in urls:
        if u and not https(u): R.err("donate-url", f"{p}: non-https URL (the page hides it)")
    for grp in (d.get("one_time", {}).get("presets", []), d.get("monthly", [])):
        for r in grp:
            if not (is_num(r.get("amount_usd")) and r["amount_usd"] > 0): R.err("donate-amt", f"bad amount {r}")
    live = [p for p, u in urls if u]
    R.stat("live payment links", len(live))
    if not live: R.info("no payment links yet: the page shows 'Donations open soon' (expected per docs/donate-plan.md)")
    if not d.get("costs_confirmed"): R.warn("donate-costs", "costs_confirmed is false: the cost table is an estimate")
    R.flush()


# ----------------------------------------------------------------------------------------------- isp_reliability.json
def check_isp_reliability(R, root, isp):
    """Reliability / fine-print data per ISP (docs/research/why-att/A4-isp-reliability.md)."""
    R.sec("isp_reliability.json (ISP reliability and fine print)")
    d = load(R, os.path.join(root, "data", "isp_reliability.json"), required=False)
    if d is None: return
    if not isinstance(d, dict): return R.err("rel-schema", "not an object")
    if not is_date(d.get("checked")): R.err("rel-date", "checked missing or not YYYY-MM-DD")
    P = d.get("providers")
    if not isinstance(P, dict) or not P: return R.err("rel-schema", "providers missing or empty")
    known = set((isp or {}).get("providers", {})) | {m.get("provider_id") for m in (isp or {}).get("missing", [])}
    R.stat("providers", len(P))
    def urls(x, path):
        if isinstance(x, dict):
            for k, v in x.items(): yield from urls(v, f"{path}.{k}")
        elif isinstance(x, list):
            for i, v in enumerate(x): yield from urls(v, f"{path}[{i}]")
        elif isinstance(x, str) and re.match(r"^[a-z][a-z0-9+.-]*://", x, re.I):
            yield path, x
    for pid, p in P.items():
        nm = (p or {}).get("name") or pid
        if not re.fullmatch(r"\d{6}", pid): R.err("rel-pid", f"{nm}: {pid!r} is not a 6-digit FCC provider_id")
        elif isp and pid not in known: R.err("rel-pid", f"{nm}: provider_id {pid} is not in isp_plans.json (providers or missing)")
        if not isinstance(p, dict): R.err("rel-schema", f"{pid}: not an object"); continue
        if not p.get("name"): R.err("rel-schema", f"{pid}: name missing")
        if not is_date(p.get("as_of")): R.err("rel-asof", f"{nm}: as_of missing or not YYYY-MM-DD")
        src = p.get("src")
        if not isinstance(src, dict) or not src: R.err("rel-src", f"{nm}: src must be a non-empty object of URLs")
        else:
            for k, u in src.items():
                if not https(u): R.err("rel-url", f"{nm}: src.{k} is not an https URL: {u!r}")
        for path, u in urls({k: v for k, v in p.items() if k != "src"}, pid):
            if not https(u): R.err("rel-url", f"{path}: non-https URL {u!r}")
        for o in p.get("outages") or []:
            if not https(o.get("source")): R.err("rel-url", f"{nm}: outage {o.get('date')} needs an https source")
        a = p.get("acsi") or {}
        if a.get("score") is not None and not (is_num(a["score"]) and 0 <= a["score"] <= 100):
            R.err("rel-acsi", f"{nm}: ACSI score {a.get('score')!r} not 0-100")
        for j in p.get("jdpower") or []:
            if not (isinstance(j.get("rank"), int) and j["rank"] >= 1): R.err("rel-jdp", f"{nm}: J.D. Power rank {j.get('rank')!r} not a positive integer")
            if not j.get("region"): R.err("rel-jdp", f"{nm}: J.D. Power entry without region")
        m = p.get("mba") or {}
        pct = m.get("actual_vs_advertised_pct")
        if pct is not None and not (is_num(pct) and 0 < pct <= 300): R.err("rel-mba", f"{nm}: actual_vs_advertised_pct {pct!r} implausible")
        lat = m.get("latency_ms")
        if lat is not None and not (is_num(lat) and 0 < lat < 2000): R.err("rel-mba", f"{nm}: latency_ms {lat!r} implausible")
    R.flush()


# ----------------------------------------------------------------------------------------------- plan_features.json
PF_FIELDS = ("priority_gb", "priority_after", "hotspot_gb", "hotspot_after", "video", "g5", "intl", "wifi_calling",
             "esim", "byod", "prepaid", "term", "perks", "throttle", "support")
PF_ENUM = {"priority_after": {"same as postpaid", "below postpaid", "lowest"}, "video": {"SD", "480p", "720p", "1080p", "4K"},
           "g5": {"5g", "5g_midband"}}


def check_plan_features(R, root, plans):
    """Wireless plan features: every key a plans.json plan, valid enums, and an https source for every non-null field."""
    R.sec("plan_features.json (wireless plan features)")
    d = load(R, os.path.join(root, "data", "plan_features.json"), required=False)
    if d is None: return
    if not isinstance(d, dict) or not isinstance(d.get("plans"), dict): return R.err("pf-schema", "plans object missing")
    if not is_date(d.get("checked")): R.err("pf-date", "checked missing or not YYYY-MM-DD")
    keys = {f"{p.get('c')}|{p.get('p')}" for p in (plans or {}).get("plans", []) + (plans or {}).get("att", [])}
    R.stat("plans with features", len(d["plans"]))
    if plans:
        absent = sorted(keys - set(d["plans"]))
        if absent: R.warn("pf-missing", f"{len(absent)} plans.json plans have no features", absent)
    nn = 0
    for k, f in d["plans"].items():
        if plans and k not in keys: R.err("pf-key", f"{k}: not a plan in plans.json")
        if not isinstance(f, dict): R.err("pf-schema", f"{k}: not an object"); continue
        src, notes = f.get("src") or {}, f.get("notes") or {}
        if not is_date(f.get("as_of")): R.err("pf-date", f"{k}: as_of missing or not YYYY-MM-DD")
        for u in src.values():
            if not https(u): R.err("pf-url", f"{k}: source is not an https URL: {u!r}")
        for fld in PF_FIELDS:
            if fld not in f: R.err("pf-field", f"{k}: missing {fld} (use null + notes)"); continue
            v = f[fld]
            if v is None:
                if not notes.get(fld): R.err("pf-note", f"{k}: {fld} is null without a note")
                continue
            nn += 1
            if not https(src.get(fld)): R.err("pf-src", f"{k}: {fld} has no https source")
            ok = {"priority_gb": lambda x: x == "unlimited" or (is_num(x) and x >= 0),
                  "hotspot_gb": lambda x: x == "unlimited" or (is_num(x) and x >= 0),
                  "intl": lambda x: isinstance(x, dict) and set(x) == {"ca_mx", "other"},
                  "perks": lambda x: isinstance(x, list) and all(isinstance(s, str) for s in x),
                  "support": lambda x: isinstance(x, list) and set(x) <= {"stores", "phone", "chat", "online"}}.get(fld)
            if fld in PF_ENUM: ok = lambda x, e=PF_ENUM[fld]: x in e
            elif fld in ("wifi_calling", "esim", "byod", "prepaid"): ok = lambda x: isinstance(x, bool)
            elif ok is None: ok = lambda x: isinstance(x, str) and x.strip() != ""
            if not ok(v): R.err("pf-enum", f"{k}: {fld}={v!r} not valid")
    if d["plans"]: R.stat("feature fields non-null", f"{100 * nn / (len(d['plans']) * len(PF_FIELDS)):.0f}%")
    R.flush()


# ----------------------------------------------------------------------------------------------- cross-dataset + manifest
def check_cross(R, root, data, acc):
    R.sec("cross-dataset consistency")
    fcc, plans, isp, taxes, ix = data["fcc"], data["plans"], data["isp"], data["taxes"], data["future_ix"]
    if fcc and acc and acc["summary_file"] and fcc.get("_file") not in acc["summary_file"]:
        R.err("x-fccfile", f"fixed shards cite {list(acc['summary_file'])}, fcc/counties.json cites {fcc.get('_file')} (different FCC releases)")
    # dates printed in the front-end code must match the data
    for js in ("fixed.js",):
        txt = open(os.path.join(root, js), encoding="utf-8").read()
        m = re.search(r"as of (\d{4}-\d{2}-\d{2})", txt)
        if m and m.group(1) != FCC_ASOF: R.err("x-jsdate", f"{js} says as of {m.group(1)}, data is {FCC_ASOF}")
    if plans and isp and plans.get("checked") != isp.get("checked"):
        R.warn("x-checked", f"wireless prices checked {plans.get('checked')}, home internet {isp.get('checked')}")
    if plans:
        bad = [f"{p['c']} / {p['p']}" for p in plans.get("plans", []) + plans.get("att", []) if p.get("checked") != plans.get("checked")]
        if bad: R.warn("x-checked", "plans checked on a different date from the file", bad)
    if isp:
        ds = collections.Counter(x.get("checked") for p in isp.get("providers", {}).values() for x in p.get("plans", []))
        if len(ds) > 1 or isp.get("checked") not in ds: R.warn("x-checked", f"isp plan dates {dict(ds)} vs file {isp.get('checked')}")
    if taxes and plans and taxes.get("checked") != plans.get("checked"): R.warn("x-checked", "taxes and plans checked on different dates")
    # manifest
    man = load(R, os.path.join(root, "data", "manifest.json"), required=False)
    if man:
        ids = set()
        for m in man.get("datasets", []):
            for k in ("id", "title", "path", "source", "source_url", "as_of", "built", "checked", "coverage", "notes"):
                if k not in m: R.err("manifest-field", f"{m.get('id')}: missing {k}")
            if m.get("id") in ids: R.err("manifest-dup", f"duplicate id {m.get('id')}")
            ids.add(m.get("id"))
            path = m.get("path", "")
            if not (os.path.exists(os.path.join(root, path.replace("{ST}", "CA").replace("{county5}", "01001")))):
                R.err("manifest-path", f"{m.get('id')}: path {path} does not exist")
            for k in ("as_of", "built", "checked"):
                v = m.get(k)
                if v is not None and not (is_date(v) or re.fullmatch(r"\d{4}(-\d{2})?", str(v))):
                    R.err("manifest-date", f"{m.get('id')}: {k}={v!r}")
            u = m.get("source_url")
            if u is not None and not https(u): R.err("manifest-url", f"{m.get('id')}: source_url must be https")
        want = {"fixed": FCC_ASOF, "fcc-counties": FCC_ASOF, "fcc-tiles": FCC_ASOF,
                "plans": plans and plans.get("checked"), "isp-plans": isp and isp.get("checked"),
                "taxes": taxes and taxes.get("checked"), "future": ix and ix.get("asof")}
        byid = {m.get("id"): m for m in man.get("datasets", [])}
        for k, v in want.items():
            if k not in byid: R.err("manifest-missing", f"manifest has no entry {k}")
            elif v and v not in (byid[k].get("as_of"), byid[k].get("checked")):
                R.err("manifest-stale", f"manifest {k}: as_of {byid[k].get('as_of')} / checked {byid[k].get('checked')} but data says {v}")
        listed = {m.get("path", "").split("/")[1] if m.get("path", "").count("/") else m.get("path") for m in man.get("datasets", [])}
        R.stat("manifest datasets", len(byid))
    else:
        R.warn("manifest", "data/manifest.json missing")
    R.flush()


# ----------------------------------------------------------------------------------------------- main
def check_version(R, root):
    R.sec("version.json (cache-busting hashes the loaders append as ?v=)")
    v = load(R, os.path.join(root, "data", "version.json"))
    if v is None: return
    got, want = v.get("data") or {}, shards.version_map(root)
    stale = sorted(k for k in want if got.get(k) != want[k])
    if stale: R.err("version-stale", "data/version.json does not match the data: browsers would keep the old files a year. Run python3 pipeline/reshard.py --version", stale)
    extra = sorted(set(got) - set(want))
    if extra: R.warn("version-extra", "prefixes in version.json that no loader versions", extra)
    # total site file count (Cloudflare Pages limit 20,000 files)
    n = sum(len([f for f in fs if not f.startswith(".")]) for dp, dn, fs in os.walk(root) if not any(x in dp for x in ("node_modules", "test-results", ".git", "playwright-report", "__pycache__", "snapshots")))
    R.stat("site files", n)
    if n > 19000: R.err("site-files", f"{n} files: Cloudflare Pages allows 20,000 per deployment")
    R.flush()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument("--full", action="store_true")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--json")
    ap.add_argument("--today", default=datetime.date.today().isoformat())
    ap.add_argument("--fcc-list", default=None, help="saved FCC listAvailabilityData response, to check provider ids exist")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    root = a.root; today = datetime.date.fromisoformat(a.today)
    R = Report(a.quiet)
    t0 = time.time()
    D = lambda *p: os.path.join(root, "data", *p)
    topo = load(R, D("us.topo.json"))
    if topo is None:
        print("cannot continue without us.topo.json"); return 1
    counties, cbox, sbox = check_topo(R, topo)
    ct_regions = json.load(open(os.path.join(root, "pipeline", "ct_regions.json")))
    data = dict(plans=load(R, D("plans.json")), taxes=load(R, D("taxes.json")), isp=load(R, D("isp_plans.json")),
                fcc=load(R, D("fcc", "counties.json")), future_ix=load(R, D("future", "index.json"), required=False))
    if data["plans"]: check_plans(R, data["plans"], today)
    if data["taxes"]: check_taxes(R, data["taxes"], today)
    acc = check_fixed(R, root, counties, a.full, ct_regions)
    fcc_names = None
    if a.fcc_list and os.path.exists(a.fcc_list):
        fcc_names = collections.defaultdict(set)
        for e in json.load(open(a.fcc_list))["data"]:
            if e.get("provider_id"): fcc_names[e["provider_id"]].add(e.get("provider_name"))
    if data["isp"]: check_isp(R, data["isp"], acc, fcc_names, today)
    if data["fcc"]: check_fcc_counties(R, data["fcc"], counties)
    check_fcc_tiles(R, root, sbox, a.full)
    check_ookla(R, root, counties, sbox)
    check_perf(R, root, counties)
    z = load(R, D("zip2county.json"))
    if z: check_zip(R, z, counties)
    p = load(R, D("places.json"))
    if p: check_places(R, p, sbox)
    check_future(R, root)
    dn = load(R, D("donate.json"))
    if dn: check_donate(R, dn)
    check_isp_reliability(R, root, data["isp"])
    check_plan_features(R, root, data["plans"])
    check_research(R, root, today)
    check_cross(R, root, data, acc)
    check_version(R, root)
    e, w = R.counts()
    print(f"\n{'FULL' if a.full else 'CI'} validation finished in {time.time() - t0:.0f}s: {e} error(s), {w} warning(s)")
    if a.json:
        with open(a.json, "w") as f:
            json.dump({"errors": e, "warnings": w, "stats": R.stats,
                       "items": [dict(level=l, section=s, code=c, message=m, examples=x) for l, s, c, m, x in R.items]}, f, indent=1)
    return 1 if e or (a.strict and w) else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        import traceback; traceback.print_exc(); sys.exit(2)
