# Round 2 audit: pricing math ("what you'd pay, out the door")

Auditor: Pricing Math Auditor. Scope: `app.js` `phone()` (wireless) and `fixedSec()` / `pickPlan()` / `later()` / `monthly()` (home internet), with `data/plans.json`, `data/taxes.json` and `data/isp_plans.json`. Inspect only. I edited no site, data or test files.

- Code under test: `57757539a6eac71592751b72982fb3d7dfda5398` (branch `claude/serene-ramanujan-hioo50`). I copied it once to a scratch folder and served it on 127.0.0.1:8832, with every off-site request blocked.
- Harness (scratch, not committed): `/tmp/claude-0/s/565997543250/scratchpad/pricemath/wireless.js` and `internet.js`, with raw results in `wireless-results.json`, `internet-results.json` and `inet-summary.txt`.

## 1. Did the page match an independent recomputation?

**Wireless.** I set each input through the page's own restore path (`localStorage.goa`, `rem:true`), then reloaded and read the rendered DOM. The grid covered all 51 states x 1-5 lines (255 renders). The bill varied by state and line count, the phone balance owed cycled through $0 to $4,100, and the bundle box alternated on and off. For every plan row shown (not only 5 sample plans) I checked these against a separate model built from `plans.json` and `taxes.json`:

- the monthly out-the-door price
- the "Save $X/yr" or "$X/yr more" figure
- the plan, carrier-fee and tax cells
- activation, the upfront prepay and the phone balance still owed after Keep & Switch
- the headline (h2), the "You keep" figure and the bars
- AT&T's own price and the tax-rate note

**Result: 4,362 row checks, 0 mismatches, 0 page errors.** The page applies its formulas as written: `month = t[L-1] + fee*L + (tax ? 0 : (t[L-1] + fee*L) * rate/100)`, `year = (bill - month) * 12`, and `usd()` rounds only at display. Ties sort in a stable order. Plans with no published price for a line count are listed under "Not shown". Bundle plans are hidden unless the bundle box is ticked.

**Home internet.** I rendered 26 census blocks in address mode across 24 counties in 20 states. They cover 35+ providers with prices, including Spectrum, Xfinity, Cox, Frontier, Verizon Fios, T-Mobile and Verizon 5G Home, Starry, Rise, Sparklight, Breezeline, GoNetspeed, Kinetic, Ziply, altafiber, Nextlink, Bertram, Cellcom, Hughesnet, Viasat and Starlink. Each block got a different AT&T bill ($45 to $150) and speed (none, or 100 to 2,000 Mbps). For each one I checked every provider card (shown price, Save/yr, chosen plan) and the "costs $X a month less than you pay AT&T" sentence. **Result: 0 mismatches.**

So the arithmetic matches what the code says to do. The problems below are in the formulas' assumptions, the inputs and the wording, not in the arithmetic.

## 2. Findings

Severity: High = a user-facing savings figure is overstated or plainly wrong for many users. Medium = misleading in common cases. Low = edge case or wording.

### PM-01 · High · The internet comparison names a slower plan when a plan at the user's speed exists

`fixedSec()` builds `alts` from every provider's `pk.best`, which includes plans where `pk.short === true`. When no plan meets the user's speed, `pickPlan()` falls back to that provider's fastest plan. `alts` is then sorted on price alone, so a cheap slow plan beats a plan that does meet the speed. The card's "Save $X/yr" is also shown for those slower plans.

| Block (state) | AT&T bill, speed | Page says | Should say |
|---|---|---|---|
| 484530439002013 (TX) | $70, 1000 Mbps | "Rise Broadband Residential 50 Mbps costs $40.00 a month less than you pay AT&T, $480 a year" | The only plan that meets the speed (Google Fiber 1 Gig, $70) saves nothing |
| 080310004033010 (CO) | $120, 1000 | Rise 50 Mbps "$90.00 a month less, $1,080 a year" | Starry Gigabit (1000 Mbps, $45): $75/mo, $900/yr |
| 560210002004012 (WY) | $95, 500 | Rise 50 Mbps "$65.00 a month less, $780 a year" | T-Mobile Amplified (498 Mbps, $60): $35/mo, $420/yr |
| 280490001001000 (MS), 530330026003007 (WA), 450190031041011 (SC) | 1000 | Verizon 5G Home (speed not published) wins, e.g. WA "$60.00 a month less, $720 a year" | Xfinity 1 Gig ($70): WA $50/mo, $600/yr; MS/SC $0 |
| 191130108011009 (IA), 160010011003001 (ID), 550250132023027 (WI) | 1000-2000 | Rise or Bertram slow plan named | |

