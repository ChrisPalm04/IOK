# Price check: carriers' own pages

The site's wireless and AT&T Fiber prices come from the carriers' own pages. This check fetches those pages, keeps
their text, and records for each claim the site makes whether the carrier's page agrees.

## Files

| File | What it is |
|---|---|
| `pipeline/price_snapshot.py` | Fetches every first-party URL cited in `data/plans.json`, `plan_features.json`, `switching.json` and the AT&T entry of `isp_plans.json` (plus the extra pages in `EXTRA`), saves readable text |
| `pipeline/render_text.mjs` | Headless Chromium pass for pages that build prices in the browser (`RENDER` in the fetcher); `--lines` steps T-Mobile's line counter 1-5 |
| `pipeline/snapshots/<host>/<slug>.txt` | Saved page text (header lines URL, FINAL_URL, STATUS, TITLE, then the text); `.rendered.txt` for the browser pass |
| `pipeline/snapshots/index.json` | One record per URL: url, final_url, status, fetched_at, sha256, blocked, reason, cited_in, file |
| `pipeline/price_verify_check.py` | Re-checks that each quote in `docs/research/contest/price-verify.json` is still in its snapshot |
| `docs/research/contest/price-verify.json` / `.md` | The verdict per claim (MATCH / DIFFERENT / NOT_FOUND / BLOCKED) with the quote it rests on |

`pipeline/` is not deployed; the validator's site-file count skips `snapshots/`.

## Rules (do not relax)

- Honest User-Agent `GetOffATT-pricecheck/1.0 (+public price verification)`. No browser spoofing, stealth plugins,
  proxies, CAPTCHA solving or logins; no cookies beyond what a page sets in that one request.
- At most one request every 3 seconds per host.
- Only hosts in `FIRST_PARTY` are fetched. Third-party and review sites are never requested.
- A 401/403/429/503, a challenge page or an empty page is recorded as `blocked` and left alone. Do not retry another way.
  On 2026-12-08 these refused: about.att.com, tello.com, www.mintmobile.com, www.redpocket.com, most of
  www.spectrum.com, www.xfinity.com/mobile/plans.

## Re-running

From `get-off-att/`:

```
python3 pipeline/price_snapshot.py --list       # URLs that would be fetched
python3 pipeline/price_snapshot.py --render     # fetch all (~10 min), then the browser pass
python3 pipeline/price_verify_check.py          # which verdicts rest on text that changed
```

The fetcher prints `Changed since last run` and marks `changed_since` in the index. `price_verify_check.py` lists
each record whose quote is gone (exit 1); re-read only those pages, update the verdict in `price-verify.json` and the
data file, then run `python3 pipeline/reshard.py --version` and `python3 pipeline/validate.py`.

Needs Python 3.9+, `requests`, `beautifulsoup4`, `pdftotext` (poppler) and, for `--render`, node with the
Playwright package from `node_modules`.

## Reading a page into a verdict

Verdicts are made by a person reading the snapshot, not by pattern matching: plan pages mix promo, AutoPay and
per-line prices. For each claim note whether the price is with AutoPay / paperless, a promo or the regular price,
per line or the account total, and any dated change. Record the exact text as `quote` (fragments joined with
` ... `) so the re-check can find it. Use the regular price with AutoPay in `data/plans.json`; put promos in the note.
A plan no longer on the carrier's page moves to the `retired` list in `plans.json` with its last prices; do not
invent prices for a new plan whose line counts the page does not show (leave them `null` and flag the plan).
