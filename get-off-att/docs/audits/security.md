# Security and privacy audit: Get Off AT&T

Audit date 2026-12-07. Scope: index.html (inline script), map.js, address.js, fixed.js, future.js,
donate.html, the other static pages, data/*.json as an input, pipeline/*.py, vendor/, the GitHub
Pages workflow. Owner of `_headers` and this file: security. Code fixes are applied by front-end.

Line numbers are as of the audit. Other people were editing the files during it, so search for the
quoted code if a line has moved.

## How it was tested

A copy of the site ran on `python3 -m http.server` with local d3 and topojson in place of cdnjs and
was driven with Playwright (Chromium). The geocoder was stubbed with a real Census response for
4800 Bradford Dr NW, Huntsville, AL (block 010890014043021), captured with curl on 2026-12-07.
Two kinds of payload were planted in the copy:

- Data files: every string and number field that gets rendered (FCC brand names, ISP plan names,
  notes, URLs, months, county stats, FCC county percentages, tax year, future-build records,
  donate config) was set to `<img src=x onerror="(window.__xss=window.__xss||[]).push('TAG')">`
  or to a `javascript:` URL.
- Geocoder: `matchedAddress`, county `NAME`, block `GEOID`, `state`, and a second match for the
  picker.

Each test records which tags ran. All the payloads were in the test copy only.

## Summary

| ID | Severity | Finding |
|---|---|---|
| SEC-01 | Medium | Numeric data fields go into innerHTML unescaped. Proved XSS from 6 fields |
| SEC-02 | Medium | `javascript:` URLs in plans.json reach an `href`. Proved, runs on click |
| SEC-03 | Medium | The JSONP geocoder runs with full page privilege; response not validated. Proved |
| SEC-04 | Medium | No CSP or security headers, and inline scripts block a strict CSP. Fix tested |
| SEC-05 | Low | The Census JSONP endpoint is a CSP-bypass gadget while its host is allowed in script-src. Proved |
| SEC-06 | Medium (privacy) | Google Fonts loads on all 8 pages, against the "No tracking" promise |
| SEC-07 | Low* | Restored localStorage values aren't validated (stored XSS). Unticking Remember doesn't erase the saved address |
| SEC-08 | Low | `safeUrl` allows `http:`, and outbound links have no `noreferrer` |
| SEC-09 | Low | Pipeline: FCC credentials are forwarded on cross-host redirects. Proved |
| SEC-10 | Low | Deploy uses a denylist; GitHub Pages can't send headers; workflow actions pinned by tag |
| SEC-11 | Info | Vendored libraries check out; optional SRI hashes |

\* Medium while the site is served from `https://<owner>.github.io/<repo>/`: every Pages site of that
owner shares the origin and its localStorage.

What held up in testing:

- Every value from the geocoder is escaped: GEO_MATCHED, GEO_COUNTYNAME, GEO_BLOCK and GEO_PICK
  did not run.
- FCC brand names, ISP provider and plan names, price notes, `plans_url` attribute breakout, and
  all future-build fields are escaped.
- `link()` drops `javascript:` URLs.
- donate.html builds its DOM with `textContent` and accepts only `https:` URLs.
- The tax source link is checked for `^https:`.

---

## SEC-01: Numeric data fields go into innerHTML unescaped (Medium)

**Where**
- index.html:225: `TAX_YEAR = t.year`, rendered raw at index.html:603 (`rateNote`) inside `phone()`.
- index.html:472 (`planRows`): `${p.contract_months}-month contract`.
- index.html:518 (`card`): `after ${p.intro_months} months`.
- index.html:534-540 (`internet()`, ZIP mode): `f[0]`, `f[1]`, `f[2]`, `f[3].toLocaleString()`, `m[0]` from data/counties.json.
- index.html:585-589 (`coverageSec`): `cf[k][0]`, `cf[k][1]`, `cf.att[0]` from data/fcc/counties.json.
- map.js:9 `fmt` (`n.toLocaleString()` returns a string unchanged), used by `row()` at map.js:173 for counties.json stats. map.js:180 `carrierRows`: `${c[k][0]}%` from data/fcc/counties.json.

**Proof.** The planted data ran these tags in address mode, ZIP mode and on the map panel:
`TAX_YEAR, CONTRACT_MONTHS, INTRO_MONTHS, COUNTY_F0, COUNTY_M0, FCC_CTY_ATT`. All of them stop
running under the CSP in SEC-04, which shows the CSP works as a backstop.

**Risk.** These files are built by our pipeline and by hand-curated price research (isp_plans.json
lists 57 providers). A bad pipeline run, a malicious contribution or a compromised data source
becomes script running on every visitor's page. That script can read saved answers and addresses,
and rewrite prices and links.

**Fix.** Coerce numbers once, where the data is loaded, and format at the point of use.

map.js. Replace line 9, and add the coercion after `stats = c;` and after `fcc = await ...` (around line 270):
```js
const fmt = n => n == null || !isFinite(+n) ? "–" : (+n).toLocaleString("en-US");
const nums = a => Array.isArray(a) ? a.map(v => v == null || !isFinite(+v) ? null : +v) : null;
// after `stats = c;`
for (const v of Object.values(stats)) { if (v) { v.m = nums(v.m); v.f = nums(v.f); } }
// after `fcc = await ...`
if (fcc) for (const [k, v] of Object.entries(fcc)) if (k[0] !== "_" && v) for (const c of ["att","vz","tm"]) v[c] = nums(v[c]) || [null, null];
```
map.js:180 `carrierRows`: render `${fmt(c[k][0])}% <span class="meta">· ${fmt(c[k][1])}%</span>`.

index.html. Counties now arrive as numbers through `goaMap.countyById`, but the formatting should
not depend on that:
```js
// index.html:225
if (/^\d{4}$/.test(String(t.year))) TAX_YEAR = +t.year;
// index.html:472 (planRows)
${+p.contract_months > 0 ? `, ${int(+p.contract_months)}-month contract` : ""}
// index.html:518 (card)
${p.intro_months && p.price_after != null ? `, ${usd(later(p),2)}/mo after ${int(+p.intro_months)} months` : ""}
// index.html:534-540 (internet): wrap every f[i] / m[i] in a formatter
const nf = v => isFinite(+v) ? (+v).toLocaleString("en-US") : "–";
//   `${f ? nf(f[0]) + " Mbps" : "–"}` ... `${m ? nf(m[0]) + " Mbps" : "–"}` and the h2 `${nf(f[0])}`
// index.html:585-589 (coverageSec): `${nf(cf[k][0])}% ... ${nf(cf[k][1])}%`, title `${nf(cf.att[0])}%`
```
Rule for all future code: every `${...}` in an HTML template is either `esc(...)` or one of
`usd`/`int`/`mbps`/`nf`, which always return a number string. Add a Playwright test that loads
poisoned fixtures (the payload pattern above) and asserts `window.__xss` stays undefined.

## SEC-02: `javascript:` URLs in plans.json reach an href (Medium)

**Where.** index.html:627, the best-match button in `phone()`:
`<a class="btn btn-quiet btn-sm" href="${esc(b.u)}" target="_blank" rel="noopener">`.
`esc()` prevents breaking out of the attribute but doesn't check the scheme. Every other data URL
goes through `link()`/`safeUrl()`.

**Proof.** With `plans.json` `u` set to `javascript:(...).push('PLAN_U_HREF')`, clicking "See ...
plans" ran it (PLAN_U_HREF). Under the SEC-04 CSP the click is blocked ("Running the JavaScript
URL violates ... script-src").

**Fix.** Make `safeUrl` accept `https:` only and parse the URL. Every URL in the data is already
https (0 `http://` in isp_plans.json, plans.json, future/, donate.json). Then route this button
through `link()`:
```js
// index.html:250-251
const safeUrl = u => { try { const x = new URL(String(u).trim()); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } };
const link = (u, t, cls) => { const h = safeUrl(u); return h ? `<a${cls ? ` class="${cls}"` : ""} href="${esc(h)}" target="_blank" rel="noopener noreferrer">${t}</a>` : ""; };
// index.html:627
${link(b.u, `See ${esc(b.c)} plans`, "btn btn-quiet btn-sm")}
```
The second argument of `link()` is HTML, so callers must escape it (they do today).

## SEC-03: The JSONP geocoder has full page privilege (Medium)

**Where.** address.js:30-52 (`geocode`) injects `<script src="https://geocoding.geo.census.gov/...&format=jsonp&callback=goaGeo…">`.

**What's already right**
- The callback name is `goaGeo` + counter + base36 time, all alphanumeric.
- The script tag is removed, the callback deleted, and on timeout a no-op is kept so a late reply
  doesn't throw.
- `onerror` rejects the promise.
- Displayed fields are escaped (see "What held up").

**CORS check (2026-12-07).** fetch/JSON isn't an option yet.
`curl -sI -H "Origin: https://example.org" ".../onelineaddress?...&format=json"` returns
`200 application/json` and `Vary: Origin`, but no `Access-Control-Allow-Origin`. An `OPTIONS`
preflight returns `200` with `Allow: GET,POST,HEAD,OPTIONS` and no CORS headers. The server
sanitizes the callback: `alert(document.domain)//`, `x=1;y` and `a b` fall back to plain JSON, and
`<script>` gets a WAF "Request Rejected" page. It does accept dotted names such as `parent.alert`
(see SEC-05). Re-check now and then. If `Access-Control-Allow-Origin` ever appears, replace the
whole bridge with:
```js
const r = await fetch(`https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?benchmark=Public_AR_Current&vintage=Current_Current&layers=2020%20Census%20Blocks,Counties&format=json&address=${encodeURIComponent(q)}`, {credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(ms)});
const d = r.ok ? await r.json() : Promise.reject(new Error("unreachable"));
```
Then set `connect-src 'self' https://geocoding.geo.census.gov` and `script-src 'self'`.

**Risk.** Whatever the geocoder host returns runs as our page. A compromise of
geocoding.geo.census.gov (or of its TLS) means full control of the site for everyone who looks up
an address. Unvalidated fields also flow into code: `a.state` is used in
`fetch(\`data/fcc/tiles/${st}.json\`)` at address.js:68 and :85.

**Proof** (stubbed hostile geocoder, current code):
- The response body ran in our origin. It read `localStorage.goa`, where the remembered address is
  saved, wrote `parent.document`, and navigated the top window away (`EVIL parentDOM | ls:{...}`,
  page ended on another URL).
- `state: "../../x"` made the page request `/data/x.json`. This is a same-origin path traversal,
  low impact on its own.

**Fix (tested).** Run the JSONP inside a sandboxed, opaque-origin iframe that posts back plain JSON
text, and validate every field in the page. With this in place the same hostile response printed
`EVIL parentDOM-blocked | ls-blocked | cookie-blocked | topnav-blocked`. The page stayed put, and a
normal lookup still rendered 6 provider cards and 15 plans with 0 CSP violations.

New file `geo.html` (served from the site root):
```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' https://geocoding.geo.census.gov; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Census geocoder bridge</title>
<script src="geo-bridge.js"></script>
</head>
<body></body>
</html>
```
New file `geo-bridge.js`:
```js
/* Runs inside <iframe sandbox="allow-scripts" src="geo.html">: an opaque origin with no access to the
   site's DOM, localStorage or cookies. A compromised geocoder can only run code in here. */
