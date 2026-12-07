# Round 2: security and release inspection

Inspection date 2026-12-07, at commit `f0c53d6` on `claude/serene-ramanujan-hioo50`. This was an
inspection only: no site, config or workflow file was changed. Round 1 is `docs/audits/security.md`
(SEC-01 to SEC-11). Line numbers drift because other people are editing, so search for the quoted
code.

## How it was tested

- **Scratch copy.** The site was copied to a scratch folder. Big shard folders were trimmed to the
  four fixture counties (01089, 09003, 11001, 30011) and states (AL, CT, DC, MT). Nothing in the
  repo was modified.
- **Headers-capable server.** A small Node server (`server.js`, about 40 lines) applies `_headers`
  the way Cloudflare Pages does: every matching rule applies, duplicate headers are joined with `, `,
  `! Name` removes a header, and a missing path gets `404.html` with status 404. It ran in four
  configurations:
  - **8834:** `_headers` plus the meta CSPs, as on Cloudflare Pages.
  - **8837:** meta CSPs only, as on GitHub Pages.
  - **8835:** neither. With no CSP backstop, this proves the escaping on its own.
  - **8838, 8840, 8841:** proposed fixes.
- **Chromium driven with playwright-core.** Every off-site request was logged. Census replies were
  replayed from `tests/fixtures/geocoder/`.
- **Planted payloads.** The payload was
  `"'><img src=x data-xp="TAG" onerror="(window.__xss=window.__xss||[]).push('TAG')">`. A run
  counts as failed if any `[data-xp]` element reaches the DOM (escaping failed, whether or not CSP
  blocked it), any `javascript:` URL lands in an `href`/`src`, or `window.__xss` fills.

**Not covered.** During the inspection someone else had uncommitted work in progress:
- `address.js`, `map.js`, `fixed.js`: tile chunks `data/tiles/{m|f}/{cx}-{cy}.json` and
  `data/fcc/tiles/{cx}-{cy}.json`, plus `?v=` from `data/version.json`.

The tests here ran on the committed per-state tiles. The bridge code (`bridge()`/`geocode()`) is not
touched by that diff. The `?v=` value is regex-checked (`^[\w.-]{1,40}$`). Once it lands, re-run the
planted-payload sweep with `str` and `url` modes on the new chunk and index files.

## Summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| SR-01 | **Medium** (on GitHub Pages) | Any website can frame `geo.html` without a sandbox. A hostile geocoder reply then runs as our origin and reads saved addresses | Proved; fix tested |
| SR-02 | Low | The header CSP allows the Census script host on every path, and `geo.html` relies on the parent to sandbox it | Fix tested |
| SR-03 | Low | The bridge never recovers once its frame dies: every later lookup waits 20 s and fails. It also leaks a listener per failed start | Proved |
| SR-04 | Low | Deploy still stages with a denylist (SEC-10 open). `icons/og-template.html` ships, loads Google Fonts and has no CSP | Proved |
| SR-05 | Low | Actions are pinned by tag, `checkout` persists the token, and the Pages environment branch rule isn't enforced in code | Open |
| SR-06 | **Medium** (repo, outside the site) | `.github/workflows/rules.yml` uses `tj-actions/changed-files@v41` (CVE-2025-30066) and interpolates its output into `run:` | Open |
| SR-07 | Info | The d3 bundle rebuilds byte-identical today, but versions aren't pinned (SEC-11 partly open) | Verified |
| SR-08 | Info | CSP residue: `style-src 'unsafe-inline'`, no `style-src-elem`, no Trusted Types. `no-referrer` breaks nothing | Accepted / optional |
| SR-09 | Info | A fixed-broadband shard with numbers stored as strings crashes the tab (data robustness, not XSS) | Proved |
| SR-10 | Info | The test suite misses the SR-01/SR-02 cases, and `csp.spec.js` can't parse `! Header` | Open |

Release verdict: **no blocker for shipping on Cloudflare Pages.** On GitHub Pages, apply the
one-line SR-01 guard before launch. SR-06 belongs to the repo, not this site, but should be fixed
regardless.

