# P2-3. Lock-in and switching: counter-arguments, a 'When should I leave?' calculator, and a personalized checklist

Prepared 2026-12-08. Built on R2 (`data/lockin.json`), A3 (`data/switching.json`), R5 and C1, plus one web search to settle whether T-Mobile Keep & Switch covers Essentials (it does, according to T-Mobile's switch page). The machine-readable version is `P2-3-lockin.json`; it parses, and it is what this file is rendered from.

**What `verified` means.** `true` means a named primary page (AT&T, T-Mobile, FCC, Verizon) supports the figure, or we computed it from our own `plans.json` and `taxes.json`. Caveat: R2 and A3 read AT&T and FCC pages only through search excerpts, so open each link once before publishing. `false` means the research flagged the figure as conflicting, anecdotal, undated or secondary.

## Key findings

1. **The phone itself costs the same whether you leave or stay.** AT&T financing is 0% APR with no ETF, so installments paid plus the balance due always add up to the same amount. Only three things change the answer: the promo credits you forfeit, the payback you collect, and the monthly price gap.
2. **Rule of thumb:** with no payback, wait only if your monthly credits are larger than your monthly savings (A − R). On single-line and family unlimited plans moving to Visible, US Mobile or Mint, the savings run $67–$101 a month above the credit, so **leave now** wins in both promo examples.
3. **A payback program is not automatically the best deal.** In both examples, T-Mobile pays back most or all of the balance, but Visible is cheaper every month and catches up after 17 months (single line) or 22 months (family).
4. **The waiting math changes at the cap.** While a balance is above $800, each month of waiting doesn't shrink the payback. Once it is below the cap, every installment you pay is payback you lose.
5. **Data/app issues to fix (not edited here):** (a) `app.js` `phone()` computes `covered = min(owe/lines, kp)*lines`. That spreads one balance across every line and ignores the 4-line cap, so in Example 2 it shows $1,381.67 covered where the per-phone cap gives $1,265. (b) In `plans.json`, `kp: 800` is set only on T-Mobile Experience More and Beyond. T-Mobile's switch page and `switching.json` say Essentials and Essentials Saver qualify too. (c) The wizard asks only for total `owe`, so the calculator needs per-phone balance, credits left and credit amount as optional refinements.

## 1. Claim cards

Each card fills C1's myth component (myth → short answer → proof chip → "when it IS true").

### L1-owe-balance: "My phone isn't paid off."

- **Who it's true for:** Anyone with an AT&T installment balance. The money is real: the whole balance lands on the final bill. It is a cash-flow problem, not an extra cost, because the plan is 0% APR and there is no early termination fee on installment agreements.
- **Headline:** Leaving adds nothing to your phone cost. It moves the due date.
- **Body:** AT&T phones are financed at 0% over 36 months. Leave, and the rest of the balance is due on your last bill; stay, and you pay the same total in pieces. There is no early-termination fee on installment plans. The only question is whether you can cover the balance now, and whether someone else will pay it back.
- **Proof:**
  - AT&T phone financing is a 36-month, 0% APR installment plan — **36 months, 0% APR**. Source: https://www.att.com/ecms/campaigns/consumer/upperfunnel/next/faq/default/_jcr_content.content.html (as of 2026-12-08; verified: true)
  - Remaining balance is due immediately on cancel and appears on the final bill; no ETF on installment agreements — **balance due at once, $0 ETF**. Source: https://www.att.com/support/article/wireless/KM1395721 (as of 2026-12-08; verified: true)
- **Concession:** If you can't cover the balance this month, the timing problem is real. A rival payback (T-Mobile) still makes you front the cash, and a US Mobile/PayPal advance is a loan you repay. If your phone is on a promo, leaving also ends the credits (see L3).
- **Personalize:** Show when owe > 0. Insert the user's balance: 'You owe {usd(owe)}. Leaving now: {usd(owe)} due on your last AT&T bill. Staying: the same {usd(owe)}, spread over the months left.' If calculator months-left is known, add '{usd(owe/n)} a month'.
- **Placement:** Results, phone card note (replaces today's owe note in app.js phone()); myth slot M4 in C1; learn.html#phone-balance
- **Calc:** Opens the When-should-I-leave calculator prefilled with B = owe. Uses cash_upfront output.

### L2-payoff-offers: "I can't afford to pay off my phone to leave."

- **Who it's true for:** People without the balance in savings. Every payback program pays after you switch, and T-Mobile's pays by prepaid card, not cash.
- **Headline:** T-Mobile pays back up to $800 a line. You front it first.
- **Body:** T-Mobile's Keep & Switch reimburses up to $800 per line on a virtual prepaid Mastercard, including on its cheaper Essentials plans. You pay AT&T first, switch, then upload AT&T's final bill. The card arrives about 15 days later. No cash on hand? US Mobile offers a 0% PayPal advance up to $1,000.
- **Proof:**
  - T-Mobile Keep & Switch: up to $800 per line by virtual prepaid Mastercard, any eligible plan including Essentials — **$800/line**. Source: https://www.t-mobile.com/support/new-to-tmobile/keep-and-switch (as of 2026-05 (T-Mobile page, undated; re-check); verified: true)
  - Card typically issued after 'Day 15'; no cash access; expires end of month 6 — **~15 days; 6-month expiry**. Source: https://www.t-mobile.com/support/new-to-tmobile/keep-and-switch (as of 2026-05; verified: true)
  - Line cap differs across T-Mobile pages — **4 or 8 lines**. Source: https://www.t-mobile.com/switch/keep-phone-switch-from-verizon-or-att (as of 2026-12-08; verified: false)
  - US Mobile 'Free Your Phone': 0% PayPal advance, $1,000 lifetime per person, must be repaid — **$1,000**. Source: https://www.usmobile.com/help/docs/getting-started/free-your-phone (as of 2026-12-08; verified: true)
- **Concession:** The card is not cash, expires in 6 months, and only covers what AT&T's final bill documents. It ties you to T-Mobile, whose cheapest plan may cost more than Visible or Mint. Over 17-22 months the cheaper plan can beat the payback (see worked examples). Verizon's payback terms for Dec 2026 are unverified.
- **Personalize:** Show when owe > 0. Per-phone cap: 'Of your {usd(owe)}, T-Mobile would pay back up to {usd(sum(min(B_j,800)))}' (requires per-phone balances; with only a total, show 'up to $800 a phone' rather than app.js's owe/lines split). Show breakeven months vs cheapest plan from calculator.
- **Placement:** Results phone card (top plan or the payback plan row); checklist step payoff-plan
- **Calc:** Payback program model in calculator (programs[]), breakeven_vs_cheapest output.

### L3-promo-credits: "I'd lose my promo credits."

- **Who it's true for:** Anyone on a 'free' or discounted phone deal. Leaving early does forfeit every remaining credit. Waiting is the right call only when your monthly credit is bigger than what switching saves you each month.
- **Headline:** Your credit is about $30 a month. Does switching save more?
- **Body:** Promo credits stop when you leave, so each month you stay 'earns' one credit. Each month you stay also costs the gap between AT&T and the cheaper plan. If that gap is bigger than your credit, leaving now wins. For most people on unlimited plans, it is. Our calculator does the month-by-month math.
- **Proof:**
  - Cancel service and 'credits stop and device balance is due' — **credits end on cancel**. Source: https://about.att.com/story/2026/google-pixel-11.html (as of 2026; verified: true)
  - $1,100 iPhone 17 Pro deal paid as 36 monthly credits — **$30.56/month**. Source: https://about.att.com/story/2025/apple-holiday-deals.html (as of 2025-11; verified: true)
  - Single line: AT&T Unlimited Premium 2.0 vs Visible, out the door (national avg tax 28.81%) — **$122.36 vs $25.00: gap $97.36 > $30.56 credit**. Source: data/plans.json + data/taxes.json (computed by us) (as of 2026-12-07; verified: true)
- **Concession:** If the only plan you'd accept saves less than your credit (for example a premium plan that never slows down), waiting until the credits end really is cheaper. The calculator will say 'wait' and give you the month. Credits can also stop if you downgrade or pay off early while you stay.
- **Personalize:** Show when the user ticks 'I'm on a free-phone deal' or enters a monthly credit. Fill: 'Your credit: {usd(C)}. What switching saves: {usd(A-R)} a month. Verdict: {leave now | wait N months}.'
- **Placement:** Results, below the savings headline when credits > 0; calculator header; learn.html#promo-credits
- **Calc:** Core: marginal_cost_of_waiting = (A - R) - sum(C_j active) - dP. Verdict and wait_months from calculator.

### L4-free-phone: "My phone was free, so I'd be throwing that away."

- **Who it's true for:** Nobody gets a free phone outright; the discount exists only if you stay 36 months. People within a few months of the end lose little.
- **Headline:** It wasn't free. It was a 36-month loan with a stay bonus.
- **Body:** AT&T's 'free' iPhone was sold at full price on a 36-month plan, and the discount arrives as 36 bill credits. At month 12 of a $1,100 deal, walking away costs $733.33; at month 24, $366.67. AT&T built it so every month you stay makes leaving look costlier. Price the months ahead, not the deal behind you.
- **Proof:**
  - 'Req's $1100 for phone ... on 0% APR 36-mo. installment plans' with 36 monthly credits and eligible trade-in — **$1,100 / 36 credits**. Source: https://about.att.com/story/2025/apple-holiday-deals.html (as of 2025-11; verified: true)
  - Walk-away cost of the $1,100 deal — **$733.33 at month 12; $366.67 at month 24**. Source: docs/research/why-att/R2-lock-in.md (as of 2026-12-08; verified: true)
  - AT&T says free-phone deals are 'fulfilled through monthly bill credits' — **36 credits**. Source: https://www.att.com/deals/holiday-gift-guide (as of 2026; verified: true)
- **Concession:** Your traded-in phone is gone, and its value was paid as credits too. If you're 3-4 months from the end, the credits left are small and waiting is cheap; the calculator shows it.
- **Personalize:** If calculator has k (credits left) and C: 'You've had {36-k} credits; {k} are left, worth {usd(k*C)}.'
- **Placement:** learn.html#free-phone; 'What's the catch?' panel when credits > 0
- **Calc:** forfeited_credits_now = sum(C_j * k_j).

### L5-locked: "My phone is locked to AT&T."

- **Who it's true for:** True for every AT&T phone that isn't paid off or is under 60 days old. AT&T won't unlock a phone with any balance (deployed military excepted).
- **Headline:** Paid off means unlockable. AT&T can't keep it locked after that.
- **Body:** AT&T unlocks postpaid phones once the balance is $0, the phone is over 60 days old, and the account isn't past due. Pay off, wait 48 hours, request at att.com/deviceunlock; approval usually takes minutes. Many Apple, Samsung and Google phones unlock on their own. Check: iPhone Settings > General > About > Carrier Lock.
- **Proof:**
  - Postpaid unlock: balance $0, bought 60+ days ago, not past due — **$0 balance, 60 days**. Source: https://www.att.com/support/article/wireless/KM1008728/ (as of 2026-06-29; verified: true)
  - After an early payoff, wait 48 hours before requesting — **48 hours**. Source: https://www.att.com/support/article/wireless/KM1008728/ (as of 2026-06-29; verified: true)
  - Verizon phones bought on/after 2026-01-27 stay locked until paid off — **locked until paid**. Source: https://www.verizon.com/about/consumer-safety/device-unlocking-policies (as of 2026-01; verified: true)
  - No federal 60-day unlock rule; FCC WT Docket 24-186 still open — **no final rule**. Source: https://docs.fcc.gov/public/attachments/DA-26-43A1.pdf (as of 2026-06; verified: true)
- **Concession:** Unlocking costs the full balance, so for a promo phone it means losing the rest of the credits. Don't pay off a promo phone just to test another network: if you then stay, the credits are gone. Buying a new phone from Verizon locks you again; bring your own phone where you can.
- **Personalize:** owe > 0: 'Your phone will unlock after you pay {usd(owe)}.' owe = 0: 'Your phone is probably already unlocked; check Carrier Lock.' If credits > 0, add the don't-pay-off-to-test warning.
- **Placement:** Checklist step check-lock / payoff-unlock; glossary 'unlock'; learn.html#unlock
- **Calc:** None directly; calculator's cash_upfront is the unlock price.

### L6-number: "I'll lose my phone number."

- **Who it's true for:** Only people who cancel AT&T before the new carrier finishes the port, or whose number is disconnected first. Owing money does not let AT&T keep the number.
- **Headline:** Your number is yours by federal rule. Just don't cancel first.
- **Body:** Federal rules let you take your number to any carrier, and simple ports must finish within one business day; wireless ports usually take minutes to hours. AT&T charges nothing to port out and can't refuse because you owe money. The new carrier starts the port. The port itself closes your AT&T line.
- **Proof:**
  - Simple ports must complete within one business day — **1 business day**. Source: https://www.law.cornell.edu/cfr/text/47/52.35 (as of 2009 rule, checked 2026-12-08; verified: true)
  - Old carrier can't refuse a port even if you owe money; don't end old service first. Source: https://www.fcc.gov/guides/portability-keeping-your-phone-number-when-changing-service-providers (as of 2026-12-08; verified: true)
  - AT&T charges no port-out fee — **$0**. Source: https://www.att.com/support/article/wireless/KM1447526/ (as of 2026-12-08; verified: true)
  - AT&T: canceling with your old provider cancels the number transfer. Source: https://att.com/wireless/transfer-your-number (as of 2026-12-08; verified: true)
- **Concession:** It can go wrong: cancel AT&T first, leave Wireless Account Lock on, or let the 4-day PIN expire, and the port fails or the number can be lost. Landline (AT&T Phone) ports are slower.
- **Personalize:** lines > 1: 'One transfer PIN covers all {lines} numbers; port them in one sitting.' Bundle/internet: 'Keep an AT&T Phone landline active until the new provider ports it.'
- **Placement:** Next to 'Start my switch checklist' CTA (C1 slot M3); checklist steps pin/port
- **Calc:** none

### L7-hassle: "Switching is a hassle."

- **Who it's true for:** Partly true for families with financed phones plus AT&T internet: there are 10-15 steps and a gateway to return. For a single paid-off phone it is closer to half an hour.
- **Headline:** About 30 minutes for a paid-off phone. The port does the cancelling.
- **Body:** Get your account number and transfer PIN, sign up with the new carrier, and it moves your number. AT&T closes the line automatically, with no call to retention. Our checklist shows only the steps that apply to you, in order. People who actually switched report it was easier than they expected.
- **Proof:**
  - Wireless-to-wireless ports often finish in minutes to hours — **minutes to hours**. Source: https://www.fcc.gov/guides/portability-keeping-your-phone-number-when-changing-service-providers (as of 2026-12-08; verified: true)
  - A port-out closes the AT&T line automatically. Source: https://forums.att.com/conversations/wireless-account/ported-to-tmobile/5defd080bad5f2f606db1798 (as of forum, anecdotal; verified: false)
  - Non-switchers who think it's too much effort vs switchers who found it 'very easy' (New Zealand survey) — **27% of non-switchers**. Source: https://www.consumer.org.nz/articles/is-it-time-to-switch-mobile-providers (as of undated; verified: false)
- **Concession:** Financed phones add payoff, unlock and claim steps; AT&T internet adds a gateway return within 21 days ($150 if missed). The hassle is front-loaded, but it isn't zero.
- **Personalize:** Show the personalized checklist count and time: '{n} steps, about {t} for you.' (sum of step times from switching.json for the steps the rules select).
- **Placement:** Checklist header and C1 slot M3
- **Calc:** none

### L8-family: "Moving the whole family is too complicated."

- **Who it's true for:** Real when one person holds the account and others won't cooperate, or when only some lines move: AT&T hasn't published how it reprices lines left behind.
- **Headline:** One PIN moves every line on the account in one sitting.
- **Body:** AT&T gives one Number Transfer PIN per account, and it covers every number. The account holder gets it, the new carrier ports all lines in the same session, and each AT&T line closes as it ports. Phones with balances can each be paid off and reimbursed per line.
- **Proof:**
  - 'The PIN will be the same for all numbers on the account'; expires in 4 days — **1 PIN, 4 days**. Source: https://www.att.com/support/article/wireless/KM1447526/ (as of 2026-12-08; verified: true)
  - Only users with primary online access can request the PIN — **account holder**. Source: https://www.business.att.com/support/articles/000107835 (as of 2026-08-21; verified: true)
  - Retired multi-line plans rose up to $20 per account in April 2026; repricing after a partial port undocumented — **+$20/account**. Source: https://www.att.com/support/article/wireless/000118790/ (as of 2026-03; verified: false)
- **Concession:** Splitting the family (some lines stay) can raise the price of the lines left at AT&T, and nobody has documented by how much. Get AT&T's new price in writing first, or move everyone.
- **Personalize:** lines > 1 only. If per-phone balances differ, show which phones owe and the per-phone payback.
- **Placement:** Results when lines > 1; checklist steps pin/port/verify
- **Calc:** Per-phone mode of the calculator (phones[]).

### L9-timing: "The timing is never right; I'll do it later."

- **Who it's true for:** True only when your monthly promo credit is bigger than your monthly savings (then waiting until the credits end is cheaper), or when you can't cover the balance this month.
- **Headline:** Every month you wait costs you the gap. Here's your number.
- **Body:** For a single line moving from AT&T Unlimited Premium to Visible, each month you wait costs about $97 before any phone credit, or $67 after a $30.56 credit. There is no 'right season': the right day is 3-5 days before your AT&T bill closes, in whichever month the calculator picks.
- **Proof:**
  - Single line, AT&T Unlimited Premium 2.0 out the door vs Visible — **$122.36 vs $25.00**. Source: data/plans.json + data/taxes.json (computed by us) (as of 2026-12-07; verified: true)
  - AT&T has no price lock on postpaid plans — **no price lock**. Source: https://www.reconanalytics.com/promises-versus-prices-five-carriers-one-question/ (as of 2026-01; verified: false)
  - AT&T admin fee raised to $4.99/line — **$4.99/line from 2026-08-05**. Source: https://www.att.com/legal/terms.otherWirelessFeeSchedule.html (as of 2026-08; verified: true)
- **Concession:** If the calculator says 'wait', we mean it: we'll show the month and you can set a reminder. Also wait if you're mid-trip abroad or a port would land on a day you need your phone for two-factor codes.
- **Personalize:** Always computable from bill and best plan: 'Waiting costs you {usd(max(0, A-R-sum C))} a month.' With calculator verdict 'wait N', swap headline to 'Wait {N} months. Then go.'
- **Placement:** Results headline sub-line; checklist step time-port; exit-intent/'Remind me later' button
- **Calc:** marginal_cost_of_waiting and verdict outputs.

### L10-pay-twice: "I'll pay twice the month I switch."

- **Who it's true for:** True if you port early in the AT&T cycle: AT&T doesn't prorate, so the rest of the cycle is wasted. Nearly false if you port 3-5 days before the cycle closes.
- **Headline:** Port 3-5 days before your bill closes and the overlap is tiny.
- **Body:** AT&T charges the whole bill period no matter when you leave. So the date matters, not the month. Port on day 2 of a 30-day cycle and you waste 28 days of AT&T; port on day 26 and you waste 4. Your cycle dates are at the top right of page 1 of your bill.
- **Proof:**
  - Mid-period cancellations are not prorated: 'you're responsible for the entire period' — **full cycle**. Source: https://www.att.com/support/article/my-account/KM1008472/ (as of 2026-12-08; verified: true)
  - Wasted AT&T days on a $96.59 bill: port day 2 vs day 26 of 30 — **$90.15 vs $12.88**. Source: data/plans.json + data/taxes.json (computed by us) (as of 2026-12-07; verified: true)
- **Concession:** If the port slips past the close, AT&T bills another full cycle. That's why we say 3-5 days early, not the last day. SCRA-covered servicemembers may get proration.
- **Personalize:** If user enters cycle close day: 'Port between {close-5} and {close-3}.' Waste = A*(D-d)/D.
- **Placement:** Checklist step time-port; calculator 'leave date' output
- **Calc:** cycle_waste = A * (D - d) / D; slip_risk = A.

### L11-test-first: "What if the new carrier doesn't work at my house and I'm stuck?"

- **Who it's true for:** A fair worry where coverage is uneven. Trials need an unlocked phone, so people with a balance can't test on their own phone without paying off.
- **Headline:** Test it free for 15-30 days before you move anything.
- **Body:** Verizon and T-Mobile offer free 30-day trial eSIMs, and Visible offers 15 days. Your AT&T number stays on, and the trial runs as a second line. Test home, work and your commute. Nothing ports until you decide.
- **Proof:**
  - Verizon free trial eSIM, no credit card — **30 days**. Source: https://www.verizon.com/plans/free-trial (as of 2026-12-08; verified: true)
  - T-Mobile Trial via T-Life app (replaced 90-day Network Pass) — **30 days**. Source: https://www.t-mobile.com/support/coverage/t-mobile-trial (as of 2025-07; verified: true)
  - Visible free eSIM trial (2023 terms) — **15 days**. Source: https://www.androidcentral.com/phones/carriers/visible-extends-esim-free-trial-android (as of 2023; verified: false)
- **Concession:** The phone must be unlocked and support eSIM; trials are once per 12 months. If you owe on a promo phone, borrow an unlocked phone for the trial instead of paying off early.
- **Personalize:** Trial brand follows the chosen plan's network (V: Verizon/Visible trial; T: T-Mobile trial). owe > 0 with credits: show 'borrow a phone' variant.
- **Placement:** Results card next to coverage verdict; checklist step trial
- **Calc:** none

## 2. "When should I leave?" calculator

### Inputs

| id | what | default |
|---|---|---|
| `bill` | Your AT&T bill each month  Total you pay including phone payments and after credits. Toggle bill_excludes_phones if the user entered service only. | "S.bill from wizard" |
| `bill_excludes_phones` |    | false |
| `phones` | Phones you still owe on (B: payoff balance shown on bill/app (usd); k: credits left (months, 0 if no promo); C: monthly promo credit (usd, 0 if none; default B/k when user ticks 'free-phone deal'); n: installments left (months; default k if k>0 else ask, fallback 18))  | "one phone with B = S.owe (simple mode)" |
| `alt_plans` | Best alternative price(s) (name: string; R: monthly out-the-door for all lines (usd); program: program id or null; one_time: activation/SIM fees (usd, default from plans.json act*lines))  | "from results rows for S.lines: (a) cheapest row b.month; (b) cheapest row whose carrier has a payback program" |
| `programs` | Rival payoff offers (id: string; form: card | bill_credits | advance; cap_line: usd per line; line_cap: lines; delay_days: days from claim to money (T-Mobile ~15); expiry_months: card expiry (T-Mobile 6); months: for bill_credits: months spread; verified: bool)  | "from data/switching.json payoff_programs" |
| `cycle` | AT&T bill cycle  D = cycle length; d = day of cycle the port completes. From 'cycle dates' on bill page 1. | {"D": 30, "d": "D-4"} |
| `final_cycle_credit` |   Conservative default: the credit for the cycle you port in is lost. Unconfirmed how AT&T treats it. | false |
| `horizon_T` |    | "max over phones of max(k_j, n_j) + 12, minimum 12" |
| `cash_now` | Cash you can spend on a payoff now (optional)   | null |
| `tie_margin` |    | 25 |

### Derived values

- `I_j` = B_j / n_j  (monthly installment; 0% APR so installments net out of totals)
- `A` = service-only AT&T monthly = bill - sum_j I_j + sum_j C_j   (or = bill if bill_excludes_phones)
- `B_j(w)` = max(0, B_j - I_j * w)  (balance due if you port at the end of cycle w; w=0 is the current cycle)
- `credits_received(w)` = sum_j C_j * min(w + f, k_j), f = 1 if final_cycle_credit else 0
- `P_o(w)` = card programs: sum over the line_cap largest B_j(w) of min(B_j(w), cap_line); advance: 0; bill_credits: 0 here, folded into R_eff = R - total/months for min(T-w, months) months (re-lock warning); no program: 0
- `cycle_waste` = A * (D - d) / D  (same in every scenario, shown separately)

### Formulas

Time is counted in AT&T bill cycles. w = 0 means porting near the end of the **current** cycle, which you pay for in full whatever you do, so it is left out as a sunk cost. Leaving at w means porting 3–5 days before cycle w closes.

- **cost_o(w):** `w*A + (T - w)*R_o + sum_j B_j - credits_received(w) - P_o(w) + one_time_o   for 0 <= w < T`
- **cost_stay(T):** `T*A + sum_j B_j - credits_received(T)`
- **note_on_installments:** Total installments + final balance always equal sum_j B_j, so the phone itself costs the same in every scenario; only credits, payback and the monthly price gap change the answer.
- **marginal_cost_of_waiting(w):** `cost_o(w+1) - cost_o(w) = (A - R_o) - sum_{j: w+f < k_j} C_j + sum_{j in paid lines: B_j(w+1) <= cap_line} min(I_j, B_j(w))   [last term = payback lost because the balance shrank under the cap]`
- **rule_of_thumb:** No payback: wait iff sum of active credits C > A - R. With payback and balance > cap: waiting is cheaper only while (A - R) < sum C, and only until the balance falls to the cap.
- **optimum:** `For each option o, w*_o = argmin_{w in 0..W} cost_o(w), W = max_j k_j (searching past the last credit never helps). Best = option and w with lowest cost; if cost(0) - cost(w*) < tie_margin, recommend leave now.`
- **cash_upfront(w):** `sum_j B_j(w) + R_o first month (+ one_time_o). Paid before porting because AT&T won't unlock with a balance.`
- **money_back(w):** `P_o(w), arriving about delay_days after the claim (T-Mobile: ~day 15 after activation, card, no cash access, expires end of month expiry_months)`
- **net_upfront(w):** `cash_upfront(w) - P_o(w)`
- **breakeven_vs_cheapest:** `if option o has payback and cheapest c does not: months = (P_o(0) - one-time diff) / (R_o - R_c); show 'the cheaper plan catches up after N months'`
- **leave_date:** `end of cycle w, porting on day d = D-5..D-3`
- **slip_risk:** `if the port completes after the cycle closes: + A (one more full AT&T cycle)`

**Why installments drop out:** total cash = w·A + Σ installments paid + Σ B_j(w) − credits − payback + (T−w)·R. Installments paid plus the balance due equals Σ B_j at 0%, which leaves `w·A + (T−w)·R + ΣB_j − credits(w) − P(w)`.

### Outputs

- verdict: 'Leave now' | 'Wait N months' (with the calendar month of leave_date)
- net_dollars: cost(0) - cost(w*) and cost_stay(T) - cost(best)
- forfeited_credits: sum_j C_j*(k_j - min(w+f,k_j))
- cash_upfront, money_back (form, date, expiry), net_upfront
- marginal_cost_of_waiting at w=0 ('each month you wait costs $X')
- breakeven_vs_cheapest for payback plans
- cycle_waste at the chosen d and slip_risk
- if cash_now < cash_upfront(0): suggest US Mobile 0% advance or the wait verdict for cash reasons, labeled 'cash, not cost'

### Edge cases

- Paid-off phones: phones = []; cost difference is w*(A - R) and verdict is leave now whenever R < A.
- Balance > cap: payback covers only cap_line; marginal waiting cost drops by I_j until B_j(w) <= cap.
- More financed phones than line_cap: pay back the largest balances first.
- Partial-credit promos (C < I, e.g. Galaxy 'from $5.99'): handled, since installments cancel.
- Partial-family split (some lines stay): not computed; AT&T repricing unknown. Show a note.
- Next Up Anytime ($10/line): included in bill; if verdict is stay/wait, tell user to cancel it and recompute A - 10.
- Bundle discount loss (if user keeps AT&T Fiber): add bundle_loss to R (about $20/mo, unconfirmed).
- Verizon payback terms unverified for Dec 2026: show as 'check current offer', not in best option by default.
- Do not use app.js's covered = min(owe/lines, kp)*lines: it spreads one balance over all lines and ignores line caps.

### Worked examples

Tax: national average 28.81% (`taxes.json`) on plans that don't include tax. Prices from `plans.json`, checked 2026-12-07. Credits are not received for the cycle you port in (conservative).

#### Single line, '$0' iPhone 17 Pro, month 10 of 36 credits

- $1,100 phone, 36 credits of $30.56 (AT&T 2025 holiday terms)
- 10 payments made: B = $794.44, k = n = 26, I = C = $30.56
- AT&T Unlimited Premium 2.0, 1 line: $90 + $4.99 fee, 28.81% avg tax = $122.36 (bill entered: $122.36, since installment and credit cancel)
- Options: Visible $25 taxes in, no payback; T-Mobile Essentials Saver $50 + $5.49 fee + tax = $71.48, Keep & Switch up to $800
- T = 26 + 12 = 38 months; final_cycle_credit = false; one-time fees ignored

| scenario / output | value |
|---|---|
| visible_leave_now | $1,744.44 |
| visible_wait_26 | $3,481.36 |
| tmobile_leave_now | $2,716.24 |
| stay_38 | $4,649.68 |
| marginal_cost_of_waiting_visible | $66.80 |
| marginal_cost_of_waiting_tmobile | $50.88 |
| verdict | Leave now for Visible: $1,736.92 less than waiting for the last credit, $2,905.24 less than staying 38 months |
| cash_upfront | $794.44 |
| forfeited_credits | $794.44 |
| tmobile_note | T-Mobile pays back the full $794.44 (net upfront $0) but costs $46.48/mo more than Visible; Visible catches up after 17.1 months |

#### Family of 4, two financed phones

- AT&T Unlimited Extra 2.0, 4 lines: $160 + 4 x $4.99, 28.81% tax = $231.81 service
- Phone 1: '$0' iPhone 17 Pro, month 6: B = $916.67, k = n = 30, C = I = $30.56
- Phone 2: iPhone 17 $929.99, no promo, month 18: B = $465.00, n = 18, I = $25.83, C = 0
- Bill entered = 231.81 + 30.56 - 30.56 + 25.83 = $257.64; derived A = $231.81
- Options: Visible 4 lines $100 taxes in; T-Mobile Essentials 4 lines $100 + 4 x $5.49 + tax = $157.10, payback min(B,800) per phone = $800 + $465 = $1,265
- T = 30 + 12 = 42

| scenario / output | value |
|---|---|
| visible_leave_now | $5,581.67 |
| visible_wait_30 | $8,619.30 |
| tmobile_leave_now | $6,714.87 |
| stay_42 | $10,201.02 |
| marginal_cost_of_waiting_visible | $101.25 |
| verdict | Leave now for Visible: $3,037.63 less than waiting for phone 1's last credit, $4,619.35 less than staying 42 months |
| cash_upfront | $1,381.67 |
| forfeited_credits | $916.67 |
| tmobile_note | T-Mobile: pay $1,381.67, get $1,265 back on a card (~day 15, expires month 6), net $116.67; but $57.10/mo more than Visible, which catches up after 22.2 months. The app's current owe/lines formula would show $1,381.67 covered; the per-phone cap gives $1,265. |
| sensitivity | If the plan the family would accept saved only $25/mo (R = $206.81) and had no payback, waiting until phone 1's credits end (30 months) saves $166.67 (30 x $5.56). With T-Mobile-style payback at the same price, leaving now still wins by $1,098.33. |

#### Paid-off phone, single line

- AT&T Unlimited Extra 2.0, 1 line: $70 + $4.99, 28.81% tax = $96.59
- phones = []
- Visible $25
- T = 12; cycle D = 30

| scenario / output | value |
|---|---|
| visible_leave_now | $300.00 |
| stay_12 | $1,159.08 |
| marginal_cost_of_waiting | $71.59 |
| verdict | Leave now: $859.08 a year; each month waiting costs $71.59 |
| cash_upfront | $25.00 |
| cycle_waste | port_day_2 $90.15, port_day_26 $12.88, slip_past_close $96.59 |

**Example 1 arithmetic.** Visible, leave now: 38 × $25 + $794.44 − $0 credits = $1,744.44. Wait 26 cycles: 26 × $122.36 + 12 × $25 + $794.44 − 26 × $30.56 = $3,481.36. Marginal cost of waiting = (122.36 − 25) − 30.56 = $66.80 a month, and 26 × 66.80 = $1,736.92. T-Mobile, leave now: 38 × $71.48 + 794.44 − 794.44 = $2,716.24. Because the balance is under the cap, each month of waiting also costs $30.56 of payback: (122.36 − 71.48) − 30.56 + 30.56 = $50.88 a month.

**Example 2 arithmetic.** Visible, leave now: 42 × $100 + ($916.67 + $465.00) = $5,581.67. T-Mobile, leave now: 42 × $157.10 + 1,381.67 − (800 + 465) = $6,714.87. Staying 42 cycles: 42 × 231.81 + 1,381.67 − 30 × 30.56 = $10,201.02. Phone 1 is above the cap until cycle 4 (B = $794.44). On T-Mobile, a month of waiting costs (231.81 − 157.10) − 30.56 + 25.83 (phone 2's payback lost) = $69.98, so the payback plan says leave now too.

**Example 3 arithmetic.** Cost difference = w × (96.59 − 25) = $71.59 × w. Cycle waste = A × (D − d)/D: day 2 → 96.59 × 28/30 = $90.15; day 26 → $12.88. Slipping past the close costs a full $96.59.

## 3. Personalized switch checklist rules

Step ids are from `data/switching.json`. Answers come from the wizard (`svc` w/i/b, `lines`, `owe`, `bund`) and from the calculator (credits, verdict, cash_now). Steps marked *proposed_new_steps* aren't in `switching.json` yet; they come from `lockin.json` and R2.

| if | show steps | order / variant / extra |
|---|---|---|
| always (svc in w,b) | account-number, check-lock, compat, account-lock, time-port, pin, port, verify, final-bill |  |
| svc in w,b AND owe == 0 | trial | Phone likely unlocked; trial on own phone. |
| owe > 0 | save-bill, payoff-plan, payoff-unlock | order: save-bill, payoff-plan, payoff-unlock, pin, port Payoff order trap: save-bill must be ticked before payoff-unlock can be ticked; red line: 'Download the bill that shows your payoff amount BEFORE you pay. Payback programs need it.' |
| owe > 0 AND chosen plan's carrier has a card payback program | claim-payoff | Insert per-phone payback = min(B_j, cap) and card timing/expiry; remind to file within the program's deadline (unconfirmed). |
| owe > 0 AND credits > 0 (calculator)  | trial | Trial on a borrowed unlocked phone. Red line: 'Don't pay off a promo phone just to test: if you stay, the credits are gone.' |
| owe > 0 AND credits == 0 | trial | Trial after payoff-unlock, before port. |
| owe > 0 AND cash_now < cash_upfront | payoff-plan | Show US Mobile 0% PayPal advance as funding option (advance, must be repaid). |
| calculator verdict == wait N | — | proposed_new_steps: Set a reminder for leave_date (local .ics download, no account), Don't pay off early or drop below the offer's minimum plan while you wait (AT&T KM1406013), Cancel Next Up Anytime if enrolled ($10/line, never pays down the phone) hide_until_leave_date: pin, port |
| lines > 1 | — | On pin/port: 'One PIN covers all {lines} numbers; expires in 4 days; port all in one session.' If the account holder is not the user: add 'Ask {account holder} for the PIN.' |
| lines > 1 AND user moves only some lines | — | Before port: 'Get AT&T's new price for the lines that stay, in writing.' (A3 partial-family note) |
| svc in i,b (has AT&T internet) | internet-install, internet-cancel, equipment | order: internet-install, internet-cancel, equipment Gateway return within 21 days at The UPS Store / FedEx Office, keep receipt ($150 gateway, $65 per extender). |
| svc == b AND user keeps AT&T internet but moves wireless | — | Note bundle discount loss (about $20/mo, unconfirmed) and add it to R in the calculator. |
| has AT&T Phone landline (new optional question) | internet-install | Let the new provider port the landline before cancelling; a scheduled-to-disconnect number may become unportable. |
| cycle dates known | time-port | Insert window: 'Port between day {D-5} and {D-3} of your cycle ({dates}).' |
| chosen plan network | trial | V -> Verizon 30-day trial (or Visible 15-day); T -> T-Mobile 30-day trial; VT -> either. |

**Default ordering** (owe > 0, AT&T internet, card payback chosen): save-bill → account-number → check-lock → compat → internet-install → payoff-plan → trial (variant) → internet-cancel → equipment → payoff-unlock → account-lock → time-port → pin → port → verify → final-bill → claim-payoff. A3's family timeline puts payoff about a week before the port, so the unlock can land in time.

**Payoff order trap.** If a user ticks payoff-unlock before save-bill, block the tick and show the red line. T-Mobile's card is based on the bill that shows the payoff amount, and once the balance is paid, the user may have lost that proof (A3, WhistleOut).

## 4. Open gaps
- T-Mobile line cap (4 vs 8) and claim deadline: conflicting or unconfirmed. Calculator default: 4 lines.
- Verizon payback for Dec 2026: unverified ($650 vs $800). Leave it out of best-option ranking until checked.
- Whether AT&T posts the promo credit for the cycle you port in: unknown. The calculator defaults to "lost", with a toggle.
- How AT&T reprices lines left behind after a partial-family port: undocumented.
- Consumer plan-downgrade wording that ends credits: not captured (R2).