"use strict";
(function () {
  var GEO = "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?benchmark=Public_AR_Current&vintage=Current_Current&layers=2020%20Census%20Blocks,Counties&format=jsonp";
  var n = 0;
  addEventListener("message", function (e) {
    var m = e.data;
    if (e.source !== parent || !m || typeof m.id !== "number" || typeof m.q !== "string") return;
    var cb = "g" + (++n), s = document.createElement("script"), done = false;
    var reply = function (ok, d) {
      if (done) return; done = true;
      window[cb] = function () {}; s.remove();
      var text = null;
      if (ok) { try { text = JSON.stringify(d); } catch (err) { ok = false; } }
      parent.postMessage({ id: m.id, ok: ok, d: text }, "*"); // can't name the parent origin from an opaque origin; the parent checks e.source
    };
    window[cb] = function (d) { reply(true, d); };
    s.onerror = function () { reply(false); };
    s.src = GEO + "&callback=" + cb + "&address=" + encodeURIComponent(m.q.slice(0, 300));
    document.head.appendChild(s);
  });
  parent.postMessage({ ready: true }, "*");
})();
```
address.js: replace `let seq = 0;` through the end of `geocode()` (lines 28-52) with:
```js
// The geocoder's JSONP runs in a sandboxed iframe (geo.html); only validated plain data comes back.
let bridgeP = null, mid = 0;
const pend = new Map();
function bridge(){
  if (bridgeP) return bridgeP;
  bridgeP = new Promise((res, rej) => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts"); f.src = "geo.html"; f.hidden = true; f.tabIndex = -1; f.title = "Census geocoder";
    const t = setTimeout(() => { bridgeP = null; f.remove(); rej(new Error("unreachable")); }, 10000);
    addEventListener("message", e => {
      if (e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      if (e.data.ready) { clearTimeout(t); res(f); return; }
      const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id);
      let d = null; try { d = e.data.ok && typeof e.data.d === "string" ? JSON.parse(e.data.d) : null; } catch (err) {}
      d ? p.resolve(d) : p.reject(new Error("unreachable"));
    });
    document.body.appendChild(f);
  });
  return bridgeP;
}
const BLOCK = /^\d{15}$/, CTY = /^\d{5}$/, ST = /^[A-Z]{2}$/, ZIP = /^\d{5}$/;
// Resolves to a list of matches (possibly empty); rejects when the geocoder can't be reached
async function geocode(q, ms = 20000){
  const f = await bridge(), id = ++mid;
  const d = await new Promise((resolve, reject) => {
    const t = setTimeout(() => { pend.delete(id); reject(new Error("timeout")); }, ms);
    pend.set(id, {resolve: v => { clearTimeout(t); resolve(v); }, reject: e => { clearTimeout(t); reject(e); }});
    f.contentWindow.postMessage({id, q: String(q).slice(0, 300)}, "*");
  });
  const seen = new Set(), out = [];
  for (const m of (d.result && Array.isArray(d.result.addressMatches) ? d.result.addressMatches : []).slice(0, 20)) {
    const g = m.geographies || {}, b = (g["2020 Census Blocks"] || [])[0], c = (g.Counties || [])[0], a = m.addressComponents || {};
    const lat = +(m.coordinates || {}).y, lng = +(m.coordinates || {}).x, block = String(b && b.GEOID);
    if (!BLOCK.test(block) || !isFinite(lat) || !isFinite(lng) || typeof m.matchedAddress !== "string") continue;
    const k = m.matchedAddress + block; if (seen.has(k)) continue; seen.add(k);
    const county = c && CTY.test(String(c.GEOID)) ? String(c.GEOID) : block.slice(0, 5);
    out.push({address: pretty(m.matchedAddress.slice(0, 200)), lat, lng, block, county,
      zip: ZIP.test(a.zip) ? a.zip : "", st: ST.test(a.state) ? a.state : "",
      countyName: c && typeof c.NAME === "string" ? c.NAME.slice(0, 100) : ""});
  }
  return out;
}
```
The callers in index.html don't change: same promise, same result shape, same rejections. The
deploy workflow must publish `geo.html` and `geo-bridge.js`; it does, because they are top-level
files.

If the bridge isn't shipped, at least add the validation block (the regexes and the `out.push`
above) to the existing callback, and keep `https://geocoding.geo.census.gov` in the page's
`script-src`.

