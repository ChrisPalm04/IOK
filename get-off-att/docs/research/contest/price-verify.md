# Price check against carriers' own pages (2026-12-08)

Every price and plan claim the site makes (204 items) was compared with the carrier's own web page, fetched by `pipeline/price_snapshot.py` with an honest user agent, one request per 3 seconds per host, no logins, cookies or work-arounds. The page text is saved in `pipeline/snapshots/`; the record for each claim, with the quote it rests on, is in `price-verify.json`. `python3 pipeline/price_verify_check.py` re-checks every quote against the snapshots.

**Results:** 129 MATCH, 18 DIFFERENT, 34 NOT_FOUND, 23 BLOCKED (of 204).

- MATCH: the carrier's page states the claimed value.
- DIFFERENT: the page states another value (listed first below).
- NOT_FOUND: no first-party page fetched states it (often the cited source was a third-party site, which this check does not fetch).
- BLOCKED: the carrier's site refused the request (403 or a challenge page), so nothing was read.

## DIFFERENT (all of them)

| # | Claim about | Site said | Carrier page says | Note | Page |
|---|---|---|---|---|---|
| 9 | AT&T Fiber Fiber 300 | $50/mo alone, $35/mo with AT&T wireless (AutoPay) | AT&T Internet 300: $60/mo before AutoPay; $35/mo for 12 months after $15 new-customer + $10 AutoPay discounts | about.att.com story blocked (403). $50 regular (= $60 - $10 AutoPay) is consistent; the $35 is a 12-month new-customer promo, not a with-wireless price. With-wireless prices sit behind a tab that did not render. | https://www.att.com/internet/fiber/#rendered |
| 10 | AT&T Fiber Fiber 500 | $65/mo alone, $50/mo with AT&T wireless (AutoPay) | AT&T Internet 500: $75 before AutoPay; $50 for 12 months (new customer + AutoPay) | Regular $65 with AutoPay consistent; $50 is a 12-month new-customer promo, not a wireless bundle price. | https://www.att.com/internet/fiber/#rendered |
| 11 | AT&T Fiber Fiber 1 GIG | $80/mo alone, $60/mo with AT&T wireless (AutoPay) | Up to 1 GIG: $90 before AutoPay; $60 for 12 months (new customer + AutoPay) | Regular $80 with AutoPay consistent; $60 is a 12-month promo. | https://www.att.com/internet/fiber/#rendered |
| 12 | AT&T Fiber Fiber 5 GIG | $125/mo alone, $100/mo with AT&T wireless (AutoPay) | AT&T Internet 5000 (5 GIG): $135 before AutoPay; $100 for 12 months (new customer + AutoPay) | Regular $125 with AutoPay consistent; $100 is a 12-month promo. | https://www.att.com/internet/fiber/#rendered |
| 45 | Total Wireless Total MAX 5G | Canada/Mexico & international: ca_mx: Roaming in Canada & Mexico (part of 140+ countries); unlimited calling to/from Mexico; other: Roaming in 140+ countries (10GB roaming data allotment); calling to 85+ countries, texting to 200+ | Roaming in 140+ countries incl. Canada & Mexico; calling TO and FROM Mexico; calling to 200+ countries; texting to 200+ | Calling reach is 200+ countries, not 85+ (85+ is the STARTER plan). 10GB roaming allotment is stated on totalwireless.com/international-roaming. | https://www.totalwireless.com/m/plans/smartphone |
| 58 | Consumer Cellular Unlimited (50+) | Priority/premium data (GB): 50 | 35GB high-speed on a single line; 50GB per line on multi-line | Third-party source not fetched. | https://www.consumercellular.com/shopping/choose/plan#rendered |
| 75 | Cricket Wireless Select Unlimited | Canada/Mexico & international: ca_mx: Calling/texting to Mexico & Canada; roaming data there conflicts across Cricket pages | Select: calls/texts from the U.S. to MX/CA included; no usage while in Mexico or Canada | The plan card is unambiguous; Cricket's older roaming page says roaming is on plans from $55. | https://www.cricketwireless.com/cell-phone-plans |
| 85 | Metro by T-Mobile Flex Unlimited | Priority/premium data (GB): 35 | 50GB before slowdown on the $50/mo plan (35GB is the $40 Period plan) | Cited /shop/plans now 404s. | https://www.metrobyt-mobile.com/phone-plans |
| 115 | T-Mobile Essentials Saver | Price per month for 1–5 lines: $50 / ? / ? / ? / ?; plus taxes; $5.49/line extra fee; $35 activation/line (With $5 Auto Pay discount ($55 without)) | Essentials Saver no longer sold. T-Mix Saver: $55 (1 line) / $100 (2 lines) before AutoPay, 2-line max; card shows $30 / $65 'sale price' | AutoPay is $10 per phone line ('Save with every line $10/mo per phone line'); the extra $15 off on the Saver card is not explained on the page. Fee $5.49/line and $35 connection charge confirmed on the broadband label. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 117 | T-Mobile Essentials | Price per month for 1–5 lines: $60 / $90 / $90 / $100 / $125; plus taxes; $5.49/line extra fee; $35 activation/line (With $5/line Auto Pay discount) | Essentials no longer sold. T-Mix Standard with AutoPay: $55 / $85 / $100 / $115 / $130 (card shows $100 for 4 and $115 for 5 lines with a '4 for $25/line' promo) | With-AutoPay prices = label minus $10 per phone line; the card's sale prices for 1-3 lines ($55/$85/$100) match that exactly. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 119 | T-Mobile Experience More | Price per month for 1–5 lines: $85 / $140 / $140 / $170 / $200; plus taxes; $5.49/line extra fee; $35 activation/line (With $5/line Auto Pay discount and the 3rd-line-free credit) | Experience More no longer sold. T-Mix More with AutoPay: $75 / $130 / $155 / $180 / $205 | Sale prices shown for 1-5 lines with the line counter: $75, $130, $155, $180, $205. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 120 | T-Mobile Experience Beyond | Price per month for 1–5 lines: $100 / $170 / $170 / $215 / $260; plus taxes; $5.49/line extra fee; $35 activation/line (With $5/line Auto Pay discount and the 3rd-line-free credit) | Experience Beyond no longer sold. T-Mix Loaded with AutoPay: $95 / $160 / $200 / $240 / $280 | Sale prices shown for 1-5 lines: $95, $160, $200, $240, $280. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 121 | T-Mobile plan lineup | Experience More and Experience Beyond are still offered to new customers (not replaced by "T-Mix") | T-Mobile sells T-Mix Saver, Standard, More and Loaded; Experience More/Beyond are not offered | /cell-phone-plans/experience-more and /experience-beyond return 404. Experience plans still appear only in legacy legal text (Work Perks, 5-Year Price Guarantee). | https://www.t-mobile.com/cell-phone-plans#rendered |
| 132 | Total Wireless Total MAX 5G | Price per month for 1–5 lines: $50 / $80 / $95 / $105 / $135; plus taxes (With $5 Auto Pay discount) | $50 / $80 / $95 / $105 / $135 with Auto Pay, taxes and fees included | Prices match the plan table on /m/plans/smartphone; Total now says taxes and fees are included (data said extra). | https://www.totalwireless.com/m/switch |
| 147 | US Mobile Unlimited Starter | Hotspot (GB): 20 | 10 GB hotspot on Warp/Light Speed (20 GB is Dark Star) | The second and third tables are the Warp and Light Speed networks. | https://www.usmobile.com/help/docs/our-plans/core-plans/unlimited-data-plans |
| 151 | US Mobile Unlimited Premium | Hotspot (GB): 100 | 50 GB hotspot on Warp/Light Speed (Dark Star: 100 GB high-speed) |  | https://www.usmobile.com/help/docs/our-plans/core-plans/unlimited-data-plans |
| 163 | Verizon Unlimited Ultimate | Price per month for 1–5 lines: $90 / $160 / $195 / $220 / $275; plus taxes; $4.69/line extra fee; $35 activation/line (With Auto Pay + paper-free billing) | $95 / $170 / $210 / $240 / $300 with Auto Pay & paper-free ($95, $85, $70, $60 a line) | Resolves the flagged conflict in favour of the higher set. | https://www.verizon.com/plans/unlimited/myplan/ |
| 187 | Visible Visible+ | Priority/premium data (GB): 50 | Unlimited premium data |  | https://www.visible.com/plans |

