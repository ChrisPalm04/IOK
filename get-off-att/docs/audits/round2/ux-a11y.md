# Round 2 UX and accessibility audit: Get Off AT&T

Audited 2026-12-07. This is an inspection only, with no site files changed. Line numbers refer to the files at git rev `57757539a6eac71592751b72982fb3d7dfda5398` (branch `claude/serene-ramanujan-hioo50`).

## Scope and method

- **Build tested:** a scratch copy of `get-off-att/` at the rev above (app.js, index.html, theme.css and map.js are byte-identical to HEAD), served with `python3 -m http.server 8833`. Address lookups went to the live U.S. Census geocoder. Other agents changed the working tree (app.js, data/) after the copy was taken, so line numbers and behavior may have moved since.
- **Tools:**
  - Playwright Chromium, with `reducedMotion: "reduce"` unless noted.
  - axe-core 4.x with the tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa and best-practice. The context used `bypassCSP` so axe could be injected.
  - Playwright `ariaSnapshot()` as a stand-in for a screen reader.
  - `text-readability` for Flesch-Kincaid grades.
- **Matrix:** light and dark, at 1280, 390 and 320 px.
  - States on index: first load, map search for ZIP 35806, wizard step 1, wizard validation error, the address step, the signal step, "Both" results with every `<details>` open, and the exit plan.
  - Other pages: why, donate, methodology, privacy, terms, styleguide and 404.
  - That is 15 pages or states in 6 configurations, 90 axe runs in all.
- **Addresses:**
  - 4800 Bradford Dr NW, Huntsville, AL 35805 (urban)
  - 100 Main St, Ekalaka, MT 59324 (rural)
  - 99999 Nowhere Blvd (no match)
  - "100 Main St" (partial)
  - ZIP 35805 on its own
  - The geocoder blocked, to test the error state

## Summary

The round 1 accessibility work landed well. All 5 blockers and all 7 majors are fixed, and **axe reports 0 violations in all 90 runs**. What is left is mostly about usability and mobile, not WCAG:

1. On a 390 px phone, results scroll to the wrong place (UX-01).
2. The answer is buried. The savings headline sits about 5.6 screens below the top of the results, and there is no summary (UX-02).
3. The two ways in, "Check my address" and "Compare my bill", lead to different answers (UX-03).
4. Some numbers contradict each other, and the internet comparison may suggest a slower plan (UX-04, UX-05).
5. Screen reader users get receipts and coverage grids as run-on text (UX-07).

Severity counts: **Major 7, Moderate 10, Minor 8** (25 findings, UX-01 to UX-25).

Severity scale:

- **Major:** a first-time user is likely to miss the answer or be misled, or a disability group loses the main content.
- **Moderate:** clear friction, confusion, or a narrow accessibility gap.
- **Minor:** polish or an advisory item.

---

## 1. Accessibility regression check (round 1 findings)

The method was code reading plus a live test of each item.

