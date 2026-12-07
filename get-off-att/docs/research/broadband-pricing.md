# Broadband pricing research: promo end prices and third-party sources

Date 2026-12-07. File changed: `data/isp_plans.json` only (schema unchanged). Nothing committed.

## How the sources were checked, and what was blocked

- **The Internet Archive is not reachable from this container.** `archive.org` and `web.archive.org` are
  refused by the egress proxy (HTTP 403 at CONNECT; WebFetch: host does not resolve). The ISP sites are refused
  the same way, and so are their label hosts (`labels.bcl.spectrum.com`, `broadband-labels.wowway.com`,
  `www.cox.com`). So **no Wayback snapshot URLs could be recorded.** Every `src` below is the live first-party URL
  as the search engine indexed it.
- What worked: web searches limited to each ISP's own domain (`allowed_domains`). A value was accepted only when
  the provider's own document stated it, and it was repeated across first-party results or appeared in a dated
  rate card or label. Conflicting or unclear figures were left unknown. No value was inferred.
- To finish this work properly, allow `web.archive.org` and `archive.org` in the session's network settings, then
  pull the FCC label files (`labels_url` in each provider record) and save snapshot URLs.

## Changes (7 plans)

| Provider (national_share) | Plan | Before | After | Source (first-party) |
|---|---|---|---|---|
| Cox 130360 (6.37%) | Internet 100 | $30 for 12 mo, after unknown | **then $50** | Cox *Phoenix & Tucson October 2026 Product and Pricing Guide*, https://www.cox.com/static/rc-new/520-3358-RC-PHX-TUC.pdf (Holland, Fairfax and Rhode Island Oct 2026 guides give the same rates) |
| Cox | Internet 500 | $40 for 12 mo, after unknown | **then $85** | Cox *Kansas/Arkansas October 2026 Product and Pricing Guide*, https://www.cox.com/static/rc-new/520-3375-RC-KSAR.pdf (Spectrum Internet 500 at $85 from 16 Sep 2026; Nebraska/Iowa and Wickenburg guides give the same rate) |
| Cox | Internet 1 Gig | $60 for 12 mo, after unknown | **then $105** (includes Panoramic WiFi) | PHX-TUC Oct 2026 guide as above |
| Cox | Internet 2 Gig | $80 for 12 mo, after unknown | **then $125** (includes Panoramic WiFi) | PHX-TUC Oct 2026 guide as above; also cox.com/aboutus/policies/speeds-and-data-plans.html |
| Etheric Networks 360030 (1.10%) | Residential (starting) $79 | note: "range $79-169 per third-party" | note now cites the provider's own page: "residential plans start at $79/month" | https://ethericnetworks.com/internet-provider-in-burlingame-ca (same wording on the Los Gatos and Belmont pages) |
| Rapid Systems 180048 (0.45%) | rs\|air 50 Mbps $89.95 | broadbandnow.com | same price, now first-party: residential 50M/10M $89.95/mo | https://www.rapidsys.com/services/coverage-area-packages/ (Hardee County residential page also $89.95, limited availability) |
| GigFire 240056 (0.55%) | Fiber (starting) $70 | highspeedoptions.com | same price, now first-party: Gig 1 Gbps $70/mo (Spark 150 Mbps $70, 2 Gig $80) | https://gigfire.com/faq |

For all 7 plans, `price_after_unknown` was removed where it was set, `price_note` no longer says "from third-party" or
"regular price not published", and `checked` is 2026-12-07. Cox promo prices and `intro_months` (12) are unchanged.
Note for the front-end/content team: in former Cox areas the residential product is now sold under the Spectrum
brand. The rate cards say "Spectrum Internet".

Validator (`python3 pipeline/validate.py`): still 1 error (the OpenCape error, which is not about pricing).
`isp-intro-noafter` went from 12 to 8 and `isp-third-party` from 18 to 16.

## Still unknown (no first-party statement found; left unchanged)

