# A4. ISP reliability and fine print

Checked 2026-12-08. Data file: `data/isp_reliability.json` (18 providers, keyed by the FCC provider ids in
`data/isp_plans.json`). Validator: `check_isp_reliability` in `pipeline/validate.py`. Nothing committed.

## How this was researched, and limits

- Web searches only. `fcc.gov`, `data.fcc.gov`, `theacsi.com`, `jdpower.com` and ISP sites could not be fetched
  (proxy 403 or DNS refusal), so figures come from search-engine excerpts of those pages. Each figure is cited by URL.
- The session's web-search budget ran out partway through. Outage history and some caps are therefore incomplete
  (see **Gaps**). Anything not found is `null` in the JSON. Nothing was inferred.
- Contract, equipment and post-promo prices come from `data/isp_plans.json`, which has its own first-party sources.

## What matters most for a customer

1. **Data caps are now rare.** Of the big ISPs, only **legacy Cox plans** (1.25 TB, $10 per 50 GB, max $100) and
   **legacy Xfinity plans** (1.2 TB, outside the Northeast) still have caps. AT&T's caps apply to **DSL (150 GB) and
   older non-fiber plans (1.5 TB)**, not AT&T Fiber. **Hughesnet** has 100-200 GB of "priority data" and slows down
   after that. Fixed wireless has no hard cap, but **T-Mobile slows home-internet lines above 1.2 TB/month during
   congestion**, and **Verizon** may do the same above the top-5% average (1.83 TB as of June 2026).
2. **The biggest price jumps come after the promo ends.** Spectrum Premier $40→$85 and Gig $60→$105 (+$45). Cox
   (now Spectrum) 500 $40→$85, 1 Gig $60→$105. AT&T Fiber +$25-30 after 12 months ($35→$60, $50→$75, $60→$90),
   plus +$5 on existing customers on 2025-12-01 (AT&T support KM1260426) and a reported further +$5 on 2026-08-16.
   Hughesnet +$25 and Viasat +$30 after 12 months.
3. **Written price locks are longest on fixed wireless.** T-Mobile: 5 years (10 on All-In). Verizon 5G Home: 3, 4
   or 5 years depending on tier. Xfinity: 5 years for new customers. Kinetic: 2-3 years. Spectrum: only with
   bundles, up to 3 years. Every lock covers the **base rate only**: taxes, fees and equipment can still rise.
   AT&T, Frontier, Cox and Optimum: no lock found. Google Fiber has no promo pricing, so its price does not jump after a year.
4. **AT&T is the only big ISP with an automatic outage-credit policy for home internet.** Under the AT&T Guarantee
   (2025), a fiber outage of 20+ minutes earns a 1-day credit. Internet Air was added in 2026, along with an extra
   day per 24 hours of outage. Credits are capped at the monthly rate. Verizon offered a one-off $20 credit, which
   customers had to claim, after its 2026-01-14 outage.
5. **Satisfaction.** In ACSI 2026, AT&T Fiber and Verizon 5G Home tie at 79, followed by Brightspeed 78 and
   T-Mobile 5G Home 78. Frontier (63), Optimum (64) and Mediacom (64) are at the bottom. In J.D. Power 2026, GFiber
   scores 707 in the South, the highest of any wired ISP.

## Provider table

| FCC id | Provider | Data cap | Contract | Equipment | Price lock | ACSI 2026 | J.D. Power 2026 (wired unless noted) |
|---|---|---|---|---|---|---|---|
| 130077 | AT&T Fiber / Internet Air | Fiber none; DSL 150 GB; IPBB 1.5 TB | none | gateway incl. | none (12-mo promo) | 79 (Fiber) | NC #1 578; South #2 611; West #1 595 |
| 131425 | Verizon Fios / 5G Home | none (heavy-use deprioritization on 5G Home) | none | router incl. | 5G Home 3/4/5 yr; Fios "price guarantee" (term not confirmed) | Fios 75; 5G Home 79 | East #1 592 |
| 130403 | T-Mobile Home Internet | none; deprioritized, more so >1.2 TB | none | gateway incl. | 5 yr (All-In 10 yr) | 78 | Wireless ISP #1 (659, secondary source) |
| 130317 | Xfinity | none on current plans; legacy 1.2 TB | none | WiFi incl. | 5 yr (new customers) | Xfinity Fiber 77 | NC #2 558 |
| 130235 | Spectrum | none | none | modem incl. | bundles only, up to 3 yr | 71 | West T-3 545 |
| 130360 | Cox (now Spectrum) | legacy 1.25 TB, $10/50 GB, max $100 | none | Panoramic WiFi $10 (incl. 1-2 Gig) | none | 72 | East #2 549 |
| 130258 | Frontier | none found | none | incl. | none found | 63 | East #3 542; South #3 604; West #2 567 |
| 240041 | Google Fiber | none found | none | incl. | no promo pricing | 75 | South #1 707 |
| 130370 | Optimum | none found | none | $0 listed | none; up to +$15/yr after promo | 64 (Fiber 74) | n/a |
| 130228 | Quantum Fiber / CenturyLink | unknown | none | $0 listed | none found | unknown | West T-3 545 (CenturyLink) |
| 470022 | Brightspeed | unknown | none | $0 listed | none found | 78 | n/a |
| 131413 | Kinetic | unknown | none | $0 listed | 2 yr (1 Gig) / 3 yr (2 Gig) | 71 | n/a |
| 130804 | Mediacom | unknown | none | unknown | promo held 2-3 yr | 64 | n/a |
| 130079 | Astound | unknown | none | unknown | 12 mo; "Price for Life" unclear | unknown | n/a |
| 430076 | Starlink | unknown | none | $349 hardware | none | 76 (debut) | n/a |
| 130627 | Hughesnet | 100/200 GB priority data | 24 mo | $14.99-19.99/mo + $99 | 12-mo promo | unknown | n/a |
| 290111 | Viasat | Unleashed unlimited | Essentials 24 mo | $15/mo | 12-mo promo | unknown | n/a |
| 140048 | Rise Broadband | unknown | none | unknown | unknown | unknown | n/a |

