# C1: Conversion and education strategy

Owner's brief: *a visitor has 5 seconds for us to catch their attention, and long term we must help them for the better. Every second on the site has to count.*

Status: report only. No site files were changed. Audit date December 8, 2026, local build served on 127.0.0.1:8861, Playwright Chromium at 390×844 (phone) and 1280×900 (desktop), deviceScaleFactor 1. Raw measurements are in `/tmp/claude-0/s/565997543250/scratchpad/c1/audit.json`. Screenshots are in the same folder. It is a scratch folder, so copy anything you want to keep.

Other agents were editing `data/plans.json` during the audit. The plan names and dollar figures below are what a visitor saw at audit time. They illustrate the issues and are not final data.

---

## 0. The short version

The site has the best data of any free "leave AT&T" tool I know of. It is also hard to read as a pitch. In the first 5 seconds a visitor sees a slogan about the site itself ("Real coverage. Real prices. No commercials."), not about *their money*. On a phone the path that gives a dollar figure is hidden: the red "Compare my bill" CTA is `display:none` under 760 px. The visible path, the address box, ends at "Here's what you can get where you live" with **no dollar figure**. Once a visitor does get a number, the ranking is purely "cheapest". It never explains why the cheapest plan is cheaper (deprioritization, MVNOs, video caps), so a careful visitor's next thought is "what's the catch?", and the site doesn't answer it.

The fixes, in order:
1. Put the bill on the home page and the dollar figure first (an inline 3-field estimator).
2. Build the education around the result ("what's the catch?"), not on separate pages.
3. Add a needs picker that re-ranks plans, so "cheapest" becomes "cheapest that fits you".
4. Turn the exit plan into a stateful checklist, and offer it on the result, not hidden behind a button.
5. Show one proof point at the top, computed from our own data, with an inline source.

---

## 1. Audit of the live build

### 1.1 What a visitor sees in the first 5 seconds

| | Phone 390×844 (`01-phone-fold.png`) | Desktop 1280×900 (`01-desktop-fold.png`) |
|---|---|---|
| Headline | "Real coverage. Real prices. No commercials." (3 lines, ~40% of the fold) | Same, 3 lines at ~90 px, left 55% of the fold |
| Subhead | 37 words listing 5 things the site does | Same |
| Primary action | **"How it works"** (the red "Compare my bill (2 minutes)" button is hidden by `theme.css:363`). The only bill entry point is the small black nav button. | Two competing primaries: red "Compare my bill (2 minutes)" and black "Show my options" on the address box, plus the nav "Compare my bill" |
| Proof point | "No ads / No affiliate links / Real data only" (all about us, none about them) | Same |
| Words in the fold | ~104 | ~211, including map controls and screen-reader-only map text |
| Money anywhere in the fold | **None** | **None** |
| Page length (pre-results) | 7,672 px, ~1,054 words | 5,033 px, ~1,070 words |

**Verdict.** The headline answers "what is this site?" when the visitor's question is "am I getting ripped off, and by how much?" No number, no "you", no AT&T pain. "No commercials" is a jab at ads in general, not a reason to act. On desktop the coverage map takes the bottom of the fold and pulls attention toward exploring a map instead of your bill.

### 1.2 Clicks and time to the first personalized dollar figure

Measured with scripted input (a machine at full speed). Human estimates assume ~2 s per decision and ~1 s per typed word.

| Path | Inputs | Clicks | Machine time | Human estimate | Dollar figure? |
|---|---|---|---|---|---|
| A. Hero address box ("Show my options") | 1 field (41 chars) | 1 | 0.54–0.56 s to render | ~15 s | **No.** Summary says "Here's what you can get where you live"; phone line is a button: "Add your phone bill to see your savings" (`03-phone-address-results-fold.png`). Internet providers get prices but no savings, because no internet bill was asked. |
| B. "Compare my bill" wizard, wireless | Service, bill, lines (default 2), owe (skip), address, signal (default) | 7 (+1 if the geocoder asks "did you mean") | 1.5 s (phone), 1.8 s (desktop) | **45–75 s**, and up to 2 min if the visitor has to dig up their bill | Yes: "You could save about $1,920 a year" (`07-phone-wizard-results-fold.png`, `07-desktop-wizard-results-fold.png`) |
| C. Phone visitor wanting money | Must find the small nav button; the hero offers only "How it works" and the address box | 8 + discovery | | 60–90 s | Yes |

