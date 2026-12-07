# QA audit: end-to-end test suite and bug list

Owner: QA automation. Branch `claude/serene-ramanujan-hioo50`, run 2026-12-07.

## The suite

Playwright Test, pinned to `@playwright/test@1.63.0` to match the preinstalled Chromium (`/opt/pw-browsers`).
Run from `get-off-att/`:

```
npm ci
npx playwright test                 # whole suite, about 1 minute with 4 workers
QA_RUN_FIXME=1 npx playwright test  # also run the known-bug tests below (they fail until fixed)
GOA_VENDOR=1 npx playwright test    # serve d3/topojson from vendor/ instead of node_modules
npm run test:record                 # re-record the geocoder fixtures (needs network)
```

- `playwright.config.js` starts `python3 -m http.server` on a free port and serves the site folder.
- `tests/helpers.js` gives every test a page that:
  - serves the cdnjs d3 and topojson URLs from `node_modules` (d3@7, topojson-client@3). It only answers cdnjs requests, so it does nothing once index.html loads `vendor/`;
  - stubs Google Fonts (blocked in this container);
  - replays real Census geocoder JSONP replies recorded in `tests/fixtures/geocoder/` (Huntsville AL, Washington DC, Ekalaka MT, Hartford CT, and one no-match), using the callback name from each request. It can also fail the request or leave it hanging;
  - refuses any other off-site request;
  - fails the test on any console error, uncaught exception or unexpected off-site request.
- Viewport 1280×900 with `deviceScaleFactor: 1` and reduced motion. The mobile tests use 390×844.

| File | Covers |
|---|---|
| `address.spec.js` | Hero search for all 4 addresses. Every results section is checked against the data files: provider cards and titles against `goaFixed.lookup`, prices, satellite, BEAD statewide totals against `states.json`, the FCC 2 km square against `goaAddr.carriers`, and measured speeds. Also: no match, geocoder unreachable, 20 s timeout (fake clock), the multi-match picker, a bare ZIP, and the result buttons. |
| `wizard.spec.js` | Wireless, Internet and Both flows. ZIP-only fallback, no-match "Continue with ZIP", geocoder failure, every validation message, ZIP input cleaning, keyboard-only use (radio arrows, Tab, Enter, Escape, stepper), and the plan math. |
| `map.spec.js` | Mobile / Home internet / Carriers layers (options, legend, aria-label, canvas repaint), metric and Where selects, county click and Reset, ZIP and place search, an unknown ZIP, the CT planning region, street-level tile loading. |
| `storage.spec.js` | Remember: the address is stored only when the box is ticked, it's restored on reload, unticking forgets it, and the two boxes stay in sync. |
| `mobile.spec.js` | 390 px: address results, the wizard and phone-plan results fit without sideways scrolling, and buttons are at least 24 px tall. |
| `pages.spec.js` | donate.html with the empty config ("Donations open soon"), only https links shown, the donate line on results, why.html, styleguide.html, every same-site link and anchor, and behaviour without d3/topojson. |
| `csp.spec.js` | index, donate and why under the CSP in `_headers`. |

Plan math check (`wizard.spec.js`): T-Mobile Essentials (`tax:false`), 2 lines, Alabama 27.12%:
t[1] $90 + fee $5.49×2 = $10.98 + tax ($100.98 × 27.12% = $27.39) = **$128.37/mo out the door**, with $70 activation.
The test asserts the row price, the receipt lines, the headline ("Visible saves you $1,800 a year") and that plans without a published 2-line price are listed as missing.

**Result: 51 tests. 41 pass, 10 are `test.fixme` known product bugs, 0 fail.** A repeat-each=2 run (102 tests) was stable in 2.1 min.
`GOA_VENDOR=1` also passes 41/41, so DevOps' custom d3 build (`vendor/d3-7.9.0.custom.min.js`: d3-geo, d3-selection, d3-zoom, d3-transition) has everything map.js uses. index.html can switch to it.

## Bugs

Severity: **P0** blocks launch, **P1** breaks a main path, **P2** wrong or misleading, **P3** polish.

### QA-08 · P0 · The CSP in `_headers` breaks index.html and donate.html
*Test: `csp.spec.js` (3 fixme).* This is a launch blocker if `_headers` ships before SEC-04 and SEC-06.
- **Repro:** serve the site with the `/*` headers from `_headers` (the test injects them), then open index.html.
- **Expected:** the map loads and an address lookup works, with no CSP violations.
- **Actual:** the inline `<script>` in index.html (`index.html:196`) and donate.html (`donate.html:131`) is blocked. The cdnjs `d3`/`topojson` tags (`index.html:190-191`) are blocked, so `d3 is not defined` and the map never loads. Google Fonts (`index.html:9`, `donate.html:9`, `why.html:8`) violates `style-src`/`font-src`. index.html has no working JavaScript at all.
- **Suspect:** `_headers:16-17` (`script-src 'self' https://geocoding.geo.census.gov`), shipped ahead of moving the inline scripts to app.js/donate.js, pointing index.html at `vendor/`, and self-hosting the fonts.
- **Fix gate:** don't deploy `_headers` until `QA_RUN_FIXME=1 npx playwright test csp` passes.

