// Apartments and units in every address entry: split fields with autofill tokens, USPS Publication 28
// designators taken out before geocoding (the unit is never sent anywhere), and old saved addresses converted.
const { test, expect, ADDR, fixture, gotoHome, heroSearch, expectFilled } = require("./helpers");

// [typed or pasted, street, unit, city, state, ZIP]
const CASES = [
  // units in every common form
  ["123 Main St Apt 4B, Huntsville, AL 35805", "123 Main St", "Apt 4B", "Huntsville", "AL", "35805"],
  ["123 Main St Apt. 4B, Huntsville, AL 35805", "123 Main St", "Apt. 4B", "Huntsville", "AL", "35805"],
  ["123 Main St Apartment 12, Huntsville, AL 35805", "123 Main St", "Apartment 12", "Huntsville", "AL", "35805"],
  ["123 Main St #12, Huntsville, AL 35805", "123 Main St", "#12", "Huntsville", "AL", "35805"],
  ["123 Main St # 12, Huntsville, AL 35805", "123 Main St", "# 12", "Huntsville", "AL", "35805"],
  ["123 Main St Apt #4B, Huntsville, AL 35805", "123 Main St", "Apt #4B", "Huntsville", "AL", "35805"],
  ["123 Main St Apt#4B, Huntsville, AL 35805", "123 Main St", "Apt #4B", "Huntsville", "AL", "35805"],
  ["500 E 5th St, Unit 3-C, New York, NY 10009", "500 E 5th St", "Unit 3-C", "New York", "NY", "10009"],
  ["200 Congress Ave Ste 200, Austin, TX 78701", "200 Congress Ave", "Ste 200", "Austin", "TX", "78701"],
  ["200 Congress Ave Suite 200A, Austin, TX 78701-1234", "200 Congress Ave", "Suite 200A", "Austin", "TX", "78701"],
  ["123 Main St, 4B, Huntsville, AL 35805", "123 Main St", "4B", "Huntsville", "AL", "35805"],
  ["123 Main St, Apt 4B, Huntsville, AL 35805", "123 Main St", "Apt 4B", "Huntsville", "AL", "35805"],
  ["123 Main St 4B, Huntsville, AL 35805", "123 Main St", "4B", "Huntsville", "AL", "35805"],
  ["10 Main St Bldg 5 Apt 2, Boston, MA 02108", "10 Main St", "Bldg 5 Apt 2", "Boston", "MA", "02108"],
  ["10 Main St 2nd Floor, Boston, MA 02108", "10 Main St", "2nd Floor", "Boston", "MA", "02108"],
  ["10 Main St Fl 3, Boston, MA 02108", "10 Main St", "Fl 3", "Boston", "MA", "02108"],
  ["10 Main St Rm 101, Boston, MA 02108", "10 Main St", "Rm 101", "Boston", "MA", "02108"],
  ["10 Main St Rear, Boston, MA 02108", "10 Main St", "Rear", "Boston", "MA", "02108"],
  ["10 Main St Bsmt, Boston, MA 02108", "10 Main St", "Bsmt", "Boston", "MA", "02108"],
  ["10 Main St PH 2, Boston, MA 02108", "10 Main St", "PH 2", "Boston", "MA", "02108"],
  ["10 Main St Upper, Boston, MA 02108", "10 Main St", "Upper", "Boston", "MA", "02108"],
  ["4500 Hwy 90 Lot 12, Pace, FL 32571", "4500 Hwy 90", "Lot 12", "Pace", "FL", "32571"],
  ["88 Oak Ln Trlr 7, Ekalaka, MT 59324", "88 Oak Ln", "Trlr 7", "Ekalaka", "MT", "59324"],
  ["1 Marina Way Slip 14, Sausalito, CA 94965", "1 Marina Way", "Slip 14", "Sausalito", "CA", "94965"],
  ["77 Park Pl Spc 9, Mesa, AZ 85201", "77 Park Pl", "Spc 9", "Mesa", "AZ", "85201"],
  ["123 Main St Apt 4B Huntsville AL 35805", "123 Main St", "Apt 4B", "Huntsville", "AL", "35805"],
  ["123 main st apt 4b, huntsville, al 35805", "123 main st", "apt 4b", "huntsville", "AL", "35805"],
  ["123 Main St\nApt 4B\nHuntsville, AL 35805", "123 Main St", "Apt 4B", "Huntsville", "AL", "35805"],
  // street names that contain designator words: never cut
  ["100 Rear Admiral Dr, Annapolis, MD 21402", "100 Rear Admiral Dr", "", "Annapolis", "MD", "21402"],
  ["12 Pier Ave, Santa Monica, CA 90405", "12 Pier Ave", "", "Santa Monica", "CA", "90405"],
  ["12 Pier Ave #3, Santa Monica, CA 90405", "12 Pier Ave", "#3", "Santa Monica", "CA", "90405"],
  ["45 Lot Rd, Wells, ME 04090", "45 Lot Rd", "", "Wells", "ME", "04090"],
  ["1 Duval St, Key West, FL 33040", "1 Duval St", "", "Key West", "FL", "33040"],
  ["1 Duval St Key West FL 33040", "1 Duval St", "", "Key West", "FL", "33040"],
  ["300 Key West Ave, Rockville, MD 20850", "300 Key West Ave", "", "Rockville", "MD", "20850"],
  ["25 Front St, Brooklyn, NY 11201", "25 Front St", "", "Brooklyn", "NY", "11201"],
  ["9 Suite Rd, Dover, DE 19901", "9 Suite Rd", "", "Dover", "DE", "19901"],
  ["400 Upper Pier Rd, Lake Placid, NY 12946", "400 Upper Pier Rd", "", "Lake Placid", "NY", "12946"],
  ["15 Unit Ave, Akron, OH 44301", "15 Unit Ave", "", "Akron", "OH", "44301"],
  ["5 Side St, Fairfield, CT 06824", "5 Side St", "", "Fairfield", "CT", "06824"],
  ["700 Office Park Dr, Birmingham, AL 35223", "700 Office Park Dr", "", "Birmingham", "AL", "35223"],
  ["12 Slip Ln, Annapolis, MD 21401", "12 Slip Ln", "", "Annapolis", "MD", "21401"],
  ["88 Stop 13 Rd, Kokomo, IN 46901", "88 Stop 13 Rd", "", "Kokomo", "IN", "46901"],
  // route numbers, rural routes, PO boxes, grid and hyphenated house numbers
  ["123 County Road #4, Abilene, TX 79601", "123 County Road #4", "", "Abilene", "TX", "79601"],
  ["1234 County Road 45, Abilene, TX 79601", "1234 County Road 45", "", "Abilene", "TX", "79601"],
  ["1234 US Hwy 72 W, Athens, AL 35611", "1234 US Hwy 72 W", "", "Athens", "AL", "35611"],
  ["1234 US Hwy 72 W Lot 5 Athens AL 35611", "1234 US Hwy 72 W", "Lot 5", "Athens", "AL", "35611"],
  ["RR 2 Box 152, Ekalaka, MT 59324", "RR 2 Box 152", "", "Ekalaka", "MT", "59324"],
  ["HC 68 Box 25A, Sebring, FL 33870", "HC 68 Box 25A", "", "Sebring", "FL", "33870"],
  ["PO Box 1234, Huntsville, AL 35805", "PO Box 1234", "", "Huntsville", "AL", "35805"],
  ["W156N9370 Bancroft Dr, Menomonee Falls, WI 53051", "W156N9370 Bancroft Dr", "", "Menomonee Falls", "WI", "53051"],
  ["123-45 67th Ave, Flushing, NY 11375", "123-45 67th Ave", "", "Flushing", "NY", "11375"],
  ["123 N 400 W, Salt Lake City, UT 84103", "123 N 400 W", "", "Salt Lake City", "UT", "84103"],
  ["1234 W 500 S #3, Salt Lake City, UT 84104", "1234 W 500 S", "#3", "Salt Lake City", "UT", "84104"],
  // directionals
  ["4800 Bradford Dr NW, Huntsville, AL 35805", "4800 Bradford Dr NW", "", "Huntsville", "AL", "35805"],
  ["4800 Bradford Dr NW Apt 7, Huntsville, AL 35805", "4800 Bradford Dr NW", "Apt 7", "Huntsville", "AL", "35805"],
  ["1600 Pennsylvania Ave NW, Washington, D.C. 20500", "1600 Pennsylvania Ave NW", "", "Washington", "DC", "20500"],
  ["50 N Main St Unit A, Logan, UT 84321", "50 N Main St", "Unit A", "Logan", "UT", "84321"],
  ["4800 Bradford Dr NW, 35805", "4800 Bradford Dr NW", "", "", "", "35805"],
  ["4800 Bradford Dr NW Huntsville AL", "4800 Bradford Dr NW", "", "Huntsville", "AL", ""],
  // Puerto Rico: the urbanization stays with the street; "#45" with no house number in front is left alone
  ["URB Las Gladiolas, 150 Calle A, San Juan, PR 00926", "URB Las Gladiolas, 150 Calle A", "", "San Juan", "PR", "00926"],
  ["150 Calle A Apt 2, San Juan, PR 00926", "150 Calle A", "Apt 2", "San Juan", "PR", "00926"],
  ["Calle Luna #45, Ponce, Puerto Rico 00730", "Calle Luna #45", "", "Ponce", "PR", "00730"],
  // states and cities without commas or ZIPs
  ["123 Oak Ct", "123 Oak Ct", "", "", "", ""],
  ["550 Main St, Hartford CT", "550 Main St", "", "Hartford", "CT", ""],
  ["550 Main St, Seattle, Washington", "550 Main St", "", "Seattle", "WA", ""],
  ["1600 Pennsylvania Ave, Washington", "1600 Pennsylvania Ave", "", "Washington", "", ""],
];