The geocoder test worked: "4800 Bradford Dr NW, Huntsville, AL 35805" matched to "4800 Bradford **Blvd** NW". The result headline shows the corrected street with no "we matched it to…" note. That's a small trust hit if someone notices the change.

The wizard is good work. It's accessible, it asks one question per screen, and it skips steps on "add bill". Two problems remain:
- Question 2 is the hardest one: "What's your monthly AT&T phone plan cost?", with 37 words of instructions about leaving out phone payments, watch lines and internet (`06-phone-wizard-bill.png`). It asks for exactness when an estimate would do.
- 6 steps, with "signal" last. Signal has a default and barely changes the result. It is friction at the moment of highest anticipation.

### 1.3 How much reading

| Surface | Words | Height |
|---|---|---|
| Home before results | ~1,060 | 7,672 px phone / 5,033 px desktop |
| Results, address only (no bill) | ~2,130 | 11,439 px phone / 7,403 px desktop |
| Results, wizard with bill | ~2,650 | **15,923 px phone** (19 screens) / 10,634 px desktop |
| why.html | ~945 | |
| methodology.html | ~1,850 | |

On the result with a bill, the summary card is clean. Below it: a 15-row plan list, coverage, 6 internet providers, "Coming to your area" (empty here: "No address-level build records here yet"), 9 assistance programs (including CA, TX and NY-only programs shown to an Alabama address), AT&T's fees, then the red "Tell AT&T to fuck off" banner, and only then the exit plan button. The exit plan is `hidden` until clicked.

### 1.4 Where people drop off (predicted from structure; there is no analytics)

1. **The 5-second gate (largest).** No money, no "you". Phone visitors see "How it works" as the main button.
2. **Address result with no number.** The visitor did the "work" (typed their address) and gets a list of internet providers. For the large share of visitors who came about their *phone* bill, this reads as a dead end. The "Add your phone bill" button is grey and quiet.
3. **Wizard question 2.** "Find your bill, subtract phone payments" sends people to the myAT&T app, and many don't come back.
4. **The "what's the catch?" moment.** The result says Visible base at $50 for 2 lines. The plan note says "Data can slow in busy areas", visible only inside a collapsed `<details>`. Nothing explains what that means, how often it happens, or that Visible+ / US Mobile Premium remove it. A skeptical visitor assumes a trick and leaves. A trusting one switches to a plan that may not fit, and regrets it. That fails "help them for the better".
5. **Between the result and the exit.** The steps to leave are behind a button, below ~15,000 px of content on phone.

### 1.5 What is never explained

| Topic | Where it appears today | What's missing |
|---|---|---|
| **Why AT&T costs more** | Bar chart "AT&T today $210 / AT&T's own price $127 / Visible $50", and one line: "Older plans and add-ons explain some of the gap" | No plain explanation: you're paying for stores, ads, phone subsidies, legacy-plan inertia and the $4.99/line "Admin & Regulatory Cost Recovery" fee AT&T chooses to charge. The *$83/mo gap between your bill and AT&T's own price* is a huge "aha" that we bury in grey 15 px text. |
| **Deprioritization** | plans.json notes: "Data can slow in busy areas", "Adds premium data", "Priority data"; methodology: one sentence, "A smaller carrier's customers can get lower priority when the network is busy" | Never defined. No idea how often it bites (rarely for most people; at stadiums, concerts, rush-hour hubs, some rural sectors), and no way to filter for it |
| **MVNOs** | methodology: "Visible, Mint, Google Fi … run on these three networks" | The word and the concept are absent from the home page and results. The single most convincing fact ("Visible *is* Verizon; same towers") is shown only as a grey "Verizon network" tag |
| **Is coverage really the same?** | Result: "All three networks claim about the same coverage around you" plus FCC numbers | Good data, no meaning. It doesn't say "If Verizon covers you, Visible covers you", it doesn't separate indoor from outdoor in plain words, and it doesn't offer the free test (the Visible eSIM trial appears only in exit step 1) |
| **How to switch safely** | Exit plan, 6 good steps, hidden | No "what can go wrong" list (bill-cycle timing, unlock 60-day rule, the gateway's $150 fee, losing an employer/FirstNet discount, family members' lines), and no progress state |
| **Hotspot, video resolution, international, support** | Scattered in free-text `n` notes | Not structured, can't be filtered or compared |
| **The data itself** | `data/plans.json` has fields `act bund c checked cov fee flag kp maxl n net p pre src t tax u` | **No feature fields at all.** A needs picker requires the data work in §3.3 |

---

## 2. Benchmarks (patterns only)

