# R4: Segments, discounts, bundles and perks that keep people on AT&T

Checked: 2026-12-08. Researcher: Segments & Discounts.

## How this was researched, and its limits

- Every figure below comes from a web search result extract, quoted with its page name and URL. att.com, about.att.com, t-mobile.com, androidauthority.com, usmobile.com and tmo.report could not be fetched from this container (DNS blocked), so no page was read in full. Figures are what the search engine quoted from those pages.
- The shared web-search budget ran out partway through. **Not researched (gaps):** T-Mobile and Verizon 55+ multi-line prices, Verizon nurse/teacher amounts, T-Mobile employer-discount amounts, the exact AT&T nurse discount, and the new (May 2026) FirstNet plan prices. These are marked UNCONFIRMED.
- Wireless prices reuse `data/plans.json` (checked 2026-12-07). Internet prices reuse `data/isp_plans.json` (checked 2026-12-07) unless a newer AT&T source differs, which is noted.
- **Fees.** AT&T adds an Administrative & Regulatory Cost Recovery Fee of $4.99 a line a month (since 2026-08-05; `data/att_fees.json`, att.com/legal/terms.otherWirelessFeeSchedule.html). T-Mobile adds $5.49 a line (since 2026-10-12; `data/plans.json` notes). Visible and US Mobile prices include taxes and fees. AT&T, T-Mobile, Xfinity and Spectrum totals below **exclude taxes**, so they understate those carriers' cost, which favors staying with AT&T.
- All AT&T prices assume the full $10 AutoPay credit, which now needs a bank account (see section 9).

## Baseline AT&T prices used (with $10 AutoPay + paperless, before fees)

| Plan | 1 line | 2 lines | 4 lines | Source |
|---|---|---|---|---|
| Unlimited Value 2.0 | $50 | $90 | $120 | data/plans.json → att.com/support/article/wireless/000123504/ |
| Unlimited Extra 2.0 | $70 | $120 | $160 | data/plans.json → about.att.com/ecms/dam/snrdocs/pdf/2026/get-more-with-unlimited-your-way.pdf |
| Unlimited Premium 2.0 | $90 | $160 | $200 (some AT&T pages say $220) | data/plans.json (flagged) |

With the $4.99 a line fee: Value $54.99 / $99.98 / $139.96; Extra $74.99 / $129.98 / $179.96; Premium $94.99 / $169.98 / $219.96.

Baseline "leave" options (data/plans.json): Visible $25 / $50 / $100 with taxes included; Visible+ Pro $45 / $90 / $180; US Mobile Unlimited Premium $44 / $88 / $176; T-Mobile Essentials $60 / $90 / $100 plus fees.

