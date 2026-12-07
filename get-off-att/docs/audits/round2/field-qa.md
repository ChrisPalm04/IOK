# Field QA, round 2: 30 real addresses end to end

Inspector: Field QA (inspection only, no site, data or test files edited).
Build tested: a scratch copy of `get-off-att/` taken at the start, at git `5775753` (branch `claude/serene-ramanujan-hioo50`), plus any uncommitted edits in the folder at that moment. HEAD had moved to `ffc19d2` by the time this was written, so re-check each finding against the current tree.
How: served from the copy with `python3 -m http.server 8831` (no gzip), driven with Playwright Chromium. The U.S. Census geocoder was called live. Each address got a fresh browser context: type it in the hero box, click "Check my address", then wait until every results section has filled (`aria-busy` cleared) or a message appears. Timings run from the click and include the live geocoder round trip. Scripts and screenshots: `/tmp/claude-0/s/565997543250/scratchpad/fieldqa/` (`scripts/addr.js`, `scripts/flows.js`, `run1.json`, `run2.json`, `run3.json`, `shots/`).

## Summary

- **Pass rate: 27 of 30 full pass, 3 partial, 0 hard fail.** All 26 matched addresses rendered all four sections: Home internet, Coming to your area, Phone coverage and Phone plans. The 3 addresses that should not match (PO box, made-up street, and Boston City Hall, which the Census geocoder can't match) all got the "couldn't match" message and the "Use ZIP … only" fallback. The ZIP-only input showed the ZIP message and the county on the map. The partials are A04 (the geocoder matched N Spring St to S Spring St), A12 (a real address the geocoder can't match) and A29 (Puerto Rico).
- **Time to results:** median 508 ms, range 368 to 1,427 ms, on an unthrottled local server. Under throttling the slowest step is the provider list, which waits for unrelated speed-test data (FQ-03).
- **Console errors:** none on 29 of 30. Puerto Rico logs three 404s (FQ-05).
- **Spot-check of providers against public knowledge: 8 of 8 plausible.** EPB fiber in Chattanooga (B01). Google Fiber in Kansas City (B02), Provo (B03) and Huntsville (B08). NextLight in Longmont (B04). LFT Fiber in Lafayette (A23). Verizon Fios, Spectrum and Astound (ex-RCN) in Manhattan (A03, A25). Frontier fiber and Spectrum in Plano (A14). GCI in Bethel, AK (A16). Hawaiian Telcom (altafiber) and Spectrum in Honolulu (A21).
- **BEAD statewide note:** present for every state tested. It is absent for DC (FQ-15) and Puerto Rico (FQ-05).
- **Coverage and county figures:** the 2 km square table and the county table were present for every matched U.S. address. The county comes out correctly as a CT planning region (A22, "Capitol Planning Region"), a Louisiana parish (A23) and an Alaska census area (A16, name issue FQ-12). The square values are biased low (FQ-02).
- **Flows:** these all passed: the Wireless, Internet and Both wizards (6, 3 and 7 steps; Back keeps answers), the wizard with ZIP only and with state only, the multiple-match picker ("100 Main St, Springfield" gave 7 choices), Remember (restored after reload in 1.4 s; unticking erases the stored address), Forget, results-TOC anchors (headings clear the sticky nav at 1280 and 390 px), back/forward over in-page anchors, mobile 390 px (no horizontal overflow; the wizard fits), and four geocoder-failure modes (abort, HTTP 500, hang, junk JSONP), each with a correct message and a working retry. Two problems: Back from methodology.html loses the results (FQ-06), and the throttled runs (FQ-03).

P0: none. **P1: FQ-01** (the home-internet savings pick ignores the speed filed at the address).

## Findings

### FQ-01 (P1): the internet savings comparison matches your speed using fixed-wireless marketing speeds, not the speed filed at your address
- **Repro:** Open the wizard and choose Internet. Enter $95 and a 300 Mbps plan speed. Address: `5400 Oak St, Kansas City, MO 64112`.
- **Actual:** The comparison box reads "Monthly, regular price, about 300 Mbps or the closest" and recommends "T-Mobile Home Internet 5G Home Internet Rely costs $45.00 a month less … $540 a year". On the same page, T-Mobile's FCC filing for this block is "up to 100 Mbps down / 20 Mbps up". Google Fiber (Core 1 Gig, $70) is on the block and does meet 300 Mbps. In Chattanooga (B01) the T-Mobile card shows "up to 25 Mbps / 3 Mbps advertised" next to the plan line "318 Mbps, $50.00/mo". AT&T Internet Air shows "300 Mbps" where AT&T filed 25/3 (B01, B02, A14, A23).
- **Expected:** A plan's speed shouldn't count as "meets your speed" when the provider's own filing at the address is lower. Cap fixed-wireless and satellite plan speeds at the filed top speed, or leave them out of the speed match and say so.
- **Suspected file:** `app.js` `pickPlan()`, about lines 356–366. The `/^(fixed_wireless|satellite)$/` exemption, then `meets` compares the unfiltered `p.down` against `need`.

### FQ-02 (P2): street-square coverage shares read 80–95% where every carrier files full coverage
- **Repro:** Any downtown address. A04 Los Angeles, A10 Phoenix, A19 Zuni and A21 Honolulu all show "AT&T claims 4G LTE on 85% of the 2 km square around you" with Verizon and T-Mobile also at 85%. A06 Houston, A08 Denver and A14 Plano show 90/90/90.
- **Data check:** In `data/fcc/tiles/TX.json`, 64,859 squares have all three carriers equal. The most common value is 90% (33,423 squares), then 85% (26,643). CO's mode is 90, NY's 95, MN's 95. FL's mode is 100. The bias changes by region, which fits the H3 hexagon area varying from place to place.
- **Expected:** A square fully covered by a carrier reads 100%, as the copy says "share of land".
- **Actual:** `share = hexes × h3.average_hexagon_area(9) / square area`. The global average hex area doesn't match the real local hex area, so full squares read low, or high (clipped to 100). Relative verdicts still work because all three carriers share the bias, but the absolute headline number is wrong.
- **Suspected file:** `pipeline/build_fcc_tiles.py` lines ~80 and ~108. Use `h3.cell_area(cell)` for each hex, or divide by the number of hexes whose centres fall in the square.

### FQ-03 (P2): the provider list waits for the state's speed-test file, so it is slow on slow networks
- **Repro:** CDP throttling at 1.6 Mbps and 150 ms latency: `901 Bagby St, Houston, TX 77002`. At 400 kbps and 400 ms: `1000 N 900 E, Provo, UT 84604`.
- **Actual:** Houston: the results shell appears at 1.1 s and "Coming to your area" at 1.8 s, but Home internet stays at "Looking up the providers on your block…" until 37.7 s. Its own data (`fixed/48201.json`, 891 KB) had arrived after about 5 s. `fixedSec()` first awaits `msP`, the Ookla state file `tiles/TX.json` (3.6 MB raw, 1.2 MB gzipped), which took 31 s. Provo at 400 kbps: 51 s to the provider list. The map's `us.topo.json` (784 KB) and `counties.json` (317 KB) download at the same time and compete for bandwidth.
- **Expected:** Providers render as soon as the county file arrives, and the measured-speed line fills in afterwards. Consider splitting the Ookla and FCC state files into tiles, and deferring the map topology while results load.
- **Suspected file:** `app.js` `fixedSec()`, line ~374 (`const ms = await msP` before `goaFixed.lookup`). Note: the local server doesn't gzip, so real-world times will be about a third of these, but the ordering problem stands.

### FQ-04 (P2): when the geocoder returns one fuzzy match for a different address, the site accepts it without asking
- **Repro:** `200 N Spring St, Los Angeles, CA 90012` gives results for "200 **S** Spring St" (a different block). `1 Calle Fortaleza, San Juan, PR 00901` gives results for "1 Calle E, San Juan, PR **00915**" (a different street and ZIP).
- **Expected:** When the matched house number, street direction, street name or ZIP differs from the input, show "Did you mean …?" with the picker, or a visible note above the results.
- **Actual:** A single match goes straight to `setGeo()` and `showAddr()`. The only clue is the results heading.
- **Suspected file:** `app.js` hero submit handler (`setGeo(ms[0]); showAddr();`), and `locate()` for the wizard.

### FQ-05 (P2): Puerto Rico addresses show "still loading" and "didn't load" copy and log 404s
- **Repro:** `63 Calle Fortaleza, San Juan, PR 00901` (B06) or A29.
- **Actual:** Home internet says "Providers by address aren't available yet. We're still loading the FCC's provider-by-address data into this site", which implies it's coming. Coverage says "Carrier filings for your spot didn't load", which reads as an error. Three console 404s: `data/fcc/tiles/PR.json`, `data/tiles/PR.json`, `data/fixed/72127.json`. There's no BEAD note (PR isn't in `future/states.json`). The map panel stays at "Pick a place". The plans copy falls back to "your state", because PR isn't in `NAMES`.
- **Expected:** Detect territories up front and say plainly that this site covers the 50 states and DC, with a link to the FCC map. Make no requests for files that don't exist.
- **Suspected files:** `app.js` (`fixedSec` `notYet`, `coverageSec` title, `NAMES`), and `address.js` `carriers()`/`measured()`, whose `ST` regex accepts any two letters.

### FQ-06 (P2): Back from "How we get the numbers" loses the results unless Remember is ticked
- **Repro:** Look up `4800 Bradford Blvd NW, Huntsville, AL 35805` without Remember. Click the same-tab link "How we get the numbers" (methodology.html), then press Back.
- **Actual:** `#results` is hidden. Chromium restores the scroll position (about 4,070 px), so the user lands mid-page on the static sections with no results. The address box is refilled by the browser, but `geo` is null, so the lookup has to run again.
- **Expected:** Results survive Back. Options: keep the last results in `sessionStorage` (this doesn't conflict with the Remember privacy promise if it's per-tab and cleared on close, but update privacy.html if so), make the page bfcache-eligible, or open methodology links from results in a new tab.
- **Suspected file:** `app.js` restore block (end of file); the methodology links in the results templates.

### FQ-07 (P2): promo prices appear as the card's headline price and are labelled "cheapest at regular price"
- **Repro:** A03, A25 or B02 (any Spectrum block).
- **Actual:** The Spectrum card header shows **$30.00/mo**. The fact line says "Internet Advantage (cheapest at regular price): 100 Mbps, $30.00/mo, $50.00/mo after 12 months". The savings comparison correctly uses $50 (`later()`), so the header and the comparison disagree.
- **Expected:** The header shows the regular price, or "$30 for 12 mo, then $50", and the label says "promo" when an intro period exists.
- **Suspected file:** `app.js` `fixedSec` `card()` (header uses `monthly(p)`; the label only checks `reg == null`).

### FQ-08 (P2): prices are missing for the flagship local fiber providers
- **Actual:** "Price not collected yet" for EPB (Chattanooga, B01), NextLight (Longmont, B04), LFT Fiber (Lafayette, A23), Everfast Fiber (KC, A02/B02), Red Bolt (Zuni, A19), Consolidated (Mott, ND, A20) and GCI (Bethel, A16). In the cities where people most often leave AT&T for a local fiber network, the savings comparison leaves out the best alternative and recommends fixed wireless or cable instead (made worse by FQ-01).
- **Suspected file:** `data/isp_plans.json` (no `plans` for these provider IDs).

### FQ-09 (P3): a ZIP+4 is treated as a street address
- **Repro:** Hero box: `35805-1234`.
- **Actual:** It goes to the geocoder and gets "couldn't match" plus "Use ZIP 35805 only". **Expected:** handle it like `35805`.
- **Suspected file:** `app.js` hero submit, `/^\d{5}$/`.

### FQ-10 (P3): a bare ZIP in the hero box leads nowhere beyond the map
- **Repro:** `35805`.
- **Actual:** You get the message "That's a ZIP… Showing your county on the map", with no button to continue. A failed street match does offer "Use ZIP … only", which opens the wizard. **Expected:** the same "Continue with ZIP only" button here.
- **Suspected file:** `app.js` hero ZIP branch.

### FQ-11 (P3): PO boxes and unit numbers get no specific guidance
- **Actual:** `PO Box 1234, Boise, ID 83701` gets the generic "Check the street number and spelling". `425 E 58th St Apt 12B` silently drops the unit, which is fine for block lookups, but the user isn't told.
- **Expected:** A PO box gets "We need the street address where you live, not a PO box". For units, optionally note that providers are listed for the building's block.
- **Suspected file:** `app.js` hero no-match branch.

### FQ-12 (P3): Alaska county names lose "Census Area" or "Borough"
- **Repro:** A16, Bethel, AK.
- **Actual:** The header says "Bethel Census Area" (from the geocoder). The coverage table says "All of Bethel", and the map panel says "Your address is in Bethel, AK".
- **Suspected file:** `app.js` `cName()` (`AK:""`). The county names in `data/counties.json` / `map.js` drop the suffix.

### FQ-13 (P3): upload speeds under 0.5 Mbps display as "0 Mbps"
- **Repro:** A20, Mott, ND.
- **Actual:** "0.5 km away · 2 tests 35 Mbps / 0 Mbps". **Expected:** "0.4 Mbps", or "<1 Mbps".
- **Suspected file:** `app.js` `mbps()` (`int` rounding).

### FQ-14 (P3): a hanging geocoder means 20 s with no feedback
- **Repro:** Route `geocoding.geo.census.gov` to never answer.
- **Actual:** "Asking the U.S. Census geocoder…" shows for 20.1 s, then the correct error. Retry works.
- **Expected:** After about 6 s, show "Still waiting on the Census Bureau…" with the ZIP fallback.
- **Suspected file:** `address.js` `geocode(q, ms = 20000)`; `app.js` hero handler.

### FQ-15 (P3): DC has no BEAD context
- **Repro:** A24.
- **Actual:** "Nothing funded or announced here yet", with no statewide note, because DC is missing from `data/future/states.json`. DC has a BEAD allocation. Either add it or say why it's absent.
- **Suspected file:** `data/future/states.json` / `pipeline/build_future.py`.

### FQ-16 (P3): AT&T's own 3-line price is shown even though its note says the 3-line price wasn't found
- **Repro:** Wireless wizard, $185.40, 3 lines, Huntsville.
- **Actual:** The "AT&T's own price" bar shows $148.69 for Unlimited Value 2.0. Its note says "only the 4-line price … is confirmed; 2-3 line prices not found". It is flagged "Price needs re-checking", but it is still used in the bar and the "$36.71 less than you pay" sentence.
- **Expected:** Leave unconfirmed tiers out of `a0`, or pick the cheapest confirmed plan.
- **Suspected files:** `data/plans.json` (`att`), `app.js` `phone()`.

### FQ-17 (P3): Forget erases storage but leaves the address and results on screen
- **Actual:** After "Forget my saved answers", localStorage is `null` (correct) and Remember is unticked, but the address box and the results stay visible until reload. This is acceptable, but users may expect them to clear. Low priority.
- **Suspected file:** `app.js` `#forget` handler.

### Observations, not bugs
- City-hall and government addresses (A01, A09, A13, A17, A24) correctly show "The FCC counts no homes on your census block", with satellite options and measured speeds still shown. Use residential addresses for provider spot checks.
- A10 (200 W Washington St, Phoenix): "No wired internet reaches your block", with only AirFiber on a 2-location block. This is surprising downtown, but it matches the FCC data in the file.
- B05 (Wilson, NC) and A12 / B07 (Boston City Hall) are geocoder misses, not site bugs. A residential Boston address (C01) worked.
- Inline links in the opened provider tables are 16 px tall at 390 px. They are inline text, so WCAG 2.5.8 exempts them.

## Per-address results (run 1)

Square = FCC 2 km square, outdoors. County = AT&T county share, outdoors. Measured = mobile tests within 1 km.

| ID | Input | Outcome | ms | Home internet heading | Square AT&T/VZ/TM (outdoor) | County AT&T | Measured mobile (1 km) | BEAD note | Console | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| A01 | 1100 Market St, Chattanooga, TN 37402 | done | 1425 | The FCC counts no homes on your census block | 100%/100%/100% | 91.9% | 77 tests 338 Mbps down / 26 Mbps up | yes | 0 | PASS |
| A02 | 414 E 12th St, Kansas City, MO 64106 | done | 1427 | 1 wired provider on your block, plus 2 wireless | 100%/100%/100% | 98.7% | 165 tests 340 Mbps down / 42 Mbps up | yes | 0 | PASS |
| A03 | 350 5th Ave, New York, NY 10118 | done | 619 | 3 wired providers on your block, plus 3 wireless | 95%/95%/95% | 100% | 1,810 tests 271 Mbps down / 40 Mbps up | yes | 0 | PASS |
| A04 | 200 N Spring St, Los Angeles, CA 90012 | done | 940 | 2 wired providers on your block, plus 3 wireless | 85%/85%/85% | 76.1% | 656 tests 240 Mbps down / 32 Mbps up | yes | 0 | PARTIAL (FQ-04) |
| A05 | 121 N LaSalle St, Chicago, IL 60602 | done | 650 | 2 wired providers on your block, plus 2 wireless | 100%/100%/100% | 66.5% | 1,177 tests 317 Mbps down / 40 Mbps up | yes | 0 | PASS |
| A06 | 901 Bagby St, Houston, TX 77002 | done | 1088 | 1 wired provider on your block, plus 1 wireless | 90%/90%/90% | 100% | 513 tests 303 Mbps down / 41 Mbps up | yes | 0 | PASS |
| A07 | 600 4th Ave, Seattle, WA 98104 | done | 682 | 3 wired providers on your block, plus 1 wireless | 100%/100%/100% | 59.4% | 1,108 tests 404 Mbps down / 41 Mbps up | yes | 0 | PASS |
| A08 | 1437 Bannock St, Denver, CO 80202 | done | 464 | 3 wired providers on your block, plus 3 wireless | 90%/90%/90% | 99.6% | 576 tests 420 Mbps down / 44 Mbps up | yes | 0 | PASS |
| A09 | 55 Trinity Ave SW, Atlanta, GA 30303 | done | 620 | The FCC counts no homes on your census block | 100%/100%/100% | 98.3% | 145 tests 360 Mbps down / 37 Mbps up | yes | 0 | PASS |
| A10 | 200 W Washington St, Phoenix, AZ 85003 | done | 662 | No wired internet reaches your block | 85%/85%/85% | 75.2% | 149 tests 355 Mbps down / 37 Mbps up | yes | 0 | PASS |
| A11 | 3500 Pan American Dr, Miami, FL 33133 | done | 501 | 2 wired providers on your block, plus 2 wireless | 100%/100%/100% | 87.8% | 57 tests 373 Mbps down / 44 Mbps up | yes | 0 | PASS |
| A12 | 1 City Hall Sq, Boston, MA 02201 | no match, ZIP fallback offered | 250 | – | – | – | – | – | 0 | PARTIAL (geocoder miss) |
| A13 | 400 S Eagle St, Naperville, IL 60540 | done | 508 | The FCC counts no homes on your census block | 100%/100%/100% | 100% | 36 tests 794 Mbps down / 71 Mbps up | yes | 0 | PASS |
| A14 | 1520 K Ave, Plano, TX 75074 | done | 507 | 2 wired providers on your block, plus 3 wireless | 90%/90%/90% | 99.8% | 29 tests 230 Mbps down / 17 Mbps up | yes | 0 | PASS |
| A15 | 100 Hughes Rd, Madison, AL 35758 | done | 368 | 3 wired providers on your block, plus 2 wireless | 100%/100%/100% | 90.3% | 3 tests 496 Mbps down / 12 Mbps up | yes | 0 | PASS |
| A16 | 300 Chief Eddie Hoffman Hwy, Bethel, AK 99559 | done | 393 | 1 wired provider on your block | 100%/0%/0% | 0.6% | 16 tests 72 Mbps down / 9 Mbps up | yes | 0 | PASS |
| A17 | 352 Leavitt Ave, Jordan, MT 59337 | done | 392 | The FCC counts no homes on your census block | 0%/100%/100% | 3.9% | 1 test 150 Mbps down / 31 Mbps up | yes | 0 | PASS |
| A18 | 90 Wyoming St, Welch, WV 24801 | done | 476 | 2 wired providers on your block, plus 1 wireless | 100%/100%/95% | 35.2% | 2 tests 82 Mbps down / 2 Mbps up | yes | 0 | PASS |
| A19 | 1203 State Highway 53, Zuni, NM 87327 | done | 489 | 2 wired providers on your block, plus 1 wireless | 85%/85%/85% | 66.9% | 8 tests 34 Mbps down / 17 Mbps up | yes | 0 | PASS |
| A20 | 336 Pacific Ave, Mott, ND 58646 | done | 401 | 1 wired provider on your block, plus 2 wireless | 100%/100%/100% | 87.8% | 3 tests 237 Mbps down / 1 Mbps up | yes | 0 | PASS |
| A21 | 530 S King St, Honolulu, HI 96813 | done | 523 | 2 wired providers on your block, plus 1 wireless | 85%/85%/85% | 45.6% | 233 tests 264 Mbps down / 35 Mbps up | yes | 0 | PASS |
| A22 | 550 Main St, Hartford, CT 06103 | done | 368 | 1 wired provider on your block, plus 2 wireless | 95%/95%/95% | 97.1% | 101 tests 378 Mbps down / 36 Mbps up | yes | 0 | PASS |
| A23 | 705 W University Ave, Lafayette, LA 70506 | done | 487 | 3 wired providers on your block, plus 2 wireless | 85%/90%/90% | 99.9% | 13 tests 309 Mbps down / 19 Mbps up | yes | 0 | PASS |
| A24 | 1600 Pennsylvania Ave NW, Washington, DC 20500 | done | 405 | The FCC counts no homes on your census block | 100%/100%/100% | 99.2% | 698 tests 423 Mbps down / 38 Mbps up | no | 0 | PASS |
| A25 | 425 E 58th St Apt 12B, New York, NY 10022 | done | 490 | 3 wired providers on your block, plus 3 wireless | 100%/100%/100% | 100% | 538 tests 288 Mbps down / 44 Mbps up | yes | 0 | PASS |
| A26 | PO Box 1234, Boise, ID 83701 | no match, ZIP fallback offered | 282 | – | – | – | – | – | 0 | PASS |
| A27 | 42881 Lake Babcock Dr, Punta Gorda, FL 33982 | done | 634 | 3 wired providers on your block, plus 3 wireless | 100%/100%/100% | 85.6% | 3 tests 615 Mbps down / 29 Mbps up | yes | 0 | PASS |
| A28 | 12345 Imaginary Ln, Springfield, IL 62704 | no match, ZIP fallback offered | 250 | – | – | – | – | – | 0 | PASS |
| A29 | 1 Calle Fortaleza, San Juan, PR 00901 | done | 705 | Providers by address aren't available yet | – | – | – | no | 3 | PARTIAL (FQ-04, FQ-05) |
| A30 | 35805 | ZIP message + map county | 146 | – | – | – | – | – | 0 | PASS |

### Spot-check and extra addresses (runs 2 and 3)

| ID | Input | Result | Providers (abridged) |
|---|---|---|---|
| B01 | 1505 Dodds Ave, Chattanooga, TN 37404 | 677 ms, PASS | EPB (fiber, no price), Xfinity, Verizon, AT&T, T-Mobile |
| B02 | 5400 Oak St, Kansas City, MO 64112 | 1,018 ms, PASS | Google Fiber $70, Everfast Fiber, Spectrum, T-Mobile, Verizon, AT&T |
| B03 | 1000 N 900 E, Provo, UT 84604 | 674 ms, PASS | Google Fiber $70, Xfinity, Verizon, T-Mobile, AT&T, Rise, Quantum, Utah Broadband |
| B04 | 1050 Kimbark St, Longmont, CO 80501 | 1,282 ms, PASS | NextLight (fiber, no price), Xfinity, T-Mobile, Verizon, AT&T, Quantum, Rise |
| B05 | 1201 Kirkland Rd, Wilson, NC 27893 | no match (geocoder) | – |
| B06 | 63 Calle Fortaleza, San Juan, PR 00901 | 399 ms, PARTIAL | FQ-05 |
| B07 | 1 City Hall Plz, Boston, MA 02201 | no match (geocoder) | – |
| B08 | 4800 Bradford Blvd NW, Huntsville, AL 35805 | 536 ms, PASS | Google Fiber $70, Xfinity, WOW!, Verizon, AT&T, T-Mobile |
| C01 | 40 Beacon St, Boston, MA 02108 | 1,785 ms, PASS | 2 wired + 4 wireless |
| C02 | 100 Main St, Springfield | picker with 7 matches (CO, MA ×2, NE, OH, OR, VT); pick renders, PASS | – |

## Flow tests

| Flow | Result |
|---|---|
| Wireless wizard ($185.40, 3 lines, $900 owed, Huntsville address, Bad signal) | PASS. 6 steps. Alabama 27.12% tax applied. 15 plans ranked. "Not shown for 3 lines" list correct. Owed-balance note shown. No NaN or undefined. (See FQ-16.) |
| Internet wizard ($95, 300 Mbps, KC address) | Renders in 453 ms. Savings pick is wrong: FQ-01. |
| Both wizard ($150 + $70, Provo) | PASS. 7 steps. Back from the signal step keeps the address. All 4 sections plus the plan verdict ("Better": Verizon 100% vs AT&T 90% in the square). |
| Internet wizard, ZIP only (59337) | PASS. Garfield County, MT measured speeds and BEAD context. |
| Wireless wizard, state only (OR) | PASS. Oregon 23.96% tax. |
| Hero "Use ZIP only" after a failed match | PASS. Opens the wizard at the bill step with the ZIP filled in. Results for Sangamon County. |
| Remember, then reload | PASS. Restored in 1.4 s. Unticking erases geo, ZIP and state at once. Re-ticking re-saves them. |
| Forget | PASS. localStorage cleared, message shown (FQ-17 is cosmetic). |
| Without Remember, then reload | PASS. No results restored; no address stored. |
| Wizard with Remember and ZIP only, then reload | PASS. Results restored. |
| Results TOC anchors, then Back/Forward | PASS. The hash changes and results stay. Headings land at 218 px, below the 65 px sticky nav. |
| Back from methodology.html | FAIL: FQ-06 |
| Second lookup, then Back | Leaves the page state on the second address (there's no history entry per lookup). Acceptable. |
| Mobile 390 px (iPhone 13 profile) | PASS. `scrollWidth` 390 before and after results. No element overflows. The wizard dialog fits (19–371 px wide). |
| Throttled 400 kbps / 400 ms (Provo) | Page load 12.1 s; shell at 2.3 s; coverage at 42 s; providers at 51 s (FQ-03) |
| Throttled 1.6 Mbps / 150 ms (Houston) | Shell at 1.1 s; providers at 37.7 s (FQ-03) |
| Geocoder blocked (abort) / HTTP 500 / hang / junk JSONP | PASS. Clear message at 112 ms, 116 ms, 20.1 s (FQ-14) and 219 ms ("couldn't match"; junk rejected by validation, no injection). The button is never left disabled. Retry succeeds. The wizard path shows its own message. |
| Blank input, or "Huntsville, AL" (city only) | PASS. Correct messages. |
