# Prompts for Claude in Chrome: price check on sites that block automated fetches

Use these in Claude in Chrome (the browser extension), in your own browser. They are read-only: Claude only opens public pages and reads them. It doesn't log in, sign up, fill in your address, or click "add to cart".

Run them one at a time and paste each answer back into the Claude Code chat. If a site asks for a ZIP code to show prices, use **35805** (Huntsville, AL) so the results are consistent.

---

## Prompt 1: Mint, Tello, Red Pocket

```
I'm fact-checking a free consumer website that compares phone plans. Please open each page below in my browser, read it, and tell me whether each figure matches what the carrier's own page says today. Read only: don't log in, sign up, enter personal details, or add anything to a cart. If a page needs a ZIP, use 35805. If a price depends on AutoPay, a promo, or paying for several months up front, say so.

For every line, answer in exactly this format:
CARRIER | PLAN | FIELD | OUR FIGURE | MATCH / DIFFERENT / NOT SHOWN | WHAT THE PAGE SAYS (short quote) | URL

1) Mint Mobile: https://www.mintmobile.com/plans/ and https://www.mintmobile.com/international-roaming/
   Plan: Unlimited
   - Price: $30 per line per month (1 to 5 lines: $30/$60/$90/$120/$150), plus taxes. Say what term (monthly vs 3/6/12 months up front) gives that price, and the monthly price on a 1-month term.
   - High-speed (premium) data before slowdown: 50GB
   - Hotspot: 20GB
   - Video quality: 480p
   - Canada/Mexico: free calls from the US to Mexico and Canada; in Canada unlimited talk/text and 3GB high-speed data
   Also list any other Mint unlimited plan offered today, with price.

2) Tello: https://tello.com/ (plans page) and https://tello.com/help_center/plans-pricing/what-s-included-in-my-tello-plan
   Plan: Unlimited
   - Price: $25 per line per month, plus taxes
   - Hotspot: 10GB
   - Premium/priority data: none
   - Video quality: 480p
   - International: free calls from the US to 60+ countries; Canada/Mexico roaming is pay-per-use

3) Red Pocket: https://www.redpocket.com/ (find the "GSMA" plans, which run on AT&T's network)
   Plan: Premium Unlimited (GSMA)
   - Price: $30 per line per month, plus taxes. Note the price on monthly vs annual terms.
   - High-speed data before slowdown: 50GB
   - Hotspot: 10GB
   - Confirm this plan uses the AT&T network ("GSMA" SIM)
```

## Prompt 2: Spectrum Mobile, Xfinity Mobile

```
I'm fact-checking a free consumer website that compares phone plans. Please open each page below in my browser, read it, and tell me whether each figure matches what the company's own page says today. Read only: don't log in, sign up, enter an address, or add anything to a cart. If a page insists on an address or ZIP before showing prices, use ZIP 35805 only. If it wants a street address, say "needs address" and move on.

For every line, answer in exactly this format:
CARRIER | PLAN | FIELD | OUR FIGURE | MATCH / DIFFERENT / NOT SHOWN | WHAT THE PAGE SAYS (short quote) | URL

1) Spectrum Mobile: https://www.spectrum.com/mobile/plans , https://www.spectrum.com/policies/mobile-broadband-disclosures , https://www.spectrum.com/mobile/switch
   a) Unlimited: $30 per line per month (1 to 5 lines $30/$60/$90/$120/$150), plus taxes. Requires Spectrum Internet. Premium data: 30GB. Hotspot: 5GB. Video: 480p. Calling to Canada & Mexico: 2,000 min/mo.
   b) Unlimited Plus: $40 per line ($40/$80/$120/$160/$200), plus taxes. Premium data: 50GB. Hotspot: 10GB. Video: 720p. Unlimited talk/text in 215+ countries.
   c) Unlimited Premium: note its price, premium data, hotspot and video.
   d) Phone balance buyout ("switch" offer): up to $500 per line, 2 to 5 lines, $2,500 max per account, paid as a Visa Reward Card, needs Spectrum Internet. Confirm each part and quote the conditions.
   Also note any "Spectrum One" or bundle price that changes these, and whether prices differ with AutoPay.

2) Xfinity Mobile: https://www.xfinity.com/mobile/plans
   a) Unlimited plans: list every unlimited plan offered today with the price per line for 1 to 5 lines, the premium-data amount, hotspot and video quality.
   b) We currently show "Mobile Select" at $30 per line and "Mobile Plus" at $45 per line, both requiring Xfinity Internet. Say whether those names and prices still exist.
```