| ID | Round 1 issue | Status | Evidence on the current build |
|---|---|---|---|
| B1 | Results not announced, focus left behind | **Fixed** | After the hero search, `document.activeElement` is `#res-h` (an h2 with `tabindex=-1`). `#resStatus` (`role=status`) reads "Results ready for 4800 Bradford Blvd NW…". `aria-live` was removed from `#results`. The hero button uses `aria-disabled` (`busyBtn`, app.js:86). Leftover issue: see UX-13. |
| B2 | Wizard focus drops to `<body>` | **Fixed** | Pressing Enter on `#w-bill` moves focus to `#wq-lines` (the `.q` with `tabindex=-1`). `aria-labelledby` follows the step (app.js:186). `#wstat` has `role=status`. |
| B3 | `--ink-3` contrast | **Fixed** | `theme.css:21` `light-dark(#646872,#868b96)`. axe color-contrast finds 0 nodes in either scheme. |
| B4 | Red focus ring on the red field | **Fixed** | `theme.css:49` `.redfield :focus-visible{outline-color:#fff}`. Computed outline on the red-band button: `rgb(255,255,255) solid 2px`. |
| B5 | `--save` contrast | **Fixed** | `theme.css:28` `#087a46`. |
| M1 | Field boundary contrast | **Fixed** | `--field-edge` (`theme.css:24`) is used on `.input`, `.stepper`, `.svc label`, `.pick` and the map search and select. |
| M2 | Labels not tied to fields | **Fixed** | `<label class="q" for=…>` on the text steps. Fieldset and legend on the svc and sig steps. Visible labels on the address, ZIP, state, speed and map search fields. |
| M3 | Map not keyboard-operable | **Fixed** | Canvas has `role=img` and `tabindex=0`. Zoom and pan buttons are present. Keys work: "+", arrows and Enter gave "Madison County, AL selected. Mobile download 245.3 Mbps…" |
| M4 | Map errors not announced | **Fixed** | Searching ZIP 99999 puts "ZIP 99999 not found." in `#cmapSr` (`role=status`). The panel no longer has `aria-live`. |
| M5 | Exit plan focus | **Fixed** | `showExit()` (app.js:329) focuses the `#exit h2`. |
| M6 | `.redfield` lead contrast | **Fixed** | `theme.css:77` sets `--ink-2` and `--ink-3` to `#fff`. |
| M7 | Wizard opens on first visit | **Fixed** | `#wiz.open === false` on first load. Escape returns focus to the opener. |
| N1 | `aria-invalid` | **Fixed** | Set on empty, no-match and wizard errors, and cleared on input. |
| N2 | Static dialog name | **Fixed** | Fixed through B2. |
| N3 | Map layer switch at 320 | **Fixed** | `min-width:min(300px,100%)`. |
| N4 | Text spacing at 320 | **Partly fixed** | The buttons now wrap. A new overflow comes from the internet plan table inside `<details>`: 322 px wide at 320, and 409 px with WCAG text spacing. See UX-11. |
| N5 | `<main>` and skip link | **Fixed** | On all 8 pages. |
| N6 | Heading order | **Fixed** | axe heading-order is clean. |
| N7 | `#copyMsg` | **Fixed** | Has `role=status`. |
| N8 | Decorative mock-ups | **Fixed** | Have `aria-hidden="true"`. |
| N9 | Stepper name and unit | **Fixed** | Has `role=group`, `aria-labelledby` and the hidden text " phone lines". |
| N10 | Red-to-green map ramp | **Not fixed** | `map.js:29` still has `COL = ["#c20025","#f08a24","#f2c94c","#6cc27a","#0a8f52"]`. See UX-23. |
| N11 | Panel scroll focus | **Fixed** | `#cmapPanel` has `tabindex=0`. |
| N12 | Reset ignores reduced motion | **Fixed** | `map.js:247` uses `rm() ? 0 : 500`. |
| N13 | `aria-haspopup` | **Fixed** | Set on every `[data-open]`. The footer item is now `<button class="linkish">`. |
| N14 | New-tab warning | **Fixed** | `aria-describedby="newtab"` on every `target=_blank` link. |
| N15 | No nav menu under 760 px | **Not fixed** | `theme.css:85` still has `.nav .links{display:none}`. At 320 px the computed display is `none`. See UX-09. |
| N16 | Map traps touch scroll | **Not fixed** | `#cmap{touch-action:none}` (`theme.css:244`), and `d3.zoom()` has no `.filter` (`map.js:224`). Headless Chromium can't fake touch scrolling, so this was checked from the code. See UX-09. |

**Result: 25 fixed, 1 partly fixed, 3 not fixed, and no regressions of fixed items.**

### axe, all pages and states

**0 violations in 90 of 90 runs.** That is light and dark × 1280, 390 and 320 × 15 pages or states, including results with every `<details>` open, the wizard error state and the exit plan. axe cannot catch UX-07, UX-08, UX-11, UX-12 or UX-13. Those were found by hand.

### What a screen reader user gets from results

This check used Playwright's `ariaSnapshot()` of `#results` in the "Both" flow, at 89 to 160 lines. Raw output is in the scratchpad: `/tmp/claude-0/s/565997543250/scratchpad/ux/out/both-aria.yml`.

**Works:**

- Focus lands on the address heading.
- The "Your results" nav gives 4 jump links.
- Each internet provider and each phone plan is an h3, so heading navigation (H key) moves card by card (23 h3s).
- The plan details are `<details>` elements ("group") with clear summaries.
- Savings appear as text ("Save $1,320/yr", "$167/yr more").

**Fails or is weak:**

- **The h2 outline doesn't say which section you're in.** The h2s read "4800 Bradford Blvd NW…", "4 wired providers on your block, plus 2 wireless", "No address-level build records here yet", "AT&T claims 4G LTE on 100% of the 2 km square around you, outdoors", "Visible saves you $1,320 a year." and "Done comparing?". The section names ("Home internet", "Coming to your area"…) are `<div class="meta">` above each heading, so they drop out of the headings list. See UX-08.
- **Receipts and coverage grids are run-on text.** The best-match receipt reads as one string: "Verizon network Visible, 3 lines $75.00 Carrier fees $0.00 Taxes and fees included in price $0.00 Monthly, out the door $75.00 You keep $1,320/yr $110.00 less a month Monthly, out the door AT&T today $185.00 AT&T's own price $148.69 Visible $75.00". The coverage grid reads "AT&T 100% · 100% Verizon 100% · 100%…", with the "Outdoors · In a car" header on its own and never linked to the cells. A blind user cannot tell which percentage is which. See UX-07.
- An unnamed `img` is exposed in "Coming to your area", from the BEAD note's `<svg>`. See UX-12.

---

