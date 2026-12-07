## Small-file data layout (tiles, fixed shards, version.json)

Why: an address lookup used to download a whole county fixed shard (up to 1.8 MB) plus two whole-state
tile files (up to 3.7 MB). Now it downloads a few small files (docs/audits/performance.md fix 2), and the
data can be cached for a year because every URL carries a content hash (fix 5).

Code: `pipeline/shards.py` (writers, readers, version hashes). The builders (`build_ookla.py`,
`build_fcc_tiles.py`, `build_fixed.py`) write this layout directly. `pipeline/reshard.py` converted the
old per-state / per-county files without downloading anything: it decodes every dataset again after
writing and stops if a square, value or block record differs. It is idempotent (it re-encodes the new
layout too). `pipeline/validate.py` checks the layout.

### Tile chunks (Ookla and FCC squares)

Squares are grouped by their zoom-9 parent tile (about 70 x 55 km in the U.S.), not by state.

| Path | Content |
|---|---|
| `data/tiles/index.json` | `{"z": 9, "tz": 16, "m": [...], "f": [...]}`: chunk keys with mobile / home squares |
| `data/tiles/m/{cx}-{cy}.json`, `data/tiles/f/{cx}-{cy}.json` | `{"x", "y", "d", "u", "n"}`: Ookla squares (zoom 16), download / upload Mbps, tests |
| `data/fcc/tiles/index.json` | `{"z": 9, "tz": 14, "asof", "k": [...]}` |
| `data/fcc/tiles/{cx}-{cy}.json` | `{"asof", "x", "y", "q": [6 arrays]}`: FCC squares (zoom 14); `q[j][i]` = share in 5% steps (0..20) for AT&T, Verizon, T-Mobile outdoors, then the same in a car |

Chunk key = `cy * 512 + cx`, ascending and delta-encoded. In a chunk, squares are sorted by row, then
column. `y[i]` is the row step from the previous square (the first from the chunk's top row). `x[i]` is
the column step from the previous square in the same row, or from the chunk's left column when `y[i] > 0`.
Absolute tile = `(cx << (tz - z)) + column`. Columnar arrays compress about 20% better than rows.

Readers: `address.js` `goaAddr.tiles.index(kind)` / `.chunk(kind, cx, cy)` (kind `m`, `f` or `c`),
shared by the address lookups (`carriers()`, `measured()`: 1 to 4 chunks around the point) and the map
(`map.js` `loadVisible()`: the chunks in view, up to 40 mobile / 16 home / 64 FCC chunks, else "zoom in
closer"). A chunk the index does not list holds no squares and is never requested.

Behaviour change: an address near a state line now also sees squares across the line (the files used to
be per state), which is what the map shows anyway.

### Fixed broadband (blocks)

| Path | Content |
|---|---|
| `data/fixed/{county5}.json` | counties up to 31 KB: the whole shard, unchanged (README_fixed.md). Larger counties: a **county head**, the same fields without `b n k c s`, plus `parts` |
| `data/fixed/{county5}/{i}.json` | block part `i`: `{"b", "n", "k", "c", "s"}` in the shard format, for a contiguous run of blocks (about 24 KB) |

`parts` lists the first block suffix (GEOID digits 6-15, as an integer) of parts 1..n-1; part 0 starts at
the first block. Part `i` holds the suffixes in `[parts[i-1], parts[i])`. In a part, `b` starts from 0
(the first value is the absolute suffix), `k` indexes the part's own combo list `c` (most used first),
combo entries still index the head's `o`, and `s` block deltas count within the part. Offers, providers,
`cp`, `sat`, `tot` and the outlier `flags` table stay in the head.

`fixed.js`: `lookup(block15)` loads the county file, then (split counties only) the one part by binary
search on `parts`. `county(c5)` loads only the county file: providers, satellite, `tot`, `cp` (it no longer
carries the block arrays of split counties; nothing used them).

### data/version.json and caching

`{"data": {"data/tiles/": "<hash>", "data/fcc/tiles/": ..., "data/fixed/": ..., "data/fcc/counties.json": ...,
"data/places.json": ..., "data/zip2county.json": ...}}`: first 10 hex digits of a SHA-256 over every file
under the prefix (path and content). `map.js`, `address.js` and `fixed.js` share one loader (`window.goaV`)
that fetches it once (`cache: "no-cache"`) and appends `?v=<hash>` (longest matching prefix) to every
request under those prefixes. Other files (plans, isp_plans, future, manifest, and `us.topo.json` /
`counties.json`, which index.html preloads by plain URL) are fetched without waiting for it.

**After any data change under a versioned prefix run `python3 pipeline/reshard.py --version`.**
`validate.py` fails (`version-stale`) when the hashes do not match the files.

Host rule (`_headers`, Cloudflare Pages / Netlify; one Cache-Control per path, no overlap):

```
/data/version.json
  Cache-Control: public, max-age=0, must-revalidate
/data/tiles/*
  Cache-Control: public, max-age=31536000, immutable
/data/fcc/*
  Cache-Control: public, max-age=31536000, immutable
/data/fixed/*
  Cache-Control: public, max-age=31536000, immutable
/data/places.json
  Cache-Control: public, max-age=31536000, immutable
/data/zip2county.json
  Cache-Control: public, max-age=31536000, immutable
```

and replace the `/data/*` Cache-Control with explicit short rules for the unversioned files
(`/data/us.topo.json`, `/data/counties.json`, `/data/plans.json`, `/data/isp_plans.json`,
`/data/taxes.json`, `/data/donate.json`, `/data/manifest.json`, `/data/future/*`:
`public, max-age=3600, stale-while-revalidate=86400`), keeping a `/data/*` rule for
`Cross-Origin-Resource-Policy` only. GitHub Pages ignores `_headers` (10-minute cache everywhere).

### Sizes (2026-12-07)

| | Files | Raw |
|---|---|---|
| Ookla chunks | 5,121 + index | 27.4 MB (was 51 files, 41 MB) |
| FCC chunks | 2,702 + index | 43.8 MB (was 51 files, 25 MB; brotli per chunk is smaller) |
| Fixed | 3,143 county files + 5,842 parts (1,317 counties split) | 150 MB (was 3,143 files, 146 MB) |
| data/ total | 16,825 files | 224.8 MB (was 217.7 MB, +3.2%) |
