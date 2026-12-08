# P2-5: Trust and inertia counter-arguments, and the 5-second hook

Cluster: trust ("I've always been with AT&T", "they're all the same", "it's a big trustworthy company", "the store/support", "I'm older and it's easy"). Prepared 2026-12-08. Machine-readable twin: `P2-5-trust-hook.json` (generated from the same source, so the two match).

**Sources.** Phase 1 docs R1-R5 and A3 (`docs/research/why-att/`), C1 (`docs/strategy/`), and `data/plans.json`, `data/taxes.json`, `data/att_fees.json`, `data/plan_features.json`, `data/segments.json`. Six web searches filled gaps: Cricket and Metro store counts, Consumer Cellular network and stores, AT&T ad spend, and confirmation of the 73M breach, the ~109M Snowflake breach and the $13M FCC settlement. Those three trust figures were marked unconfirmed in R5 and are now confirmed by search coverage.

**`verified` key.** `true` means at least one named source confirms the figure (a phase-1 doc or a 2026-12-08 search excerpt). Primary pages could not be opened from this container. `false` means do not publish until checked.

---

## 1. The hook

### What had to change in C1's drafts

- **"Same towers"** is literally true only for brands on AT&T's own network (Cricket, Consumer Cellular for new lines, H2O, Red Pocket's AT&T SIM). `plans.json` **excludes** all of them. Every cheap plan the site actually shows runs on Verizon's or T-Mobile's network, or on Boost's own network. The hook now says "rent the same three big networks, AT&T's included". That is true, and it doesn't promise the visitor's towers.
- **"For about half"** fails at 3 or more lines. Visible costs 48.5% of AT&T Value 2.0 at 3 lines (national average tax), 55.5% at 4-5 lines, and up to 60.7% at 4-5 lines in Idaho. What does hold for every state and every line count from 1 to 5 is "at least $39.77 a month cheaper" and "at most 61% of AT&T's price".
- **"Same phone"** is not true for everyone. A financed AT&T phone is locked until it's paid off and has been on the account for 60 days (A3), so it was dropped from the hook.
- **Option B's proof** ("less than half for most") was unconfirmed. It is replaced by a floor computed from the data that holds in every state.
- **Option C's fee claim** holds for postpaid lines. AT&T prepaid charges a different fee, $2.63 per payment, so prepaid visitors should see Option A instead.
- The proof lines quote **AT&T's own published prices**, never assumptions about the visitor's bill, so they are true for anyone who lands on the page.

Known edge case: a household with 6-10 lines on AT&T OneConnect with fiber is the one segment where R4 finds AT&T cheapest. The phone hook's 1-5 line math doesn't cover them, and the results page's "Honestly? You're on a good deal" state handles them.

### Option A: The dollar gap  (RECOMMENDED)

| | Owner's voice | Polite mode |
|---|---|---|
| Headline | You're paying AT&T extra for the logo. | You may be paying AT&T for the name. |
| Subhead | Cheaper brands rent the same three big networks, AT&T's included. Enter your bill and ZIP to see what you'd keep, taxes in. | Cheaper brands use the same three big networks, AT&T's included. Enter your bill and ZIP to see what you could save, taxes in. |
| Button | Show my savings | Show my savings |
| Proof line | AT&T's cheapest unlimited, 2 lines: $128.78 a month out the door. Visible, on Verizon's network: $50, taxes in. That's $945 a year. | AT&T's cheapest unlimited, 2 lines: $128.78 a month with taxes and fees. Visible, on Verizon's network: $50, taxes included. About $945 a year apart. |

**Arithmetic.** plans.json att[0] Unlimited Value 2.0 t[1] = $90; fee 4.99 x 2 = $9.98; taxable $99.98; national average tax 28.81% (taxes.json avg) = $28.80; total $128.78. Visible t[1] = $50, tax:true so +$0. Gap $78.78 x 12 = $945.36. Same formula as app.js otd(): plan + fee*lines + (tax ? 0 : (plan+fees)*rate/100). With a known state, swap the rate (Alabama 27.12% -> $127.09).

**Why it's true for every visitor.** Across all 51 rates in taxes.json and 1-5 lines, Visible is at most 60.7% of AT&T Value 2.0 (4-5 lines, Idaho) and at least $39.77/mo cheaper (1 line, Idaho). So 'extra' is true everywhere; 'about half' (C1's draft) is not true at 3+ lines.

### Option B: The question

| | Owner's voice | Polite mode |
|---|---|---|
| Headline | How much extra are you paying AT&T? | How much could you save leaving AT&T? |
| Subhead | Put in your bill. In 60 seconds: every cheaper plan on the big networks, your state's taxes in, and how to keep your number. | Enter your bill. In 60 seconds you'll see cheaper plans on the same big networks, with your state's taxes, and how to keep your number. |
| Button | Find out | Find out |
| Proof line | In every state, AT&T's cheapest unlimited line costs at least $64.77 a month out the door. Visible's is $25, taxes in. | In every state, AT&T's lowest-priced unlimited line costs at least $64.77 a month with taxes and fees. Visible's is $25, taxes included. |

