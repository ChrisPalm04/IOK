# Content audit: consumer advice, fairness, legal risk

Consumer Policy & Content Editor, 2026-12-07. Not legal advice: items marked **OWNER** need the owner's call, and ideally a lawyer's.

**How sources were checked.** fcc.gov, att.com and govinfo.gov were blocked from the build container (403 / DNS). Claims were checked against the primary URLs listed, read through web-search extracts of those exact pages on 2026-12-07. Where the extract and a page disagreed or were thin, the row says "re-read". **Before launch, someone with a normal browser should open each `att.com` and `fcc.gov` link once** (about 10 minutes).

New pages written: `privacy.html`, `terms.html`, `methodology.html`.

---

## 1. Fact-check: index.html

| # | Where (index.html) | Claim | Verdict | Primary source (read 2026-12-07) |
|---|---|---|---|---|
| 1 | Exit step 1, l.94 | "Visible, US Mobile and others offer eSIM trials, so you can test before you port." | **Needs change.** Visible's free trial (15 days) uses a temporary number. US Mobile's 30-day trial **requires porting your number in**, so it isn't "test before you port." | visible.com free trial (via lightreading.com/ai-automation/verizons-visible-uses-esim-for-free-network-test-drive); usmobile.com/blog/free-esim-trial/ |
| 2 | Exit step 2, l.95 | "Dial *7678 … or use the myAT&T app, to generate a number transfer PIN. Write down your account number." | **Correct, add two facts.** AT&T's page says dial **\*PORT** (same keys as *7678), needs your account passcode. PIN expires after a few days (re-read the exact number on the page). **Wireless Account Lock blocks transfers** and must be off. | att.com/support/article/wireless/KM1447526/ |
| 3 | Exit step 3, l.96 | "Request it on AT&T's device unlock page once the phone is paid off. If you still owe, a switch deal may pay it, or you pay it when you leave." | **Needs change.** AT&T also requires: bought more than 60 days ago, not reported lost or stolen or tied to fraud, not active on another AT&T account, and for current customers, a bill that isn't past due. You can't unlock while you still owe, so "pay it when you leave" comes *before* unlocking. Former customers can request unlocks (CTIA code). | att.com/deviceunlock and att.com/support/article/wireless/KM1008728/ (FAQ updated 2026-03-09); CTIA Consumer Code, att.com/support/article/wireless/KM1255524; fcc.gov/general/cell-phone-unlocking |
| 4 | Exit step 4, l.97 | "Ask the new carrier to port your number. When the port completes, that AT&T line closes on its own. Cancel first and you can lose your number." | **Correct.** Porting ends service for that number with the old carrier; don't cancel before porting. Add: other lines and AT&T Internet stay open. | fcc.gov/consumers/guides/porting-keeping-your-phone-number-when-you-change-providers; fcc.gov/general/wireless-local-number-portability |
| 5 | Exit step 5, l.98 | "close the AT&T account in chat or by phone. Screenshot the confirmation." | **Correct, add internet equipment.** AT&T Internet: return the gateway within 21 days of the disconnect date or pay a non-return fee ($150 for the standard Wi-Fi gateway per the fee schedule). | att.com/howtocancel; att.com/support/article/my-account/KM1009508; att.com/legal/terms.ATTInternetConsumerFeeSchedule.html |
| 6 | Exit step 6, l.99 | "Anything billed after your port date that AT&T won't fix goes to the FCC… It's free, and carriers must respond." | **Needs change.** AT&T **does not prorate** on cancellation: "If you cancel in the middle of a bill period, you're responsible for the entire period." A charge after the port date for the rest of that period is policy, not an error. FCC: provider must respond in writing within 30 days. (Forum posts say CA, IL, NY may differ; not verified, so not stated.) | att.com/howtocancel; att.com/support/smallbusiness/article/smb-my-account/KM1322512; consumercomplaints.fcc.gov/hc/en-us/articles/205082880; fcc.gov/consumers/guides/filing-informal-complaint |
| 7 | Rights card 1, l.137 | "Carriers must port it on request, even if you owe them money. Any balance is billed separately." | **Needs change (wording).** FCC: the old carrier "may not delay or refuse to port a number even if [you] owe money for an outstanding balance or termination fee"; you still owe it. "On request" overstates it: the request must be valid (right account number, PIN, name). | fcc.gov porting guide (above); 47 CFR 52.35 one-business-day simple ports |
| 8 | Rights card 2, l.138 | "Internet providers must show FCC broadband labels with the monthly price and every fee." | **Needs change.** Labels apply to **home and mobile** broadband, at the point of sale (47 CFR 8.1). The FCC's July 22, 2026 order (FCC 26-48, Fed. Reg. Aug 13, 2026) lets providers show pass-through fees as **one total**, once the FCC announces the compliance date. "Every fee" is no longer safe. | docs.fcc.gov/public/attachments/FCC-26-48A1.pdf; federalregister.gov/documents/2026/08/13/2026-16503 |
| 9 | Rights card 3, l.139 | "A free complaint that works. Carriers must answer complaints filed at consumercomplaints.fcc.gov." | **Needs change.** Free and answered in writing within 30 days: yes. "That works": no promise. The owner's own FCC complaint ended in five refusals. | consumercomplaints.fcc.gov/hc/en-us/articles/205082880 |
| 10 | Results note, l.417 | "Check the FCC map… challenge wrong data. It's free, and providers must respond." | **Correct.** Provider has 60 days to respond, or the challenge is conceded automatically. | help.bdc.fcc.gov/hc/en-us/articles/11296823221403; help.bdc.fcc.gov/hc/articles/10476068909467 |
| 11 | Phone results, l.626 | "You owe $X on phones. Leaving makes it due, whichever carrier you pick." | **Correct.** AT&T: remaining installment balance is due on cancelling the line (pages say "next bill" or "immediately"). No ETF on installment plans. | att.com/support/article/wireless/KM1395721 |
| 12 | plans.json `n`, T-Mobile | "Keep & Switch pays off up to $800 a phone (prepaid card)." | **Needs change.** T-Mobile reimburses **after** you switch, as a virtual prepaid Mastercard (up to 15 days after you submit your final bill). It doesn't pay AT&T directly. Line limit varies by source (4 or 8), so re-read. | t-mobile.com/support/new-to-tmobile/keep-and-switch |
| 13 | Exit plan general | Early termination fees | **No claim on page. Correct to stay silent**, plus one added line: current AT&T wireless plans use installment agreements, not contracts, and AT&T says an installment plan means no ETF. Older contract plans may still have one. | att.com/support/article/wireless/KM1395721 |
| 14 | Hero / wizard privacy text, l.67, l.179 | "Your address goes from your browser straight to the U.S. Census geocoder… isn't stored… unless you tick Remember" | **l.67 correct.** **l.179 needs change**: "Not stored" sits next to the Remember box, which *does* store it. Note: **all other answers (bills, lines, owed, ZIP, state) are always saved to localStorage** (`save()` l.395-398), Remember or not. Disclosed on privacy.html. | Code: index.html l.252, 395-398 |
| 15 | "Not in it for the money" card, l.125 | "Every number links to where it came from." | **Needs change.** National coverage figures and tax averages are named, not all linked. | Code review |
| 16 | Sources, l.152 | "Prices from each provider's plan pages and FCC broadband labels" | **Needs change.** `data/isp_plans.json` uses third-party listings (broadbandnow.com, highspeedinternet.com, broadbandsearch.net, ispreports.org and others) for some providers. | data/isp_plans.json `src` fields |
| 17 | Sources, l.154 | "From each carrier's own published plan pages" | **Needs change.** `data/plans.json` notes say carrier pages were read through search-engine extracts, and US Mobile prices come from its blog. 8 of 20 plans are flagged. | data/plans.json `notes`, `flag` |
| 18 | Sources, l.155 + taxes | Tax Foundation 2026 table, national average 28.81% | **Correct (as the source states).** IL highest (state-local over 25%), then AR 22.0%, WA 21.9%. `taxes.json` avg = 14.42% state/local + 14.39% federal USF. This is an estimate: applying a combined rate to plan+fees ignores local variation and the untaxed share of the bill. methodology.html says so. | taxfoundation.org/data/all/state/wireless-taxes-cell-phone-tax-rates-by-state-2026/ |
| 19 | Coverage text, l.156, l.84 | FCC June 30, 2026 filings, share of land 4G LTE | **Correct.** `data/fcc/counties.json` `_asof` 2026-06-30, file `..._J26_24nov2026.csv`. | pipeline/build_fcc.py |
| 20 | `FCC` constant, l.236, used in `coverage()` l.262 | "Nationally… 5G {g5}% vs AT&T's {g5}%" (AT&T 37, Verizon 32, T-Mobile 43) | **Unsourced. Remove or source.** `_nat` in counties.json has LTE outdoors (58.6 / 62.1 / 50.0) and **in-car** (35.8 / 29.4 / 22.2), with no 5G. LTE values match after rounding. The 5G numbers aren't in any file in the repo. | data/fcc/counties.json `_nat` |
| 21 | Speeds, l.84, l.477 | "Ookla Speedtest open data, July–September 2026" | **Correct per pipeline; re-read.** I couldn't independently confirm the Q3 2026 release date (the GitHub README only names Q1 2026 as the latest). Attribution and license are **missing** (see L6). | github.com/teamookla/ookla-open-data |
| 22 | All-in pricing / junk fees | (not on page) | **Don't add a claim.** The FCC all-in pricing rule covers **cable and satellite TV only** (47 CFR 76.310). The FTC fee rule (effective 2025-05-12) covers **live-event tickets and short-term lodging only**. Neither covers phone plans or broadband. If anyone proposes "carriers must show the all-in price," it's wrong. | Fed. Reg. 2024-07404 (FCC all-in, video); ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions |
| 23 | why.html l.115 | "No ads, no commissions, no carrier paying for placement, no data collected." | **Needs change.** The host logs IPs, and Google Fonts, cdnjs and Census get IPs. "No data sold" is true. | privacy.html |