### QA-01 · P1 · "Use ZIP only" from the hero gives empty Wireless results
*Test: `wizard.spec.js` "hero no-match -> 'Use ZIP only' …" (fixme).*
- **Repro:** first visit, close the wizard. Enter `99999 Nowhere Blvd, Huntsville, AL 35805` and click Check my address. Click "Use ZIP 35805 only", then Next, then See my results.
- **Expected:** the wizard asks for the phone bill, or the results show something to compare.
- **Actual:** the wizard opens at "Where do you live?" (question 5 of 6) and skips the bill, lines and owed questions. With Wireless (the default) and no bill, `render()` outputs only the "Ready to leave?" banner: no plans and no internet section. This is the main fallback for addresses the Census can't match.
- **Suspect:** `index.html:314` (`open(null, "loc")`). `index.html:419-421` then renders nothing when `sv === "w"` and there's no bill. Either open at step 0 or `bill` when the bill is empty, or show the internet/county view for a ZIP.

### QA-02 · P2 · A remembered address never renders if map.js fails
*Test: `pages.spec.js` "without d3/topojson › a remembered address …" (fixme).*
- **Repro:** block d3/topojson (CDN blocked, offline or a privacy extension). Tick Remember, look up an address, then reload.
- **Expected:** the results render. Fresh lookups do render without the map, and a test covers that.
- **Actual:** `#results` stays hidden. The restore loop retries forever every 150 ms.
- **Suspect:** `index.html:657`. `go()` waits for `window.goaMap && goaMap.ready()`, but `goaMap` never exists when map.js throws. Fall back after a timeout or when `!window.goaMap`. Vendoring d3 makes this less likely, but it can still happen.

### QA-03 · P2 · The address's ZIP and state are stored without Remember
*Test: `storage.spec.js` "unticked: not even the ZIP …" (fixme).*
- **Repro:** leave Remember unticked, look up `4800 Bradford Dr NW, Huntsville, AL 35805`, then read `localStorage.goa`.
- **Expected:** per the hero note (`index.html:67`: "It isn't stored … unless you tick Remember"), nothing derived from the address is stored.
- **Actual:** `{"st":"AL","z":"35805","rem":false,"geo":null,…}`. The street, block and coordinates are correctly left out.
- **Suspect:** `index.html:395-398`. `save()` always writes `z`/`st`, and `S.zip` comes from the geocoded match. Drop `z`/`st` when `!rem && S.geo`, or reword the privacy note.

### QA-04 · P2 · Coverage copy says "Verizon and T-Mobile claim about the same" when T-Mobile claims 0%
*Test: `address.spec.js` "Ekalaka: coverage copy …" (fixme).*
- **Repro:** look up `100 Main St, Ekalaka, MT 59324`.
- **Expected:** a sentence that compares the best rival with AT&T and doesn't imply T-Mobile matches.
- **Actual:** the 2 km square is AT&T 95%, Verizon 95%, T-Mobile **0%**, and the lead says "Verizon and T-Mobile claim about the same."
- **Suspect:** `index.html:584`. The `|gap| < 5` branch is meant as "about the same as AT&T". Suggested copy: "Verizon claims about the same", naming the best rival.

### QA-05 · P3 · DC gets no statewide BEAD note
*Test: `address.spec.js` "DC gets statewide BEAD info …" (fixme).*
- **Repro:** look up `1600 Pennsylvania Ave NW, Washington, DC 20500`.
- **Expected:** the "Statewide, not your address" BEAD note, as for every state.
- **Actual:** "Nothing funded or announced here yet". `data/future/states.json` has 53 entries (with AS, GU, MP) but no `DC`. DC has a BEAD allocation, so check whether NTIA has published its final proposal overview.
- **Suspect:** `pipeline/build_future.py` or its source list, which produces `data/future/states.json`.

### QA-06 · P3 · A plan line prints "–" for an unknown speed
*Test: `address.spec.js` "plan line never prints a dash …" (fixme).*
- **Repro:** look up the Ekalaka address and read the Verizon card.
- **Actual:** "5G Home (cheapest at regular price): –, $60.00/mo."
- **Expected:** the speed is left out when `down` is null.
- **Suspect:** `index.html:518` (`${mbps(p.down)}, …`). In `data/isp_plans.json` Verizon 5G Home has `down: null`.

### QA-07 · P3 · A bare ZIP in the hero promises a county the map can't find
*Test: `address.spec.js` "hero bare ZIP …" (fixme).*
- **Repro:** type `20500` in the hero box and submit.
- **Actual:** the hero says "Showing your county on the map for now." while the map status says "ZIP 20500 not found."
- **Suspect:** `index.html:305`. Check `goaMap.county(q)` before promising a county.

### Observations without a fixme test (product decisions)
- **QA-09 · P2 · On first visit the wizard covers the hero address search.** `index.html:658` (`else open();`) opens the modal on load, so the page's main call to action ("Enter your address") can't be used until the visitor closes a dialog they didn't ask for. Every hero test has to click × first.
- **QA-10 · P3 · The wizard's accessible name never changes.** `index.html:167`: `aria-labelledby="wq0"` always announces "What do you have with AT&T?", even on later steps. Point it at the current step's `.q`, or label the dialog "Compare my bill".
- **QA-11 · P3 · Map place labels keep the Census suffix.** A place search shows "Huntsville city, AL is in" (map.js `search()` uses `places.json` names as is). Strip " city", " town" and " CDP" for display, as the matcher already does.
- **Info:** index.html still loads d3 and topojson from cdnjs (`index.html:190-191`). The vendored files pass the whole suite (`GOA_VENDOR=1`), so switching is low risk. The route helper becomes a no-op on its own once you switch.

## Not covered / limits
- Only Chromium. Firefox and WebKit aren't installed here.
- The geocoder is replayed, never called live. `npm run test:record` refreshes the fixtures, and a change in Census reply shape would show up there.
- No visual-regression screenshots. Canvas checks use pixel hashes, which tell whether the map changed but not whether it looks right.
- No live checks of external links (carrier and NTIA pages).
