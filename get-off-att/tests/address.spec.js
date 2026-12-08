// Hero address search -> every results section, with the real data files behind it.
const { knownBug, test, expect, ADDR, fixture, readJSON, gotoHome, heroSearch, sec, expectFilled, int } = require("./helpers");

const STATES = readJSON("data/future/states.json").states;

// What the page should say, computed in the page from the same data modules it uses
async function expected(page, k) {
  const m = fixture(ADDR[k].file).result.addressMatches[0];
  const block = m.geographies["2020 Census Blocks"][0].GEOID, st = m.addressComponents.state;
  const lat = +m.coordinates.y, lng = +m.coordinates.x;
  return page.evaluate(async ({ block, st, lat, lng }) => {
    const r = await goaFixed.lookup(block);
    const pids = new Map();
    for (const o of r.offers) { const p = pids.get(o.pid) || []; p.push(o.tech); pids.set(o.pid, p); }
    const wired = [...pids.values()].filter(ts => ts.some(t => ["fiber", "cable", "copper"].includes(t))).length;
    const sq = await goaAddr.carriers(st, lat, lng), ms = await goaAddr.measured(st, lat, lng, 1);
    return { block, providers: pids.size, wired, locations: r.locations, sats: r.satellite.length, sq, mTests: ms && ms.m.tests, fTests: ms && ms.f.tests };
  }, { block, st, lat, lng });
}

for (const k of ["huntsville", "dc", "ekalaka", "hartford"]) {
  test(`hero search renders every section with real data: ${k}`, async ({ page, geo }) => {
    await gotoHome(page);
    await heroSearch(page, ADDR[k].q);
    const m = fixture(ADDR[k].file).result.addressMatches[0];
    await expect(page.locator("#results")).toBeVisible();
    await expect(page.locator("#resIn .res-hd h2")).toContainText(new RegExp(m.addressComponents.city, "i"));
    await expect(page.locator("#resIn .res-hd")).toContainText(m.geographies["2020 Census Blocks"][0].GEOID);
    expect(geo.calls).toEqual([ADDR[k].q]);

    const x = await expected(page, k);

    // 1. Home internet: provider cards from data/fixed/{county}.json, prices from data/isp_plans.json
    const net = await expectFilled(page, "r-net");
    await expect(net.locator(".opt.prov")).toHaveCount(x.providers);
    if (x.providers) {
      const wl = x.providers - x.wired;
      await expect(net.locator("h2")).toHaveText("Home internet: " + (
        x.wired ? `${x.wired} wired provider${x.wired === 1 ? "" : "s"} on your block${wl ? `, plus ${wl} wireless` : ""}` : "No wired internet reaches your block"));
      // at least one real price; providers without one say so instead of inventing it
      await expect(net.locator(".opt.prov .opt-top .price").first()).toHaveText(/^\$\d[\d,]*\.\d\d\/mo/);
    } else {
      await expect(net.locator("h2")).toHaveText(/no homes on your census block|No home internet provider/);
    }
    if (x.sats) await expect(net.locator("details.sat summary")).toContainText(`(${x.sats})`);
    if (x.fTests) await expect(net).toContainText(`${int(x.fTests)} speed test`);
    await expect(net.locator(".src")).toContainText("as of 30 Jun 2026");

    // 2. Coming to your area: statewide BEAD totals from data/future/states.json
    const fut = await expectFilled(page, "r-fut");
    const S = STATES[ADDR[k].st];
    if (S) {
      await expect(fut).toContainText("Statewide, not your address");
      await expect(fut).toContainText(`${S.name}'s federal BEAD grants will pay to connect ${int(S.locations)} homes and businesses`);
      await expect(fut.locator(`a[href="${S.source}"]`)).toHaveText("NTIA");
    } else {
      await expect(fut.locator("h2")).toHaveText("Coming to your area: Nothing funded or announced here yet");
    }

    // 3. Phone coverage: the FCC 2 km square from data/fcc/tiles/{ST}.json + measured speeds from data/tiles
    const cov = await expectFilled(page, "r-cov");
    expect(x.sq && x.sq.found).toBeTruthy();
    // The heading gives the verdict; the lead and a real table give each carrier's figures (UX-07, UX-20)
    await expect(cov.locator("h2")).toHaveText(/^Phone coverage at your address: .*coverage/);
    await expect(cov.locator(".lead")).toContainText(`AT&T claims 4G or 5G signal outdoors on ${x.sq.att[0]}% of it`);
    for (const [name, key] of [["AT&T", "att"], ["Verizon", "vz"], ["T-Mobile", "tm"]]) {
      const row = cov.locator(".cov-grid table").first().getByRole("row", { name: new RegExp(`^${name}`) });
      await expect(row.getByRole("cell").nth(0)).toHaveText(`${x.sq[key][0]}%`);
      await expect(row.getByRole("cell").nth(1)).toHaveText(`${x.sq[key][1]}%`);
    }
    if (x.mTests) await expect(cov).toContainText(`Average of ${int(x.mTests)} test`);
    else await expect(cov).toContainText("No mobile speed tests recorded within 3 km");

    // 4. Phone plans: no bill yet, so the section offers to add one
    await expect(sec(page, "r-plans").locator("#addBill")).toBeVisible();
    // donate.json has no payment links, so no donate prompt
    await expect(page.locator("#donateLine")).toBeHidden();
    // map pinned and its county selected
    await expect(page.locator("#cmapPanel")).toContainText("Your address is in");
  });
}

test("Ekalaka: coverage copy does not call T-Mobile 'about the same' when it claims 0%", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.ekalaka.q);
  const cov = await expectFilled(page, "r-cov");
  await expect(cov.locator(".lead")).not.toContainText("Verizon and T-Mobile claim about the same");
  await expect(cov.locator("h2")).not.toContainText("All three networks claim about the same");
});

