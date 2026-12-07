# Accessibility audit: Get Off AT&T (WCAG 2.2 AA)

Audited 2026-12-07 by the accessibility specialist. This is an audit only, with no site files changed. Line numbers refer to the files as they were on 2026-12-07.

## Scope and method

- **Build tested:** a copy of `get-off-att/` with d3 and topojson-client served locally instead of from cdnjs. It ran on `python3 -m http.server 8804` in Playwright Chromium with axe-core 4.x. The axe tags were wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa and best-practice.
- **Matrix:** light and dark (`colorScheme`), at 1280px and 390px, plus a 320px reflow pass.
  - Pages: index (first-visit dialog open and dismissed), why.html, donate.html (empty "Donations open soon" state), and styleguide.html.
  - Map: Mobile, Home internet and Carriers layers, with the county panel shown for ZIP 35806.
  - Address results: the hero search for "4800 Bradford Dr NW, Huntsville, AL 35805".
  - Wizard: every step of the Wireless, Internet-only and Both flows, the validation error state, and the results each flow produces.
- **Manual checks:**
  - Keyboard-only path: hero search, then results, then "Change answers" (wizard), then results again.
  - Dialog Tab cycle, Escape, and focus return.
  - A text contrast scan of every rendered text node, done by composing the real backgrounds.
  - Target sizes.
  - Text spacing (1.4.12) at 320px.
  - Live regions, heading outline, titles and lang.
  - Reduced motion, read from the code.

### axe summary (unique rules)

| Rule | Where | Notes |
|---|---|---|
| color-contrast | All pages, light mode only, plus `.redfield .lead` in both modes | 55 to 83 nodes on results pages. Root causes: `--ink-3`, `--save`, `.redfield --ink-2`. See B3, B5 and M6. |
| landmark-one-main, region | index, why, donate | No `<main>` (N5) |
| heading-order | All pages | N6 |
| scrollable-region-focusable | `#cmapPanel` at 1280px or wider | N11 |

Dark mode passes contrast everywhere except `.redfield .lead`. axe is silent on the biggest problems (B1, B2 and B4), which were found by manual testing.

### What passes (no action needed)

- **3.1.1 Language of Page:** `lang="en"` on every page.
- **2.4.2 Page Titled:** each page has a distinct title ("Get Off AT&T", "Why Get Off AT&T Exists", "Support Get Off AT&T", "Get Off AT&T Design System").
- **1.4.1 Use of Color, on the result tags:**
  - Coverage tags ("Coverage: Better / Mixed / Worse / Worth testing") and the savings figures ("Save $x/yr" vs "$x/yr more") always carry text, so color is not the only signal.
  - The map legend labels every swatch with text.
  - Wizard progress is also given as text ("Question 2 of 6").
- **2.5.8 Target Size (Minimum):**
  - Every control is at least 24×24, or is exempt as an inline link in text.
  - Footer links (about 22px tall on a 30px pitch) pass the spacing exception.
  - Checkboxes are 20×20 inside a 44px-tall `<label>`.
- **2.4.11 Focus Not Obscured (Minimum):** no focused element ended up under the sticky nav, tabbing forward or backward (`scroll-padding-top:80px` works).
- **1.4.10 Reflow:** why, donate, styleguide and the results page reflow at 320px with no horizontal scroll. The only exception is the map toolbar (N3).
- **Dialog modality:** the native `<dialog>` `showModal()` makes the page behind inert, Escape closes it, and Tab stays inside the dialog and the browser UI. Focus returns to the opener when the opener still exists.
- **Default focus ring:** the 2px `#e4002b` ring has 4.85:1 contrast on `#fff`, 4.45:1 on `#f5f5f6`, and about 4.0:1 on the night and dark grounds. Field focus (`inset 0 0 0 2px var(--ink)`) is 19.4:1.
- **3.3.7 Redundant Entry:** the hero address, wizard address and ZIP stay in sync.
- **3.3.1 Error Identification:** errors are described in text, and `#werr` has `role="alert"`.
- **Reduced motion:** wizard step animation, smooth scrolling and map zoomTo/zoomPoint all honor `prefers-reduced-motion`. The one exception is N12.
- **2.4.4 Link Purpose (In Context):** link purpose is clear from context. The "Plan page", "Source" and "Check coverage at your address" links sit inside each plan's `<details>`.

