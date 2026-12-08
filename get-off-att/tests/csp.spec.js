// The production response headers in _headers (Cloudflare Pages / Netlify) must not break the pages.
// The local python server sends no headers, so the suite adds them to every same-site response here.
const fs = require("fs");
const path = require("path");
const { test, expect, ADDR, ROOT, heroSearch, expectFilled } = require("./helpers");

const FILE = path.join(ROOT, "_headers");
function headersFor(p) {
  if (!fs.existsSync(FILE)) return null;
  const out = {}; let match = false;
  for (const raw of fs.readFileSync(FILE, "utf8").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line || /^\s*#/.test(line)) continue;
    if (!/^\s/.test(line)) { const re = new RegExp("^" + line.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"); match = re.test(p); continue; }
    if (!match) continue;
    const t = line.trim();
    if (t.startsWith("!")) { delete out[t.slice(1).trim().toLowerCase()]; continue; } // Cloudflare: detach a header an earlier rule set
    const i = t.indexOf(":"), k = t.slice(0, i).trim().toLowerCase(), v = t.slice(i + 1).trim();
    out[k] = k in out ? out[k] + ", " + v : v; // Cloudflare joins a header set by two matching rules with a comma

  }
  return out;
}

test("_headers: only geo.html may load the Census host, and only as an opaque sandbox (SR-02)", () => {
  test.skip(!fs.existsSync(FILE), "no _headers file");
  for (const p of ["/", "/index.html", "/donate.html", "/icons/og-template.html", "/data/plans.json"]) {
    const csp = headersFor(p)["content-security-policy"];
    expect(csp, p).toContain("script-src 'self';");
    expect(csp, p).not.toContain("geocoding.geo.census.gov");
    expect(csp.split(",").length, `${p}: one CSP, not two joined`).toBe(1);
  }
  const geo = headersFor("/geo.html")["content-security-policy"];
  expect(geo.startsWith("sandbox allow-scripts;")).toBe(true);
  expect(geo).toContain("script-src 'self' https://geocoding.geo.census.gov;");
  expect(geo.split(",").length, "baseline CSP detached on geo.html").toBe(1);
  for (const p of ["/", "/app.js", "/data/plans.json", "/geo.html"]) {
    const cc = headersFor(p)["cache-control"] || "";
    expect(cc.split(",").filter(x => /max-age/.test(x)).length, `${p}: one Cache-Control rule`).toBeLessThanOrEqual(1);
  }
});

test("_headers: every data file gets exactly one Cache-Control; versioned sets are immutable", () => {
  test.skip(!fs.existsSync(FILE), "no _headers file");
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const ver = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, "data/version.json"), "utf8")).data);
  const seen = new Set();
  for (const f of walk(path.join(ROOT, "data"))) {
    const rel = path.relative(ROOT, f).split(path.sep).join("/");
    const dir = rel.replace(/\/[^/]+$/, "/"); // one check per folder of shards is enough
    if (/\/\d+\.json$|\/-?\d+--?\d+\.json$/.test(rel) && seen.has(dir)) continue;
    seen.add(dir);
    const h = headersFor("/" + rel);
    const cc = h["cache-control"] || "";
    expect(cc, rel).not.toBe("");
    expect(cc.split(",").filter(x => /max-age/.test(x)).length, `${rel}: one Cache-Control rule`).toBe(1);
    if (/immutable/.test(cc)) expect(ver.some(p => rel.startsWith(p)), `${rel} is immutable but not versioned in data/version.json`).toBe(true);
    expect(h["cross-origin-resource-policy"], rel).toBe("same-origin");
  }
});

test.describe("under the _headers CSP", () => {
  test.skip(!fs.existsSync(FILE), "no _headers file");
  test.beforeEach(async ({ page }) => {
    await page.route(/^http:\/\/127\.0\.0\.1:\d+\//, async route => {
      const res = await route.fetch();
      const p = new URL(route.request().url()).pathname;
      const h = { ...res.headers(), ...headersFor(p) };
      delete h["strict-transport-security"]; // http://127.0.0.1 here
      h["content-security-policy"] = (h["content-security-policy"] || "").replace(/;\s*upgrade-insecure-requests/, "");
      await route.fulfill({ response: res, headers: h });
    });
  });

  for (const pg of ["index.html", "donate.html", "why.html", "switch.html", "methodology.html"]) {
    test(`${pg} runs with no CSP violations`, async ({ page }) => {
      const violations = [];
      await page.exposeFunction("__cspv", v => violations.push(v));
      await page.addInitScript(() => document.addEventListener("securitypolicyviolation", e => window.__cspv(`${e.violatedDirective} ${e.blockedURI}`)));
      await page.goto(pg);
      if (pg === "index.html") {
        await page.waitForFunction(() => window.goaMap && window.goaMap.ready(), null, { timeout: 8000 });
        await heroSearch(page, ADDR.hartford.q);
        await expectFilled(page, "r-net");
      }
      await page.waitForLoadState("networkidle"); // let site.js's manifest fetch finish before the route is torn down
      expect(violations).toEqual([]);
    });
  }
});
