# P2-1: Price counter-arguments ("AT&T isn't that expensive")

Cluster: price. Reasons covered: "AT&T isn't that expensive", "it's worth the price", "my bill is fine", and the price-hike and fee story.
Date: 2026-12-08. Inputs: R1, R4, R5, C1, `data/plans.json` (checked 2026-12-07), `data/taxes.json` (Tax Foundation, July 2026 rates), `data/att_fees.json`. Machine-readable cards: `P2-1-price.json` in this folder.

**Rule for this file.** Every dollar figure comes from the site's own data and its own tax method, so the site can recompute it live. Two inputs are not in site data. **Cricket prices** come from two web searches (search excerpts of cricketwireless.com, not a full page read), marked `search-excerpt`. **Satisfaction and earnings figures** come from R1/R5, which were also built from search excerpts. Nothing is marked `fetched`, because no page was read in full this pass.

---

## 1. Method

**Tax method (copied from `app.js` line 748, `otd()`):**

```
fees  = carrier_fee_per_line × lines
tax   = plan_is_tax_included ? 0 : (plan + fees) × rate / 100
month = plan + fees + tax
```

The tax is applied to the plan price **plus** the carrier's own fee, as the app does.

**Median state rate.** `data/taxes.json#rates` has 51 entries (50 states + DC). Sorted, the 26th value is **27.58% (Mississippi)**. The national average in the same file is 28.81%, so the median is slightly kinder to AT&T than the average. All "median state" figures below use 27.58%.

**AT&T's cheapest unlimited** is Unlimited Value 2.0 (`data/plans.json#att[0]`): $50 / $90 / $105 / $120 for 1-4 lines with the $10/line bank-account AutoPay + paperless discount. AT&T's fee is $4.99/line (`att[0].fee`, matches `data/att_fees.json#[0]`).

**Cheapest on the same AT&T network (Cricket).** Cricket is AT&T-owned and is deliberately excluded from `plans.json` (see `plans.json#notes`), so its price is not site data. Cricket's family-plan FAQ (search excerpt) gives its basic unlimited plan at **$55 / $80 / $90 / $100** for 1-4 lines and states that monthly taxes are included. Another excerpt says $50 for 1 line with the $5 AutoPay credit, starting in month 2. I use the $55 figure, which is the conservative choice and favors AT&T. A second excerpt lists Cricket's top tier at $60 / $90 / $110 / $130 / $160 (plan name not shown in the excerpt). **To verify in a browser** before publishing: cricketwireless.com/cell-phone-plans.

**Cheapest overall.** The cheapest unlimited plans in `plans.json` at every line count are Visible and US Mobile Unlimited Starter, both $25/line with taxes and fees included. The Mint 5GB plan is excluded because it is not unlimited.

## 2. Proof numbers: out the door, median state (27.58%)

### 2a. AT&T Unlimited Value 2.0

| Lines | Plan | Fee ($4.99 × lines) | Tax ((plan+fee) × 27.58%) | **Out the door** |
|---|---|---|---|---|
| 1 | $50 | $4.99 | $15.17 | **$70.16** |
| 2 | $90 | $9.98 | $27.57 | **$127.55** |
| 3 | $105 | $14.97 | $33.09 | **$153.06** |
| 4 | $120 | $19.96 | $38.60 | **$178.56** |

Example check, 2 lines: (90 + 9.98) × 0.2758 = 27.57. 90 + 9.98 + 27.57 = 127.55.

### 2b. Against Cricket (same network) and the cheapest overall

| Lines | AT&T Value 2.0 | Cricket (taxes in) | Gap /mo | **Gap /yr** | Visible or US Mobile Starter (taxes in) | Gap /mo | **Gap /yr** | AT&T ÷ cheapest |
|---|---|---|---|---|---|---|---|---|
| 1 | $70.16 | $55 | $15.16 | **$181.92** | $25 | $45.16 | **$541.92** | 2.81× |
| 2 | $127.55 | $80 | $47.55 | **$570.60** | $50 | $77.55 | **$930.60** | 2.55× |
| 3 | $153.06 | $90 | $63.06 | **$756.72** | $75 | $78.06 | **$936.72** | 2.04× |
| 4 | $178.56 | $100 | $78.56 | **$942.72** | $100 | $78.56 | **$942.72** | 1.79× |

At 4 lines, AT&T's own discount brand on AT&T's own towers costs the same $100 as the cheapest plan on any network. That is the single strongest price proof: **a family of 4 pays AT&T $942.72 a year more than AT&T charges the same family under the Cricket name.**

### 2c. Honest benchmark: AT&T against Verizon and T-Mobile (same method)

