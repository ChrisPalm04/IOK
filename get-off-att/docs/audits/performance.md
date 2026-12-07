# Performance audit: Get Off AT&T (index.html)

Owner: Performance Engineer. Audit and measurement only; no site files were changed.
Date: 2026-12-07. Implementer: Senior Front-end Engineer.

## TL;DR

The page is light on bytes for what it shows (918 KiB, brotli) but **very heavy on the CPU**. Every
map frame re-projects all 3,144 counties through `d3.geoAlbersUsa` (adaptive resampling and
clipping) before it draws them. On a mid-range phone (4x CPU throttle) **one frame takes 1.5 to 2.5
seconds**. That one issue causes:

- Lighthouse mobile TBT of 4,480 ms and a Performance score of 66.
- Address results that wait about 5 s behind map paints, even with no network latency.
- Street-level panning in Texas at about **0.6 frames per second** (each drag step froze the page
  for about 1.6 s).

A 25-line prototype that caches county, border and state `Path2D`s (arcs projected once per
resize) gave these results:

- Lighthouse mobile: **66 → 98**. TBT: **4,480 → 0 ms**.
- Results ready: **6.7 → 4.8 s** on slow 4G.
- Pan frame p90: **1,500 → 67 ms**.

After that fix the address flow is limited by bytes: it downloads 727 KB to read about 2 KB of facts.

## How this was measured

- The site was copied to the scratchpad. d3 7.9.0 and topojson-client were served from the same
  origin, replacing the two cdnjs tags.
- Every text asset was pre-compressed (gzip -9, brotli q11). A small node server served `.br` or
  `.gz` by `Accept-Encoding`, like a CDN, with `Cache-Control: max-age=600` (the GitHub Pages
  default). Port 8806.
- Lighthouse 13.7.0 ran in headless Chromium 1243 with default simulated throttling. Mobile:
  150 ms RTT, 1.6 Mbps, 4x CPU. Desktop: the `--preset=desktop` setting.
- Playwright and CDP used a 412x823 viewport at DPR 2.625, 4x CPU throttle, and these network
  profiles:
  - Slow 4G: 150 ms, 1.44 Mbps.
  - Fast 4G: 60 ms, 8.1 Mbps.
  - None.

  Each run used a fresh context, so the HTTP cache started empty but enabled. Long tasks came from
  a `PerformanceObserver('longtask')`.
- Address used: "4800 Bradford Dr NW, Huntsville, AL 35805", through the live Census geocoder.
  The script waited for the map to be ready, then submitted from the hero form.
- Map test: `goaMap.search("Austin, TX")` zooms to k=80 and loads `tiles/TX.json`. Then 60 mouse
  drag steps 33 ms apart, with frame intervals recorded by `requestAnimationFrame`.
- The scripts are disposable, in `/tmp/claude-0/s/565997543250/scratchpad/perf/`: `flow.js`,
  `pan.js`, `bench.js`, `bench2.js`, `lhsum.js` and `server.js`. The prototype is in
  `map.path2d-prototype.diff` in the same folder.

Caveats:

- Localhost has zero server time.
- Google Fonts was real third-party traffic.
- Headless Chromium rasterizes on the GPU or SwiftShader, so canvas raster cost is under-counted.
  Main-thread cost is not.

## Baseline results

### Lighthouse, home page

| | Mobile | Desktop |
|---|---|---|
| Performance score | **66** | **78** |
| FCP | 2.2 s | 0.5 s |
| LCP | 2.2 s (`p.lead` in hero) | 0.5 s (`h1`) |
| TBT | **4,480 ms** | **530 ms** |
| CLS | 0 | 0.001 |
| Speed Index | 2.9 s | 0.6 s |
| TTI | 7.2 s | 1.2 s |
| Total bytes | 918 KiB (20 requests) | 918 KiB |
| Main-thread work | 12.1 s (script eval 7.9 s, of which `map.js` 7.4 s) | 1.5 s |
| Long tasks | 17. The top four are all `map.js` paints, 0.75 to 1.27 s each | 3, all `map.js` (411, 210, 207 ms) |
| Render-blocking (estimated savings) | 1,090 ms: Google Fonts CSS 835 ms, plus the end-of-body scripts | 240 ms |
| Accessibility / Best practices / SEO | 95 / 96 / 100 | 95 / 96 / 100 |