## SEC-04: No CSP or security headers; inline scripts block a strict CSP (Medium)

**Where.** No page has a CSP. Inline `<script>` blocks are in index.html (lines 196-662, the whole
app) and donate.html (lines 131-200). `<style>` blocks appear once in each of the 8 pages.

`style="..."` attributes, 133 in total:

| Page | Count |
|---|---|
| index.html | 89 (41 in static markup, 48 inside JS templates) |
| styleguide.html | 29 |
| donate.html | 4 |
| why.html | 3 |
| 404.html | 2 |
| methodology.html | 2 |
| privacy.html | 2 |
| terms.html | 2 |

map.js adds 2 more through templates. Element `.style.x =` assignments from d3 and map.js go
through CSSOM, and CSP does not restrict those.

**Fix**
1. Move each inline script to a file, verbatim:
   - index.html: everything between `<script>` and `</script>` after future.js goes into **app.js**,
     loaded with `<script src="app.js"></script>` in the same place, after future.js.
   - donate.html: the block goes into **donate.js**, loaded with `<script src="donate.js"></script>`
     at the end of body.

   No code changes are needed. The block-scoped `{ ... }` and the `function run` hoisting behave
   the same in a classic external script. Tested: identical results, 0 violations.
2. Styles, pragmatically: keep `'unsafe-inline'` for styles for now. 133 attributes are not worth
   hashing, and a style attribute can't run script once script-src is strict. Next step: move the 8
   `<style>` blocks into CSS files, then use
   `style-src 'self' 'unsafe-inline'; style-src-elem 'self'`. Browsers that understand
   `style-src-elem` will then reject injected `<style>` elements, the vector for CSS
   attribute-selector exfiltration, while still allowing `style=""`. Older browsers fall back to
   `style-src`.
