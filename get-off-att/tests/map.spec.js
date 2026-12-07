// Coverage map (map.js): layers, measures, county click, ZIP/place search, Connecticut planning regions.
const { test, expect, gotoHome } = require("./helpers");

const metricOptions = page => page.locator("#cmapMetric option").allTextContents();
const layer = (page, name) => page.locator("#cmapLayer label", { hasText: name }).click();
// Cheap fingerprint of what the canvas shows (after the next paint)
async function canvasHash(page) {
  return page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
    const c = document.getElementById("cmapCanvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; r(h);
  }))));
}
const search = async (page, q) => { await page.locator("#cmapQ").fill(q); await page.locator("#cmapForm button").click(); };

test("layer switching swaps measures, legend, aria-label and repaints", async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator("#cmapStatus")).toHaveText("");
  expect(await metricOptions(page)).toEqual(["Download", "Upload", "Latency"]);
  await expect(page.locator("#cmapLegend")).toContainText("No tests");
  await expect(page.locator("#cmapWhere")).toBeHidden();
  const mobile = await canvasHash(page);

  await layer(page, "Home internet");
  expect(await metricOptions(page)).toEqual(["Download", "Upload", "Latency"]);
  const home = await canvasHash(page);
  expect(home).not.toBe(mobile);

  await layer(page, "Carriers");
  expect(await metricOptions(page)).toEqual(["Best rival vs AT&T", "AT&T", "Verizon", "T-Mobile"]);
  await expect(page.locator("#cmapWhere")).toBeVisible();
  await expect(page.locator("#cmapLegend")).toContainText("No FCC data");
  await expect(page.locator("#cmapLegend")).toContainText("best rival vs AT&T, % of land, outdoors");
  await expect(page.locator("#cmapCanvas")).toHaveAttribute("aria-label", "Map of carrier coverage by county, from FCC filings");
  await expect(page.locator("#cmapHint")).toContainText("2 km squares");
  const carriers = await canvasHash(page);
  expect(carriers).not.toBe(home);

  await layer(page, "Mobile");
  expect(await metricOptions(page)).toEqual(["Download", "Upload", "Latency"]);
  await expect(page.locator("#cmapMetric")).toHaveValue("d");
  await expect(page.locator("#cmapWhere")).toBeHidden();
  await expect(page.locator("#cmapCanvas")).toHaveAttribute("aria-label", "Map of measured speeds by county");
  expect(await canvasHash(page)).toBe(mobile);
});

test("metric and where selects change the legend and the map", async ({ page }) => {
  await gotoHome(page);
  const legend = page.locator("#cmapLegend");
  await expect(legend).toContainText("400+");
  const d = await canvasHash(page);
  await page.locator("#cmapMetric").selectOption("u");
  await expect(legend).toContainText("100+");
  await expect(legend).toContainText("Under 5");
  expect(await canvasHash(page)).not.toBe(d);
  await page.locator("#cmapMetric").selectOption("l");
  await expect(legend).toContainText("ms");
  await expect(legend).toContainText("80+");

  await layer(page, "Carriers");
  await page.locator("#cmapMetric").selectOption("vz");
  await expect(legend).toContainText("Verizon, of land covered, outdoors");
  const out = await canvasHash(page);
  await page.locator("#cmapWhere").selectOption("1");
  await expect(legend).toContainText("Verizon, of land covered, in a car");
  expect(await canvasHash(page)).not.toBe(out);
});