### Is there a non-visual equivalent for the canvas map?

Partly, and enough once M3 and M4 are fixed.

- **County figures:** the ZIP/city search fills `#cmapPanel` with the selected county's measured speeds and all three carriers' FCC percentages as text. This is a real text equivalent for the county data.
- **Street-level data:** the 600 m and 2 km squares can only be seen by zooming the map. For the user's own address, the "Phone coverage" results section gives the 2 km square as text, so the purpose (how coverage looks where I live) is still met.
- **Still missing:**
  - The map cannot be operated without a mouse or touch drag (M3).
  - Search failures are never announced (M4).
  - The canvas is not exposed as an image (M3).
  - The national comparison across counties has no text form. This is acceptable for a lookup tool, but say so in the canvas description.

## Findings (ordered by severity)

Severity counts: **Blocker 5, Major 7, Minor 16**.

Blocker means a core task (finding results, comparing prices, reading results) fails or is badly degraded for a disability group, or a clear AA failure sits on the main flow. Major means an AA failure or serious barrier off the main path, or one with a workaround. Minor means a narrow AA failure, a best practice, or an advisory item.

| ID | WCAG SC | Sev | Where | Evidence | Recommended fix |
|---|---|---|---|---|---|
| **B1** | 4.1.3 Status Messages; 2.4.3 Focus Order | Blocker | `index.html:87` `#results` (`aria-live="polite"`); `render()` (index.html:406-431); hero submit handler (index.html:300); wizard `next()` (index.html:372) | After the hero search, focus stays on `#h-addr` while the page scrolls to the results, leaving the input 845px above the viewport. After the wizard closes, focus goes to `<body>`, because `d.close()` returns focus to the opener `#edit`, which `render()` has already destroyed. The whole 4,883-character results block is a polite live region whose four `aria-busy` sections fill one at a time. Screen readers either read a wall of text or nothing, and VoiceOver usually reads nothing. Keyboard users have to Tab through `#h-go`, `#h-rem` and 6 map controls to reach results. | 1. Remove `aria-live="polite"` from `section#results`.<br>2. Add `<p id="resStatus" class="sr-only" role="status"></p>` just after `</section>` of `#results`, plus the `.sr-only` utility (see code block).<br>3. In `render()`, give the first `<h2>` `id="res-h" tabindex="-1"` (both the address and ZIP-mode branches).<br>4. After `$("resIn").innerHTML = …` and the `scrollIntoView`, call `$("res-h").focus({preventScroll:true})` and set `$("resStatus").textContent = "Results ready for " + (g ? g.address : "your area") + ". Use the links below the heading to jump to each section."`<br>5. In `fill()`, update `resStatus` once per section, for example "Home internet loaded: 4 wired providers on your block". Do not re-announce the whole section.<br>6. Hero: do not `go.disabled = true` while the button may have focus. Use `go.setAttribute("aria-disabled","true")` and ignore clicks while busy, then remove the attribute in `finally`. |
| **B2** | 2.4.3 Focus Order; 4.1.2 Name, Role, Value | Blocker | Wizard `show()` (index.html:329-341) and `locate()` (index.html:358) | Pressing Enter in a field submits the form. If the next step has no text input ("lines", or "sig" after "loc"), the focused input becomes `display:none` and focus drops to `<body>`. Tested: after Enter on `#w-bill`, `document.activeElement` was BODY with top=-1242, behind the modal. Moving with the Next button leaves focus on Next, and the new question is never announced. `wn.disabled = true` during geocoding also drops focus if Next was focused. | 1. In `show()`, replace the `inp` lines with `const st = byK(cur); const target = st.querySelector('input:not([type=radio]):not([type=checkbox])') \|\| st.querySelector('input[type=radio]:checked') \|\| st.querySelector('.q'); setTimeout(() => target.focus(), 30);`<br>2. Give every `.q` an id (`wq-svc`, `wq-bill`, `wq-lines`, `wq-owe`, `wq-ibill`, `wq-loc`, `wq-sig`) and `tabindex="-1"`.<br>3. Set `d.setAttribute("aria-labelledby", st.querySelector(".q").id)` in `show()`, so the dialog name follows the step.<br>4. In `locate()`, replace `wn.disabled = true/false` with `wn.setAttribute("aria-disabled","true")` and `removeAttribute`. The `busy` flag already blocks resubmission.<br>5. Put the "Finding your address…" text in a `role="status"` node: add `<p class="meta" id="wstat" role="status"></p>` before `#werr`. |
| **B3** | 1.4.3 Contrast (Minimum) | Blocker | `theme.css:16` `--ink-3` light value `#767a84`, used by `.meta`, `.src`, `.help`, `.unit`, `.input b`, `.svc span`, `.qn`, `.foot` (text and links), `time`, `cite`, `.kv-cols`, `.opt-top .sv.neg`, `.cmap-legend .u` | 4.30:1 on `#fff`, 3.94:1 on `--bg-2 #f5f5f6`, 3.64:1 on `--bg-3 #ececee`, 3.94:1 on `--warn-wash`. All of it is 13 to 15px normal text, which needs 4.5:1. This covers the address privacy notice, all source lines, the "Question n of n" counter, every footer link, the coverage column headers and the county panel. | `--ink-3: light-dark(#646872, #868b96);`<br>`#646872` gives 5.58:1 on `#fff`, 5.12:1 on `#f5f5f6`, 4.73:1 on `#ececee`, 5.00:1 on `#e7f6ee` and 5.12:1 on `#fff4e0`. The dark value `#868b96` already passes (5.73:1 on `#0b0c0f`, 5.30:1 on `#14161a`, 4.78:1 on `#1d2026`). Update the swatch on `styleguide.html` to match. |
| **B4** | 2.4.7 Focus Visible; 1.4.11 Non-text Contrast | Blocker | `theme.css:42` `:focus-visible{outline:2px solid var(--red)}` inside `.redfield` (index "Ready? …" band: `.btn-white.btn-xl` "Compare my bill"; results `#fo` "Tell AT&T to fuck off") | A red `#e4002b` outline on a red `#e4002b` field is 1.00:1, so keyboard users cannot see focus on the site's main calls to action. | Add to `theme.css`: `.redfield :focus-visible{outline-color:#fff}` (white on `#e4002b` = 4.85:1). Do not use `outline-offset:0` here, because the white button would hide a white outline. Keep the 3px offset. |
| **B5** | 1.4.3 Contrast (Minimum) | Blocker | `theme.css:22` `--save` light `#0a8f52`: `.tag.save` ("Coverage: Better", "Fiber", "Includes your block", "Open books"), `.opt-top .sv` ("Save $x/yr", 15px/700), why.html `.good b` | 3.72:1 on `--save-wash #e7f6ee`, 4.15:1 on `#fff`, 3.81:1 on `#f5f5f6`. This text is the decision content (savings and the coverage verdict). | `--save: light-dark(#087a46, #34d399);`<br>`#087a46` gives 5.41:1 on `#fff`, 4.85:1 on `#e7f6ee` and 4.96:1 on `#f5f5f6`. Dark `#34d399` on `#0c241a` is 8.51:1 and passes. Do not change the `COL` array in `map.js`, which is a separate constant. |
| **M1** | 1.4.11 Non-text Contrast | Major | `theme.css:94` `.input`, `.stepper`, `.svc label`, `.pick`, `.cmap-bar input[type=search]`, `.cmap-bar select`, all `box-shadow: inset 0 0 0 1px var(--line-2)` | Field boundary `#cfd1d6` on `#fff` is 1.53:1 (light), and `#363a43` on `#0b0c0f` is 1.72:1 (dark). These boundaries are the only cue that a field exists. Older and low-vision users cannot find the address box. | Add the token `--field-edge: light-dark(#8a8e97, #666b77);`. It gives 3.28:1 on `#fff`, 3.01:1 on `#f5f5f6`, 3.66:1 on `#0b0c0f` and 3.39:1 on `#14161a`. Use `var(--field-edge)` instead of `var(--line-2)` in the six rules listed. Keep `--line-2` for decorative rules and dividers. |
| **M2** | 2.5.3 Label in Name; 3.3.2 Labels or Instructions; 1.3.1 Info and Relationships | Major | Wizard steps, index.html:171-183; map toolbar, index.html:73-76 | The visible question is a `<div class="q">` that is not tied to its field. Accessible names are `aria-label`s that do not contain the visible words: "Monthly bill" vs "What's your monthly AT&T phone bill?". Instructions such as "Leave out home internet" and "Enter 0 if they're paid off" are not described-by. `#w-ispd` "Plan speed, optional", `#w-zip` "ZIP", `#w-addr` "Street, city, state" and `#cmapQ` use placeholder-only visible labels that disappear while typing. `#cmapMetric` and `#cmapWhere` have no visible label. | **Text steps** (bill, owe, ibill): change `<div class="q">` to `<label class="q" id="wq-bill" for="w-bill">` (and likewise for `w-owe` and `w-ibill`). Remove the input's `aria-label`. Give the help `<p>` an id (`wh-bill`) and add `aria-describedby="wh-bill werr"`.<br>**Radio steps** (svc, sig): wrap them in `<fieldset><legend class="q" id="wq-svc">…</legend>`. Drop `role="radiogroup"` and `aria-label` from `.svc` and `.seg`. Add CSS `fieldset{border:0;margin:0;padding:0;min-width:0}`.<br>**Loc and ibill extra fields:** add visible `<label class="label" for="w-addr">Street address</label>`, `for="w-zip">ZIP code`, `for="w-st">State` and `for="w-ispd">Plan speed (optional)`, and drop their `aria-label`s.<br>**Map:** add `<label for="cmapQ" class="sr-only">` only if a visible "Find a ZIP or city" label is not possible. Better: `<label class="label" for="cmapQ">Find a ZIP or city</label>`. Prefix the selects with visible text, `<label>Measure <select …></label>`. |
| **M3** | 2.1.1 Keyboard; 2.5.7 Dragging Movements; 1.1.1 Non-text Content | Major | `index.html:79` `#cmapCanvas`; `map.js:201-205` zoom setup | The canvas is not focusable and has no role. `aria-label` on a role-less `<canvas>` is not reliably exposed. Pan needs a drag, and zoom needs wheel, pinch or double-click. There is no button or keyboard alternative, and the 600 m and 2 km squares can only be reached by zooming. The Reset button is the only control. | 1. `<canvas id="cmapCanvas" role="img" aria-label="…" aria-describedby="cmapHint cmapAlt">`, plus `<p id="cmapAlt" class="sr-only">This map is visual. Search a ZIP or city above to hear the same county figures in the panel next to the map.</p>`.<br>2. Add zoom and pan buttons inside `#cmap`, top right: `<div class="cmap-zoom" role="group" aria-label="Map controls"><button type="button" data-z="2" aria-label="Zoom in">+</button><button type="button" data-z="0.5" aria-label="Zoom out">−</button><button type="button" data-p="0,80" aria-label="Pan up">↑</button>…</div>`, wired to `d3.select(cv).transition().duration(rm?0:250).call(zoom.scaleBy, +b.dataset.z)` and `zoom.translateBy(sel, dx/T.k, dy/T.k)`. Use 44×44px buttons and `--field-edge` borders.<br>3. Optionally make the canvas `tabindex="0"`, with keydown handlers for arrows (pan 80px), `+`/`=` and `-` (scaleBy 2 and 0.5), and Enter (select the county at the center). Update `aria-label` with the selected county name. |
| **M4** | 4.1.3 Status Messages | Major | `index.html:79` `#cmapStatus`; `map.js` `search()` (lines 226-237), loaders (138-149, 261-277); `#cmapPanel` `aria-live` | "ZIP 99999 not found.", "No place called …", "Couldn't load tiles…" and "Map data didn't load" are written to a `<div>` with no live role, and `:empty{display:none}` removes it from the tree. Meanwhile, `#cmapPanel` (`aria-live="polite"`) re-announces about 20 rows on every select, and again on every layer change (`setLayer` calls `select()`). | 1. Add `<p id="cmapSr" class="sr-only" role="status"></p>` inside `.cmap-main`. In `search()` and the loaders' catch branches, also set `$("cmapSr").textContent = <same message>`.<br>2. Remove `aria-live` from `#cmapPanel`.<br>3. At the end of `select(f, place)`, set `cmapSr` to a one-line summary, for example `${name}, ${ST} selected. Mobile download ${m?fmt(m[0]):"no"} Mbps. Details in the panel beside the map.`<br>4. In `setLayer`, do not announce. |
| **M5** | 2.4.3 Focus Order | Major | `index.html:429` `$("fo").onclick`; `index.html:644` `#footExit` handler | "Tell AT&T to fuck off" un-hides `#exit` and scrolls to it, but focus stays on the button. Screen reader users get no notice that the exit plan appeared. Tab goes to `#copy` and skips the steps. | `$("fo").onclick = () => { const x = $("exit"); x.hidden = false; const h = x.querySelector("h2"); h.tabIndex = -1; x.scrollIntoView({behavior: rm() ? "auto" : "smooth"}); h.focus({preventScroll:true}); };` Do the same in the `#footExit` click handler. |
| **M6** | 1.4.3 Contrast (Minimum) | Major | `theme.css:62` `.redfield{--ink-2:#ffe3e8;--ink-3:#ffd0d8}` | `.redfield .lead` ("Politely, legally…", "Here's how to leave…"), 19px normal: `#ffe3e8` on `#e4002b` = 4.02:1 in both color schemes. `--ink-3 #ffd0d8` = 3.52:1. | `.redfield{…;--ink-2:#fff;--ink-3:#fff}`. White on `#e4002b` = 4.85:1. Use weight or size for hierarchy, not tint. |
| **M7** | Advisory (relates to 2.4.3 and 3.2) | Major | `index.html:658` `} else open();` | On a first visit the modal opens on page load. Screen reader and older users land in a dialog before they hear the page heading. At 390px it covers the hero address search, which is the simpler path. After Escape, focus goes to `<body>`. | Remove the auto-open: change `} else open();` to `}`. The "Compare my bill" calls to action are prominent. If product insists on keeping it, add `d.addEventListener("close", () => { if (document.activeElement === document.body \|\| !document.activeElement) $("h-addr").focus(); });` so closing lands on the address field. |
| **N1** | 3.3.1 Error Identification; 4.1.2 Name, Role, Value | Minor | Wizard submit handler (index.html:373); hero submit handler (index.html:300) | On a validation error, `#werr` text is announced through `role="alert"`, but the field gets no `aria-invalid` and is not described by the error. Hero `#h-addr` is the same. | Wizard: on error, `const f = byK(flow()[i]).querySelector('input:not([type=radio]):not([type=checkbox])'); if (f) { f.setAttribute("aria-invalid","true"); f.focus(); }`. In `show()` and on `input`, call `removeAttribute("aria-invalid")`. Hero: `#h-addr` gets `aria-describedby="h-priv h-msg"`; set `aria-invalid="true"` on the empty or no-match branches and clear it on success. |
| **N2** | 4.1.2 Name, Role, Value | Minor | `index.html:167` `dialog aria-labelledby="wq0"` | The dialog is always named "What do you have with AT&T?" whatever step is showing. | Fixed by B2 step 3, which makes `aria-labelledby` follow the current `.q`. Alternatively, use a static `aria-label="Compare my bill"`. |
| **N3** | 1.4.10 Reflow | Minor | `theme.css:207` `.cmap-bar .seg{min-width:300px}` | At 320px the layer switch runs to x=328. `body{overflow-x:clip}` hides the right 8px of "Carriers". | `.cmap-bar .seg{--n:3;min-width:min(300px,100%);flex:1 1 300px}` |
| **N4** | 1.4.12 Text Spacing | Minor | `theme.css` `.btn{white-space:nowrap}` | With WCAG text spacing at 320px, the nav "Compare my bill" (139/130px), the results `#fo` `.btn-xl` (234/222px) and the coverage column header `b` (171/85px) overflow. The page scrollWidth becomes 323. | `@media (max-width:480px){.btn{white-space:normal;text-align:center;line-height:1.2}}`; `.kv-cols b{white-space:normal}` (already applied in `.cov-grid`; extend it to `#cmapPanel .kv-cols b`). |
| **N5** | 1.3.1 Info and Relationships; 2.4.1 Bypass Blocks | Minor | index.html, why.html, donate.html | There is no `<main>` (axe landmark-one-main and region, 4 to 7 nodes per page) and no skip link. There are 8 Tab stops of nav before the hero on every page. Headings satisfy 2.4.1 at a minimum, so this is not a failure on its own. | Wrap everything between `</nav>` and `<footer>` in `<main id="main">`. On the first line of `<body>`, add `<a class="skip" href="#main">Skip to content</a>`, with CSS `.skip{position:absolute;left:8px;top:-64px;z-index:30;padding:10px 14px;border-radius:8px;background:var(--bg);color:var(--ink);box-shadow:var(--edge)}.skip:focus{top:8px}`. styleguide.html already has `<main>`, so add only the skip link there. |
| **N6** | 1.3.1 Info and Relationships (heading-order, best practice) | Minor | index `#cmapPanel h3` follows the `h1` with no `h2`; all pages' footer `h4` follow `h2`; donate `.stmt-hd h3` precedes any `h2`; styleguide `#brand h3` | Skipped heading levels make navigation by heading confusing. | index: add `<h2 class="sr-only">Coverage map</h2>` as the first child of `#coverage`. Footer: change `<h4>` to `<h2 class="foot-h">` and the CSS `.foot h4` to `.foot .foot-h` (same font, 14px/600). donate: `.stmt-hd h3` becomes `<h2 class="d3">`. styleguide: promote `#brand` `h3`s to `h2`, or add a section `h2`. |
| **N7** | 4.1.3 Status Messages | Minor | `index.html:106` `#copyMsg` | "Copied." and "Select the text and copy it." are not announced. | `<span class="meta" id="copyMsg" role="status"></span>` |
| **N8** | 1.3.1 Info and Relationships; 4.1.2 Name, Role, Value | Minor | `index.html:113-115` `#how .mini` illustrations | The decorative mock-ups expose a read-only text field ("Example bill, 210.00") and fake checklist text to screen readers. | Add `aria-hidden="true"` to each of the three `<div class="mini">`. The `tabindex="-1"` on the input can then stay. |
| **N9** | 4.1.2 Name, Role, Value; 1.3.1 Info and Relationships | Minor | `index.html:173` stepper | `<output aria-live>` announces a bare "3" with no unit, and the group has no name. | `<div class="stepper" role="group" aria-labelledby="wq-lines">…<output id="w-lines" aria-live="polite" aria-atomic="true"><span id="w-ln">2</span><span class="sr-only"> phone lines</span></output>`. Update `#w-ln` instead of `#w-lines` in the `w-lm`/`w-lp` handlers and in the restore code (`$("w-lines").textContent = lines`). |
| **N10** | 1.4.11 Non-text Contrast; 1.4.1 Use of Color (mitigated) | Minor | `map.js:22` `COL = ["#c20025","#f08a24","#f2c94c","#6cc27a","#0a8f52"]`; `.cmap-legend i.nd` | A red-to-green ramp is hard to tell apart for deuteranopes, the most common form of color blindness. The mid swatch `#f2c94c` is 1.48:1 and the no-data swatch `#ececee` is 1.10:1 against the map ground `#f7f7f8`. The text legend and the county panel are mitigations, so this is Minor. | Use a colorblind-safe sequential ramp that rises in lightness, for example cividis/viridis: `["#fde725","#7ad151","#22a884","#2a788e","#414487"]` (low to high). Keep `#c20025` only for the "AT&T ahead" end of the diverging `gap` scale, or use a blue–orange diverging scale. Draw county borders in `--sl` at 0.5px so adjacent fills stay separable. |
| **N11** | 2.1.1 Keyboard | Minor | `theme.css` `.cmap-panel{overflow:auto;max-height:clamp(480px,70vh,760px)}` | At 1280px or wider the panel scrolls but cannot take focus (axe scrollable-region-focusable). Firefox and Safari keyboard users cannot scroll it. | `<aside class="cmap-panel" id="cmapPanel" tabindex="0" aria-label="Place details">` |
| **N12** | 2.3.3 Animation from Interactions (AAA, best practice) | Minor | `map.js:223` `$("cmapReset")` | The Reset transition always runs for 500ms and ignores reduced motion. Every other transition respects it. | `.duration(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500)` |
| **N13** | 4.1.2 Name, Role, Value | Minor | All `[data-open]` buttons; footer `<a href="#top" data-open>Phone plans</a>` | Nothing signals that they open a dialog, and the footer item is a link that acts as a button. | Add `aria-haspopup="dialog"` to every `[data-open]`. Change the footer item to `<button type="button" class="linkish" data-open aria-haspopup="dialog">Phone plans</button>` with `.linkish{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer}`. |
| **N14** | 3.2.5 Change on Request (AAA, advisory) | Minor | All `target="_blank"` links (sources, plan pages, FCC map) | New tabs open without warning, which disorients screen reader and older users. | Append `<span class="sr-only"> (opens in a new tab)</span>` inside each `target="_blank"` link, including the `link()` helper in index.html. Or drop `target="_blank"`. |
| **N15** | Advisory (2.4.5 is met through the footer) | Minor | `theme.css` `@media(max-width:760px){.nav .links{display:none}}` | Under 760px, nav links to Why, Support and Sources disappear with no menu, and only the footer offers them. | Add a "Menu" disclosure button (`aria-expanded`, `aria-controls="navLinks"`) that shows `.links` as a vertical list under 760px. Links need a minimum height of 44px. |
| **N16** | Advisory (mobile operability) | Minor | `theme.css` `#cmap{touch-action:none;height:clamp(380px,58vh,620px)}` | On phones, a vertical swipe that starts on the map pans the map instead of scrolling the page, and the map is about 45% of the screen. Older users get "stuck". | `@media (pointer:coarse){#cmap{touch-action:pan-y}}` and filter d3 so single-finger gestures only pan when the map is "active": `zoom.filter(e => !e.touches \|\| e.touches.length > 1 \|\| box.classList.contains("on"))`. Toggle `.on` with an "Explore map" button, and give the M3 buttons the same treatment. |

