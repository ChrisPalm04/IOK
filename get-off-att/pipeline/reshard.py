"""Re-shard the published data into the small-file layout of pipeline/shards.py, without downloading.

Usage: python3 pipeline/reshard.py [--root SITE_ROOT] [--keep-old] [--version]
  - data/tiles/{ST}.json      -> data/tiles/index.json + data/tiles/{m|f}/{cx}-{cy}.json
  - data/fcc/tiles/{ST}.json  -> data/fcc/tiles/index.json + data/fcc/tiles/{cx}-{cy}.json
  - data/fixed/{c5}.json      -> same file (whole, or a county head) + data/fixed/{c5}/{i}.json
  - writes data/version.json
Every dataset is decoded again after writing and compared with the input (same squares and values,
same block records); the old state files are deleted only when they match (unless --keep-old).
Idempotent: a dataset already in the new layout is re-encoded from that layout. --version only
rewrites data/version.json (run it after any data change under a versioned prefix).
"""
import argparse, glob, json, os, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shards  # noqa: E402

ST = "[A-Z][A-Z].json"


def ookla(root, keep):
    d = os.path.join(root, "data", "tiles")
    old = sorted(glob.glob(os.path.join(d, ST)))
    if old:
        rows = {"m": [], "f": []}
        for fn in old:
            raw = json.load(open(fn))
            for k in ("m", "f"):
                a = raw[k]
                rows[k].extend(tuple(a[i:i + 5]) for i in range(0, len(a), 5))
    else:
        rows = shards.read_ookla(d)
    for k in ("m", "f"):
        for f in glob.glob(os.path.join(d, k, "*.json")): os.remove(f)
    nf, nb = shards.write_ookla({k: list(v) for k, v in rows.items()}, d)
    back = shards.read_ookla(d)
    for k in ("m", "f"):
        if sorted(back[k]) != sorted(rows[k]): sys.exit(f"ookla {k}: round trip differs")
    if not keep:
        for fn in old: os.remove(fn)
    print(f"ookla: {sum(len(v) for v in rows.values()):,} squares -> {nf} chunks, {nb / 1e6:.1f} MB; {len(old)} state files removed")


def fcc(root, keep):
    d = os.path.join(root, "data", "fcc", "tiles")
    old = sorted(glob.glob(os.path.join(d, ST)))
    if old:
        sq, asof = [], set()
        for fn in old:
            raw = json.load(open(fn)); asof.add(raw["asof"])
            if raw.get("z") != 14: sys.exit(f"{fn}: z != 14")
            a, x, y = raw["t"], 0, 0
            for i in range(0, len(a), 3):
                x += a[i]; y += a[i + 1]; sq.append((x, y, a[i + 2]))
        if len(asof) != 1: sys.exit(f"fcc tiles: several asof values {asof}")
        asof = asof.pop()
    else:
        asof, sq = shards.read_fcc(d)
    for f in glob.glob(os.path.join(d, "*-*.json")): os.remove(f)
    nf, nb = shards.write_fcc(sq, asof, d)
    a2, back = shards.read_fcc(d)
    if a2 != asof or sorted(back) != sorted(sq): sys.exit("fcc tiles: round trip differs")
    if not keep:
        for fn in old: os.remove(fn)
    print(f"fcc: {len(sq):,} squares -> {nf} chunks, {nb / 1e6:.1f} MB; {len(old)} state files removed")


def lookups(raw):
    """block suffix -> (n, sorted offer indices, {offer index: served}) for comparison"""
    suf = shards.undelta(raw["b"])
    combos = [shards.undelta(c) for c in raw["c"]]
    s = shards.decode_s(raw["s"], len(suf))
    out = {}
    for i, sx in enumerate(suf):
        cmb = combos[raw["k"][i]]
        served = {}
        if i in s:
            m, vals = s[i][0], s[i][1:]
            if m < 0:
                served = {cmb[vals[q]]: vals[q + 1] for q in range(0, len(vals), 2)}
            else:
                pos, it = 0, iter(vals)
                while m:
                    if m & 1: served[cmb[pos]] = next(it)
                    m >>= 1; pos += 1
        out[sx] = (raw["n"][i], tuple(cmb), served)
    return out


def fixed(root):
    d = os.path.join(root, "data", "fixed")
    t0, files, nbytes, multi = time.time(), 0, 0, 0
    for fn in sorted(glob.glob(os.path.join(d, "[0-9][0-9][0-9][0-9][0-9].json"))):
        c5 = os.path.basename(fn)[:5]
        raw = shards.read_fixed(d, c5)
        want = lookups(raw)
        nf, nb = shards.write_fixed(raw, d)
        back = shards.read_fixed(d, c5)
        if lookups(back) != want: sys.exit(f"fixed {c5}: round trip differs")
        for k in raw:
            if k not in shards.BLOCK_KEYS and back.get(k) != raw[k]: sys.exit(f"fixed {c5}: field {k} differs")
        files += nf; nbytes += nb; multi += nf > 1
    print(f"fixed: {files} files ({multi} counties split), {nbytes / 1e6:.1f} MB, {time.time() - t0:.0f}s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    ap.add_argument("--keep-old", action="store_true")
    ap.add_argument("--version", action="store_true", help="only rewrite data/version.json")
    a = ap.parse_args()
    root = os.path.abspath(a.root)
    if not a.version:
        ookla(root, a.keep_old); fcc(root, a.keep_old); fixed(root)
    shards.write_version(root)
    print("data/version.json:", json.load(open(os.path.join(root, "data", "version.json")))["data"])


if __name__ == "__main__":
    main()