const huntsville = fixture(ADDR.huntsville.file).result.addressMatches[0];
const savedGeo = (extra = {}) => ({ address: "4800 Bradford Blvd NW, Huntsville, AL 35805", block: huntsville.geographies["2020 Census Blocks"][0].GEOID,
  county: "01089", st: "AL", zip: "35805", lat: +huntsville.coordinates.y, lng: +huntsville.coordinates.x, countyName: "Madison County", ...extra });
// Every request the page and its geocoder frame make, to prove the unit goes nowhere
const record = page => { const urls = []; page.on("request", r => urls.push(decodeURIComponent(r.url()))); return urls; };
const paste = (page, sel, text) => page.locator(sel).evaluate((el, t) => {
  el.focus(); const dt = new DataTransfer(); dt.setData("text/plain", t);
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
}, text);
const fields = (page, p) => page.evaluate(p => ["addr", "unit", "city", "st", "zip"].map(k => document.getElementById(`${p}-${k}`).value), p);

test(`unit table: ${CASES.length} tricky addresses split into street, unit, city, state and ZIP`, async ({ page }) => {
  expect(CASES.length).toBeGreaterThanOrEqual(40);
  await page.goto("index.html");
  const got = await page.evaluate(cases => cases.map(([q]) => {
    const p = goaAddr.parse(q);
    return { fields: [p.line1, p.line2, p.city, p.st, p.zip], sent: goaAddr.clean(q) };
  }), CASES);
  CASES.forEach(([q, ...want], k) => {
    expect.soft(got[k].fields, q).toEqual(want);
    // what the geocoder would get: the building only, never the unit
    if (want[1]) expect.soft(got[k].sent.toLowerCase(), q).not.toContain(want[1].toLowerCase());
    expect.soft(got[k].sent, q).toBe([want[0], want[2], [want[3], want[4]].filter(Boolean).join(" ")].filter(Boolean).join(", "));
  });
});