## 2. Usability: can a first-time user get an answer in under 2 minutes?

### Task walk-through

The test user is someone with a $185 AT&T phone bill and $80 AT&T internet, on a 390 px phone.

| Step | Path A: hero "Check my address" | Path B: "Compare my bill" (Both) |
|---|---|---|
| Choose a way in | Two buttons with different words. The red "Compare my bill" and the black "Check my address" are about 500 px apart (UX-03). | — |
| Answer the questions | Type the address: about 20 s. | 7 questions ("Question 6 of 7"), though the page promises "Five questions" (UX-15). "How much do you still owe on phones?" sends the user to the myAT&T app, which is the slowest step: 1 to 3 minutes for someone who doesn't know the figure. |
| Lookup time | Results heading after **1.2 s**. Every section filled by **1.3 s**. | The same. |
| Where you land (390×844) | **Wrong place.** The results heading sits at y=758 of 844 (UX-01). | The same. |
| First savings figure | Internet only, and only if an internet bill was given. Path A never asks for one, so there are **no savings at all**, just "Add my phone bill" (UX-03). | The internet "Monthly, regular price" bar sits 588 px below the heading. The phone headline ("Visible saves you $1,620 a year") is **4,740 px** below it, about 5.6 screens down (UX-02). |
| Total length | 3,832 px at 1280. | 9,733 px at 390 (**11.5 screens**), with 21 cards. |

**Verdict:** a user who knows their bill and skips the "owe" lookup gets an answer in about 60 to 90 s on desktop. On a 390 px phone the answer is technically on the page in under 2 minutes, but the user lands on map source text and has to scroll about 6 screens to see the phone savings. Path A gives an address-based result in about 25 s but **never answers "how much would I save?"** for phones.

### Findings: flow, content and trust

