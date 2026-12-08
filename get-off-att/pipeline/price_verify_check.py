#!/usr/bin/env python3
"""Re-check docs/research/contest/price-verify.json against the current snapshots.

Every MATCH / DIFFERENT record carries the quote it was judged on and the snapshot it came from. After
pipeline/price_snapshot.py has refreshed the snapshots, this script reports each record whose quote can no longer
be found in its snapshot (the carrier changed the page), so a person re-reads only those claims.

  python3 pipeline/price_verify_check.py            # report; exit 1 if any quote is missing
  python3 pipeline/price_verify_check.py --quiet    # only the summary line

A quote may join several fragments of one page with " ... " or " | "; each fragment must appear (whitespace and
case are ignored).
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SNAP = os.path.join(HERE, "snapshots")
VERIFY = os.path.join(ROOT, "docs", "research", "contest", "price-verify.json")


def norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", s).strip().lower()


def fragments(quote):
    return [f for f in (x.strip(" .") for x in re.split(r"\s+(?:\.\.\.|\|)\s+", quote)) if len(f) >= 3]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    d = json.load(open(VERIFY))
    cache, missing, checked = {}, [], 0
    for r in d["records"]:
        if r["verdict"] not in ("MATCH", "DIFFERENT") or not r.get("quote") or not r.get("snapshot"):
            continue
        checked += 1
        files = r["snapshot"] if isinstance(r["snapshot"], list) else [r["snapshot"]]
        text = ""
        for f in files:
            if f not in cache:
                p = os.path.join(SNAP, f)
                cache[f] = norm(open(p, encoding="utf8").read()) if os.path.exists(p) else ""
            text += " " + cache[f]
        flat = re.sub(r"[|]", " ", text)
        gone = [f for f in fragments(r["quote"]) if norm(f) not in text and norm(f) not in flat]
        if gone:
            missing.append((r["id"], r["what"], files, gone))
    if not a.quiet:
        for i, w, f, g in missing:
            print(f"  QUOTE GONE  #{i} {w} [{', '.join(f)}]: {g[0][:90]!r}")
    print(f"{checked} quoted records checked, {len(missing)} with a quote no longer in its snapshot")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