test("both address forms use the standard autofill tokens, and the state lists include DC and Puerto Rico", async ({ page }) => {
  await gotoHome(page);
  const TOKENS = { addr: "address-line1", unit: "address-line2", city: "address-level2", st: "address-level1", zip: "postal-code" };
  for (const p of ["h", "w"]) {
    for (const [k, tok] of Object.entries(TOKENS)) {
      const el = page.locator(`#${p}-${k}`);
      await expect(el).toHaveAttribute("autocomplete", tok);
      // every field has a visible label tied to it
      expect(await page.locator(`label[for="${p}-${k}"]`).count()).toBe(1);
    }
    await expect(page.locator(`label[for="${p}-unit"]`)).toHaveText("Apt, suite, unit (optional)");
    const opts = await page.locator(`#${p}-st option`).evaluateAll(os => os.map(o => o.value).filter(Boolean));
    expect(opts).toHaveLength(52);
    expect(opts).toEqual(expect.arrayContaining(["DC", "PR", "AL", "WY"]));
  }
  await expect(page.locator("#h-zip")).toHaveAttribute("inputmode", "numeric");
});

test("pasting a whole one-line address into the street box fills every field", async ({ page, geo }) => {
  await gotoHome(page);
  await paste(page, "#h-addr", "123 Main St Apt 4B, Huntsville, AL 35805");
  expect(await fields(page, "h")).toEqual(["123 Main St", "Apt 4B", "Huntsville", "AL", "35805"]);
  // a multi-line paste (from a letter or an email) works too
  await page.locator("#h-addr").fill("");
  await paste(page, "#h-addr", "500 E 5th St\nUnit 3-C\nNew York, NY 10009");
  expect(await fields(page, "h")).toEqual(["500 E 5th St", "Unit 3-C", "New York", "NY", "10009"]);
  // a plain street pastes as typed
  await page.locator("#h-addr").fill("");
  await paste(page, "#h-addr", "100 Rear Admiral Dr");
  expect(await page.locator("#h-addr").inputValue()).toBe(""); // left to the browser's own paste
  expect(geo.calls).toEqual([]);
});

