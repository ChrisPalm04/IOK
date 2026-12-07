# Deploying Get Off AT&T

Static site: `get-off-att/` is the whole site. No build step. CI and deploy live in
`.github/workflows/get-off-att.yml`.

Contents: [Where it fits](#where-it-fits) · [Hosting choice](#hosting-choice) · [Deploy runbook](#deploy-runbook) ·
[Rollback](#rollback) · [Custom domain](#custom-domain) · [Changing the domain placeholder](#changing-the-domain-placeholder) ·
[Data refresh runbook](#data-refresh-runbook) · [Regenerating icons and the OG image](#regenerating-icons-and-the-og-image) ·
[Handoff for the front-end engineer](#handoff-for-the-front-end-engineer)

## Where it fits

Measured 2026-12-07 (public files only; tests, pipeline, docs and node_modules are not deployed):

| | This site | GitHub Pages | Cloudflare Pages (free) | Netlify (free) |
|---|---|---|---|---|
| Total size | ~207 MiB | 1 GB max published site | no total cap | no hard total cap |
| Files | ~3,310 | no file cap | 20,000 | no hard cap published |
| Largest file | 3.7 MB (`data/tiles/TX.json`) | 100 MB | 25 MiB | no small cap |
| Custom response headers (`_headers`) | wanted by security | **not supported** | supported | supported |
| Bandwidth | — | soft 100 GB/month | unmetered | metered on free plan |
| Deploys | — | soft 10/hour | 500 builds/month (direct upload not counted the same way) | limited build minutes / credits |

Shard counts: 3,143 files in `data/fixed`, 51 in `data/fcc/tiles`, 51 in `data/tiles`. We fit every
host with wide margins. The CI job fails if the public site goes over 900 MB or any file over 50 MB.

Repo size: the data is committed to git. Each full data refresh rewrites most of the ~200 MB, so
history grows by up to that much per refresh (compressed, less). GitHub warns at 1 GB+ repos and
blocks files over 100 MB. Two refreshes a year is fine for several years; if it becomes a problem,
move `data/` to object storage (for example Cloudflare R2) and keep only code in git.

## Hosting choice

**Recommendation: Cloudflare Pages for production; keep the GitHub Pages job as the zero-setup
default until the domain is bought.**

- GitHub Pages (wired up now): free, no extra accounts, deploys from the same workflow. Its one real
  gap: it **ignores `_headers`**, so the CSP, `frame-ancestors`, `Permissions-Policy` and cache
  rules security is writing cannot be served as headers (only a `<meta http-equiv="Content-Security-Policy">`
  works, and that cannot carry `frame-ancestors`). Bandwidth is a soft 100 GB/month; a viral day
  with map tiles (up to 3.7 MB per state) could exceed it. Also requires a public repo on a free plan.
- Cloudflare Pages: honors `_headers` and `_redirects`, unmetered bandwidth, global CDN, instant
  rollbacks in the dashboard, 20,000-file limit (we use ~17%), 25 MiB per file (we max at 3.7 MB).
  Needs a Cloudflare account and an API token secret in GitHub.
- Netlify: also honors `_headers`, good DX, but free-plan bandwidth/credits are metered and the
  site can be paused when exceeded: a poor fit for a site meant to spread.

Switching to Cloudflare Pages: create a Pages project named `get-off-att` (Direct Upload), add repo
secrets `CLOUDFLARE_API_TOKEN` (permission: Account > Cloudflare Pages > Edit) and
`CLOUDFLARE_ACCOUNT_ID`, then replace the last three steps of the `deploy` job
(`configure-pages`, `upload-pages-artifact`, `deploy-pages`) with:

```yaml
      - name: Deploy to Cloudflare Pages
        run: npx --yes wrangler@3 pages deploy "$RUNNER_TEMP/site" --project-name=get-off-att --branch=main
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

and drop the `pages: write`, `id-token: write` permissions and the `environment:` block. The staging
step already copies `_headers` (it is not a dotfile). Then turn GitHub Pages off in repo settings.

## Deploy runbook

One-time setup (GitHub Pages):

1. Repo Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Settings > Environments > `github-pages`: deployment branches should allow `main` (the default).
3. Repo must be public, or on a plan that allows Pages for private repos.

Every deploy:

1. Merge to `main` (any change under `get-off-att/**` or the workflow). Pushes to
   `claude/serene-ramanujan-hioo50` and pull requests run the checks only.
2. The `check` job runs, in order: size budget, JSON validity (all small files in `data/`,
   `data/future/`, `data/fcc/`; 20 random shards from each of `data/fixed`, `data/fcc/tiles`,
   `data/tiles`), `node --check` on site and vendor JS, internal link check (every `href`/`src` in
   root `*.html`, plus every URL in `sitemap.xml`), then the Playwright suite if
   `get-off-att/package.json` exists. On test failure the Playwright report is uploaded as an artifact.
3. The `deploy` job (main only) copies the site to a staging folder, excluding `node_modules`,
   `tests`, `pipeline`, `docs`, `package*.json`, Playwright output and dotfiles, and publishes it.
4. Check the live URL from the job summary: home page loads, address search works, map zooms,
   `/does-not-exist` shows the 404 page.

Manual deploy: Actions > "Get Off AT&T site" > Run workflow > branch `main`.

Run the checks locally before pushing (from `get-off-att/`):

```sh
for f in *.js vendor/*.js; do node --check "$f"; done
python3 -m http.server 8000   # then open http://localhost:8000/
```

Note: the link check fails until `privacy.html`, `terms.html` and `methodology.html` exist, because
`404.html` and `sitemap.xml` already point to them. That is intended.

## Rollback

GitHub Pages:

- Fastest: Actions > "Get Off AT&T site" > pick the last good run on `main` > **Re-run all jobs**.
  A re-run checks out that run's commit, so it republishes the old site in ~2 minutes.
- Durable: `git revert <bad-commit>` on `main` and push; the normal pipeline redeploys.
- Bad data only: `git checkout <good-commit> -- get-off-att/data/<path>` then commit and push.

Cloudflare Pages (after switching): dashboard > Workers & Pages > `get-off-att` > Deployments >
the last good deployment > **Rollback to this deployment** (instant), then revert in git so the next
push does not redeploy the bad version.

## Custom domain

GitHub Pages (Actions deploys need no `CNAME` file):

1. Verify the domain first to prevent takeover: GitHub profile/org Settings > Pages > Add a verified
   domain, then add the TXT record it shows.
2. DNS at the registrar:
   - apex `getoffatt.example`: `A` 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153;
     `AAAA` 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153
   - `www`: `CNAME` `<owner>.github.io`
3. Repo Settings > Pages > Custom domain: `getoffatt.example` > Save; wait for the DNS check, then
   tick **Enforce HTTPS** (certificate can take up to an hour).

Cloudflare Pages:

1. Add the domain to Cloudflare (change nameservers at the registrar) so the apex can be served.
2. Workers & Pages > `get-off-att` > Custom domains > Set up a domain > `getoffatt.example`, then
   again for `www.getoffatt.example`. Cloudflare creates the DNS records and certificate.
3. Redirect `www` to the apex with a Bulk Redirect or a `_redirects` rule (security owns `_headers`;
   `_redirects` is unowned: coordinate before adding).

Until there is a custom domain the GitHub Pages URL is `https://<owner>.github.io/<repo>/`, a
sub-path. Everything works there except `404.html`, which uses root-absolute paths (`/theme.css`,
`/icons/...`) because it is served for missing URLs at any depth: on a sub-path it renders unstyled.
That fixes itself once the site is on its own domain.

## Changing the domain placeholder

The placeholder is `https://getoffatt.example`. When the domain is chosen, replace it in:

1. `robots.txt`: the `Sitemap:` line.
2. `sitemap.xml`: all six `<loc>` entries.
3. Every page `<head>` (from the Handoff below): `link rel="canonical"`, `og:url`, `og:image`,
   `twitter:image` in `index.html`, `why.html`, `donate.html`, `methodology.html`, `privacy.html`,
   `terms.html`.
4. This file (examples above).
5. Hosting settings: Pages custom domain (GitHub or Cloudflare) and DNS.

One-liner once the Handoff is applied (from repo root; check the diff after):

```sh
grep -rl 'getoffatt\.example' get-off-att --include='*.html' --include='*.xml' --include='*.txt' --include='*.md' \
  | xargs sed -i 's#https://getoffatt\.example#https://YOUR-DOMAIN#g'
```

`site.webmanifest` and `404.html` use relative or root paths and need no change.

## Data refresh runbook

Scripts live in `get-off-att/pipeline/`. All FCC scripts need the free API credentials
(broadbandmap.fcc.gov > sign in > Manage API Access) as environment variables:

```sh
export FCC_USERNAME=...    # the account email
export FCC_HASH_VALUE=...  # the API token
pip install pandas numpy h3 pyshp
```

The FCC publishes Broadband Data Collection filings twice a year (as-of June 30 and December 31,
released several months later). Refresh after each release, in this order, from `get-off-att/`:

| Step | Command (see each script's docstring for all flags) | Writes | Cost |
|---|---|---|---|
| 1. County carrier coverage | `python3 pipeline/build_fcc.py data/fcc` | `data/fcc/counties.json` | minutes |
| 2. Street-level carrier tiles | `python3 pipeline/build_fcc_tiles.py data/fcc /scratch/fcc-cache` | `data/fcc/tiles/{ST}.json` | downloads ~10 GB (153 zips, one at a time, each deleted after use) |
| 3. Address-level home internet | `python3 pipeline/build_fixed.py list.json summary.csv data/fixed --loc2block /scratch/loc2block` | `data/fixed/{county5}.json` + loc2block maps | ~15-30 min on 4 cores, **~7 GB RAM peak** (California) |
| 4. Coming soon near you | `python3 pipeline/build_future.py /scratch/future-raw --fetch --loc2block /scratch/loc2block` | `data/future/` | needs `pdftotext`; some sources are saved by hand (see `README_future.md`) |
| 5. Measured speeds (Ookla, quarterly) | `python3 pipeline/build_ookla.py mobile.parquet fixed.parquet counties.shp data` | `data/counties.json`, `data/tiles/{ST}.json` | parquet downloads ~1-2 GB |

Step 3 needs `list.json` (saved response of `/downloads/listAvailabilityData/<as-of date>`) and the
`bdc_us_provider_summary_by_geography_*.csv` from the same filing; step 4 depends on step 3's
loc2block output. Details: `pipeline/README_fixed.md`, `pipeline/README_future.md`.

After building:

1. Spot-check: `git diff --stat get-off-att/data | tail -1`; open 3-4 shards for known addresses
   (one urban, one rural, one Connecticut, one Alaska/Hawaii) and compare with broadbandmap.fcc.gov.
2. Update the "as of" dates that the pages show (front-end/content owners).
3. Run the site locally, search a few addresses, zoom the map into two states.
4. Commit data in its own commit ("Data refresh: FCC BDC as of 2026-12-31"), push to a branch,
   let CI pass, merge to `main`.

### Scheduled refresh in GitHub Actions?

Feasible on resources, not worth it on process. A standard `ubuntu-latest` runner (4 vCPU, 16 GB
RAM, ~14 GB free disk, 6 h job limit) can run each step: build_fixed peaks at ~7 GB RAM and streams
one file at a time; build_fcc_tiles downloads ~10 GB in total but deletes each zip after use, so the
working set stays well under 14 GB if the cache directory is on the runner's disk and each step
cleans up. But:

- Each filing needs human input: picking the new as-of date, saving `list.json` and the summary CSV,
  and curating `build_future.py` sources (PDFs, state CSVs, `announced.json`).
- The output must be reviewed before it goes live (provider renames, missing states, API outages
  that produce partial data look like valid JSON).
- It only changes twice a year, and each run rewrites ~200 MB in git.

**Recommendation: semiannual manual refresh** on a workstation, following the steps above. If a
scheduled job is wanted later, make it `workflow_dispatch`-only that builds data and opens a pull
request (credentials as repo secrets `FCC_USERNAME` / `FCC_HASH_VALUE`), never one that deploys
directly.

## Regenerating icons and the OG image

`icons/og-template.html` is the source for `icons/og-image.png` (1200x630), built from `theme.css`
tokens. `icons/icon.svg` is the logo mark used across the site. To re-render (Node with Playwright):

```js
// node render-og.js, from get-off-att/
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + __dirname + '/icons/og-template.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'icons/og-image.png' });
  await b.close();
})();
```

PNG icons are the SVG rendered at 32, 180 (on red, for iOS), 192 and 512 px, plus a 512 px
maskable version with 72 px padding; `favicon.ico` bundles 16/32/48 px PNGs.

Files: `favicon.ico`, `favicon-32.png`, `icon.svg`, `apple-touch-icon.png`, `icon-192.png`,
`icon-512.png`, `icon-maskable-512.png`, `og-image.png`, `og-template.html`.

## Handoff for the front-end engineer

These are changes to files Release/DevOps does not own. Apply them as written.

### 1. index.html: self-hosted scripts

Replace the two cdnjs lines (currently lines 190-191):

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/topojson/3.0.2/topojson.min.js"></script>
```

with:

```html
<script src="vendor/d3-7.9.0.custom.min.js"></script>
<script src="vendor/topojson-client-3.1.0.min.js"></script>
```

Smoke-tested 2026-12-07 with those two lines swapped in: map renders, zoom, click and reset
transitions work, no console errors. The d3 file is a subset (see `vendor/LICENSES.md`): if new code
calls a d3 function outside `geoAlbersUsa, geoPath, geoContains, select, pointer, zoom,
zoomIdentity, zoomTransform, selection.transition`, it must be added to `vendor/d3-entry.mjs` and
rebuilt. Security: with these, `script-src` no longer needs `cdnjs.cloudflare.com`.

### 2. Every page: icons, manifest, theme color

Add inside `<head>`, after the `<meta name="viewport">` line, on `index.html`, `why.html`,
`donate.html`, `methodology.html`, `privacy.html`, `terms.html` (and `styleguide.html` if wanted):

```html
<link rel="icon" href="icons/favicon.ico" sizes="32x32">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta name="theme-color" content="#e4002b">
```

### 3. Public pages: canonical, Open Graph, Twitter card

Add after the block above. Fill `PATH`, `TITLE`, `DESCRIPTION` per page from the table.

```html
<link rel="canonical" href="https://getoffatt.example/PATH">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Get Off AT&amp;T">
<meta property="og:title" content="TITLE">
<meta property="og:description" content="DESCRIPTION">
<meta property="og:url" content="https://getoffatt.example/PATH">
<meta property="og:image" content="https://getoffatt.example/icons/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Get Off AT&amp;T: see who else can wire your home. Compare home internet and phone plans by address.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://getoffatt.example/icons/og-image.png">
```

| Page | PATH | TITLE | DESCRIPTION |
|---|---|---|---|
| `index.html` | *(empty: `https://getoffatt.example/`)* | `Get Off AT&amp;T` | reuse the page's existing `<meta name="description">` |
| `why.html` | `why.html` | `Why Get Off AT&amp;T Exists` | one sentence from the page lead (content editor) |
| `donate.html` | `donate.html` | the page `<title>` | one sentence (content editor) |
| `methodology.html` | `methodology.html` | the page `<title>` | one sentence (content editor) |
| `privacy.html` | `privacy.html` | the page `<title>` | one sentence (content editor) |
| `terms.html` | `terms.html` | the page `<title>` | one sentence (content editor) |

Every page should also have its own `<meta name="description">` (`why.html` currently
does not). `og:image` and canonical URLs must be absolute, which is why they carry the placeholder
domain: see [Changing the domain placeholder](#changing-the-domain-placeholder).

### 4. styleguide.html (optional)

Add `<meta name="robots" content="noindex">`; it is also disallowed in `robots.txt`.

### 5. Footers (optional, for content/front-end)

`404.html` links Privacy, Terms and Methodology in its footer. Adding the same links to the footers
of the other pages keeps them consistent.
