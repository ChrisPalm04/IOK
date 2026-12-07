// donate.html and why.html, plus how index.html behaves when a dependency is missing.
const { knownBug, test, expect, ADDR, gotoHome, heroSearch, expectFilled, readJSON } = require("./helpers");

test("donate page: empty config shows 'Donations open soon' and no payment options", async ({ page }) => {
  const cfg = readJSON("data/donate.json");
  await page.goto("donate.html");
  await expect(page.locator("#soon")).toBeVisible();
  await expect(page.locator("#soon h3")).toHaveText("Donations open soon.");
  await expect(page.locator("#giveGrid")).toBeHidden();
  await expect(page.locator("#altBlock")).toBeHidden();
  await expect(page.locator("#costRows .stmt-row")).toHaveCount(cfg.costs.length);
  await expect(page.locator("#costTotal")).not.toHaveText("–");
  await expect(page.locator("#estTag")).toBeVisible(); // costs_confirmed: false
  await expect(page.locator("#noRep")).toBeVisible();
  await expect(page.locator("a[href^='http:']")).toHaveCount(0);
});

test("donate page: only https links are offered", async ({ page }) => {
  const cfg = readJSON("data/donate.json");
  cfg.one_time.presets[0].url = "https://donate.example.org/5";
  cfg.monthly[0].url = "http://insecure.example.org/3";
  cfg.alternates[0].url = "javascript:alert(1)";
  await page.route(/\/data\/donate\.json$/, r => r.fulfill({ json: cfg }));
  await page.goto("donate.html");
  await expect(page.locator("#giveGrid")).toBeVisible();
  await expect(page.locator("#soon")).toBeHidden();
  await expect(page.locator("#onceAmts a")).toHaveCount(1);
  await expect(page.locator("#onceAmts a")).toHaveAttribute("href", "https://donate.example.org/5");
  await expect(page.locator("#monthCard")).toBeHidden();
  await expect(page.locator("#altBlock")).toBeHidden();
  await expect(page.locator("a[href^='javascript:'], a[href^='http:']")).toHaveCount(0);
});

test("results show the donate line once donate.json has a real https link", async ({ page }) => {
  const cfg = readJSON("data/donate.json");
  cfg.monthly[1].url = "https://donate.example.org/m5";
  await page.route(/\/data\/donate\.json$/, r => r.fulfill({ json: cfg }));
  await gotoHome(page);
  await heroSearch(page, ADDR.hartford.q);
  await expectFilled(page, "r-net");
  await expect(page.locator("#donateLine")).toBeVisible();
});

test("why.html loads with its story and links home", async ({ page }) => {
  const res = await page.goto("why.html");
  expect(res.status()).toBe(200);
  await expect(page).toHaveTitle("Why Get Off AT&T Exists");
  await expect(page.locator("h1")).toHaveText(/two and a half years/);
  await expect(page.locator("a[href='index.html'], a[href='./'], a[href='/'], a[href^='index.html#']").first()).toBeAttached();
});

test("styleguide.html loads", async ({ page }) => {
  const res = await page.goto("styleguide.html");
  expect(res.status()).toBe(200);
  await expect(page.locator("h1, h2").first()).toBeVisible();
});

test("every same-site link on the home page resolves", async ({ page, request }) => {
  await gotoHome(page);
  const hrefs = await page.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")))]);
  for (const h of hrefs.filter(h => !/^(https?:|mailto:|#)/.test(h))) {
    const r = await request.get(new URL(h.split("#")[0], page.url()).href);
    expect(r.status(), h).toBe(200);
  }
  const ids = hrefs.filter(h => /^#./.test(h)).map(h => h.slice(1));
  for (const id of ids) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
});

/* ---- resilience: map libraries unavailable (CDN blocked, offline, privacy extension) ---- */
test.describe("without d3/topojson", () => {
  test.beforeEach(async ({ page, allowErrors }) => {
    allowErrors.push(/d3 is not defined|topojson is not defined|ERR_FAILED|ERR_BLOCKED/);
    await page.route(/\/d3[^/]*\.js$|\/topojson[^/]*\.js$/, r => r.abort("failed")); // CDN or vendor/
  });

  test("address lookup still works", async ({ page }) => {
    await page.goto("index.html");
    await page.locator("#wx").click();
    await heroSearch(page, ADDR.hartford.q);
    await expectFilled(page, "r-net");
    await expectFilled(page, "r-cov");
  });

  test("a remembered address still renders on return", async ({ page }) => {
    knownBug("QA-02", "restore loop at index.html:657 waits forever for goaMap.ready(); if map.js fails (no d3), returning visitors get a blank results area");
    await page.goto("index.html");
    await page.locator("#wx").click();
    await page.locator("#h-rem").check();
    await heroSearch(page, ADDR.hartford.q);
    await expectFilled(page, "r-net");
    await page.reload();
    await expect(page.locator("#results")).toBeVisible({ timeout: 8000 });
  });
});