test("clicking a county fills the panel; Reset clears it", async ({ page }) => {
  await gotoHome(page);
  const panel = page.locator("#cmapPanel");
  await expect(panel.locator("h3")).toHaveText("Search a ZIP or click a county");
  const box = await page.locator("#cmapCanvas").boundingBox();
  await page.locator("#cmapCanvas").click({ position: { x: box.width * 0.5, y: box.height * 0.5 } }); // middle of the lower 48
  await expect(panel.locator(".meta").first()).toHaveText("County");
  await expect(panel.locator("h3")).toHaveText(/^.+ (County|Parish), [A-Z]{2}$/);
  await expect(panel).toContainText("Mobile, measured");
  await expect(panel).toContainText("Home internet, measured");
  await expect(panel).toContainText("Carrier coverage, FCC filings");
  await expect(panel.locator(".kv", { hasText: "AT&T" })).toContainText(/\d+(\.\d)?% · \d+(\.\d)?%/);
  // Carriers layer moves the carrier block to the top of the panel
  await layer(page, "Carriers");
  await expect(panel.locator(".kv-h").first()).toHaveText("Carrier coverage, FCC filings");
  await page.locator("#cmapReset").click();
  await expect(panel.locator("h3")).toHaveText("Search a ZIP or click a county");
});

test("ZIP search selects the county; unknown ZIP says so", async ({ page }) => {
  await gotoHome(page);
  await search(page, "35805");
  const panel = page.locator("#cmapPanel");
  await expect(panel.locator(".meta").first()).toHaveText("ZIP 35805 is in");
  await expect(panel.locator("h3")).toHaveText("Madison County, AL");
  // numbers come from data/counties.json
  const c = await page.evaluate(() => fetch("data/counties.json").then(r => r.json()).then(d => d["01089"]));
  await expect(panel.locator(".kv", { hasText: "Speed tests" }).first()).toContainText(c.m[3].toLocaleString("en-US"));
  await search(page, "00000");
  await expect(page.locator("#cmapStatus")).toHaveText("ZIP 00000 not found.");
});

test("place search and datalist suggestions", async ({ page }) => {
  await gotoHome(page);
  await page.locator("#cmapQ").pressSequentially("Huntsv");
  await expect(page.locator("#cmapList option").first()).toHaveAttribute("value", /^Huntsville, (AL|AR|MO|TX|UT|TN)$/); // QA-11: Census suffix ("city") dropped for display
  await search(page, "Huntsville, AL");
  await expect(page.locator("#cmapPanel h3")).toHaveText("Madison County, AL");
  await expect(page.locator("#cmapPanel .meta").first()).toContainText("Huntsville");
  await search(page, "Nowheresville, ZZ");
  await expect(page.locator("#cmapStatus")).toContainText("No place called");
});

test("Connecticut ZIP maps to its planning region with the estimate note", async ({ page }) => {
  await gotoHome(page);
  await search(page, "06103");
  const panel = page.locator("#cmapPanel");
  await expect(panel.locator("h3")).toHaveText("Capitol Planning Region, CT");
  await expect(panel).toContainText("Connecticut planning regions are estimated from the FCC's figures for the former counties");
  await expect(panel.locator(".kv", { hasText: "AT&T" }).first()).toContainText("97.1% · 72.7%");
  // the wizard ZIP fallback resolves the same ZIP to Connecticut
  await page.locator("nav [data-open]").click();
  await page.evaluate(() => document.querySelector("[data-k=loc]").classList.add("on"));
  await page.locator("#w-zip").fill("06103");
  await expect(page.locator("#w-st")).toHaveValue("CT");
});

test("zooming in loads street-level squares for the visible area", async ({ page }) => {
  await gotoHome(page);
  // zoom-9 chunks of the view (pipeline/shards.py); Huntsville is in chunk 132-203
  const tiles = page.waitForResponse(r => /\/data\/tiles\/m\/132-203\.json(\?|$)/.test(r.url()));
  await search(page, "35805");
  // ZIP search zooms to the county (scale > 5), which loads the 600 m squares in view
  await tiles;
  await expect(page.locator("#cmapHint")).toBeHidden();
  const ctiles = page.waitForResponse(r => /\/data\/fcc\/tiles\/132-203\.json(\?|$)/.test(r.url()));
  await layer(page, "Carriers");
  await ctiles;
  await expect(page.locator("#cmapStatus")).toHaveText("");
});
