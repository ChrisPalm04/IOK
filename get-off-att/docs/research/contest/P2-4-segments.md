# P2-4: Discounts & bundles counter-arguments (segments cluster)

Checked: 2026-12-08. Built on R4 (segments), `data/segments.json`, R1 (convergence as AT&T's churn strategy), R2 (bundle lock) and C1 (myth slots M5/M9, wizard). Machine-readable twin: `P2-4-segments.json`.

**Bottom line, said plainly:** AT&T genuinely wins in two places only. (1) On-duty first responders who need FirstNet priority and preemption: keep that line. (2) AT&T OneConnect for eligible new customers wanting gig fiber at 1-2 lines or 6-10 lines. Everywhere else in this cluster (employer, military, teacher, 55+, fiber bundle, perks, family plan), the discount narrows the gap but doesn't close it. Saying so is the credibility we spend on the rest.

**Method.** One web search (2026-12-08) re-confirmed AT&T's June 2026 fiber prices. Everything else reuses R4 and the site's data files. AT&T totals exclude taxes while Visible/US Mobile include them, so every gap below understates the saving. All AT&T prices assume the full $10 ACH AutoPay credit.

## 1. Claim cards

| # | id | Reason | Headline | AT&T wins? |
|---|---|---|---|---|
| 1 | employer-fan | "I get an employer (Signature/FAN) discount." | Your work discount only covers AT&T's most expensive plan. | Ties at 4 Premium lines |
| 2 | military-veteran | "I get the military/veteran discount." | Thank you for your service. AT&T's discount still costs you more. | Ties at 1 Premium line |
| 3 | teacher-nurse | "I'm a teacher / nurse and get a discount." | Teacher discount: same 10-20% as military, same math. | No |
| 4 | 55-plus | "I'm on AT&T's 55+ plan; it's cheap." | AT&T 55+ is a fair big-carrier price. Visible is half. | Only vs T-Mobile 55 |
| 5 | firstnet-on-duty | "I'm a first responder on FirstNet." | Keep your FirstNet line. Move everyone else's. | **Yes** |
| 6 | firstnet-family | "My spouse is a first responder, so our family plan is discounted." | The family discount is 25% off a price that's still higher. | No |
| 7 | fiber-bundle | "My internet bundle saves me money." | Keep AT&T Fiber. Move the phones. You still come out ahead. | No |
| 8 | oneconnect | "AT&T OneConnect gives me fiber and phones for one price." | OneConnect is a real deal for some. Check your line count. | **Yes, for some** |
| 9 | perks | "The perks: streaming, ActiveArmor, international, hotspot." | AT&T's 2.0 plans include no streaming. The perks are thin. | No |
| 10 | family-plan | "Our family plan is cheap per line." | AT&T's family price per line is still above Visible's single-line price. | No |
| 11 | autopay | "I get AT&T's AutoPay discount." | Pay by card? You don't get AT&T's advertised price. | No |

### 1. employer-fan

- **Reason:** "I get an employer (Signature/FAN) discount."
- **Who it's true for:** People whose employer agreement still covers a plan they'd buy anyway, and AT&T Premium 2.0 users at 4+ lines, where the discounted price ties premium-data rivals before AT&T's taxes.
- **Headline:** Your work discount only covers AT&T's most expensive plan.
- **Body:** AT&T now applies Signature discounts to Unlimited Premium 2.0 only. Even at 20% off, one Premium line costs $76.99 with AT&T's fee. US Mobile Unlimited Premium is $44 and Visible+ Pro is $45, taxes in. The discount mostly nudges people up from Value to Premium.
- **Concession:** At 4 lines on Premium, AT&T with FAN ($179.96 before taxes) is about even with US Mobile Premium ($176) and Visible+ Pro ($180). If you need Premium's 100 GB hotspot or Latin America roaming and have 4 lines, the gap is small.
- **Personalize:** Shown when the discount step = employer. Uses the user's line count; compares discounted Premium against Premium-class rivals and also shows undiscounted Value 2.0 to make the 'steering' point.
- **Placement:** Result page, myth slot M9 (FAQ under results) and inline under the top card when disc includes employer; long version at learn.html#employer-discount.
- **Calc:** `fan(n) = P[n] - max(0.20*P[n], 10*min(n,5) + 5*max(0,n-5)); att_fan = fan(n) + 4.99*n; gap = att_fan - min(USM_Premium[n], VisiblePlusPro[n]). n=1: 76.99-44 = $32.99/mo; n=2: 137.98-88 = $49.98; n=4: 179.96-176 = $3.96 (before AT&T taxes).`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | Signature/FAN discount applies only to Premium 2.0; AT&T pages conflict between $10/line and 20% | $10/line (lines 1-5) or 20% off | https://www.att.com/signatureprog ; https://www.att.com/signature/employee-discounts/microsoft/ ; https://www.att.com/support/article/wireless/KM1377397 | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container); amount conflicting, confidence medium |
  | Premium 2.0 price with $10 AutoPay | $90 / $160 / $200 (1/2/4 lines) | https://www.att.com/support/article/wireless/000123504/ | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts (4-line price flagged: some AT&T pages say $220) |
  | AT&T Administrative & Regulatory Cost Recovery Fee | $4.99 a line a month since 2026-08-05 | https://www.att.com/legal/terms.otherWirelessFeeSchedule.html | 2026-12-07 | yes: data/att_fees.json |
  | Premium-data rivals, taxes included | US Mobile Unlimited Premium $44/$88/$176; Visible+ Pro $45/$90/$180 | https://www.usmobile.com/blog/best-cell-phone-plans-december-2026/ ; https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 2. military-veteran

- **Reason:** "I get the military/veteran discount."
- **Who it's true for:** Nobody on price at 1-4 lines in this comparison. Closest call: a single line on Premium 2.0 vs T-Mobile's military plan ($1.50 apart).
- **Headline:** Thank you for your service. AT&T's discount still costs you more.
- **Body:** AT&T takes 10% off Value, 15% off Extra and 20% off Premium. Its cheapest military price is $49.99 for one line with the fee. Visible is $25, taxes in, no ID needed. T-Mobile's military plan beats AT&T Premium by $27 a month at 2 lines.
- **Concession:** AT&T Premium with 20% off ($76.99) and T-Mobile military Experience More ($75.49 with fee) are within $1.50 at one line. If you want a big-three postpaid plan with Premium-level hotspot, it's a coin toss there.
- **Personalize:** Shown when disc includes military. Shows the user's AT&T plan with the hero %, T-Mobile military rows (lines 1, 2, 4 only; 3 and 5 not confirmed) and Visible.
- **Placement:** Result page M9 slot; inline note on the top card when disc=military; learn.html#military-discount.
- **Calc:** `hero(plan,n) = t[plan][n]*(1-pct[plan]) + 4.99*n, pct = {Value:0.10, Extra:0.15, Premium:0.20}. Value n=1: 45+4.99 = 49.99 vs Visible 25 -> $24.99/mo. Premium n=2: 128+9.98 = 137.98 vs T-Mobile 100+10.98 = 110.98 -> $27.00/mo.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | AT&T hero discount on 2.0 plans (military, veterans, teachers, retired responders) | 20% Premium / 15% Extra / 10% Value | https://www.att.com/military/ | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container); older 25% figures are outdated |
  | T-Mobile Experience More with Military Savings, AutoPay, before $5.49/line fee | $70 / $100 / $140 (1/2/4 lines) | https://magentapulse.t-mobile.com/us/en/customer-support/plans/consumer/phones/experience-more-military-savings-plan | 2026-12-08 | yes: T-Mobile support page via search extract; verification needed within 45 days |
  | Visible price, taxes included | $25 / $50 / $100 | https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 3. teacher-nurse

- **Reason:** "I'm a teacher / nurse and get a discount."
- **Who it's true for:** Not confirmed for anyone. The nurse discount percentage is unverified, so the site should not claim a dollar figure for nurses.
- **Headline:** Teacher discount: same 10-20% as military, same math.
- **Body:** Teachers get AT&T's hero discount: 10% off Value 2.0. That makes one line $49.99 with AT&T's fee, and four lines $127.96. Visible is $25 and $100, taxes included. The discount narrows the gap; it doesn't close it. Nurses: AT&T's current amount isn't confirmed, so check your bill line.
- **Concession:** If your actual nurse discount is larger than 10% and you're on Premium, re-run with your real bill. We compare against what you pay, so your discount is already counted.
- **Personalize:** Shown when disc=employer or military and user later picks 'teacher/nurse' sub-label (optional chip). Uses Value hero price.
- **Placement:** learn.html#teacher-nurse-discount; M9 FAQ list item.
- **Calc:** `Same as military-veteran. Value n=4: 108+19.96 = 127.96 vs Visible 100 -> $27.96/mo, $335.52/yr.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | Teachers are in AT&T's hero program | 20% / 15% / 10% (Premium / Extra / Value 2.0) | https://www.att.com/military/ | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) |
  | Nurse/healthcare discount amount | UNCONFIRMED (older reports say 25%) | https://www.att.com/offers/discount-program/appreciation/ | 2026-12-08 | NO: Not found in research; do not show a number |

### 4. 55-plus

- **Reason:** "I'm on AT&T's 55+ plan; it's cheap."
- **Who it's true for:** Seniors who value in-store help, or compared only against T-Mobile 55 (AT&T is slightly cheaper at 1 line, about equal at 2).
- **Headline:** AT&T 55+ is a fair big-carrier price. Visible is half.
- **Body:** AT&T Unlimited 55+ is $40 for one line or $70 for two, plus $4.99 a line in AT&T fees and taxes. That's $79.98 for a couple before taxes. Visible is $50 for two, taxes included, no age check. That's about $360 a year back.
- **Concession:** Against T-Mobile's 55+ plan, AT&T 55+ is competitive. If you want a store you can walk into, staying is reasonable. The 55+ plan also has no 3rd line, so a household with a grandchild can't use it.
- **Personalize:** Shown when disc includes 55+. If lines > 2, say AT&T 55+ doesn't apply and fall back to Value 2.0.
- **Placement:** Top-card inline note when disc=55+; M9 slot; learn.html#55-plus.
- **Calc:** `att55(n) = [40,70][n-1] + 4.99*n for n<=2. n=2: 79.98 - 50 = $29.98/mo = $359.76/yr (before AT&T taxes, which widen it).`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | AT&T Unlimited 55+ price, max 2 lines, AutoPay + paperless | $40 (1 line) / $70 (2 lines) | https://about.att.com/story/2025/55-plus.html | 2026-12-08 | yes: AT&T press release via search extract (June 3, 2025) |
  | Visible price, taxes included | $25 / $50 | https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |
  | T-Mobile Essentials Choice 55 2.0 | $50 regular, 1 line; about $70 for 2 lines | https://www.kiplinger.com/personal-finance/gadgets/t-mobile-discounts-55-military-veterans-first-responders | 2026-12-08 | NO: Third-party, medium confidence |

### 5. firstnet-on-duty

- **Reason:** "I'm a first responder on FirstNet."
- **Who it's true for:** On-duty police, fire, EMS and other public-safety users whose agency relies on FirstNet priority and preemption (Band 14 and a dedicated core). AT&T genuinely wins here.
- **Headline:** Keep your FirstNet line. Move everyone else's.
- **Body:** FirstNet gives priority and preemption that no cheap carrier sells. Keep it. But your family's lines don't get that priority. They get up to 25% off regular AT&T plans, which still costs more than Visible at $25 a line, taxes in. Move those lines and keep yours.
- **Concession:** Plainly: for on-duty responders who need FirstNet, AT&T is the right carrier. Verizon Frontline is the only like-for-like rival and is mostly agency-paid. We will not tell you to give up priority service to save $20.
- **Personalize:** Shown when disc includes first responder. Result toggle 'One of my lines is FirstNet' defaults ON; the comparison then keeps 1 line at AT&T and only prices the other lines.
- **Placement:** Top card replaced by a 'Keep your FirstNet line' card when disc=first responder; switch checklist adds 'Don't port the FirstNet number'.
- **Calc:** `keep = 47.99 (est., FirstNet fees unconfirmed); family_att(k) = V[k]*0.75 + 4.99*k (up to 25%, most AT&T-favorable); family_leave(k) = Visible[k]. k=3: 78.75+14.97 = 93.72 vs 75 -> $18.72/mo.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | FirstNet Mobile-Unlimited price | About $47.99 a month | https://tmo.report/2026/05/att-is-refreshing-their-firstnet-plans/ (FirstNet pricing sheet Aug 2026 seen only as a search extract) | 2026-12-08 | NO: AT&T FirstNet pricing sheet (Aug 2026) seen only as a search extract; new May 2026 lineup prices UNCONFIRMED |
  | Family members of first responders | Up to 25% off consumer plans | https://www.att.com/offers/firstresponders.html | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) |
  | Visible price, taxes included | $25 a line | https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 6. firstnet-family

- **Reason:** "My spouse is a first responder, so our family plan is discounted."
- **Who it's true for:** Nobody on price for family lines alone; the reason to stay is the responder's own FirstNet line, not the family discount.
- **Headline:** The family discount is 25% off a price that's still higher.
- **Body:** Family members of responders get up to 25% off AT&T consumer plans. On Value 2.0, two family lines come to $77.48 with AT&T's fee, before taxes. Visible is $50 for two, taxes in. The responder can keep FirstNet; the family lines can leave without touching it.
- **Concession:** Retired responders get the 10-20% hero discount instead; same math, same verdict. If the family lines share an account structure with the FirstNet line, moving them may need an account split (not researched).
- **Personalize:** Shown with firstnet-on-duty when lines > 1.
- **Placement:** Inside the 'Keep your FirstNet line' card as the second half; learn.html#firstnet.
- **Calc:** `V[2]*0.75 + 2*4.99 = 67.50+9.98 = 77.48 vs Visible 50 -> $27.48/mo.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | Family members of first responders | Up to 25% off consumer plans | https://www.att.com/offers/firstresponders.html | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) |
  | Value 2.0 price | $50 / $90 / $105 / $120 (1-4 lines) | https://www.att.com/support/article/wireless/000123504/ | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 7. fiber-bundle

- **Reason:** "My internet bundle saves me money."
- **Who it's true for:** Households on AT&T Fiber 5 Gig with one Value line ($4.99/mo apart before taxes), and anyone whose discounted AT&T bill is already under the leave price we show.
- **Headline:** Keep AT&T Fiber. Move the phones. You still come out ahead.
- **Body:** AT&T's bundle knocks $15-25 a month off fiber. Moving phones saves more. Fiber 300 plus two Value lines is $134.98 before taxes. Keep Fiber 300 alone at $50, add two Visible lines at $50: $100, taxes in on the phones. You keep the fiber you like.
- **Concession:** The bundle saving is real money: $180-300 a year. On 5 Gig with a single Value line, splitting saves only $4.99 a month before taxes. And AT&T Fiber is well rated (ACSI #1 fiber four years running), so keeping it is a good call.
- **Personalize:** Shown when disc includes AT&T Fiber/Internet bundle, or service = both and disc = not sure. Uses the user's tier (from speed answer; default 300) and line count; shows the split-bundle table.
- **Placement:** C1 myth slot M5 on the result, plus the split-the-bundle comparison block directly under the top card.
- **Calc:** `stay = att_wireless(n) + fiber_bundled(tier); split = fiber_alone(tier) + best_mvno(n); saving = stay - split. 300/Value: n=1 $14.99, n=2 $34.98, n=4 $24.96 a month.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | AT&T Fiber prices since 2026-06-07: alone / with AT&T postpaid wireless | 300: $50/$35; 500: $65/$50; 1 Gig: $80/$60; 5 Gig: $125/$100 | https://about.att.com/story/2026/new-att-fiber-plans.html | 2026-12-08 | yes: AT&T release (2026-06-03) via search extract, confirmed again 2026-12-08 with PhoneArena and Android Authority coverage |
  | Bundle discount is lost if one service is cancelled | Price 'will revert to the regular rate' | https://www.att.com/partner/nexodus/ | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) (pre-June 2026 wording) |
  | Value 2.0 2 lines + fee | $90 + $9.98 | https://www.att.com/support/article/wireless/000123504/ | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |
  | AT&T's fiber ARPU fell about 4% year over year in Q3 2026, linked partly to convergence discounts | -4% | https://www.mazvantage.com/research/at-t-q3-2026-earnings-call-record-fiber-adds-falling-fiber-arpu-and-rising-leverage | 2026-12-08 | yes: Analyst write-up of AT&T Q3 2026 call (R1) |

### 8. oneconnect

- **Reason:** "AT&T OneConnect gives me fiber and phones for one price."
- **Who it's true for:** New AT&T customers at fiber addresses with eSIM phones who want gig speed: 1-2 lines, or 6-10 lines. AT&T genuinely wins there.
- **Headline:** OneConnect is a real deal for some. Check your line count.
- **Body:** OneConnect is $90 for one line, $120 for two, $225 for up to ten, with gig fiber, taxes included. That beats our leave options at 1-2 and 6-10 lines. At 4 lines, AT&T 1 Gig alone plus Visible is $180. If 300 Mbps is enough, Fiber 300 plus Visible is cheaper still.
- **Concession:** Plainly: if you qualify and have 1-2 or 6-10 lines and want gig fiber, OneConnect beats anything we compare. Most people reading this are existing AT&T customers, and OneConnect is for new customers, so check eligibility before planning on it.
- **Personalize:** Shown when disc includes bundle and (lines <= 2 or lines >= 6). The card says 'OneConnect may beat leaving' rather than hiding it.
- **Placement:** Inside the split-the-bundle block as a fourth row ('AT&T OneConnect, if eligible').
- **Calc:** `oc(n) = 90 if n=1; 120 if n=2; 225 if 3<=n<=10. leave_gig(n) = 80 + Visible[n]. n=1: 90 vs 105; n=2: 120 vs 130; n=4: 225 vs 180; n=8: 225 vs 280.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | OneConnect prices, taxes and fees included, new customers, BYOD eSIM | $90 / $120 / $225 (1 / 2 / up to 10 lines) | https://www.androidauthority.com/att-oneconnect-plan-3653551/ ; https://www.att.com/support/article/my-account/000120187/ | 2026-12-08 | yes: Android Authority + AT&T support page via search extract; confidence medium |
  | AT&T 1 Gig standalone | $80 | https://about.att.com/story/2026/new-att-fiber-plans.html | 2026-12-08 | yes: AT&T release via search extract |
  | Visible price, taxes included | $25 a line | https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 9. perks

- **Reason:** "The perks: streaming, ActiveArmor, international, hotspot."
- **Who it's true for:** Heavy hotspot users (Premium's 100 GB) and frequent travelers to the 20 Latin American countries Premium covers.
- **Headline:** AT&T's 2.0 plans include no streaming. The perks are thin.
- **Body:** No streaming comes with AT&T's 2.0 plans; HBO Max left in 2022. Basic spam blocking is free everywhere. ActiveArmor Advanced costs $7 a line. Overseas, Day Pass is $12 a day. Premium costs $40 more than Value at one line. Buy HBO Max yourself for $10.99 and still save.
- **Concession:** If you use 50-100 GB of hotspot a month or roam in Latin America, Premium 2.0's extras have real value. US Mobile Unlimited Premium ($44) and Google Fi Unlimited Standard ($50) cover much of that for less.
- **Personalize:** Shown when the user's AT&T plan is Premium (or the bill matches Premium pricing) or the needs picker has 'international' or 'hotspot'.
- **Placement:** 'What's the catch?' panel and needs-picker chips (international, hotspot); learn.html#perks.
- **Calc:** `perk_premium(n) = P[n] - V[n] (n=1: $40). trip_cost = 12*min(days,10) + 6*min(days,10)*(n-1). Value of streaming = $0.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | AT&T dropped HBO Max from its top plan | 2022 | https://techcrunch.com/2022/06/08/att-killed-off-the-hbo-max-bundle-in-its-highest-priced-unlimited-wireless-plan | 2022-06-08 | yes: TechCrunch; no 2026 source shows streaming on 2.0 plans |
  | ActiveArmor Advanced price | $7 a line a month since 2026-02-18 | https://www.att.com/support/article/wireless/000116671 | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) |
  | International Day Pass | $12/day first line, $6 extra lines, max 10 days a bill | https://www.att.com/support/article/wireless/KM1175103 | 2026-12-08 | yes: AT&T's own page, read via search-engine extract (att.com not fetchable from the research container) |
  | HBO Max Basic with Ads, bought directly | $10.99 a month | https://www.macrumors.com/2025/10/21/hbo-max-gets-another-price-increase/ | 2026-12-08 | yes: MacRumors |

### 10. family-plan

- **Reason:** "Our family plan is cheap per line."
- **Who it's true for:** Families of 6-10 at fiber addresses who qualify for OneConnect ($225, taxes in).
- **Headline:** AT&T's family price per line is still above Visible's single-line price.
- **Body:** At 4+ lines AT&T Value 2.0 is $30 a line plus a $4.99 fee, about $34.99 before taxes. Visible is $25 a line, taxes in, at any size. Five lines: AT&T $174.95 vs Visible $125. Each Visible line is its own account, so check who manages and pays.
- **Concession:** AT&T lets each line pick a different plan under one bill. With Visible every line is separate. If one parent must control every line, that's a real convenience cost (not researched further).
- **Personalize:** Shown when lines >= 4.
- **Placement:** Top-card inline note when lines >= 4; learn.html#family-plan.
- **Calc:** `att(n) = V[n] + 4.99*n; leave(n) = Visible[n]. n=5: 174.95 - 125 = $49.95/mo = $599.40/yr.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | Value 2.0 multi-line price | $120 for 4 lines, $150 for 5 | https://www.att.com/support/article/wireless/000123504/ | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |
  | AT&T fee | $4.99 a line | https://www.att.com/legal/terms.otherWirelessFeeSchedule.html | 2026-12-07 | yes: data/att_fees.json |
  | Visible price, taxes included | $25 a line, $125 for 5 | https://www.visible.com/plans | 2026-12-07 | yes: Site data file, itself verified from carrier-page search extracts |

### 11. autopay

- **Reason:** "I get AT&T's AutoPay discount."
- **Who it's true for:** Customers paying by bank account (ACH) or the AT&T Points Plus Citi card get the full advertised price; others pay more than they think.
- **Headline:** Pay by card? You don't get AT&T's advertised price.
- **Body:** Since April 2025 AT&T's $10-a-line AutoPay credit needs a bank account. Debit cards get $5. Most credit cards get nothing. A four-line family paying by credit card pays $40 a month over the advertised price. Visible and US Mobile have one price, taxes in, however you pay.
- **Concession:** If you already pay by bank account, the AutoPay discount is in your bill and costs you nothing extra.
- **Personalize:** Not a discount-step option; the wizard can add an optional 'How do you pay AT&T?' refinement on results that adds $0/$5/$10 a line to the AT&T reference price.
- **Placement:** Glossary popover on 'AutoPay' and receipt note on the 'AT&T's own price' bar.
- **Calc:** `att_ref_paid(n) = att_ref(n) + n*{bank:0, debit:5, credit:10}. n=4 credit: 139.96 + 40 = $179.96.`
- **Proof:**

  | Claim | Figure | Source | As of | Verified |
  |---|---|---|---|---|
  | AutoPay credit by payment method since 2025-04-24 | $10 bank / $5 debit / $0 most credit cards | https://www.droid-life.com/2025/04/10/att-drops-autopay-discount-from-10-to-5-with-debit-cards/ ; https://www.att.com/support/article/my-account/000095109 | 2026-12-08 | yes: Droid Life + AT&T support page via search extract |
  | Points Plus Citi card exception | $10 per AT&T page updated 2026-04-10 | https://www.att.com/support/article/my-account/000095109 | 2026-12-08 | NO: Another notice says it changed 2026-02-12; UNCONFIRMED |

## 2. Wizard "discount check" step

**Question:** "Do you get a discount or bundle?" Help text: "Optional. Your bill already includes any discount, so this only changes what we compare against and what you'd lose by leaving."

- **Position:** Wizard FLOW: w = [svc, bill, lines, disc, owe, loc, sig]; b = [svc, bill, lines, disc, owe, ibill, loc, sig]; i flow: not shown (internet-only users get the bundle note only if they also say they have AT&T wireless). On the hero estimator (C1 3.2) it is a result-page chip row, never a blocker.
- **Input:** Checkbox chips (multi-select; a person can be military AND have a fiber bundle). 'None' and 'Not sure' are exclusive. Skip = none. Saved in answers as S.disc (array) alongside lines/owe/bund; privacy.html 'Your answers' list must add it.
- **Rules:**
  - Never subtract a discount from the user's entered bill: the bill already reflects it. The answer changes (a) the 'AT&T's own price for you' reference bar, (b) which rival rows are added, (c) a bundle_loss added to every leave option, (d) which claim card shows.
  - When an AT&T discount or bundle amount is uncertain, use the figure most favorable to AT&T: the largest discount and the largest bundle loss. A smaller savings figure we can defend beats a bigger one we can't.
  - AT&T prices exclude taxes; the app adds state tax via TAX[st] as today. Keep that.
  - Any rule whose source is unverified renders the 'Some figures unconfirmed' tag (existing flag style).

**Notation.** `n` = lines; `V/E/P[n]` = AT&T Value/Extra/Premium 2.0 price for n lines from plans.json att[].t (ACH AutoPay included); `F` = AT&T fee per line, 4.99 (plans.json att[].fee); `otd(x)` = app.js out-the-door: plan + fee*n + tax; `att_ref` = cheapest AT&T price the user could get, shown as the 'AT&T's own price' bar; `rival rows` = PLANS rows; segment rows only appear when their segment is selected; `bundle_loss` = fiber_alone(tier) - fiber_bundled(tier).

| Answer | Applies to | Formula | Comparison change | Example | segments.json data needed | Verified |
|---|---|---|---|---|---|---|
| employer | Unlimited Premium 2.0 only | `fan(n) = P[n] - max(0.20*P[n], 10*min(n,5) + 5*max(0,n-5)); att_ref = min(otd(V[n]), otd(E[n]), otd(fan(n)))` | Rows unchanged (savings = bill - rival). Add a 'like-for-like' sub-row pairing fan(n) with US Mobile Unlimited Premium and Visible+ Pro. Show card employer-fan. | n=1: fan = 72 -> $76.99 + tax, but att_ref stays Value $54.99 + tax (the discount doesn't reach the cheapest plan). | signature-fan: needs structured fields rule.plans=['Unlimited Premium 2.0'], rule.pct=20, rule.per_line=[10,10,10,10,10,5,5,5,5,5], rule.conflict=true, confidence | partial: AT&T pages conflict ($10/line vs 20%); max() takes the larger |
| military | Unlimited Value 2.0 (10%); Unlimited Extra 2.0 (15%); Unlimited Premium 2.0 (20%) | `hero(plan,n) = t[plan][n]*(1-pct[plan]); att_ref = min over plans otd(hero(plan,n))` | Add segment rival row T-Mobile Experience More (Military Savings): t=[70,100,null,140,null], fee 5.49, seg='military', note 'verify within 45 days or up to $20/line more'. Also teachers and retired responders map here (optional sub-label chip). Show card military-veteran (or teacher-nurse). Stacking: If also bundle: show note 'AT&T has said hero-discount customers may not also get the fiber bundle discount' and compute bundle_loss as normal (AT&T-favorable: assume both stack). UNCONFIRMED for the June 2026 lineup. | n=1: att_ref = 45 + 4.99 = $49.99 + tax. | military-veteran: rule.pct={Value:10,Extra:15,Premium:20}, rival_rows=[{c:'T-Mobile',p:'Experience More Military',t:[70,100,null,140,null],fee:5.49,src}] | yes (att.com/military via search extract); T-Mobile row via search extract |
| 55+ | AT&T Unlimited 55+ (max 2 lines) | `if n<=2: att_ref = min(otd([40,70][n-1]), otd(V[n])); else: att_ref unchanged + note 'AT&T 55+ caps at 2 lines'` | Add segment rival T-Mobile Essentials Choice 55 2.0 t=[50,70,null,null,null], fee 5.49, flag 1 (third-party, medium). Show card 55-plus. | n=2: att_ref = 70 + 9.98 = $79.98 + tax vs Visible $50. | 55-plus: rule.fixed_t=[40,70], rule.max_lines=2, rival_rows=[T-Mobile Essentials Choice 55] | AT&T: yes (press release); T-Mobile: no |
| first responder | FirstNet Mobile-Unlimited (responder's own line); family lines: up to 25% off consumer plans; retired responders: hero 10/15/20% | `Result toggle firstnet (default ON). ON: keep = 47.99 (est.); k = n-1; att_ref_family = otd(V[k]*0.75); leave rows priced at k lines; savings = bill - keep - rival.month(k) (labelled 'est.'). If n=1 and ON: no leave recommendation; show 'Keep FirstNet' card. OFF: treat as military (hero) for retired, or V[n]*0.75 for family-only accounts; att_ref = the lower.` | Top card becomes 'Keep your FirstNet line; move the other k lines'. Checklist adds 'Do not port the FirstNet number'. Cards firstnet-on-duty + firstnet-family. | n=4, ON: keep 47.99; family k=3: AT&T 93.72 vs Visible 75. | firstnet-responder: needs rule.firstnet_price=47.99 (flag, verify May 2026 lineup), rule.firstnet_fee (unknown), rule.family_pct=25, rule.retired='hero' | no: FirstNet price only from a search extract; new 2026 lineup unconfirmed |
| AT&T Fiber/Internet bundle | AT&T Fiber 300/500/1 Gig/5 Gig with AT&T postpaid wireless (June 2026 lineup); Internet Air bundle: amount not in our data | `tier = from ispd (300->'300', 500->'500', 1000->'1G', >=2000->'5G'), default '300'. bundle_loss = fiber_alone(tier) - fiber_bundled(tier) = 15/15/20/25. For every leave row: save = bill - rival.month - bundle_loss. If sv='b' and ibill given: also leave-both rows (see split_bundle).` | Renders the split-the-bundle block (split_bundle) under the top card and card fiber-bundle. If lines<=2 or 6<=lines<=10, add OneConnect row with 'new customers only' tag. Legacy: Customers on pre-June-2026 fiber plans may have the old discount (20% off fiber, or $20-30/mo). Offer an optional 'My bundle discount on the bill: $__' field that overrides bundle_loss. | Fiber 300, n=2, best leave Visible 50: save = bill - 50 - 15. | fiber-bundle: rule.tiers={'300':[50,35],'500':[65,50],'1G':[80,60],'5G':[125,100]}, rule.requires='AT&T postpaid wireless, same name and service address', src https://about.att.com/story/2026/new-att-fiber-plans.html | yes (AT&T release 2026-06-03, re-checked 2026-12-08 via search extract) |
| none | - | `No change.` | No segment rows, no bundle_loss. | - | - | - |
| not sure | - | `No change to att_ref. If sv='b' (both AT&T services), apply bundle_loss for the tier anyway (AT&T-favorable) and label 'assuming a bundle discount'.` | Show a collapsed 'How to check' line: 'On your AT&T bill, look for lines named Discount, Signature, FirstNet, Military or Bundle. Fiber with AT&T wireless is $15-25 cheaper than alone.' | - | - | - |

**Data needed from segments.json.** Add a machine-readable 'rule' object per segment (today att_offer is prose only): plans, pct or per_line, fixed_t, max_lines, family_pct, tiers, requires, stacks_with, rival_rows[], confidence, src, checked. Keep att_offer prose for display. The site must ignore a segment whose rule is missing (no guessed numbers).

## 3. "Split the bundle" comparison

Answer 'my bundle saves me money' by pricing four paths side by side for the user's tier and lines. Shown when: disc includes 'AT&T Fiber/Internet bundle', or sv='b' and disc='not sure'.

| Option | Label | Formula | Notes |
|---|---|---|---|
| stay_both | Keep both at AT&T | `otd(att_plan[n]) + fiber_bundled(tier)  (if sv='b', use the user's real bill + ibill instead)` |   |
| split | Keep AT&T Fiber, move the phones | `fiber_alone(tier) + best_mvno(n).month` | Default recommendation when cheaper. Fiber has no annual contract (R2).  |
| split_downgrade | Keep AT&T Fiber at 300, move the phones | `fiber_alone('300') + best_mvno(n).month` |  Shown when tier != '300' |
| leave_both | Leave both | `min over providers at the address (isp_plans.json) of later(plan) + paired mobile (Xfinity Mobile Select / Spectrum Mobile need that ISP; T-Mobile Home $35 with voice line; Verizon Fios $30 with mobile)` | Use post-promo prices (app.js later()); show promo year separately.  |
| oneconnect | AT&T OneConnect (new customers, eSIM, if eligible) | `90 (n=1) / 120 (n=2) / 225 (3<=n<=10), taxes included` |  Shown when n<=2 or 6<=n<=10, fiber address |

**June 2026 AT&T Fiber prices** (https://about.att.com/story/2026/new-att-fiber-plans.html; 2026-06-07 lineup, checked 2026-12-08; Both include the $10 internet AutoPay credit.)

| Tier | Alone | With AT&T wireless | Bundle loss if you split |
|---|---|---|---|
| 300 | $50 | $35 | $15 |
| 500 | $65 | $50 | $15 |
| 1G | $80 | $60 | $20 |
| 5G | $125 | $100 | $25 |

**Stay both vs split (keep AT&T Fiber alone + Visible), monthly, AT&T before taxes**

| Tier | AT&T plan | Lines | Stay both | Split | Split saves /mo | /yr |
|---|---|---|---|---|---|---|
| 300 | Value 2.0 | 1 | $89.99 | $75.00 | $14.99 | $180 |
| 300 | Value 2.0 | 2 | $134.98 | $100.00 | $34.98 | $420 |
| 300 | Value 2.0 | 4 | $174.96 | $150.00 | $24.96 | $300 |
| 300 | Extra 2.0 | 1 | $109.99 | $75.00 | $34.99 | $420 |
| 300 | Extra 2.0 | 2 | $164.98 | $100.00 | $64.98 | $780 |
| 300 | Extra 2.0 | 4 | $214.96 | $150.00 | $64.96 | $780 |
| 500 | Value 2.0 | 1 | $104.99 | $90.00 | $14.99 | $180 |
| 500 | Value 2.0 | 2 | $149.98 | $115.00 | $34.98 | $420 |
| 500 | Value 2.0 | 4 | $189.96 | $165.00 | $24.96 | $300 |
| 500 | Extra 2.0 | 1 | $124.99 | $90.00 | $34.99 | $420 |
| 500 | Extra 2.0 | 2 | $179.98 | $115.00 | $64.98 | $780 |
| 500 | Extra 2.0 | 4 | $229.96 | $165.00 | $64.96 | $780 |
| 1G | Value 2.0 | 1 | $114.99 | $105.00 | $9.99 | $120 |
| 1G | Value 2.0 | 2 | $159.98 | $130.00 | $29.98 | $360 |
| 1G | Value 2.0 | 4 | $199.96 | $180.00 | $19.96 | $240 |
| 1G | Extra 2.0 | 1 | $134.99 | $105.00 | $29.99 | $360 |
| 1G | Extra 2.0 | 2 | $189.98 | $130.00 | $59.98 | $720 |
| 1G | Extra 2.0 | 4 | $239.96 | $180.00 | $59.96 | $720 |
| 5G | Value 2.0 | 1 | $154.99 | $150.00 | $4.99 | $60 |
| 5G | Value 2.0 | 2 | $199.98 | $175.00 | $24.98 | $300 |
| 5G | Value 2.0 | 4 | $239.96 | $225.00 | $14.96 | $180 |
| 5G | Extra 2.0 | 1 | $174.99 | $150.00 | $24.99 | $300 |
| 5G | Extra 2.0 | 2 | $229.98 | $175.00 | $54.98 | $660 |
| 5G | Extra 2.0 | 4 | $279.96 | $225.00 | $54.96 | $660 |

OneConnect (taxes in, new customers, eSIM, fiber address): $90 / $120 / $225 vs 1 Gig alone + Visible $105 / $130 / $180 (1/2/4 lines) and $280 at 8 lines. OneConnect wins at 1, 2 and 6-10 lines.

**Headline rule:** If split < stay_both: 'Keep AT&T Fiber. Move the phones. Save $X a month.' Else: 'Your bundle is a good deal. Keep it.' Never hide the else case.

**Honest edge cases:**
- 5 Gig + 1 Value line: split saves only $4.99/mo before AT&T taxes.
- OneConnect beats split at 1-2 lines with gig speed and at 6-10 lines.
- Hero-discount customers may not get the fiber bundle discount; if not, splitting costs them nothing on fiber (UNCONFIRMED).
- Legacy (pre-June 2026) fiber customers: use the bundle line on the bill, not the table.

## 4. Data fixes (recommended; not applied, per scope)

### data/isp_plans.json: providers.130077.plans[name='Fiber 300']

- **Current:** `{"price": 35, "price_note": "autopay & paperless; new-customer price 12 mo", "intro_months": 12, "price_after": 60}`
- **Fix:** `{"price": 50, "price_note": "autopay & paperless; standalone price since 2026-06-07. $35 with eligible AT&T postpaid wireless (same name and address).", "intro_months": null, "price_after": null, "bundle_price": 35, "bundle_requires": "AT&T postpaid wireless", "src": "https://about.att.com/story/2026/new-att-fiber-plans.html", "checked": "2026-12-08", "flag": 1}`
- **Why:** Since 2026-06-07 $35 is the with-wireless price; standalone is $50. Someone leaving AT&T wireless pays $50, so the site understates the cost of keeping AT&T Fiber by $15 and labels a bundle price as a 12-month promo. price_after 60 is the pre-June lineup's regular price.
- **Source:** https://about.att.com/story/2026/new-att-fiber-plans.html (AT&T release 2026-06-03; PhoneArena https://www.phonearena.com/news/at-t-new-fiber-wireless-plans_id180883 ; Android Authority https://www.androidauthority.com/att-fiber-internet-plans-shake-up-3674040/)
- **Caveat:** Money Crashers says $35 is a first-year price then $50, and an att.com listing shows '20% off w/elig wireless svc'. Keep flag:1 until att.com/internet/fiber is read in a browser. Validator (pipeline/validate.py check_isp) accepts null intro_months/price_after; bundle_price/bundle_requires are new keys the app ignores until the split-bundle block uses them.

### data/isp_plans.json: providers.130077.plans[name='Fiber 500']

- **Current:** `{"price": 50, "intro_months": 12, "price_after": 75}`
- **Fix:** `{"price": 65, "intro_months": null, "price_after": null, "bundle_price": 50, "src": "https://about.att.com/story/2026/new-att-fiber-plans.html", "checked": "2026-12-08", "flag": 1}`
- **Why:** Same June 2026 change: $65 alone, $50 with wireless.
- **Source:** https://about.att.com/story/2026/new-att-fiber-plans.html

### data/isp_plans.json: providers.130077.plans[name='Fiber 1 GIG']

- **Current:** `{"price": 60, "intro_months": 12, "price_after": 90}`
- **Fix:** `{"price": 80, "intro_months": null, "price_after": null, "bundle_price": 60, "src": "https://about.att.com/story/2026/new-att-fiber-plans.html", "checked": "2026-12-08", "flag": 1}`
- **Why:** $80 alone, $60 with wireless.
- **Source:** https://about.att.com/story/2026/new-att-fiber-plans.html

### data/isp_plans.json: providers.130077.plans (add)

- **Fix:** `{"name": "Fiber 5 GIG", "tech": "fiber", "down": 5000, "up": 5000, "typical_down": null, "typical_up": null, "price": 125, "price_note": "autopay & paperless; standalone; $100 with AT&T postpaid wireless", "intro_months": null, "price_after": null, "bundle_price": 100, "equipment": 0, "one_time": null, "data_cap_gb": null, "contract_months": 0, "src": "https://about.att.com/story/2026/new-att-fiber-plans.html", "checked": "2026-12-08", "flag": 1}`
- **Why:** Tier missing; needed for split-bundle math.
- **Source:** https://about.att.com/story/2026/new-att-fiber-plans.html

### data/segments.json: segments[*].rule (add)

- **Current:** `"att_offer is prose only"`
- **Fix:** `Add machine-readable rule objects as listed in discount_step.answers[*].segments_json.`
- **Why:** The discount step cannot compute from prose.
- **Source:** docs/research/why-att/R4-segments.md

### data/segments.json: segments[id='fiber-bundle'].verdict

- **Current:** `"The $15-20 bundle credit is smaller than the $15-35 saved..."`
- **Fix:** `The $15-25 bundle credit is smaller than the $15-35 saved by keeping AT&T Fiber and moving phones to Visible (Value 2.0, 1-4 lines, Fiber 300).`
- **Why:** att_offer in the same entry lists $15-25 (5 Gig is $25).
- **Source:** https://about.att.com/story/2026/new-att-fiber-plans.html

### data/plans.json: att[] and plans[] (add segment rows)

- **Fix:** `Add rows with a 'seg' key, excluded unless S.disc selects that segment: AT&T Unlimited 55+ (t=[40,70,null,null,null], fee 4.99, maxl 2, src https://about.att.com/story/2025/55-plus.html); T-Mobile Experience More Military (t=[70,100,null,140,null], fee 5.49, src magentapulse military page); T-Mobile Essentials Choice 55 2.0 (t=[50,70,null,null,null], flag 1).`
- **Why:** Segment rivals must be real rows so the receipt/tax code applies to them.
- **Source:** docs/research/why-att/R4-segments.md sections 2 and 5

## 5. Gaps (not researched; do not show numbers for these)

- FirstNet 2026 prices and fees
- Nurse discount %
- T-Mobile/Verizon 55+ multi-line prices
- Whether hero and fiber-bundle discounts stack after June 2026
- Internet Air bundle price
- Whether $35 Fiber 300 bundle price is time-limited

Sources for the one new search (2026-12-08): [AT&T release](https://about.att.com/story/2026/new-att-fiber-plans.html), [PhoneArena](https://www.phonearena.com/news/at-t-new-fiber-wireless-plans_id180883), [Android Authority](https://www.androidauthority.com/att-fiber-internet-plans-shake-up-3674040/), [Money Crashers](https://www.moneycrashers.com/att-fiber-review/).
