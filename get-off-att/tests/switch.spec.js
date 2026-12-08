// switch.html ("Your switch plan") and the education layer on why.html.
// Calculator expectations are the worked examples in docs/research/contest/P2-3-lockin.md section 2,
// recomputed here from the data files rather than copied.
const { test, expect, readJSON } = require("./helpers");

const PLANS = readJSON("data/plans.json"), TAXES = readJSON("data/taxes.json");
const c2 = n => Math.round(n * 100) / 100;
const usd = n => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plan = (c, p) => PLANS.plans.concat(PLANS.att).find(x => x.c === c && x.p === p);
const otd = (x, n) => c2(x.tax ? x.t[n - 1] : (x.t[n - 1] + x.fee * n) * (1 + TAXES.avg / 100));

async function open(page, q = "") {
  await page.goto("switch.html" + q);
  await expect(page.locator("#form")).toBeVisible();
  await expect(page.locator("#checkList li").first()).toBeVisible();
}
async function addPhone(page, B, n, C) {
  await page.locator("#addPhone").click();
  const row = page.locator("#phoneRows .phone").last();
  await row.locator(".pb").fill(String(B));
  await row.locator(".pn").fill(String(n));
  if (C) await row.locator(".pc").fill(String(C));
}

test.describe("calculator math", () => {
  test("P2-3 example 1: single line, $0 iPhone at month 10, Visible", async ({ page }) => {
    await open(page);
    const r = await page.evaluate(() => goaSwitch.calc({ A: 122.36, lines: 1, phones: [{ B: 794.44, n: 26, C: 30.56, k: 26 }], options: [{ id: "v", R: 25, one: 0, prog: null }] }));
    expect(r.T).toBe(38);
    expect(r.opts[0].now).toBe(1744.44);                    // 38 × 25 + 794.44
    // wait for the last credit (P2-3 prints $3,481.36; the formula gives 26 × 30.56 = 794.56 of credits, so $3,481.24)
    expect(r.opts[0].cost[26]).toBe(c2(26 * 122.36 + 12 * 25 + 794.44 - 26 * 30.56));
    expect(r.opts[0].marginal).toBe(66.8);                  // (122.36 − 25) − 30.56
    expect(r.wait).toBe(0);
    expect(r.stay).toBe(c2(38 * 122.36 + 794.44 - 26 * 30.56));
    expect(r.forfeit).toBe(c2(26 * 30.56));
  });

  test("P2-3 example 3: paid-off phone; and a credit bigger than the saving says wait", async ({ page }) => {
    await open(page);
    const r = await page.evaluate(() => goaSwitch.calc({ A: 96.59, lines: 1, phones: [], options: [{ id: "v", R: 25, prog: null }] }));
    expect(r.opts[0].now).toBe(300);
    expect(r.stay).toBe(1159.08);
    expect(r.opts[0].marginal).toBe(71.59);
    const w = await page.evaluate(() => goaSwitch.calc({ A: 50, lines: 1, phones: [{ B: 794.44, n: 26, C: 30.56, k: 26 }], options: [{ id: "v", R: 25, prog: null }] }));
    expect(w.wait).toBe(26);
    expect(w.saveVsWait).toBe(c2(26 * (30.56 - 25)));
  });

  test("payback caps from switching.json: T-Mobile $800 a line, 4 lines, 3 payments; Spectrum $500 a line, 2 to 5 lines", async ({ page }) => {
    await open(page);
    const r = await page.evaluate(() => {
      const g = goaSwitch.programs(), by = b => g.find(x => x.brand === b);
      const t = by("T-Mobile"), sp = by("Spectrum Mobile");
      const tmo = { perLine: t.per_line_max, lineCap: t.max_lines, minPayments: 3 };
      const spec = { perLine: sp.per_line_max, lineCap: sp.max_lines, minLines: sp.min_lines, accountMax: sp.per_account_max };
      const five = Array.from({ length: 5 }, () => ({ B: 900, n: 20, C: 0, k: 0 }));
      return {
        tmo5: goaSwitch.payback(tmo, five, 0, 5),
        spec5: goaSwitch.payback(spec, five, 0, 5),
        spec1: goaSwitch.payback(spec, five.slice(0, 1), 0, 1),
        // 1 payment made (35 left): not eligible now, eligible two months later at a lower balance
        new0: goaSwitch.payback(tmo, [{ B: 1050, n: 35, C: 0, k: 0 }], 0, 1),
        new2: goaSwitch.payback(tmo, [{ B: 1050, n: 35, C: 0, k: 0 }], 2, 1),
        small: goaSwitch.payback(tmo, [{ B: 465, n: 18, C: 0, k: 0 }], 0, 1),
        verizon: by("Verizon").per_line_max,
      };
    });
    expect(r.tmo5).toBe(3200);
    expect(r.spec5).toBe(2500);
    expect(r.spec1).toBe(0);
    expect(r.new0).toBe(0);
    expect(r.new2).toBe(800);
    expect(r.small).toBe(465);
    expect(r.verizon ?? 0).toBe(0); // no confirmed Verizon payoff: never counted
  });

  test("trials and fiber prices come from the data; port-in trials are not offered as tests", async ({ page }) => {
    await open(page);
    const sw = readJSON("data/switching.json");
    const tests = sw.tests.filter(t => /trial/i.test(t.offer) && t.requires_port_in === false).map(t => t.brand).sort();
    expect((await page.evaluate(() => goaSwitch.trials().map(t => t.brand))).sort()).toEqual(tests);
    expect(tests).not.toContain("US Mobile");
    const att = Object.values(readJSON("data/isp_plans.json").providers).find(p => p.name === "AT&T");
    const f300 = att.plans.find(p => p.name === "Fiber 300");
    expect(await page.evaluate(() => goaSwitch.FIBER.tiers["300"])).toMatchObject({ alone: f300.price_after, bundled: null });
    const f5 = att.plans.find(p => p.down === 5000);
    expect(await page.evaluate(() => goaSwitch.FIBER.tiers["5G"])).toMatchObject({ alone: f5.price_after, bundled: f5.price_after - f5.wireless_discount });
  });

  test("the page shows example 1 from typed answers, with sources inline", async ({ page }) => {
    await open(page);
    await page.locator("#bill").fill("122.36");
    await addPhone(page, 794.44, 26, 30.56);
    const v = page.locator("#verdict");
    await expect(v).toContainText("Leave now.");
    await expect(v).toContainText(/Each month you wait costs you about \$\d/);
    const cheap = PLANS.plans.filter(p => !p.bund && p.t[0] != null).map(p => ({ p, m: otd(p, 1) })).sort((a, b) => a.m - b.m)[0];
    expect(cheap.m).toBe(25);
    // the cheapest plan's row: leave now = 38 × 25 + 794.44; the pick may be a cheaper-overall payback plan
    await expect(page.locator(".calc-t tbody tr").first()).toContainText(usd(38 * 25 + 794.44));
    await expect(page.locator("#calcOut a.chip[href^='https://']").first()).toBeAttached();
    // T-Mobile pays back the whole balance (under the cap)
    await expect(page.locator("#calcOut")).toContainText("T-Mobile pays back $794.44");
    await expect(page.locator("body")).not.toContainText(/undefined|NaN/);
  });

  test("a promo credit bigger than the saving gives a 'wait' verdict with a month", async ({ page }) => {
    await open(page);
    await page.locator("#bill").fill("50");
    await addPhone(page, 794.44, 26, 30.56);
    await expect(page.locator("#verdict")).toContainText(/Wait \d+ months?\. Then go\./);
    await expect(page.locator(".calc-t tbody tr").first()).toContainText("wait 26 mo");
    await expect(page.locator("#checkList")).toContainText("Don't pay off early while you wait");
  });

  test("with no bill, AT&T's price comes from the plan picked and the state's tax", async ({ page }) => {
    await open(page);
    await page.locator("#plan").selectOption("Unlimited Extra 2.0");
    const A = otd(plan("AT&T", "Unlimited Extra 2.0"), 1);
    expect(A).toBe(96.59);
    await expect(page.locator(".calc-t tr.stay")).toContainText(usd(A));
    await page.locator("#st").selectOption("IL");
    const il = c2((70 + 4.99) * (1 + TAXES.rates.IL / 100));
    await expect(page.locator(".calc-t tr.stay")).toContainText(usd(il));
  });
});