3. Serve the headers in `_headers` (written; see that file) on Cloudflare Pages or Netlify.
4. GitHub Pages can't send headers. Put these as the first elements after `<meta charset>` in every
   page, before any `<link>` or `<script>`:

   Pages other than geo.html, once SEC-03 (bridge), SEC-04 step 1 and SEC-06 (fonts) are done:
   ```html
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests">
   <meta name="referrer" content="no-referrer">
   ```
   Interim variants:
   - Before the bridge ships, index.html needs
     `script-src 'self' https://geocoding.geo.census.gov`.
   - Before fonts are self-hosted, add `https://fonts.googleapis.com` to `style-src` and set
     `font-src https://fonts.gstatic.com`.

   geo.html carries its own meta (shown in SEC-03).

   A `<meta>` CSP can't do:
   - `frame-ancestors`: no clickjacking protection on GitHub Pages; `X-Frame-Options` can't be set
     by meta either.
   - `report-uri` / `report-to`: we deliberately send no reports. A report endpoint would be a new
     third party and would conflict with "no tracking".
   - `sandbox`.
   - Applying to anything loaded before the meta tag, which is why it must come first.

   `Permissions-Policy`, HSTS, `X-Content-Type-Options` and `Cross-Origin-Opener-Policy` have no
   meta form. GitHub Pages already sends HSTS for `*.github.io`.