### Page-load bytes (brotli transfer, as served)

| Resource | Transfer | Needed for first paint? |
|---|---|---|
| index.html | 21.5 KB | yes |
| theme.css | 4.7 KB | yes |
| d3.min.js (full bundle, 7.9.0) | 78.1 KB | map only. The new `vendor/d3-7.9.0.custom.min.js` is 25.5 KB br |
| topojson + map/address/fixed/future.js | 14.3 KB | map/flow |
| Google Fonts CSS + 2 woff2 (Inter, Inter Tight) | 95.1 KB, 2 extra origins | no (swap) |
| data/us.topo.json | 185.9 KB | map |
| data/counties.json | 94.7 KB | map |
| **data/places.json** | **339.0 KB** | **no. Only for city search** |
| **data/zip2county.json** | **60.5 KB** | **no. Only for ZIP search and ZIP fallback** |
| data/fcc/counties.json | 41.5 KB | Carrier layer and coverage section |
| plans/taxes/donate.json | 4.0 KB | results |
| **Total** | **≈ 940 KB** | places and zip are **42%** of it |

### Observed page load (Playwright, 4x CPU)

| Profile | load event | map ready (`goaMap.ready()`) | Observed long tasks | Observed TBT |
|---|---|---|---|---|
| Slow 4G | 2.0 s | **8.2 s** | 9, max 2,346 ms | ~4,290 ms |
| Fast 4G | 0.95 s | **6.5 s** | 5, max 1,987 ms | ~4,990 ms |
| No network throttle | 3.9 s* | 7.3 s | 7, max 2,010 ms | ~5,760 ms |

\*The load event comes late because the main thread is busy painting.

### Address flow (submit → results), 4x CPU

| Profile | Results header (geocoder) | Plans | Coming to your area | Phone coverage | Home internet | Flow bytes | Long tasks in flow |
|---|---|---|---|---|---|---|---|
| Slow 4G | 2.2 s | 3.5 s | 5.2 s | 5.2 s | **6.7 s** | 727 KB | 5, **7.6 s total**, max 1.6 s |
| Fast 4G | 2.9 s | 4.8 s | 7.6 s | 7.6 s | **7.8 s** | 727 KB | 8, 6.9 s total, max 2.7 s |
| No throttle | 2.1 s | 3.6 s | 5.5 s | 5.5 s | **5.6 s** | 727 KB | 3, 5.0 s total |

Fast 4G is no better than slow 4G. The flow is CPU-bound: the 750 ms zoom transition to the
address triggers several 1.5 to 2.7 s map paints, and these block the result rendering.

Bytes fetched during the flow (brotli):