**Note on sourcing.** In this session the network allowlist blocked direct fetches to mintmobile.com, whistleout.com, broadbandnow.com and nerdwallet.com, and the shared web-search budget was used up. The patterns below come from my knowledge of these products as of mid-2026, **not re-verified today**. Check each against the URL given before quoting it publicly. Nothing is copied. These are structural patterns only.

| Product | Pattern | What we take |
|---|---|---|
| **Mint Mobile**, plans page and "switch and save" messaging (mintmobile.com/plans) | Leads with a price per month as the headline object. The plan picker is a data-amount slider, so the price changes as you move it. "Bring your phone / keep your number" reassurance sits right next to the CTA. Proof is a single big number, not a paragraph. | The hook is **a number, not a description**. Put switching reassurance *at* the CTA. |
| **NerdWallet calculators**, e.g. "How much house can I afford" (nerdwallet.com/mortgages/how-much-house-can-i-afford/calculate-affordability) | Few inputs with sensible defaults, so a result shows before you finish. The result updates live beside the inputs. Education sits *below* the tool in short, scannable sections and an FAQ. Definitions show inline (tooltips) at the point of confusion. | **Estimate first, refine later.** Live recalculation. Teach next to the confusing number, not on another page. |
| **WhistleOut**, cell plan comparison (whistleout.com/CellPhones) | Needs are filters (data amount, network, hotspot, unlimited, 5G, international). Results are sortable and every plan card carries badges for the network, data priority, hotspot and video quality. Network is shown as a parent ("runs on Verizon"). | **Structured features as badges.** A needs filter that changes the ranking. "Runs on X" as the explanation of an MVNO. |
| **Rocket Money**, onboarding (rocketmoney.com) | Shows the value number early ("we found $X in subscriptions"), then asks for commitment. A checklist plus progress for the cancel/negotiate tasks. Each step has one action. | **Value before effort.** A **stateful checklist** with progress that survives a reload. |
| **BroadbandNow**, home (broadbandnow.com) | One input above the fold (ZIP/address), headline phrased as the visitor's question, a count of providers as the instant reward. Affiliate disclosure is small. | Same one-input pattern, *but* our "no commissions" stance is a real edge to put next to the result, where competitors are weakest. |

Shared patterns among fast converters:
1. One input before any explanation.
2. A rough result in under 10 seconds, made more precise later.
3. Results as cards with badges, and details collapsed.
4. Education inline at the moment of doubt.
5. A checklist with visible progress for the follow-through.

---

## 3. Target design

### 3.1 The 5-second hook

Rules: name the visitor's pain or money in the headline; one input or one button; one proof point that is *a number from our own data with a source*; brand voice blunt, not shouty.

**Option A: the dollar gap (recommended)**
- **Headline:** You're paying AT&T for the logo.
- **Subhead:** Same towers, same phone, same number, for about half. Tell us your bill and ZIP. We'll show your real savings, taxes in, in under a minute.
- **Primary action:** inline estimator (bill $ / lines / ZIP), then button **"Show my savings"**
- **Proof point (computed live, inline source):** "2 unlimited lines in Alabama: AT&T's cheapest plan $127/mo out the door. Visible, on Verizon's network: $50, taxes in. [Sources, checked Dec 7]". This is generated from `plans.json` + `taxes.json` for 2 lines and the visitor's state when known (default: national average tax), so it never goes stale. If the AT&T price is flagged unconfirmed, the proof line says so.

**Option B: the question**
- **Headline:** How much is AT&T overcharging you?
- **Subhead:** Put in your bill. In 60 seconds you'll see every cheaper plan on the same networks, with your state's taxes, and how to leave without losing your number.
- **Primary action:** "Find out", with the inline estimator
- **Proof point:** "Most AT&T customers can get the same unlimited data on Verizon's or T-Mobile's network for less than half." (Only if the researchers confirm the claim; otherwise use the computed example from A.)

**Option C: the voice**
- **Headline:** AT&T is ripping you off. Here's the receipt.
- **Subhead:** No ads. No commissions. Just your bill next to every cheaper plan, out the door, and a checklist to get out clean.
- **Primary action:** "Show me the receipt" (estimator)
- **Proof point:** "AT&T raised its made-up 'Admin & Regulatory' fee to $4.99 a line on Aug 5, 2026. That fee isn't a tax. [Source]" (from `att_fees.json`)

A states the payoff, B is the safest for search and sharing, and C is the strongest brand voice but the most likely to cost trust with cautious visitors. **Recommend A** as the hero, C's fee fact as the "why" teaser, and B's wording for the `<title>` and meta description.

