// The production response headers in _headers (Cloudflare Pages / Netlify) must not break the pages.
// The local python server sends no headers, so the suite adds them to every same-site response here.
const fs = require("fs");
const path = require("path");
const { knownBug, test, expect, ADDR, ROOT, heroSearch, expectFilled } = require("./helpers");

const FILE = path.join(ROOT, "_headers");
function headersFor(p) {
  if (!fs.existsSync(FILE)) return null;
  const out = {}; let match = false;
  for (const raw of fs.readFileSync(FILE, "utf8").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line || /^\s*#/.test(line)) continue;
    if (!/^\s/.test(line)) { const re = new RegExp("^" + line.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"); match = re.test(p); continue; }
    if (match) { const i = line.indexOf(":"); out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim(); }
  }
  return out;
}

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

  for (const pg of ["index.html", "donate.html", "why.html"]) {
    test(`${pg} runs with no CSP violations`, async ({ page }) => {
      knownBug("QA-08", "_headers CSP (script-src 'self' + geocoder, font-src 'self') blocks index.html/donate.html inline scripts, the cdnjs d3/topojson tags and Google Fonts; SEC-04/SEC-06 not done yet");
      const violations = [];
      await page.exposeFunction("__cspv", v => violations.push(v));
      await page.addInitScript(() => document.addEventListener("securitypolicyviolation", e => window.__cspv(`${e.violatedDirective} ${e.blockedURI}`)));
      await page.goto(pg);
      if (pg === "index.html") {
        await page.waitForFunction(() => window.goaMap && window.goaMap.ready(), null, { timeout: 8000 });
        await page.locator("#wx").click();
        await heroSearch(page, ADDR.hartford.q);
        await expectFilled(page, "r-net");
      }
      expect(violations).toEqual([]);
    });
  }
});