test("query params from the home page prefill the questions", async ({ page }) => {
  await open(page, "?lines=2&owe=600&svc=b&bill=185");
  await expect(page.locator("#fromHome")).toBeVisible();
  await expect(page.locator("#lines")).toHaveValue("2");
  await expect(page.locator("input[name=svc][value=b]")).toBeChecked();
  await expect(page.locator("#bill")).toHaveValue("185");
  await expect(page.locator("#phoneRows .pb")).toHaveValue("600");
  await expect(page.locator("#split")).toContainText("Keep AT&T Fiber 300 on its own");
});

test("split bundle: unknown discount is named, not guessed; the 5 Gig bundle can win", async ({ page }) => {
  await open(page, "?svc=b&lines=1&bill=60");
  // 300: no published wireless discount. stay: 60 + 50 = 110; split: 50 + 25 = 75
  await expect(page.locator("#split")).toContainText("save about $35.00 a month, unless the wireless discount");
  await page.locator("#bill").fill("30");
  await page.locator("#tier").selectOption("5G");
  // stay: 30 + 100 = 130; split: 125 + 25 = 150
  await expect(page.locator("#split")).toContainText("Your bundle wins. Keep it.");
});

test.describe("checklist", () => {
  test("order: bill saved first, PIN then port, nothing cancelled before the port", async ({ page }) => {
    await open(page, "?svc=b&lines=2&owe=600");
    const ids = await page.locator("#checkList > li").evaluateAll(ls => ls.map(l => l.dataset.id));
    const at = id => ids.indexOf(id);
    expect(at("save-bill")).toBe(0);
    for (const id of ["pin", "port", "internet-cancel", "equipment", "final-bill", "payoff-unlock"]) expect(at(id), id).toBeGreaterThanOrEqual(0);
    expect(at("pin")).toBeLessThan(at("port"));
    expect(at("port")).toBeLessThan(at("internet-cancel"));
    expect(at("port")).toBeLessThan(at("final-bill"));
    expect(at("internet-install")).toBeLessThan(at("internet-cancel"));
    expect(at("payoff-unlock")).toBeLessThan(at("port"));
    const list = page.locator("#checkList");
    await expect(list).toContainText("One PIN covers all 2 numbers");
    await expect(list).toContainText("$200 All-Fi Hub");
    await expect(list).toContainText("voluntary industry standard");
    await expect(list).not.toContainText("US Mobile 30");
    await expect(page.locator("#trialOut")).toContainText("Not a test: US Mobile");
  });

  test("ticks survive a reload; Forget erases them and the answers", async ({ page }) => {
    await open(page, "?owe=600");
    await page.locator("#ck-account-number").check();
    await expect(page.locator("#checkProg")).toHaveText(/^1 of \d+ done$/);
    await page.goto("switch.html");
    await expect(page.locator("#ck-account-number")).toBeChecked();
    await expect(page.locator("#phoneRows .pb")).toHaveValue("600");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("goa-switch")).done)).toEqual(["account-number"]);
    await page.locator("#forget").click();
    await expect(page.locator("#forgetMsg")).toContainText("erased");
    await expect(page.locator("#ck-account-number")).not.toBeChecked();
    await expect(page.locator("#phoneRows .phone")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("goa-switch"))).toBeNull();
    await page.reload();
    await expect(page.locator("#ck-account-number")).not.toBeChecked();
  });

  test("payoff order trap: can't tick the payoff before saving the bill", async ({ page }) => {
    await open(page, "?owe=600");
    const li = page.locator('#checkList li[data-id="payoff-unlock"]');
    await li.locator("input").click();
    await expect(li.locator("input")).not.toBeChecked();
    await expect(li.locator(".err")).toContainText("Save the bill that shows your payoff amount first");
    await page.locator("#ck-save-bill").check();
    await li.locator("input").check();
    await expect(li.locator("input")).toBeChecked();
  });

  test("a step missing from the data is skipped, never shown as 'undefined'", async ({ page }) => {
    const sw = readJSON("data/switching.json");
    sw.steps = sw.steps.filter(s => s.id !== "compat").map(s => s.id === "verify" ? { id: s.id, title: s.title } : s);
    await page.route(/\/data\/switching\.json$/, r => r.fulfill({ json: sw }));
    await open(page);
    await expect(page.locator('#checkList li[data-id="compat"]')).toHaveCount(0);
    await expect(page.locator('#checkList li[data-id="verify"]')).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/undefined|NaN|null/);
  });
});