## Prompt 3: AT&T Fiber prices (the open question)

```
I'm fact-checking a free consumer website. I need to settle one question about AT&T Fiber prices. Read only: don't log in, enter an address, or start an order.

Open:
- https://about.att.com/story/2026/new-att-fiber-plans.html (AT&T's June 2026 announcement)
- https://www.att.com/internet/fiber/

Our site says: since June 7, 2026, AT&T Fiber costs $50 (300 Mbps), $65 (500), $80 (1 Gig) and $125 (5 Gig) a month with AutoPay. The lower prices of $35 / $50 / $60 / $100 apply ONLY to customers who also have eligible AT&T postpaid wireless (phone) service.

But att.com/internet/fiber seems to show $35 / $50 / $60 / $100 as a 12-month price for new customers, not as a price tied to having AT&T phone service.

Please answer:
1. What exactly does each page say the lower prices are for? Quote the sentences, including the fine print or footnotes.
2. Is the lower price (a) only with AT&T wireless, (b) a 12-month new-customer promotion for anyone, or (c) both, i.e. 12 months, then only with wireless?
3. What does someone pay after 12 months if they do NOT have AT&T wireless?
4. Is there any equipment fee, installation fee or contract?
Format each finding as: FIELD | OUR FIGURE | WHAT THE PAGE SAYS (quote) | URL
```

## Prompt 4: loose ends (optional, about 10 minutes)

```
I'm fact-checking a free consumer website that compares phone plans. Read only: don't log in, sign up, or enter personal details. Use ZIP 35805 if asked.

For every line, answer in exactly this format:
CARRIER | PLAN | FIELD | OUR FIGURE | MATCH / DIFFERENT / NOT SHOWN | WHAT THE PAGE SAYS (short quote) | URL

1) Total Wireless: https://www.totalwireless.com/plans
   We list "Total Base 5G Unlimited" ($40 for 1 line) and "Total 5G+ Unlimited" ($60 for 1 line with AutoPay). Are those plans still sold? List every unlimited plan offered today with prices for 1 to 5 lines (say whether taxes and fees are included), hotspot and video quality.

2) Metro by T-Mobile: https://www.metrobyt-mobile.com/phone-plans
   Our "Flex Unlimited" figures: $50 for 1 line, $120 for 4 lines with AutoPay, taxes and fees included. Give the price for 1 to 5 lines with and without AutoPay, and whether Mexico/Canada use is included on the $50 plan.

3) Consumer Cellular: https://www.consumercellular.com/shopping/choose/plan
   Is there an unlimited plan for people under 50? We list "Unlimited (18+)" at $60/$80/$100/$120/$140 for 1 to 5 lines with 50GB before slowdown. Also check the 50+ unlimited plan's price and high-speed data for 1 and 2 lines, and video quality if stated.

4) Boost Mobile: https://www.boostmobile.com/plans
   Plan: Unlimited Premium. How many GB of hotspot are included? We say 50GB.

5) Verizon: https://www.verizon.com/plans/unlimited/
   Do Unlimited Plus and Unlimited Ultimate say all data is "premium" or "priority" data, with no deprioritization at any usage level? Quote the wording, including the plan's network management disclosure if linked.

6) Verizon switching offer: does Verizon currently advertise paying off your old phone or a switcher credit when you bring your number? Look on https://www.verizon.com/deals/ and https://www.verizon.com/plans/unlimited/. Quote the amount and conditions, or say "none found".
```

---

## What happens next

Paste each answer into the Claude Code chat. Claude will:
- fix every DIFFERENT figure in the site data, with the page's own quote and today's date;
- remove the "unconfirmed" mark from figures you confirmed;
- record each result, with its quote, in `price-verify.json` alongside the automated check;
- rerun data validation and all the browser tests, then update the preview.