**Allowlist rationale**
- `script-src 'self'`: vendor/d3 and topojson are local. The geocoder host is only needed by
  geo.html, or by index.html before the bridge ships.
- `connect-src 'self'`: every fetch is `data/…`.
- `img-src 'self'`: icons only; no `data:` URIs are used.
- `font-src 'self'`: after self-hosting.
- `frame-src 'self'`: geo.html.
- `form-action 'none'`: all forms are handled in JS with `preventDefault`.
- `base-uri 'none'` and `object-src 'none'`.

**Verified.** The policy (header plus the meta above) was run on the test copy with app.js and
donate.js extracted and fonts removed. A full address lookup rendered map, results, 6 provider
cards and 15 plans, and donate.html rendered, all with 0 CSP violations. On the poisoned data the
same build ran none of the 7 payloads (26 violations reported instead).

`_headers` layering: `/*` carries a baseline CSP that still allows the census host, because
geo.html needs it. Each page's own meta CSP narrows that to `script-src 'self'`, and browsers
enforce both policies. This is the only portable way: Cloudflare joins duplicate headers from
overlapping rules with commas. The header and meta pair was tested together.

**Referrer-Policy: `no-referrer`.** The site has nothing to gain from referrers. Carriers, ISPs,
the FCC and the Census don't need to know a visitor came from us, and `no-referrer` matches the
privacy promise. Page URLs carry no address today, but this also protects against that in future.
Set by header and by meta.

## SEC-05: The Census JSONP endpoint is a CSP-bypass gadget (Low)

While `https://geocoding.geo.census.gov` is in a page's `script-src`, an attacker who finds any
HTML injection can load
`…onelineaddress?format=jsonp&callback=parent.someFunction` inside `<iframe srcdoc>`. srcdoc
documents inherit the page's CSP, and `frame-src` doesn't apply to them. The endpoint accepts
dotted callbacks. **Proved:** an injected srcdoc iframe called `parent.__gadget(...)` under the
stage-1 policy. The impact is limited, because the argument is fixed JSON. **Fixed by** the SEC-03
bridge plus `script-src 'self'` on the pages; re-tested, the load is blocked.

## SEC-06: Third-party requests vs. "No tracking" (Medium, privacy)

**Where.** Every page (404, donate, index, methodology, privacy, styleguide, terms, why; lines 7-9
or 14-15) loads `https://fonts.googleapis.com/css2?...` and so `fonts.gstatic.com`. Google gets the
IP, user agent and referrer of every visit. index.html:124 says "No tracking". privacy.html lines
52, 88 and 89 do disclose Google Fonts and cdnjs. DevOps is replacing cdnjs with vendor/ now; the
test copy confirmed index.html no longer calls it once it points at local files.

**Runtime third-party inventory (Playwright, full flow)**

| Host | When | Note |
|---|---|---|
| fonts.googleapis.com, fonts.gstatic.com | Every page | Remove |
| geocoding.geo.census.gov | Only on address lookup | Disclosed |