| ID | Sev | Where | Evidence | Recommended change |
|---|---|---|---|---|
| **UX-01** | Major | `app.js:315-317` `render()` | At 390×844, after the hero search or the wizard, `#res-h` ends at **top=758 of 844**, reproduced 3 times out of 3. The screen shows the map's source paragraph. Why: `$("results").scrollIntoView()` runs while `#cmapPanel` is 198 px tall, then `goaMap.mark()` on the next line fills the panel to 819 px. That pushes results down about 620 px, and the browser doesn't correct the scroll. It landed correctly at 320, 375, 414 and 1280, so it depends on timing and width. Focus does reach `#res-h`, so screen readers are fine, but sighted mobile users think nothing happened. | Fill the map before scrolling. Move line 317 (`if (window.goaMap) {…mark…}`) **above** the `scrollIntoView` on line 315, then scroll on the next frame: `requestAnimationFrame(() => $("results").scrollIntoView({behavior: rm() ? "auto" : "smooth"}));`. Add `#results{scroll-margin-top:72px}` to `theme.css`, so the sticky 65 px nav doesn't cover the heading. Add a Playwright test at 390×844 that checks `#res-h` has `top < 200` one second after results show. |
| **UX-02** | Major | Results order and length | There is no summary. In Both mode the order is Home internet (2,776 px) → Coming to your area (502) → Phone coverage (1,004) → Phone plans (4,344). The user's main question, "how much do I save on my phone bill?", comes last. The best savings figure is never stated in one place: the internet's $420 a year and the phone's $1,620 a year are never added up. | Add a summary card as the first block after the address heading, in both address and ZIP modes (exact markup is in §3, "Results summary"). It should show the yearly total, one line each for phone and internet with jump links, a one-line coverage verdict, and two buttons: "See the best phone plan" and "How to leave". Also: (a) when `phoneOn`, render `r-plans` **before** `r-net`; (b) collapse "Coming to your area" when it is empty (UX-18). |
| **UX-03** | Major | Hero (index.html:89-97); `#addBill` (app.js:308) | Two primary actions with different results. The lead says "Enter your address", but the red button says "Compare my bill" and opens the wizard. The address box sits below it with a black "Check my address" button. Path A never asks for a bill, so phone users get no savings, only an "Add my phone bill" button. That button calls `open()`, which **restarts at Question 1**, "What do you have with AT&T?", which they've already shown by searching. | 1. Make the hero one flow. Keep the address box as step 1 and rename the button **"Check my address"** → **"Show my options"**. Under it, add one line: "Have your AT&T bill handy? Add it next to see what you'd save."<br>2. Rename the hero red button to **"Compare my bill (2 minutes)"**, and drop it from the hero on screens under 760 px, where the address box is the main action.<br>3. In `#addBill`, call `open(null, firstMissing())`, so it starts at the bill question.<br>4. In the UX-02 summary, when there's no bill, show an "Add your phone bill to see your savings" button with the same handler. |
| **UX-04** | Major | `fixedSec()` comparison (app.js:401-407) | With no plan speed given (`need=0`), "AT&T today $80.00 vs WOW! $44.99" compares the user's bill with the **cheapest plan of any speed**. Here that's Internet 100, which may be a big downgrade from what they have. The sentence "WOW! Internet 100 costs $35.01 a month less than you pay AT&T" doesn't say that. | When `!need`, add this after the sentence: `That's ${mbps(b.p.down)}. If your AT&T plan is faster, <button class="linkish" id="addSpd">add your speed</button> to compare like for like.` Wire `#addSpd` to `open(null,"ibill")`. Also label the bar: "Cheapest plan on your block, regular price". |
| **UX-05** | Moderate | Provider cards (app.js:412-420) | Numbers on the same card contradict each other. **T-Mobile:** "up to 25 Mbps down … advertised", then "5G Home Internet Rely … 318 Mbps". **AT&T:** "up to 100 Mbps down", then "Internet Air … 300 Mbps". An older user can't tell which to believe. | When `p.down > max(o.down)` for that technology, add to the plan line: "(plan's top speed; the FCC filing for your block says up to X Mbps)". Better: show the FCC figure as "Speed at your block (FCC): up to X Mbps". Better still for these cards: pick the plan whose speed is at or under the filed figure (the `pickPlan` cap already skips plans over 1.1× the filed speed for wired service; fixed wireless is exempt on line 361). |
| **UX-14** | Moderate | Results and wizard copy | Jargon with no explanation, counted in one "Both" results page: "block" ×12, "FCC" ×13, "Mbps" ×30, "advertised" ×8, "4G LTE" ×4, "Fixed wireless on licensed spectrum" ×3, "2 km square" ×3, "BEAD" ×3, "NTIA" ×2, "zoom-14 map square", "test-weighted", "geostationary, high latency", "low-orbit", "Latency 15 ms", "out the door" ×4. Flesch-Kincaid can't see jargon, so these passages score as easy but still lose people. | Use this glossary everywhere (`TECH` in app.js:335, `coverageSec`, `beadState`, satellite list):<br>• "census block" → "your block (the few streets around you)". Explain it once, in the header line: "Census block 0108… (the few streets around you)".<br>• "Fixed wireless on licensed spectrum, like 5G home internet" → **"5G home internet (wireless, no cable to your house)"**.<br>• "Fixed wireless on shared licensed spectrum (CBRS)" and "…unlicensed spectrum" → **"Wireless home internet from a local company"**.<br>• "DSL over copper phone lines" → **"DSL (older phone-line internet)"**.<br>• "geostationary, high latency" → **"older satellite, slow to respond (laggy for video calls)"**. "low-orbit" → **"newer satellite (like Starlink)"**.<br>• "Latency" → **"Delay (lower is better)"**.<br>• "4G LTE or better" → "4G or 5G signal".<br>• "zoom-14 map square (about 2 km)" → "the 2 km (1¼ mile) square around your address".<br>• "test-weighted" → delete.<br>• "out the door" → keep it as the brand phrase, but define it once in the summary: "out the door (with taxes and fees)".<br>• "BEAD", "NTIA" → "federal internet grants (BEAD)", "the U.S. Commerce Department (NTIA)". |
| **UX-15** | Moderate | `#how` (index.html:147-149); `wq-owe` help (index.html:214) | "Three minutes, start to finish… **Five questions.**" But the wizard shows "Question n of 6" (Wireless) or "of 7" (Both). The owe step says "from the myAT&T app. Enter 0 if they're paid off", which reads as required, though `check()` (app.js:204) accepts a blank. Older users stop and go find the app. | Change "Five questions." to **"Six short questions."** (or count dynamically). Change the `#wh-owe` text to **"Not sure? Leave it blank. You can add it later. It's in the myAT&T app under Devices."** Change the label to "How much do you still owe on phones? (optional)". |
| **UX-16** | Moderate | Receipt rows (app.js:513-516, 530-533) | "Carrier fees $0.00" sits above "Taxes and fees *included in price* $0.00". Users read that as "no taxes" and see "fees" twice. In ZIP mode, "AT&T's own price $124.55" is **higher** than the user's $120 bill, with no explanation, and the comparison row is flagged "Price needs re-checking", which undercuts trust in the main number. | Row labels: "Carrier fees" → **"Extra carrier fees"**. "Taxes and fees (included)" → **"Taxes: already in the price"**, with the amount column showing "—", not "$0.00". When `a0.month > bill`, add: "That's more than you pay now, so you're likely on an older, cheaper plan. Switching AT&T plans wouldn't save you money." Leave the "AT&T's own price" row out when `a0.flag` is set, or move the flag into a footnote. |
| **UX-17** | Minor | Plan card h3 (app.js:523) | The h3 "Visible Visible" (`c` + `p` when the plan name equals the carrier name) is also read twice by screen readers. | `${esc(r.c)}${r.p && r.p !== r.c ? ` <span …>${esc(r.p)}</span>` : ""}` |
| **UX-18** | Moderate | Empty and error states | (a) "Coming to your area" shows a full h2, "No address-level build records here yet", plus a 50-word statewide BEAD paragraph ($464,262,346) in both urban and rural tests. It's noise between the user and their phone savings.<br>(b) When the geocoder is down (161 ms with the host blocked), the message says "search your ZIP on the map below". The map gives no prices or plans. The no-match error offers "Use ZIP 35805 only", but this one doesn't.<br>(c) A ZIP typed in the hero gets "That's a ZIP… we need a street address", with no way to carry on to prices. | (a) When there are no items, render it as a single `<details class="sat"><summary>Coming to your area: nothing planned for your block yet</summary>…BEAD note…</details>` and drop it from the results nav.<br>(b) and (c) Reuse the `#h-zip` button pattern (app.js:158-160): `"<button … id='h-zip'>See prices for ZIP ${z}</button>"`, with the ZIP taken from the query or from `#w-zip`. In the geocoder-down branch, add "or <button>compare prices by ZIP</button>" (opens the wizard at `firstMissing()`). |
| **UX-19** | Moderate | Internet-only flow with ZIP (`internet()`, app.js:431) | An internet-only user who gives a ZIP gets county averages ("Homes near you measure 408 Mbps on average"), and "Look up my address" sends them to the top of the page. That's **no price comparison** for their $70 bill, after a wizard that let them skip the address. | On the wizard's `loc` step, when `svc()==="i"` and the address is empty, show this before Next: **"With just a ZIP we can't list providers or prices, only local speeds. Add your street address to compare prices."** Offer the buttons "Add my address" and "Continue with ZIP". |
| **UX-20** | Moderate | Coverage section heading (app.js:485) | The heading leads with AT&T's number ("AT&T claims 4G LTE on 100% of the 2 km square around you, outdoors"). The user's real question is "Will I lose signal if I switch?" The same county is rated "Better" in ZIP mode (county figures) and "About the same" in address mode (2 km square), with no explanation. | Lead with the verdict: `gap <= -5` → "AT&T claims more coverage here than the others. Test before you switch." `|gap| < 5` → **"All three networks claim about the same coverage around you."** `gap >= 5` → "${CARR[best]} claims more coverage around you than AT&T." Move the AT&T percentage into the lead paragraph. In `coverage()`, prefix `why` with "Around your address:" or "Across your county:" so the scope is clear. |
| **UX-21** | Minor | Results call to action `#fo` (app.js:304) | The exit button says "Tell AT&T to fuck off". Its job (show the exit plan) isn't clear from the label. Screen readers read it out, and older users may find it off-putting at the moment they're deciding whether to trust the numbers. It's the brand voice, so this is advisory. | Keep the line as the band **heading** and make the button say what it does: **"Show me how to leave"**. Example: `<h2 id="fo-h">Ready? Tell AT&T to fuck off.</h2>…<button … id="fo">Show me how to leave</button>`. |
| **UX-22** | Minor | `#w-zip` placeholder "35805" (index.html:223) | A gray real ZIP looks already filled in, and older users skip the field. | `placeholder="5 digits"`, or no placeholder. |