## Sources by topic

**ACSI 2026** (released 2026-05-19): ISP industry 73. Fiber 76, non-fiber 71. AT&T Fiber 79, Brightspeed 78,
Xfinity Fiber 77 (up from 75), Google Fiber 75 (76→75), Verizon Fios 75 (76→75), Optimum Fiber 74, Kinetic Fiber 71
(72→71). Non-fiber: Verizon 5G Home 79, T-Mobile 5G Home 78, Starlink 76 (debut), Cox 72 (68→72), Spectrum 71,
Optimum 64, Xtream/Mediacom 64, Frontier 63 (58→63). Sources:
https://theacsi.com/news-and-resources/press-releases/2026/05/19/press-release-telecommunications-cell-phone-and-smartwatch-study-2026/ ,
https://theacsi.com/wp-content/uploads/2026/05/26may_Telecom-Cell-Smartwatch-Study.pdf .
Hughesnet and Viasat scores were not found. Xfinity's cable score was not captured, and neither was Frontier's
fiber score: the 63 is the "Frontier Communications" non-fiber brand.

**J.D. Power 2026 U.S. ISP Satisfaction Study** (October 2026; 31,548 responses; wireless 645 vs wired 560 on a
1,000-point scale). East: Verizon 592 (14th year), Cox 549, Frontier 542. North Central: AT&T 578, Xfinity 558.
South: GFiber 707, AT&T 611, Frontier 604. West: AT&T 595, Frontier 567, CenturyLink and Spectrum tied at 545.
https://www.jdpower.com/business/press-releases/2026-u-s-internet-service-provider-satisfaction-study/ and
https://www.telecompetitor.com/wired-broadband-providers-narrow-satisfaction-gap-with-wireless-jd-power-study/ .
The claim that T-Mobile ranks #1 among wireless ISPs (3rd year) with 659 comes only from
https://signalnewsburlington.com/press-releases/52110/jd-power-internet-provider-satisfaction-now-goes-beyond-network-quality/ .
Only the top 2-3 in each region were captured.

**FCC Measuring Broadband America.** The latest fixed report found is the **Thirteenth Report** (data collected
Sep-Oct 2022):
https://www.fcc.gov/reports-research/reports/measuring-broadband-america/measuring-fixed-broadband-thirteenth-report .
It tested 10 ISPs in 12 ISP/technology configurations. CenturyLink, Cincinnati Bell and Frontier were tested on
several technologies. Eight of the 12 configurations delivered ≥100% of advertised download speed at peak (7-11 pm).
The other four delivered 86-90%. Cable and fiber met the "80/80" consistency test. DSL was the weakest, at 63-72% of
advertised speed on the 80/80 metric, and DSL "continue[s] to advertise 'up-to' speeds that, on average, exceed the
actual speeds". Gigabit tiers measured 89-94% of 940 Mbps. The weighted average advertised speed was 467 Mbps.
**Per-ISP percentages and latency could not be read** (fcc.gov and data.fcc.gov are blocked), so
`actual_vs_advertised_pct` and `latency_ms` are null for every provider. MBA does not cover fixed wireless
(T-Mobile, Verizon 5G Home, Internet Air). Starlink is not in this report either.