**Arithmetic.** AT&T Value 2.0 t[0] = $50 + $4.99 fee = $54.99; lowest state rate in taxes.json is Idaho 17.78%: $54.99 x 1.1778 = $64.77. Highest: Illinois 39.41% -> $76.66. National average -> $70.83. Visible t[0] = $25, tax included.

**Why it's true for every visitor.** Floor holds for all states because Idaho is the minimum rate. Good fallback when no ZIP is known.

### Option C: The receipt

| | Owner's voice | Polite mode |
|---|---|---|
| Headline | AT&T is ripping you off. Here's the receipt. | Here's what AT&T really charges you. |
| Subhead | AT&T charges $4.99 a line for a fee its own fee schedule says isn't a government tax. See your bill next to every cheaper plan. | AT&T adds a $4.99-a-line fee that its own fee schedule says isn't a government tax. See your bill next to every cheaper plan. |
| Button | Show me the receipt | Show me the receipt |
| Proof line | Two lines pay AT&T $119.76 a year in that one fee, before tax. Visible charges no fees at all. | Two lines pay AT&T $119.76 a year in that one fee, before tax. Visible charges no extra fees. |

**Arithmetic.** plans.json att[].fee = 4.99 (att_fees.json: $4.99/line since Aug 5, 2026). 2 x $4.99 x 12 = $119.76. Visible fee = 0, tax:true. Optional with-tax version using the site's formula: $119.76 x 1.2881 = $154.26.

**Why it's true for every visitor.** The fee applies to consumer postpaid lines. Prepaid AT&T customers pay a different $2.63-per-payment fee, so the subhead is not literally true for them; for prepaid visitors swap to Option A.

### Recommendation: Option A

A puts the visitor's money in the headline, makes no claim about towers that the data can't back, and its proof line is computed from `plans.json` and `taxes.json` with the same formula as `app.js` `otd()`, so it updates whenever the data does. Use B's headline for `<title>` and the meta description. Use B's "in every state, at least $64.77" line as the fallback proof when no ZIP is known and a 1-line framing fits better. Use C's fee fact as the "why" teaser under the hero, with the polite twin when `POLITE = true`. Mark the twins up as `data-polite` attributes on the same elements, the way `index.html` already does for the CTA band.

Recomputing the proof line live: `otd(att[0], 2, rate)` against `otd(Visible, 2, rate)`, where rate is the state's rate if the ZIP is known and `TAX_AVG` otherwise. If `att[0].flag` is ever set, append "(AT&T price unconfirmed)".

---

## 2. Claim cards

### T1-loyalty: "I've always been with AT&T."

- **Who it's true for:** Long-tenure customers, especially on retired or grandfathered unlimited plans, whose number, family lines and habits all live at AT&T. Tenure is real: about 45% of AT&T customers report 4+ years with the carrier (SurveyMonkey, survey date unconfirmed).
- **Headline:** Your loyalty got you price hikes, not a discount.
- **Body:** In April 2026 AT&T raised retired unlimited plans $10 for one line, $20 per multi-line account, then hit more plans in August. Its 'Admin & Regulatory' fee went from $3.49 to $4.99 a line in under a year. Long-time customers aren't rewarded. They're the ones AT&T counts on never to check.
- **Proof:**
  - Legacy/retired unlimited plans rose $10/mo (1 line) and $20/mo per multi-line account: **+$10 / +$20 per month**. https://www.phonearena.com/news/grandfathered-at-t-customers-will-pay-more-for-wireless-service_id179072 (as of 2026-04; verified: yes)
  - A further increase hit plans activated Jul 24 to Nov 1, 2025: **August 2026 increase**. https://androidauthority.com/att-price-hike-august-2026-3689162 (as of 2026-08; verified: yes)
  - Admin & Regulatory Cost Recovery Fee rose $3.49 to $3.99 (Dec 1, 2025) then to $4.99 (Aug 5, 2026): **$3.49 -> $4.99 per line**. https://www.att.com/legal/terms.otherWirelessFeeSchedule.html (as of 2026-08; verified: yes) *(Dec 2025 step from PhoneArena; Aug 2026 step from AT&T's fee schedule (data/att_fees.json))*
  - The admin fee started at $0.61 a line in 2013: **$0.61 (2013)**. https://phonearena.com/news/AT-T-adds-61-cents-to-its-monthly-wireless-bills_id43324 (as of 2013-05; verified: yes)
- **Concession:** If you're on an old plan that is still cheap for what you use, staying can be the right call. Price it after the 2026 increases before you decide.
- **Personalize:** If the visitor's bill is above AT&T's own current price for their line count, show the gap: 'You pay $BILL. AT&T sells the same lines to new customers for $ATT_OWN. That gap is the loyalty penalty.'
- **Placement:** Results, directly under the 'your bill vs AT&T's own price' bar; learn.html#loyalty
- **Calc:** Fee growth Dec 2025 -> Aug 2026: $4.99 - $3.49 = $1.50/line (+43%). 2 lines: $1.50 x 2 x 12 = $36.00/yr more, before tax. Since 2013: $4.99 / $0.61 = 8.2x.