The Census host also sets a load-balancer cookie (`TS0193…`, `Domain=.geocoding.geo.census.gov`).
That is Census's cookie, not ours, and browsers that block third-party cookies drop it.
No other external images, fonts, scripts or beacons were found.

**Fix**
1. Self-host Inter and Inter Tight: OFL-licensed woff2, Latin subset, weights 400/500/600/700 and
   600/700, in `/fonts/`.
2. Add `@font-face { font-family: "Inter"; src: url(fonts/Inter-400.woff2) format("woff2"); font-weight: 400; font-display: swap; }`
   and so on to theme.css.
3. Delete the two `<link>` lines from all 8 pages, then update privacy.html lines 52, 88 and 89.

The `_headers` cache rule for `/fonts/*` is already there.

## SEC-07: Restored localStorage isn't validated; unticking Remember doesn't erase (Low*)

**Where.** index.html:648-659 (restore) and index.html:395 (`save`).
- `lines = s.lines || 2` goes straight into HTML (`${L}` in `phone()`).
- `s.sv` and `s.mine` are interpolated into `querySelector` selectors.
- `s.geo` is trusted wholesale.

**Proof.** Writing `goa.lines = '2<img … LS_LINES>'` from another page on the same origin, then
opening index.html, ran LS_LINES. This needs same-origin script, which is a real risk on
`<owner>.github.io/<repo>/`: every Pages project of that owner shares one origin and its
localStorage. A custom domain removes that.

**Privacy.** The answers (bills, ZIP, state) are always saved, which privacy.html discloses. The
address is saved only with Remember ticked, as promised. Unticking Remember leaves the old address
in storage until the next save.

**Fix**
```js
// restore (index.html ~650)
const pick = (v, ok, dflt) => ok.includes(v) ? v : dflt;
const pos = v => +v > 0 ? +v : "";
const validGeo = g => g && typeof g === "object" && /^\d{15}$/.test(g.block) && /^\d{5}$/.test(g.county) && /^[A-Z]{2}$/.test(g.st)
  && /^(\d{5})?$/.test(g.zip || "") && isFinite(+g.lat) && isFinite(+g.lng) && typeof g.address === "string" ? g : null;
const sv = pick(s.sv, ["w","i","b"], "w"), mine = pick(s.mine, ["good","ok","bad"], "ok");
lines = Math.min(5, Math.max(1, parseInt(s.lines, 10) || 2));
$("w-bill").value = pos(s.bill); $("w-ibill").value = pos(s.ibill); $("w-ispd").value = pos(s.ispd); $("w-owe").value = pos(s.owe);
$("w-zip").value = /^\d{5}$/.test(s.z) ? s.z : ""; $("w-st").value = NAMES[s.st] ? s.st : "";
// use sv / mine in the two querySelector calls; call setGeo only when validGeo(s.geo)
// Remember checkboxes (index.html:297-298)
const forgetAddr = () => { const v = store.get("goa"); if (v && v.geo) { v.geo = null; v.rem = false; store.set("goa", v); } };
$("w-rem").onchange = e => { $("h-rem").checked = e.target.checked; if (!e.target.checked) forgetAddr(); };
$("h-rem").onchange = e => { $("w-rem").checked = e.target.checked; if (!e.target.checked) forgetAddr(); };
```
Optional: a "Forget my answers" link that runs `localStorage.removeItem("goa")`, mentioned in
privacy.html.

## SEC-08: `safeUrl` allows http:, and links lack noreferrer (Low)

**Where.** index.html:250 accepts `http://`. `link()` and 43 rendered `target="_blank"` links use
`rel="noopener"` without `noreferrer`. Static links in why/privacy/methodology are the same.
Modern browsers already treat `target=_blank` as noopener, and with `Referrer-Policy: no-referrer`
nothing leaks. **Fix:** the SEC-02 `safeUrl`/`link` replacement makes it https-only and adds
`noreferrer`. Use `rel="noopener noreferrer"` on static outbound links too, as belt and braces for
hosts where the meta tag is stripped.

## SEC-09: Pipeline forwards FCC credentials on redirects (Low)

**Where.** pipeline/build_fcc.py:36, build_fcc_tiles.py:30 and build_fixed.py:64-65 pass
`username` and `hash_value` as `Request(headers=...)`. Python's `HTTPRedirectHandler` copies those
headers onto the redirected request, to any host and even from `https:` to `http:`.

