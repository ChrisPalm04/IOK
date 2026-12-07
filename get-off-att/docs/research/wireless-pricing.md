# Wireless pricing re-check, 2026-12-07

Scope: every `flag:1` plan in `data/plans.json` plus the AT&T and T-Mobile per-line fees and the T-Mobile switching offer (Keep & Switch).

## Method and access

- **Internet Archive: not reachable.** `archive.org/wayback/available` and `web.archive.org/web/2026/...` were both refused. The agent proxy returned 403 "no rule allows this host" from the shell, and web fetch failed with ENOTFOUND or "unable to fetch". No snapshot was read, so there are no snapshot timestamps in this report.
- **Carrier sites: still not reachable** (www.att.com, about.att.com: ENOTFOUND).
- **Fallback:** web search limited to the carrier's own domain (att.com, t-mobile.com, metrobyt-mobile.com, usmobile.com), plus open-web search for fee changes. A search index gives a page's age, not a capture timestamp, so "date" below is the page age the index reported on 2026-12-07.
- **Rule for clearing a flag:** the value comes from the carrier's own page dated within about 60 days, or two independent current sources agree and nothing current contradicts them.

## Checks

| Item | Old | New | Source (carrier domain unless noted) | Source date | Verdict |
|---|---|---|---|---|---|
| AT&T fee (Admin & Regulatory Cost Recovery), all 3 AT&T plans | 3.99 | **4.99** | att.com/legal/terms.otherWirelessFeeSchedule.html ("$4.99 effective August 5, 2026"); corroborated by PhoneArena, Yahoo/AOL, saveonphone.com (2026-08-03), billcreep.com (late Nov 2026) | Effective 2026-08-05; no later change found | **Changed, verified.** Raises AT&T's monthly cost by $1 a line, so savings go up |
| T-Mobile fee (Regulatory Programs & Telco Recovery) | 5.49 | 5.49 | t-mobile.com first-responder and business plan disclosures ("totaling $5.49 for Voice Lines"); Android Authority, AndroidHeadlines (2026-09), shopcellplans.com: $4.49 to $5.49 effective 2026-10-12 | Effective 2026-10-12 | **Confirmed.** $4.49 was the Jan to Oct 2026 rate; the $4.49 pages are stale |
| AT&T Unlimited Value 2.0 | 50/90/105/120/150, flag | 50/90/105/120/150, **flag cleared** | att.com/support/article/wireless/000123504/ (plan-change page: $50/$90/$105/$120 with AutoPay, $60/$110/$135/$160 without); att.com/plans/wireless/ ($50, $45, $35 a line); get.att.com family guide ($30 a line at 4 lines) | Support page about 67 days old (early Oct 2026); plans page about 187 days old | **Verified for 1 to 4 lines** (two AT&T sources agree). The 5-line price is the 4+ line rate ($30 a line), an assumption. `src` now points to the support page |
| AT&T Unlimited Premium 2.0 | 90/160/195/200/250, flag | unchanged, **flag kept** | Support page 000123504: $90/$160/$195/$200 (4 lines = $50 a line); att.com/plans/wireless/: $50 a line at 4 lines; AT&T brochure (about.att.com 2026 PDF) and newer AT&T pages (about 38 days old): $90/$80/$65/**$55** a line | Mixed: early Oct to late Oct 2026 | **1 to 3 lines verified. 4 to 5 lines conflict** ($200/$250 vs $220/$275). Kept the lower $50, which understates savings. The note says so |
| AT&T Unlimited Extra 2.0 | not flagged | fee only (4.99) | (unchanged prices) | | Fee updated only |
| T-Mobile Experience Beyond | 100/170/170/215/260, flag | unchanged, **flag cleared** | t-mobile.com/cell-phone-plans and the military page: $105/$180/$230/$280 for 1 to 4 lines before AutoPay. Less $5 a line AutoPay gives $100/$170. Homepage: $56.67 a line for 3 lines (= $170, 3rd line free); employee-discount table: $215 for 4 lines | Current plan pages; table undated | **Verified for 1 to 4 lines** (the figures agree). The 5-line price follows the same per-line step |
| T-Mobile Essentials Saver | 50 (1 line), flag | unchanged, **flag cleared** | t-mobile.com plan pages ("$50/mo with AutoPay"); magentapulse.t-mobile.com support page ($50 with AutoPay, $55 regular); PhoneArena and WhistleOut agree | Undated, no conflicting value anywhere | **Verified** (several sources agree) |
| T-Mobile Essentials | 60/90/90/100/125, flag | unchanged, **flag kept** | t-mobile.com: 2 lines $90 with AutoPay; Essentials 2.0 $30 a line for 3 lines (3rd line free = $90); 4+ lines $25 a line (limited time, up to 6 lines) | Mixed, about 4 months old to current | **2 to 5 lines verified. 1 line ($60) not found** on any current T-Mobile page. One savings page shows a 2-line $80 bundle with phones (promo, not used) |
| T-Mobile Experience More | not flagged | note only | | | Note now says Keep & Switch covers up to 4 lines |
| T-Mobile Keep & Switch (`kp` 800) | 800 | 800 | t-mobile.com/support/new-to-tmobile/keep-and-switch and the switch page: up to $800 a line on a virtual prepaid card, up to 4 lines, device financed at least 90 days | Newer page about 58 days old | **Confirmed.** The 3rd-line-free promotion also applies to Essentials, Experience More and Experience Beyond and can be combined with Keep & Switch |
| Metro Flex Unlimited | 50/null/null/120/null, flag | unchanged, **flag kept** | metrobyt-mobile.com/metro-flex: $50 a month with AutoPay, "when you get 4 lines, you pay only $30 each"; launch post: family of 4 at $30 a person | Flex page current; launch post about 594 days old | **1 and 4 lines verified. 2, 3 and 5 lines not published.** The $35/$70/$105 table on /phone-plans belongs to a different plan and is not used |
| US Mobile Unlimited Premium | 44/88/132/176/220, flag | unchanged, **flag cleared** | usmobile.com/blog/best-cell-phone-plans-december-2026/, the November 2026 editions and the 2-line post: $44 a line, taxes and fees included, no multi-line discount ($390 a year if paid yearly) | Nov to Dec 2026 | **Verified.** `src` updated. Port-in promo ($25 for 6 months) not counted |

## Still unverified (flag:1 remains)

1. **AT&T Unlimited Premium 2.0, 4 and 5 lines:** $50 vs $55 a line. Needs a live look at att.com/plans/unlimited-data-plans/.
2. **T-Mobile Essentials, 1 line ($60).**
3. **Metro Flex Unlimited, 2, 3 and 5 lines** (null in data; the site shows "not published").

Also unverified (no flag in the schema): the 5-line totals for AT&T Value 2.0 and T-Mobile Experience Beyond are worked out from the 4+ line rate and per-line step.

## Notes for other owners (not edited here)

- `methodology.html` still says "AT&T $3.99". It should say **$4.99**.
- `methodology.html` says "where pages disagreed we used the higher price". For AT&T, the baseline, the conservative choice is the **lower** price, so the Premium 2.0 4+ line entry uses $50. The wording should cover that case.
- The `app.js` fallback array (lines ~19-20) has older T-Mobile totals (e.g. Experience More `[85,140,170,200,230]`) that differ from plans.json.