### T2-all-the-same: "They're all the same."

- **Who it's true for:** Half true. There are only three national networks (AT&T, Verizon, T-Mobile), and the big three's own plans are priced close to each other. About 15% of people say carriers are all the same (survey source unconfirmed, R5).
- **Headline:** Same three networks. Wildly different bills.
- **Body:** Right: there are only three big networks, and dozens of brands rent them. That's the point. Visible runs on Verizon's network for $25 a line, taxes in. AT&T's cheapest unlimited line costs about $71 out the door. Both slow down first on a jammed tower (AT&T's after 5GB). Different logo, different bill.
- **Proof:**
  - Visible base plan, 1 line, taxes and fees included: **$25/mo**. https://www.visible.com/plans (as of 2026-12-07; verified: yes) *(data/plans.json)*
  - AT&T Unlimited Value 2.0, 1 line, with $10 AutoPay+paperless, plus $4.99 fee, plus 28.81% national-average tax: **$70.83/mo**. https://www.att.com/support/article/wireless/000123504/ (as of 2026-12-07; verified: yes) *(data/plans.json + data/taxes.json)*
  - AT&T Value 2.0 gets QCI 8 for the first 5GB, then QCI 9; Visible base is QCI 9 (the lowest tier) on Verizon: **QCI 8->9 vs QCI 9**. https://www.bestphoneplans.net/news/data-priority (as of 2026-12-08; verified: yes) *(Third-party QCI testing; carriers don't publish QCI (R3))*
- **Concession:** AT&T, Verizon and T-Mobile's own plans really are similar to each other. The difference is between them and the brands that rent their networks. And the cheapest brands do get slowed first on a packed tower.
- **Personalize:** Use the visitor's line count and state: 'AT&T's cheapest unlimited for N lines in STATE: $X. Same kind of plan on Verizon's network: $Y.'
- **Placement:** 'Why you're overpaying' panel under the hero; first-number card subline
- **Calc:** AT&T 1 line: ($50 + $4.99) x 1.2881 = $70.83. Visible: $25. Gap $45.83/mo = $549.96/yr. 2 lines: ($90 + $9.98) x 1.2881 = $128.78 vs $50; gap $78.78/mo = $945.36/yr.

### T3-satisfaction: "A big company like AT&T must treat customers better."

- **Who it's true for:** Nobody, on the 2026 survey evidence; AT&T does lead the Brand Keys loyalty index (17th year), which measures brand attachment, not satisfaction.
- **Headline:** AT&T's own customers rank it at or near dead last.
- **Body:** In the 2026 American Customer Satisfaction Index, AT&T scored 76, tied for last among national carriers. Consumer Cellular scored 84, Straight Talk 80, Mint 79. In J.D. Power's 2026 postpaid study AT&T came third of three. Cheaper brands keep their customers happier.
- **Proof:**
  - ACSI 2026 wireless: AT&T 76, tied last among national carriers with Verizon; T-Mobile 78: **76 vs 78**. https://theacsi.com/news-and-resources/press-releases/2026/05/19/press-release-telecommunications-cell-phone-and-smartwatch-study-2026/ (as of 2026-05-19; verified: yes)
  - ACSI 2026 MVNOs: Consumer Cellular 84 (industry leader), Straight Talk 80, Mint 79, Tracfone/Metro 78: **84 / 80 / 79**. https://theacsi.com/news-and-resources/press-releases/2026/05/19/press-release-telecommunications-cell-phone-and-smartwatch-study-2026/ (as of 2026-05-19; verified: yes)
  - J.D. Power 2026 Vol. 1 postpaid MNO: AT&T 587, last; T-Mobile 631, Verizon 593: **587 (3rd of 3)**. https://www.jdpower.com/business/press-releases/2026-us-wireless-carrier-satisfaction-study-volume-1 (as of 2026-01; verified: yes)
- **Concession:** Surveys are averages. If you personally get great service from AT&T, the only question left is price.
- **Personalize:** Show each result card's ACSI score chip where the brand was rated (AT&T 76 shown alongside).
- **Placement:** 'What's the catch?' panel; result-card chips; learn.html#satisfaction
- **Calc:** Consumer Cellular 84 - AT&T 76 = 8 points on ACSI's 100-point scale. J.D. Power: T-Mobile 631 - AT&T 587 = 44 points.

### T4-cricket-beats-parent: "A cheaper brand must mean worse service."