**Data caps.** Cox: "All Cox Internet plans include 1.25 TB (1280 GB)… 50 GB blocks… $10 each (max overage
charge of $100 per month…)" (Cox data-usage page, indexed at
https://publish-p47652-e412724.adobeaemcloud.com/residential/internet/learn/data-usage.html). Charter closed the Cox
purchase on 2026-08-20. Former Cox markets now get Spectrum plans "with no data caps"
(https://corporate.charter.com/charter-cox-transaction). Xfinity: current plans include unlimited data; "if you are
on an older, limited data plan… 1.2 TB" (https://www.xfinity.com/learn/internet-service/data). AT&T DSL and IPBB
caps and overage: AT&T fee schedule and usage page (see `docs/research/att-fees.md`).
**Data-quality flag:** `isp_plans.json` stores `data_cap_gb: 1024` for Cox, but Cox's own page says 1,280 GB.
This file does not change it.

**Fixed-wireless network management.**
- T-Mobile: "During congestion, customers on these plans may notice speeds lower than other customers and further
  reduction if using >1.2TB/mo., due to data prioritization" (https://www.t-mobile.com/home-internet/plans).
- Verizon: a 5G/LTE Home line that uses more than the top-5% average (1.83 TB as of June 2026) may be prioritized
  "behind other traffic" during congestion for the rest of the cycle
  (https://www.verizon.com/support/home-internet-high-usage-faqs/). Verizon's general wireless rule: if the cell
  site gets busy, speeds "may be slower than the other traffic's"
  (https://www.verizon.com/about/our-company/network-management).
- AT&T Internet Air is fixed wireless on AT&T's cellular network. Its management disclosure was not captured here.

**Price locks.**
- T-Mobile: "we won't change the price of fixed-wireless 5G internet data… (5 years for Rely and Amplified; 10 years
  for All-In)". Excludes taxes, fees, equipment and network management (t-mobile.com/home-internet/plans).
- Verizon 5G Home: 3, 4 or 5 years on the base rate, excluding equipment, discounts and perks
  (https://www.verizon.com/home/internet/5g/).
- Xfinity: 5-Year Price Guarantee for new customers on 300 Mbps-2 Gbps plans. Base rate only. The price stays the
  same if you move (https://www.xfinity.com/learn/deals/internet).
- Spectrum: up to 3 years, and only with bundles. Third-party sources disagree on the tiers, and a law firm is
  collecting complaints about increases during the guarantee (https://www.cabletv.com/spectrum/multi-year-price-guarantee).
- Kinetic: 2-year (1 Gig) and 3-year (2 Gig) guarantees
  (https://www.gokinetic.com/support/how-much-does-kinetic-internet-cost).

**Outages and credit policies.**
- AT&T Guarantee: https://about.att.com/story/2026/att-expands-americas-best-guarantee.html ;
  https://www.foxbusiness.com/markets/att-offer-customers-bill-credits-network-outages .
- Verizon, 2026-01-14: about 10 hours, nationwide, software issue, $20 credit claimed in the app
  (https://www.cnbc.com/2026/01/15/verizon-credit-for-outage.html).
- No federal rule requires outage credits. The Outage Refund Guarantee Act (2026) is still a bill.

## Technology notes (for the site's explainer)

- **Fiber:** symmetrical upload. It met MBA consistency tests. Fewest weather and congestion problems.
- **Cable:** the download speed is delivered, but upload is a fraction of it. Neighborhood capacity is shared.
- **DSL (copper):** the worst actual-vs-advertised result in every MBA report. AT&T caps it at 150 GB.
- **Fixed wireless (5G Home, Internet Air):** speed depends on the tower sector and time of day. Home lines can get
  lower priority during congestion. Strong satisfaction (ACSI 78-79), driven by price and price locks.
- **Satellite:** Starlink (low-earth orbit) has far lower latency than geostationary Hughesnet and Viasat. Hughesnet's
  priority-data caps and 24-month contracts are the most restrictive fine print in the dataset.

## Gaps (to fill in a later pass, once more search budget or `fcc.gov` access is available)

- MBA per-ISP actual-vs-advertised percentages and latency: all null.
- Outages: the AT&T wireless outage of 2024-02-22, the Verizon outages of 2024-09-30 and 2025-08-30, the Starlink
  global outage of July 2025, and cable outages (Xfinity, Spectrum). Searches did not return citable sources before
  the budget ran out, so these are not in the JSON.
- Caps not confirmed: Starlink, AT&T Internet Air, Viasat Essentials, Mediacom, Brightspeed, Quantum, Kinetic, Astound, Rise.
- ACSI scores for Hughesnet, Viasat and Quantum; full J.D. Power regional tables (only the top 2-3 captured).
- Verizon Fios price-guarantee term. Frontier, Optimum and Brightspeed post-promo prices (see `broadband-pricing.md`).
