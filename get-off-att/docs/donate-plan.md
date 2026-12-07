# Donation plan

Draft, 2026-12-07. Owner confirms costs and links before launch. Not legal or tax advice.

## Recommendation

**Primary: Stripe Payment Links.** One "choose your amount" link for one-time gifts, plus fixed monthly links ($3, $5, $10). No donor account, takes cards and Apple/Google Pay, and our page only links out (no Stripe script on our site).
**Alternates: Liberapay, GitHub Sponsors.** Ko-fi not chosen (5% on monthly, storefront feel).

| Platform | Platform fee | Processing |
|---|---|---|
| Stripe | none | 2.9% + 30¢ US cards (+1.5% intl, +1% conversion); monthly links add 0.7% Stripe Billing. Pay-what-you-want is one-time only. |
| Liberapay | 0%, donation-only | ~3% via Stripe, ~5% via PayPal |
| GitHub Sponsors | 0% from personal accounts | up to 6% from org accounts |
| Ko-fi | 0% one-time, 5% monthly ($12/mo Gold removes it) | Stripe/PayPal on top |

Sources (direct fetches were blocked here; figures from search results 2026-12-07, re-read once before launch): stripe.com/pricing, stripe.com/billing/pricing, docs.stripe.com/payment-links/create, docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors, help.ko-fi.com/hc/en-us/articles/360002506494, en.liberapay.com/about/faq.

## Setup (owner)

1. Stripe account as individual/sole proprietor. Business description: "Donations for an independent consumer information website, no goods or services." Confirm Stripe accepts it. Add bank; monthly payouts.
2. Turn on email receipts and the customer portal (so monthly donors cancel from the receipt).
3. Payment Link, "Customers choose what to pay": suggested $15, minimum $2. Optional fixed $5/$15/$40 links.
4. Payment Links, "Sell a subscription": $3, $5, $10 monthly.
5. On every link: no address/phone collection; after-payment URL `donate.html#reports`.
6. Liberapay: account, connect Stripe, copy profile URL. GitHub Sponsors: apply, finish payout and tax form, matching $3/$5/$10 tiers.
7. Paste URLs into `data/donate.json`. Empty ones stay hidden; all empty shows "Donations open soon."
8. Confirm each `costs` line, set `"costs_confirmed": true`. Confirm or edit the 30-day refund promise on donate.html.

## Tax and legal (US)

- **Not deductible.** Money goes to the owner personally; the page says so.
- **Income:** report it (Schedule C as a sideline; deduct hosting, domain, fees). Some gifts to individuals aren't taxable, but reporting is the safe default. One session with a preparer.
- **1099-K:** for 2026, federal threshold is **over $20,000 and over 200 transactions** per platform (OBBBA; irs.gov/newsroom/irs-issues-faqs-on-form-1099-k-threshold-under-the-one-big-beautiful-bill-dollar-limit-reverts-to-20000). Some states are lower. No form doesn't mean no tax.
- **Fiscal sponsor** (only past ~$5k/yr or for a grant): the sponsor owns the money, issues deductible receipts, takes a cut. 501(c)(3) rules mean sponsored funds can't touch the owner's personal AT&T dispute or EEOC matter.
  - Hacks/Hackers (journalism + tech, early civic projects): hackshackers.com/fiscal-sponsorship. Fee unpublished; ask.
  - Tides Center: 9% of revenue, but listed with ~$100k budget floor. Only at scale.
  - Not a fit: Hack Club HCB (7%, aimed at teen-led projects); Open Source Collective (501(c)(6), not deductible).

## Budget (estimates, mirrored in donate.json)

Hosting/bandwidth $10 (about 70 MB of map data; free tiers may cover early traffic), domain $1.50, data $0 (FCC and speed-test data are free), processing ~$1, time unpaid. **About $12.50/mo.** Surplus carries forward; past 12 months of costs, say so and pause monthly links.

## Monthly report template

Publish `reports/YYYY-MM.html`, then add `{"month","in_usd","out_usd","url"}` to `reports` in donate.json.

```
Get Off AT&T money report, <Month YYYY>
In:   $___ from __ donors (__ one-time, __ monthly)
Fees: $___ (Stripe $__, Liberapay $__, GitHub $0)
Out:  Hosting $__ | Domain $__ | Data $__ | Other ____ $__
Net:  $___   Carried forward: $___
Did any donation change the data? No.
```

No donor names unless they opt in.

## Where to ask (for the coordinator; index.html not edited)

One quiet line per place. Ink or text links only; red stays for compare and exit. No popups, never before results. Skip asks 1-2 while donate.json has no live links.

1. **Results footer**, under the results grid: `<p class="meta">This comparison is free and ad-free. <a href="donate.html">See what it costs to run</a>.</p>`
2. **After the "Done comparing?" redfield** (index.html ~line 320), below it, not inside, so the exit stays the loud moment: `<p class="meta" style="margin-top:var(--s4)">No carrier pays for this site. <a href="donate.html">Chip in for hosting</a> if it helped.</p>`
3. **Site footer, About column:** `<li><a href="donate.html">Support the site</a></li>` (done in why.html).
4. **why.html end**, after the Compare button in "Not for money": `<p class="meta"><a href="donate.html">What it costs to run, and where donations go</a>.</p>`