### Plain language (Flesch-Kincaid)

- **Sample:** 210 copy blocks of 8 or more words. They cover the index sections, the wizard help text, "Both" results with every `<details>` open, and why, methodology, privacy and donate.
- **Median grade 4.9.** Word-weighted mean 6.1, leaving out why.html.
- **33 blocks are above grade 8.** The sentences are already short. The two worst blocks are AT&T's own letters quoted on why.html (grade 17.7 and 16.2), which are quotes and must stay as written.
- The main barrier is jargon (UX-14), not sentence length.

Hero lead: 6.0. Address privacy note: 6.1. Results internet lead: 7.2.

**Rewrites for the 10 worst passages users actually see, in the site's voice.** Each was re-scored.

| # | Where (file) | Now (FK) | Rewrite (FK) |
|---|---|---|---|
| 1 | Map source line under the map (index.html:118) | 13.7: "Speeds: Ookla Speedtest open data, July–September 2026, test-weighted averages, all carriers combined. Carriers: FCC National Broadband Map, share of land with 4G LTE or better as AT&T, Verizon and T-Mobile filed it, by county and in 2 km squares, as of June 30, 2026. Boundaries: … CC BY-NC-SA 4.0." | **4.2:** "Speeds come from real speed tests (Ookla, July to September 2026). Coverage is what AT&T, Verizon and T-Mobile told the FCC, as of June 30, 2026. Map lines come from the U.S. Census Bureau. Speed data: Speedtest® by Ookla®, used with permission under CC BY-NC-SA 4.0." The full Ookla attribution already appears in the footer (index.html:204). Check the license terms before you shorten it here. |
| 2 | methodology.html, "By county" | 14.2: "By county: the share of the county's land each carrier claims 4G LTE or better on, outdoors standing still and in a moving car, from the FCC's provider summary by geography." | **5.6:** "By county: how much of the county's land each carrier says it covers with 4G LTE or better. We show two numbers: standing outside, and in a moving car. The carriers report these to the FCC." |
| 3 | methodology.html, "Taxes" | 12.8: "Taxes. For plans that don't include taxes, we add your state's combined federal, state and local rate from the Tax Foundation's 2026 wireless tax table (rates as of July 2026), or its national average of 28.81% if we don't have your state. …" | **4.0:** "Taxes. Some plans don't include taxes. For those, we add your state's tax rate on phone service. The rate comes from the Tax Foundation's 2026 table. If we don't have your state, we use the national average, 28.81%. Your real tax depends on your city and county, so treat this line as an estimate." |
| 4 | methodology.html, home internet list | 12.6: "For each block we list every provider and technology, its top advertised download and upload speed, and how many of the block's homes and businesses it serves." | **6.2:** "For each block we list every company that offers home internet there. We show what kind of service it is, its fastest advertised speed, and how many homes on the block it serves." |
| 5 | Results, under the plan list (app.js:543) | 12.3: "Not shown for 2 lines because the carrier doesn't publish that price: Metro by T-Mobile Flex Unlimited, T-Mobile Essentials Saver." | **7.0:** "Some plans aren't shown for 2 lines. The carrier doesn't publish a 2-line price for them: Metro by T-Mobile Flex Unlimited and T-Mobile Essentials Saver." |
| 6 | methodology.html, measured speeds | 11.2: "Measured speeds come from Speedtest® by Ookla® Global Fixed and Mobile Network Performance Maps, July–September 2026. Ookla publishes average download, upload and latency for squares about 600 m across… weighted by number of tests, as Ookla recommends." | **4.0:** "Measured speeds come from Ookla's Speedtest data for July to September 2026. Ookla splits the map into squares about 600 m (a third of a mile) wide. It gives the average speed for each square. We average those squares for your county and for the area around your address. Squares with more tests count more." |
| 7 | methodology.html, BEAD | 10.8: "The federal BEAD program pays providers to bring internet to homes and businesses that lack it. For each state, we show NTIA's overview of the state's approved Final Proposal…" | **3.3:** "BEAD is a federal program. It pays companies to bring internet to homes that don't have good service. For each state, we show the state's approved plan: how many homes will get service, what kind, and the cost. Across the country, that's 3.79 million homes and businesses. Most will get fiber. We have plans for 53 of 56 states and territories. DC, Puerto Rico and the U.S. Virgin Islands haven't posted theirs yet." |
| 8 | Map panel, empty state (index.html:116, both the `data-empty` attribute and the content) | 10.7: "You'll see measured mobile and home internet speeds there, from real speed tests, and how much of it AT&T, Verizon and T-Mobile each cover, from their FCC filings." | **6.0:** "You'll see the internet and cell speeds people measured there. You'll also see how much of the area AT&T, Verizon and T-Mobile each say they cover." |
| 9 | "Your rights": Pricing card (index.html:174) | 10.7: "Home and mobile internet providers must show an FCC broadband label before you buy: the monthly price, any intro rate and the fees they add." | **6.0:** "Before you buy home or mobile internet, the company must show you a price label. It lists the monthly price, any intro price, and every fee." |
| 10 | Results, statewide BEAD note (`beadState`, app.js:457) | 10.7: "Statewide, not your address: Alabama's federal BEAD grants will pay to connect 94,555 homes and businesses that lack good internet, 66,483 with fiber, 4,340 with cable, 23,732 by satellite, for $464,262,346 (NTIA, updated 5 Dec 2025). …" | **5.5:** "For your whole state, not your address: Alabama has federal money to bring better internet to 94,555 homes and businesses. Most will get fiber. Your state's broadband office will say which addresses. See Alabama's plan." Keep the NTIA source link on "Alabama's plan". |