Also:
- The "No ads · No commissions · Nobody pays to be listed" line stays under the CTA. It answers "why trust you?" but it is not the hook.
- Remove "How it works" as a hero button on phone. It is the only visible button there today.
- On desktop, the coverage map moves below the fold (see §3.7).

### 3.2 The 60-second path to a personal savings figure

**Step 0 (0–10 s), the hero estimator, no modal:**
```
What do you pay AT&T a month?   [$ ____ ]   Lines [- 2 +]   ZIP [_____]   [Show my savings →]
                                ( ) That includes phone payments  ← single checkbox, default off
```
- ZIP gives state tax (already supported through `zip2county.json` / `stateOf`). No geocoder call is needed for the first number.
- If "includes phone payments" is ticked, subtract an estimate (`lines × $X` average, stated) and label the figure "rough".
- The instant result is computed on the client from `plans.json`, so it takes **<200 ms**.

**Step 1 (10–20 s), the first number, right under the hero, no scroll:**
```
You could keep about $1,920 a year.
Visible (runs on Verizon's network) · $50/mo for 2 lines, taxes in · vs your $210
[What's the catch?]  [Pick what matters to me]  [Check coverage at my address]
```
- "What's the catch?" opens the education layer inline (§3.3).
- "Pick what matters to me" opens the needs picker (§3.4), which re-ranks.

**Step 2 (20–45 s), refine (optional, each is one tap):**
- Needs picker chips, which re-rank live.
- Address, for coverage at your street and home internet. Run the existing geocoder flow inline.
- Phone balance owed, which reveals Keep & Switch payoff where it applies.

**Step 3 (45–60 s), commit:** "Start my switch checklist", which pins the checklist (§3.5) to the chosen plan.

The wizard stays as the "precise" path ("Get an exact number"), cut to 4 questions: service, bill, lines, address. Owe and signal move to results as optional refinements. On question 2, make the instructions a collapsed "What counts?" line and accept a rough number.

### 3.3 The education layer

Principle: **teach at the moment of doubt, in ≤40 words, with a "more" link.** No education blocks on the home page before the number. A visitor who wants to read first can open "Why you're overpaying" under the hero.

#### 3.3.1 "Why you're overpaying" (draft copy, about 120 words, collapsible under the hero and at the top of results)