- **Who it's true for:** Partly true for data priority: cheaper plans are usually first to slow on a congested tower.
- **Headline:** AT&T's own cheap brand scores higher than AT&T.
- **Body:** Cricket is owned by AT&T and runs on AT&T's towers. In J.D. Power's mid-2026 study it scored 652 among value brands, above the 626 industry average. Earlier in 2026, AT&T's postpaid side scored 587, last of three. Same company, same towers, lower price, happier customers.
- **Proof:**
  - J.D. Power 2026 Vol. 2: Cricket (AT&T-owned) and Straight Talk tie for 3rd among value MVNOs; industry average 626: **652 vs 626 avg**. https://www.jdpower.com/business/press-releases/2026-u-s-wireless-carrier-satisfaction-study-volume-2/ (as of 2026-07-30; verified: yes)
  - J.D. Power 2026 Vol. 1: AT&T postpaid 587, last of three; AT&T prepaid 604: **587 / 604**. https://www.jdpower.com/business/press-releases/2026-us-wireless-carrier-satisfaction-study-volume-1 (as of 2026-01; verified: yes) *(The two J.D. Power scores come from different volumes and segments; don't present 652 vs 587 as a head-to-head.)*
- **Concession:** Cricket's base plans sit in the lowest data-priority tier, so on a packed tower AT&T postpaid can be faster. Cricket More reaches the same tier as AT&T Premium/Extra (R3).
- **Personalize:** Show when the address coverage verdict favors AT&T: 'AT&T's network is strongest here. Cricket uses it too.' Needs Cricket in plans.json (see data gap).
- **Placement:** Result card when AT&T network wins at the address; learn.html#cricket
- **Calc:** Cricket 652 - industry average 626 = +26. AT&T prepaid 604 - AT&T postpaid 587 = +17 (same study, Vol. 1).

### T5-ads-and-fees: "You get what you pay for with a big carrier."

- **Who it's true for:** True if you use what the premium funds: stores you actually visit, phone deals you actually take, the top priority tier.
- **Headline:** You're paying for AT&T's ads, stores and invented fees.
- **Body:** AT&T spent roughly $3.1 billion on advertising in 2025. It charges a $4.99-a-line 'Admin & Regulatory' fee that its own fee schedule says is not a government tax. Brands that rent the same networks skip most of that, and their price is the price.
- **Proof:**
  - AT&T advertising expense FY2025 (S&P Global Market Intelligence, via StockAnalysis): **about $3.1B (FY2024 about $2.5B)**. https://stockanalysis.com/quote/bvl/T/financials (as of 2025; verified: **NO**) *(Not yet checked against the 10-K notes. Do not publish until confirmed in the filing.)*
  - AT&T's fee schedule: $4.99/line Admin & Regulatory Cost Recovery Fee from Aug 5, 2026, stated not to be a government-required tax: **$4.99/line/mo**. https://www.att.com/legal/terms.otherWirelessFeeSchedule.html (as of 2026-08; verified: yes) *(data/att_fees.json)*
  - Visible's price includes taxes and fees: **$25/line all-in**. https://www.visible.com/plans (as of 2026-12-07; verified: yes)
- **Concession:** Stores and ads aren't worthless to everyone. If you walk into an AT&T store every few months, you're getting something for the money. See T8 for cheaper brands with stores.
- **Personalize:** Fee line with the visitor's line count: 'AT&T's own fee alone costs you $(lines x 4.99 x 12) a year.'
- **Placement:** 'Why you're overpaying' panel; the Option C teaser under the hero
- **Calc:** Fee per year: 2 lines x $4.99 x 12 = $119.76 (before tax); 4 lines = $239.52.

### T6-breaches: "It's a big, trustworthy company. My data is safe there."

- **Who it's true for:** No carrier is a safe harbor; T-Mobile has a long breach record too. Size is not protection.
- **Headline:** AT&T lost call records for nearly every customer.
- **Body:** In 2024 AT&T said hackers took call and text records from about 109 million accounts, nearly every wireless customer. Months earlier it confirmed data on 73 million current and former accounts, Social Security numbers included, was on the dark web. The FCC fined it $13 million over another breach. Big isn't safe.
- **Proof:**
  - Snowflake breach disclosed July 2024: call and text records of about 109 million customer accounts ('nearly all' wireless customers), May to Oct 2022: **~109M accounts**. https://www.cbsnews.com/news/att-to-pay-13-million-customer-data-breach (as of 2024-07; verified: yes) *(Confirmed in search coverage this session; AT&T 8-K is the primary to cite.)*
  - Data on about 73M current and former accounts (7.6M current, 65.4M former) found on the dark web; included SSNs; data from 2019 or earlier: **73M**. https://abc7.com/data-from-73m-current-former-customers-leaked-on-dark-web-at-t-co/14595893/ (as of 2024-03-30; verified: yes)
  - FCC settlement over a January 2023 vendor breach (about 9M wireless accounts): **$13M**. https://www.bleepingcomputer.com/news/security/atandt-pays-13-million-fcc-settlement-over-2023-data-breach/ (as of 2024-09-17; verified: yes)
  - Class-action settlement for both 2024 breaches: **$177M**. https://abc7.com/post/att-data-breach-177-million-settlement-how-consumers-claim-money/18156733/ (as of 2025; verified: yes) *(Payout status not confirmed)*
  - FCC fine for failing to protect customer location data: **$57M**. https://www.cbsnews.com/news/att-to-pay-13-million-customer-data-breach (as of 2024-04; verified: **NO**) *(Seen only as a side mention in CBS coverage; confirm on fcc.gov before publishing.)*