## Fix details for the larger items

### Utility class (add once, theme.css)

```css
.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
[tabindex="-1"]:focus{outline:none}            /* programmatic focus targets (headings) */
```

### B1: results focus and announcement (index.html)

```html
<!-- line 87 -->
<section class="band" id="results" style="padding-top:var(--s5)"><div class="wrap" id="resIn"></div></section>
<p id="resStatus" class="sr-only" role="status"></p>
```

```js
// render(): first heading in both branches
`<h2 id="res-h" tabindex="-1">${esc(g.address)}</h2>`
// after $("resIn").innerHTML = h.join("") … and the scrollIntoView call:
$("res-h")?.focus({preventScroll: true});
$("resStatus").textContent = `Results ready for ${A ? g.address : "your area"}.`;
// fill(): announce section titles only
const fill = (my, id, html) => { if (my === tok && $(id)) { $(id).innerHTML = html; $(id).removeAttribute("aria-busy");
  const t = $(id).querySelector("h2"); if (t) $("resStatus").textContent = t.textContent; } };
```

The results pages that are not address-based (zip/internet-only) put the `<h2>` inside `internet()` and `phone()` (`<h2 ${zipMode ? "" : 'id="r-plans-h"'}>`). Give the first one rendered `id="res-h" tabindex="-1"`.

### B2: wizard focus (index.html `show()`)

```js
const show = () => {
  const f = flow(), cur = f[i], st = byK(cur);
  /* … existing toggles … */
  d.setAttribute("aria-labelledby", st.querySelector(".q").id);
  const target = st.querySelector('input:not([type=radio]):not([type=checkbox])')
              || st.querySelector('input[type=radio]:checked') || st.querySelector(".q");
  setTimeout(() => target.focus(), 30);
};
```

## Re-test checklist after fixes

1. Run axe in light and dark, at 390px and 1280px: expect 0 color-contrast and 0 landmark findings.
2. Keyboard-only: from the hero, Enter an address. Focus should land on the results `<h2>` and `#resStatus` should announce. From "Change answers", Enter through every step. Focus should never be on `<body>`, and each step's question should be read with its field.
3. With NVDA or VoiceOver, search ZIP `99999` on the map. "ZIP 99999 not found." should be announced.
4. Tab to the red-band buttons. A white ring should be visible.
5. At 320px with the text-spacing bookmarklet, `document.documentElement.scrollWidth` should be 320.