> **Why you're overpaying**
> There are only three cell networks in the U.S.: AT&T, Verizon and T-Mobile. Dozens of cheaper brands rent space on them. Visible *is* Verizon's network. Mint and Google Fi ride T-Mobile's. Same towers, same signal where you live.
>
> So what's AT&T's price paying for? Stores. Ads. Phone "deals" baked into 36 months of bills. A $4.99-a-line "Admin & Regulatory" fee AT&T made up and keeps raising. And the hope that you'll never check.
>
> The catch with cheaper plans is real but small: when a tower is packed, like at a stadium or a festival, their data can slow down first. That's called deprioritization. If that matters to you, there are plans that skip it, and they're still cheaper. **[See how much you'd keep →]**

The facts used (three national networks, which network each MVNO uses, the $4.99 fee from `att_fees.json`) are already in our data or methodology. The rest is for the researchers to confirm.

#### 3.3.2 Myth-busters (slots for the researchers to fill)

Each slot uses the same component: **the myth** (in the visitor's words) → **the short answer** (≤25 words, blunt) → **proof** (one number + one inline source chip) → **"when it IS true"** (an honest exception) → optional link to a long version on `learn.html#slug`.

| # | Slot | Myth (draft wording) | Shown where | Data hook |
|---|---|---|---|---|
| M1 | coverage | "Cheaper carriers have worse coverage." | Result card, next to the "runs on X network" badge | FCC coverage figures already computed for the address |
| M2 | deprioritization | "Cheap plans are slow." | "What's the catch?" panel | Plan `pri_tier` / `pri_gb` (§3.4) |
| M3 | switching hassle | "Switching is a nightmare and I'll lose my number." | Next to the "Start my switch checklist" CTA | FCC number-porting rule (already in "Your rights") |
| M4 | phone payoff | "I'm locked in because I still owe on my phone." | Shown when owe > 0 | `kp` Keep & Switch, AT&T unlock policy |
| M5 | bundle/loyalty | "My bundle / loyalty discount makes AT&T cheaper." | Result, when the "AT&T's own price" bar < bill | AT&T's own current price vs bill |
| M6 | 5G / speed | "AT&T's 5G is faster." | Coverage section | Ookla measured speeds (all-carrier today; a per-carrier figure needs data the site doesn't have) |
| M7 | customer service | "Prepaid brands have no support." | Needs picker "support" chip | `support` field |
| M8 | international | "I travel, so I need AT&T." | Needs picker "international" chip | `intl` field |
| M9 | family / FirstNet / employer discount | "My work discount makes it worth it." | FAQ-style, under results | Researchers |
| M10 | (reserved) | Top "why I stay" reason from the research | | |

Rendering rules:
- At most **one** myth is shown inline per result, chosen by context (e.g. owe>0 → M4; coverage verdict "AT&T claims more" → M1 with an honest "test first").
- The full set lives on the new `learn.html`.
- Never show a myth-buster whose claim lacks a source chip.

#### 3.3.3 Inline glossary

Underline-on-tap terms, with a 1-sentence popover and a source:
- *MVNO* ("a brand that rents another carrier's network")
- *deprioritization*
- *premium/priority data*
- *out the door*
- *port*
- *unlock*
- *eSIM trial*

Use `<button aria-expanded>` popovers, not hover-only.

### 3.4 "What matters to you?" needs picker

UI: one row of 6 toggle chips under the first number. Multi-select, max 3 to keep the ranking meaningful, live re-rank, state kept in the URL hash (shareable, no storage).

```
What matters to you?  (pick up to 3)
[ Fast even when it's busy ] [ Never slows down ] [ Cheapest possible ] [ Hotspot ] [ Travel abroad ] [ Works where I live ]
```

Chip labels map to the needs in the brief: *unlimited speed* → "Fast even when it's busy"; *consistency* → "Never slows down"; *cheapest*; *hotspot*; *international* → "Travel abroad"; *coverage where I live* → "Works where I live".

#### Feature fields the data team must add per plan (`data/plans.json`)

| Field | Type | Meaning | Example values |
|---|---|---|---|
| `pri_gb` | number \| null | Premium/priority high-speed data per line per month before deprioritization. `null` = unlimited premium. `0` = always deprioritized | Visible 0; Visible+ Pro null; Verizon Unlimited Plus null; Fi Essentials 30 (full speed, then slowed) |
| `pri_tier` | integer 1–4 | Network priority class when congested: 4 = same as the host carrier's top postpaid; 3 = standard postpaid; 2 = MVNO premium; 1 = MVNO base | AT&T Premium 4; Visible base 1; Visible+ Pro 2 or 3 (researchers confirm) |
| `cap_gb` | number \| null | Hard high-speed cap after which speed is throttled (not just deprioritized), e.g. 256 kbps. null = none | Fi Essentials 30 |
| `hot_gb` | number | High-speed hotspot GB per line per month. 0 = none or unusable | |
| `hot_kbps_after` | number \| null | Hotspot speed after the cap | |
| `video` | enum `"480p"\|"720p"\|"1080p"\|"4K"` | Default video resolution on the network | |
| `g5` | enum `"none"\|"5G"\|"5G+UC"` | 5G access, incl. mid-band/UW/UC | |
| `intl` | object `{mx_ca: "talk/text/data GB"\|false, countries: int, data_roam: "none"\|"slow"\|"full", calls_from_us: bool}` | International features | Fi: countries ~200, data_roam full |
| `support` | array of `"phone"\|"chat"\|"store"\|"app"\|"community"` | Human support channels | Visible ["chat","app"]; T-Mobile ["phone","chat","store","app"] |
| `feat_checked`, `feat_src` | date, url | Source for the features (separate from price check) | |

Optional: `contract` (bool), `prepaid` (bool), `esim_trial` (bool).

#### Needs → scoring (spec for the front end; the data team only needs the fields)

Every plan gets `score = base_savings_rank + Σ need_rules`. Rules are either **hard filters** (hide or demote to "doesn't fit") or **weights**.

| Need chip | Hard filter | Weight / sort key | Badge shown on card |
|---|---|---|---|
| Fast even when it's busy (*unlimited speed*) | `pri_tier ≥ 2` and (`pri_gb` null or ≥ 50) | + `pri_tier`, + `g5` | "Priority data: unlimited" / "50 GB priority" |
| Never slows down (*consistency*) | `pri_tier ≥ 3` **or** `pri_gb` null; exclude any `cap_gb` | + `pri_tier` × 2 | "Same priority as Verizon customers" |
| Cheapest possible | none | sort by monthly out-the-door only (today's behavior) | "Cheapest" |
| Hotspot | `hot_gb ≥ 15` | + `hot_gb` (log scale) | "Hotspot 50 GB" |
| Travel abroad | `intl.data_roam ≠ "none"` or `intl.countries ≥ 100` | + `countries`, + full-speed roaming | "Data in 200+ countries" |
| Works where I live (*coverage*) | needs an address; demote plans whose `net` coverage at the address < AT&T's by ≥5 points | + local coverage share for the plan's `net` | Existing coverage tag, promoted |

Ranking output:
1. **"Best fit for you"**: the cheapest plan that passes every selected hard filter.
2. **"Cheapest overall"**: shown second, with what you give up ("No hotspot. Slows in busy areas.").
3. The full list, with non-fits greyed out and a reason.

Savings are always computed against the visitor's bill, so picking needs makes the number shrink honestly. That builds trust.

Default with no chips: today's cheapest sort, *plus* a "what you give up" line on the top card. This alone closes most of the "what's the catch?" gap.

### 3.5 Switching walkthrough: a checklist UI

Replace the hidden `#exit` section with **"Your switch checklist"**. It shows on the result card as a collapsed preview ("6 steps · about 30 minutes · keep your number"), opens inline, and is also reachable at `index.html#switch`.

- Tick-box steps, kept in `sessionStorage` (or `localStorage` only if "Remember" is on).
- A progress bar ("3 of 7").
- Each step shows **what can go wrong** in a red "Don't" line.
- Steps personalized by answers: owe>0 → payoff step; internet → gateway return; chosen plan → that carrier's eSIM trial / porting link.

| # | Step | Do | Don't | Personalized by |
|---|---|---|---|---|
| 1 | Test the network free | Visible/T-Mobile eSIM trial on your current phone, or borrow a friend's phone on that network | Don't port before testing home *and* work | Chosen plan's network |
| 2 | Check your phone can leave | Paid off? Bought >60 days ago? Unlock at att.com/deviceunlock | Don't assume it's unlocked | owe > 0 → payoff + Keep & Switch note |
| 3 | Get your transfer PIN | Dial *PORT (*7678); note your account number | Don't get it days early (it expires) | |
| 4 | Pick your date | Port near the end of your bill cycle (no proration) | Don't switch on day 2 of a cycle | |
| 5 | Sign up and port | New carrier ports your number; AT&T line closes itself | **Don't cancel AT&T first** | Carrier link |
| 6 | Close what's left | Remaining lines and internet; screenshot confirmation; return gateway within 21 days | Don't skip the shipping receipt ($150 fee) | Has internet |
| 7 | Check the final bill | Dispute wrong charges; FCC complaint link | | |

Attach the existing "Message for the AT&T chat" card to step 6. End with "Done? Tell a friend how much you kept" (a copy-link share, no social widgets).

### 3.6 Trust signals and inline proof without clutter

1. **Source chips.** Every claim gets a small superscript chip, e.g. `FCC · Jun 2026` or `att.com · Dec 7`, that opens a popover with the link and the date. This replaces paragraph-length source notes like the 70-word Ookla line under the map. Keep the legally required Ookla attribution text in the footer and methodology, and use a chip inline.
2. **"Nobody paid for this ranking."** One line on every results page, next to the top plan, not just on the home page.
3. **Show the math.** The receipt (plan + fees + tax) already exists. Keep it on the top card. That is the strongest trust signal on the site.
4. **Honesty markers.** "What you give up" on the cheapest plan; "Some figures unconfirmed" stays. Add "We matched your address to *4800 Bradford Blvd NW*. Not right? Edit" when the geocoder changes the input.
5. **The founder.** One line, not the full story, near the CTA band: "Built by a former AT&T technician. [Why]". why.html stays as is. The story is a trust asset for some readers but too heavy for the funnel.
6. **No fake social proof.** No testimonials or counts we can't verify. If measurement (§3.8) ever yields an aggregate "N checklists finished", it may be shown with its method.

### 3.7 Information architecture

**index.html, target order**

| # | Section | State | Notes |
|---|---|---|---|
| 1 | Nav: logo · Learn · Coverage map · Why · **Show my savings** | | Remove "Your rights", "Sources" from top nav (move to footer/learn) |
| 2 | **Hero:** headline, subhead, inline estimator, proof line, "no ads, no commissions" line | open | Same CTA visible on phone |
| 3 | "Why you're overpaying" (120 words) | **collapsed** (`<details>`) | Opens inline |
| 4 | **Results** (after submit), replacing 3–6 in view | open | See below |
| 5 | How it works, 3 steps | open, compact | Keep the 3 cards; cut text by half |
| 6 | Myth-busters, top 3 (cards) | open, 3 cards; "More myths →" learn.html | |
| 7 | Coverage map | **moved here** from the hero | Lazy-load on scroll; it is a big asset for a minority of visitors |
| 8 | Not in it for the money (4 points) | open | |
| 9 | Founder teaser + "Tell AT&T to fuck off" band | open | Keep `data-polite` toggle |
| 10 | Your rights | collapsed accordion | |
| 11 | Sources | moves to methodology.html (one-paragraph teaser + link) | |

**Results, target order**

1. **Savings headline + top card** (best fit: plan, network, monthly, yearly, receipt collapsed, "what you give up").
2. **Needs picker chips** (re-rank).
3. **"What's the catch?"** (collapsed; contextual myth inline).
4. **Switch checklist preview** (collapsed with progress), "Start" opens it in place.
5. Other plans: top 5 visible, "Show all 15" collapsed.
6. Coverage at your address: verdict line open, tables collapsed.
7. Home internet: only if service includes internet or an address was given. Providers top 3, rest collapsed.
8. AT&T's charges: collapsed ("AT&T has raised fees N times since … →").
9. If money is tight: collapsed, **filtered to the visitor's state** (today CA/TX/NY programs show in Alabama).
10. Coming to your area: **hidden when empty** (today it shows "No address-level build records here yet").
11. Data-problem note + donate line.

**What moves**

- New **`learn.html`**: full myth-busters, glossary, "MVNOs explained", "Deprioritization explained", "Is coverage really the same?", "How to switch safely" (long version of the checklist), each with an anchor for the inline "more" links.
- **why.html**: unchanged in substance; it's the founder story. Add a top link "Just want to save money? →".
- **methodology.html**: absorbs the home page "Where the numbers come from" section.

### 3.8 Measurement that respects the no-tracking stance

The site promises no tracking (`privacy.html`; CSP `connect-src 'self'`). Options in order of preference:

1. **Moderated tests (no code).**
   - 5-second tests: show the hero to 5–8 people, ask "what does this site do, and what would you click?"
   - Timed task: "find out how much you'd save". Target: ≥80% correct recall; median time to first number ≤60 s.
   - Repeat for each hook option.
2. **Aggregate host logs of files we already serve (no new code).** Requests to `data/plans.json` (estimator ran), `data/fixed/*.json` (address lookup) and `data/fcc/tiles/*` give funnel counts per day. These count only if the host aggregates without keeping IPs. Disclose it in privacy.html. Caveat: caching and prefetch inflate the counts. The `<link rel=preload>` of map files must be excluded.
3. **Opt-in, anonymous "did this help?" taps** at two moments ("This was useful" on results; "I switched" at the checklist end). Each is a GET of a same-origin static file, e.g. `/k/switched.txt`, with no query string, no cookie and no ID, counted from aggregate logs. One tap per visit, guarded in `sessionStorage`. Fits the CSP. Disclose in privacy.html.
4. **None.** This is also defensible. If chosen, rely on option 1 every time the hero or funnel changes.

Recommendation: 1 now, 3 once the checklist ships, and do not add any third-party analytics.

---

## 4. Prioritized change list (impact × effort)

Impact: H/M/L on "first number in 60 s" and "the right plan, kept". Effort: S (<½ day), M (1–2 days), L (3+ days or needs data).

| # | Change | Impact | Effort | Why |
|---|---|---|---|---|
| 1 | **Show the bill CTA on phone**: drop `@media(max-width:760px){#top .hero-cta .btn-red{display:none}}`, or better, the inline estimator | H | S | Today phone visitors' only big button is "How it works" |
| 2 | **New hero copy (Option A) + computed proof line** | H | S | Money and "you" in the first 5 s |
| 3 | **Inline 3-field estimator (bill, lines, ZIP) → instant number** without the geocoder or the modal | H | M | Cuts time to first number from ~60 s to ~15 s; reuses `phone()` math |
| 4 | **"What you give up" line + "runs on Verizon's network" wording on the top card** | H | S | Answers "what's the catch?"; works even before feature fields exist (use `n` text) |
| 5 | **Address-only result must give a number or a one-field bill prompt** in the summary card (e.g. inline `$` input in the summary) | H | S | Today a dead end with no dollar figure |
| 6 | **Switch checklist**: un-hide, preview on results, ticks + progress, personalized | H | M | The goal is a switch made safely |
| 7 | **Feature fields in plans.json** (§3.4 table) | H | M (data team) | Prerequisite for 8 |
| 8 | **Needs picker + re-rank** | H | M | Cheapest becomes best fit; long-term help |
| 9 | "Why you're overpaying" explainer (collapsed, hero and results) | M | S | Education at low cost |
| 10 | Results IA: collapse lists, filter assistance by state, hide empty "Coming to your area", top 5 plans | M | S | Phone results from ~16,000 px to under 6,000 |
| 11 | Wizard: 4 questions; simplify Q2 help to a collapsed "What counts?"; move owe/signal to results | M | S | Fewer exits at the hardest question |
| 12 | Geocoder correction note ("We matched it to …") | M | S | Trust |
| 13 | Source chips replacing long inline source paragraphs | M | M | Less clutter, more proof |
| 14 | Move the coverage map below the fold; lazy-load | M | S | Focus + performance (drops 2 preloads from the first paint) |
| 15 | Myth-buster component + learn.html (slots filled by researchers) | M | M | Convincing, long-term education |
| 16 | Inline glossary popovers | L | S | |
| 17 | Measurement options 1 and 3 | M | S | Know whether 1–15 worked |
| 18 | Founder one-liner near the CTA band | L | S | |

Suggested sequence:
- **Sprint 1:** 1, 2, 4, 5, 9, 11, 12 (all S).
- **Sprint 2:** 3, 6, 10, 14.
- **Sprint 3:** 7 → 8, then 13, 15, 17.

---

## 5. Copy drafts (brand voice: blunt, credible)

**Title / meta.** `How much is AT&T overcharging you? | Get Off AT&T` / "Put in your AT&T bill. See every cheaper plan on the same networks, taxes in, and leave without losing your number. No ads, no commissions."

**Under-CTA line.** "No ads. No commissions. Nobody pays to be ranked. Your bill never leaves your browser."

**First-number card**
- Saves: "You could keep **$1,920 a year**." / "Visible runs on Verizon's network. 2 lines, $50 a month, taxes in. You pay AT&T $210."
- Doesn't save: "Honestly? You're on a good deal. Nothing we compared beats $X. Keep it, and check again when AT&T raises prices. It will."
- Rough: "Rough number, since your bill includes phone payments. Add your address for an exact one."

**What you give up (examples, generated from fields)**
- "Slows down first when a tower is packed. Most people never notice; stadium regulars will."
- "No hotspot."
- "Paid 12 months upfront."

**"What's the catch?" (collapsed panel title + body).** "The catch: cheaper brands borrow the big networks, and when a tower is jammed, their data waits in line. Want to skip the line? Pick **Never slows down** above. It's still cheaper than AT&T."

**Myth card template.** "**Myth:** 'I'll lose my number.' **Nope.** Federal rules say your number is yours. AT&T can't hold it hostage, even if you owe money. [FCC] *When it's true:* if you cancel AT&T *before* porting. So don't."

**Checklist header.** "Get out clean: 7 steps, about 30 minutes, number intact."

**Checklist done.** "You're out. AT&T just lost $1,920 a year. Check your final bill next month, and if it's wrong, the FCC complaint is free."

**CTA band.** Keep "Ready? Tell AT&T to fuck off." with `data-polite` → "Ready? Leave AT&T." Subline: "Politely, legally, and with your number."

**Hook teaser (Option C fact, under the hero).** "AT&T's 'Admin & Regulatory Cost Recovery' fee: $4.99 a line since Aug 5, 2026. It's not a tax and the government doesn't get it. AT&T keeps it. [att.com]" (researchers to confirm the wording on "keeps it")

---

## 6. Screenshots referenced

All in `/tmp/claude-0/s/565997543250/scratchpad/c1/`:
- `01-phone-fold.png`, `01-desktop-fold.png`: first 5 seconds
- `02-phone-full.png`, `02-desktop-full.png`: full home page
- `03-*-address-results-fold.png`, `04-*-address-results-full.png`: address path, no dollar figure
- `05-*-wizard-q1.png`, `06-*-wizard-bill.png`: wizard questions 1 and 2
- `07-*-wizard-results-fold.png`, `08-*-wizard-results-full.png`: first dollar figure; full result length
- `09-*-exit-plan.png`: exit plan once revealed
- `10-phone-why-fold.png`, `10-phone-methodology-fold.png`
- `audit.json`: timings, word counts, heading lists
