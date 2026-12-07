// Shared test fixture: every test gets a page that
//  - serves cdnjs d3/topojson from node_modules (no-op once index.html loads them from vendor/),
//  - stubs Google Fonts (blocked here; layout must not depend on it),
//  - replays recorded U.S. Census geocoder JSONP replies (deterministic, offline),
//  - refuses any other off-site request and remembers it,
//  - fails the test on any console error, uncaught page error or unexpected external request.
const base = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const ADDR = require("./fixtures/addresses");

const ROOT = path.join(__dirname, "..");
const FIX = path.join(__dirname, "fixtures", "geocoder");
const nm = p => path.join(ROOT, "node_modules", p);
const readJSON = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

// cdnjs path -> local file. Only consulted when the page actually asks cdnjs, so this
// does nothing once index.html points at vendor/.
// GOA_VENDOR=1 serves the DevOps builds in vendor/ instead, to check them before index.html switches.
const vendor = re => { const f = fs.existsSync(path.join(ROOT, "vendor")) && fs.readdirSync(path.join(ROOT, "vendor")).find(n => re.test(n)); return f ? path.join(ROOT, "vendor", f) : null; };
const pick = (re, fallback) => (process.env.GOA_VENDOR && vendor(re)) || fallback;
const CDN = [
  [/\/d3\/7[.\d]*\/d3(\.min)?\.js$/, pick(/^d3-7.*\.min\.js$/, nm("d3/dist/d3.min.js"))],
  [/\/topojson(-client)?\/3[.\d]*\/topojson(-client)?(\.min)?\.js$/, pick(/^topojson-client-3.*\.min\.js$/, nm("topojson-client/dist/topojson-client.min.js"))],
];
async function routeCdn(page, log) {
  await page.route(/^https:\/\/cdnjs\.cloudflare\.com\//, route => {
    const u = new URL(route.request().url());
    const hit = CDN.find(([re]) => re.test(u.pathname));
    if (!hit) { log.push("cdnjs (unmapped): " + u.href); return route.abort(); }
    return route.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(hit[1]) });
  });
}

const fixture = file => JSON.parse(fs.readFileSync(path.join(FIX, file), "utf8"));
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const BY_Q = new Map(Object.values(ADDR).map(a => [norm(a.q), a.file]));
// Matched addresses also map back to their fixture (the page re-uses geo when the box shows the match)
for (const a of Object.values(ADDR)) {
  const j = JSON.parse(fs.readFileSync(path.join(FIX, a.file), "utf8"));
  for (const m of j.result.addressMatches || []) BY_Q.set(norm(m.matchedAddress), a.file);
}

/* Geocoder replay. ctl.mode: "replay" (default), "fail" (network error -> script onerror),
   "hang" (never answers; pair with page.clock for the timeout path). Unknown addresses get the no-match reply. */
async function routeGeocoder(page, ctl) {
  await page.route(/^https:\/\/geocoding\.geo\.census\.gov\//, async route => {
    const u = new URL(route.request().url());
    const cb = u.searchParams.get("callback"), q = u.searchParams.get("address");
    ctl.calls.push(q);
    if (ctl.mode === "fail") return route.abort("connectionrefused");
    if (ctl.mode === "hang") return; // left pending until the page closes
    if (!cb || !/^[A-Za-z_$][\w$]*$/.test(cb)) return route.fulfill({ status: 400, body: "bad callback" });
    const json = ctl.override && typeof ctl.override === "object" ? structuredClone(ctl.override)
      : fixture(ctl.override || BY_Q.get(norm(q)) || "nomatch.json");
    delete json._recorded;
    if (ctl.delay) await new Promise(r => setTimeout(r, ctl.delay));
    return route.fulfill({ status: 200, contentType: "application/javascript; charset=UTF-8", body: `/**/${cb}(${JSON.stringify(json)});` });
  });
}

const test = base.test.extend({
  geo: async ({}, use) => { await use({ mode: "replay", calls: [], override: null, delay: 0 }); },
  // Tests that knowingly produce console errors (e.g. a 404 they provoke) add patterns here.
  allowErrors: async ({}, use) => { await use([]); },
  page: async ({ page, geo, allowErrors }, use, testInfo) => {
    const errors = [], external = [];
    page.on("console", m => { if (m.type() === "error") errors.push(`console.error: ${m.text()} @ ${(m.location() || {}).url || ""}`); });
    page.on("pageerror", e => errors.push(`pageerror: ${e.message}`));
    await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)[^/]+\//, route => {
      const u = route.request().url();
      if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) return route.fulfill({ status: 200, contentType: "text/css", body: "" });
      external.push(u); return route.abort("blockedbyclient");
    });
    await routeCdn(page, external);
    await routeGeocoder(page, geo);
    await use(page);
    // playwright.config's serviceWorkers:"block" touches navigator.serviceWorker in every frame; in the
    // sandboxed geocoder bridge (geo.html, opaque origin) that access throws. Harness artifact, not a site error.
    const harness = /Failed to read the 'serviceWorker' property from 'Navigator'.*sandboxed/;
    const bad = errors.filter(e => !allowErrors.some(re => re.test(e)) && !/net::ERR_BLOCKED_BY_CLIENT/.test(e) && !harness.test(e));
    if (external.length) testInfo.annotations.push({ type: "external-requests", description: external.join("\n") });
    base.expect(external, "unexpected off-site requests").toEqual([]);
    base.expect(bad, "console errors / page errors").toEqual([]);
  },
});
const expect = base.expect;
// Product bug that's logged in docs/audits/qa.md: skip as fixme, unless QA_RUN_FIXME=1 (to confirm it still reproduces / is fixed).
function knownBug(id, why) {
  test.fixme(!process.env.QA_RUN_FIXME, `${id}: ${why} (docs/audits/qa.md#${id.toLowerCase()})`);
}

/* ---------- page helpers ---------- */
// The wizard no longer opens by itself on first visit (QA-09, a11y M7); keepWizard opens it from the nav.
async function gotoHome(page, { keepWizard = false } = {}) {
  await page.goto("index.html");
  await page.waitForFunction(() => window.goaMap && window.goaMap.ready(), null, { timeout: 15_000 });
  const open = await page.locator("#wiz[open]").count();
  if (keepWizard && !open) await page.locator("nav [data-open]").click();
  if (!keepWizard && open) await page.locator("#wx").click();
}
async function heroSearch(page, q) {
  await page.locator("#h-addr").fill(q);
  await page.locator("#h-go").click();
}
const sec = (page, id) => page.locator(`#${id}`);
// Section is filled (no aria-busy) and its heading isn't a load failure
async function expectFilled(page, id) {
  const s = sec(page, id);
  await expect(s).toBeVisible();
  await expect(s).not.toHaveAttribute("aria-busy", "true");
  await expect(s.locator("h2").first()).not.toHaveText(/didn't load|aren't available yet/);
  return s;
}
const usd = (n, d = 2) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const int = n => Math.round(n).toLocaleString("en-US");

module.exports = { knownBug, fixture, test, expect, ADDR, readJSON, gotoHome, heroSearch, sec, expectFilled, usd, int, ROOT };