---

## Round 1 re-verification

| Round 1 | Result | Evidence |
|---|---|---|
| SEC-01 numeric innerHTML | **Fixed** | See the sweep below. Every numeric field went through `nf`/`fmt`/`int`/`usd`/`mbps`, or was coerced by `nums()` in map.js. 0 payload elements |
| SEC-02 `javascript:` href | **Fixed** | `url` mode put `javascript:` in every https field of plans, isp_plans, donate, future, manifest and taxes: 0 such hrefs rendered. `safeUrl` is https-only and the best-match button goes through `link()` (`${link(b.u, ...`) |
| SEC-03 JSONP at page privilege | **Fixed inside the site** (see SR-01 for outside) | The hostile reply printed `origin=null \| ls-blocked \| cookie-blocked \| parentDOM-blocked \| parentLS-blocked \| topnav-blocked \| popup=false`. Fake `fetch`/`img` exfiltration was blocked by `default-src 'none'`. Navigating the frame to another origin was blocked by the parent's `frame-src 'self'`. Forged replies (bad GEOID `../../../evil`, state `../../x`, zip `<b>`, HTML in `matchedAddress`/`NAME`) were dropped or escaped. No request for `/data/x.json` |
| SEC-04 CSP + inline scripts | **Fixed** | No inline `<script>` in any page. All 8 pages carry the meta CSP first in `<head>`. All 10 routes, a full lookup and the map flow ran with **0 CSP violations**, both with headers and meta (8834) and with meta only (8837) |
| SEC-05 JSONP gadget | **Fixed for pages**; still reachable through `geo.html` (SR-02) | Pages' meta has `script-src 'self'` |
| SEC-06 Google Fonts | **Fixed** for the 8 pages (fonts in `/fonts/`). Left over in `icons/og-template.html` (SR-04) | The network log below |
| SEC-07 localStorage | **Fixed** | Seeded `goa` with HTML in every field, selector-breaking `sv`/`mine` (`w]"'><img…`), a bad geo (`block: ../../../x00000`, `lat: 1e999`), `__proto__` / `constructor` keys, and array, string, number and null roots. Result: 0 payload elements, 0 page errors, no path-traversal requests. Unticking Remember erased the address at once: `{"rem":false,"st":"","z":"","geo":null}` |
| SEC-08 http: / noreferrer | **Fixed** | Every static `target=_blank` link has `noopener noreferrer`. `link()` adds `noreferrer`. donate.js sets `rel="noopener noreferrer"` and is https-only |
| SEC-09 FCC creds on redirect | **Fixed** (`pipeline/fcc_http.py`) | Re-ran the proof: a 302 from 127.0.0.1 to 127.0.0.2 now delivers no `username`/`hash_value`. All three FCC scripts import `fcc_open` |
| SEC-10 deploy/hosting | **Open** (SR-04, SR-05) | |
| SEC-11 vendor | **Verified** (SR-07) | |

### Planted-payload sweep

Each of these 16 files was poisoned one at a time, in three modes:

- **Files:** plans, isp_plans, taxes, counties, fcc/counties, future/index, future/states, donate,
  manifest, zip2county, places, fixed/09003, fixed/01089, fcc/tiles/CT, tiles/CT, us.topo.
- **Modes:**
  - `str`: append the payload to every string.
  - `num`: turn every number into `"<n>" + payload`.
  - `url`: replace every https URL with `javascript:`.

Each poisoned file then ran 4 flows: address results (CT, restored), address results (AL), ZIP
results, and the map panel plus city search. donate.json also ran donate.html.

**Results**
- **No CSP (8835):** 187 flows, **0** payload elements, **0** `javascript:` hrefs, **0** executions.
- **Positive control:** escaped payload text was visibly on the page in the plans, isp_plans,
  future/states, donate and fixed shard runs (up to 65 copies per page). So the sinks were reached,
  and they escaped.