- **Concession:** Switching carriers won't make your data safe; every big carrier has been breached. The point is narrower: 'big and established' is not a reason to pay more.
- **Personalize:** None by default. Optional line for anyone who was an AT&T wireless customer in 2022: 'Your call records were likely in the 2024 breach.'
- **Placement:** learn.html#trust; M10 myth card; never in the hero
- **Calc:** No arithmetic. Totals: $13M (FCC, 2024) + $177M (class settlement) = $190M in breach settlements, excluding the unconfirmed $57M location fine.

### T7-outage: "AT&T is reliable. It just works."

- **Who it's true for:** Largely true day to day: AT&T tests well (RootMetrics 1H 2026 near-tie for first, 98.3 vs Verizon 98.4; Opensignal Time on Network winner).
- **Headline:** AT&T's 12-hour outage blocked 25,000 911 calls. Apology: $5.
- **Body:** On Feb 22, 2024, a bad network change knocked AT&T out for at least 12 hours. It blocked over 92 million calls, including more than 25,000 to 911. AT&T's apology was a $5 credit. Its 'Guarantee' now pays a day's service only if 8+ towers fail for an hour, and says it is not a warranty.
- **Proof:**
  - FCC report on the Feb 22, 2024 outage: 92M+ calls blocked, 25,000+ 911 attempts blocked, 125M+ devices, at least 12 hours: **92M / 25,000 / 12h**. https://www.fierce-network.com/wireless/fcc-reports-atts-nationwide-outage-february (as of 2024-07; verified: yes)
  - AT&T's automatic credit for the outage (excluded Business, prepaid and Cricket): **$5**. https://www.npr.org/2024/02/26/1233855663/at-t-will-give-5-to-customers-hit-by-cellphone-network-outage (as of 2024-02-26; verified: yes)
  - AT&T Guarantee wireless credit requires 8+ towers out 60+ minutes from one incident; terms say it is not a warranty of service: **8 towers / 60 min**. https://www.att.com/legal/terms.GuaranteeTermsandConditions.html (as of 2026; verified: yes)
  - RootMetrics 1H 2026: AT&T 98.3 vs Verizon 98.4, shared Overall award: **98.3**. https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ (as of 2026; verified: yes)
- **Concession:** One outage doesn't make a network bad; AT&T's network tests well. And Cricket and other AT&T-network brands went down too, with no credit. If AT&T's coverage is why you stay, see T12.
- **Personalize:** None.
- **Placement:** learn.html#trust; under the 'AT&T Guarantee' myth if a visitor cites it
- **Calc:** $5 credit vs a 1-line Value 2.0 bill of $70.83 out the door: 5 / 70.83 = 7% of one month. AT&T called it 'essentially a full day of service'.

### T8-stores: "I need a store I can walk into."

- **Who it's true for:** True for people who need hands-on help with setup, a broken phone or billing. Visible, Mint, US Mobile, Google Fi and Tello have no stores.
- **Headline:** Cheaper brands have stores too. Thousands of them.
- **Body:** Cricket, which AT&T owns, has about 4,400 stores. Metro by T-Mobile has about 5,700. Boost has stores. Consumer Cellular has about 100 of its own. Xfinity and Spectrum sell mobile in their cable stores. If walking in matters, you can still pay less.
- **Proof:**
  - Cricket Wireless US locations (location tracker, not company figure): **4,404**. https://www.scrapehero.com/location-reports/Cricket%20Wireless-USA/ (as of 2026-06-30; verified: **NO**) *(Third-party tracker; April 2026 snapshot said 4,732. Say 'about 4,400'.)*
  - Metro by T-Mobile US locations (location tracker): **5,662**. https://www.scrapehero.com/location-reports/Metro%20by%20T-Mobile-USA/ (as of 2026-07-28; verified: **NO**) *(May 2026 snapshot said 5,987; say 'about 5,700'.)*
  - Boost Mobile has retail stores: **stores**. https://www.boostmobile.com/locations/bd/boost-mobile-ks-kansas-city-7640-state-ave-66112 (as of 2026-12-08; verified: yes) *(data/plan_features.json support field)*
  - Consumer Cellular opened its 100th store; targets 120 by end of 2026: **~100**. https://chainstoreage.com/consumer-cellular-opens-100th-store-more-locations-come (as of 2026; verified: **NO**) *(From search summary; Target in-store support is in doubt in 2026 (Target pulled back on wireless))*
  - Xfinity and Spectrum sell mobile in their own retail stores: **n/a**. general knowledge (as of 2026-12-08; verified: **NO**) *(Not sourced in phase 1; confirm before publishing.)*