## What changed in the data

- **T-Mobile:** Essentials Saver, Essentials, Experience More and Experience Beyond are no longer on t-mobile.com (the Experience pages return 404; /essentials redirects to the plan page). T-Mobile sells four T-Mix plans. Added to `data/plans.json` with AutoPay ($10 per phone line) prices; the four old plans moved to a `retired` list (not shown by the site):
  - T-Mix Saver: $45 / $80 for 1-2 lines (label $55 / $100), 2-line maximum. Flagged: the card also shows an unexplained $30 / $65 sale price.
  - T-Mix Standard: $55 / $85 / $100 / $115 / $130 (label $65 / $105 / $130 / $155 / $180). A "4 for $25/line" offer shows $100 for 4 lines and $115 for 5; not used.
  - T-Mix More: $75 / $130 / $155 / $180 / $205 (label $85 / $150 / $185 / $220 / $255).
  - T-Mix Loaded: $95 / $160 / $200 / $240 / $280 (label $105 / $180 / $230 / $280 / $330).
  - Fee $5.49 per line and up to $35 device connection charge per line, taxes extra. Keep & Switch ($800 a line, up to 4 lines) is attached to Standard, More and Loaded; the Keep & Switch page lists no eligible plans, which the terms now say.
- **Verizon Unlimited Ultimate:** $90 / $160 / $195 / $220 / $275 changed to $95 / $170 / $210 / $240 / $300 (verizon.com myPlan standard rates $95, $85, $70, $60 a line with Auto Pay and paper-free). Flag removed.
- **AT&T Unlimited Premium 2.0:** $50 a line for 4 lines confirmed (AT&T support page and att.com). Flag removed; prices unchanged.
- **AT&T Fiber** (`data/isp_plans.json`): $35 / $50 / $60 / $100 are first-year prices for new customers ($15 off) with AutoPay, not prices with AT&T wireless. Regular AutoPay prices $50 / $65 / $80 / $125 confirmed and kept. The with-wireless `price_bundle` came from an about.att.com announcement that blocked the check, so it could not be re-confirmed; it is kept (the switch page uses it) and still flagged, and `price_note` now says att.com shows the same figures as a sign-up price. Source changed to att.com/internet/fiber.
- **Cricket Select and Smart:** every line count confirmed by Cricket's family-plan table. Flags removed. Select: no usage while in Mexico or Canada.
- **Total MAX 5G:** prices confirmed; Total now says taxes and fees are included (`tax: true`). Calling reach 200+ countries.
- **Total Base 5G and 5G+:** not in Total's current plan table (STARTER, MAX 5G BYO, MAX 5G, ALL ACCESS). Kept, flagged, with a note.
- **Features** (`data/plan_features.json`): Visible+ premium data unlimited (was 50GB); US Mobile Starter hotspot 10 GB (was 20) and Premium 50 GB (was 100) on Warp/Light Speed; Consumer Cellular 35GB single line / 50GB multi-line; Metro $50 plan 50GB before slowdowns (was 35); T-Mix feature entries replace the T-Mobile ones.
- **Switching steps:** T-Mobile allows one trial per 6 months (was "12 months" for all).

