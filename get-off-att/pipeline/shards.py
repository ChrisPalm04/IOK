"""Small-file layouts the site loads (docs/audits/performance.md fix 2). Shared by the builders,
reshard.py and validate.py. Format details: pipeline/README_shards.md.

  data/tiles/index.json             {"z": 9, "tz": 16, "m": [key deltas], "f": [key deltas]}
  data/tiles/{m|f}/{cx}-{cy}.json   Ookla squares of one zoom-9 chunk, columnar
  data/fcc/tiles/index.json         {"z": 9, "tz": 14, "asof": ..., "k": [key deltas]}
  data/fcc/tiles/{cx}-{cy}.json     FCC carrier squares of one zoom-9 chunk, columnar
  data/fixed/{county5}.json         county shard (small counties, unchanged format) or county head
                                    (no blocks, plus "parts": first block suffix of parts 1..n-1)
  data/fixed/{county5}/{i}.json     block part i of a large county: {"b","n","k","c","s"}
  data/version.json                 {"data": {path prefix: content hash}}; loaders append ?v=<hash>

Chunk key = cy * 2**z + cx, sorted ascending, delta-encoded. In a chunk, squares are sorted by (y, x);
"y" is the row's delta from the previous square's row (the first from the chunk's top row), "x" is
the delta from the previous square in the same row, or from the chunk's left column on a new row.
"""
import collections, glob, hashlib, json, math, os

CZ = 9                      # chunk zoom for both tile sets
FIXED_PART = 24000          # target bytes of one fixed block part
FIXED_SINGLE = 31000        # counties up to this size stay one file
J = lambda o: json.dumps(o, separators=(",", ":"))


def _write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    txt = J(obj)
    with open(path + ".tmp", "w") as f:
        f.write(txt)
    os.replace(path + ".tmp", path)
    return len(txt)


def _delta(keys):
    out, prev = [], 0
    for k in keys:
        out.append(k - prev); prev = k
    return out


def undelta(a):
    out, acc = [], 0
    for v in a:
        acc += v; out.append(acc)
    return out


def _rows_xy(rows, x0, y0):
    """rows sorted by (y, x) with absolute x, y -> (dx list, dy list)"""
    dx, dy, px, py = [], [], 0, 0
    for r in rows:
        x, y = r[0] - x0, r[1] - y0
        if y != py: px = 0
        dx.append(x - px); dy.append(y - py); px, py = x, y
    return dx, dy


def chunk_xy(c):
    """inverse of _rows_xy for a decoded chunk -> list of (x_rel, y_rel)"""
    out, x, y = [], 0, 0
    for a, b in zip(c["x"], c["y"]):
        if b: x = 0
        y += b; x += a; out.append((x, y))
    return out


# --------------------------------------------------------------------------------------- Ookla squares
def write_ookla(rows, out_dir):
    """rows: {"m": [(x, y, down, up, tests), ...], "f": [...]} at zoom 16. Writes data/tiles/."""
    sh = 16 - CZ
    index, nbytes, nfiles = {"z": CZ, "tz": 16}, 0, 0
    for k in ("m", "f"):
        ch = collections.defaultdict(list)
        for r in rows[k]: ch[(r[0] >> sh, r[1] >> sh)].append(r)
        for (cx, cy), rs in ch.items():
            rs.sort(key=lambda r: (r[1], r[0]))
            dx, dy = _rows_xy(rs, cx << sh, cy << sh)
            nbytes += _write(os.path.join(out_dir, k, f"{cx}-{cy}.json"),
                             {"x": dx, "y": dy, "d": [r[2] for r in rs], "u": [r[3] for r in rs], "n": [r[4] for r in rs]})
            nfiles += 1
        index[k] = _delta(sorted(cy * (1 << CZ) + cx for cx, cy in ch))
    nbytes += _write(os.path.join(out_dir, "index.json"), index)
    return nfiles, nbytes