---

## Prompt 5: Verizon Simplicity Plan

```
I'm fact-checking a free consumer website that compares phone plans. Read only: don't log in, sign up, enter personal details, or add anything to a cart. Use ZIP 35805 if asked. Open the plan's details, fine print, footnotes and the "Broadband Facts" label if there is one.

Page: https://www.verizon.com/plans/unlimited/ (the "Simplicity Plan")

For every line, answer in exactly this format:
FIELD | WHAT THE PAGE SAYS (short quote) | MATCHES OUR NOTE? (yes / no / not shown) | URL

Our note so far: "$30 for 1 line, $100 for 4 lines ($25/line), after AutoPay and a $15/mo switch discount."

1. Monthly price for 1, 2, 3, 4 and 5 lines: with AutoPay and the switch discount, and without them. Use the line-count selector if there is one.
2. Which discounts are included in the headline price: AutoPay (how much, and does it need a bank account or debit card?), paper-free billing, and the switch discount.
3. The switch discount: how much it is, who qualifies (new customers only? must port a number from another carrier?), and how long it lasts (months, or while you keep the plan?). What's the price after it ends?
4. Is there a price lock or guarantee, and for how long?
5. Taxes and fees: included or extra? Is there an "Administrative and Telco Recovery Charge" or similar per-line fee, and how much? Activation or connection charge per line?
6. Data: is any data "premium" or "priority"? Is there a point (GB) after which speeds may slow or data is deprioritized? Quote the network management wording.
7. Hotspot: included? How many GB, and what speed after?
8. Video quality (SD/480p/720p/HD).
9. 5G: does it include 5G Ultra Wideband, or only regular 5G/4G LTE?
10. Canada/Mexico: talk, text and data included?
11. Can you bring your own phone? Is it prepaid or postpaid?
12. Anything else in the fine print a customer should know (contract, credit check, new-line requirement, limits on number of lines).
```

## Prompt 6: last unconfirmed figures (optional, about 10 minutes)

```
I'm fact-checking a free consumer website that compares phone plans. Read only: don't log in, sign up, enter personal details, or add anything to a cart. Use ZIP 35805 if asked. Check line-count selectors, plan details and fine print.

For every line, answer in exactly this format:
CARRIER | PLAN | FIELD | OUR FIGURE | MATCH / DIFFERENT / NOT SHOWN | WHAT THE PAGE SAYS (short quote) | URL

1) Boost Mobile: https://www.boostmobile.com/plans
   a) Unlimited Premium: our prices are $60 / $120 / $180 / $240 / $300 for 1-5 lines with AutoPay (no multi-line discount assumed). Give the real price for 1-5 lines, with and without AutoPay. Are taxes and fees included?
   b) Unlimited (the cheaper plan): our prices are $25 / $50 / $75 / $100 / $125. Same questions.
   c) Any activation fee per line?

2) Spectrum Mobile: https://www.spectrum.com/mobile/plans (open the FAQ)
   Unlimited Plus Premium: the card shows $50/mo. What is the price for 1 line on its own, and for each added line? We assume $60 for 1 line and $50 a line with 2 or more.

3) T-Mobile: https://www.t-mobile.com/cell-phone-plans
   T-Mix Saver: we show $45 for 1 line and $80 for 2 lines with AutoPay ($55 / $100 before AutoPay), 2 lines maximum. The plan card also shows a sale price of $30 (1 line) / $65 (2 lines). What is that sale price: who gets it, how long does it last, and what are the conditions? Is the 2-line maximum correct?

4) Consumer Cellular: https://www.consumercellular.com/shopping/choose/plan
   a) Is there an activation or connection fee per line? How much?
   b) What monthly taxes or fees are added (any named per-line fee)?
   c) Does the site say which network you get (AT&T or T-Mobile), or let you choose?

5) Red Pocket: https://www.redpocket.com/plans-gsma
   a) Is there an activation fee or SIM fee? How much?
   b) Taxes and fees: added at checkout? Any named per-line fee?
   c) Is there a multi-line or family discount for the $30 Premium (GSMA) plan?
```
