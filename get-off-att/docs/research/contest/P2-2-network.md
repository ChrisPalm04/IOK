# P2-2: Network counter-arguments ("AT&T has the best network")

Checked 2026-12-08. Machine-readable twin: `P2-2-network.json` (same cards and rules; it is the source of truth if the two ever differ).

**Inputs.** Phase 1 research: `why-att/R3-network.md`, `data/network_priority.json`, R5 (coverage fears), A3 (trial eSIMs); strategy `strategy/C1-conversion-education.md`; how the site shows coverage today (`app.js` `coverage()` and `coverageSec()`). Two new web searches filled gaps: Boost Mobile's move to AT&T, and FirstNet Band 14 sharing. Everything else is from Phase 1, which was built from search excerpts, so most proof is marked `search-excerpt`, not `fetched`.

**Stance.** We don't argue that AT&T's network is bad. It isn't. The honest pitch: the three networks are close nationally, AT&T wins on calls and time connected, and what matters is the towers at *your* address. We show those for free, and you can test them free before you move your number. If AT&T's towers really do win where you live, you can keep those towers for less on Cricket, Boost or US Mobile Dark Star.

**Verified labels.** `fetched` = page read directly (none this pass: carrier and report sites are blocked here). `search-excerpt` = figure seen in a search result excerpt of the cited page. `site-data` = already in the repo's data or app.js. `unverified` = general knowledge, not to be published as fact until sourced.

## Where AT&T truly wins (say it first)
- RootMetrics 1H 2025: overall winner (97.7 vs Verizon 97.5, T-Mobile 95.9) and 35 state awards.
- RootMetrics 1H 2026: shared Overall with Verizon (98.3 vs 98.4), shared Reliability and Speed, **won Call Performance outright**.
- Opensignal: Time on Network winner (99.6%, July 2026) and Availability (June 2025).
- Opensignal July 2026: 2nd on download speed (96.0 Mbps), ahead of Verizon (89.4), and improving fastest.
- AT&T Fiber is the fastest home ISP (Ookla H1 2026). That's a reason to keep the *fiber*, not the wireless plan.
- FirstNet gives real priority and preemption, but only to eligible first responders.

## Cards

### 1. best-network: "AT&T has the best network."