test("DC gets statewide BEAD info like every state", async ({ page }) => {
  // QA-05 fixed: DC is in data/future/states.json. Its location count cites its own source (IR-1).
  await gotoHome(page);
  await heroSearch(page, ADDR.dc.q);
  const fut = await expectFilled(page, "r-fut");
  await expect(fut).toContainText("Statewide, not your address");
  const dc = readJSON("data/future/states.json").states.DC;
  // Nothing planned at the address: the section is collapsed (UX-18), so open it first
  if (await fut.locator("details.fut-empty").count()) await fut.locator("details.fut-empty > summary").click();
  await expect(fut.getByRole("link", { name: "source", exact: true })).toHaveAttribute("href", dc.locations_source);
});

test("no-match address offers ZIP-only and opens the wizard at the first unanswered step (QA-01)", async ({ page, geo }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.nomatch.q);
  const msg = page.locator("#h-msg");
  await expect(msg).toContainText("The Census Bureau couldn't match that address");
  await expect(page.locator("#results")).toBeHidden();
  await msg.getByRole("button", { name: "Use ZIP 35805 only" }).click();
  await expect(page.locator("#wiz")).toBeVisible();
  await expect(page.locator(".wiz-step.on .q")).toHaveText("What's your monthly AT&T phone plan cost?");
  await expect(page.locator("#w-zip")).toHaveValue("35805");
  await expect(page.locator("#w-st")).toHaveValue("AL");
  await expect(page.locator("#cmapPanel")).toContainText("ZIP 35805 is in");
  expect(geo.calls).toHaveLength(1);
});

test("geocoder unreachable shows a retry message and re-enables the button", async ({ page, geo, allowErrors }) => {
  allowErrors.push(/ERR_CONNECTION_REFUSED/);
  geo.mode = "fail";
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expect(page.locator("#h-msg")).toContainText("The Census address service didn't answer");
  await expect(page.locator("#h-go")).toBeEnabled();
  await expect(page.locator("#h-go")).toHaveText("Show my options");
  await expect(page.locator("#results")).toBeHidden();
  // recovers once the service answers
  geo.mode = "replay";
  await page.locator("#h-go").click();
  await expectFilled(page, "r-net");
});

test("geocoder timeout (20 s) shows a retry message and ignores a late reply", async ({ page, geo }) => {
  geo.mode = "hang";
  await page.clock.install();
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  await expect(page.locator("#h-go")).toHaveText("Looking up…");
  await expect(page.locator("#h-go")).toBeDisabled();
  await page.clock.fastForward(20_500);
  await expect(page.locator("#h-msg")).toContainText("The Census address service didn't answer");
  await expect(page.locator("#h-go")).toBeEnabled();
  // The JSONP runs in the sandboxed geo.html bridge (SEC-03): no callback globals in the page itself
  const late = await page.evaluate(() => Object.keys(window).filter(k => /^goaGeo/.test(k)));
  expect(late).toEqual([]);
  await expect(page.locator("#results")).toBeHidden();
});

test("empty hero submit asks for an address; a bare ZIP points at the map", async ({ page, geo }) => {
  await gotoHome(page);
  await page.locator("#h-go").click();
  await expect(page.locator("#h-msg .err")).toHaveText("Enter your street address, city and state.");
  await expect(page.locator("#h-addr")).toBeFocused();
  await heroSearch(page, "35805");
  await expect(page.locator("#h-msg")).toContainText("That's a ZIP");
  await expect(page.locator("#cmapPanel")).toContainText("Madison County, AL");
  expect(geo.calls).toEqual([]);
});

test("several matches: picker lists them and the chosen one renders", async ({ page, geo }) => {
  const a = fixture(ADDR.huntsville.file), b = fixture(ADDR.hartford.file);
  geo.override = { result: { addressMatches: [...a.result.addressMatches, ...b.result.addressMatches] } };
  await gotoHome(page);
  await heroSearch(page, "550 Main St, Springfield, IL");
  const picks = page.locator("#h-msg .pick");
  await expect(picks).toHaveCount(2);
  await expect(picks.first()).toBeFocused();
  await expect(picks.nth(1)).toHaveText("550 Main St, Hartford, CT 06103");
  await picks.nth(1).click();
  await expect(page.locator("#resIn .res-hd h2")).toHaveText("550 Main St, Hartford, CT 06103");
  await expectFilled(page, "r-cov");
});

test("results buttons: exit plan, another address, change answers", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.hartford.q);
  await expectFilled(page, "r-net");
  await page.locator("#fo").click();
  await expect(page.locator("#exit")).toBeVisible();
  await page.locator("#copy").click();
  await expect(page.locator("#copyMsg")).toHaveText(/Copied\.|Select the text and copy it\./);
  await page.locator("#newAddr").click();
  await expect(page.locator("#h-addr")).toBeFocused();
  await page.locator("#addBill").click();
  await expect(page.locator("#wiz")).toBeVisible();
  await expect(page.locator(".wiz-step.on .q")).toHaveText("What's your monthly AT&T phone plan cost?"); // UX-03: starts at the first missing answer
});

test("plan line never prints a dash for an unknown speed (Ekalaka, Verizon 5G Home)", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.ekalaka.q);
  const net = await expectFilled(page, "r-net");
  await expect(net).not.toContainText("): –,");
});

test("hero bare ZIP the map doesn't know doesn't promise a county", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, "20500");
  await expect(page.locator("#cmapStatus")).toHaveText("ZIP 20500 not found.");
  await expect(page.locator("#h-msg")).not.toContainText("Showing your county on the map");
});
