# Vendored runtime dependencies

Self-hosted copies of the two scripts index.html used to load from cdnjs. Served from our own origin (no third-party script host, works under a strict `script-src 'self'` CSP).

| File | Package (npm) | Version | Size | gzip | License | sha256 |
|---|---|---|---|---|---|---|
| `d3-7.9.0.custom.min.js` | d3@7.9.0 (custom subset) | 7.9.0 | 83394 B | 28978 B | ISC | `cc83874640a9a36a…` |
| `topojson-client-3.1.0.min.js` | topojson-client@3.1.0 | 3.1.0 | 7169 B | 2634 B | ISC | `25cd02ae486cc506…` |

## d3 custom bundle

`map.js` is the only consumer of d3. It uses: `d3.geoAlbersUsa`, `d3.geoPath`, `d3.geoContains`, `d3.select`, `d3.pointer`, `d3.zoom`, `d3.zoomIdentity`, and `selection.transition()` (added by d3-transition). The bundle exports exactly those plus `d3.zoomTransform`, under the same `d3` global, so `map.js` needs no changes.

Size: 83,394 B (29.0 KB gzip) vs. 279,706 B (92.6 KB gzip) for the full `d3.min.js` 7.9.0: about 70% smaller.

Modules resolved by `d3@7.9.0`'s dependency ranges at build time (2026-12-07): d3-geo 3.1.2, d3-selection 3.0.1, d3-zoom 3.0.1, d3-transition 3.0.2, d3-array 3.2.5, d3-color 3.1.1, d3-dispatch 3.0.2, d3-drag 3.0.1, d3-ease 3.0.2, d3-interpolate 3.0.2, d3-timer 3.0.2. (The cdnjs 7.9.0 build may have a one-patch-older d3-geo; the API is identical.)

If `map.js` or any other script starts using another d3 function (for example `d3.scaleLinear`, `d3.json`), add it to `d3-entry.mjs` and rebuild, or switch to the full bundle. A missing function shows up as `d3.xxx is not a function` in the console.

Rebuild (any machine with Node 18+; output is deterministic for the same module versions):

```sh
mkdir /tmp/d3b && cd /tmp/d3b && npm init -y >/dev/null
npm i d3@7.9.0 esbuild
cp <repo>/get-off-att/vendor/d3-entry.mjs entry.mjs
npx esbuild entry.mjs --bundle --minify --format=iife --global-name=d3 --target=es2018 --legal-comments=none \
  --banner:js="// d3 custom bundle (d3@7.9.0 modules: d3-geo, d3-selection, d3-zoom, d3-transition) https://d3js.org ISC License" \
  --outfile=<repo>/get-off-att/vendor/d3-7.9.0.custom.min.js
```

## topojson

The old tag loaded the `topojson@3.0.2` meta-package (client + server + simplify). The site only calls `topojson.feature`, which is in `topojson-client`. `topojson-client@3.0.2` was never published; 3.1.0 is the latest 3.x and is the upstream `dist/topojson-client.min.js` file unmodified. It sets the same `topojson` global.

## Licenses

### d3 and its modules (d3-geo, d3-selection, d3-zoom, d3-transition, d3-array, d3-color, d3-dispatch, d3-drag, d3-interpolate, d3-timer): ISC

```
Copyright 2010-2023 Mike Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```

### d3-ease: BSD-3-Clause

d3-ease includes easing equations derived from Robert Penner's work, so its license file carries a BSD-3-Clause notice in addition to the ISC grant:

```
Copyright 2010-2026 Mike Bostock
Copyright 2001 Robert Penner
All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the author nor the names of contributors may be used to
  endorse or promote products derived from this software without specific prior
  written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### topojson-client: ISC

```
Copyright 2012-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```