Promo plans with `price_after_unknown` (18 left):
- **Frontier** Fiber 500, 5 Gig: pages say only "after 12-month promotional period, monthly service price will
  increase". A $54.99 next to the $44.99 offer is not labelled as the post-promo rate. The 5 Gig promo shows as
  $89.99, $119.99 or $129.99 depending on the page.
- **Optimum** 300/500: one label (F0019027440A12EBS300H08251) gives $40 intro for 12 months, then increases of up to
  $15 a year. Another label rises "up to the rate card price of $70". The rate card lists 300 Mbps at $104.99. These
  give no single after-price.
- **Brightspeed** Fiber 500/1 Gig/2 Gig: the labels found list $129.99 (1 Gig) and $149.99 (2 Gig) month-to-month,
  and $169.99 for 500 Mbps, which is higher than 1 Gig and looks stale. Brightspeed pages also say there is "no
  introductory pricing". Not reconcilable.
- **Astound** 300 Mbps (12-mo lock) and 1 Gig: the 1 Gig $40 appears as "Price for Life" for new customers on
  astound.com, but the Price-for-Life page's table shows $50/$70 and another page gives a $65 standard Gig rate.
  If the Price for Life offer is confirmed, the plan could be marked non-promotional.
- **Mediacom** 300 (24 mo), 1 Gig (36 mo): "then-current standard rates" point to a rate card that was not reachable.
- **WOW!** 1 Gig $50 (AutoPay): a label shows $70 non-introductory. The residential label CSV has 1 Gig variants at
  $60/65/90/95, so the market can't be matched.
- **TDS** Fiber 1 Gig, **altafiber** Fioptics 500, **VTX1**, **Glo Fiber** 200/1.5 Gig: "standard rates apply", with no figure.
  altafiber labels for other tiers rise $15 up to rate-card prices ($94.99 800M, $104.99 1G), but no 500 label was found.
- **Ziply** Fiber 2 Gig: the label template shows `{{productprice}}`. Ziply's 2026 pricing blog says intro pricing
  was replaced by single prices, so the $60 may be standard. This is unconfirmed.

Third-party-sourced plans (16 left):
- **Hughesnet** Select/Elite (99.58%): only 2024 labels exist on hughesnet.com, for 100 GB/200 GB plans
  ($69.99→$94.99 and $129.99→$154.99). They are Alaska/PR variants and don't match Select/Elite prices.
- unWired Broadband (the only first-party hit was Unwired Ltd, a different Bay Area company), Neptuno and DM Wireless
  (Puerto Rico, unused by the site), isp.net (Price for Life wording, no dollar figures), GigFire "Fixed wireless
  Family" (the FAQ lists Spark 150/50 $70 and Fire 500/250 $110, with no "Family" tier; city pages conflict on Fire),
  Brown Dog (own page is about 2 years old and shows different speed tiers: Standard 10/4 $50, Pro 25/10 $60,
  Pro Plus 50/10 $70), Bertram (FAQ has fees only), AirFiber (several unrelated companies use the name),
  Believe Wireless (its own site says it serves **businesses only**, so the residential plans may not exist).

## Coverage of first-party-verified prices

`national_share` is each provider's share of U.S. residential locations. Footprints overlap, so the shares can't be
added up into one share of locations. Satellite is not counted here: Starlink and Viasat are fully first-party and
reach ~99.7%, which makes a plain union figure meaningless.

- Terrestrial providers whose plans are **all** first-party with known regular prices: sum of national_share
  **3.010** (was 2.931). Providers with at least one gap: **0.314** (was 0.393).
- Weighted by footprint, **90.6%** of terrestrial provider-footprint is now fully first-party verified (was 88.2%).
  Cox (6.37% of locations) is the main gain.
- The largest gaps left: Hughesnet (99.6%, satellite), Frontier (6.3%), Optimum (5.1%), Brightspeed (3.4%),
  Astound (3.2%), Mediacom (2.1%).