The bar label above the comparison reads "Monthly, regular price, about 1 Gbps or the closest", but the sentence itself never says the named plan is slower.

**Fix** (`app.js` `fixedSec`, the `alts` line):
- Rank `alts` from providers with `!x.pk.short` first. Fall back to `short` plans only when none qualify, and then word the sentence so it says so: "Nothing on your block reaches about X. The closest, {name} at {down}, costs …".
- In `card`, don't print "Save $X/yr" when `x.pk.short`, or append "for a slower plan".

### PM-02 · Medium-High · A fixed-wireless plan's advertised speed counts as "about your speed" even when the FCC filing for the block is far lower

`pickPlan()` deliberately exempts `fixed_wireless` and `satellite` plans from the FCC speed cap. `meets` then compares the plan's advertised `p.down` with the user's speed.

- Block 120860001302002 (FL), AT&T bill $65, 100 Mbps: T-Mobile filed **25/3 Mbps** there. The page still says "5G Home Internet Rely (cheapest at about your speed, regular price): 318 Mbps". It also makes T-Mobile the comparison winner: "costs $15.00 a month less than you pay AT&T, $180 a year".
- The same thing happens on 040130610591009 (AZ, 25 Mbps) and 060371047012000 (CA, 25 Mbps). On 550090004011010 (WI) T-Mobile filed 0 Mbps.

**Fix** (`pickPlan`): for fixed wireless and satellite, test `meets` against `min(p.down, top[fam])` whenever `top[fam] > 0`, and show the FCC speed on the card ("FCC filing here: 25 Mbps").

### PM-03 · Medium · Plans with no published speed are called "slower than your plan"

Verizon 5G Home and 5G Home Plus, Cellcom Fixed Wireless and AirFiber have `down: null`. Because `(p.down||0) >= need*.9` is false for them, they fall into the `short` branch. The card then says "(the fastest they sell here; slower than your plan)", for example on blocks 131210104011032, 280490001001000 and 450190031041011. Verizon even filed 300 Mbps on some of those blocks. They also feed PM-01.

**Fix** (`pickPlan` and `card`): treat a null speed as unknown. Leave such plans out of `meets`, don't mark them `short`, and label them "(speed not published)".

### PM-04 · High · The phone bill includes phone payments and watch/tablet lines; the plans don't

The wizard asks "What's your monthly AT&T phone bill? The total you pay, taxes included." (`index.html`, `#wh-bill`). An AT&T bill total normally includes:
- device installment payments, which continue or come due in full when you leave (the page says so itself)
- watch and tablet lines, which the lines step tells users to leave out of the count

`phone()` computes `save = bill - month` against plan-only prices.

- Example: 2 lines, $240 bill that includes $70/mo in phone installments, Texas. The page says "Visible saves you $2,280 a year" (240 - 50 = 190 x 12). The plan-for-plan saving is (170 - 50) x 12 = **$1,440**, so the headline is overstated by $840/yr.
- Every user who still owes on phones, which the very next question asks about, is affected.

**Fix:**
- `index.html` `#wh-bill`: change the hint to "The total you pay, taxes included. Leave out phone payments (installments), watches, tablets and home internet."
- Optionally add an "of which phone payments" field and subtract it in `phone()` (`const {bill} = S` → `bill - S.inst`).
- If the field isn't added, qualify the headline (h2): "…saves you about $X a year on service".

### PM-05 · Medium · One-time activation is left out of every savings figure, but the methodology says it's added

`year = (bill - month) * 12` ignores `act * lines`, which is $35 a line at T-Mobile and Verizon. The receipt lists it, but not in the total. `methodology.html` (Prices, Phone plans) says "We add each carrier's own monthly line fee … **and one-time activation fees**."

- Example: Texas (31.88%), 4 lines, $300 bill, T-Mobile Experience More. The page shows $253.16/mo and "Save $562/yr". First-year savings after $140 of activation are **$422**, 25% less.
- Prepay (Mint) and promo months are likewise outside the yearly figure. That direction is conservative: Mint's $15 first term isn't counted.

**Fix:** either
- (a) in `phone()` rows, add `first: r.year - r.act*lines` and show "First year: save $X after $Y activation" whenever `r.act`, or
- (b) reword the methodology: "We list one-time activation fees in each receipt; they aren't in the monthly or yearly figures."

The headline is currently always Visible (no activation fee) on today's data, so the overstatement appears only in the per-plan rows.

### PM-06 · Low-Medium · How taxes are applied

**What the code does:** `tax = (plan + carrier fees) x state rate`. It's applied only to plans with `tax:false`, and never to activation, prepay or device payments (the model has no devices).

