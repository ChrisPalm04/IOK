// Front-end launch fixes: escaping of data files (SEC-01/02), promo-only prices, 0 Mbps and flagged FCC speeds,
// focus management (a11y B1/B2/M5) and the map's keyboard controls (a11y M3/M4).
const fs = require("fs");
const path = require("path");
const { test, expect, ADDR, ROOT, gotoHome, heroSearch, expectFilled } = require("./helpers");

const read = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
// data loaders append ?v=<hash> (data/version.json), so match with or without a query string
const serve = (page, rel, body) => page.route(new RegExp(rel.replace(/[.]/g, "\\.") + "(\\?.*)?$"), r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
const XSS = tag => `<img src=x onerror="(window.__xss=window.__xss||[]).push('${tag}')">`;

test("poisoned data files never inject markup or javascript: links", async ({ page, allowErrors }) => {
  allowErrors.push(/Content Security Policy/); // the CSP is the backstop; escaping must make it unnecessary
  const c = read("data/counties.json"); c["01089"].m[0] = XSS("COUNTY_M0"); c["01089"].f[0] = XSS("COUNTY_F0");
  const f = read("data/fcc/counties.json"); f["01089"].att[0] = XSS("FCC_CTY_ATT");
  const t = read("data/taxes.json"); t.year = XSS("TAX_YEAR");
  const p = read("data/plans.json"); p.plans.forEach(x => { x.u = "javascript:(window.__xss=window.__xss||[]).push('PLAN_U')"; x.src = x.u; });
  const isp = read("data/isp_plans.json");
  for (const v of Object.values(isp.providers)) for (const x of v.plans) { x.contract_months = XSS("CONTRACT"); x.intro_months = XSS("INTRO"); }
  await serve(page, "data/counties.json", c); await serve(page, "data/fcc/counties.json", f);
  await serve(page, "data/taxes.json", t); await serve(page, "data/plans.json", p); await serve(page, "data/isp_plans.json", isp);

  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("150"); await page.locator("#wn").click();
  await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-addr").fill(ADDR.huntsville.q); await page.locator("#wn").click();
  await page.locator("#wn").click();
  await expectFilled(page, "r-net"); await expectFilled(page, "r-cov"); await expectFilled(page, "r-plans");
  await page.locator("#cmapQ").fill("35806"); await page.locator("#cmapForm button").click();
  await expect(page.locator("#cmapPanel h3")).toHaveText("Madison County, AL");
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator("img").count()).toBe(0);
  expect(await page.locator('a[href^="javascript:" i]').count()).toBe(0);
  for (const href of await page.locator("a[target=_blank]").evaluateAll(as => as.map(a => a.getAttribute("href")))) expect(href).toMatch(/^https:\/\//);
});

test("promo-only prices are labelled and never used as the long-run price", async ({ page }) => {
  const isp = read("data/isp_plans.json");
  for (const v of Object.values(isp.providers)) for (const x of v.plans) { x.price_after = null; x.price_after_unknown = true; }
  await serve(page, "data/isp_plans.json", isp);
  await gotoHome(page, { keepWizard: true });
  await page.locator(".svc label").filter({ has: page.locator("b", { hasText: /^Internet$/ }) }).click();
  await page.locator("#wn").click();
  await page.locator("#w-ibill").fill("400"); await page.locator("#wn").click();
  await page.locator("#w-addr").fill(ADDR.huntsville.q); await page.locator("#wn").click();
  const net = await expectFilled(page, "r-net");
  await expect(net).toContainText("promo price; regular price not published");
  await expect(net).not.toContainText(/Save \$[\d,]+\/yr/);
  await expect(net).not.toContainText("a month less than you pay AT&T");
  await expect(net).toContainText("only a promo price");
});

test("0 Mbps FCC speeds read 'speed not reported'; flagged speeds are marked", async ({ page }) => {
  const sh = read("data/fixed/01089.json");
  // every offer filed at 0 Mbps, and every offer also in the flags side table
  sh.o = sh.o.map(o => [o[0], o[1], 0, 0, o[4]]);
  sh.flags = sh.o.map((o, i) => [i, sh.p[o[0]][0], o[1], o[2], o[3], "speed_implausible"]);
  await serve(page, "data/fixed/01089.json", sh);
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  const net = await expectFilled(page, "r-net");
  await expect(net.locator(".facts").first()).toContainText("speed not reported");
  await expect(net).toContainText("as filed with the FCC; likely a filing error");
  await expect(net).not.toContainText("up to 0 Mbps");
  await expect(net).not.toContainText("up to –");
});

test("focus moves to the results heading; the wizard never drops focus to <body>", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.hartford.q);
  await expect(page.locator("#res-h")).toBeFocused();
  await expect(page.locator("#resStatus")).toContainText(/Results ready|:/);
  await page.locator("#fo").click();
  await expect(page.locator("#exit h2")).toBeFocused();
  await page.locator("nav [data-open]").click();
  await page.keyboard.press("Enter"); // svc -> bill
  await expect(page.locator("#w-bill")).toBeFocused();
  await page.locator("#w-bill").fill("120");
  await page.keyboard.press("Enter"); // bill -> lines (no text field)
  await expect(page.locator("#wq-lines")).toBeFocused();
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  await expect(page.locator("#wiz")).toHaveAttribute("aria-labelledby", "wq-lines");
});

test("map: buttons and keys zoom, pan and select; search errors are announced", async ({ page }) => {
  await gotoHome(page);
  const shot = () => page.locator("#cmapCanvas").screenshot();
  const before = await shot();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(async () => Buffer.compare(await shot(), before)).not.toBe(0);
  const zoomed = await shot();
  await page.locator("#cmapCanvas").focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => Buffer.compare(await shot(), zoomed)).not.toBe(0);
  await page.keyboard.press("Enter");
  await expect(page.locator("#cmapPanel h3")).toHaveText(/, [A-Z]{2}$/);
  await expect(page.locator("#cmapSr")).toContainText("selected");
  await page.locator("#cmapQ").fill("00000"); await page.locator("#cmapForm button").click();
  await expect(page.locator("#cmapSr")).toHaveText("ZIP 00000 not found.");
});