---

## 2. Copy changes for files I don't own (exact old -> new)

### index.html

1. l.94
   - OLD: `<p>Check the new carrier's map at home and work. Visible, US Mobile and others offer eSIM trials, so you can test before you port.</p>`
   - NEW: `<p>Check the new carrier's map at home and work. Visible offers a free eSIM trial with a temporary number, so you can test its network before you port. Other trials may need your number first, so read the terms.</p>`
2. l.95
   - OLD: `<p>Dial *7678 from your AT&amp;T phone, or use the myAT&amp;T app, to generate a number transfer PIN. Write down your account number.</p>`
   - NEW: `<p>Dial *PORT (*7678) from your AT&amp;T phone, or use your profile in the myAT&amp;T app, to get a number transfer PIN. It expires in a few days, so get it right before you switch. Turn off Wireless Account Lock if you set it. Write down your account number.</p>`
3. l.96
   - OLD: `<p>Request it on AT&amp;T's device unlock page once the phone is paid off. If you still owe, a switch deal may pay it, or you pay it when you leave.</p>`
   - NEW: `<p>AT&amp;T unlocks a phone that's paid off, was bought more than 60 days ago and isn't reported lost or stolen. Your bill can't be past due. Still owe on it? Pay it off first. A switch deal may pay you back. You can request the unlock at att.com/deviceunlock even after you leave.</p>`