| File | Transfer | Note |
|---|---|---|
| data/tiles/AL.json | 237.6 KB | `address.js` (`measured`) reads about 20 squares from it. `map.js` asks for it again (see below). |
| data/tiles/TN.json | 333.5 KB | The map's `visibleStates().slice(0,3)` after zooming to Huntsville. The user never looks at Tennessee. |
| data/fcc/tiles/AL.json | 103.0 KB | `carriers()` reads 1 square. |
| data/fixed/01089.json | 40.3 KB | One block's record is needed. LA County would be 496.6 KB. |
| isp_plans, future/* | 10.8 KB | |
| geocoder JSONP | 2.1 KB | |

There is also a duplicate request: `map.js` `loadTiles()` and `address.js` `json()` both fetch
`data/tiles/AL.json`. With the cache enabled, Chrome coalesces the transfer (0 bytes the second
time). With the cache disabled it was downloaded twice (965 KB). In every case it is **parsed
twice** into two separate 871 KB object graphs.

### Map interaction: street level in Texas, 4x CPU

| | Baseline | With the Path2D prototype |
|---|---|---|
| search → TX tiles loaded and drawn | 9.0 s | 5.8 s |
| 60 drag steps (which should take ~2 s) took | **102.8 s** | 9.7 s |
| frame time p50 / p90 / max | 17 / **1,500** / 2,466 ms | 17 / **67** / 167 ms |
| long tasks during the pan | 61, sum 99.5 s | 55, sum 5.5 s |
| 1x CPU (desktop-class) p90 | 317 ms | n/a |

Each drag event causes a full repaint. In the baseline that repaint is about 1.6 s. In practice the
map can't be panned on a phone.

### Micro-benchmarks, 4x CPU, same page (`bench.js`, `bench2.js`)

| Operation | ms |
|---|---|
| **Current `paint()` county layer: geoPath re-projecting 3,144 counties, fill + stroke + states** | **1,704 per frame** |
| `getComputedStyle` ×3 per frame | <1 (not the bottleneck, but it should still be cached) |
| Build `Path2D` per county with `geoPath(proj)` (resampling), once | 742 |
| **Project the 36,553 topology arc points once, plus `topojson.feature` and `Path2D` with an identity path** | **94 once** (64 + 7 + 23) |
| Paint from cached Path2D (3,144 fills + mesh borders + states) | 9 per frame |
| Paint from Path2D merged per color bin (6 fills) | <1 per frame |
| Project 172k TX squares (once per resize) | 230 |
| TX squares: `fillRect` each with a `fillStyle` switch (current) | 52 per frame |
| TX squares: viewport-culled `fillRect` at k=60 | 3 per frame |
| TX squares: 5 prebuilt Path2D per color bin | <1 per frame |
| `JSON.parse` of tiles/TX.json (3.7 MB) | 50 |
| `topojson.feature` counties + states | 9 |

### Prototype re-measured (Path2D cache only, no other change)

| Metric | Baseline | Prototype |
|---|---|---|
| Lighthouse mobile Performance | 66 | **98** |
| LH mobile TBT | 4,480 ms | **0 ms** |
| LH mobile LCP / FCP / SI / TTI | 2.2 / 2.2 / 2.9 / 7.2 s | 2.0 / 2.0 / 2.0 / 2.8 s |
| LH mobile main-thread work | 12.1 s | 1.7 s |
| Observed TBT at load (slow 4G, 4x) | ~4,290 ms | ~1,580 ms (left: places/zip parse, the one-time build) |
| Map ready (slow 4G) | 8.2 s | 7.0 s (now limited by the places.json download) |
| Results header after submit | 2.2 s | 0.9 s |
| Home internet ready | 6.7 s | **4.8 s** |
| Phone coverage ready | 5.2 s | **4.1 s** |
| Long tasks in flow | 7.6 s total, max 1.6 s | 1.8 s total, max 322 ms |

The prototype's screenshot of the national map matches the original, apart from sub-pixel
resampling differences.

## Compressed sizes of every data file

All files were compressed at maximum level (gzip -9, brotli q11).

| File | Raw | gzip | brotli | br/raw |
|---|---|---|---|---|
| data/us.topo.json | 802,249 | 228,461 | 185,640 | 23% |
| data/counties.json | 324,531 | 111,662 | 94,507 | 29% |
| data/zip2county.json | 540,657 | 95,522 | 60,260 | 11% |
| data/places.json | 1,319,932 | 417,238 | 338,735 | 26% |
| data/fcc/counties.json | 199,970 | 49,238 | 41,285 | 21% |
| data/isp_plans.json | 82,910 | 8,638 | 7,280 | 9% |
| data/plans.json | 12,158 | 2,438 | 2,060 | |
| data/future/states.json | 21,311 | 3,368 | 2,622 | |
| data/tiles/TX.json (largest) | 3,676,191 | 1,203,575 | 988,676 | 27% |
| data/tiles/CA.json | 2,996,814 | 965,267 | 788,288 | |
| data/tiles/AL.json | 871,317 | 288,693 | 237,393 | |
| data/tiles/* median / p90 (51 files) | 604,044 | 198,263 | 162,450 / 444,565 | |
| data/fcc/tiles/TX.json (largest) | 1,859,739 | 537,289 | 447,880 | 24% |
| data/fcc/tiles/AL.json | 372,215 | 116,675 | 102,722 | |
| data/fcc/tiles/* median / p90 | 460,002 | 130,160 | 112,957 / 207,411 | |
| data/fixed/06037.json (largest, LA) | 1,826,582 | 543,408 | 496,594 | 27% |
| data/fixed/01089.json (Huntsville) | 148,095 | 45,918 | 40,054 | |
| data/fixed/* median / p90 (3,143 files) | 25,465 | 8,177 | 6,920 / 25,502 | |
| index.html | 77,278 | 24,945 | 21,299 | |
| d3.min.js full / vendor custom | 280,622 / 83,394 | 93,434 / 29,153 | 77,918 / 25,541 | |

Brotli saves 15 to 37% over gzip on every heavy file. **The host must serve brotli for JSON.**
Cloudflare Pages and Netlify do this on the fly. GitHub Pages serves gzip only, which adds about
19% to the bytes of every heavy file.

### Is binary encoding worth it? (measured, brotli q11 on both)

| File | JSON br | Columnar varint binary br | Saving |
|---|---|---|---|
| tiles/TX.json | 988,676 | 563,497 | **−43%** |
| tiles/AL.json | 237,393 | 138,398 | **−42%** |
| fcc/tiles/TX.json | 447,880 | 310,223 | **−31%** |
| fcc/tiles/AL.json | 102,722 | 70,681 | **−31%** |
| fixed/06037.json | 496,594 | 463,433 | −7%, not worth it |

Encoding used: rows sorted by (y,x), then zigzag varint columns: dy, dx-in-row, down, up, tests.
For FCC, the six base-21 values became six byte planes. Decoding into typed arrays also removes the
50 ms `JSON.parse` per state file and the 3.7 MB of boxed JS numbers.

Splitting gives much more than binary encoding for the address flow:

| Shard | Address lookup downloads (br) |
|---|---|
| Ookla squares, current (whole state) | AL 237 KB (TX 989 KB) |
| Ookla squares, z8 shard (~150 km) | 35 KB |
| **Ookla squares, z10 shard (~39 km)** | **12 KB** |
| FCC squares, current (whole state) | AL 103 KB (TX 448 KB) |
| FCC squares, z8 shard | 11 KB |
| **FCC squares, z10 shard** | **1.1 KB** |
| Fixed, current (county) | 01089: 40 KB, 06037: 497 KB |
| **Fixed, per tract** (01089: 95 tracts; 06037: 2,493 tracts) | **est. 1 to 10 KB**, with the provider/offer header repeated |

## Top 5 fixes, by impact

### 1. Cache projected geometry as Path2D. Stop re-projecting every frame.

- **Gain:** Lighthouse mobile 66 → 98, TBT 4,480 → ~0 ms, desktop TBT 530 → ~0 ms. Pan p90
  1,500 → 67 ms. Address results 1 to 2 s sooner. The zoom animation becomes visible: it used to
  be 1 to 2 frames.
- **Effort:** S, about 25 lines. Prototype diff:
  `/tmp/claude-0/s/565997543250/scratchpad/perf/map.path2d-prototype.diff`.
- **Exact change in `map.js`:**
  1. Keep the topology (`topoRef = topo`) in the loader.
  2. Add `buildP2()`. It turns the quantized arcs into absolute lon/lat and projects each point
     once with `proj`. It then calls `topojson.feature`/`topojson.mesh` on that planar topology and
     builds `Path2D`s with `d3.geoPath(null, path2d)`:
     - one per county, in a `Map` keyed by GEOID;
     - one county-border mesh;
     - one for states.

     Call it at the end of the `if (states) {...}` block in `size()`. It costs 94 ms once at 4x.
  3. In `paint()`:
     - replace `ctx.beginPath(); path(f); … ctx.fill()` with `ctx.fill(P2.c.get(f.id))`;
     - replace the county stroke loop with `ctx.stroke(P2.borders)`;
     - replace `path(states)` with `ctx.stroke(P2.states)`.

     Keep `path(sel)` for the one selected county.
  4. Read the three `getComputedStyle` colors once. Re-read them in a
     `matchMedia("(prefers-color-scheme: dark)")` change listener, not every frame.
- **Next step, optional:** merge county fills into one Path2D per color bin (`addPath`). Rebuild
  only when `layer`, `metric` or `where` changes, or when FCC data arrives. That turns 3,144 fills
  into 6, or 12 with the `globalAlpha` split.
- **Pipeline option:** ship the topology already projected (geoAlbersUsa into a fixed 975x610
  frame, `d3.geoIdentity` on the client), so no client projection is needed.
  `pipeline/` would emit `us.albers.topo.json`.

### 2. Shard the per-address data so a lookup downloads KB, not MB.

- **Gain:** flow bytes drop from 727 KB to about 20 KB for Huntsville. For a Dallas address they
  drop from about 1.5 MB (TX 989 + 448 + county) to about 20 KB. On slow 4G after fix 1, "Phone
  coverage" and "Home internet" go from 4.1 to 4.8 s down to about 1.5 to 2 s after submit (geocoder
  plus about 0.3 s). This also stops memory spikes on low-RAM phones: TX tiles are 3.7 MB of JSON,
  parsed twice.
- **Effort:** M. The pipeline changes, plus about 30 lines of client code.
- **Exact change:**
  1. `pipeline/build_ookla.py` and `pipeline/build_fcc_tiles.py` also emit
     `data/tiles/z10/{x}_{y}.json` and `data/fcc/tiles/z10/{x}_{y}.json`, each with the same
     row format.
  2. In `address.js`, `measured()` and `carriers()` compute the z10 tile of `(lat,lng)` with the
     existing `tileXY(lat,lng,10)`. They fetch that one shard, or up to 4 when the 1 km radius
     crosses a shard edge.
  3. `pipeline/build_fixed.py` emits `data/fixed/{county5}/{tract6}.json` with a small shared
     `data/fixed/{county5}/_head.json` (p, o, sat, cp, tot). In `fixed.js`, `lookup()` loads the
     head and `block15.slice(5,11)`. `county()`, used for the county summary, keeps reading only
     `_head.json`.
  4. In `map.js`, `loadTiles()` can use the same z10 shards for the visible viewport, instead of
     `visibleStates().slice(0,3)`, which fetched Tennessee (334 KB) for a Huntsville address.
- **Quick win before sharding (XS):** in `map.js` `loadTiles`/`loadCTiles`, fetch through
  `goaAddr.json(url)` so both modules share one promise and one parsed object. This removes the
  duplicate download and parse. In `mark()`, call `loadTiles(st)` for the address's state only,
  not the 3 visible states.

### 3. Don't load places.json and zip2county.json up front (399 KB br, 42% of page bytes).

- **Gain:** −399 KB br and −1.86 MB of JSON to parse on every visit. On slow 4G that frees about
  2.4 s of link time. During that time a quick address submit currently competes for bandwidth
  with the 339 KB `places.json`. For returning visitors, the saved-results restore currently waits
  for `goaMap.ready()`, which requires places. Restore gets about 2 to 3 s sooner on slow 4G.
- **Effort:** S.
- **Exact change in `map.js`:**
  1. Remove `zip2county.json` and `places.json` from the startup `Promise.all`.
  2. Add `const lookups = () => lookupsP ||= Promise.all([...]).then(([z,p]) => {zips=z; places=p;})`.
  3. Call `lookups()` on the first `focus` or `input` of `#cmapQ`, and inside `search()`, which
     becomes `async` and awaits it.
  4. Make `goaMap.county(z)` async, or have `render()` await `goaMap.lookups()` only in the
     ZIP-only path (`!A && S.zip`).
  5. Change `ready` to `() => !!counties && fccTried`.

  `index.html`: the restore `go()` loop keeps calling `goaMap.ready()`, which stays valid.
- **Stretch goal (M):** replace `places.json` with a prefix-sharded index for type-ahead
  (`data/places/{first-2-letters}.json`, about 3 to 10 KB br each).
- **Also:** `zip2county.json` compresses to 60 KB; a 3-digit-prefix shard would be about 1 KB.

### 4. Unblock first render: self-host fonts, `defer` scripts, preload map data.

- **Gain:** removes the 835 ms render-blocking third-party CSS that Lighthouse estimates for mobile,
  plus 2 DNS/TLS handshakes (about 300 to 600 ms on LTE). Mobile FCP/LCP drop from about 2.0 s to
  about 1.2 s. The map data starts downloading about 300 to 600 ms earlier, because it is no longer
  queued behind d3 and the end-of-body scripts. Switching to the vendored custom d3 saves 52 KB br.
- **Effort:** S. This also closes SEC-06 in `security.md`.
- **Exact change:**
  1. Fonts:
     - Self-host the latin woff2 files: Inter variable, 48.8 KB, and Inter Tight 600–700,
       45.0 KB. Put them under `fonts/`, which already has an immutable rule in `_headers`.
     - Add `@font-face` with `font-display: swap` and `unicode-range` at the top of `theme.css`.
     - Add `<link rel="preload" href="fonts/inter-tight-700.woff2" as="font" type="font/woff2" crossorigin>`
       to `index.html` `<head>`. Only the display face goes here, because it renders the h1.
     - Delete the two `fonts.googleapis.com` `<link>`s.
     - Consider dropping Inter Tight, using Inter 700 with `letter-spacing` for headings. That saves
       45 KB on every page.
  2. Scripts in `index.html`:
     - Replace the two cdnjs tags with `vendor/d3-7.9.0.custom.min.js` (25.5 KB br, against
       78.1 KB) and `vendor/topojson-client-3.1.0.min.js`.
     - Move all six script tags into `<head>` with `defer`. Order is kept; the inline block must
       become `app.js` with `defer`, which matches SEC-04.
  3. Add to `index.html` `<head>`:
     `<link rel="preload" href="data/us.topo.json" as="fetch" crossorigin>` and
     `<link rel="preload" href="data/counties.json" as="fetch" crossorigin>`. `crossorigin` (the
     anonymous mode) matches `fetch()`'s default same-origin credentials, so the preload is reused.
  4. Add `<link rel="preconnect" href="https://geocoding.geo.census.gov">`, inserted from script
     on the first `focus` of `#h-addr`. This takes about 300 ms off the first geocode on LTE. Do it
     only on focus, so visitors who never type don't contact the Census server.

### 5. Versioned, immutable data paths with a short HTML cache.

- **Gain:** return visits load 0 bytes of map data instead of revalidating about 900 KB after an
  hour. Compare `_headers`, which has `/data/*` at `max-age=3600, swr=86400`, and the observed
  default of `max-age=600`. Brotli must be confirmed on the host: GitHub Pages is gzip-only, which
  costs +19% on every heavy file. With fix 3, a return visit to the home page drops to about 25 KB
  (HTML only).
- **Effort:** S (pipeline, plus one constant).
- **Exact change:**
  1. The pipeline writes data to `data/v/{asof}/…`, for example `data/v/2026-06-30/tiles/AL.json`,
     and writes `data/v.json` = `{"v":"2026-06-30"}`. Better still, the build inlines
     `const DATA = "data/v/2026-06-30/"` into `map.js`, `address.js` and `fixed.js`, which avoids
     an extra round trip.
  2. `_headers`: set `/data/v/*` to `Cache-Control: public, max-age=31536000, immutable`. Keep
     HTML at `max-age=0, must-revalidate`, as it is now.
  3. Give `map.js`, `address.js`, `fixed.js`, `future.js`, `app.js` and `theme.css` hashed names
     or `?v=<build>`. Then move them to the immutable rule.
  4. Deploy on Cloudflare Pages or Netlify, both of which serve brotli. On GitHub Pages, put a CDN
     in front.

## Other recommendations

| # | Change | Gain | Effort | File and what to change |
|---|---|---|---|---|
| 6 | Cull and batch street-level squares | Pan frame at k≥5: 52 → 3 ms at 4x (TX). The p90 of 67 ms after fix 1 is mostly this. | S | `map.js` `paint()`, else-branch. Compute the visible rectangle as `T.invert([0,0])` / `T.invert([W,H])` and skip squares outside it. Or build 5 Path2D per state per metric in `projectTiles` (rect into the color bin) and `ctx.fill` them. The FCC branch already batches into bins but rebuilds every frame: cache `bins` on `t` per `(metric, where)`. |
| 7 | Binary columnar tiles | −43% Ookla, −31% FCC state files (TX: 989 → 563 KB, 448 → 310 KB). No 50 ms parse. | M | Pipeline writes `.bin` (zigzag varint columns, decoded into `Int32Array`/`Uint8Array`). `map.js` `loadTiles` reads `r.arrayBuffer()` and decodes. Do this after fix 2. Shards are where the big win is; binary helps the zoomed map most. |
| 8 | Drop the second full repaint on startup | About 1 repaint fewer at load. | XS | `map.js`: `ResizeObserver(size)` fires immediately after the explicit `size()`. Skip it when `W`/`H` are unchanged (`if (r.width===W && r.height===H) return`). After fix 1 this matters less, but each `size()` still rebuilds Path2D and re-projects tiles. |
| 9 | Throttle drawing during the zoom transition | Fewer wasted paints on slow devices. | XS | After fix 1, `draw()` is already rAF-coalesced, so no change is needed unless profiling shows otherwise. Keep tile drawing at `globalAlpha` with the county fill cached. |
| 10 | Shrink `us.topo.json` | 186 → 162 KB br (−13%) | S | The pipeline drops `objects.states`, rebuilt on the client with `topojson.merge` by STATEFP, and drops the `NAME` and `STATEFP` properties (the name is already `counties.json` `n`; ST comes from the GEOID prefix). Optionally quantize to 1e4 and simplify. |
| 11 | Lazy-start the map below the fold on mobile | On a 412 px phone the map starts under the hero form. Deferring `us.topo` and `counties` (281 KB br) until visible makes first-view bytes about 140 KB. | S | `map.js`: wrap the startup IIFE in an `IntersectionObserver` on `#cmap` (rootMargin 600px). The address flow must still be able to trigger it: `mark()` already handles `pending`. |
| 12 | Images | Nothing to fix in the page: no `<img>`, icons are an inline SVG sprite. `icons/og-image.png` (95.8 KB) is only fetched by link unfurlers. Keep it under 100 KB. The favicon is 2.7 KB. | none | none |
| 13 | CLS | 0 / 0.001. Results and map status are already reserved or below the fold. | none | Keep `#cmap` fixed `height: clamp(...)`. |

## What a mid-range phone sees after fixes 1 to 5 (estimate)

| | Now | After |
|---|---|---|
| Lighthouse mobile Performance | 66 | 98 to 100 |
| LCP (LH mobile) | 2.2 s | ~1.2 s |
| TBT (LH mobile) | 4,480 ms | ~0 to 50 ms |
| Page bytes, first visit | 940 KB | ~470 KB (~140 KB with item 11) |
| Page bytes, return visit | ~900 KB revalidated hourly | ~25 KB |
| Address → all results, slow 4G | 6.7 s | ~1.5 to 2 s |
| Address flow bytes | 727 KB (Dallas ~1.5 MB) | ~20 KB |
| Pan frame p90 at street level, 4x CPU | 1,500 ms | <20 ms |