- **Concession:** Online-only brands are the cheapest. If you need face-to-face help, pick a store brand and expect to pay a bit more than the cheapest option. That's still usually less than AT&T.
- **Personalize:** Needs-picker chip 'In-store help' filters to plans whose support includes 'stores'. Data gap: plan_features.json support is null for all but Boost.
- **Placement:** Needs picker chip; M7 myth card; T10 for older visitors
- **Calc:** None (counts only).

### T9-support-billing: "AT&T support takes care of me."

- **Who it's true for:** Some AT&T customers get good help, especially in person. The billing side is AT&T's weak spot.
- **Headline:** AT&T's bills confuse customers more than T-Mobile's or Verizon's.
- **Body:** Recon Analytics, from about 1.47 million survey responses, gives AT&T a bill-clarity score of +5.5, behind Verizon's +7.1 and T-Mobile's +17.7. Customers with billing problems are more than twice as likely to plan to leave. Taxes-included brands like Visible and US Mobile have no surprise line items.
- **Proof:**
  - Recon Analytics bill-clarity NPS: AT&T +5.5, Verizon +7.1, T-Mobile +17.7 (Q3 2022 to Q4 2025, about 1.47M responses): **+5.5**. https://www.reconanalytics.com/category/mvnos/ (as of 2025-Q4; verified: **NO**) *(Search excerpt of Recon's MVNO category page only; confirm before publishing.)*
  - Churn intent: 32.5% with billing problems vs 13.2% without: **32.5% vs 13.2%**. https://www.reconanalytics.com/category/mvnos/ (as of 2025-Q4; verified: **NO**) *(Same excerpt)*
  - AT&T expanded its Guarantee in Oct 2026 promising faster support and fewer transfers: **Oct 15, 2026**. https://www.att.com/es-us/sdabout/story/2026/att-expands-americas-best-guarantee.html (as of 2026-10-15; verified: yes)
- **Concession:** If you've built a relationship with an AT&T rep or store, that's worth something. Brands with US-based phone support and stores exist (Consumer Cellular, Cricket), but online-only brands do ask you to use chat.
- **Personalize:** If the visitor's bill is far above AT&T's own price for their lines, add: 'Can't explain the gap? Neither can most AT&T customers.'
- **Placement:** Results, next to the receipt; learn.html#support
- **Calc:** 32.5% / 13.2% = 2.5x churn intent with billing problems.

### T10-older: "I'm older, and AT&T is easy."

- **Who it's true for:** Real for people who rely on a store or a familiar routine. Older customers are much more likely to stay put (YouGov); 43% of Boomers have 10+ years with their carrier (KPMG 2024).
- **Headline:** America's top-rated carrier runs on AT&T's own towers.
- **Body:** Consumer Cellular, popular with people over 50, topped the 2026 ACSI survey at 84; AT&T scored 76. New Consumer Cellular lines use AT&T's network, so your coverage stays put. It has phone support and about 100 stores. Even AT&T's 55+ plan costs about $103 for two lines, out the door.
- **Proof:**
  - ACSI 2026: Consumer Cellular 84 (industry leader) vs AT&T 76: **84 vs 76**. https://theacsi.com/news-and-resources/press-releases/2026/05/19/press-release-telecommunications-cell-phone-and-smartwatch-study-2026/ (as of 2026-05-19; verified: yes)
  - J.D. Power 2026 Vol. 2 postpaid MVNO: Consumer Cellular 721: **721**. https://www.aol.com/articles/america-favorite-cell-carriers-2026-153000750.html (as of 2026-07-30; verified: yes)
  - New Consumer Cellular customers use AT&T's network (some legacy accounts on T-Mobile): **AT&T network**. https://www.atlantanewsfirst.com/2026/02/20/do-they-work-att-verizon-or-t-mobile/ (as of 2026-02-20; verified: yes)
  - Consumer Cellular about 100 own stores; Target support uncertain in 2026: **~100**. https://chainstoreage.com/consumer-cellular-opens-100th-store-more-locations-come (as of 2026; verified: **NO**)
  - AT&T Unlimited 55+: $35/line for 2 lines with AutoPay+paperless, max 2 lines; taxes and fees extra: **$70 + $9.98 fees**. https://about.att.com/story/2025/55-plus.html (as of 2025-06-03; verified: yes) *(R4)*
- **Concession:** If an AT&T store sets up your phones and you'd be lost without that, paying for it is a fair choice. Consumer Cellular prices aren't in our data yet, so we can't promise how much it saves; Visible is $50 for two lines but has no stores.
- **Personalize:** If the visitor ticks 'keep it simple' or 'in-store help': show Consumer Cellular and Cricket first, then the cheapest online option, with a 'have a family member help with the one-time switch' note.
- **Placement:** Needs picker 'Keep it simple' chip; learn.html#older; result note when lines <= 2
- **Calc:** AT&T 55+, 2 lines: $70 + 2 x $4.99 = $79.98 before tax; x 1.2881 (national avg 28.81%) = $103.02. Visible 2 lines: $50 taxes in. Gap $53.02/mo = $636.24/yr.