test("only this site's own files are requested, and answering makes no requests", async ({ page }) => {
  const reqs = [];
  page.on("request", r => reqs.push(r.url()));
  await open(page);
  await page.waitForLoadState("networkidle");
  const origin = new URL(page.url()).origin;
  expect(reqs.filter(u => !u.startsWith(origin))).toEqual([]);
  const n = reqs.length;
  await page.locator("#bill").fill("140");
  await addPhone(page, 500, 20, 0);
  await page.locator("input[name=svc][value=b]").check();
  await page.locator("#ck-account-number").check();
  await page.waitForTimeout(300);
  expect(reqs.slice(n)).toEqual([]);
  await expect(page.locator("input[type=text][autocomplete*=address], #h-addr, #w-addr")).toHaveCount(0); // no address asked
});

test.describe("phone width", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("switch.html fits a 390 px screen", async ({ page }) => {
    await open(page, "?svc=b&lines=4&owe=1500&bill=240");
    await addPhone(page, 900, 30, 30.56);
    await page.locator("input[name=disc][value=employer]").check();
    await page.locator("input[name=disc][value=military]").check();
    const r = await page.evaluate(() => {
      const W = document.documentElement.clientWidth, wide = [];
      for (const el of document.querySelectorAll("main *")) {
        const b = el.getBoundingClientRect();
        if (b.width && b.right > W + 1 && !el.closest(".tbl") && !el.closest("details:not([open])")) wide.push(el.tagName + "." + el.className);
      }
      return { sw: document.documentElement.scrollWidth, W, wide: wide.slice(0, 5) };
    });
    expect(r.wide).toEqual([]);
    expect(r.sw).toBeLessThanOrEqual(r.W);
  });
});

