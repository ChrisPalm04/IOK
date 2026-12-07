# Data fixes (response to docs/audits/data.md and SEC-09)

Date 2026-12-07. Only pipeline scripts and data files changed; no HTML/JS/CSS. Nothing committed.

**Validator now:** `python3 pipeline/validate.py` and `--full`: **1 error, 33 warnings** (was 1 error, 36
warnings). The full run decodes all 6,244,499 blocks with the fixed.js port and compares 23,373 blocks with
`fixed.js` in node with no differences. The one error left is the OpenCape 800 Gbps offer. It is kept on
purpose (see 2 below), so exit 0 needs a validator decision.

## 1. FCC credentials on redirects (SEC-09)

- New `pipeline/fcc_http.py`: `fcc_open(url, timeout)` sends `username`/`hash_value` with a redirect handler
  that removes both headers from any redirect that leaves the original https scheme+host+port. A redirect to
  another host (or to http:) is still followed, but without credentials. Same-origin https redirects keep them.
- `build_fcc.py`, `build_fcc_tiles.py`, `build_fixed.py` use it; timeouts, retries and output are unchanged.
  `build_future.py` sends no credentials and is not changed.
- Tested with a local 302 from 127.0.0.1 to 127.0.0.2. The second host received no credentials, and a
  same-host redirect over plain http also dropped them.

## 2. Implausible FCC speeds: flagged, not rewritten

- Rule in `build_fixed.py` (`PLAUSIBLE_MAX`, `outlier_flags`): an offer is flagged when its filed max down
  **or** up is above copper 140, cable 2000, fiber 10000, licensed FW 2000, unlicensed/LBR FW 1000, or other
  10000 Mbps. These are the validator's limits. The FCC value in `o` is not changed.
- New per-shard side table, present only where needed:
  `"flags": [[o_idx, provider_id, tech_code, down, up, "speed_implausible"], ...]`.
- Existing shards were post-processed with `pipeline/flag_fixed_outliers.py`, with no re-download. The
  script checks that every shard re-encodes byte-for-byte, adds or refreshes `flags`, and can be run again
  safely. Result: **915 flagged offers in 520 shards, +47 KB in total**. By technology: copper 487, cable 159,
  LBR FW 122, unlicensed FW 110, fiber 30, licensed FW 7. This includes OpenCape 800000 (25001), EPB 100000
  and the 284k copper > 140 Mbps locations (Astound, Windstream, Fidium...).
- `fixed.js` decode is unchanged. Nothing reads `flags` yet.

**For the front-end.** `goaFixed.lookup()` offers have `pid, tech, down, up` but no offer index. Either:
(a) in `decode()` build `raw._flag = new Map(raw.flags.map(r => [r[0], r[5]]))` and set
`flag: raw._flag.get(combo[j])` on each offer in `lookup()`; or (b) without touching fixed.js, match
`raw.flags` rows on `pid` + tech code + `down` + `up` (an offer's flag depends only on those). Suggested
display: "up to N Mbps (as filed with the FCC; unusually high for <tech>, may be a business tier)" for
fiber/cable/FW, and "copper (DSL/G.fast)" wording for copper above 140 Mbps.

**Open: the validator error.** `validate.py` errors on any offer above 100 Gbps (`fixed-speed`), and it has no
known-exception list for that check. I did not change validator logic. Options: (i) the DQ engineer
downgrades `fixed-speed` to a warning when the offer's index is in the shard's `flags`, or (ii) adds a
`KNOWN_FIXED_SPEED = {"25001": "OpenCape fiber 800000/800000 as filed, FCC J26 release"}` exception. The
OpenCape value should also be reported to the FCC or OpenCape.

## 3. isp_plans.json

New plan field **`price_after_unknown: true`** (with `price_after: null`) means the price is a promotion
whose regular price was not found. The front-end should show "promo price; regular price not published"
and should not present the price as permanent. `price_note` ends with "promo price: regular price not
published here". `intro_months` is kept where known and left null where the length of the promo is unknown.
The validator does not know this field yet, so these plans still raise `isp-intro-noafter` /
`isp-promo-unmarked` warnings.

Provider sites (spectrum.com, cox.com, twncomm.com...) do not resolve from this container. Prices come from
search extracts of the providers' own pages (searches limited to the provider's domain).