| Lines | AT&T Value 2.0 | T-Mobile Essentials ($5.49 fee) | Verizon Unlimited Welcome ($4.69 fee) |
|---|---|---|---|
| 1 | **$70.16** | $83.55 (Essentials Saver $70.79) | $88.91 |
| 2 | $127.55 | $128.83 | $152.31 |
| 3 | $153.06 | **$135.83** | $171.05 |
| 4 | $178.56 | **$155.60** | $177.03 |

**The concession:** among the big three, AT&T's cheapest plan is competitive. It is the cheapest big-carrier unlimited plan at 1 line, ties T-Mobile at 2, and beats Verizon at 1-3 lines. "AT&T isn't more expensive than Verizon" is true. The point is that the big three are the wrong comparison: all of them cost 1.8 to 3.6 times the $25/line plans on the same networks.

### 2d. How AutoPay changes the AT&T price

Advertised prices assume a bank account (ACH). Since April 24, 2025 the credit is $5/line by debit card and $0 by most credit cards (`att_fees.json#[19]`). Without the discount Value 2.0 is $60 / $110 / $135 / $160 (`plans.json#att[0].n`).

| Lines | Bank AutoPay | Debit card | Credit card |
|---|---|---|---|
| 1 | $70.16 | $76.54 | $82.91 |
| 4 | $178.56 | $204.08 | **$229.59** |

Credit card, 4 lines: (160 + 19.96) × 1.2758 = $229.59. That is $51.03/mo, or $612.36/yr, above the advertised-basis price, and 2.3× Cricket's $100.

### 2e. Other AT&T prices used on cards (median state)

| Case | Arithmetic | Out the door |
|---|---|---|
| Premium 2.0, 1 line | (90 + 4.99) × 1.2758 | $121.19 |
| Premium 2.0, 2 lines | (160 + 9.98) × 1.2758 | $216.86 |
| 55+, 1 line ($40, R4) | (40 + 4.99) × 1.2758 | $57.40 |
| 55+, 2 lines ($70, R4) | (70 + 9.98) × 1.2758 | $102.04 |
| Military/teacher Value 2.0 −10%, 4 lines (R4) | (108 + 19.96) × 1.2758 | $163.25 |
| Signature/FAN Premium −$10/line, 2 lines (R4) | (140 + 9.98) × 1.2758 | $191.34 |

Premium-class rivals with taxes in (`plans.json`): US Mobile Unlimited Premium $44/line, Visible+ Pro $45/line.

## 3. The fee and price-hike story

### 3a. Administrative fee growth, 2013 → 2026 (`att_fees.json#[0]`–`[3]`)

| Date | $/line/mo | Source entry |
|---|---|---|
| May 2013 | $0.61 | `#[3]` |
| Apr 2018 | $1.26 (from about $0.76) | `#[2]` note |
| Jun 2018 | $1.99 | `#[2]` (BTIG: about $800M a year in added revenue) |
| before Dec 2025 | $3.49 | `#[1]` note |
| Dec 1, 2025 | $3.99 | `#[1]` |
| Aug 5, 2026 | **$4.99** | `#[0]` (AT&T: "not a government-required tax") |

- Growth: 4.99 ÷ 0.61 = **8.18×**, so **+718%**.
- Over 13 years 3 months (May 2013 to Aug 2026): 8.18^(1/13.25) − 1 = **17.2% a year compounded**.
- Family of 4, per year: 4.99 × 4 × 12 = **$239.52** before tax, **$305.58** with the median 27.58% tax applied to it (the app taxes the fee). In 2013: 0.61 × 48 = $29.28 ($37.36 taxed).
- The last two steps alone ($3.49 → $4.99, Dec 2025 + Aug 2026): $1.50 × 4 × 12 = **$72/yr** ($91.86 taxed). Caveat: the Dec 2025 step reportedly exempted customers who joined in the prior year and Access from AT&T customers.

### 3b. What the 2025-26 hikes cost a family of 4 on an older plan

A 4-line family on a retired unlimited plan, paying by bank AutoPay:

| Hike | Monthly | Yearly |
|---|---|---|
| Retired unlimited plan, April 2026 (`#[15]`): +$20 per multi-line account | $20 | $240 |
| Admin fee $3.49 → $4.99 (`#[1]`, `#[0]`): +$1.50 × 4 | $6 | $72 |
| **Subtotal before tax** | $26 | **$312** |
| **With median tax** (312 × 1.2758) | | **$398.05** |

If the family pays by **credit card**, the AutoPay cut adds $10 × 4 = $40/mo ($480/yr): total (312 + 480) × 1.2758 = **$1,010.43/yr**. By **debit card** it adds $20/mo: (312 + 240) × 1.2758 = **$704.24/yr**.

