// "Remember it on this device": the address may reach localStorage only when the box is ticked.
const { knownBug, test, expect, ADDR, fixture, gotoHome, heroSearch, expectFilled } = require("./helpers");

const stored = page => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
const m = fixture(ADDR.huntsville.file).result.addressMatches[0];
const block = m.geographies["2020 Census Blocks"][0].GEOID;

test("unticked: nothing that identifies the street address is stored, and a reload forgets it", async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator("#h-rem")).not.toBeChecked();
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const s = await stored(page);
  expect(s).not.toMatch(/bradford/i);
  expect(s).not.toContain(block);
  expect(s).not.toContain(String(m.coordinates.y).slice(0, 6));
  const goa = await page.evaluate(() => JSON.parse(localStorage.getItem("goa")));
  expect(goa.rem).toBe(false);
  expect(goa.geo).toBeNull();
  await page.reload();
  await page.waitForFunction(() => window.goaMap && window.goaMap.ready());
  await expect(page.locator("#h-addr")).toHaveValue("");
  await expect(page.locator("#results")).toBeHidden();
});

test("unticked: not even the ZIP or state of the looked-up address is stored", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const s = await stored(page);
  expect(s).not.toContain("35805");
});

test("ticked: address is stored and restored on reload; unticking forgets it", async ({ page }) => {
  await gotoHome(page);
  await page.locator("#h-rem").check();
  await expect(page.locator("#w-rem")).toBeChecked(); // the two boxes mirror each other
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net");
  const goa = await page.evaluate(() => JSON.parse(localStorage.getItem("goa")));
  expect(goa.rem).toBe(true);
  expect(goa.geo.block).toBe(block);

  await page.reload();
  await expect(page.locator("#wiz")).toBeHidden(); // returning visitor: no auto-wizard
  // restored into the split address fields (street, city, state, ZIP)
  await expect(page.locator("#h-addr")).toHaveValue("4800 Bradford Blvd NW");
  await expect(page.locator("#h-city")).toHaveValue("Huntsville");
  await expect(page.locator("#h-st")).toHaveValue("AL");
  await expect(page.locator("#h-zip")).toHaveValue("35805");
  await expect(page.locator("#h-rem")).toBeChecked();
  await expectFilled(page, "r-net");
  await expectFilled(page, "r-cov");

  // untick and look up again: the stored address goes away
  await page.locator("#h-rem").uncheck();
  await page.locator("#h-addr").fill(ADDR.dc.q);
  await page.locator("#h-go").click();
  await expectFilled(page, "r-cov");
  const after = await stored(page);
  expect(after).not.toMatch(/bradford|pennsylvania/i);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("goa"))).geo).toBeNull();
});

test("wizard Remember box behaves the same", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator(".svc label").filter({ has: page.locator("b", { hasText: /^Internet$/ }) }).click();
  await page.locator("#wn").click();
  await page.locator("#w-ibill").fill("70");
  await page.locator("#wn").click();
  await page.locator("#w-addr").fill(ADDR.ekalaka.q);
  await page.locator("#w-rem").check();
  await page.locator("#wn").click();
  await expectFilled(page, "r-net");
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("goa"))).geo.st).toBe("MT");
});