(a) **13 intro without after:**
- Spectrum Internet Advantage: `price_after` 50, from Spectrum's FCC broadband label
  (https://labels.bcl.spectrum.com/RESI-SAD4-S-NAT1Y-EN.html). The label says the rate may change.
- Cox 100/500/1 Gig/2 Gig, Frontier Fiber 500 and 5 Gig, Astound 300, Mediacom 300 and 1 Gig, TDS Fiber 1 Gig,
  altafiber Fioptics 500 and VTX1: `price_after_unknown`. None of the providers' pages states the post-promo rate
  for these offers. Cox's page now shows different promos (1 Gig $100, regular $139), Mediacom refers to a rate
  card, TDS says "standard rates apply", and Frontier only shows a struck-through $54.99.

(b) **21 promo wording without intro fields:**
- Hardware, not a price promo (3): Starlink 100/200/Max. The note now says "standard monthly price;
  hardware offers vary by area".
- Standard prices; the note only mentioned other offers (8): Nextlink NEXT100 and FiberNEXT1000 (label),
  Midco 500 and 1 Gig (label data), Ziply Fiber Gig (tariff), Mercury Foundation, Bertram, Vyve 200. The notes
  were reworded with no price change.
- Price promos with the regular price not found (10): Optimum 300/500, Brightspeed Fiber 500/1 Gig/2 Gig,
  Astound 1 Gig, WOW! 1 Gig, Ziply Fiber 2 Gig, Glo Fiber 200 and 1.5 Gig: `price_after_unknown: true`.
  Optimum's own FAQ calls $35/$45 "standard" while promo pages differ, so treat them as unresolved. This also
  explains the remaining Ziply inversion warning (2 Gig is a promo).

(c) **300025 is Bug Tussel Wireless** (FCC brand in WI/MI/IL). The Cellcom/Nsight plans were moved to **130937
Nsight Telservices** (FCC brand in 15 WI/MI counties, with fiber + licensed FW + DSL; brands Cellcom, Nsight,
Nsight Telservices; national_share 0.0009 estimated from data/fixed). Bug Tussel has prices only on
third-party sites, so it is in `missing[]` with that reason.

(d) **131016 = TWN Communications.** It was removed from `missing[]` and priced from twncomm.com: fixed
wireless 5/10/15 Mbps sustained at $49.95/$79.95/$99.95 (SSVEC-area page
https://twncomm.com/ssvec-high-speed-internet/) and Fiber 1 Gig $79.95 (https://twncomm.com/mohave/).
Speeds and prices vary by area. Note that TWN files every fixed-wireless location at 0 Mbps (D1).

Every changed plan has `checked: "2026-12-07"`.

## 4. plans.json (wireless)

AT&T's and the carriers' sites are not reachable; searches were limited to each carrier's domain.
- **AT&T Unlimited Extra 2.0: flag cleared.** AT&T's 2026 "Unlimited Your Way" brochure
  (about.att.com PDF, now `src`) gives $70/$60/$50/$40 a line for 1-4 lines, and AT&T's plan-change support page
  gives $160 for 4 lines. Both match `t`.
- AT&T Premium 2.0: **still flagged** (brochure $55 a line at 4 lines vs plans page $50). AT&T Value 2.0:
  **still flagged** (only the 4-line $30 a line confirmed).
- Total Wireless Total MAX 5G: flag cleared (totalwireless.com plan table $50/$80/$95/$105/$135 = `t`).
  Boost Unlimited: flag cleared (boostmobile.com plans page and help center: $25 a line with AutoPay).
- Still flagged: US Mobile Premium, Metro Flex Unlimited, T-Mobile Essentials Saver, Essentials, Experience
  Beyond. t-mobile.com shows Beyond at $90/$140/$180/$220/$260 *without* AutoPay, which conflicts with `t`
  [100,170,170,215,260]. Experience More (not flagged) should be re-checked against the same page.
- Fees: AT&T's own fee schedules give the Administrative & Regulatory Cost Recovery Fee as $3.99 a line from
  1 Dec 2025, so `fee: 3.99` is kept. T-Mobile is still unresolved: the bill explainer gives $4.49 ($0.50 RPF +
  $3.99 TRF) and plan disclosures give $5.49 ($0.50 + $4.99). `fee: 5.49` is kept because it is the conservative
  choice: it does not overstate savings from switching.

## 5. zip2county.json

`pipeline/fix_zip_states.py` uses the Census 2010 ZCTA-to-county relationship file
(www2.census.gov/geo/docs/maps-data/data/rel/zcta_county_rel_10.txt). The 2020 file has land area only, and
land area is what put ZIPs across state lines. For each ZIP whose county is in a different state from the
ZCTA part with the most people, the script moves the ZIP to the most-populous part in the ZIP's own USPS
state. **12 ZIPs moved:** 72338 TN→05093 Mississippi AR, 42223→21047 Christian KY, 79837→48229 Hudspeth TX,
89421→32013 Humboldt NV, 03579→33007 Coos NH, 56219→27155 Traverse MN, 57648→46021 Campbell SD,
82063→56001 Albany WY, 82930→56041 Uinta WY (Evanston), 83120→56023 Lincoln WY, 86515→04001 Apache AZ
(Window Rock), 87328→35031 McKinley NM. 58439 (Forbes ND) was left in Dickey ND: most of its people live in
the SD part, but the ZIP is in ND. The `zip-state` warning is gone.

## Remaining warnings, explained

- `fixed-speed` (error) and `fixed-outlier`: as filed by the FCC, now flagged in `flags` (2).
- `fixed-zero`, `fixed-zero-locs`: 0 Mbps as filed. The front-end will render it as "speed not reported".
  The shard format is unchanged.
- `fixed-sat-speed`, `fixed-upgtdown`: these values are in the FCC files.
- `isp-intro-noafter` (12), `isp-promo-unmarked` (10): the `price_after_unknown` plans above. The validator
  could treat that field as resolved.
- `isp-after-nointro` (5: Quantum, Fidium, AtLink): the regular price is known, but the promo length is not
  published. Not changed.
- `isp-inversion` Ziply (promo vs tariff), `isp-third-party` (18), `isp-up-null`, `isp-down-null`,
  `isp-fw-faster-than-fcc`, `isp-unused` (PR providers): unchanged, see data.md D5/D6.
- `plan-flagged` (7): see 4.
- Everything in the FCC mobile, Ookla, places, future and donate sections is unchanged (data.md D8-D10).

## Still open
- Validator decision on the OpenCape error (2). The front-end needs to read `flags` and `price_after_unknown`.
- Regular prices for 22 promo plans. The ISP collection script is still outside `pipeline/`.
- Browser re-check of the 7 flagged wireless plans and the T-Mobile fee.
- Bug Tussel (400k locations) and Wifiber (725k) have no prices.