**Upper bound, 2022-2026** (a multi-line legacy unlimited plan hit by each round: June 2022 +$12 `#[13]`, Aug 2024 +$20 `#[14]`, April 2026 +$20 `#[15]`, plus the fee going from $1.99 to $4.99, +$3 × 4 = $12): $64/mo, $768/yr, **$979.81/yr with tax**. Label it "up to". Not every plan was hit by every round.

**Home internet** on top: +$5 Nov 2024 (`#[11]`) and +$5 Dec 2025 (`#[10]`) = $120/yr. Some plans started June 2024 to July 2025 got another +$5 from Aug 2026 (`#[12]`, press report, unconfirmed by AT&T), up to $180/yr.

**Why it keeps happening:** AT&T's Q2 2026 earnings release credited wireless service revenue growth (+3.3%) partly to "pricing actions" (`#[26]`). R1 reports postpaid phone ARPU up about 4% in Q3 2026 while churn stayed at 0.92%. Raising prices on people who stay works for AT&T because most people stay: in Market Force's study only 37% are satisfied with what they pay, yet 81% aren't thinking about switching (R5).

## 4. Where AT&T is a fair deal (say so on the site)

1. **AT&T vs Verizon and T-Mobile.** At 1-2 lines Value 2.0 is the cheapest or tied-cheapest big-three unlimited plan (table 2c).
2. **OneConnect** (1 Gig fiber + lines, taxes in): $90 for 1 line and $120 for 2 lines beat gig fiber + Visible; $225 for 6-10 lines beats everything (R4 §6). New customers, BYOD eSIM, fiber addresses only.
3. **FirstNet for on-duty responders**: about $48/line with priority and preemption no MVNO sells (R4 §3).
4. **Corporate-liable lines**: if your employer pays, staying costs you nothing (R4 §8).
5. **Cricket itself is AT&T.** Telling someone to move to Cricket keeps their money at AT&T Inc. That's fine: the site is about the customer's bill, and that has to be said plainly.
6. **Cheap plans have catches**: Cricket's basic plan and Visible base are deprioritized in busy areas (R3: QCI 9). Mint's $30 is the renewal price after a $15 intro. Prices here are list prices, so taxes vary by state and the $25 plans have no store.

## 5. The cards (summary)

| # | Reason | Headline | Key proof | Placement |
|---|---|---|---|---|
| 1 | "AT&T isn't that expensive." | Two lines: $127.55 at AT&T. $50 on Verizon's network. | 2b | hero proof line |
| 2 | "I need AT&T's network." | AT&T sells the same towers for $78.56 less, as Cricket. | 2b | plan card |
| 3 | "AT&T's no worse than Verizon or T-Mobile." | True. That's the problem: all three charge nearly double. | 2c | myth-buster |
| 4 | "My bill is fine." | Your bill vs AT&T's own price today | user bill − 2a | summary |
| 5 | "The fees are taxes." | That $4.99 isn't a tax. AT&T invented it and raises it. | 3a | myth-buster |
| 6 | "The hikes are small." | Family of 4 on an older plan: about $398 more a year. | 3b | why page |
| 7 | "I pay the advertised price." | Pay by credit card? Add $40 a month for four lines. | 2d | summary |
| 8 | "It's worth it for Premium." | Premium is $121.19 for 1 line. Priority data elsewhere: $44. | 2e | plan card |
| 9 | "My fiber bundle makes it cheaper." | Keep the fiber. Move the phones. | R4 §6 | myth-buster |
| 10 | "I get a discount." | Your discount shrinks a high price. It doesn't make it low. | 2e | myth-buster |
| 11 | "You get what you pay for." | You pay the most and rate it the lowest. | R1 1c | why page |
| 12 | "Switching costs eat the savings." | One month of overlap, max. The savings last all year. | 2b + fees | switch checklist |

Full wording, proof, concession, personalize and calc fields are in `P2-1-price.json`.

## 6. Open items for verification

- **Cricket prices** ($55/$80/$90/$100, taxes included; top tier $60/$90/$110/$130/$160): search excerpts only. The two searches disagree on plan names (Core vs "Smart/Select Unlimited"). Verify on cricketwireless.com before cards 1, 2 and 12 go live. If the data owner adds Cricket to `plans.json` as a reference row, these numbers become live site data.
- AT&T Premium 2.0 4-line price is flagged (`att[2].flag`). No card here uses it.
- The $3.49 start date isn't in `att_fees.json`. Card 6 uses only the two dated steps after it.
- R1/R5 satisfaction figures (card 11) are search excerpts and should be rechecked against jdpower.com and theacsi.com.