The 2.0 plans launched March 13, 2026, replacing Starter SL / Extra EL / Premium PL for new customers. Lines can be mixed and matched across plans. Existing customers can keep their legacy plans. Moving to a 2.0 plan can cost a line activation fee of up to $50 (WhistleOut "AT&T is launching new plans", https://www.whistleout.com/CellPhones/News/att-is-launching-new-plans; Android Authority, https://www.androidauthority.com/new-att-plans-2026-3646525/).

---

## 1. Signature / employer discount (FAN)

**What AT&T offers.** AT&T's own pages disagree on the amount:
- att.com/signatureprog and att.com/wireless/what-is-att-signature-program: "save $10/mo. per line on our best unlimited plan". Another AT&T page says $10 a line for lines 1 to 5 and $5 for lines 6 to 10.
- att.com/plans/unlimited-data-plans/signature: "save 20% per line on our premium unlimited plan". The Microsoft employee page (att.com/signature/employee-discounts/microsoft/) says 20% off monthly service charges, **only with AT&T Premium 2.0**.
- AT&T support pages (att.com/support/article/wireless/KM1377397, KM1386225) say Premium is the only discounted unlimited plan for Signature members. A February 2026 support article mentions a $10 per-line credit on Unlimited Elite (legacy).
- **2025–2026 change:** the discount has narrowed to the top plan only. It used to cover most plans at a percentage (commonly 15–25% by employer). Credits can stop if you change employer or plan. Exact terms depend on the employer agreement. CONFIDENCE: medium (AT&T's pages conflict between $10 and 20%).

**Stay cost (Premium 2.0 with FAN, plus fee):**
- With $10 a line off: $84.99 / $149.98 / $179.96 for 1 / 2 / 4 lines.
- With 20% off: $76.99 / $137.98 / $179.96.
- For comparison, Value 2.0 with no discount: $54.99 / $99.98 / $139.96.

**Best leave:** Visible+ Pro $45 / $90 / $180 or US Mobile Unlimited Premium $44 / $88 / $176, both with taxes included and premium data. Plain Visible is $25 / $50 / $100.

**Verdict:** **Appears to win, doesn't.** A FAN discount only applies to AT&T's most expensive plan, so you save 10–20% off a $90 line. At 1 or 2 lines, a Premium-class MVNO line is still $32–60 a month cheaper. At 4 lines it is about the same ($176–180 vs $179.96 before AT&T taxes). The Signature discount mostly steers people from Value to Premium.

## 2. Military and veterans

**AT&T.** att.com/military/ (search extract, 2026): "save 20% per line with AT&T Premium 2.0", 15% on Extra 2.0, and 10% on Value 2.0. This covers military, veterans, teachers, retired responders and their families. Older third-party pages and a 2018 AT&T release say 25%, which is outdated. AutoPay and paperless are required, and credits start within 3 bills. Support page KM1436361 was updated March 12, 2026.

Fine print from AT&T's fiber bundle pages (att.com/local/bundles/alabama/...): "Customers already receiving 25% off eligible unlimited plans not eligible for 20% discount on AT&T Fiber." Hero discounts and the fiber bundle discount may not stack. UNCONFIRMED for the June 2026 fiber pricing.

**Stay (plus fee):**
- Premium 20%: $76.99 / $137.98 / $179.96.
- Extra 15%: $64.49 / $111.98 / $155.96.
- Value 10%: $49.99 / $90.98 / $127.96.

**Rivals:**
- T-Mobile Experience More with Military Savings: $70 / $100 / $140 with AutoPay ($75 / $110 / $160 regular). Source: magentapulse.t-mobile.com/us/en/customer-support/plans/consumer/phones/experience-more-military-savings-plan (search extract, 2026). With the $5.49 fee: $75.49 / $110.98 / $161.96. Military status must be verified within 45 days, or the price rises by up to $20 a line (t-mobile.com/military-discounts).
- T-Mobile Essentials Military: $45 for 1 line at its 2025 launch (Kiplinger; t-mobile.com/news/offers/essentials-first-responder-essentials-military). Current price UNCONFIRMED.
- Verizon military: a flat account credit of $10 (1 phone), $25 (2–3 phones) or $20 (4+ phones) on Unlimited plans. Source: Operation Military Kids 2026, third-party, medium confidence. Verizon's 2023 release said "up to $25 a month".
- Visible: $25 / $50 / $100, no ID needed.

**Verdict:** **Appears to win, doesn't.** The military discount brings AT&T Premium close to T-Mobile's military Experience More (1 line: $76.99 vs $75.49; 2 lines: $137.98 vs $110.98; 4 lines: $179.96 vs $161.96). T-Mobile is cheaper at 2 and 4 lines. Visible beats both by $50–80 a month at 4 lines. AT&T Value with the 10% military discount ($49.99 for 1 line) is AT&T's best military deal, but it is still double Visible.

## 3. First responders (FirstNet)

**AT&T.** An AT&T FirstNet pricing sheet dated August 2026 (search extract) gives FirstNet Mobile-Unlimited at **$47.99 a month** with unlimited talk, text, data and hotspot, and an early termination fee of up to $750 for some customers. Third-party listings say $42.99 (older). tmo.report (May 2026, https://tmo.report/2026/05/att-is-refreshing-their-firstnet-plans/) reported new FirstNet plans going live May 28, 2026, priced slightly higher but cheaper in family plans. Its prices came from a leaked image and are UNCONFIRMED. Family members of first responders get up to 25% off consumer plans (att.com/offers/firstresponders.html). Retired responders get the 20/15/10% hero discount.

**Rivals:**
- Verizon: "$25/line starting at" with 4 lines on Unlimited Welcome (verizon.com/first-responders), a headline price for 4 lines.
- T-Mobile Essentials First Responder: $45 for 1 line at its 2025 launch. Current price UNCONFIRMED. T-Mobile first-responder page: 3 lines $230, 4 lines $280, 5 lines $330 (plan unnamed, before AutoPay).
- Neither offers what FirstNet has: Band 14 and priority/preemption on a dedicated public-safety core.

**Verdict:** **Genuine AT&T win, for on-duty responders whose agency relies on FirstNet.** At about $48 a line, FirstNet includes priority and preemption that no MVNO sells. Verizon Frontline is the only like-for-like competitor and is mostly agency-paid. For the responder's *family lines*, AT&T's advantage disappears. Visible at $25 a line beats the family discount.

## 4. Teachers and nurses

**AT&T.** Teachers are in the hero program at 20% / 15% / 10% (Premium / Extra / Value 2.0), per att.com/military/. A separate healthcare offer covers nurses, physicians, PA-Cs and their families (att.com/offers/discount-program/appreciation/), but no current percentage was confirmed. Android Authority once reported "25% off" for nurses, doctors and teachers (an older offer). UNCONFIRMED.

**Stay:** same as military: $76.99 / $137.98 / $179.96 on Premium, or $49.99 / $90.98 / $127.96 on Value.

**Rivals:** Verizon has teacher and nurse discounts, but no current dollar amount was confirmed (one aggregator says $5 a month for nurses; low confidence). Visible: $25 / $50 / $100.

**Verdict:** **Appears to win, doesn't.** Same math as military. The discount narrows the gap but does not close it.

## 5. 55+

**AT&T.** The Unlimited 55+ plan costs $40 for 1 line or $35 a line for 2 lines ($70), with AutoPay and paperless, taxes and fees extra. It allows a maximum of 2 lines. Sources: AT&T release, June 3, 2025 (https://about.att.com/story/2025/55-plus.html), and att.com/plans/unlimited-data-plans/55-plus-discount. It was nationwide from June 2025, replacing a Florida-only plan, although the Florida terms page (att.com/legal/terms.service_unlimitedFL55.html) is still live. AT&T also lists AARP discounts (att.com/offers/discount-program/aarp/).

**Stay:** $44.99 (1 line) / $79.98 (2 lines), fee included.

**Rivals:**
- T-Mobile Essentials Choice 55 2.0: $50 regular for 1 line. One source gives $70 for 2 lines, with AutoPay taking $5 a line off. Taxes and fees are extra. (Kiplinger, https://www.kiplinger.com/personal-finance/gadgets/t-mobile-discounts-55-military-veterans-first-responders; seniorliving.org.) Medium confidence.
- T-Mobile Experience Beyond with 55+ Savings: $90 for 1 line.
- Visible: $25 / $50 with taxes included. US Mobile Starter: $25 / $50.

**Verdict:** **Appears to win, doesn't (against MVNOs).** AT&T 55+ is a fair deal next to big-carrier prices: it beats T-Mobile 55 slightly at 1 line and roughly matches it at 2. But Visible or US Mobile saves a 2-line senior couple about $30 a month ($79.98 vs $50, about $360 a year). Seniors who value in-store help may reasonably stay.

## 6. AT&T Fiber + wireless bundle

**What AT&T offers (since June 7, 2026).** AT&T release, June 3, 2026 (https://about.att.com/story/2026/new-att-fiber-plans.html), with PhoneArena and Android Authority coverage:

| Fiber tier | Alone | With AT&T postpaid wireless | Bundle saving |
|---|---|---|---|
| 300 Mbps | $50 | $35 | $15 |
| 500 Mbps | $65 | $50 | $15 |
| 1 Gig | $80 | $60 | $20 |
| 5 Gig | $125 | $100 | $25 |

Prices include the $10 internet AutoPay credit. AT&T's "$420 a year" claim assumes 5 Gig ($25) plus the $10 AutoPay credit. The earlier offer was "20% off the monthly recurring charge for AT&T Fiber (300M or higher)" with an eligible unlimited plan. Name and service address must match, one discount per account, and it starts within 2–3 bills (att.com/local/bundles/...). Bundled customers also get Internet Backup free. Quantum Fiber customers get a $20 credit on wireless (att.com/support/article/my-account/000118234/).

**Data note for the owner:** `data/isp_plans.json` lists AT&T Fiber 300 at $35 labeled "new-customer price 12 mo". Under the June 2026 lineup, $35 is the **with-wireless** price, and standalone is $50. Someone who leaves AT&T wireless pays $50. Same for 1 Gig: $60 bundled vs $80 alone. Not edited here (outside scope).

**AT&T OneConnect (March 31, 2026).** One subscription for 1 Gig fiber plus phone lines, with **taxes and fees included** and AutoPay required. Bring-your-own eSIM phones only, at eligible fiber addresses, for new customers. Individual (1 line) $90; Duo (2 lines) $120; Family (up to 10 lines) $225. Sources: Android Authority https://www.androidauthority.com/att-oneconnect-plan-3653551/; AT&T support att.com/support/article/my-account/000120187/; AOL/Android Central.

**Rival bundles:**
- Verizon Fios 300: $40, or $30 with a Verizon mobile plan. Verizon 5G Home: $60, or $35 with mobile (data/isp_plans.json → verizon.com).
- T-Mobile 5G Home Internet Rely: $50, or $35 with a voice line. Amplified: $60 / $45 (data/isp_plans.json).
- Xfinity 300 Mbps: $55 with a 5-year price guarantee (data/isp_plans.json). Xfinity Mobile Select is $30 a line and needs Xfinity Internet (data/plans.json). Promo: 1 free Mobile Select line for 12 months for new mobile customers on 300 Mbps or more; listings give end dates up to Dec 31, 2026 (xfinity.com/learn/deals/featured-deals; search extract).
- Spectrum Internet Advantage: $30 for the first year, then $50 (data/isp_plans.json). Spectrum Mobile Unlimited is $30 a line and needs internet (data/plans.json). Promo: 1 Unlimited line free for 1 year with new internet, one per account (third-party listings; Spectrum's own terms not read).

**Household math (monthly, AT&T excludes taxes):**

Mid-tier: AT&T Value 2.0 + Fiber 300 bundled ($35) vs leave options.

| Lines | Stay: Value 2.0 + Fiber 300 ($35) | Leave A: AT&T Fiber 300 alone ($50) + Visible | Leave B: T-Mobile Essentials + 5G Home Rely ($35) | Leave C: Xfinity 300 + Mobile Select (yr 1 with free line) | Leave D: Spectrum Advantage + Mobile (after yr 1) |
|---|---|---|---|---|---|
| 1 | $89.99 | **$75.00** | $100.49 | $85 ($55) | $80 |
| 2 | $134.98 | **$100.00** | $135.98 | $115 ($85) | $110 |
| 4 | $174.96 | **$150.00** | $156.96 | $175 ($145) | $170 |

Gig-tier: AT&T Extra 2.0 + 1 Gig bundled ($60) vs OneConnect and leave.

| Lines | Extra 2.0 + 1 Gig ($60) | OneConnect (taxes incl.) | AT&T 1 Gig alone ($80) + Visible | AT&T 1 Gig alone + Visible+ Pro |
|---|---|---|---|---|
| 1 | $134.99 | **$90** | $105 | $125 |
| 2 | $189.98 | **$120** | $130 | $170 |
| 4 | $239.96 | $225 | **$180** | $260 |
| 8 | n/a | **$225** | $280 | n/a |

**Verdict:**
- The ordinary bundle **appears to win, doesn't**. The bundle discount is $15–25 a month, but leaving AT&T wireless for Visible saves more ($20–40 a month at 1–4 lines). The best "leave" is often to keep AT&T Fiber and move only the phones.
- **OneConnect truly wins** for 1–2 line households that want gig fiber: $90 vs $105, and $120 vs $130, with taxes included on both sides. It also wins for big families of 6 to 10 lines. At 4 lines with no need for a gig, gig fiber plus Visible is cheaper. OneConnect is limited to new customers, BYOD eSIM phones and fiber addresses.

## 7. Perks: streaming, ActiveArmor, international, hotspot

- **Streaming:** no 2026 source shows any streaming service included with AT&T 2.0 plans. AT&T dropped HBO Max from its top plan in 2022 (TechCrunch, https://techcrunch.com/2022/06/08/att-killed-off-the-hbo-max-bundle-in-its-highest-priced-unlimited-wireless-plan). Build-A-Plan (May 2026, $15–$70 a line) deliberately leaves perks out (PhoneArena, https://www.phonearena.com/news/at-t-buildaplan_id180523). Value: **$0**. If someone wants Max: HBO Max Basic with Ads costs $10.99 a month (price since Oct 21, 2025; MacRumors https://www.macrumors.com/2025/10/21/hbo-max-gets-another-price-increase/; dealnews Nov 2026).
- **ActiveArmor:** basic call and spam blocking is free on all plans and included on every Build-A-Plan tier. ActiveArmor Advanced (identity monitoring, VPN, up to $1M fraud reimbursement) rose from $3.99 to **$7 a line a month** on Feb 18, 2026 (att.com/support/article/wireless/000116671). Value: $0 for the free tier (rivals offer free spam blocking too); Advanced is an extra cost, not a perk.
- **International:**
  - Premium 2.0 includes talk, text and data in 20 Latin American countries plus Canada and Mexico. Value and Extra 2.0 include the US, Canada and Mexico (Android Authority / AT&T support 000123504).
  - Elsewhere, International Day Pass costs **$12 a day** for the first line and $6 a day for each additional line, capped at 10 daily fees a line per bill ($120). Cruises cost $20 a day (att.com/support/article/wireless/KM1175103, updated March 2, 2026).
  - For a 10-day Europe trip, AT&T costs $120 a line, while Google Fi Unlimited Standard ($50) includes international data (data/plans.json). A travel eSIM is typically far less (not priced here).
- **Hotspot:** Value 2.0 has 3 GB, Extra 2.0 has 50 GB and Premium 2.0 has 100 GB. Premium also gives 50% off one watch or tablet line per phone line. Alternatives: US Mobile Unlimited Premium ($44, with priority data and hotspot) or Google Fi Unlimited Standard ($50, 25 GB hotspot).
- **Bottom line on perks:** Premium 2.0 costs $40 more a month than Value at 1 line. The extras are worth that only to heavy hotspot users or frequent Latin America travelers. For everyone else, the perks are worth well under $10 a month.

## 8. Business lines, big families and kids or seniors on a parent's plan

- **Corporate-liable lines** (the employer pays): staying costs you nothing. These are not a reason to keep your *personal* lines at AT&T, and you cannot port a corporate-liable number without the employer releasing it. Business bundle: AT&T Business offers a $40 a month fiber bundle discount, plus $50 a month off fiber with eligible business unlimited wireless, ending 12/31/26 (business.att.com/modals/save-65-mo; search extract). Small businesses on AT&T Business Fiber may genuinely win; not modeled here.
- **Big families (5 lines and up):**
  - At 5 lines: AT&T Value 2.0 costs $150 plus $24.95 in fees, or $174.95. Visible costs $125, and T-Mobile Essentials costs $125 plus $27.45 in fees, or $152.45.
  - At 6–10 lines with fiber, OneConnect ($225, taxes included, up to 10 lines) beats every leave option in this file. Visible alone for 8 lines is $200, before adding internet.
- **Kids and seniors on a parent's plan:** at 4+ lines, an extra AT&T Value line costs about $30 plus a $4.99 fee, or about $34.99. A Visible or US Mobile line costs $25 with taxes included. AT&T's mix-and-match lets a kid sit on Value while a parent has Premium. Visible lines are separate accounts, so check whether the payer can manage them together (not researched).

## 9. AutoPay discount changes

- **April 24, 2025:** with a debit card, the AutoPay credit fell from $10 to $5 a line. With most credit cards, the $5 credit ended ($0). Bank account (ACH) payments keep $10. Sources: Droid Life, April 10, 2025 (https://www.droid-life.com/2025/04/10/att-drops-autopay-discount-from-10-to-5-with-debit-cards/); Kiplinger; PhoneArena.
- The AT&T Points Plus Card from Citi is the only credit card that still gets a discount: $10 per the AT&T page updated April 10, 2026 (att.com/support/article/my-account/000095109). Another notice says the Citi-card discount changed February 12, 2026, so treat it as UNCONFIRMED.
- The credit card cut started in 2023 (effective October 2, 2023, from $10 to $5).
- **Effect:** every advertised AT&T price assumes ACH. A 4-line family paying by credit card pays **$40 a month more** than the advertised price ($20 more by debit card). On Value 2.0 4 lines, that means $179.96 rather than $139.96 before taxes. Visible and US Mobile have no AutoPay pricing; their price is the price. T-Mobile's $5 AutoPay credit needs a bank account or debit card (Iowa DAS T-Mobile document).

## Summary scorecard

| Segment | AT&T truly wins? | Why |
|---|---|---|
| FirstNet (on-duty responders) | **Yes** | Priority and preemption on Band 14 are not sold by MVNOs; about $48 a line |
| OneConnect (1–2 lines + gig fiber, or 6–10 lines) | **Yes** | $90 / $120 / $225 with taxes included beats gig fiber plus Visible |
| Fiber bundle (regular) | Appears only | $15–25 bundle saving is smaller than the $20–40 saved by moving phones to Visible |
| Signature / FAN | Appears only | Applies only to Premium; MVNO premium lines still cheaper at 1–2 lines, equal at 4 |
| Military / teacher / nurse | Appears only | T-Mobile military is cheaper at 2–4 lines; Visible about half the price |
| 55+ | Appears only (vs MVNOs) | $79.98 for 2 lines vs $50 on Visible |
| Perks | No | No streaming; ActiveArmor Advanced costs $7; Day Pass $12 a day |
| Business / corporate-liable | Neutral | Employer pays; not a reason to keep personal lines |