## Not added (seen but not enough to price)

- AT&T Elite 2.0 on att.com: only "$70/line for 4 lines" is shown (250GB hotspot).
- Verizon "Simplicity Plan" on verizon.com/plans/unlimited: $30 a line after AutoPay and a $15 switcher discount, 4 lines $100; other line counts not shown.
- Total Wireless STARTER and ALL ACCESS.
- Verizon's fee rises to $4.69 a line from Nov 15, 2026 (already in the data).

## Sites that blocked the check

These returned 403 or a bot challenge to a plain request; per the rules nothing was retried another way. Their claims are BLOCKED and keep their earlier sources:

- about.att.com
- tello.com
- www.att.com
- www.mintmobile.com
- www.redpocket.com
- www.spectrum.com
- www.t-mobile.com
- www.totalwireless.com
- www.verizon.com
- www.xfinity.com

Some pages came back as empty shells (the page builds its prices in the browser). They were then rendered once in headless Chromium with the same honest user agent: att.com plans and fiber, t-mobile.com plans (stepping the line counter 1-5), Cricket, Metro, US Mobile, Consumer Cellular, Xfinity and Total. Total's per-plan pages stayed empty.

## NOT_FOUND and BLOCKED

| # | Verdict | Claim about | Site said | Note | Page |
|---|---|---|---|---|---|
| 13 | NOT_FOUND | Verizon payoff program | Max: No current payoff amount published; Verizon runs periodic switcher offers, so check current terms. How paid: n/a. Conditions: A Nov 2026 review of Verizon's switch page found a free trial and no phone payoff. | Source is a third-party blog; no Verizon switcher/payoff page was in the first-party fetch list. Cited page is on a host outside the first-party fetch list (or third-party); not requested. | https://blog.ecoatm.com/which-carriers-will-pay-off-your-phone-if-you-switch/ |
| 14 | BLOCKED | Tello Unlimited | Price per month for 1–5 lines: $25 / $50 / $75 / $100 / $125; plus taxes | tello.com returned 403 (Cloudflare challenge) on every page; blog.tello.com is not on the fetch list. | https://tello.com/buy/custom_plans |
| 15 | BLOCKED | Red Pocket Premium Unlimited (GSMA) | Price per month for 1–5 lines: $30 / $60 / $90 / $120 / $150; plus taxes | redpocket.com returned 403 (Cloudflare); cited source is third-party (carrierlytics). | https://www.redpocket.com/plans |
| 16 | BLOCKED | Red Pocket Premium Unlimited (GSMA) | Priority/premium data (GB): 50 | redpocket.com 403; third-party source not fetched. | https://www.redpocket.com/plans |
| 17 | BLOCKED | Red Pocket Premium Unlimited (GSMA) | Hotspot (GB): 10 | redpocket.com 403; third-party source not fetched. | https://www.redpocket.com/plans |
| 31 | NOT_FOUND | Boost Mobile Unlimited Premium | Hotspot (GB): 50 | Premium lists 'Mobile Hotspot' with no GB amount on boostmobile.com/plans or the terms page. | https://www.boostmobile.com/plans |
| 33 | NOT_FOUND | T-Mobile Essentials Saver | Hotspot (GB): unlimited | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. magentapulse.t-mobile.com is not on the fetch list. Successor T-Mix Saver: hotspot not stated. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 34 | NOT_FOUND | T-Mobile Essentials Saver | Canada/Mexico & international: ca_mx: Free calling and texting to and in Canada and Mexico; unlimited roaming data at 2G speeds (128 kbps); other: Free texting in 215+ countries; calls $0.50/min; no included data (passes extra) | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. magentapulse.t-mobile.com not fetched. | https://www.t-mobile.com/cell-phone-plans/international-roaming-plans#rendered |
| 35 | NOT_FOUND | T-Mobile Experience More | Hotspot (GB): 60 | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix More: '60GB of high-speed mobile hotspot data included'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 36 | NOT_FOUND | T-Mobile Essentials | Video quality: 480p | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix Standard: 'Video streaming: 480p on Standard'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 37 | NOT_FOUND | T-Mobile Experience More | Video quality: 4K | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix More: up to 4K UHD. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 38 | NOT_FOUND | T-Mobile Experience Beyond | Video quality: 4K | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix Loaded: up to 4K UHD. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 39 | NOT_FOUND | Spectrum Mobile Unlimited Plus | Hotspot (GB): 10 | mobile.spectrum.com is not on the fetch list and spectrum.com plan pages returned 403. Cited page is on a host outside the first-party fetch list (or third-party); not requested. | https://mobile.spectrum.com/support/article/360000362908/plan-package-options |
| 46 | BLOCKED | Tello Unlimited | Hotspot (GB): 10 | tello.com 403. | https://tello.com/help_center/plans-pricing/what-s-included-in-my-tello-plan |
| 47 | BLOCKED | Tello Unlimited | Canada/Mexico & international: ca_mx: Calls from US included; roaming in Canada/Mexico pay-per-use from Pay As You Go balance; other: Free calls from US to 60+ countries; roaming pay-per-use from Pay As You Go balance ($5 minimum credit) | tello.com 403. | https://tello.com/help_center/plans-pricing/what-s-included-in-my-tello-plan |
| 55 | NOT_FOUND | Metro by T-Mobile Flex Unlimited | Canada/Mexico & international: ca_mx: Not included; Canada/Mexico roaming add-on ($5/mo for 5GB per third party); other: Not included; international calling add-on ($10/mo per third party) | Third-party source not fetched; Metro's $50 plan card lists no Mexico/Canada feature (its $35 plan lists 5GB MX/CA roaming). Add-on price not on page. | https://www.metrobyt-mobile.com/phone-plans |
| 59 | NOT_FOUND | Consumer Cellular Unlimited (50+) | Video quality: 480p | No video resolution on consumercellular.com pages fetched. | https://www.consumercellular.com/shopping/choose/plan#rendered |
| 60 | NOT_FOUND | Consumer Cellular Unlimited (18+) | Price per month for 1–5 lines: $60 / $80 / $100 / $120 / $140; plus taxes | No under-50 unlimited price on consumercellular.com; the page says the unlimited offer is 50+ only. Flag kept. | https://www.consumercellular.com/shopping/choose/plan#rendered |
| 61 | NOT_FOUND | Consumer Cellular Unlimited (18+) | Priority/premium data (GB): 50 | No under-50 unlimited plan found on consumercellular.com. | https://www.consumercellular.com/shopping/choose/plan#rendered |
| 62 | NOT_FOUND | Consumer Cellular Unlimited (18+) | Video quality: 480p | No video resolution found. | https://www.consumercellular.com/shopping/choose/plan#rendered |
| 66 | BLOCKED | Tello Unlimited | Priority/premium data (GB): 0 | tello.com 403; third-party source not fetched. | https://tello.com/buy/custom_plans |
| 67 | BLOCKED | Tello Unlimited | Video quality: 480p | tello.com 403; third-party source not fetched. | https://tello.com/buy/custom_plans |
| 84 | NOT_FOUND | Metro by T-Mobile Flex Unlimited | Price per month for 1–5 lines: $50 / ? / ? / $120 / ?; taxes and fees included (With Auto Pay) | 1-line $50 matches. The 4-line $120 with AutoPay is not shown (label $125 before AutoPay; how AutoPay applies per line is not stated). Flag kept. | https://www.metrobyt-mobile.com/phone-plans |
| 87 | BLOCKED | Mint Mobile Unlimited | Canada/Mexico & international: ca_mx: Free calls from US to Mexico and Canada; in Canada free unlimited talk/text and 3GB high-speed data; Mexico roaming needs a paid pass; other: Free calls to the UK, free texting to 190+ countries; roaming via paid Minternational passes | mintmobile.com 403 (Cloudflare) on every page. | https://www.mintmobile.com/international-roaming/ |
| 88 | BLOCKED | Mint Mobile Unlimited | Priority/premium data (GB): 50 | mintmobile.com 403. | https://www.mintmobile.com/plans |
| 89 | BLOCKED | Mint Mobile Unlimited | Hotspot (GB): 20 | mintmobile.com 403. | https://www.mintmobile.com/plans |
| 90 | BLOCKED | Mint Mobile Unlimited | Video quality: 480p | mintmobile.com 403. | https://www.mintmobile.com/plans |
| 91 | BLOCKED | Mint Mobile Unlimited | Price per month for 1–5 lines: $30 / $60 / $90 / $120 / $150; plus taxes | mintmobile.com 403. | https://www.mintmobile.com/plans/ |
| 92 | NOT_FOUND | T-Mobile Essentials Saver | Video quality: 480p | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Third-party source not fetched. T-Mix legal: Saver/Standard video typically SD. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 94 | NOT_FOUND | T-Mobile Experience Beyond | Hotspot (GB): 250 | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Third-party source not fetched. Successor T-Mix Loaded: '250GB high-speed mobile hotspot'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 95 | BLOCKED | Spectrum Mobile Unlimited | Price per month for 1–5 lines: $30 / $60 / $90 / $120 / $150; plus taxes | spectrum.com returned 403 (Akamai Access Denied) on plans, switch, disclosures and BYOD pages. | https://www.spectrum.com/mobile/plans |
| 96 | BLOCKED | Spectrum Mobile Unlimited | Canada/Mexico & international: ca_mx: 2,000 min/mo calling to Canada & Mexico | spectrum.com 403. | https://www.spectrum.com/mobile/plans |
| 97 | BLOCKED | Spectrum Mobile Unlimited Plus | Price per month for 1–5 lines: $40 / $80 / $120 / $160 / $200; plus taxes | spectrum.com 403. | https://www.spectrum.com/mobile/plans |
| 98 | BLOCKED | Spectrum Mobile Unlimited Plus | Canada/Mexico & international: ca_mx: Unlimited talk/text incl. Canada & Mexico; 2,000 min/mo calling to Canada & Mexico; other: Unlimited talk & text in 215+ countries; up to 10GB high-speed roaming data, then 1 Mbps | spectrum.com 403. | https://www.spectrum.com/mobile/plans |
| 100 | BLOCKED | Spectrum Mobile Unlimited payoff | Phone balance buyout: up to $500 per line, max 5 lines, at least 2 lines, $2500 per account max | spectrum.com 403. | https://www.spectrum.com/mobile/switch |
| 101 | BLOCKED | Spectrum Mobile Unlimited Plus payoff | Phone balance buyout: up to $500 per line, max 5 lines, at least 2 lines, $2500 per account max | spectrum.com 403. | https://www.spectrum.com/mobile/switch |
| 102 | BLOCKED | Spectrum Mobile Unlimited Premium payoff | Phone balance buyout: up to $500 per line, max 5 lines, at least 2 lines, $2500 per account max | spectrum.com 403. | https://www.spectrum.com/mobile/switch |
| 103 | BLOCKED | Spectrum Mobile payoff program | Max: $500 per line, 2-5 lines ($2,500 per account). How paid: Visa Reward Card. Conditions: Needs Spectrum Internet; at least 2 lines; ETFs, leases and interest not covered; one-time offer | spectrum.com 403; corporate.charter.com not on the fetch list. | https://www.spectrum.com/mobile/switch |
| 104 | BLOCKED | Spectrum Mobile Unlimited | Priority/premium data (GB): 30 | spectrum.com 403. | https://www.spectrum.com/policies/mobile-broadband-disclosures |
| 105 | BLOCKED | Spectrum Mobile Unlimited Plus | Priority/premium data (GB): 50 | spectrum.com 403. | https://www.spectrum.com/policies/mobile-broadband-disclosures |
| 108 | NOT_FOUND | Spectrum Mobile Unlimited | Hotspot (GB): 5 | Resources page covers only Unlimited Plus Premium. | https://www.spectrum.com/resources/mobile/unlimited-mobile-plus-premium |
| 109 | NOT_FOUND | Spectrum Mobile Unlimited | Video quality: 480p | Resources page covers only Unlimited Plus Premium. | https://www.spectrum.com/resources/mobile/unlimited-mobile-plus-premium |
| 110 | NOT_FOUND | Spectrum Mobile Unlimited Plus | Video quality: 720p | Resources page covers only Unlimited Plus Premium. | https://www.spectrum.com/resources/mobile/unlimited-mobile-plus-premium |
| 113 | NOT_FOUND | T-Mobile Experience More | Priority/premium data (GB): unlimited | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix More: 'Unlimited premium data'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 114 | NOT_FOUND | T-Mobile Experience Beyond | Priority/premium data (GB): unlimited | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix Loaded: 'Unlimited premium data'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 116 | NOT_FOUND | T-Mobile Essentials Saver | Priority/premium data (GB): 50 | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix Saver: '50GB of premium data'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 118 | NOT_FOUND | T-Mobile Essentials | Hotspot (GB): unlimited | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. Successor T-Mix Standard: 'Hotspot: unlimited 3G on Standard'. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 122 | NOT_FOUND | T-Mobile Essentials | Priority/premium data (GB): 50 | T-Mobile's plan page now sells only T-Mix (Saver, Standard, More, Loaded); this plan is not offered to new customers. The cited /essentials URL now redirects to /cell-phone-plans. Successor T-Mix Standard: 50GB premium data. | https://www.t-mobile.com/cell-phone-plans#rendered |
| 134 | NOT_FOUND | Total Wireless Total 5G+ Unlimited | Price per month for 1–5 lines: $60 / ? / ? / $120 / ?; plus taxes (1 line: $65, or $60 with Auto Pay (used)) | Total 5G+ Unlimited is not in Total's current plan table (STARTER, MAX 5G BYO, MAX 5G, ALL ACCESS); /kyop now redirects to /m/byop (MAX 5G BYO). | https://www.totalwireless.com/m/plans/smartphone |
| 137 | NOT_FOUND | Total Wireless Total Base 5G Unlimited | Price per month for 1–5 lines: $40 / ? / ? / ? / ?; plus taxes | Total Base 5G Unlimited is not in Total's current plan table; its plan page rendered empty. | https://www.totalwireless.com/m/plans/smartphone |
| 138 | NOT_FOUND | Total Wireless Total Base 5G Unlimited | Priority/premium data (GB): 0 | Base 5G plan page empty; not in current plan table. | https://www.totalwireless.com/m/plans/smartphone |
| 139 | NOT_FOUND | Total Wireless Total Base 5G Unlimited | Hotspot (GB): 5 | Base 5G plan page empty. | https://www.totalwireless.com/m/plans/smartphone |
| 140 | NOT_FOUND | Total Wireless Total Base 5G Unlimited | Video quality: 480p | Base 5G plan page empty. | https://www.totalwireless.com/m/plans/smartphone |
| 142 | NOT_FOUND | Total Wireless Total 5G+ Unlimited | Hotspot (GB): unlimited | Total 5G+ Unlimited not in current plan table. | https://www.totalwireless.com/m/plans/smartphone |
| 143 | NOT_FOUND | Total Wireless Total 5G+ Unlimited | Video quality: 720p | Total 5G+ Unlimited not in current plan table. | https://www.totalwireless.com/m/plans/smartphone |
| 162 | NOT_FOUND | Verizon Unlimited Plus | Priority/premium data (GB): unlimited | No first-party sentence states Plus priority; the Plus disclosure (unlike Welcome) has no deprioritization clause. | https://www.verizon.com/support/important-plan-information/ |
| 164 | NOT_FOUND | Verizon Unlimited Ultimate | Priority/premium data (GB): unlimited | Ultimate FAQ lists unlimited 5G UW and hotspot but no priority wording. | https://www.verizon.com/support/unlimited-ultimate-2-faqs/ |