- **Who it's true for:** People who mostly make calls and drive between towns: AT&T won RootMetrics' 2026 call test and tied Verizon overall. Also anyone whose own address shows AT&T claiming clearly more coverage.
- **Headline:** AT&T is near the top. So are Verizon and T-Mobile.
- **Body:** Independent tests split. AT&T tied Verizon in RootMetrics' 2026 drive tests and won on calls. Tests from millions of real phones put T-Mobile first on speed and Verizon first on coverage. Nationally it's close. What you'll feel is the towers around your home and commute. We show those for your address, and you can test them free.
- **Concession:** AT&T has the best controlled-test record of the three in 2025-2026: RootMetrics overall winner in 1H 2025, near-tie and shared Overall/Reliability in 1H 2026, outright winner on calls, and Opensignal's Time on Network winner (99.6%). We say so plainly.
- **Personalize:** Pick the copy variant by the address verdict (FCC 2 km square, else county): AT&T ahead by 5+ points, about equal, or behind. Add 'Your AT&T signal is bad' line when signal answer = bad.
- **Placement:** Coverage section (#r-cov) under the verdict heading; myth slot M10 on learn.html#best-network.
- **Calc:** No new calc. Reuse coverageSec verdict (gap = best other network outdoors - AT&T outdoors in the square). Proof chips are static, re-checked each report cycle.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| RootMetrics 1H 2026 overall RootScore (controlled drive test, top postpaid plans) | Verizon 98.4, AT&T 98.3 (shared Overall award), T-Mobile 97.3; AT&T won Call Performance outright and shared Reliability and Speed | https://www.techrepublic.com/article/news-us-mobile-speeds-rootmetrics/ ; https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ | 1H 2026 | search-excerpt |
| Opensignal July 2026 awards (crowdsourced, real users' phones) | T-Mobile 12 of 16; AT&T 1 (Time on Network, 99.6%); Verizon won Coverage Experience (9.7/10) | https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/ | Apr-Jun 2026 | search-excerpt |
| Ookla Speedtest H1 2026 Best Mobile Network score | T-Mobile 80.12, Verizon 74.12, AT&T 72.82 (3rd); coverage score: Verizon 30.4% | https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ | H1 2026 | search-excerpt |
| RootMetrics 1H 2025 overall | AT&T 97.7 (winner), Verizon 97.5, T-Mobile 95.9; AT&T 35 state awards | https://www.phonearena.com/news/att-t-mobile-verizon-rootmetrics-h1-2025_id172438 | 1H 2025 | search-excerpt |

### 2. same-towers: "Cheap carriers have worse coverage."

- **Who it's true for:** Only when the cheap brand runs on a different network from the one that covers you best, or (rarely) when an MVNO lacks a roaming partner or band the host's own plans have.
- **Headline:** Only three networks exist. Cheaper brands rent the same towers.
- **Body:** Every U.S. phone plan runs on AT&T's, Verizon's or T-Mobile's towers. Cricket, Boost and US Mobile Dark Star use AT&T's. Visible, Total Wireless, Xfinity and Spectrum use Verizon's. Mint, Metro, Google Fi and Tello use T-Mobile's. Same towers, same coverage map. What can differ is speed when a tower is packed.
- **Concession:** 'Same towers' is not 'identical service'. Some MVNO plans get lower priority on a busy tower, a few lack roaming partners the host's own plans use, and Boost still mixes AT&T with its own core. Coverage maps are carriers' own claims.
- **Personalize:** On every plan card, show the plan's host network and that network's FCC figure for the user's 2 km square. If the plan's network is AT&T, say 'Same towers as your AT&T phone today'.
- **Placement:** Plan card 'runs on X network' badge with an inline 'Same towers?' popover (C1 section 3.3.3 glossary 'MVNO'); learn.html#mvnos; C1 'Why you're overpaying' block.
- **Calc:** cov_for_plan = sq[FCCK[net]][0] (outdoor) and [1] (car); for net 'VT' take the higher; for net 'A' gap = 0 by definition. Data fixes needed: Boost net 'B' -> 'A' in plans.json; US Mobile 'VT' -> 'AVT' (Dark Star exists).

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Brand-to-network mapping used for plans on the site | Visible, Total Wireless, Spectrum, Xfinity = Verizon; Mint, Google Fi, Metro, Tello = T-Mobile; Cricket, H2O, Red Pocket (AT&T SIM), Consumer Cellular (AT&T SIM) = AT&T | data/plans.json (net field and notes) | 2026-12-07 | site-data |
| US Mobile runs three networks under separate names | Dark Star = AT&T, Warp = Verizon, Light Speed = T-Mobile | https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority | 2026 | search-excerpt |
| Boost Mobile moved its customers off its own radio network onto AT&T | Primary connectivity AT&T from Nov 15, 2025; Boost keeps its own core and some T-Mobile access | https://www.usmobile.com/blog/what-network-does-boost-mobile-use/ ; https://www.fierce-network.com/wireless/echostar-fallout-about-500-boost-network-jobs-get-axed | 2025-11-15 | search-excerpt |
| Share of U.S. land each network claims 4G LTE outdoors | Verizon 62%, AT&T 59%, T-Mobile 50% (5G 7/1: T-Mobile 43%, AT&T 37%, Verizon 32%) | app.js FCC const (FCC Mobile Broadband Provider Summary, June 30, 2026 filings) | 2026-06-30 | site-data |

**Which brands run on which network** (verified label per row):

| Network | Brands |
|---|---|
| AT&T | Cricket Wireless (owned by AT&T) [site-data]; Boost Mobile (hybrid: AT&T radio network since Nov 2025, own core, some T-Mobile access) [search-excerpt]; US Mobile Dark Star (US Mobile network name) [search-excerpt]; H2O Wireless [site-data]; Red Pocket (AT&T SIM) (Red Pocket sells SIMs on all three networks) [site-data]; Consumer Cellular (AT&T SIM) (also sells T-Mobile SIMs) [site-data]; Straight Talk / Tracfone (some SIMs) (network set by SIM/device; mostly Verizon now) [search-excerpt]; FirstNet (public-safety only) [search-excerpt] |
| Verizon | Visible (owned by Verizon) [search-excerpt]; Total Wireless (owned by Verizon) [site-data]; Straight Talk / Tracfone / Page Plus (owned by Verizon; most lines on Verizon) [unverified]; Xfinity Mobile [site-data]; Spectrum Mobile (and Cox Mobile, now Spectrum-branded) [site-data]; US Mobile Warp [search-excerpt]; Red Pocket (Verizon SIM) [unverified] |
| T-Mobile | Metro by T-Mobile (owned by T-Mobile) [search-excerpt]; Mint Mobile (owned by T-Mobile) [site-data]; Google Fi [site-data]; Tello [site-data]; US Mobile Light Speed [search-excerpt]; Ultra Mobile (owned by T-Mobile) [unverified]; Consumer Cellular (T-Mobile SIM) [unverified]; Red Pocket (T-Mobile SIM) [unverified] |

### 3. lose-coverage: "I'll lose coverage if I leave AT&T."

- **Who it's true for:** People whose address or commute shows AT&T claiming clearly more coverage than Verizon and T-Mobile, which happens in some rural counties, valleys and parts of towns. Also people in buildings where only AT&T's signal gets inside.
- **Headline:** Check your street first. If AT&T wins there, keep its towers.
- **Body:** We show what each network tells the FCC it covers around your address, outdoors and in a car. If Verizon or T-Mobile claims about as much as AT&T, you likely won't notice a change. If AT&T claims more, you can still pay less: Cricket, Boost and US Mobile Dark Star run on AT&T's own towers.
- **Concession:** These are the carriers' own claims, outdoors and in cars; indoors is weaker and maps can overstate, most in fringe areas. Where AT&T claims more, leaving AT&T's network is a real risk, and we say so.
- **Personalize:** Gap between the best other network and AT&T in the user's 2 km square (outdoor and car columns), else county; the user's own signal answer (good/ok/bad).
- **Placement:** Coverage verdict heading (#r-cov) and plan card coverage tag; myth slot M1; summary line 'Signal:'.
- **Calc:** Use fit_rules C-axis. When gap_out <= -5, add a line pointing to AT&T-network brands (card keep-the-towers).

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Share of U.S. land each network claims 4G LTE outdoors | Verizon 62%, AT&T 59%, T-Mobile 50% (5G 7/1: T-Mobile 43%, AT&T 37%, Verizon 32%) | app.js FCC const (FCC Mobile Broadband Provider Summary, June 30, 2026 filings) | 2026-06-30 | site-data |
| Coverage is the top non-price reason people pick a carrier | 39% choose a carrier for network quality (J.D. Power 2026); 37% name better coverage as top non-price reason to switch (Deloitte) | https://www.jdpower.com/business/press-releases/2026-u-s-wireless-network-quality-performance-study-volume-2/ | 2026 | search-excerpt |
| Per-address FCC claims for all three networks | Outdoor and in-car % of the 2 km square and the county, per carrier | Site coverage section (FCC National Broadband Map filings) | 2026-06-30 | site-data |

### 4. deprioritization: "Cheap carriers are slow or deprioritized."

- **Who it's true for:** Heavy data users who are often in packed places at peak times: stadiums, concerts, festivals, downtown at rush hour, busy tourist towns. On a quiet tower it makes no difference.
- **Headline:** On a packed tower, cheap plans wait. Usually you won't notice.
- **Body:** When a tower is jammed, each network serves its top-priority customers first and base cheap plans wait. Measured averages put MVNOs roughly 15-25% slower, mostly at peak times. Plans like Visible+, Cricket More, US Mobile Premium and Google Fi get the same priority as the big carrier's own customers. Some AT&T plans are already low priority.
- **Concession:** It's real. On AT&T and Verizon, base MVNO plans sit in the lowest tier, and no controlled US stadium measurement exists, so the worst case is unknown. If you need full speed in crowds daily, pick a priority plan. It usually still costs less than AT&T.
- **Personalize:** Needs chips 'Fast even when it's busy' and 'Never slows down'; the plan's priority (network_priority.json brands + plan_features priority_gb); if the user names their AT&T plan, show its own tier (Value 2.0 after 5GB and Starter SL are already low).
- **Placement:** 'What's the catch?' panel (myth slot M2); priority badge on every plan card; glossary 'deprioritization'; learn.html#deprioritization.
- **Calc:** Badge = 'Same priority as {host} customers' if priority=='same as postpaid' (or priority_gb=='unlimited'); 'Same priority for first {priority_gb} GB' if numeric; 'Below {host} customers when busy' if 'below postpaid'; 'Last in line when busy' if 'lowest'; else 'Priority not published'. Fit rules P-axis.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| MVNO average download vs host networks, US, crowdsourced | 23% slower on average; within 1 Mbps on T-Mobile/Sprint, larger gap on AT&T and Verizon (pre-5G data) | https://www.fierce-network.com/wireless/mvno-speeds-are-23-worse-than-those-from-host-operator-report-says | 2018 | search-excerpt |
| Ookla analysis as reported second-hand | MVNOs within 15% of host overall; 25-30% gap at the most congested times in the 10 largest markets [unconfirmed against Ookla original] | https://www.compareinternet.com/blog/can-you-trust-mvno-internet-and-wireless-providers/ | 2025 | search-excerpt |
| AT&T's own disclosure | AT&T 'may temporarily slow your speed at any time if our network is busy' | https://att.com/datainfo | 2026 | search-excerpt |
| Priority tiers on AT&T (lower QCI = higher priority) | Premium/Extra 2.0 and Cricket More = QCI 8; Value 2.0 only for its first 5GB; Unlimited Starter SL, AT&T Prepaid, Cricket Core and most MVNOs = QCI 9 | data/network_priority.json (BroadbandMap, BestPhonePlans, Coverage Critic) | 2026 | site-data |
| Plans at host-postpaid priority | Visible+ (QCI 8), US Mobile Warp/Dark Star Premium (QCI 8, self-published), Google Fi (QCI 6, same as T-Mobile) | data/network_priority.json; https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority ; https://coveragecritic.com/verizons-premium-network-access-explained/ | 2025-2026 | site-data |

### 5. test-before-port: "What if I switch and it doesn't work where I live?"

- **Who it's true for:** Everyone moving to a different network than AT&T. Not needed when staying on AT&T's towers (Cricket, Boost, US Mobile Dark Star).
- **Headline:** Try the new network free, up to 30 days. Keep your number.
- **Body:** Add a free trial eSIM next to AT&T: Verizon and T-Mobile give 30 days, Visible 15. Your number stays on AT&T the whole time. Set data to the trial line and test at home, work, your commute and indoors for at least a week. Only move your number when every place you need passes.
- **Concession:** Needs an unlocked eSIM phone, and AT&T unlocks only paid-off phones held 60+ days, so people still paying off a phone may have to borrow one or pay off first. Trials are one per 12 months and need a little setup time.
- **Personalize:** Plan's host network picks which trial to suggest; owe > 0 adds 'unlock first' note; addresses with AT&T ahead by 5+ points get 'test before you port' as the main call to action.
- **Placement:** Switch checklist step 1 'Test the network free' (C1 section 3.5); coverage verdict 'Test before you switch' link; learn.html#test-first.
- **Calc:** trial = {V:'Verizon (30 d) or Visible (15 d)', T:'T-Mobile (30 d)', VT:'Verizon or T-Mobile, by the network you choose', A:null}[net]; if owe>0: show unlock rule; test window = min(14, trial_days-3) days.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Verizon free trial eSIM | 30 days, $0, no credit card; unlocked eSIM phone; not used in last 12 months | https://www.verizon.com/plans/free-trial | 2026-12-08 | search-excerpt |
| T-Mobile Trial | 30 days, $0, unlocked eSIM phone, T-Life app, once per 12 months (cut from 90 days in July 2025) | https://www.t-mobile.com/support/coverage/t-mobile-trial | 2026-12-08 | search-excerpt |
| Visible free eSIM trial | 15 days, $0, no card (2023 terms, re-verify) | https://www.androidcentral.com/phones/carriers/visible-extends-esim-free-trial-android | 2023 | search-excerpt |
| US Mobile free eSIM trial | 30 days, 30GB, card on file; pages conflict on port-in requirement | https://www.usmobile.com/blog/free-esim-trial/ | 2026 | search-excerpt |
| AT&T unlock rule (needed before a trial eSIM works) | Paid off and bought 60+ days ago; account not past due | https://www.att.com/support/article/wireless/KM1008728/ | 2026-06 | search-excerpt |

**Protocol: test before you port**

*Before*
1. Check Carrier Lock: iPhone Settings > General > About > Carrier Lock must say 'No SIM restrictions'. If locked and not paid off, borrow an unlocked phone for the trial.
2. Pick the trial for the plan's host network: Verizon or Visible trial for Visible, Total Wireless, Xfinity, Spectrum, US Mobile Warp; T-Mobile trial for Mint, Metro, Google Fi, Tello, US Mobile Light Speed. AT&T-network brands need no coverage test.
3. Install the trial eSIM as a second line. Keep AT&T as the line for calls and texts. Do not port, do not cancel AT&T.

*Set up*
1. Set cellular data to the trial line (iPhone: Settings > Cellular > Cellular Data; turn off 'Allow Cellular Data Switching'. Android: SIM manager > Mobile data).
2. Turn Wi-Fi off during each test so you measure the cell network, not your router.
3. To test calls on the trial line, place outgoing calls from it (trial lines get their own temporary number).

*Where to test*
1. Home: every room you use, including the kitchen, bedroom and any basement or garage.
2. Work or school: inside the building, at your desk.
3. Commute: the whole route, with music or a map streaming; note where it cuts out.
4. Indoors elsewhere you rely on: a parent's house, the gym, a store, church.
5. One busy place at a busy time (stadium, downtown at 5 p.m.) if speed in crowds matters to you.

*At each spot*
1. Bars on each line, side by side.
2. A 2-minute call from the trial line: drops, garbling?
3. A speed test on the trial line, then on AT&T (switch data back), back to back.
4. Open a video and a map.

*How long:* At least 7 days, covering weekdays, a weekend and an evening peak; ideally 14. Finish 2-3 days before the trial ends.

*Pass rule:* Pass = calls complete and data loads in every place where AT&T works for you today. One weak spot you rarely visit is OK; a weak spot at home or work is a fail: stay on AT&T's towers instead.

*Caveat:* A trial line's data priority can differ from the plan you'd buy, so a trial proves coverage better than peak-time speed.

### 6. firstnet: "AT&T runs FirstNet, the first-responder network, so it must be best."

- **Who it's true for:** Eligible public-safety workers whose agency uses FirstNet. They get priority and preemption that no consumer plan has, on Band 14 and AT&T's commercial spectrum.
- **Headline:** FirstNet priority is for first responders. Ordinary AT&T customers don't get it.
- **Body:** FirstNet is the public-safety network AT&T runs under a federal contract. Its priority and preemption go only to eligible responders on FirstNet plans. Ordinary AT&T customers only share its Band 14 airwaves when responders don't need them. If your job requires FirstNet, keep that one line. The rest of the family can still move.
- **Concession:** For responders, FirstNet is a real advantage, and its build-out added AT&T capacity that ordinary customers can use when it's idle. Verizon and T-Mobile have first-responder offers, but we haven't verified how they compare.
- **Personalize:** Proposed new optional input: 'Does anyone on your plan need FirstNet for work?' If yes, exclude that line from savings and compare the rest. Employer-paid lines handled the same way.
- **Placement:** Myth slot M9 (FAQ under results); switch checklist 'what can go wrong' (losing a FirstNet or employer discount); learn.html#firstnet.
- **Calc:** savings = bill_other_lines - best_plan(lines - firstnet_lines); keep FirstNet line cost as is.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Commercial AT&T customers may use Band 14 only when FirstNet users aren't | '...as well as Band 14 when not being used by FirstNet subscribers' | https://firstnet.gov/newsroom/press-releases/firstnet-network-expands-across-texas-advance-public-safety-communications | 2025-2026 | search-excerpt |
| Public safety gets priority and preemption on Band 14 and AT&T commercial LTE/5G | House testimony, Feb 4, 2026 | https://democrats-energycommerce.house.gov/sites/evo-subsites/democrats-energycommerce.house.gov/files/evo-media-document/agnew_testimony_cat.2026.02.04.pdf | 2026-02-04 | search-excerpt |
| FirstNet is QCI 6, above every consumer AT&T plan | FirstNet QCI 6; consumer Turbo/Elite QCI 7; Premium QCI 8 | data/network_priority.json | 2026 | site-data |
| 25-year FirstNet contract with AT&T (2017) | 25 years | General industry knowledge, not sourced this pass | 2017 | unverified |

### 7. rural: "I live rural. Only AT&T works out here."

- **Who it's true for:** Often true for someone: in many rural areas a single carrier owns the only nearby tower. But which carrier that is changes county by county, and nationally Verizon claims the most land.
- **Headline:** Out here, one tower decides. Check which network owns yours.
- **Body:** In rural areas, coverage comes down to which carrier built the nearest tower, so national rankings don't matter much. Nationally Verizon claims the most land, then AT&T, then T-Mobile. Check your county and square below. If AT&T leads, cheaper brands on AT&T's towers keep it. If another leads, test it indoors and on back roads.
- **Concession:** Rural is where an AT&T lead, when the map shows one, matters most, and where maps overstate fringe coverage most. Whether MVNOs get the same rural roaming partners as AT&T's own plans is not verified.
- **Personalize:** Rural flag (fit_rules 'thin'): every carrier under 80% outdoors in the square, or no square data and county under 80%. Then show county and square side by side and push the trial with an outdoor+indoor checklist.
- **Placement:** Coverage section (#r-cov), shown only when the thin flag is set; learn.html#rural.
- **Calc:** thin = sq.found ? max(sq.att[0], sq.vz[0], sq.tm[0]) < 80 : (cf && max(cf.att[0],cf.vz[0],cf.tm[0]) < 80); leader = argmax outdoor in square (county fallback).

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Share of U.S. land each network claims 4G LTE outdoors | Verizon 62%, AT&T 59%, T-Mobile 50% (5G 7/1: T-Mobile 43%, AT&T 37%, Verizon 32%) | app.js FCC const (FCC Mobile Broadband Provider Summary, June 30, 2026 filings) | 2026-06-30 | site-data |
| Coverage awards 2026 (crowdsourced) | Opensignal Coverage Experience: Verizon 9.7/10; Ookla coverage score: Verizon 30.4%; AT&T won neither | https://www.mobileworldlive.com/att/t-mobile-us-dominates-opensignals-july-network-awards/ ; https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ | 2026 | search-excerpt |
| Your county and 2 km square, per carrier | Outdoor and in-car % claimed | Site coverage section (FCC filings) | 2026-06-30 | site-data |

### 8. calls: "My calls don't drop on AT&T."

- **Who it's true for:** True on average in drive tests: AT&T won RootMetrics' call performance outright in 1H 2026.
- **Headline:** AT&T leads on calls, by a slim margin. Check your own spots.
- **Body:** In RootMetrics' 2026 drive tests, AT&T won call performance outright and tied Verizon on reliability, 98.3 to 98.4 overall. The margins are small. National averages say little about the rooms and roads you use. Make test calls from a free trial line at home, at work and on your commute before you decide.
- **Concession:** AT&T's calling record is genuinely the best of the three in recent drive tests, and it spends the most time connected. One outage doesn't change that average.
- **Personalize:** Signal answer: good -> lead with concession; bad -> 'Your own experience says otherwise; test another network'.
- **Placement:** Coverage section footnote; learn.html#calls; myth slot M10 variant.
- **Calc:** None beyond signal answer.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| RootMetrics 1H 2026 overall RootScore (controlled drive test, top postpaid plans) | Verizon 98.4, AT&T 98.3 (shared Overall award), T-Mobile 97.3; AT&T won Call Performance outright and shared Reliability and Speed | https://www.techrepublic.com/article/news-us-mobile-speeds-rootmetrics/ ; https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ | 1H 2026 | search-excerpt |
| Opensignal July 2026 Time on Network | AT&T 99.6% (winner); reliability scores close: T-Mobile 942, AT&T 939, Verizon 932 [unconfirmed table] | https://insights.opensignal.com/reports/2026/07/usa/mobile-network-experience | Apr-Jun 2026 | search-excerpt |
| AT&T nationwide outage | Feb 22, 2024: 12+ hours, 92M+ calls blocked, 25,000+ 911 attempts blocked; $5 credit | https://www.fierce-network.com/wireless/fcc-reports-atts-nationwide-outage-february | 2024-02-22 | search-excerpt |

### 9. speed: "AT&T's 5G is faster."

- **Who it's true for:** Faster than Verizon in Opensignal's crowdsourced test (96.0 vs 89.4 Mbps), and AT&T shared RootMetrics' 1H 2026 speed award.
- **Headline:** T-Mobile measured fastest in 2026. AT&T sits in the middle.
- **Body:** In Opensignal's tests from real phones, T-Mobile users averaged 192.5 Mbps downloads, AT&T 96.0 and Verizon 89.4. RootMetrics' drive tests found medians of 392 for T-Mobile, 302 for Verizon and 229 for AT&T. Each is plenty for HD video. The speed at your address matters more, and a free trial shows it.
- **Concession:** AT&T is improving fastest (+39 Mbps per Opensignal commentary), beats Verizon on Opensignal's speed measure, and shared RootMetrics' speed award. AT&T Fiber is the fastest home ISP (Ookla H1 2026), which is a reason to keep AT&T Fiber, not AT&T wireless.
- **Personalize:** Today: all-carrier Ookla speed near the address. When carrier-specific measured data lands (separate workstream), show per-network medians for the user's area instead.
- **Placement:** Coverage section next to measured speeds (myth slot M6); learn.html#speed.
- **Calc:** None today; swap in per-carrier medians when available, hide if fewer than 10 tests per carrier.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Opensignal July 2026 download speed | T-Mobile 192.5, AT&T 96.0, Verizon 89.4 Mbps | https://www.androidauthority.com/t-mobile-fastest-verizon-widest-ookla-opensignal-report-3690121/ | Apr-Jun 2026 | search-excerpt |
| RootMetrics 1H 2026 median download | T-Mobile 392, Verizon 302, AT&T 228.7 Mbps; speed award shared by T-Mobile and AT&T | https://www.techrepublic.com/article/news-us-mobile-speeds-rootmetrics/ ; https://broadbandbreakfast.com/ookla-at-t-standout-performer-in-2026/ | 1H 2026 | search-excerpt |
| Ookla Speedtest H1 2026 Best Mobile Network score | T-Mobile 80.12, Verizon 74.12, AT&T 72.82 (3rd); coverage score: Verizon 30.4% | https://broadbandbreakfast.com/ookla-t-mobile-receives-best-mobile-network-in-first-half-of-2026/ | H1 2026 | search-excerpt |
| Measured mobile speeds near the address | Ookla open data, all carriers combined | Site coverage section | 2026-Q3 | site-data |

### 10. keep-the-towers: "AT&T is the only one that works at my house or job."

- **Who it's true for:** Anyone whose FCC data, trial or experience shows AT&T is uniquely good where they live or work.
- **Headline:** Keep AT&T's towers. Stop paying AT&T's prices.
- **Body:** If only AT&T works where you are, you don't have to leave its towers. Cricket is owned by AT&T, and Boost and US Mobile Dark Star also run on AT&T's network. Coverage stays the same, no trial needed. For busy-tower speed, Cricket More and Dark Star Premium get the same priority as AT&T's main unlimited plans.
- **Concession:** These are mostly prepaid brands, with fewer stores and fewer phone deals, and base Cricket plans are last in line on busy towers. Our price list doesn't include Cricket or other AT&T-network brands yet, so we can't show your exact savings on them.
- **Personalize:** Triggered when coverage verdict is 'AT&T claims more' (gap_out <= -5) or signal = good and the user selects 'Works where I live'.
- **Placement:** Coverage verdict when AT&T leads; plan list as 'Same towers as now' group once priced; learn.html#keep-towers.
- **Calc:** Needs data work: add Cricket (Core, More), US Mobile Dark Star (Starter, Premium) and Boost to plans.json with net 'A'. Then rank them first when C-axis verdict is 'att_leads'.

| Claim | Figure | Source | As of | Verified |
|---|---|---|---|---|
| Cricket More and US Mobile Dark Star Premium sit in AT&T's postpaid priority tier | QCI 8, same as AT&T Premium/Extra 2.0 | https://www.bestphoneplans.net/news/data-priority ; https://www.usmobile.com/help/docs/our-plans/plan-add-ons/data-priority | 2026 | search-excerpt |
| Cricket Core / Unlimited priority | QCI 9 (lowest), same as AT&T Unlimited Starter SL and AT&T Prepaid | https://www.bestphoneplans.net/news/data-priority | 2026 | search-excerpt |
| Boost Mobile runs on AT&T's radio network | Since Nov 15, 2025 | https://www.usmobile.com/blog/what-network-does-boost-mobile-use/ ; https://www.fierce-network.com/wireless/echostar-fallout-about-500-boost-network-jobs-get-axed | 2025-11-15 | search-excerpt |
| Cricket is AT&T's own prepaid brand | owned by AT&T | data/plans.json notes (AT&T-network MVNOs) | 2026-12-07 | site-data |

## Network fit verdict (per address, per plan, per need)

**Inputs the site already has:** FCC claims per carrier for the 2 km square (`sq.att/vz/tm = [outdoor %, in-car %]`, `sq.found`), the same for the county (`cty.fcc`), the national FCC const, the signal answer (`good|ok|bad`), the need chips (C1 §3.4: `busy` = "Fast even when it's busy", `steady` = "Never slows down"), and plan priority (`network_priority.json` brands, `plan_features.json` `priority_gb` / `priority_after`). **One proposed new input:** "Does anyone on your plan need FirstNet for work?"

**Derived values.** `gap_out` = (best of the plan's networks, outdoor %) − AT&T outdoor %. `gap_car` = same for the in-car column. Use the square, else the county, else the national figures. For `net = "VT"` (US Mobile) take the better network. Treat Boost as `A`. `thin` = all three carriers under 80% outdoors in the square (or county when there's no square).

Coverage rules are checked top to bottom; the first match wins. T1 then applies as a modifier. The priority rule is picked separately. The final verdict is the worse of the two axes (good < test < poor).

| Rule | Axis | When | Verdict | Label shown | Action |
|---|---|---|---|---|---|
| F0 | override | user says a line needs FirstNet for work | keep_line | Keep the FirstNet line | exclude FirstNet lines from savings |
| C0 | coverage | plan net == 'A' (Cricket, Boost, US Mobile Dark Star) | good | Same towers as now | no coverage test needed |
| C1 | coverage | no square (sq.found false or missing) and no county data | test | No local data: test first | show test-before-port |
| C2 | coverage | gap_out >= 5 and gap_car > -5 | good | Claims more coverage than AT&T | none |
| C3 | coverage | -5 < gap_out < 5 and gap_car > -5 and signal != 'bad' | good | About the same coverage | offer trial (soft) |
| C5 | coverage | gap_out > -5 and gap_car <= -5 | test | Same near home, weaker on the road | show test-before-port, commute first |
| C4 | coverage | gap_out > -5 and signal == 'bad' | good | Worth testing: may be better | offer trial |
| C6 | coverage | gap_out <= -5 and signal == 'bad' | test | AT&T claims more, but yours is bad | show test-before-port |
| C7 | coverage | -15 < gap_out <= -5 and signal in ('good','ok') | test | AT&T claims more: test first | show test-before-port and keep-the-towers |
| C8 | coverage | gap_out <= -15 and signal in ('good','ok') | poor | AT&T's towers win here | demote plan; promote net 'A' brands |
| T1 | modifier | thin: all three carriers < 80% outdoor in square (or county if no square) | downgrade good->test | Rural: maps are less reliable | append rural card |
| P0 | priority | no 'busy' or 'steady' need chip | good | (badge only) | none |
| P1 | priority | 'steady' (Never slows down) and priority in ('lowest','below postpaid') and priority_gb != 'unlimited' | poor | Slows on busy towers | suggest same-network plan with priority 'same as postpaid' |
| P2 | priority | 'busy' (Fast even when busy) and priority == 'lowest' (or priority_gb == 0) | poor | Last in line when busy | suggest priority plan |
| P3 | priority | 'busy' and priority == 'below postpaid', or numeric priority_gb < 50 | test | Some slowdowns in crowds | none |
| P4 | priority | priority == 'same as postpaid' or priority_gb == 'unlimited' or >= 50 | good | Same priority as {host} customers | none |
| FINAL | combine | always | worst of coverage verdict (after T1) and priority verdict; order good < test < poor | good -> 'Good fit'; test -> 'Test first (free)'; poor -> 'Poor fit here' + reason | see below |

**Final label:** good → "Good fit"; test → "Test first (free)" with the protocol card; poor → "Poor fit here" plus the deciding rule's reason. A plan that's poor only on priority stays visible but greyed, with its reason (C1 §3.4).

**Worked examples**
- Huntsville-type suburb: AT&T 98/97, Verizon 99/98, T-Mobile 96/95, signal ok, no chips. Visible → C3 good, P0 → **Good fit**, "About the same coverage".
- Same address, chip "Never slows down": Visible base (lowest) → P1 poor → **Poor fit here: slows on busy towers. Visible+ Pro doesn't.**
- Rural county: AT&T 71/64, Verizon 52/45, T-Mobile 30/22, signal good. Verizon plans → gap −19 → C8 **Poor fit**. T1 thin. Cricket → C0 **Good fit: same towers as now**.
- Same rural county, signal bad: Verizon → C6 **Test first**.

**Threshold note.** `app.js coverage()` uses +2 / −3 points for Better/Worse, while `coverageSec()` and the C1 "Works where I live" rule use ±5. Pick one. ±5 is suggested, because FCC claims are coarse and a 3-point gap isn't meaningful.

## Data issues found (for the owners; not edited here)
1. **Boost Mobile is `net: "B"` in `data/plans.json`.** Boost moved customers onto AT&T's radio network on Nov 15, 2025 (search-excerpt; usmobile.com, fierce-network.com). It should be `A`, or `A` with a note that it still has some T-Mobile access. Today it gets "Not compared" for coverage.
2. **A3 says "Mint and US Mobile Dark Star on T-Mobile".** Dark Star is AT&T. Light Speed is T-Mobile (US Mobile's own data-priority page, in R3 and network_priority.json).
3. **US Mobile is `net: "VT"`.** It also sells Dark Star on AT&T, so `AVT` would let it serve the "keep AT&T's towers" case.
4. **No AT&T-network plans are priced** (Cricket, H2O and others are excluded by plans.json notes). Without them, the keep-the-towers card can't show a dollar figure. Add Cricket Core and More, plus US Mobile Dark Star Starter and Premium.
5. `plan_features.json` has `priority_after` null for most plans. The badges need the brand-level priority from `network_priority.json` as a fallback.

## Open items (do not publish as fact until sourced)
- FirstNet 25-year contract date, and whether Cricket and MVNO phones use Band 14 (unverified).
- US MVNO speed gap. The Ookla 15% / 25–30% figure is second-hand. Opensignal's US gap figure wasn't found. Tutela's figure is from 2018.
- Whether trial eSIM lines get postpaid priority (affects what a trial proves about peak speed).
- Visible trial terms (2023 source). US Mobile trial port-in requirement.
- MVNO rural roaming partners vs the host's own plans.
- Ownership rows marked `unverified` in the brand table (Page Plus, Ultra, Red Pocket Verizon/T-Mobile SIMs, Consumer Cellular T-Mobile SIM).
- Per-carrier measured speed at the address is pending the separate measured-data workstream. Card `speed` is ready to swap it in.

## Sources added this pass
- Boost on AT&T: https://www.usmobile.com/blog/what-network-does-boost-mobile-use/ ; https://www.fierce-network.com/wireless/echostar-fallout-about-500-boost-network-jobs-get-axed ; https://www.benton.org/headlines/echostars-future-facilities-based-mno-toast-amid-spectrum-sale-att
- FirstNet Band 14 sharing and priority: https://firstnet.gov/newsroom/press-releases/firstnet-network-expands-across-texas-advance-public-safety-communications ; https://democrats-energycommerce.house.gov/sites/evo-subsites/democrats-energycommerce.house.gov/files/evo-media-document/agnew_testimony_cat.2026.02.04.pdf
