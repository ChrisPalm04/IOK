# R2: Why people feel stuck on AT&T (contracts and lock-in)

Research date: 2026-12-08. Structured data: `data/lockin.json`.

## Method and limits

- Sources: AT&T support and legal pages, AT&T newsroom (about.att.com), FCC orders, and press. att.com, about.att.com, fcc.gov and archive.org could not be fetched from this session, and whistleout.com did not resolve either. **Every AT&T and FCC figure below comes from a search-engine excerpt of the named page.** Open each link once in a browser before publishing.
- The session's web-search budget ran out before two planned checks: (a) the exact wording of AT&T's trade-in credit terms, and (b) the exact consumer wireless + fiber bundle discount after AT&T's June 2026 fiber plan relaunch. Both are marked **UNCONFIRMED** below.
- No AT&T offer terms are quoted from memory. Where sources conflict, both figures are given.

## 1. Device installment plans (the biggest lock)

**Facts**

- AT&T's standard phone financing is a **36-month, 0% APR installment agreement**. The "sales price (less any down payment)" is split "into roughly equal monthly installments" ([AT&T installment plan FAQ](https://www.att.com/ecms/campaigns/consumer/upperfunnel/next/faq/default/_jcr_content.content.html); [AT&T KM1106686](https://www.att.com/support/article/wireless/KM1106686)). "The AT&T Installment Plan with or without Next Up Anytime is 36 months" (same page).
- **On leaving, the whole remaining balance is due at once.** AT&T: "The remaining unpaid installment balance is due immediately when you cancel the line linked to the plan. The balance will appear on your final bill. This also applies to accessory installment agreements" ([AT&T KM1395721, "If you have an installment plan"](https://www.att.com/support/article/wireless/KM1395721)). No source was found that allows continuing monthly payments after the line is cancelled or ported out.
- **No ETF on top of it.** With an installment agreement you do not owe an early termination fee, only the remaining balance (same AT&T page). ETFs apply only to old service-commitment contracts.
- AT&T may charge the card on file if the final bill is unpaid by the due date ([AT&T KM1391803](https://att.com/support/article/my-account/KM1391803)). Cancelling mid-cycle is not prorated: "you're responsible for the entire period" (AT&T KM1395721 excerpt).
- **You can pay off early at any time**: "The installment plan balance may be paid off in full at any time" (AT&T installment FAQ, above). But paying off early ends promo credits (next section).

## 2. Promotional bill credits ("free phone" deals)

**Facts**

- AT&T "free phone" deals are not a price cut. The phone is sold at full price on the 36-month plan and the discount arrives as **36 monthly bill credits**. Example: the 2025 AT&T holiday offer, "iPhone 17 Pro 256GB for $0 (up to $1100 off) after 36 monthly credits", "Req's $1100 for phone ... on 0% APR 36-mo. installment plans", with an eligible trade-in (iPhone 14 Pro Max or newer) and an eligible postpaid plan ([about.att.com, 2025 Apple holiday deals](https://about.att.com/story/2025/apple-holiday-deals.html)). AT&T's 2026 gift-guide page says free-phone deals are "fulfilled through monthly bill credits" ([AT&T holiday gift guide](https://www.att.com/deals/holiday-gift-guide)).
- **Credits stop when you leave.** AT&T's 2026 Pixel 11 offer: if service is cancelled, "credits stop and device balance is due" ([about.att.com, Pixel 11, 2026](https://about.att.com/story/2026/google-pixel-11.html)). AT&T Galaxy S26 terms: "If you cancel wireless service on either device, your credits will end, and you'll owe the remaining balance on the installment agreement" ([AT&T Business, Galaxy S26 offer](https://www.business.att.com/modals/get-samsung-galaxy-s26-starting-at-5-99)).
- **Credits also stop if you pay off early or upgrade**: "if you upgrade or pay up or off the installment agreement on the discounted device early, your credits may cease" (same AT&T Business page; also [AT&T KM1406013, "Stay eligible for your promotion"](https://www.att.com/support/article/wireless/KM1406013/)).
- **Credits can stop if you cancel other lines.** Several offers say that if you add a line and cancel other lines on the account within 90 days, credits stop (AT&T Pixel 11 page; [AT&T 2025 holiday deals](https://about.att.com/story/2025/att-holiday-deals.html)).
- **Plan downgrades.** Offers require a minimum plan. AT&T Business lists "Unlimited Advanced 3.0 plan or higher (min. $80/mo. ...)" for its iPhone trade-in offer ([AT&T Business Apple offer](https://www.business.att.com/modals/apple-triple-play0)). Consumer plan minimums vary by offer. Moving to a cheaper plan can end the credits (KM1406013, "stay eligible"). **The exact consumer wording on plan downgrades was not captured; check each offer's fine print.**
- AT&T lets you restore credits by reinstating a cancelled line within 30 days of the notification text (KM1406013 excerpt).

### Worked example 1: "$0" iPhone 17 Pro, leave after 12 months

Using AT&T's own 2025 terms above ($1,100 financed over 36 months, up to $1,100 in credits):

| | Amount |
|---|---|
| Monthly installment ($1,100 / 36) | $30.56 |
| Monthly credit | -$30.56 |
| Net phone cost each month while you stay | $0 |
| Months paid before leaving | 12 |
| Remaining balance due on final bill (24 x $30.56) | **$733.33** |
| Credits you lose (24 x $30.56) | $733.33 |
| Also given up | Your trade-in phone (iPhone 14 Pro Max or newer) |

So the "free" phone costs **$733.33 to walk away from at month 12**, $366.67 at month 24, and $0 only at month 36. Each month you stay lowers the exit cost by $30.56, which is the lock.

### Worked example 2: iPhone 17 with no promo, leave after 18 months

AT&T lists the iPhone 17 at "$929.99" retail ([AT&T device compare page](https://www.att.com/device-compare/apple-iphone-17-vs-samsung-galaxy-s26/)). $929.99 / 36 = $25.83/month. After 18 payments the balance due on leaving is about **$465.00**. There are no credits to lose, and this is the balance a switcher payoff offer would need to cover.

## 3. Trade-ins, Next Up Anytime, AT&T Guarantee

- **Trade-ins are paid as bill credits over the 36-month term** in AT&T's offers (the "after 36 monthly credits" structure above). Leave early and the remaining credits are lost, and the trade-in phone is gone. **UNCONFIRMED**: AT&T's standalone trade-in terms ([PremiumDeviceTradeIn.pdf](https://www.att.com/idpassets/images/support/pdf/PremiumDeviceTradeIn.pdf)) were found but not read; search budget ran out.
- **Next Up Anytime**: "for an additional $10 per month, you can turn in your device and upgrade after one installment plan payment. The fee doesn't apply toward the installment balance." Limit 3 upgrades per rolling 12 months; the device must be turned in "in functional condition"; you can cancel Next Up Anytime anytime and re-enroll within 30 days, once per 36-month term ([AT&T KM1106686](https://www.att.com/support/article-modal/wireless/KM1106686/); [AT&T Next Up Anytime](https://www.att.com/plans/next-up-anytime/)). Access to new-phone deals comes "after you make 12 monthly installment plan payments (or pay off 33% of your device cost)" ([AT&T upgrade page](https://att.com/wireless/how-to-upgrade-your-cellphone)). The lock: the $10/month is never credited to the phone, so after 36 months it adds $360. It only helps you upgrade within AT&T, not leave. Cancelling Next Up Anytime stops its free credits and any promo credits tied to that upgrade (press summary, [Android Authority guide](https://cellphoneplans.androidauthority.com/CellPhones/Guides/att-terms-and-conditions)).
- **AT&T Guarantee** (launched 2025-01-08, expanded 2026-03-05): a service-outage credit, **not a price lock**. Wireless pays a day's service credit for a "qualifying wireless network outage (minimum 8 towers out for 60 or more minutes resulting from a single incident)", capped at the monthly wireless rate and excluding taxes, fees and device payments. Residential fiber pays a full day's credit for outages of 20+ minutes ([AT&T Guarantee](https://www.att.com/why-att/guarantee/); [about.att.com, 2025-01-08](https://about.att.com/story/2025/guarantee.html)). Press reported 10 towers, but AT&T's pages say 8. Retention value: small. It is marketed as a reason to stay, but it does not affect exit costs.

## 4. Unlocking

**AT&T policy** ([AT&T KM1008728, "Learn how to unlock AT&T phones"](https://www.att.com/support/article/wireless/KM1008728/); [att.com/deviceunlock](https://www.att.com/deviceunlock/); page excerpt says updated 2026-06-29):
- Postpaid: device purchased **more than 60 days ago**; "Your installment balance must be zero before unlocking"; not lost/stolen/fraud; not "active on another AT&T account"; the account must not be past due.
- **A phone with a balance cannot be unlocked** (except for deployed military, who choose the "deployed" option).
- Timing after payoff. If you pay off via your monthly bill, request at the start of the next bill period. If you pay off early, the number must have been active at least 60 days, and you "wait 48 hours after you make your final payment to submit your unlock request." Payments can take up to 24 hours to post.
- Prepaid: AT&T's main unlock page says **6 months of paid service**. A separate AT&T Prepaid FAQ excerpt says **12 months**. This conflict is unresolved; Droid Life (2026-01-21) reports 6 months ([Droid Life](https://www.droid-life.com/2026/01/21/device-unlock-policy-t-mobile-verizon-att/)).

**FCC status (as of search results, mid-2026)**
- 2024 NPRM in WT Docket 24-186 proposed a uniform **60-day unlock rule for all carriers** (39 FCC Rcd 8111 (2024)). **No final rule was found.** The docket remains open.
- 2026-01-12: the Wireless Telecommunications Bureau **waived Verizon's 60-day unlock obligation** "until such time as the Commission decides on an appropriate industry-wide approach". Verizon instead follows the CTIA Consumer Code ([FCC DA 26-43](https://docs.fcc.gov/public/attachments/DA-26-43A1.pdf); [Nelson Mullins, 2026-01-16](https://www.nelsonmullins.com/insights/alerts/fcc-download/all/a-bellwether-waiver-order-signals-potential-fcc-direction-on-device-unlocking)). Under that code, postpaid phones unlock once the financing or contract is paid, and prepaid phones after one year.
- 2026-06-05: Bureau order on Appalachian Wireless's request for the same waiver ([FCC DA 26-554](https://docs.fcc.gov/public/attachments/DA-26-554A1.pdf)). iClarified (2026-06-11) reports it extended a similar waiver.
- Pressure to finalize the rule: letters from Sen. Lummis and colleagues in March 2026 ([letter](https://www.lummis.senate.gov/wp-content/uploads/FCC-Unlocking-Letter-Signed-260305.pdf)) and Sen. Britt in July 2026, and an NTCA letter dated 2026-05-28.
- Verizon now: devices bought on/after 2026-01-27 stay locked until paid off, and unlock 35 days after an online payoff (immediately if paid in a Verizon store by secure method) ([Verizon unlocking policy](https://www.verizon.com/about/consumer-safety/device-unlocking-policies); [9to5Google, 2026-01-20](https://9to5google.com/2026/01/20/verizon-device-unlock-policy-365-day/)). Relevance: an AT&T customer moving to Verizon with a new Verizon phone is locked again.

## 5. Plan-change traps

- **Grandfathered plans are one-way.** AT&T: "If you have a retired plan, you can keep it. But, if you change your plan or data allowance, you'll have to choose from our current plans and can't switch back to your old one" ([AT&T KM1119192, "Find details about retired plans"](https://www.att.com/support/article/wireless/KM1119192/)). AT&T also raises the prices of retired plans: retired unlimited plans rose from April 2026 ([AT&T 000118790](https://www.att.com/support/article/wireless/000118790/)). Reported amounts conflict: AT&T's notice says $5 per line on select plans, while 9to5Mac (2026-04-01) reports +$10 for a single line and +$20 for multi-line ([9to5Mac](https://9to5mac.com/2026/04/01/psa-legacy-att-unlimited-plans-face-price-hikes-and-its-a-mess/)). Plans activated 2025-07-24 to 2025-11-01 see a price change from August 2026 ([AT&T 000118792](https://www.att.com/support/article/wireless/000118792/)). So the "stay to keep my old plan" lock keeps getting more expensive.
- **AutoPay discount**: $10/line/month with bank account (ACH) or the AT&T Points Plus Citi card; **$5 with a debit card; $0 with other credit cards**. Paperless billing is also required ([AT&T 000095109](https://www.att.com/support/article/wireless/000095109); AT&T page dated 2026-02-12). Lost if you change payment method or turn paper bills on.
- **Employer / Signature (FAN) discount**: offered to employees and students of organizations with an AT&T agreement. It applies only to eligible plans, "may be interrupted, changed, and/or discontinued without notice", and can take two bill cycles to appear ([AT&T KM1001048](https://att.com/support/article/wireless/KM1001048)). **UNCONFIRMED**: whether re-verification is triggered by a plan change. Not found.
- **"Price lock"**: **AT&T has no price lock on postpaid plans.** Recon Analytics: AT&T "does not have a price lock and has stated the Guarantee is the answer instead" ([Recon Analytics](https://www.reconanalytics.com/promises-versus-prices-five-carriers-one-question/)); Droid Life (2026-01-08): "AT&T never did make a promise" ([Droid Life](https://www.droid-life.com/2026/01/08/your-carriers-price-lock-guarantee-is-meaningless/)). WhistleOut says a "5-Year Price Lock" exists only on AT&T **prepaid**. All carrier price locks exclude taxes and fees, and AT&T's admin fee rose to $4.99/line on 2026-08-05 (see `att-fees.md`).

## 6. AT&T Internet (Fiber / Internet Air)

- **No annual contract.** AT&T Fiber pages list "No Annual Contract, No Data Caps, No Equipment Fees" ([AT&T Fiber](https://www.att.com/internet/fiber/)).
- **Equipment return**: "return your undamaged equipment within 21 days of the service change or disconnect date" ([AT&T KM1009508](https://www.att.com/support/article/my-account/KM1009508/)). Non-return fee for the Wi-Fi Gateway or All-Fi Hub: the consumer fee schedule shows **$150 or $200 depending on service column** ([AT&T Internet Fee Schedule](https://www.att.com/legal/terms.ATTInternetConsumerFeeSchedule.html)). AT&T Business lists $150 per gateway plus $65 per Smart Wi-Fi Extender. Damaged equipment can draw a separate fee.
- **Bundle discount lost if you split**: AT&T's bundle page lists **$20/mo** savings on eligible unlimited wireless with AT&T Fiber. Other AT&T pages describe 20% off fiber, and a dealnews listing shows $30/mo for 12 months through 2026-12-31. An AT&T discount-program page: canceling wireless or internet "will cause you to lose the bundle discount, and your pricing will revert to the regular rate". Billing name and address must match on both accounts ([AT&T bundles](https://www.att.com/bundles/); [AT&T Nexodus partner page](https://www.att.com/partner/nexodus/)). **UNCONFIRMED** which figure applies after AT&T's 2026-06-03 fiber plan relaunch.
- Mid-cycle cancellations are not prorated (AT&T KM1395721 excerpt).

## 7. Rivals' "we'll pay off your phone" offers

| Offer | Cap | How paid | Key conditions | Source |
|---|---|---|---|---|
| T-Mobile Keep & Switch | Up to **$800 per line** | **Virtual prepaid Mastercard** (no cash access, expires in 6 months), up to 15 days after submission | Switch from AT&T/Verizon/other eligible carrier; bring your phone; port in; once on T-Mobile's network, upload your old carrier's **final bill PDF** showing number, phone make/model, payment plan and payoff amount. Line cap conflicts across T-Mobile pages (4, 5 or 8 lines; 4 most cited). Since **2026-07-08** existing T-Mobile voice accounts adding lines are no longer eligible. | [T-Mobile Keep & Switch](https://www.t-mobile.com/support/new-to-tmobile/keep-and-switch); [T-Mobile switch page](https://www.t-mobile.com/switch/keep-phone-switch-from-verizon-or-att); [Android Authority](https://androidauthority.com/t-mobile-keep-switch-family-freedom-deals-changes-3685566/); [Android Central, May 2026](https://www.androidcentral.com/phones/t-mobile/t-mobile-deal-rebate-when-you-switch-may-2026) |
| Verizon | Up to **$800** (promo-dependent); BYOD switcher credits of **$400-$540 over 36 months** on myPlan | Prepaid Mastercard (third-party report) or monthly bill credits that stop if you leave Verizon early | Port in from a non-Verizon carrier; the trade-in requirement is reported inconsistently. New Verizon phones are now locked until paid off. **Medium/low confidence: no official 2026 Verizon terms page captured.** | [Verizon Community post](https://community.verizon.com/discussion/1795224/new-year-new-savings); [TechRadar, Feb 2026](https://www.techradar.com/sg/deals/verizon-iphone-deals) |
| Spectrum Mobile | Up to **$2,500** (reported) | Not captured | Must be a Spectrum Internet customer. **Undated source; unconfirmed for 2026.** | [Android Authority guide](https://cellphoneplans.androidauthority.com/CellPhones/Guides/carriers-pay-to-switch) |
| Boost Mobile "Switch 2 Boost" | Up to **$500** reward card | Reward card | Terms page found; details not captured | [Boost terms](https://www.boostmobile.com/contract_buyout/terms_and_conditions) |
| Xfinity, Visible, US Mobile | Not found | | No 2026 payoff offer found in search | |

Important ordering issue (inferred from AT&T's unlock rules plus T-Mobile's process): Keep & Switch pays **after** you are on T-Mobile's network. An AT&T phone with a balance cannot be unlocked. So in practice you must pay the AT&T balance yourself first, wait 48 hours, unlock, port, then get reimbursed by prepaid card. You need the cash up front. In Example 1 that is $733.33, which is under the $800 cap.

## How to get out of each lock

1. **Installment balance (wireless)**: Get the payoff amount in the AT&T app or on your bill. Line up a rival payoff offer (T-Mobile up to $800/line). If the balance is under the cap and you want to keep the phone, pay it off from savings, wait 48 hours, request an unlock at att.com/deviceunlock, then port your number to the new carrier and submit the AT&T final bill for reimbursement. Cost: $0 net if under the cap, minus the time value of the money; any balance over the cap is yours. Alternative: keep paying AT&T to term on a cheaper eligible plan, then leave.
2. **Promo credits**: Check months remaining (credits left = remaining balance on a $0 deal). Breakeven: leave when (remaining balance - rival payoff) < (AT&T monthly price - rival monthly price) x months left. Do not pay off early while staying, because that also kills the credits. Do not downgrade below the offer's minimum plan.
3. **Trade-in**: Same as promo credits. The old phone is gone, so the only exit is paying the balance or using a rival payoff.
4. **Next Up Anytime**: Cancel it any time to stop the $10/month. It is not needed to leave, and the money never paid down the phone.
5. **Locked phone**: Pay to zero, wait 48 hours (early payoff) or for the next bill cycle, then request at att.com/deviceunlock. Prepaid: 6 months of paid service (possibly 12; check). Or buy an unlocked phone or the new carrier's phone and sell the AT&T phone once unlocked.
6. **Grandfathered plan**: Price the old plan after the 2026 increases against a rival. The old plan is lost either way once you change it, so compare totals, not features.
7. **AutoPay / employer discounts**: These are AT&T-only perks. Rivals have their own AutoPay and employer programs, so compare post-discount prices.
8. **AT&T Fiber + bundle**: No contract. Cancel and return the gateway within 21 days (get a receipt) to avoid the $150-$200 fee. If you move only wireless, budget for losing the bundle discount (about $20/mo, unconfirmed), or move both.