**No double counting found.**
- The Tax Foundation's combined rate covers government charges: federal USF (14.39% of the national 28.81%) plus state and local taxes and 911/USF fees.
- The carrier fees (Verizon Administrative & Telco Recovery $4.69, T-Mobile Regulatory Programs & Telco Recovery $5.49, AT&T Administrative & Regulatory $3.99) are kept by the carrier and aren't in the Tax Foundation figure.
- Taxing those carrier fees matches how they are normally billed, since they are part of the taxable bill in most states.
- Plans marked `tax:true` (Visible, US Mobile, Metro) get $0 of tax, correctly.

**Accuracy limits that the "out the door" wording hides:**
1. `taxes.json` `avg_note` says the Tax Foundation turned flat per-line charges into percentages using average revenue of **$33.14 a line**. Applying that percentage to other line prices scales those flat charges wrongly:
   - over-counts them on high-priced lines (Verizon Unlimited Plus, 1 line at $84.69: about 2.6x)
   - under-counts them on cheap multi-line plans (Google Fi, 5 lines at $22.60 a line: about 0.7x)
2. Prepaid brands (Mint, Boost, Total Wireless, partly Google Fi) are taxed under prepaid point-of-sale rules and often don't pass federal USF through as a full line item. Applying the full rate (for example 35.03% in NY) probably overstates their price. That understates the savings for those plans and tilts the ranking toward tax-included plans. It's conservative, but it isn't "out the door".

**Fix:**
- In the receipts in `phone()`, label the row "Taxes and government fees (estimate, X%)".
- Add one sentence to `methodology.html` Taxes about per-line fee scaling and prepaid.
- Longer term: add a flat per-line component to `taxes.json` and compute `rate*plan + flat*lines`.

### PM-07 · Low · Mint's "Paid upfront, 12 months" is shown before tax next to a monthly price that includes tax

Example: NY, 1 line. The monthly row is $30 + 35.03% = $40.51, but "Paid upfront, 12 months: $360.00". At checkout it's about $486.

**Fix** (`phone()` receipt row): show `usd(r.pre*lines*(1+(r.tax?rate/100:0)),2)`, or relabel it "Paid upfront, 12 months, before taxes".

### PM-08 · Medium · "Price not collected yet" appears for providers whose prices we do have

`pickPlan()` keeps only plans whose `tech` family matches a technology the provider filed on the block. When a cable company files fiber (or the reverse), all of its plans drop out. The card then says "Price not collected yet" and the provider is left out of the AT&T comparison.

Seen on:
- Xfinity, filed fiber 2000/2000, on 120860001302002 (FL)
- Spectrum, filed fiber, on 450190031041011 (SC)
- Cox, filed fiber, on 040130610591009 (AZ)
- Google Fiber/Webpass, filed fixed wireless, on 080310004033010 (CO) and 530330026003007 (WA). Excluding Webpass is right; the copy is wrong.

**Fix** (`pickPlan`): treat cable and fiber as one "wired" family when matching a provider's own plans. Where nothing matches, change the copy to "No published plan for its {tech} service here".

### PM-09 · Medium · Data feeding the "regular price" overstates internet savings

`data/isp_plans.json`:
- **Sparklight Internet 300** has `price_after: 45`, but its own note says "$45 months 13-24; regular $65-80". `later()` treats $45 as the regular price, so savings are overstated by $240-420/yr.
- **GoNetspeed 1 Gig**: `price_after: 79.99`, but the note adds "+$10 after 24 mo", which makes it $89.99.
- **C Spire**: the "+$2.11 network maint. fee" isn't in `equipment`.
- **`equipment: null` is treated as $0** by `monthly()` and `later()`. This affects Rise, Breezeline, Mediacom, Astound, WOW!, Nextlink, Bertram, AtLink and others.
- **"Starting at" prices are used as regular prices.** Rise "Residential 50 Mbps" ("starting at; varies by area"), Bertram, AirFiber and Unwired win the comparison on 9 of the 26 blocks tested.

**Fix:**
- In the data, set Sparklight `price_after` to 65 (the low end) or `price_after_unknown: true`, and add the C Spire fee to `equipment`.
- In `app.js` `planRows` and `card`, flag `equipment == null` as "equipment fee not published" and `price_note` /starting/ as "starting price", and keep starting prices out of `alts`.

### PM-10 · Low · Internet cards put the promo price next to a saving worked out from the regular price

Example: Spectrum Internet Premier on 131210104011032, AT&T bill $95. The card shows "$40.00/mo | Save $120/yr". The $120 comes from the $85 regular price; the $40 implies $660. The saving is understated, not overstated, but the two numbers don't reconcile. When the user's bill equals the regular price, the card shows "$0/yr more" (Xfinity, 280490001001000).