4. l.97 (append one sentence)
   - OLD: `Cancel first and you can lose your number.</p>`
   - NEW: `Cancel first and you can lose your number. Other lines and AT&amp;T Internet stay open until you close them.</p>`
5. l.98
   - OLD: `<p>Once every line works on the new carrier, close the AT&amp;T account in chat or by phone. Screenshot the confirmation.</p>`
   - NEW: `<p>Once every line works on the new carrier, close the AT&amp;T account in chat or by phone. Screenshot the confirmation. Had AT&amp;T Internet? Return the gateway within 21 days or AT&amp;T charges a non-return fee, usually $150. Keep the shipping receipt.</p>`
6. l.99
   - OLD: `<p>Anything billed after your port date that AT&amp;T won't fix goes to the FCC at consumercomplaints.fcc.gov. It's free, and carriers must respond.</p>`
   - NEW: `<p>AT&amp;T doesn't prorate when you leave: you pay for the whole bill period. Port near the end of your cycle. Your phone balance comes due on the last bill. If a charge is wrong and AT&amp;T won't fix it, file at consumercomplaints.fcc.gov. It's free, and AT&amp;T must answer in writing within 30 days.</p>`
7. l.137
   - OLD: `<p style="color:var(--ink-2)">Carriers must port it on request, even if you owe them money. Any balance is billed separately.</p>`
   - NEW: `<p style="color:var(--ink-2)">Once you ask a new carrier to port it, your old carrier can't refuse or delay because you owe money. You still owe the balance.</p>`