### T11-inertia: "It works fine. Switching isn't worth the bother."

- **Who it's true for:** True if you're already on a cheap plan. Our tool will say so when nothing beats your bill.
- **Headline:** Most people never check. Most who switch save money.
- **Body:** Only 42% of wireless customers are satisfied with their provider, yet 81% aren't even thinking of switching (Market Force, 2026). Consumer Reports found 56% of recent switchers saved money. A UK study of 60,000 phone users found that staying put cost about £186 a year, even after people were shown a better plan.
- **Proof:**
  - Market Force 2026 Wireless Panel (n=1,647): 42% satisfied overall; 81% not considering switching: **42% / 81%**. https://www.marketforce.com/2026-us-wireless-benchmark-study (as of 2026; verified: yes)
  - Consumer Reports: 56% of recent switchers saved money: **56%**. https://www.consumerreports.org/cell-phone-service-providers/best-cell-phone-companies-is-bigger-better/ (as of 2026; verified: yes) *(Paywalled; figure from search excerpt)*
  - Genakos, Roumanias and Valletti: forgone savings from inertia, about 60,000 UK mobile users: **about £186/yr**. https://cepr.org/voxeu/columns/loss-aversion-and-consumer-inertia-new-evidence-phone-subscriptions (as of 2010-2012 data; verified: yes)
- **Concession:** Switching takes some effort: an account number, a transfer PIN, maybe an unlock. If you'd save only a few dollars, stay. The tool shows the honest number either way.
- **Personalize:** Lead with the visitor's own yearly figure; if it's under $60/yr, say 'Honestly? Stay.'
- **Placement:** First-number card subline; checklist header
- **Calc:** None beyond quoted figures.

### T12-same-towers: "AT&T is the only one that works where I live."

- **Who it's true for:** True in some places: coverage is the top non-price reason people stay (J.D. Power: 39% choose on network quality).
- **Headline:** Love AT&T's coverage? Cricket and Consumer Cellular use the same towers.
- **Body:** If AT&T is the only signal at your house, you don't need AT&T's bill to keep it. Cricket is AT&T's own brand, and new Consumer Cellular lines run on AT&T too. Same towers, lower price. The catch: Cricket's cheaper plans get lower priority when a tower is jammed.
- **Proof:**
  - Cricket is AT&T-owned and runs on AT&T's network; Cricket More gets the same QCI 8 tier as AT&T Premium/Extra, base plans QCI 9: **QCI 8 / 9**. https://www.bestphoneplans.net/news/data-priority (as of 2026-12-08; verified: yes) *(R3)*
  - New Consumer Cellular customers use AT&T's network: **AT&T network**. https://www.atlantanewsfirst.com/2026/02/20/do-they-work-att-verizon-or-t-mobile/ (as of 2026-02-20; verified: yes)
- **Concession:** Visible, Mint and Google Fi are NOT on AT&T's towers. If only AT&T works for you, only AT&T-network brands keep your coverage. Test with a free eSIM trial before switching networks.
- **Personalize:** Trigger when the address coverage verdict says 'AT&T claims more'. Data gap: plans.json excludes AT&T-network MVNOs (Cricket, Consumer Cellular, H2O, Red Pocket), so the site can't price them yet.
- **Placement:** Coverage section and result card when AT&T wins at the address; M1
- **Calc:** None (no Cricket or Consumer Cellular prices in data/plans.json).

---

## 3. Myth-busters (C1 slots M1-M10)