Two more passages are worth a fix:

- **Footer disclaimer (10.3).** Suggested: "We're an independent project. AT&T and the other carriers don't run, pay or approve this site. Their names are their trademarks. This isn't legal or financial advice." (5.9). Have whoever owns the legal wording confirm the trademark line can be shortened.
- **`#how` card 2 (10.3).** Suggested: "Each plan's full price, with your state's taxes and fees, and how its coverage compares." (5.6).

---

## 3. Mobile ergonomics (390 px)

| ID | Sev | Where | Evidence | Recommended change |
|---|---|---|---|---|
| **UX-06** | Major | `.stmt-total` (`theme.css:144-145`) | At 390 px the savings figure is **clipped**. It renders as "$1,620/yı", and the "$135.00 less a month" tag overlaps it. The cause: `grid-template-columns:minmax(0,1fr) auto`, with a 40 px `.big` number that can't wrap. Any saving of $1,000 a year or more is affected, which is exactly the number people come for. | `@media (max-width:480px){.stmt-total{grid-template-columns:1fr;justify-items:start}}`. Also `.stmt-total .big{overflow-wrap:anywhere}`. |
| **UX-09** | Major | `#cmap` (`theme.css:244`); `.nav .links` (`theme.css:85`) | On phones the results render **below** the map. The map is 490 px tall (58% of an 844 px screen) and uses `touch-action:none` with no d3 zoom filter, so any swipe that starts on it pans the map instead of scrolling. A user scrolling down to their results gets stuck (round 1 N16, not fixed). Under 760 px there is also still no menu (N15), so Why, Support, Sources and Rights are only reachable through the footer. | 1. `@media (pointer:coarse){#cmap{touch-action:pan-y}}`. In map.js:224, add `.filter(e => !e.touches \|\| e.touches.length > 1 \|\| $("cmap").classList.contains("on"))`. Add an "Explore map" toggle button that sets `.on` (`aria-pressed`).<br>2. Under 760 px, cap the map at `height:min(58vh,360px)`.<br>3. When results exist, move `#results` above `#coverage` on small screens (`header{display:flex;flex-direction:column}` + `order`), or render results straight after `#hAddr`.<br>4. N15: add a "Menu" disclosure, as specified in round 1. |
| **UX-10** | Moderate | Thumb reach and stickies | The only sticky element is the nav (65 px, top). Its "Compare my bill" button sits top-right, the hardest spot to reach with a right thumb, and on the results page it **restarts the wizard at Question 1**. The wizard's Next button (bottom-right of the dialog) and the full-width hero "Check my address" are well placed. Results end in the "Tell AT&T…" button about **9,500 px** below the results heading. | 1. Once results exist, change the nav button to "Change answers", with the `#edit` behavior.<br>2. On results at ≤760 px, add a sticky bottom bar that appears after scrolling past the summary: `<div class="res-bar" role="region" aria-label="Your best option"><span>Visible · save $1,620/yr</span><a class="btn btn-primary btn-sm" href="#r-plans">See plan</a><button class="btn btn-red btn-sm" id="fo2">How to leave</button></div>` with `.res-bar{position:sticky;bottom:0;padding:8px 16px calc(8px + env(safe-area-inset-bottom));background:var(--bg);box-shadow:0 -1px 0 var(--line)}`. Keep it at 64 px or under, and hide it while the wizard is open.<br>3. Add `scroll-padding-bottom:80px` to `html`, so focused items aren't hidden under the bar (2.4.11). |
| **UX-24** | Minor | Small targets in results | The results nav links are **36 px** tall, and `summary` elements are 36 px. The table "source" links are **42×16 px** and the "FCC broadband labels" link is 147×17 px. These pass 2.5.8 through spacing and the inline exemption, but fall well short of 44 px for older thumbs. | `.res-toc a,.opt summary{min-height:44px}`. In plan tables, put the source link on its own line: `td a{display:inline-block;padding:12px 0}`. |