8. l.138
   - OLD: `<p style="color:var(--ink-2)">Internet providers must show FCC broadband labels with the monthly price and every fee.</p>`
   - NEW: `<p style="color:var(--ink-2)">Home and mobile internet providers must show an FCC broadband label before you buy: the monthly price, any intro rate and the fees they add.</p>`
9. l.139
   - OLD: `<h3>A free complaint that works</h3><p style="color:var(--ink-2)">Carriers must answer complaints filed at consumercomplaints.fcc.gov. Keep everything in writing.</p>`
   - NEW: `<h3>A free complaint, answered in writing</h3><p style="color:var(--ink-2)">File at consumercomplaints.fcc.gov. The carrier must answer you in writing within 30 days. Keep everything in writing.</p>`
10. l.125
    - OLD: `Every number links to where it came from.`
    - NEW: `Every number names its source and date. <a href="methodology.html">How we get the numbers</a>.`
11. l.124 (link the privacy page)
    - OLD: `An address you look up goes only to the U.S. Census geocoder.</p>`
    - NEW: `An address you look up goes only to the U.S. Census geocoder. <a href="privacy.html">Privacy</a>.</p>`
12. l.152
    - OLD: `Prices from each provider's plan pages and FCC broadband labels, linked on every result.`
    - NEW: `Prices from each provider's plan pages and FCC broadband labels, and for a few small providers, third-party price listings. Linked on every result.`
13. l.154
    - OLD: `From each carrier's own published plan pages, checked <span class="ck-date"></span>, linked on every result.`
    - NEW: `From each carrier's own published plan pages, checked <span class="ck-date"></span>, linked on every result. Plans we couldn't fully confirm are flagged.`
14. l.179
    - OLD: `Goes from your browser straight to the U.S. Census geocoder. Not stored or sent anywhere else.`
    - NEW: `Goes from your browser straight to the U.S. Census geocoder, nowhere else. Saved on this device only if you tick Remember.`
15. l.262 (`coverage()`), until the 5G figures have a source:
    - OLD: `` 4G covers ${best.lte}% of U.S. land vs AT&T's ${a.lte}%; 5G ${best.g5}% vs ${a.g5}%.` ``
    - NEW: `` 4G LTE covers ${best.lte}% of U.S. land vs AT&T's ${a.lte}%, outdoors, per FCC filings.` ``
    - Also l.277-278: the "Mixed" verdict depends on `g5`. Drop it (`v = "Worse"`) or source `g5` from the FCC 5G-NR 7/1 summary and put the file name in a comment.
16. l.84, after `Boundaries: U.S. Census Bureau.`, add the Ookla attribution (see L6): ` Speed data based on our analysis of Speedtest&reg; by Ookla&reg; Global Fixed and Mobile Network Performance Maps for Q3 2026; Ookla trademarks used under license and reprinted with permission; <a href="methodology.html#speeds">CC BY-NC-SA 4.0</a>.`
17. l.626 (optional precision)
    - OLD: `Leaving makes it due, whichever carrier you pick.`
    - NEW: `Leaving makes it due on your last AT&amp;T bill, whichever carrier you pick.`

### data/plans.json (T-Mobile `n` fields)
- OLD: `Keep & Switch pays off up to $800 a phone (prepaid card).`
- NEW: `Keep & Switch pays you back up to $800 a line for your old phone balance, as a virtual prepaid card after you switch.`
- OLD: `Keep & Switch up to $800 a phone.`
- NEW: `Keep & Switch pays you back up to $800 a line, as a prepaid card.`