**Fix** (`card`): "Save $X/yr at the $85 regular price". When `save === 0`, show "Same as you pay".

### PM-11 · Low · Satellite "from $X/mo" is a promo price with no label

Hughesnet shows "from $64.98/mo"; its regular price is $89.98. Viasat is the same kind of case.

**Fix** (`fixedSec`, `sat`): use `later(p)` when it's known, or add "promo" and the after-promo price.

### PM-12 · Low · Internet savings leave out taxes, fees and one-time costs, and the sentence doesn't say so

- The user enters a "Monthly total, with equipment fees". Provider prices exclude taxes and regulatory fees (Liberty "excl. taxes/regulatory charges", GigFire "plus taxes").
- `one_time` charges are shown on the card but left out of the yearly figure: Hughesnet $99, altafiber $49.99, Mediacom $100, Believe $150.

**Fix:** append "before taxes and one-time fees" to the "costs $X a month less … at its regular price" sentence in `fixedSec`.

### PM-13 · Low · "Best match" means cheapest, and a tie names only one carrier

- The statement box says "{carrier}, best match" for `rows[0]`, which is ranked by price alone, even when the coverage verdict is "Worse".
- Visible ($25, taxes included) and US Mobile Unlimited Starter ($25, taxes included) tie on every one of the 255 renders. The headline always names Visible, only because it comes first in `plans.json`.

**Fix** (`phone()`): rename the label "{carrier}, lowest price". When `rows[1].month === b.month`, add "(tied with {c})".

### PM-14 · Low · Rounding at the edges of the headline

- If 0 < `b.save` < $0.042, the headline reads "saves you $0 a year".
- If `b.save === 0`, it says "You're already paying less than every plan" when the bill is actually equal.

**Fix:** use `b.year >= 1` for the "saves" wording, and change the fallback to "…paying the same as or less than…". Same thing for the internet card (PM-10).

### PM-15 · Low · The built-in fallback plan list is out of date and is used without telling anyone

If `data/plans.json` fails to load, `app.js` silently uses the hard-coded `PLANS` list. That list:
- has T-Mobile Experience More 3-5 lines at $170/$200/$230 (live data: $140/$170/$200)
- marks Metro `tax:false` (live: `tax:true`), so taxes get added twice
- has no Visible+ Pro, Boost or Google Fi Standard
- has no AT&T plans

The fallback `TAX` has only 8 states.

**Fix:** if `plans.json` or `taxes.json` fails to load, show "Prices didn't load, refresh" instead of rendering the fallback, or regenerate the fallback from `plans.json` at build time.

### PM-16 · Low · AT&T's own price relies on line-count prices its own data says are unconfirmed

The `plans.json` note for AT&T Unlimited Value 2.0 says "only the 4-line price … is confirmed; 2-3 line prices not found". Yet `t:[50,90,105,120,150]` feeds:
- the "AT&T's own price" bar
- "…$X less than you pay. Older plans and add-ons explain some of the gap."

The flag does display "Price needs re-checking".

**Fix:** set the unconfirmed entries to `null` so `att[0]` falls back to a confirmed plan.

### PM-17 · Info · Keep & Switch and the phone balance

`covered = min(owe/lines, kp) * lines`, which equals `min(owe, kp*lines)`. That's the right maximum for "covers up to $X". But the receipt row "Phone balance you'd still pay AT&T" then states `owe - covered` as if certain. In fact Keep & Switch is a reimbursement paid after you pay AT&T, and the amount depends on each line's balance and on eligibility.

**Fix:** relabel the row "Phone balance after Keep & Switch reimbursement (best case)".

## 3. Checks that passed

- **Line-count edge cases:** null prices (Metro at 2, 3 and 5 lines; T-Mobile Essentials Saver at 2-5) are hidden and listed in "Not shown for N lines".
- **Bundles:** bundle-only plans (Spectrum and Xfinity Mobile) appear only when the box is ticked, and are tagged "Needs home internet".
- **Tax-included plans:** `tax:true` plans show "Taxes and fees (included) $0.00".
- **Rounding:** consistent. "You keep $X/yr" always equals the monthly gap x 12 rounded, for example $141.00/mo and $1,692/yr.
- **Rate note and fallback:** the rate note shows the state's rate to 2 decimals. With no state, the national average is used and labelled.
- **Promo-only internet prices:** `price_after_unknown` and intro-without-after prices stay out of long-run savings and are counted in "N providers publish only a promo price", which matches `index.html`'s "we say so and leave it out of long-run savings".
