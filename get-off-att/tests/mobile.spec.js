// 390 px phone viewport: results and the wizard must fit without sideways scrolling.
const { test, expect, ADDR, gotoHome, heroSearch, expectFilled } = require("./helpers");

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });

async function noSideScroll(page) {
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, wide = [];
    for (const el of document.querySelectorAll("#results *, #wiz[open] *")) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > W + 1 && getComputedStyle(el).position !== "fixed" && !el.closest("details:not([open])") && !el.closest("table, pre"))
        wide.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${el.className} right=${Math.round(b.right)}`);
    }
    return { scroll: document.documentElement.scrollWidth, W, wide: wide.slice(0, 5) };
  });
  expect(r.wide, "elements wider than the screen").toEqual([]);
  expect(r.scroll).toBeLessThanOrEqual(r.W);
}

test("address results fit a 390 px screen", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  for (const id of ["r-net", "r-fut", "r-cov"]) await expectFilled(page, id);
  await noSideScroll(page);
  await expect(page.locator("#resIn .res-toc")).toBeVisible();
  // tap targets in results are at least 24 px tall (WCAG 2.2 target size minimum)
  const small = await page.evaluate(() => [...document.querySelectorAll("#results button, #results .btn")].filter(b => b.getBoundingClientRect().height < 24).map(b => b.textContent.trim()));
  expect(small).toEqual([]);
});

test("phone plan results fit a 390 px screen", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("185");
  await page.locator("#wn").click(); await page.locator("#wn").click(); await page.locator("#wn").click();
  await expect(page.locator("#wiz")).toBeVisible();
  await noSideScroll(page);
  await page.locator("#w-addr").fill(ADDR.hartford.q);
  await page.locator("#wn").click();
  await page.locator("#wn").click();
  await expectFilled(page, "r-plans");
  await expectFilled(page, "r-cov");
  await noSideScroll(page);
});

test("UX-01: after a hero search the results heading lands near the top of a 390x844 screen", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expect(page.locator("#res-h")).toBeFocused();
  await page.waitForTimeout(1000);
  const top = await page.locator("#res-h").evaluate(e => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(200);
});

test("UX-06: a four-figure saving is not clipped on a phone", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("240");
  await page.locator("#wn").click(); await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-zip").fill("35805");
  await page.locator("#wn").click(); await page.locator("#wn").click();
  const big = page.locator(".stmt-total .big");
  await expect(big).toContainText(/\$\d,\d{3}\/yr/);
  expect(await big.evaluate(e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
});