### why.html
1. l.115
   - OLD: `No ads, no commissions, no carrier paying for placement, no data collected.`
   - NEW: `No ads, no commissions, no carrier paying for placement, no data sold.`
2. l.54 (headline: optional, see L2)
   - OLD: `I gave AT&amp;T two and a half years. Then it billed me for its own mistakes.`
   - NEW: `I gave AT&amp;T two and a half years. Then it billed me for what I see as its own mistakes.`
3. l.101, after the EEOC sentence (see L3):
   - OLD: `and the EEOC issued me a right-to-sue notice.`
   - NEW: `and the EEOC issued me a right-to-sue notice. That notice isn't a finding either way.`

### Optional "polite mode" strings (profanity; the owner keeps the default)
| File:line | Current | Polite alternative |
|---|---|---|
| index.html:144 | `Ready? Tell AT&amp;T to fuck off.` | `Ready? Leave AT&amp;T.` |
| index.html:423 (button `#fo`) | `Tell AT&amp;T to fuck off` | `Show me how to leave` |
| styleguide.html:73 (demo button) | `Tell AT&amp;T to fuck off` | `Show me how to leave` |

There's no other profanity in index.html, why.html, donate.html, the JS files or the data. The l.144 subline "Politely, legally, and with your number intact." works with both.

---

## 3. Legal-risk list (flag for owner; not legal advice)