test("hero: a typed one-line address with a unit is split, geocoded without the unit, and the result names the building", async ({ page, geo }) => {
  const urls = record(page);
  await gotoHome(page);
  await heroSearch(page, "4800 Bradford Dr NW Apt 7, Huntsville, AL 35805");
  await expectFilled(page, "r-net");
  expect(geo.calls).toEqual([ADDR.huntsville.q]);
  expect(urls.filter(u => /apt|\b7,/i.test(u.replace(/^https?:\/\/[^/]+/, "")))).toEqual([]);
  expect(await fields(page, "h")).toEqual(["4800 Bradford Blvd NW", "Apt 7", "Huntsville", "AL", "35805"]);
  await expect(page.locator("#res-h")).toHaveText("4800 Bradford Blvd NW, Huntsville, AL 35805");
  await expect(page.locator("#res-unit")).toHaveText("Results are for your building at 4800 Bradford Blvd NW, Huntsville, AL 35805. " +
    "Everything below is looked up by census block or map square, not by unit, so your unit (Apt 7) doesn't change it. It wasn't sent anywhere.");
  // no "Did you mean" for an address that only differs by its unit
  await expect(page.locator("#h-msg")).toBeEmpty();
});

test("hero: separate fields (every unit form) send the same clean line, and changing only the unit needs no new lookup", async ({ page, geo }) => {
  await gotoHome(page);
  await page.locator("#h-addr").fill("4800 Bradford Dr NW");
  await page.locator("#h-unit").fill("#12");
  await page.locator("#h-city").fill("Huntsville");
  await page.locator("#h-st").selectOption("AL");
  await page.locator("#h-zip").fill("35805");
  await page.locator("#h-go").click();
  await expectFilled(page, "r-net");
  expect(geo.calls).toEqual([ADDR.huntsville.q]);
  await expect(page.locator("#res-unit")).toContainText("your unit (#12)");
  await page.locator("#h-unit").fill("Unit 3-C");
  await page.locator("#h-go").click();
  await expect(page.locator("#res-unit")).toContainText("your unit (Unit 3-C)");
  await page.locator("#h-unit").fill("");
  await page.locator("#h-go").click();
  await expect(page.locator("#res-unit")).toHaveCount(0);
  expect(geo.calls).toHaveLength(1);
});

test("hero: a street with no city, state or ZIP asks for them before calling the geocoder", async ({ page, geo }) => {
  await gotoHome(page);
  await heroSearch(page, "4800 Bradford Dr NW Apt 7");
  await expect(page.locator("#h-msg .err")).toHaveText("Add your city and state, or your ZIP.");
  await expect(page.locator("#h-city")).toBeFocused();
  await expect(page.locator("#h-city")).toHaveAttribute("aria-invalid", "true");
  expect(await fields(page, "h")).toEqual(["4800 Bradford Dr NW", "Apt 7", "", "", ""]);
  expect(geo.calls).toEqual([]);
  // the ZIP alone is enough to ask (the recorded replies have no match for this exact line)
  await page.locator("#h-zip").fill("35805");
  await page.locator("#h-go").click();
  await expect(page.locator("#h-msg")).toContainText("couldn't match");
  expect(geo.calls).toEqual(["4800 Bradford Dr NW, 35805"]);
});

test("the estimator's ZIP fills the street form's ZIP", async ({ page }) => {
  await gotoHome(page);
  await page.locator("#e-zip").fill("35805");
  await expect(page.locator("#h-zip")).toHaveValue("35805");
  // a ZIP the visitor typed in the street form wins
  await page.locator("#h-zip").fill("06103");
  await page.locator("#e-zip").fill("59324");
  await expect(page.locator("#h-zip")).toHaveValue("06103");
});