## By section

| Section | MATCH | DIFFERENT | NOT_FOUND | BLOCKED |
|---|---|---|---|---|
| Plan features | 93 | 7 | 29 | 14 |
| Plan prices | 24 | 6 | 4 | 5 |
| Home internet | 0 | 4 | 0 | 0 |
| Switching payoff | 6 | 0 | 1 | 4 |
| Test before you leave | 6 | 0 | 0 | 0 |
| Plan lineup | 0 | 1 | 0 | 0 |

## Browser check, 2026-12-08 (owner, Claude in Chrome, read-only)

Sites that blocked automated fetches were checked in a normal browser with the prompts in `browser-check-prompts.md`. Changes applied:

- **Mint Unlimited:** $30 first line + $20 each added line ($30/$50/$70/$90/$110) on 3- or 12-month terms; 6-month term is $35/mo; no month-to-month. Video "SD".
- **Tello:** $25 confirmed; 50GB full speed then reduced (priority not stated); cost recovery fee up to 30¢; video not stated.
- **Red Pocket GSMA Premium:** $30/mo confirmed, AT&T network confirmed; hotspot not stated (removed 10GB).
- **Spectrum:** Unlimited is $40 for 1 line, $60 for 2, +$30 a line after; Unlimited Plus $40/line confirmed; "Unlimited Premium" is named Unlimited Plus Premium ($50/mo card price). AutoPay and Spectrum Internet required. Buyout terms confirmed, plus: lines active 1 year, one-time, leased or paid-off phones excluded.
- **Xfinity:** plans moved to xfinity.com/learn/mobile/plan; Select $30 and Plus $45 per line with Xfinity Internet confirmed; Select 50GB / 15GB hotspot / 720p; Plus 50GB hotspot / 4K.
- **AT&T Fiber:** $35/$50/$60/$100 is a 12-month discount for any new fiber customer ($15/$15/$20/$25 off), not a wireless bundle price. Regular AutoPay prices are $50/$65/$80/$125. The only published wireless bundle discount is $25/mo on 5 Gig. Up to $99 installation.
- **Total Wireless:** Base 5G Unlimited and 5G+ Unlimited retired. Current: STARTER $35/$75/$85/$95/$125, MAX 5G BYO $25/$55/$85/$105/$135, MAX 5G $50/$80/$95/$105/$135, ALL ACCESS $60/$90/$105/$115/$145, AutoPay, taxes and fees included.
- **Metro:** the $50 plan ("Unlimited 5G Data") is $50/$80/$110/$120 for 1-4 lines with AutoPay, taxes included, up to 4 lines; 8GB hotspot; slows after 50GB; Mexico/Canada not mentioned.
- **Consumer Cellular:** 18-49 unlimited $60/$80/$100 (4+ lines by phone); 50+ $35/$60; 35GB high-speed on 1 line, 50GB a line on 2+.
- **Boost Unlimited Premium:** no separate hotspot cap (pulls from plan data); the 50GB is premium data.
- **Verizon:** Plus/Ultimate live on /plans/unlimited/myplan; neither page says all data is priority, so priority is now "not confirmed". No old-phone payoff offer found. A new "Simplicity Plan" ($30 for 1 line, $100 for 4 with AutoPay and a switch discount) was seen but not added: 2-, 3- and 5-line prices aren't shown.