### Results summary (for UX-02 and UX-10)

Insert this right after `.res-hd` in `render()`, in both branches. Fill in the slots as each section resolves (they already resolve in parallel; the summary just listens):

```html
<section class="res-sum card" aria-labelledby="sum-h">
  <h2 id="sum-h" class="sr-only">Your answer</h2>
  <p class="big num" id="sum-total">You could save about $2,040 a year</p>
  <ul class="facts">
    <li><b>Phone:</b> Visible, $75/mo out the door (with taxes and fees). Save $1,620/yr. <a href="#r-plans">See it</a></li>
    <li><b>Home internet:</b> WOW! Internet 100, $44.99/mo. Save $420/yr. <a href="#r-net">See all 6 providers</a></li>
    <li><b>Signal:</b> All three networks claim about the same coverage around you. <a href="#r-cov">Details</a></li>
  </ul>
  <div class="hero-cta"><a class="btn btn-primary" href="#r-plans">See the best phone plan</a><button class="btn btn-red" id="fo-top">How to leave</button></div>
</section>
```

- With no bill, replace the phone line with "Add your phone bill to see your savings", plus a button that runs `open(null,"bill")`.
- When results finish, set the `#resStatus` message to the `#sum-total` text, for example "Results ready. You could save about $2,040 a year." Don't send four separate section messages (UX-13).

### Accessibility findings found this round (not in round 1)

