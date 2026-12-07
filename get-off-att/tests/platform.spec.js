// Platform: small data files (perf fix 2), ?v= cache keys (perf fix 5), colour-blind-safe map ramps (a11y N10),
// touch gestures that leave page scrolling alone (a11y N16 / UX-09). Owner: platform & maps.
const fs = require("fs");
const path = require("path");
const { test, expect, ADDR, ROOT, gotoHome, heroSearch, expectFilled } = require("./helpers");

const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, "data/version.json"), "utf8")).data;
const LIGHT = ["#db7314", "#92604b", "#61596d", "#2a40ad", "#242244"];
const DARK = ["#a04700", "#d4714e", "#a6999e", "#6bb0ff", "#bfddff"];
const hex = rgb => "#" + (String(rgb).match(/\d+/g) || []).slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("");
const swatches = page => page.locator("#cmapLegend i:not(.nd)").evaluateAll(is => is.map(i => getComputedStyle(i).backgroundColor));

// Every data/ request of the page, with its body size (the test server sends no compression)
function recordData(page) {
  const got = [];
  page.on("response", async r => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/data/")) return;
    let n = 0; try { n = (await r.body()).length; } catch (e) { /* redirected or aborted */ }
    got.push({ path: u.pathname.slice(1), v: u.searchParams.get("v"), status: r.status(), bytes: n });
  });
  return got;
}

test("address lookup downloads small chunks and parts, each with its ?v= hash", async ({ page }) => {
  await gotoHome(page);
  await page.evaluate(() => new Promise(r => { const w = () => window.goaMap && goaMap.ready() ? r() : setTimeout(w, 50); w(); }));
  const got = recordData(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expectFilled(page, "r-net"); await expectFilled(page, "r-cov");
  await expect.poll(() => page.evaluate(() => goaMap.view().chunks.length)).toBeGreaterThan(0);
  // no whole-state tile file and no whole-county block file any more
  expect(got.filter(g => /^data\/(fcc\/)?tiles\/[A-Z]{2}\.json$/.test(g.path))).toEqual([]);
  expect(got.some(g => /^data\/fixed\/01089\/\d+\.json$/.test(g.path)), "Madison County is split: one block part").toBe(true);
  expect(got.some(g => /^data\/tiles\/f\/\d+-\d+\.json$/.test(g.path))).toBe(true);
  expect(got.some(g => /^data\/fcc\/tiles\/\d+-\d+\.json$/.test(g.path))).toBe(true);
  for (const g of got) {
    expect(g.status, g.path).toBe(200);
    const pre = Object.keys(VERSION).filter(p => g.path.startsWith(p)).sort((a, b) => b.length - a.length)[0];
    if (pre) expect(g.v, g.path).toBe(VERSION[pre]);
  }
  const fixedBytes = got.filter(g => g.path.startsWith("data/fixed/")).reduce((s, g) => s + g.bytes, 0);
  const tileBytes = got.filter(g => /tiles\//.test(g.path)).reduce((s, g) => s + g.bytes, 0);
  expect(fixedBytes).toBeLessThan(40_000);   // was 148 KB (01089.json), LA County 1.8 MB
  expect(tileBytes).toBeLessThan(400_000);   // was 2.3 MB (AL + TN + FCC AL), raw before compression
});

test("map ramps are the colour-blind-safe ones, light and dark", async ({ page }) => {
  await gotoHome(page);
  await expect.poll(async () => (await swatches(page)).map(hex)).toEqual(LIGHT);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(async () => (await swatches(page)).map(hex)).toEqual(DARK);
  // the diverging scale for "best rival vs AT&T": orange (AT&T ahead) .. grey .. blue (rival ahead)
  await page.locator("#cmapLayer label", { hasText: "Carriers" }).click();
  await expect.poll(async () => (await swatches(page)).map(hex)).toEqual(["#ffce7c", "#e99239", "#6f6f6f", "#59aded", "#a5deff"]);
});

test("street level loads only the chunks in view, and asks to zoom in when too many", async ({ page }) => {
  await gotoHome(page);
  await page.evaluate(() => goaMap.search("Austin, TX"));
  await expect.poll(() => page.evaluate(() => goaMap.view().chunks.length)).toBeGreaterThan(0);
  const v = await page.evaluate(() => goaMap.view());
  expect(v.chunks.length).toBeLessThanOrEqual(12);
  expect(v.chunks.every(c => /^m:\d+-\d+$/.test(c))).toBe(true);
  await expect(page.locator("#cmapStatus")).toHaveText("");
  // zoom out to about k = 6: hundreds of chunks would be in view, so nothing more loads
  await page.locator("#cmapZoom [data-z='0.5']").click(); await page.locator("#cmapZoom [data-z='0.5']").click();
  await page.locator("#cmapZoom [data-z='0.5']").click(); await page.locator("#cmapZoom [data-z='0.5']").click();
  await expect.poll(() => page.evaluate(() => goaMap.view().tooMany)).toBe(true);
  await expect(page.locator("#cmapHint")).toHaveText(/Zoom in closer/);
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  async function drag(page, touches) {
    const c = await page.context().newCDPSession(page);
    const box = await page.locator("#cmapCanvas").boundingBox();
    const at = (dx, dy) => touches.map((t, i) => ({ x: box.x + box.width / 2 + t + dx, y: box.y + box.height / 2 + dy, id: i }));
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0, 0) });
    for (let s = 1; s <= 6; s++) await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(-12 * s, 0) });
    await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }

  test("one finger leaves the map alone; two fingers or Explore map pan it", async ({ page }) => {
    await gotoHome(page);
    await page.locator("#cmap").scrollIntoViewIfNeeded();
    const btn = page.getByRole("button", { name: "Explore map" });
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(await page.locator("#cmap").evaluate(e => getComputedStyle(e).touchAction)).toBe("pan-y");
    const x0 = (await page.evaluate(() => goaMap.view())).x;
    await drag(page, [0]);
    expect((await page.evaluate(() => goaMap.view())).x).toBe(x0);
    await drag(page, [-40, 40]);
    await expect.poll(async () => (await page.evaluate(() => goaMap.view())).x).toBeLessThan(x0 - 20);
    const x1 = (await page.evaluate(() => goaMap.view())).x;
    await btn.click();
    await expect(page.getByRole("button", { name: "Done exploring" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.locator("#cmap").evaluate(e => getComputedStyle(e).touchAction)).toBe("none");
    await drag(page, [0]);
    await expect.poll(async () => (await page.evaluate(() => goaMap.view())).x).toBeLessThan(x1 - 20);
    // the keyboard controls still work
    await page.locator("#cmapCanvas").focus(); await page.keyboard.press("+");
    await expect.poll(async () => (await page.evaluate(() => goaMap.view())).k).toBeGreaterThan(1.5);
  });
});

