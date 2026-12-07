// "Coming to your area": data/future/* (pipeline/build_future.py) and future.js (goaFuture.lookup).
const fs = require("fs");
const path = require("path");
const { test, expect, ADDR, readJSON, gotoHome, heroSearch, expectFilled, int, ROOT } = require("./helpers");

const DIR = path.join(ROOT, "data", "future");
const STATES = readJSON("data/future/states.json").states;
const INDEX = readJSON("data/future/index.json");
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s));

test("states.json: every entry is sourced, dated and adds up; DC is present (QA-05)", () => {
  for (const [st, v] of Object.entries(STATES)) {
    expect(v.source, st).toMatch(/^https:\/\//);
    expect(isDate(v.ntia_updated), `${st} ntia_updated`).toBe(true);
    const sum = Object.values(v.tech || {}).reduce((a, b) => a + b, 0);
    expect(Math.abs(sum - v.locations), `${st} tech split`).toBeLessThanOrEqual(Math.max(5, 0.01 * v.locations));
    if (v.bead_cost_usd != null) expect(v.bead_cost_usd).toBeLessThanOrEqual(v.allocation_usd * 1.001);
    if (v.locations_source) expect(isDate(v.locations_source_date), `${st} locations_source_date`).toBe(true);
  }
  expect(STATES.DC).toBeTruthy();
  expect(STATES.DC.locations).toBeGreaterThan(0);
  expect(STATES.DC.locations_source).toMatch(/^https:\/\//);
});

test("index.json lists exactly the county shards, and every shard item carries a source and date", () => {
  const shards = fs.readdirSync(DIR).filter(f => /^\d{5}\.json$/.test(f)).map(f => f.slice(0, 5)).sort();
  expect([...INDEX.counties].sort()).toEqual(shards);
  expect(isDate(INDEX.asof)).toBe(true);
  for (const s of INDEX.sources) { expect(s.url).toMatch(/^https:\/\//); expect(isDate(s.date)).toBe(true); }
  for (const c of shards) {
    const d = JSON.parse(fs.readFileSync(path.join(DIR, c + ".json"), "utf8"));
    for (const it of d.items) {
      expect(it.source, c).toMatch(/^https:\/\//);
      expect(isDate(it.source_date), c).toBe(true);
    }
  }
});

test("goaFuture.lookup: block and block-group matches come first, then status and deadline", async ({ page }) => {
  // Synthetic shard served in place of the real files; checks the API, not the data.
  const SRC = { source: "https://example.gov/x", source_date: "2026-01-01" };
  const shard = { asof: "2026-01-01", items: [
    { kind: "announced", provider: "C", tech: "fiber", scope: "county", status: "announced", deadline: "2027", n: null, ...SRC },
    { kind: "BEAD", provider: "B", tech: "fiber", scope: "location", status: "awarded", deadline: "2029-06", n: 9, g: { "010890001001999": 9 }, ...SRC },
    { kind: "BEAD", provider: "A", tech: "fixed_wireless", scope: "location", status: "awarded", deadline: "2028-12", n: 7, g: { "010890001001000": 3, "010890001001999": 4 }, ...SRC },
    { kind: "RDOF", provider: "R", tech: "other", scope: "block_group", status: "defaulted", deadline: null, n: 12, g: { "010890001001": 12 }, ...SRC },
  ] };
  await page.route(/\/data\/future\/index\.json$/, r => r.fulfill({ json: { asof: "2026-01-01", sources: [], counties: ["01089"] } }));
  await page.route(/\/data\/future\/\d{5}\.json$/, r => r.fulfill(/01089\.json$/.test(r.request().url()) ? { json: shard } : { contentType: "application/json", body: "null" }));
  await gotoHome(page);
  await page.waitForFunction(() => !!window.goaFuture);
  // block passed as a number loses Alabama's leading zero; lookup must pad it back
  const r = await page.evaluate(() => window.goaFuture.lookup({ block: 10890001001000 }));
  expect(r.asof).toBe("2026-01-01");
  expect(r.items.map(i => [i.provider, i.here, i.locations])).toEqual([
    ["A", true, 3], ["R", true, 12], ["B", false, 9], ["C", false, null]]);
  const none = await page.evaluate(() => window.goaFuture.lookup({ county: "02020" }));
  expect(none.items).toEqual([]);
});

test("DC address gets the statewide BEAD note (QA-05)", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.dc.q);
  const fut = await expectFilled(page, "r-fut");
  await expect(fut).toContainText("Statewide, not your address");
  await expect(fut).toContainText(`District of Columbia's federal BEAD grants will pay to connect ${int(STATES.DC.locations)} homes and businesses`);
});