**Proof.** A local 302 from 127.0.0.1 to 127.0.0.2 delivered `Username: U, Hash_Value: SECRET` to
the second host. With `add_unredirected_header` it delivered nothing.

**Fix**
```python
req = urllib.request.Request(API + path)
req.add_unredirected_header("username", os.environ["FCC_USERNAME"])
req.add_unredirected_header("hash_value", os.environ["FCC_HASH_VALUE"])
```

**Other checks, all clean**
- Credentials come only from environment variables, never argv.
- Log lines print file names, counts and exception text. `HTTPError`/`URLError` strings don't
  include request headers.
- No output file under data/ contains `username`/`hash_value`.
- Zips are read in memory with `ZipFile.read`, with no `extractall`, so no zip-slip.
- build_future.py sends no credentials and runs `pdftotext` with an argument list, not a shell.

Keep FCC creds in a CI secret only if the pipeline ever runs in Actions. Never `echo` them, and
don't run the pipeline on `pull_request` from forks.

## SEC-10: Deploy and hosting (Low)

- **Denylist staging.** .github/workflows/get-off-att.yml stages with an rsync denylist. It
  correctly excludes node_modules, tests, pipeline, docs, package*.json, playwright* and dotfiles,
  but anything new is published by default. vendor/d3-entry.mjs, vendor/LICENSES.md and `_headers`
  ship today; they are harmless. Prefer an allowlist: `*.html *.js *.css _headers
  site.webmanifest robots.txt sitemap.xml icons/ vendor/*.js fonts/ data/`.
- **Action pinning.** Actions are pinned by tag (`@v4`, `@v5`). Pin to commit SHAs, since the
  deploy job holds `pages: write` and `id-token: write`.
- **GitHub Pages limits.** No custom headers, so no `frame-ancestors`, HSTS on a custom domain,
  Permissions-Policy, or cache control (Pages serves `max-age=600` for everything). The site has no
  state-changing actions, so clickjacking impact is low. Cloudflare Pages, as DEPLOY.md
  recommends, serves `_headers` as written.

## SEC-11: Supply chain, vendored libraries (Info)

- `vendor/topojson-client-3.1.0.min.js` is byte-identical to npm topojson-client 3.1.0
  `dist/topojson-client.min.js` (sha384 match). It provides `topojson.feature`, the only function
  map.js uses.
- `vendor/d3-7.9.0.custom.min.js` is a custom subset with its build documented in
  vendor/LICENSES.md. The name says 7.9.0, but its sub-modules are whatever resolved in range
  (d3-geo 3.1.2 and so on; the node_modules here has d3 7.9.2). To make rebuilds reproducible, pin
  exact versions in package.json (`"d3": "7.9.0"`) and keep the lockfile. No `eval` or `Function(`
  in either file.
- Optional SRI. It works for same-origin scripts and catches CDN-edge tampering:
  - `vendor/d3-7.9.0.custom.min.js` `integrity="sha384-NtKBqL5u7BvZ9miOMOZbEruhLDdEVrXx+JagrAQCtkS2+lRpfPoaMLycWpafaQDi"`
  - `vendor/topojson-client-3.1.0.min.js` `integrity="sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67"`

  These must be regenerated on every rebuild, so add them only if CI checks them.

## Cache policy (in `_headers`)

| Path | Cache-Control | Why |
|---|---|---|
| `/`, `/*.html` | `max-age=0, must-revalidate` | A deploy shows at once |
| Top-level `*.js`, `theme.css` | `max-age=300, must-revalidate` | Fixed names. Add `?v=<build>` to move them to immutable |
| `/vendor/*`, `/fonts/*` | `max-age=31536000, immutable` | Version in the file name |
| `/data/*` | `max-age=3600, stale-while-revalidate=86400` | Names aren't versioned |

For a long cache on data, publish each build under a versioned path such as
`data/2026-06-30/fixed/01089.json`, or add `?v=<asof>` read from a small uncached manifest. Then
switch `/data/*` to `immutable`. donate.html already fetches donate.json with `cache: "no-cache"`.

## Order of work for front-end

1. SEC-02 and SEC-01: small edits that close the proved XSS sinks.
2. SEC-04 step 1: move the inline scripts to app.js and donate.js.
3. SEC-06: self-host fonts.
4. SEC-03: geocoder bridge plus validation.
5. SEC-04 step 4: meta CSP on every page.
6. SEC-07, SEC-08.

Pipeline owner: SEC-09. DevOps: SEC-10 and SEC-11.