- **Headers + meta (8834):** 139 flows, same result.
- **Targeted:** all 3,144 county `NAME`s and the place names poisoned. They render escaped in the
  panel, the datalist and the canvas `aria-label`.
- **Geocoder:** two matches with HTML in `matchedAddress` and `NAME` give an escaped picker and
  escaped results.
- **Caveat:** `num` mode was skipped for fixed shards and tiles because it crashes the tab (SR-09).

### Privacy: network and storage (all flows, headers on)

**Pages and flows covered.** Every page (index, why, donate, methodology, privacy, terms,
styleguide, 404, `/nope/deep/x`, geo.html), plus:
- a hero lookup with Remember ticked;
- the map: search, carrier layer, zoom ×2;
- a reload.

**Off-site requests.** Exactly one host was contacted:
`https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress`. It was requested from the
`geo.html` frame, with **no Referer**.

**Our own server.** Requests show the county shard and state tiles, never the block, as
privacy.html line 83 says.

**Browser storage**
- localStorage holds only `goa`.
- No cookies, no sessionStorage, no IndexedDB, no service worker.
- What `goa` contains matches privacy.html "What your browser keeps".

---

## SR-01: geo.html runs unsandboxed when another site frames it (Medium on GitHub Pages)

**Where.** `geo-bridge.js` trusts any message whose `e.source === parent`. Nothing checks that the
document really is the sandboxed child that `address.js` creates. On GitHub Pages:
- no `frame-ancestors` or `X-Frame-Options` can be sent;
- a meta CSP can't carry `frame-ancestors` or `sandbox`.

So any website can embed `https://<site>/geo.html` with a plain `<iframe>`. The bridge then runs
with **our origin**, and the attacker page is its `parent`.

**Proof** (8837, meta CSP only, the GitHub Pages setup):
1. An attacker page on another origin framed `geo.html` and got `{"ready":true}`.
2. It posted `{id:1, q:"1 Main St"}`.
3. The bridge loaded the Census JSONP in our origin. With a hostile reply, the attacker got this
   back:
   ```
   ATTACKER got {"stolen":"{\"geo\":{\"address\":\"SECRET 1 Home St\"}}","origin":"http://127.0.0.1:8837"}
   ```

The meta CSP doesn't help, because reading `localStorage` and calling `parent.postMessage` are not
network fetches. The same reply could also navigate the attacker's top window and open popups:
`popup=true` and `/pwned` were hit.

So the SEC-03 sandbox is bypassed for any visitor who lands on a hostile page. It still needs a
compromised or spoofed Census reply, which is the same precondition as SEC-03.

On 8834 (Cloudflare `_headers`), `frame-ancestors 'self'` blocks the cross-origin frame. But a
same-origin page that frames `geo.html` unsandboxed still gets `JSONP origin=http://127.0.0.1:8834
ls=SECRET`. That matters on a shared `<owner>.github.io` origin.

**Fix 1** (works on every host; tested on 8838: the framed attack gets nothing, not even `ready`, and
the app lookup still returns `090035021001034`). In `geo-bridge.js`, first line inside the IIFE:
```js
  // Only ever run as the sandboxed child of a page: opaque origin and a real parent (SR-01).
  if (self.origin !== "null" || window.parent === window) return;
```

**Fix 2** (Cloudflare/Netlify, belt and braces): give `geo.html` a header sandbox. With it,
`geo.html` is opaque even when someone frames it or opens it directly. See SR-02 for the exact
`_headers` text (tested on 8840 and 8841: an unsandboxed same-origin frame reports `origin=null`,
`ls-blocked`).

## SR-02: Header CSP: the Census host is allowed everywhere, and geo.html has no sandbox of its own (Low)

**Where.** `_headers` `/*` sets `script-src 'self' https://geocoding.geo.census.gov` for every path,
because `geo.html` needs it. Pages narrow this with their meta CSP. But any served HTML without a
meta CSP gets the census host plus `'unsafe-inline'` styles, for example `icons/og-template.html`
(SR-04) or a future page. That keeps the SEC-05 gadget reachable.