| # | Risk | Where | Recommendation |
|---|---|---|---|
| L1 | **Trademark / affiliation.** "AT&T" is in the site name and planned domain. Nominative use to criticize and compare is generally defensible, but a domain containing a mark can draw a UDRP complaint. | Site-wide, domain | Use the footer disclaimer in §4 on every page. Don't use AT&T's logo, globe, blue or fonts (the site doesn't now; its red mark is its own). **OWNER**: consider a domain without "att", or accept the risk knowingly. |
| L2 | **Fact vs opinion about AT&T.** why.html mostly frames things well: "In my view", "I feel", quotes labeled "AT&T Office of the President, email, date", footer says it's the author's experience. The headline "billed me for its own mistakes" and the tally "5 written refusals" read as statements of fact. | why.html l.54, l.58-61, l.82-87 | Keep the documents (envelope, letter, five emails) on file. Use the headline change in §2. The other claims are verifiable from the owner's records. |
| L3 | **Active employment matter.** why.html names the FMLA leave, suspension, firing and EEOC charge, plus a right-to-sue notice (which usually starts a **90-day** deadline to sue). Public statements can be used in litigation. | why.html #employee | **OWNER: have an employment lawyer read chapter two before launch.** Keep "the details belong in the proper forum." |
| L4 | **Personal data on why.html.** The owner's full name, city, real street name ("Old Monrovia Rd") and two other people's street names are published. | why.html l.72-74, l.117 | **OWNER**: consider dropping the real street name ("My real address, which AT&T had on file"). It doesn't weaken the point. |
| L5 | **Profanity.** Brand choice, kept. Three places (table above). Risk is reach (ad/school filters, some platforms), not liability. | index.html l.144, l.423; styleguide l.73 | Optional polite mode strings above. |
| L6 | **Ookla license CC BY-NC-SA 4.0.** Attribution is required and **missing** site-wide. NonCommercial: the site takes donations to one person. Probably fine as non-commercial, but not certain. ShareAlike: the derived `data/tiles/*.json` and county speed files must carry the same license. | index.html l.84, data/tiles | Add the attribution (§2 item 16; already on methodology.html and terms.html). **OWNER**: confirm donations are acceptable with Ookla (opendata@ookla.com) or keep donations clearly separate from the data. |
| L7 | **Data accuracy.** Coverage/availability are provider-filed claims; some prices came via search extracts or third parties; 8 of 20 phone plans flagged; 5G national figures unsourced (row 20). | index.html | Use the §4 data disclaimer near results. Fix row 20. Re-check flagged plans in a browser before launch. |
| L8 | **Privacy claims vs code.** "No tracking" and "no third-party scripts" were not fully true: Google Fonts on every page, cdnjs d3/topojson on index, Census JSONP (a script from census.gov). localStorage saves answers **always**, the address only with Remember. Data-file requests show the county in server logs. | All pages | privacy.html now describes this accurately. Vendoring d3/topojson (DEPLOY.md handoff 1) removes cdnjs: then delete that row from privacy.html. Self-hosting the two fonts would remove Google. **OWNER**: confirm the host (GitHub Pages now), and never turn on Cloudflare Web Analytics silently. |
| L9 | **Terms / liability.** terms.html has an as-is, no-warranty and limitation clause, with no governing-law clause. | terms.html | **OWNER/lawyer**: review; add governing law (Alabama?) if wanted. |
| L10 | **Contact.** Placeholder `hello@getoffatt.example` in privacy.html, terms.html, methodology.html. | 3 pages | **TODO OWNER**: real address. Companies named on the site need a way to send corrections; that reduces escalation risk. |

---

## 4. Snippets for the front-end engineer

### Footer disclaimer (replace the `<p>` in the first footer column on every page)

index.html, donate.html, styleguide.html, 404.html:
```html
<p>An independent consumer project. Not affiliated with, endorsed by or sponsored by AT&amp;T Inc. or any carrier. AT&amp;T is a registered trademark of AT&amp;T Intellectual Property. Other company names are trademarks of their owners, used only to identify them. Not legal or financial advice.</p>
```
donate.html: keep its extra sentence ` Donations are not tax-deductible.` at the end.
why.html (keep its story-specific sentences):
```html
<p>An independent consumer project. Not affiliated with, endorsed by or sponsored by AT&amp;T Inc. AT&amp;T is a registered trademark of AT&amp;T Intellectual Property. This page describes the author's own experience and opinions. Quotations are from AT&amp;T's written correspondence to the author.</p>
```

### Footer links column (add to every page, matching privacy.html)
```html
<div><h4>Policies</h4><ul><li><a href="privacy.html">Privacy</a></li><li><a href="terms.html">Terms</a></li></ul></div>
```
and in the Compare column: `<li><a href="methodology.html">How we get the numbers</a></li>` (index.html: replace the `#sources` link's neighbor, or add after it).

### Data disclaimer (results; index.html l.417 already has a good version for address mode)
For ZIP mode and the phone plan list (after "Every option, out the door" meta line):
```html
<p class="meta">Carriers and providers file coverage and availability with the FCC themselves. Prices change. Check with the provider at your address before you switch. <a href="methodology.html">How we get the numbers</a>.</p>
```

### Meta descriptions (DEPLOY.md §3 table)
| Page | DESCRIPTION |
|---|---|
| why.html | `A former AT&T technician and customer on how both ended, with dates and AT&T's own written words.` |
| donate.html | `What Get Off AT&T costs to run, where donations go, and the pledge: no ads, no affiliate links, ever.` |
| methodology.html | `Every dataset behind Get Off AT&T, what it means, what it doesn't, and how current it is.` |
| privacy.html | `What Get Off AT&T does with your address and answers: your browser keeps them. Nothing is sold, no ads, no analytics.` |
| terms.html | `The terms for using Get Off AT&T: free information, no warranty, not legal or financial advice.` |

---

## 5. Open TODOs
- [ ] OWNER: real contact email (replace `hello@getoffatt.example` in 3 pages).
- [ ] OWNER: lawyer review of why.html chapter two (L3) and terms.html (L9).
- [ ] OWNER: decide on the real street name in why.html (L4) and the domain (L1).
- [ ] OWNER: Ookla NC question (L6).
- [ ] Anyone with a browser: re-read att.com KM1447526 (PIN expiry days), att.com/deviceunlock, t-mobile.com Keep & Switch line limit, FCC 26-48 compliance date for labels.
- [ ] Front-end: apply §2 and §4; fix or drop the 5G national figures (row 20).
- [ ] When cdnjs is removed: delete the cdnjs row and mention from privacy.html.
- [ ] Remove the draft banners on privacy.html, terms.html, methodology.html after owner review.