| ID | Sev | WCAG | Where | Evidence | Recommended change |
|---|---|---|---|---|---|
| **UX-07** | Major | 1.3.1 Info and Relationships | Best-match receipt `.stmt-row` (app.js:513-516); `.vs` bars; `.cov-grid` (app.js:489-490); measured-speed `.kv` lists | The ARIA snapshot shows them as one flat text run. Screen readers can't link "Outdoors · In a car" to "100% · 100%", and can't link a label to its amount. | Coverage: render as `<table><caption>2 km square around you, 4G LTE or better</caption><thead><tr><th scope="col">Carrier</th><th scope="col">Outdoors</th><th scope="col">In a car</th></tr></thead><tbody><tr><th scope="row">AT&T</th><td>100%</td><td>100%</td></tr>…`. Keep the current look with `.cov-grid table{width:100%;border-collapse:collapse}`. Receipt: use `<dl class="stmt-rows">`, with each `.stmt-row` as `<div><dt>…</dt><dd class="num">…</dd></div>`. `.vs` bars: add `role="img"` and `aria-label="AT&T today $185.00, AT&T's own price $148.69, Visible $75.00"` to `.vs`, and `aria-hidden="true"` to each `.bar`. |
| **UX-08** | Moderate | 2.4.6 Headings and Labels; 1.3.1 | `secHd()` (app.js:277); `loadingSec()` | The section name is a `<div class="meta">`, so the h2 outline reads "No address-level build records here yet" with no context. The `<section>`s have no name, so they don't show up as regions. | `const secHd = (label, title, id) => `<h2 id="${id}-h"><span class="meta sec-l">${label}</span><span class="sr-only">: </span>${title}</h2>`;` with `.sec-l{display:block;font:inherit;font-size:14px;margin-bottom:4px}`. Add `aria-labelledby="${id}-h"` to each `<section class="res-sec">`. Do the same in `phone()` (line 518) and `internet()` (line 434). |
| **UX-11** | Moderate | 1.4.10 Reflow; 1.4.12 Text Spacing | Internet plan `<table>` inside `<details>`; `.opt td:last-child{white-space:nowrap}` (`theme.css:200`) | At 320 px the table is 322 px wide, and the right edge ("promo price; regular price not published") is cut off by `body{overflow-x:clip}`. With WCAG text spacing it is 409 px wide. | `.opt td:last-child{white-space:normal}` and `.opt td:last-child .num{white-space:nowrap}`. Or put the long note on its own row: `<tr><td colspan="2" class="meta">promo price…</td></tr>`. |
| **UX-12** | Minor | 1.1.1 Non-text Content | `beadState()` (app.js:457): `<svg><use href="#info"/></svg>` | Shows up as an unnamed `img` in the accessibility tree. It's the only info icon without `aria-hidden`. | `<svg aria-hidden="true"><use href="#info"/></svg>` |
| **UX-13** | Minor | 4.1.3 Status Messages | `fill()` (app.js:274) and `render()` (app.js:318) | The four sections resolve within about 100 ms of each other (all done by 1.3 s), and each one overwrites `#resStatus`. Screen readers usually read only the last one, for example "Phone plans: Visible saves you…", or nothing, and miss "Results ready". | Announce once. Collect the promises, then after `Promise.allSettled([...])` set `#resStatus` to the summary sentence (see the summary section above). Only announce a section on its own if it finishes more than 2 s after the others. |
| **UX-23** | Minor | 1.4.1 / 1.4.11 (round 1 N10) | `map.js:29` | The red-to-green ramp is unchanged. | Keep the round 1 fix: a viridis-style ramp `["#fde725","#7ad151","#22a884","#2a788e","#414487"]`, plus 0.5 px county borders. |
| **UX-25** | Minor | 3.3.2 Labels or Instructions | Hero no-match message (app.js:158) | Typing "100 Main St" (no city) returns "couldn't match… include the city and state". That's correct, but the field's example only shows the format in the placeholder, which disappears as soon as you type. | Add a visible hint under the label: `<p class="meta" id="h-ex">Include city and state, like 123 Main St, Huntsville, AL</p>`, and add `h-ex` to `aria-describedby`. |

---

## Re-test checklist

1. At 390×844, run a hero search. One second later, `#res-h` should have `getBoundingClientRect().top < 200` (UX-01).
2. In "Both" mode, the summary should be the first block after the address heading, and the yearly total should equal the phone and internet savings added together (UX-02).
3. With a $185 bill and 2 lines, at 390 and 320 px, `.stmt-total .big` should not overflow its column: `scrollWidth <= clientWidth` (UX-06).
4. ariaSnapshot of `#results`: the coverage figures should come out as a `table` with column headers, the receipt as a `term`/`definition` list, and every h2 should start with its section name (UX-07, UX-08).
5. At 320 px with every `<details>` open, plus text spacing, `document.documentElement.scrollWidth` should be 320 (UX-11).
6. Run axe again on the same 90-run matrix and expect 0 violations. Scripts: `/tmp/claude-0/s/565997543250/scratchpad/ux/axe.js`, `kb.js`, `scroll2.js` and `shots.js`.