**Fix** (tested on 8841):
- 0 CSP violations across all pages and a full lookup.
- The lookup still works.
- `geo.html` is opaque even when framed without a sandbox.

Cloudflare Pages supports `! Header` to detach a header that an earlier rule set.

```
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests
  (other headers unchanged)

# The geocoder bridge: the only document that may load the Census host, always an opaque-origin sandbox.
/geo.html
  ! Content-Security-Policy
  Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'self' https://geocoding.geo.census.gov; frame-ancestors 'self'; base-uri 'none'; form-action 'none'
```

Notes on this fix:
- Netlify does not support `!`. If the site moves there, instead append a second, separate policy
  `Content-Security-Policy: sandbox allow-scripts` on `/geo.html` and keep the census host in `/*`.
  That was tested on 8840; the two policies are joined with a comma and both enforced.
- Update the `_headers` header comment to match.
- Update `tests/csp.spec.js` (see SR-10).

**geo.html meta CSP.** It is minimal and correct. `default-src 'none'` covers connect, img, frame,
object and form, and `base-uri` and `form-action` are set. `frame-ancestors` can't go in a meta tag.
`sandbox` can't either, which is why Fix 1 of SR-01 is needed for GitHub Pages.

## SR-03: The bridge does not recover from a dead frame (Low)

**Where.** In `address.js` `bridge()`, `bridgeP` stays resolved to the iframe forever. Two ways the
frame can die:
- **The hostile reply navigates the sandbox away.** In the proof it ended on
  `chrome-error://chromewebdata/` after `frame-src` blocked the navigation.
- **The browser drops the frame.**

Either way, every later `geocode()` waits the full 20 s and rejects (`2nd lookup -> "rej:timeout"`).
Users see "couldn't reach the geocoder" until they reload.

Also:
- Each failed `bridge()` (10 s ready timeout) adds another `message` listener that is never removed.
- `geo-bridge.js` keeps a script element and callback for every reply that never arrives.

**Fix** (`address.js`):
- In `bridge()`: keep the handler in a variable `onMsg`.
- In the ready-timeout branch: `removeEventListener("message", onMsg)`.
- In `geocode()`'s timeout:
  ```js
  const t = setTimeout(() => {
    pend.delete(id);
    if (!pend.size && bridgeP) { const old = bridgeP; bridgeP = null; old.then(f => f.remove(), () => {}); }
    reject(new Error("timeout"));
  }, ms);
  ```
  so the next lookup builds a fresh sandbox. A real Census outage only costs one extra frame per
  lookup.
- In `geo-bridge.js`, add a 25 s timer per request that calls `reply(false)`.

The confidentiality model is unchanged. A compromised geocoder can already see every address, so a
listener planted in the sandbox that snoops later queries adds nothing. Recreating the frame still
clears it.

## SR-04: Denylist deploy publishes a template that loads Google Fonts (Low)

**Where.** `.github/workflows/get-off-att.yml` "Stage public files only" excludes
`node_modules tests pipeline docs package*.json playwright* test-results .*`. Everything else ships.

| File | Problem |
|---|---|
| `icons/og-template.html` | Loads `https://fonts.googleapis.com/css2?...` and has no meta CSP. On GitHub Pages it really calls Google if anyone opens it. Under `_headers` it logs a CSP error (seen on 8834) |
| `vendor/d3-entry.mjs`, `vendor/LICENSES.md`, `_headers` | Harmless |
| `styleguide.html` | Public, but `noindex` |

`docs/` is excluded (correct: audits name file paths and attack details).

**Pipeline, tests and the FCC credential.**
- No pipeline or test file is published.
- No FCC credential is in any output: `grep -ri hash_value data/` finds nothing.
- `git log -p --all` (75 commits) shows only environment-variable reads and the round-1 dummy
  string `SECRET`.