## Browser check 2, 2026-12-08

- **Verizon Simplicity Plan added** (flagged): $30/$60/$80/$100/$130 for 1-5 lines with the $15 switch discount (port-in or uploaded bill within 45 days) and $10 AutoPay (bank account or Verizon Visa). 3 lines include a $10/mo account credit, 4+ lines $20/mo; credits end after 36 months. Fees not named. 10GB hotspot then 1 Mbps; 5G Ultra Wideband; Mexico/Canada 2GB then 3G. All lines must move; up to 12 lines.
- **Boost Unlimited Premium:** multi-line pricing $60/$110/$150/$180/$220 (was $60 x lines). $65 without AutoPay. Up to 3 lines at first checkout. Boost Unlimited $25 confirmed, no multi-line discount.
- **Spectrum Unlimited Plus Premium:** $50 per added line confirmed; single-line price not printed ($60 used: $40 Unlimited + $20 upgrade).
- **T-Mix Saver:** $45/$80 confirmed, 2-line max. The $30/$65 "sale" is $540 in 36 monthly bill credits for a new account porting in (not counted).
- **Consumer Cellular:** $10 activation per line; $5.52/line monthly fees plus taxes. The site doesn't name the network.
- **Red Pocket GSMA Premium:** no activation fee; $1.75/line fees plus USF/TRS and taxes; no multi-line discount; 10GB hotspot confirmed on its Broadband Facts label.
