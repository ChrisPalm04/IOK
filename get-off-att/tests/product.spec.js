// Product front-end: mobile menu, launch switches (draft banners, polite mode), manifest-driven "as of" dates,
// and the two optional result sections (data/assistance.json, data/att_fees.json).
const fs = require("fs");
const path = require("path");
const { test, expect, ADDR, ROOT, readJSON, gotoHome, heroSearch, expectFilled } = require("./helpers");

const MANIFEST = readJSON("data/manifest.json");
// Serve a changed manifest: fn gets a deep copy and returns it
const routeManifest = (page, fn) => page.route(/\/data\/manifest\.json$/, route =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fn(structuredClone(MANIFEST))) }));
const routeJSON = (page, re, body) => page.route(re, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
const listFile = (m, id, p) => { m.datasets.push({ id, title: id, path: p, source: "test", as_of: "2026-12-01", built: "2026-12-07", checked: "2026-12-07" }); return m; };

/* ---------- mobile menu (a11y N15) ---------- */
test.describe("phone width", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the Menu button discloses the nav links, and Escape or a link closes it", async ({ page }) => {
    for (const p of ["index.html", "why.html", "switch.html", "methodology.html", "privacy.html", "terms.html", "donate.html", "styleguide.html", "404.html"]) {
      await page.goto(p);
      const btn = page.locator(".nav-toggle"), links = page.locator(".nav .links");
      await expect(btn, p).toBeVisible();
      await expect(btn).toHaveAttribute("aria-expanded", "false");
      await expect(btn).toHaveAttribute("aria-controls", await links.getAttribute("id"));
      await expect(links).toBeHidden();
      await btn.click();
      await expect(btn).toHaveAttribute("aria-expanded", "true");
      await expect(links).toBeVisible();
      const small = await links.locator("a").evaluateAll(as => as.filter(a => a.getBoundingClientRect().height < 44).map(a => a.textContent));
      expect(small, `${p}: menu links under 44 px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await links.locator("a").first().focus();
      await page.keyboard.press("Escape");
      await expect(btn).toHaveAttribute("aria-expanded", "false");
      await expect(btn).toBeFocused();
    }
    await page.goto("index.html");
    await page.locator(".nav-toggle").click();
    await page.locator(".nav .links a", { hasText: "How it works" }).click();
    await expect(page.locator(".nav .links")).toBeHidden();
    await expect(page.locator(".nav-toggle")).toHaveAttribute("aria-expanded", "false");
  });

  test("the nav fits a 320 px screen on one row", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("index.html");
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, h: document.querySelector(".nav").getBoundingClientRect().height }));
    expect(r.sw).toBeLessThanOrEqual(320);
    expect(r.h).toBeLessThan(80);
    await expect(page.locator("nav [data-open]")).toBeVisible();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  test("the nav links stay reachable as a row, with no dead Menu button", async ({ page }) => {
    await page.goto("why.html");
    await expect(page.locator(".nav-toggle")).toHaveCount(0);
    await expect(page.locator(".nav .links a").first()).toBeVisible();
    // Dates keep their written fallback
    await page.goto("methodology.html");
    await expect(page.locator("#glance")).toContainText("Filings as of June 30, 2026");
  });
});

test("at desktop width the links show and there is no Menu button", async ({ page }) => {
  await page.goto("why.html");
  await expect(page.locator(".nav-toggle")).toBeHidden();
  await expect(page.locator(".nav .links")).toBeVisible();
});

/* ---------- launch switches ---------- */
test("draft banners are on, and one CSS switch hides them all", async ({ page }) => {
  for (const p of ["why.html", "switch.html", "privacy.html", "terms.html", "methodology.html"]) {
    await page.goto(p);
    await expect(page.locator(".draft"), p).toBeVisible();
    await page.addStyleTag({ content: ":root{--draft-banners:none}" });
    await expect(page.locator(".draft"), p).toBeHidden();
  }
});

test("polite mode is off by default; switching the one constant swaps every profane string", async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator(".redfield h2")).toHaveText("Ready? Tell AT&T to fuck off.");
  const src = fs.readFileSync(path.join(ROOT, "site.js"), "utf8");
  expect(src).toMatch(/var POLITE = false;/);
  await page.route(/\/site\.js$/, route => route.fulfill({ status: 200, contentType: "application/javascript", body: src.replace("var POLITE = false;", "var POLITE = true;") }));
  await gotoHome(page);
  await expect(page.locator(".redfield h2")).toHaveText("Ready? Leave AT&T.");
  await heroSearch(page, ADDR.huntsville.q);
  await expect(page.locator("#fo")).toHaveText("Show me how to leave");
  await page.goto("styleguide.html");
  await expect(page.locator(".redfield button")).toHaveText("Show me how to leave");
  expect(await page.evaluate(() => /fuck/i.test(document.body.innerText))).toBe(false);
});

/* ---------- "as of" dates from data/manifest.json ---------- */
test("methodology and home page dates follow data/manifest.json", async ({ page }) => {
  await routeManifest(page, m => {
    const set = (id, v) => { m.datasets.find(d => d.id === id).as_of = v; };
    set("fcc-counties", "2027-06-30"); set("fixed", "2027-06-30"); set("ookla-counties", "2027-03-31"); set("plans", "2027-01-15"); set("taxes", "2027-07-01");
    m.updated = "2027-01-20"; return m;
  });
  await page.goto("methodology.html");
  const glance = page.locator("#glance");
  await expect(glance).toContainText("Filings as of June 30, 2027");
  await expect(glance).toContainText("January–March 2027");
  await expect(glance).toContainText("Checked January 15, 2027");
  await expect(glance).toContainText("July 2027 rates");
  await expect(page.locator(".draft")).toContainText("as of January 20, 2027");
  await expect(page.locator("footer .fine")).toContainText("Maps for Q1 2027");
  await gotoHome(page);
  await expect(page.locator("#covAsof")).toHaveText("June 30, 2027");
});

test("a missing manifest leaves the written dates in place", async ({ page }) => {
  await page.route(/\/data\/manifest\.json$/, route => route.abort("blockedbyclient"));
  await page.goto("methodology.html");
  await expect(page.locator("#glance")).toContainText("Filings as of June 30, 2026");
  await expect(page.locator("#glance")).toContainText("July–September 2026 (Q3)");
});

/* ---------- optional result sections ---------- */
const HELP = [
  { program: "Lifeline <img src=x onerror=alert(1)>", who_qualifies: "SNAP, Medicaid or income at 135% of poverty", what_you_get: "Up to $9.25 off a month", monthly_price_or_discount: "$9.25 off a month", providers: null, how_to_apply_url: "https://www.lifelinesupport.org/", source: "https://www.fcc.gov/lifeline-consumers", source_date: "2026-11-01" },
  { program: "Cheap fiber", who_qualifies: "Households on SNAP", what_you_get: "300 Mbps", monthly_price_or_discount: 30, providers: ["999999999"], how_to_apply_url: "https://example.com/apply", source: "https://example.com/src", source_date: "2026-11-02" },
  { program: "Bad link", who_qualifies: "x", what_you_get: "x", monthly_price_or_discount: 1, providers: null, how_to_apply_url: "javascript:alert(1)", source: "https://example.com/", source_date: "2026-11-02" },
];
const FEES = [
  { item: "Administrative & Telco Recovery Charge", amount: 3.49, since: "2024-05", note: "Per line, per month", source: "https://www.att.com/", source_date: "2026-10-01" },
  { item: "Missing source", amount: 1, source: "http://insecure.example/", source_date: "2026-10-01" },
];

test("without manifest entries the optional sections render nothing and request nothing", async ({ page }) => {
  await routeManifest(page, m => { m.datasets = m.datasets.filter(d => !/assistance|att_fees/.test(d.path)); return m; });
  const asked = [];
  page.on("request", r => { if (/assistance|att_fees/.test(r.url())) asked.push(r.url()); });
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  await expect(page.locator("#r-help, #r-fees")).toHaveCount(0);
  expect(asked).toEqual([]);
});

test("assistance and AT&T fee sections render escaped, https-only, and filtered to the block", async ({ page }) => {
  await routeManifest(page, m => listFile(listFile(m, "assistance", "data/assistance.json"), "att-fees", "data/att_fees.json"));
  await routeJSON(page, /\/data\/assistance\.json$/, HELP);
  await routeJSON(page, /\/data\/att_fees\.json$/, FEES);
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const help = page.locator("#r-help"), fees = page.locator("#r-fees");
  await expect(help.locator("h2")).toHaveText("If money is tight: Cheaper options if money is tight");
  await expect(help.locator(".opt")).toHaveCount(1); // the provider-specific plan isn't on this block; the javascript: link is dropped
  await expect(help.locator("h3")).toHaveText("Lifeline <img src=x onerror=alert(1)>");
  await expect(help.locator("img")).toHaveCount(0);
  await expect(help.getByRole("link", { name: /How to apply/ })).toHaveAttribute("href", "https://www.lifelinesupport.org/");
  await expect(fees.locator("h2")).toHaveText("AT&T's charges: What AT&T has charged and raised");
  await expect(fees.locator(".kv")).toHaveCount(1); // the http:// source is dropped
  await expect(fees).toContainText("$3.49");
  await expect(fees).toContainText("Since May 2024");
  const hrefs = await page.locator("#r-help a, #r-fees a").evaluateAll(as => as.map(a => a.getAttribute("href")));
  expect(hrefs.every(h => h.startsWith("https://"))).toBe(true);
  await expect(page.locator(".res-toc a[href='#r-help']")).toHaveCount(1);
  await expect(page.locator(".res-toc a[href='#r-fees']")).toHaveCount(1);
});

test("ZIP results list provider plans with a 'where it serves' caveat; an invalid file renders nothing", async ({ page }) => {
  await routeManifest(page, m => listFile(listFile(m, "assistance", "data/assistance.json"), "att-fees", "data/att_fees.json"));
  await routeJSON(page, /\/data\/assistance\.json$/, HELP);
  await routeJSON(page, /\/data\/att_fees\.json$/, { item: "not an array" });
  await gotoHome(page, { keepWizard: true });
  await page.locator(".svc label").filter({ hasText: "Internet" }).first().click();
  await page.locator("#wn").click();
  await page.locator("#w-ibill").fill("65");
  await page.locator("#wn").click();
  await page.locator("#w-zip").fill("59324");
  await page.locator("#wn").click();
  await page.getByRole("button", { name: "Continue with ZIP" }).click(); // UX-19
  const help = page.locator("#r-help");
  await expect(help.locator(".opt")).toHaveCount(2);
  await expect(help).toContainText("where it serves your address");
  await expect(page.locator("#r-fees")).toHaveCount(0);
});

test("the committed assistance and AT&T fee files render with sources and unconfirmed flags", async ({ page }) => {
  const help = readJSON("data/assistance.json"), fees = readJSON("data/att_fees.json");
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const H = page.locator("#r-help"), F = page.locator("#r-fees");
  await expect(H.locator("h2")).toHaveText("If money is tight: Cheaper options if money is tight");
  // every nationwide program shows; provider plans only for providers on this block
  expect(await H.locator(".opt").count()).toBeGreaterThanOrEqual(help.filter(x => !x.providers).length);
  await expect(F.locator(".kv")).toHaveCount(fees.length);
  await expect(F.locator(".tag.warn", { hasText: "Unconfirmed" })).not.toHaveCount(0);
  const hrefs = await page.locator("#r-help a, #r-fees a").evaluateAll(as => as.map(a => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(fees.length);
  expect(hrefs.every(h => h.startsWith("https://"))).toBe(true);
  // Multi-URL sources become one link each
  await expect(H.getByRole("link", { name: "Source 3" }).first()).toBeVisible();
});

test("a plan sold only up to maxl lines is 'not offered', never 'unconfirmed'", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("200");
  await page.locator("#wn").click();
  await page.locator("#w-lp").click();
  await expect(page.locator("#w-lines")).toHaveText("3");
  await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-zip").fill("35805");
  await page.locator("#wn").click(); await page.locator("#wn").click();
  const res = page.locator("#resIn");
  await expect(res).toContainText("T-Mobile T-Mix Saver (up to 2 lines)");
  await expect(res.locator("p", { hasText: /^Not offered for 3 lines:/ })).toContainText("T-Mix Saver");
  await expect(res.locator("p", { hasText: "doesn't publish that price" })).not.toContainText("T-Mix Saver");
  await expect(res.locator(".opt", { hasText: "T-Mix Saver" })).toHaveCount(0);
});

test("if plans.json fails, phone results say so instead of using old prices", async ({ page, allowErrors }) => {
  allowErrors.push(/Failed to load resource/);
  await page.route(/\/data\/plans\.json$/, route => route.fulfill({ status: 500, body: "" }));
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("200");
  await page.locator("#wn").click(); await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-zip").fill("35805");
  await page.locator("#wn").click(); await page.locator("#wn").click();
  await expect(page.locator("#resIn h2").first()).toHaveText("Phone plan prices didn't load");
  await expect(page.locator("#resIn .opt:not(#r-help .opt)")).toHaveCount(0);
});

/* ---------- pricing regressions (docs/audits/round2/pricing-math.md) ---------- */
// Render address results for a given census block through the page's own restore path (Remember ticked)
async function blockResults(page, { block, st, zip, lat, lng, ibill, ispd }) {
  await page.goto("index.html");
  await page.evaluate(([g, ibill, ispd]) => localStorage.setItem("goa", JSON.stringify({ sv: "i", ibill, ispd, lines: 2, owe: 0, mine: "ok", bund: false, rem: true, st: g.st, z: g.zip, geo: g })),
    [{ address: `Test block ${block}`, block, county: block.slice(0, 5), st, zip, lat, lng, countyName: "" }, ibill, ispd]);
  await page.reload();
  return expectFilled(page, "r-net");
}
// The street-level tile files are being resharded by the platform engineer; their 404s don't affect pricing.
const TILES_404 = /Failed to load resource.*\/data\/(fcc\/)?tiles\//;

test("PM-01: the internet comparison names a plan at the user's speed, and a slower one only as a labeled second line (TX)", async ({ page, allowErrors }) => {
  allowErrors.push(TILES_404);
  const net = await blockResults(page, { block: "484530439002013", st: "TX", zip: "78701", lat: 30.27, lng: -97.74, ibill: 70, ispd: 1000 });
  const p = net.locator(".vs + p");
  await expect(p).toContainText("Nothing on your block at about 1 Gbps or faster costs less than your $70.00 AT&T bill");
  // The secondary line is a slower plan with a published regular price; Rise's "starting at" 50 Mbps price never wins (PM-09)
  await expect(p).toContainText(/If you can live with \d+ Mbps: /);
  await expect(p).not.toContainText("Rise");
  // The slower plan's card carries no "Save $X/yr"
  await expect(net.locator(".opt.prov", { hasText: "Rise" }).locator(".sv")).toHaveCount(0);
});

test("PM-08: a cable company that files fiber still gets its own plans priced (Xfinity, FL)", async ({ page, allowErrors }) => {
  allowErrors.push(TILES_404);
  const net = await blockResults(page, { block: "120860001302002", st: "FL", zip: "33130", lat: 25.76, lng: -80.19, ibill: 80, ispd: 300 });
  const x = net.locator(".opt.prov", { hasText: "Xfinity" });
  await expect(x.locator(".opt-top .price")).toHaveText(/^\$\d+\.\d\d\/mo/);
  await expect(x).not.toContainText("Price not collected yet");
});

/* ---------- results summary and order (UX-02, UX-03, UX-13) ---------- */
test("UX-02: the summary comes first, adds up the savings, and plans come before internet", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const sum = page.locator("#res-sum");
  await expect(sum).toBeVisible();
  // No bill yet: the summary offers to add it, starting at the bill question (UX-03)
  await sum.locator("#sumBill").click();
  await expect(page.locator(".wiz-step.on .q")).toHaveText("What's your monthly AT&T phone plan cost?");
  await page.locator("#w-bill").fill("200");
  for (let k = 0; k < 6 && await page.locator("#wiz").isVisible(); k++) await page.locator("#wn").click();
  await expect(page.locator("#wiz")).toBeHidden();
  await expectFilled(page, "r-plans");
  await expect(page.locator("#sum-total")).toHaveText(/^You could save about \$[\d,]+ a year$/);
  const order = await page.locator("#resIn .res-sec").evaluateAll(s => s.map(x => x.id));
  expect(order.indexOf("r-plans")).toBeLessThan(order.indexOf("r-net"));
  const heads = await page.locator("#resIn > *").evaluateAll(s => s.map(x => x.id || x.className));
  expect(heads.indexOf("res-sum")).toBe(1);
  // One message once everything settles
  await expect(page.locator("#resStatus")).toHaveText(/^Results ready for .*\. You could save about \$[\d,]+ a year\.$/);
  // The summary's phone saving matches the plan headline
  const yr = (await page.locator("#r-plans-h").textContent()).match(/\$[\d,]+/)[0];
  await expect(sum).toContainText(`Save ${yr}/yr`);
  await sum.locator("#fo-top").click();
  await expect(page.locator("#exit h2")).toBeFocused();
});

/* ---------- field QA (docs/audits/round2/field-qa.md) ---------- */
test("FQ-04: a single match for a different street asks 'Did you mean' before using it", async ({ page, geo }) => {
  geo.override = ADDR.huntsville.file;
  await gotoHome(page);
  await heroSearch(page, "4800 Bradley Dr NW, Huntsville, AL 35805");
  const box = page.locator("#h-msg");
  await expect(box).toContainText("Did you mean 4800 Bradford Blvd NW, Huntsville, AL 35805?");
  await expect(page.locator("#results")).toBeHidden();
  await page.getByRole("button", { name: "Edit my address" }).click();
  await expect(page.locator("#h-addr")).toBeFocused();
  await page.locator("#h-go").click();
  await page.getByRole("button", { name: "Yes, use it" }).click();
  await expectFilled(page, "r-net");
  await expect(page.locator("#res-h")).toHaveText("4800 Bradford Blvd NW, Huntsville, AL 35805");
  // Only the street type differs: accepted without asking
  await page.locator("#h-addr").fill(ADDR.huntsville.q);
  await page.locator("#h-go").click();
  await expect(page.locator("#h-msg")).not.toContainText("Did you mean");
});

test("FQ-05: Puerto Rico gets one message and no data requests or errors", async ({ page }) => {
  const asked = [];
  page.on("request", r => { if (/\/data\/(fcc|isp|county|blocks?|future)\//.test(r.url())) asked.push(r.url()); });
  await page.goto("index.html");
  await page.evaluate(g => localStorage.setItem("goa", JSON.stringify({ sv: "i", ibill: 60, lines: 2, owe: 0, mine: "ok", bund: false, rem: true, st: "PR", z: "00901", geo: g })),
    { address: "1 Calle Fortaleza, San Juan, PR 00901", block: "721270009001000", county: "72127", st: "PR", zip: "00901", lat: 18.46, lng: -66.12, countyName: "" });
  await page.reload();
  await expect(page.locator("#resIn")).toContainText("We don't have provider data for Puerto Rico yet");
  await expect(page.locator("#resIn [aria-busy=true]")).toHaveCount(0);
  await expect(page.locator("#resIn")).not.toContainText(/didn't load|Loading/);
  expect(asked.filter(u => /72127|\/PR[./]/.test(u))).toEqual([]);
});

test("FQ-06: Back from methodology keeps the results; a reload or Forget doesn't", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  await page.evaluate(() => scrollTo(0, 1500));
  await page.goto("methodology.html");
  await page.goBack();
  await expectFilled(page, "r-net");
  await expect(page.locator("#res-h")).toHaveText("4800 Bradford Blvd NW, Huntsville, AL 35805");
  await expect(page.locator("#h-rem")).not.toBeChecked(); // the tab's copy doesn't tick Remember
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  // Without Remember, the address never reached localStorage
  expect(await page.evaluate(() => localStorage.getItem("goa"))).not.toMatch(/bradford/i);
  await page.locator("#forget").click();
  expect(await page.evaluate(() => sessionStorage.getItem("goa-s"))).toBeNull();
});

test("UX-19: Internet with only a ZIP offers to add the address first", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator(".svc label").filter({ has: page.locator("b", { hasText: /^Internet$/ }) }).click();
  await page.locator("#wn").click();
  await page.locator("#w-ibill").fill("70");
  await page.locator("#wn").click();
  await page.locator("#w-zip").fill("35805");
  await page.locator("#wn").click();
  await page.getByRole("button", { name: "Add my address" }).click();
  await expect(page.locator("#w-addr")).toBeFocused();
  await expect(page.locator("#w-pick")).toBeEmpty();
  await expect(page.locator("#wiz")).toBeVisible();
});

test("FQ-03: providers show before the speed-test tiles arrive, and the measured row fills in place", async ({ page }) => {
  let release;
  const gate = new Promise(r => { release = r; });
  await page.route(/\/data\/tiles\//, async route => { await Promise.race([gate, new Promise(r => setTimeout(r, 5000))]); await route.continue(); });
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  const net = page.locator("#r-net");
  await expect(net.locator("h2")).toHaveText(/^Home internet: \d+ wired providers? on your block/, { timeout: 4000 });
  const slot = net.locator("[data-meas]");
  await expect(slot).toHaveAttribute("aria-busy", "true");
  await expect(slot).toContainText("Loading…");
  const h0 = await slot.evaluate(e => e.getBoundingClientRect().height);
  release();
  await expect(slot).not.toHaveAttribute("aria-busy", "true");
  await expect(slot).toContainText(/speed tests?|No tests/);
  const h1 = await slot.evaluate(e => e.getBoundingClientRect().height);
  expect(Math.abs(h1 - h0)).toBeLessThanOrEqual(24);
});