**Fix.** Stage from an allowlist (replace the `rsync` command):
```sh
mkdir -p "$RUNNER_TEMP/site"
cp -a *.html *.js *.css _headers site.webmanifest robots.txt sitemap.xml icons fonts data "$RUNNER_TEMP/site/"
mkdir -p "$RUNNER_TEMP/site/vendor" && cp -a vendor/*.js vendor/LICENSES.md "$RUNNER_TEMP/site/vendor/"
rm -f "$RUNNER_TEMP/site/icons/og-template.html" "$RUNNER_TEMP/site/playwright.config.js"
```
Also, in `icons/og-template.html`, point the fonts at `../fonts/*.woff2` (it is a render source; it
needn't use Google either).

## SR-05: Workflow hardening (Low)

`.github/workflows/get-off-att.yml`.

**What is already right**
- Top-level `permissions: contents: read`.
- `pages: write` and `id-token: write` are given only to the deploy job.
- Deploy runs only when `github.ref == 'refs/heads/main'` and the event isn't `pull_request`.
- No secrets are used.
- The PR runs (`npm ci` + Playwright on fork code) get a read-only token.

**Fix**
1. Pin every action by commit SHA. These are the tag targets on 2026-12-07 from `git ls-remote`;
   verify them before committing. Dependabot (`package-ecosystem: github-actions`) keeps them
   current.
   ```yaml
   - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262          # v4
   - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020        # v4
   - uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02   # v4
   - uses: actions/configure-pages@983d7736d9b0ae728b81ab479565c72886d7745b   # v5
   - uses: actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3
   - uses: actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e      # v4
   ```
2. Add `with: persist-credentials: false` to both `actions/checkout` steps. Otherwise the job token
   sits in `.git/config` while 43 npm packages and Playwright run. The deploy staging already
   drops `.git`.
3. In repo Settings > Environments > `github-pages`, set Deployment branches to "Selected branches:
   main". That way a future workflow edit can't deploy from another branch.
4. Once on Cloudflare (DEPLOY.md), scope `CLOUDFLARE_API_TOKEN` to "Cloudflare Pages: Edit" on that
   one account. Pass it only in the deploy step's `env:`, as DEPLOY.md already shows, and never on
   `pull_request`.

## SR-06: rules.yml uses a once-compromised action and interpolates its output (Medium, repo-level)

**Where.** `.github/workflows/rules.yml` runs on `push` to main and on `pull_request`. It has no
`permissions:` block.
```yaml
- uses: tj-actions/changed-files@v41
- run: go run ./tools/internal/verify-rule-references ${{ steps.changed-files.outputs.all_changed_files }}
```

**Risk**
- **Compromised action.** `tj-actions/changed-files` tags were repointed to a secret-dumping commit
  in March 2025 (CVE-2025-30066). A tag pin offers no protection against that happening again.
- **Script injection.** The `${{ }}` expression is expanded into the shell script itself. A PR that
  adds a file named, for example, `indicators/$(curl …).yml` runs code in CI.
- **Default token.** On `push` it runs with the repo's default token permissions.
- **Outdated actions.** `actions/checkout@v2` and `setup-go@v2` are on unsupported Node versions,
  and so is `go.yml`.

**Fix**
```yaml
permissions:
  contents: read
...
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
        with: { fetch-depth: 0, persist-credentials: false }
      - name: Verify rule references
        env:
          BASE: ${{ github.event.pull_request.base.sha || github.event.before }}
        run: |
          git diff --name-only -z "$BASE" HEAD -- 'indicators/*.yml' 'indicators/*.yaml' \
            | xargs -0 -r go run ./tools/internal/verify-rule-references
```
This drops the third-party action and passes file names as arguments, not as shell text. Also move
`setup-go` to a SHA-pinned current major.

## SR-07: Vendored libraries (Info)

**Verified**
- `vendor/d3-7.9.0.custom.min.js` sha256 `cc838746…ca96ef` and
  `vendor/topojson-client-3.1.0.min.js` sha256 `25cd02ae…3ebb89` match `vendor/LICENSES.md`.
- topojson is byte-identical to npm `topojson-client@3.1.0` `dist/topojson-client.min.js`.
- Rebuilding d3 with the documented command (with `esbuild@0.28.2`, d3-geo 3.1.2) produced a
  **byte-identical** file.
- `npm audit`: 0 vulnerabilities (43 dev dependencies).

**Still open from SEC-11**
- `package.json` has `"d3": "^7.9.0"`, which the lockfile resolves to 7.9.2.
- The rebuild command `npm i d3@7.9.0 esbuild` floats both packages, so a future rebuild may differ.

**Fix**
- Record the exact module versions and the esbuild version in `LICENSES.md`.
- Rebuild with `npm i --save-exact d3@7.9.0 esbuild@0.28.2` and the listed module versions.
- Optionally add a CI step that compares `sha256sum vendor/*.js` with the table.

## SR-08: CSP residue and Referrer-Policy (Info)

**Directives**
- `script-src 'self'` on pages. `connect-src 'self'`: all fetches are `data/…`.
- `img-src 'self'`, `font-src 'self'`, `manifest-src 'self'`.
- `frame-src 'self'`, needed for `geo.html`. It also blocked the sandbox navigating to another
  origin in the SR-01 tests.
- `base-uri 'none'`, `form-action 'none'`, `object-src 'none'`.

All are minimal. 0 violations on every page.

**Optional next steps**
- **Styles.** `style-src 'unsafe-inline'` remains, since every page has a `<style>` block plus
  `style=""` attributes. Move the `<style>` blocks into CSS files and add `style-src-elem 'self'`, as
  round 1 planned.
- **Trusted Types.** `require-trusted-types-for 'script'` would be a stronger guarantee for the 19
  `innerHTML` sinks. It is a larger refactor and not needed given the sweep.

**Framing**
- **Clickjacking.** Only on Cloudflare: `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN`.
  On GitHub Pages it can't be had. The only state-changing controls are "Remember" and "Forget",
  so the impact is low; SR-01 was the real framing risk.
- **Referrer-Policy `no-referrer`.** Outbound links to carriers, FCC, Census, Stripe and Liberapay
  work without a Referer. The Census request carried none and still worked. Same-origin data fetches
  carry none either. Cloudflare hotlink protection, if ever turned on, allows empty referrers, so
  nothing breaks. Keep it.

**Header consistency.** The meta CSPs on the 8 pages are identical to each other. Each is the `/*`
header minus the census host and `frame-ancestors`. Cache-Control rules don't overlap: checked with
the server's rule-join, where no header got two values.

## SR-09: Malformed numeric shard crashes the tab (Info)

**What happens.** `data/fixed/09003.json` with numbers turned into strings crashed Chromium
("Target crashed"). In `fixed.js` `decode()`, `suffix += b[i]` concatenates strings across about
3,000 blocks. There is no XSS: the payload never rendered. But a broken pipeline run would kill the
page instead of showing "didn't load".

**Fix**
- `fixed.js decode()`: start with
  `if (!Array.isArray(raw.b) || raw.b.some(v => typeof v !== "number")) return null;`
  and the same check for `n`, `k`, `s`.
- `pipeline/validate.py` / CI: check those arrays are integer-only for the sampled shards.

## SR-10: Tests to add (Info)

`tests/csp.spec.js`:
- **Header parsing.** It treats each header as last-wins and doesn't handle `! Name`. If SR-02 lands
  as written, the line `! Content-Security-Policy` becomes a junk header. Parse it the way
  `server.js` does: join duplicates, honour `!`.
- **Pages covered.** It runs only index, donate and why. Run all 8 pages plus `geo.html`.

New tests (each was reproduced here):
1. A cross-origin page frames `geo.html` and posts `{id:1,q:"x"}`. Assert no Census request and no
   `ready`. This covers SR-01.
2. A hostile JSONP reply (the `EVIL` body from this inspection) gives: page URL unchanged,
   `localStorage.goa` unchanged, no `[data-xp]` in the DOM. A second lookup still resolves
   (covers SR-03).
3. Poisoned-fixture XSS sweep: the `str` and `url` modes above, asserting `window.__xss` is undefined
   and no `[data-xp]` element exists. Round 1 asked for this, and it is still not in `tests/`.