def read_ookla(out_dir):
    """-> {"m": [(x, y, down, up, tests)], "f": [...]} absolute zoom-16 squares"""
    ix = json.load(open(os.path.join(out_dir, "index.json")))
    sh, n = ix["tz"] - ix["z"], 1 << ix["z"]
    rows = {}
    for k in ("m", "f"):
        rows[k] = []
        for key in undelta(ix[k]):
            cx, cy = key % n, key // n
            c = json.load(open(os.path.join(out_dir, k, f"{cx}-{cy}.json")))
            for (x, y), d, u, t in zip(chunk_xy(c), c["d"], c["u"], c["n"]):
                rows[k].append(((cx << sh) + x, (cy << sh) + y, d, u, t))
    return rows


# --------------------------------------------------------------------------------------- FCC squares
def write_fcc(squares, asof, out_dir):
    """squares: [(x, y, packed), ...] at zoom 14; packed = sum(q[j] * 21**j). Writes data/fcc/tiles/."""
    sh = 14 - CZ
    ch = collections.defaultdict(list)
    for s in squares: ch[(s[0] >> sh, s[1] >> sh)].append(s)
    nbytes = 0
    for (cx, cy), rs in ch.items():
        rs.sort(key=lambda r: (r[1], r[0]))
        dx, dy = _rows_xy(rs, cx << sh, cy << sh)
        q = [[(r[2] // 21 ** j) % 21 for r in rs] for j in range(6)]
        nbytes += _write(os.path.join(out_dir, f"{cx}-{cy}.json"), {"asof": asof, "x": dx, "y": dy, "q": q})
    nbytes += _write(os.path.join(out_dir, "index.json"),
                     {"z": CZ, "tz": 14, "asof": asof, "k": _delta(sorted(cy * (1 << CZ) + cx for cx, cy in ch))})
    return len(ch), nbytes


def read_fcc(out_dir):
    """-> (asof, [(x, y, packed)]) absolute zoom-14 squares"""
    ix = json.load(open(os.path.join(out_dir, "index.json")))
    sh, n = ix["tz"] - ix["z"], 1 << ix["z"]
    out = []
    for key in undelta(ix["k"]):
        cx, cy = key % n, key // n
        c = json.load(open(os.path.join(out_dir, f"{cx}-{cy}.json")))
        for i, (x, y) in enumerate(chunk_xy(c)):
            out.append(((cx << sh) + x, (cy << sh) + y, sum(c["q"][j][i] * 21 ** j for j in range(6))))
    return ix["asof"], out


# --------------------------------------------------------------------------------------- fixed (blocks)
BLOCK_KEYS = ("b", "n", "k", "c", "s")


def decode_s(s, nblocks):
    """partial-service array -> {block_idx: [kind, values]} keeping each record's encoding"""
    out, bi, j = {}, 0, 0
    while j < len(s):
        bi += s[j]; m = s[j + 1]; j += 2
        if m < 0:
            vals = s[j:j - 2 * m]; j += -2 * m
        else:
            cnt = bin(m).count("1"); vals = s[j:j + cnt]; j += cnt
        if not 0 <= bi < nblocks: raise ValueError("partial-service block index out of range")
        out[bi] = [m] + list(vals)
    return out


def _encode_part(suf, n, k, combos, srec):
    """one block range -> part object with its own combo list (most used first)"""
    freq = collections.Counter(k)
    order = sorted(freq, key=lambda c: (-freq[c], c))
    remap = {old: new for new, old in enumerate(order)}
    s, prev = [], 0
    for i in sorted(srec):
        s.append(i - prev); s.extend(srec[i]); prev = i
    return {"b": _delta(suf), "n": n, "k": [remap[x] for x in k], "c": [combos[i] for i in order], "s": s}


def split_fixed(raw, part=FIXED_PART, single=FIXED_SINGLE):
    """county shard in the full format -> (head, [parts]); parts == [] keeps the shard whole."""
    if len(J(raw)) <= single or not raw.get("b"):
        return raw, []
    suf = undelta(raw["b"]); n, k, C = raw["n"], raw["k"], raw["c"]
    srec = decode_s(raw["s"], len(suf))
    # bytes each block adds to a part (its b/n/k numbers, its s record, and its combo the first time)
    cost = [len(str(raw["b"][i])) + len(str(n[i])) + len(str(k[i])) + 3 + (len(J(srec[i])) + 2 if i in srec else 0)
            for i in range(len(suf))]
    ccost = [len(J(c)) + 1 for c in C]
    parts, start, size, seen = [], 0, 0, set()
    for i in range(len(suf)):
        add = cost[i] + (0 if k[i] in seen else ccost[k[i]])
        if size + add > part and i > start:
            parts.append((start, i)); start, size, seen = i, 0, set()
            add = cost[i] + ccost[k[i]]
        size += add; seen.add(k[i])
    parts.append((start, len(suf)))
    objs = []
    for a, b in parts:
        objs.append(_encode_part(suf[a:b], n[a:b], k[a:b], C, {i - a: srec[i] for i in range(a, b) if i in srec}))
    head = {kk: v for kk, v in raw.items() if kk not in BLOCK_KEYS}
    head["parts"] = [suf[a] for a, _ in parts[1:]]
    return head, objs


def join_fixed(head, parts):
    """inverse of split_fixed (combos concatenated per part; same lookups, maybe duplicate combos)"""
    if not head.get("parts") and "b" in head:
        return head
    raw = {kk: v for kk, v in head.items() if kk != "parts"}
    b, n, k, c, s = [], [], [], [], []
    last, base, prevs = 0, 0, 0
    for p in parts:
        suf = undelta(p["b"])
        b.extend([suf[0] - last] + p["b"][1:] if suf else []); last = suf[-1] if suf else last
        n.extend(p["n"]); k.extend(x + len(c) for x in p["k"])
        for i, rec in sorted(decode_s(p["s"], len(suf)).items()):
            s.append(base + i - prevs); s.extend(rec); prevs = base + i
        c.extend(p["c"]); base += len(suf)
    raw.update(b=b, n=n, k=k, c=c, s=s)
    return raw


def write_fixed(raw, out_dir):
    """write one county; removes a stale part folder. -> (files written, bytes)"""
    c5 = raw["county"]
    head, parts = split_fixed(raw)
    pdir = os.path.join(out_dir, c5)
    for f in glob.glob(os.path.join(pdir, "*.json")): os.remove(f)
    nbytes = _write(os.path.join(out_dir, c5 + ".json"), head)
    for i, p in enumerate(parts):
        nbytes += _write(os.path.join(pdir, f"{i}.json"), p)
    if not parts and os.path.isdir(pdir): os.rmdir(pdir)
    return 1 + len(parts), nbytes


def read_fixed(out_dir, c5):
    head = json.load(open(os.path.join(out_dir, c5 + ".json")))
    if "parts" not in head: return head
    parts = [json.load(open(os.path.join(out_dir, c5, f"{i}.json"))) for i in range(len(head["parts"]) + 1)]
    return join_fixed(head, parts)


# --------------------------------------------------------------------------------------- data/version.json
# Every file under these prefixes is fetched with ?v=<hash of the prefix's files> (map.js, address.js,
# fixed.js). data/us.topo.json and data/counties.json are not: index.html preloads them by plain URL.
VERSIONED = ["data/tiles/", "data/fcc/tiles/", "data/fixed/", "data/fcc/counties.json",
             "data/places.json", "data/zip2county.json"]


def dataset_hash(root, prefix):
    h = hashlib.sha256()
    p = os.path.join(root, prefix)
    files = [p] if os.path.isfile(p) else sorted(glob.glob(os.path.join(p, "**", "*.json"), recursive=True))
    for f in files:
        h.update(os.path.relpath(f, root).encode() + b"\0")
        with open(f, "rb") as fh: h.update(hashlib.sha256(fh.read()).digest())
    return h.hexdigest()[:10]


def version_map(root):
    return {p: dataset_hash(root, p) for p in VERSIONED}


def write_version(root):
    """root = site root. Run after any build that changes a versioned dataset."""
    return _write(os.path.join(root, "data", "version.json"),
                  {"note": "content hash per dataset; loaders append ?v=<hash>. Regenerate: python3 pipeline/reshard.py --version",
                   "data": version_map(root)})