test.describe("why.html education layer", () => {
  test("facts, MVNOs, deprioritization, lock-in and myths are there, each myth with a source", async ({ page }) => {
    await page.goto("why.html");
    await expect(page.locator("h1")).toHaveText(/two and a half years/);
    for (const id of ["facts", "mvno", "deprioritization", "lockin", "myths"]) await expect(page.locator("#" + id)).toBeVisible();
    const myths = page.locator("#myths .myth");
    expect(await myths.count()).toBeGreaterThanOrEqual(6);
    for (const m of await myths.all()) {
      await expect(m.locator(".when")).toContainText("When it's true");
      expect(await m.locator(".srcs a.chip").count()).toBeGreaterThan(0);
    }
    const hrefs = await page.locator("#facts a, #mvno a, #deprioritization a, #lockin a, #myths a").evaluateAll(as => as.map(a => a.getAttribute("href")));
    for (const h of hrefs) expect(h, h).toMatch(/^(https:\/\/|data\/|#|switch\.html|methodology\.html)/);
    await expect(page.locator("#facts .cmp")).toContainText("$" + otd(plan("AT&T", "Unlimited Extra 2.0"), 1).toFixed(2));
    await expect(page.locator("#mvno")).toContainText("owned by AT&T");
    expect(await page.locator(".tag", { hasText: "Our view" }).count()).toBeGreaterThan(0);
  });

  test("claims that failed fact-checking are not published", async ({ page }) => {
    await page.goto("why.html");
    const text = await page.locator("main").innerText();
    for (const bad of [/4,400/, /Day Pass/i, /one business day/i, /\$47\.99/, /PCMag/, /Cricket (beats|scores higher)/i, /fined for the outage/i, /15[-–]25%/, /up to 8 lines/i])
      expect(text, String(bad)).not.toMatch(bad);
  });

  test("the page links to the switch plan, and the anchors it links to exist", async ({ page, request }) => {
    await page.goto("why.html");
    await expect(page.locator("a[href='switch.html']").first()).toBeAttached();
    expect((await request.get("switch.html")).status()).toBe(200);
    expect((await request.get("methodology.html")).ok()).toBe(true);
    await page.goto("methodology.html");
    for (const id of ["switch-math", "why-facts"]) await expect(page.locator("#" + id)).toHaveCount(1);
    await page.goto("switch.html");
    for (const id of ["calc", "disc", "test", "check"]) await expect(page.locator("#" + id)).toHaveCount(1);
  });
});
