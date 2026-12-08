# R3: Is AT&T's network really better? Independent evidence (checked 2026-12-08)

Scope: independent network reports from 2025 to 2026, data priority (QCI) for AT&T, Verizon, T-Mobile and their MVNOs, how much deprioritization costs in measured speed, FirstNet, rural coverage, and roaming.

**Method and limits of this pass**
- Evidence comes from web search result excerpts. WebFetch could not reach insights.opensignal.com, phonearena.com or pcmag.com from this environment, and att.com, fcc.gov and archive.org are blocked. Figures are quoted as the cited article reported them; where a figure appeared only once or looked inconsistent, it is marked **[unconfirmed]**.
- The session's web-search budget ran out before the FirstNet, rural/BDC and roaming searches. Those sections are marked **OPEN** and need a follow-up pass. Background given there is general industry knowledge, labelled **[unverified this pass]**, and must not be published as fact until it is sourced.
- **Methodology differences matter.** Opensignal and Ookla Speedtest are *crowdsourced*: real users' phones, on whatever plan they hold, including prepaid. RootMetrics (owned by Ookla) is *drive and walk testing* with identical phones on each carrier's top postpaid plan. PCMag is a *drive test* through selected cities. Crowdsourced results mix plan priorities and device quality; controlled tests show the best case for a top-tier plan. That explains much of why "AT&T wins RootMetrics, T-Mobile wins Opensignal and Ookla."
- **Commercial ties.** All of these reports are free to read. Opensignal and Ookla also sell analytics to operators, and carriers advertise the awards (for example AT&T's Sept 2025 press release https://about.att.com/story/2025/ookla-rootmetrics-awards.html and Feb 2025 release https://about.att.com/story/2025/fastest-and-most-reliable-wireless-network.html). None of the reports below is described as sponsored by a single carrier. Carrier press releases are claims, not evidence.

---

## 1. Scorecard

A = AT&T, V = Verizon, T = T-Mobile. "AT&T position" is AT&T's rank or score in that category where reported.

| Report | Category | Winner | AT&T position | Data period / date | URL |
|---|---|---|---|---|---|
| Opensignal US Mobile Network Experience | Award count | T (12 of 16) | 1 award (Time on Network, 99.6%) | 1 Apr–29 Jun 2026; pub. Jul 2026 | https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/ |
| Opensignal Jul 2026 | Download speed | T 192.5 Mbps | **2nd, 96.0 Mbps** (V 89.4) | same | https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/ ; https://www.androidauthority.com/t-mobile-fastest-verizon-widest-ookla-opensignal-report-3690121/ |
| Opensignal Jul 2026 | Reliability Experience | T | 2nd, 939 vs T 942, V 932 (100–1000 scale) **[unconfirmed; scores from an unlabelled table in search snippet]** | same | https://insights.opensignal.com/reports/2026/07/usa/mobile-network-experience |
| Opensignal Jul 2026 | Consistent Quality | T | not reported | same | https://www.androidheadlines.com/2026/07/t-mobile-sweeps-opensignal-awards-best-network.html |
| Opensignal Jul 2026 | Coverage Experience | V 9.7/10 | not reported | same | https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/ |
| Opensignal Jul 2026 | 5G Video / 5G Live Video | V | not winner | same | same |
| Opensignal Jul 2026 | Time on Network | **A 99.6%** | **Winner** | same | same |
| Opensignal Jan 2026 | Award count | T 12, V 3, A 1 | AT&T won Time on Network | Sep–Nov 2025; pub. 12 Jan 2026 | https://insights.opensignal.com/reports/2026/01/usa/mobile-network-experience ; https://broadbandbreakfast.com/t-mobile-leads-in-opensignals-2026-u-s-mobile-network-report.md |
| Opensignal Jan 2026 | Download speed | T 184.7 Mbps | 2nd, 74.9 Mbps (V 73.8) | same | (as above, per search excerpt) |
| Opensignal Jun 2025 | Award count | T (most); V several 5G awards | **AT&T won Availability only** | Feb–May 2025; pub. Jun 2025 | https://insights.opensignal.com/reports/2025/06/usa/mobile-network-experience ; https://rcrwireless.com/20250627/test-and-measurement/t-mobile-us-test |
| Opensignal Jun 2025 | Reliability Experience | T (outright) | not winner | same | same |
| Opensignal Apr 2026 Converged (cellular + Wi-Fi, home + mobile customers) | Combined download | Xfinity 247.1 Mbps | 3rd, 233.3 (Spectrum 240.1, T 203.1, V 179.6) | 1 Jan–31 Mar 2026 | https://insights.opensignal.com/2026/04/usa-converged-experience-april-2026/dt |
| Opensignal Apr 2026 Converged | Consistency | Xfinity 83.9% | 3rd, 81.8% (V 83.4, T 81.4, Spectrum 81.4) | same | same |
| RootMetrics US 1H 2025 | Overall RootScore | **A 97.7** | **Winner** (V 97.5, T 95.9) | 1H 2025; >3M tests | https://www.phonearena.com/news/att-t-mobile-verizon-rootmetrics-h1-2025_id172438 ; https://tech.yahoo.com/phones/articles/best-mobile-networks-america-ranked-130000874.html |
| RootMetrics 1H 2025 | Category awards | A: 4 outright, ties with V for Data and Text; V: Responsiveness, Video | **Led** | same | https://www.telecomstechnews.com/news/rootmetrics-awards-att-but-verizon-t-mobile-have-strengths/ |
| RootMetrics 1H 2025 | State awards | **A 35 states** | **Winner** (V 32, T 2) | same | https://www.phonearena.com/news/att-t-mobile-verizon-rootmetrics-h1-2025_id172438 |
| RootMetrics 2H 2025 | Overall, Reliability | V | 2nd; AT&T shared Speed, Call, Text | 2H 2025; pub. Jan 2026 | https://www.droid-life.com/2026/01/26/verizon-back-on-top-in-latest-state-of-the-mobile-union-report/ ; https://www.consumeraffairs.com/news/verizon-retakes-overall-crown-t-mobile-leads-in-5g-availability-att-boosts-speeds-report-finds-021326.html |
| RootMetrics 2H 2025 | Median download | V 226.5 Mbps | 193.0 Mbps (up from 168.7 in 1H 2025) | same | same |
| RootMetrics 1H 2026 | Overall RootScore | V 98.4 | **98.3, statistical near-tie; AT&T shared the Overall award** (T 97.3) | 1H 2026; ~3M tests | https://www.techrepublic.com/article/news-us-mobile-speeds-rootmetrics/ ; https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ |
| RootMetrics 1H 2026 | Reliability | Shared | **AT&T shared** | same | same |
| RootMetrics 1H 2026 | Speed | Shared T and A | **AT&T shared** (median: T 392, V 302, A 228.7 Mbps) | same | same |
| RootMetrics 1H 2026 | Call performance | **A outright** | **Winner** | same | https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ |
| RootMetrics 1H 2026 | State / Metro awards | V 321 state, 756 metro | below V (AT&T counts not found) | same | https://www.techrepublic.com/article/news-us-mobile-speeds-rootmetrics/ |
| Ookla Speedtest Connectivity US H1 2025 | Best Mobile Network (score) | T 79.95 | 3rd, 72.47 (V 75.49) | H1 2025; pub. Jul 2025 | https://www.phonearena.com/news/t-mobile-best-us-carrier-first-half-2025-says-ookla_id172561 ; https://rcrwireless.com/20250724/carriers/t-mo-att-fiber-ookla |
| Ookla H1 2025 | Median download | T 245.48 Mbps | 3rd, 115.09 (V 116.34) | same | https://9to5mac.com/2025/07/24/t-mobile-the-fastest-mobile-network-att-best-for-broadband/ |
| Ookla H2 2025 | Median download | T 259.49 Mbps | not found (V 2nd, 130.64) | H2 2025; pub. Feb 2026 | https://www.rcrwireless.com/20260203/5g/ookla |
| Ookla H1 2026 | Best Mobile + Best 5G Network | T 80.12 (5G 73.52) | 3rd, 72.82 (V 74.12) | H1 2026; pub. Jul 2026 | https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ |
| Ookla H1 2026 | Consistency (all tech and 5G) | T | not reported | same | https://techblog.comsoc.org/2026/07/23/highlights-from-ooklas-u-s-speedtest-connectivity-report-mobile-fixed-networks/ |
| Ookla H1 2026 | Coverage score | V 30.4% | not reported | same | https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ |
| Ookla H1 2026 | Fastest fixed ISP (home internet, not mobile) | **AT&T Fiber, 374.75 Mbps** | **Winner** | same | same |
| PCMag Fastest/Best Mobile Networks 2025–2026 | — | **Not verified.** pcmag.com was not reachable and search did not return the 2025/2026 editions. | — | — | follow-up needed |
| PCMag Mobile Network Index (syndicated; blends speed, coverage, price, satisfaction) | National index | T 6.84 | 2nd, 4.81 (V 4.75); year not confirmed | undated syndication | https://tech.yahoo.com/phones/articles/best-mobile-networks-america-ranked-130000874.html |
| J.D. Power 2026 Wireless Network Quality (survey) | Network quality | T (as reported) | not reported | 2026 | https://tech.yahoo.com/phones/articles/not-t-not-verizon-jd-131500475.html |

**Reading the scorecard**
- **Crowdsourced (Opensignal, Ookla):** T-Mobile wins almost everything. Verizon wins coverage. AT&T usually ranks 2nd or 3rd on speed and wins only "time on network" or "availability." In Opensignal July 2026 AT&T was 2nd on download speed (96.0 vs 192.5 Mbps) and, per an unconfirmed table, close on reliability (939 vs 942).
- **Controlled drive test (RootMetrics):** AT&T won outright in 1H 2025, came 2nd in 2H 2025, and was a near-tie with Verizon (98.3 vs 98.4) in 1H 2026, winning Call performance outright. This is AT&T's strongest independent evidence.

---

## 2. Data priority (QCI) tiers

Lower QCI means higher priority. QCI only matters on a *congested* cell; on an idle cell every tier gets the same speed. Carriers do not publish QCI numbers. Their FCC-required network management disclosures say only that lower-priority plans "may" be slower during congestion. Tier assignments below come from third-party QCI testing (Coverage Critic, BroadbandMap, BestPhonePlans) and from US Mobile, the only brand found that publishes its mapping. Sources conflict in places; conflicts are noted.

### Carrier disclosures (official language)
| Carrier | Disclosure excerpt | URL |
|---|---|---|
| AT&T | "may temporarily slow your speed at any time if our network is busy. We may also slow it after you use more than 50GB or 22GB of data in a single bill period." (AT&T data-info page, per search excerpt; att.com blocked for direct fetch) | https://att.com/datainfo |
| Cricket (AT&T) | "Cricket may temporarily slow data speeds if the network is busy." (2020 snapshot, may be outdated) | coveragecritic.com (via search) |
| Verizon | Prepaid Unlimited Plus: "In times of congestion, your smartphone and mobile hotspot data may be temporarily slower than other traffic after exceeding 50 GB/mo/line" | https://www.verizon.com/support/important-plan-information/ |
| T-Mobile | Customers "may notice reduced speeds in comparison to customers with a higher priority during network congestion"; T-Mobile "offer[s] a range of rate plan and brand choices with different network priorities"; Go5G: ">100GB may notice reduced speeds… due to data prioritization"; Metro and Assurance have their own disclosure pages | https://www.t-mobile.com/responsibility/consumer-info/policies/internet-service ; https://magentapulse.t-mobile.com/us/en/customer-support/plans/plan-and-feature-support/consumer-plan-comparisons |

### Tier map per network
| Network | QCI 6 | QCI 7 | QCI 8 | QCI 9 | Sources |
|---|---|---|---|---|---|
| **AT&T** | FirstNet (public safety only) | Turbo add-on; Elite 2.0 | Premium 2.0, Extra 2.0 (first 100GB), Value 2.0 (first 5GB), Prepaid Unlimited Ultra, Cricket More | Unlimited Starter SL, AT&T Prepaid Unlimited, Cricket Core/Unlimited, most MVNOs, postpaid lines after their priority-data allowance | https://broadbandmap.com/priority/ ; https://www.bestphoneplans.net/news/data-priority ; https://coveragecritic.com/mobile-phone-service/atts-data-prioritization-and-deprioritization/ |
| **Verizon** | — | Reported for first responders (Frontline), second-hand | Premium postpaid (Premium Network Access), Visible+, select MVNOs (Spectrum, US Mobile Warp Premium) | Unlimited Welcome, most prepaid, Visible base, most MVNOs, premium plans after premium data runs out | https://coveragecritic.com/verizons-premium-network-access-explained/ ; https://www.bestphoneplans.net/news/qci-qos-class-identifiers-and-priority-levels-explained |
| **T-Mobile** | All T-Mobile postpaid and prepaid (Essentials disputed: 6 or 7), Google Fi | Metro, Mint, US Mobile Light Speed, most MVNOs | data over plan thresholds (for example Go5G after 100GB) | — | https://coveragecritic.com/mobile-phone-service/qci-qos-class-identifiers-explained ; https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority |

**Structural point:** on AT&T, ordinary postpaid (QCI 8) sits only one step above Cricket Core and most MVNOs (QCI 9). Turbo/Elite (QCI 7) is the only consumer tier above it, and Cricket More reaches the *same* tier as AT&T Premium. On T-Mobile, branded plans sit one step above MVNOs. On Verizon the gap is between premium-network-access plans and everything else, including Verizon's own cheapest postpaid plan.

### Brand table
| Brand | Network | Priority vs host postpaid | Detail | Source |
|---|---|---|---|---|
| Cricket More | AT&T | Same as AT&T Premium/Extra (QCI 8) | Most Cricket plans are QCI 9 | Coverage Critic; https://www.bestphoneplans.net/news/data-priority |
| Cricket Core / Unlimited | AT&T | Lowest (QCI 9) | Same as AT&T Starter/Prepaid | https://www.bestphoneplans.net/news/data-priority |
| US Mobile Dark Star Premium | AT&T | Same as postpaid (QCI 8) | Published by US Mobile | https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority |
| US Mobile Dark Star Starter/Flex | AT&T | Lowest (QCI 9) | Priority add-on available | same |
| Boost Mobile (AT&T roaming) | AT&T | Lowest (QCI 9) **[contested]** | Coverage Critic marks it a [claim]; another source says QCI 8. Boost also runs its own network. | Coverage Critic; https://gojimobile.com/blog/boost-mobile-vs-cricket |
| Straight Talk (AT&T lines) | AT&T | Lowest (QCI 9) **[inference]** | No published mapping | https://www.networkscrutiny.com/guides/mvno-qci-levels-master-list |
| Visible | Verizon | Lowest (QCI 9) | — | https://coveragecritic.com/verizons-premium-network-access-explained/ |
| Visible+ | Verizon | Same as premium postpaid (QCI 8) | Coverage Critic: Verizon offers "the same high-priority data" via Visible+ | same |
| US Mobile Warp Premium | Verizon | Same as premium postpaid (QCI 8) | Published | https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority |
| US Mobile Warp Starter/Flex | Verizon | Lowest (QCI 9) | Priority add-on available | same |
| Spectrum Mobile | Verizon | Same as premium postpaid (QCI 8) | Coverage Critic listing; plan not specified | Coverage Critic (via search) |
| Xfinity Mobile Premium Unlimited | Verizon | Same as premium postpaid (QCI 8) | Other Xfinity plans QCI 9; Coverage Critic pages conflict | Coverage Critic (via search) |
| Xfinity Mobile other plans | Verizon | Lowest (QCI 9) **[contested]** | — | same |
| Straight Talk Gold/Platinum (Verizon) | Verizon | Same as premium postpaid (QCI 8) **[contested]** | Silver/Bronze QCI 9 | https://www.bestphoneplans.net/news/data-priority ; Network Scrutiny |
| Google Fi | T-Mobile | Same as postpaid (QCI 6) | Consistently reported | https://coveragecritic.com/mobile-phone-service/qci-qos-class-identifiers-explained |
| Mint Mobile | T-Mobile | Below postpaid (QCI 7) | — | same |
| US Mobile Light Speed | T-Mobile | Below postpaid (QCI 7) | Published by US Mobile | https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority |
| Metro by T-Mobile | T-Mobile | Below postpaid (QCI 7) | Ookla H1 2024: fastest prepaid brand, 197.49 Mbps average | https://www.t-mobile.com/news/network/metro-fastest-prepaid-provider |

### How much does deprioritization hurt? (measured data)
- **No controlled US stadium measurement was found.** Claims that MVNOs are "essentially offline" at stadiums come from consumer guides with no stated methodology (https://cellt.net/guides/data-throttling-and-deprioritization).
- **Tutela (2018, US, crowdsourced):** MVNO average downloads were **23% slower** than their host networks. On T-Mobile and Sprint, MVNOs were "within 1 Mbps" of the host; on AT&T and Verizon there was "a noticeable gulf." This is old, pre-5G data. https://www.fierce-network.com/wireless/mvno-speeds-are-23-worse-than-those-from-host-operator-report-says ; https://www.tutela.com/blog/best-mvno-us-2018-consumer-cellular-xfinity-mobile-cricket
- **Opensignal brand-MVNO study (Nov 2024–Jan 2025, 7 markets):** found "a bigger gap… in the USA" than in the UK (UK: MVNO 33.8 vs MNO 39.2 Mbps, so about 14% slower). The US figure was not found. The study excludes carrier-owned sub-brands such as Cricket, Visible and Metro. https://www.ispreview.co.uk/?p=41611 ; https://www.telecomtv.com/content/access-evolution/speed-squeeze-not-an-issue-for-mvnos-finds-report-52952/
- **Ookla 2025 (second-hand, [unconfirmed]):** MVNO users averaged within 15% of the host's speeds overall, widening to a 25–30% gap only at the most congested times in the 10 largest markets. Not verified against Ookla's original. https://www.compareinternet.com/blog/can-you-trust-mvno-internet-and-wireless-providers/ (via search)
- **Interpretation:** the measured average penalty is modest, roughly 15–25%. It concentrates at congested places and times (stadiums, festivals, rush-hour downtown cells), and is worst on AT&T and Verizon MVNOs in QCI 9. Paying for a QCI 8 brand (Cricket More, Visible+, US Mobile Premium) closes most of the gap with ordinary AT&T postpaid, because those brands sit in the same tier.

---

## 3. FirstNet: OPEN (needs sourcing)
Background **[unverified this pass]**: FirstNet is the nationwide public-safety broadband network that AT&T builds and runs under a 25-year contract (2017) with the federal FirstNet Authority. It uses Band 14 (700 MHz). When public safety isn't using Band 14 capacity, ordinary AT&T phones that support Band 14 can use it, so the build-out added consumer capacity and some coverage. FirstNet *priority and preemption* (QCI 6 and above) is for eligible public-safety users only; ordinary consumers do not get it. MVNOs and Cricket can also use Band 14 as AT&T spectrum, depending on device support. To verify: FirstNet Authority annual report for Band 14 site counts, and whether Cricket and AT&T MVNO devices camp on Band 14.
**Bottom line for consumers:** FirstNet is a real reason for first responders to choose AT&T. For everyone else, its benefit is Band 14 capacity, and anyone on the AT&T network can use that, including Cricket and MVNOs.

## 4. Rural coverage and FCC BDC mobile challenges: OPEN
- Measured: Opensignal July 2026 Coverage Experience went to **Verizon (9.7/10)**, and Ookla H1 2026 coverage to **Verizon (30.4%)**. AT&T won no coverage award in 2025–2026 Opensignal or Ookla reports. AT&T's "Time on Network" win (99.6%, Opensignal Jul 2026) means its users have *some* signal slightly more often; that is a different thing from geographic reach.
- No rural-specific Opensignal or RootMetrics figures and no FCC BDC mobile challenge outcomes were retrieved (fcc.gov blocked; search budget exhausted). Follow-up: Opensignal rural/urban analyses; BDC mobile challenge data at broadbandmap.fcc.gov.
- Practical point: in fringe rural areas the *tower*, not the brand, decides coverage. An AT&T MVNO has the same towers as AT&T, but may lack native roaming partners (open item).

## 5. Roaming, Wi-Fi calling, international: OPEN
**[unverified this pass]** All three carriers and most MVNOs support Wi-Fi calling. For international use, T-Mobile Go5G/Experience plans include basic data in 200+ countries; AT&T and Verizon mostly rely on paid day passes; Google Fi includes international data. AT&T's edge is mainly Mexico and Canada use on some plans, which is also available via Cricket. Verify current plan terms before publishing.

---

## 6. Where AT&T genuinely wins (sourced)
1. **RootMetrics 1H 2025 overall winner** (97.7 vs V 97.5, T 95.9) and **35 state awards** vs V 32, T 2. https://www.phonearena.com/news/att-t-mobile-verizon-rootmetrics-h1-2025_id172438
2. **RootMetrics 1H 2026:** effectively tied with Verizon overall (98.3 vs 98.4; shared Overall, Reliability and Speed awards) and **won Call Performance outright**. https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/
3. **Opensignal Time on Network**, won in Jan 2026 and Jul 2026 (99.6%), plus **Availability** in Jun 2025. https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/
4. **Opensignal Jul 2026: AT&T 2nd on download speed (96.0 Mbps), ahead of Verizon (89.4).** AT&T is improving fastest of the three (+39 Mbps per Opensignal commentary). https://www.androidauthority.com/t-mobile-fastest-verizon-widest-ookla-opensignal-report-3690121/
5. **AT&T Fiber is the fastest home ISP** (Ookla H1 2026, 374.75 Mbps). This is a reason to keep AT&T *Fiber*, not AT&T wireless. https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/
6. **Priority:** AT&T Premium/Extra postpaid (QCI 8) outranks Cricket Core and most AT&T MVNOs (QCI 9) on a congested cell. That is real, but Cricket More and US Mobile Dark Star Premium reach the same QCI 8 for less.

## 7. Where AT&T does not win
- Crowdsourced overall experience, speed, consistency, reliability and 5G: **T-Mobile** (Opensignal 12/16 awards in Jan and Jul 2026; Ookla Best Mobile Network in H1 2025 and H1 2026). Ookla H1 2026 score: AT&T 3rd, 72.82.
- Coverage: **Verizon** (Opensignal 9.7/10; Ookla 30.4%).
- RootMetrics 2H 2025 overall and reliability: **Verizon**.

## Open follow-ups
PCMag 2025/2026 results; Opensignal US brand-MVNO gap figure; Ookla's original MVNO/congestion analysis; FirstNet Band 14 numbers; rural reports; FCC BDC mobile challenge results; international and roaming plan terms; direct confirmation of the Opensignal Jul 2026 reliability scores.