test("wizard: address with a unit is geocoded without it and both forms keep the unit", async ({ page, geo }) => {
  const urls = record(page);
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("185");
  await page.locator("#wn").click(); await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-addr").fill("550 Main St, Ste 200, Hartford, CT 06103");
  await page.locator("#wn").click();
  await expect(page.locator(".wiz-step.on .q")).toHaveText("How's your AT&T signal?");
  expect(geo.calls).toEqual([ADDR.hartford.q]);
  expect(await fields(page, "w")).toEqual(["550 Main St", "Ste 200", "Hartford", "CT", "06103"]);
  await page.locator("#wn").click();
  await expectFilled(page, "r-cov");
  await expect(page.locator("#res-unit")).toContainText("your unit (Ste 200)");
  expect(await page.locator("#h-unit").inputValue()).toBe("Ste 200");
  expect(urls.filter(u => /ste 200|ste\+200|ste%20200/i.test(u))).toEqual([]);
});

test("wizard: a street without city, state or ZIP is flagged on the City field", async ({ page, geo }) => {
  await gotoHome(page, { keepWizard: true });
  await page.locator("#wn").click();
  await page.locator("#w-bill").fill("185");
  await page.locator("#wn").click(); await page.locator("#wn").click(); await page.locator("#wn").click();
  await page.locator("#w-addr").fill("550 Main St");
  await page.locator("#wn").click();
  await expect(page.locator("#werr")).toHaveText("Add your city and state, or your ZIP.");
  await expect(page.locator("#w-city")).toBeFocused();
  expect(geo.calls).toEqual([]);
});

test("old saved address (one line, no unit) loads into the split fields and still renders", async ({ page, geo }) => {
  await page.goto("index.html");
  await page.evaluate(g => localStorage.setItem("goa", JSON.stringify({ sv: "w", bill: 180, lines: 2, owe: 0, mine: "ok", bund: false, rem: true, st: "AL", z: "35805", geo: g })), savedGeo());
  await page.reload();
  await expectFilled(page, "r-net");
  expect(await fields(page, "h")).toEqual(["4800 Bradford Blvd NW", "", "Huntsville", "AL", "35805"]);
  expect(await fields(page, "w")).toEqual(["4800 Bradford Blvd NW", "", "Huntsville", "AL", "35805"]);
  await expect(page.locator("#res-unit")).toHaveCount(0);
  // the same address again is recognised: no new lookup
  await page.locator("#h-go").click();
  await expectFilled(page, "r-net");
  expect(geo.calls).toEqual([]);
});

test("saved address with a unit (Remember) round-trips; unticked, the unit is never stored", async ({ page }) => {
  await page.goto("index.html");
  await page.evaluate(g => localStorage.setItem("goa", JSON.stringify({ sv: "w", bill: 180, lines: 2, owe: 0, mine: "ok", bund: false, rem: true, st: "AL", z: "35805", geo: g })),
    savedGeo({ unit: "Apt 7<script>" }));
  await page.reload();
  await expectFilled(page, "r-net");
  await expect(page.locator("#h-unit")).toHaveValue("Apt 7script");
  await expect(page.locator("#res-unit")).toContainText("your unit (Apt 7script)");
  // a new lookup with Remember on stores the unit with the address
  await page.locator("#h-unit").fill("Apt 9");
  await page.locator("#h-go").click();
  await expect(page.locator("#res-unit")).toContainText("your unit (Apt 9)");
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("goa"))).geo.unit).toBe("Apt 9");
  // unticking Remember erases it with the rest of the address
  await page.locator("#h-rem").uncheck();
  await page.locator("#h-go").click();
  await expect(page.locator("#res-unit")).toContainText("your unit (Apt 9)");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/Apt 9|Bradford/);
});

test("goaAddr.geocode strips a unit itself, whatever the caller passes", async ({ page, geo }) => {
  await gotoHome(page);
  await page.evaluate(async () => {
    await goaAddr.geocode("4800 Bradford Dr NW Apt 7, Huntsville, AL 35805");
    await goaAddr.geocode({ line1: "550 Main St #4", line2: "Suite 9", city: "Hartford", st: "CT", zip: "06103" });
  });
  expect(geo.calls).toEqual([ADDR.huntsville.q, ADDR.hartford.q]);
});

test("390 px: street full width, Apt beside ZIP and City beside State, no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoHome(page);
  const box = id => page.locator(`#${id}`).boundingBox();
  const [street, unit, zip, city, st] = await Promise.all(["h-addr", "h-unit", "h-zip", "h-city", "h-st"].map(box));
  expect(Math.abs(unit.y - zip.y)).toBeLessThan(2);
  expect(Math.abs(city.y - st.y)).toBeLessThan(2);
  expect(zip.x).toBeGreaterThan(unit.x + unit.width);
  expect(city.y).toBeGreaterThan(unit.y + unit.height);
  expect(street.width).toBeGreaterThan(unit.width + zip.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