| # | Myth | Truth (max 40 words) | When it IS true | Proof | Flag |
|---|---|---|---|---|---|
| M1 | Cheaper carriers have worse coverage. | Cheaper brands don't build towers; they rent AT&T's, Verizon's or T-Mobile's. If that network covers your address, the brand does too. Test first: Verizon and T-Mobile offer free 30-day eSIM trials. | Indoors at the edge of a network, or where a brand lacks roaming partners. Test at home before porting. | `learn.html#coverage` / https://www.verizon.com/plans/free-trial |  |
| M2 | Cheap plans are slow. | Only on a jammed tower. Measured MVNO speeds run roughly 15-25% below the host network's on average, mostly at peak spots. AT&T's own Value plan drops to the lowest priority tier after 5GB. | Stadiums, festivals, rush-hour downtown. Pick a priority plan (Visible+, US Mobile Premium) if that's you. | `learn.html#deprioritization` / https://www.compareinternet.com/blog/can-you-trust-mvno-internet-and-wireless-providers/ | **UNVERIFIED:** The 15% (Ookla 2025) figure is second-hand and unconfirmed; Tutela's 23% is 2018 data. Publish only as 'roughly', or cite QCI tiers alone. |
| M3 | Switching is a nightmare and I'll lose my number. | Your number is yours by federal rule. Simple ports must finish within one business day, and AT&T can't refuse even if you owe money. Just don't cancel AT&T first; the port does that. | If you cancel AT&T before the port, the number can be lost. | `learn.html#number` / https://www.fcc.gov/guides/portability-keeping-your-phone-number-when-changing-service-providers |  |
| M4 | I'm stuck until my phone is paid off. | You owe that balance either way; leaving makes it due now, not bigger. T-Mobile's Keep & Switch pays back up to $800 a line. Promo credits do stop, so check what's left first. | On a '$0 phone' with years of credits left, leaving can cost hundreds. Do the math. | `learn.html#payoff` / https://www.att.com/support/article/wireless/KM1395721 | Keep & Switch line cap conflicts across T-Mobile pages (4-8 lines); don't quote a cap. |
| M5 | My fiber bundle makes AT&T cheaper. | Usually not. The bundle discount runs about $15-25 a month; moving phones to Visible saves about $20-40. Real exception: AT&T OneConnect with gig fiber at 1-2 lines, or 6-10 lines. | OneConnect $90/$120/$225 taxes-included tiers (R4). | `learn.html#bundle` / docs/research/why-att/R4-segments.md | **UNVERIFIED:** The exact consumer bundle discount after the June 2026 fiber relaunch is UNCONFIRMED (R2). Use the visitor's own bill-vs-price gap instead of a fixed figure where possible. |
| M6 | AT&T's network is the fastest. | Not in crowdsourced tests: T-Mobile won Ookla's best network for H1 2026, and AT&T placed third. AT&T does well in RootMetrics drive tests, near-tied with Verizon. Good, not uniquely fast. | In some places AT&T is fastest; check the coverage map for your address. | `learn.html#speed` / https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ |  |
| M7 | Cheap brands have no stores or support. | Cricket has about 4,400 stores and Metro about 5,700. Consumer Cellular, America's top-rated carrier in the 2026 ACSI survey, has about 100. Online-only brands like Visible are cheapest. You choose. | Visible, Mint, US Mobile, Google Fi and Tello are online-only. | `learn.html#support` / https://www.scrapehero.com/location-reports/Cricket%20Wireless-USA/ | **UNVERIFIED:** Store counts come from third-party location trackers, not the companies. Keep 'about'. |
| M8 | I travel, so I need AT&T. | AT&T's International Day Pass costs $12 a day, capped at $120 a line per bill. Google Fi Unlimited Standard ($50) includes international data. Canada and Mexico on AT&T's plans is a genuine perk. | Frequent Canada/Mexico or Latin America (Premium 2.0) travelers. | `learn.html#international` / https://www.att.com/support/article/wireless/KM1175103 |  |
| M9 | My work discount makes AT&T worth it. | AT&T's employer (Signature) discount applies only to its $90 Premium plan. Premium-data lines on Visible+ Pro or US Mobile cost $44-45, taxes in. Real exception: on-duty first responders who need FirstNet priority. | FirstNet for public-safety users; employer-paid (corporate) lines cost you nothing. | `learn.html#work-discount` / https://www.att.com/signatureprog | AT&T pages conflict on $10/line vs 20% Signature discount (segments.json, medium confidence). |
| M10 | AT&T is a big, safe company. | In 2024 AT&T lost call records for nearly every wireless customer, confirmed a 73-million-account leak, and paid the FCC $13 million over another breach. Its 12-hour outage blocked 25,000 911 calls. Credit: $5. | Every big carrier has been breached; switching doesn't make data safe. It just isn't a reason to pay more. | `learn.html#trust` / https://www.cbsnews.com/news/att-to-pay-13-million-customer-data-breach |  |

The strongest three, in order: **M3** (number: federal rule, no caveats), **M10** (trust: three confirmed breaches and the $5 outage credit), **M6** (speed: AT&T came third in Ookla H1 2026). M2, M5 and M7 lean on unconfirmed or third-party figures. Ship them only with "about" or "roughly" wording, or once the figures are confirmed.

---

## 4. Data gaps for other teams

1. **`plans.json` excludes AT&T-network MVNOs** (Cricket, Consumer Cellular, H2O, Red Pocket's AT&T SIM). T4, T10 and T12 need prices for at least Cricket and Consumer Cellular, because those are the honest "same towers" answers for people who stay for coverage or a store.
2. **`plan_features.json` support is null for every plan except Boost.** The T8 "in-store help" chip can't filter until stores, phone and chat are filled in for Cricket, Metro, Xfinity, Spectrum, T-Mobile and Verizon.
3. **To confirm before publishing:** AT&T's FY2025 ad spend in the 10-K (about $3.1B per S&P), the $57M FCC location-data fine, Recon's bill-clarity scores, the store counts (trackers), whether Consumer Cellular still has Target support, and whether Xfinity and Spectrum stores sell mobile.