test("SR-03: after a geocoder timeout the bridge frame is rebuilt and the next lookup works", async ({ page, geo }) => {
  geo.mode = "hang";
  await page.clock.install();
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await page.clock.fastForward(20_500);
  await expect(page.locator("#h-msg")).toContainText("didn't answer");
  await expect(page.locator('iframe[src="geo.html"]')).toHaveCount(0); // the stale frame is gone
  geo.mode = "replay";
  await page.locator("#h-go").click();
  await expect(page.locator('iframe[src="geo.html"]')).toHaveCount(1);
  await expectFilled(page, "r-net");
});

test("SR-03: a bridge frame that navigates away is replaced", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);            // the bridge is up and has answered once
  await expectFilled(page, "r-net");
  await page.locator('iframe[src="geo.html"]').evaluate(f => { f.dataset.old = "1"; f.src = "geo.html?reloaded"; });
  await expect(page.locator("iframe[data-old]")).toHaveCount(0); // the page dropped the reloaded frame
  await page.evaluate(() => goaAddr.geocode("4800 Bradford Dr NW, Huntsville, AL 35805")).then(m => expect(m.length).toBeGreaterThan(0));
  await expect(page.locator('iframe[src="geo.html"]')).toHaveCount(1);
});

test("SR-09: a malformed fixed shard shows 'didn't load' instead of crashing or hanging", async ({ page }) => {
  const sh = JSON.parse(fs.readFileSync(path.join(ROOT, "data/fixed/01089/1.json"), "utf8"));
  sh.k = sh.k.map(() => 999999);           // combo indices out of range
  sh.s = [0, -1e9];                        // a pair count far beyond the array
  await page.route(/\/data\/fixed\/01089\/\d+\.json(\?.*)?$/, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(sh) }));
  await page.route(/\/data\/tiles\/f\/\d+-\d+\.json(\?.*)?$/, r => r.fulfill({ status: 200, contentType: "application/json", body: '{"x":[1,2],"y":[0]}' }));
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  const net = page.locator("#r-net");
  await expect(net).not.toHaveAttribute("aria-busy", /.*/);
  await expect(net).toContainText("didn't load");
  await expectFilled(page, "r-cov"); // a bad speed-test chunk leaves the carrier facts usable
});
