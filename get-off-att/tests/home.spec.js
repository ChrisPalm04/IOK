// Home page hook and results: the hero estimate, the live proof line, the needs picker, "what you give up",
// AT&T-network plans, the phone payoff deal, unknown fees, the same-towers note and ISP customer ratings.
const { test, expect, ADDR, readJSON, gotoHome, heroSearch, expectFilled, sec, usd } = require("./helpers");

const PJ = readJSON("data/plans.json"), PLANS = PJ.plans, ATT = PJ.att;
const TX = readJSON("data/taxes.json");
const FEAT = readJSON("data/plan_features.json").plans;
// Out the door, as the page works it out: plan + fee per line + tax on both unless the price includes tax
const otd = (p, lines, rate) => { const pl = p.t[lines - 1], f = (p.fee || 0) * lines; return pl + f + (p.tax ? 0 : (pl + f) * rate / 100); };
const priced = (lines, rate) => PLANS.filter(p => !p.bund && p.t[lines - 1] != null).map(p => ({ ...p, month: otd(p, lines, rate) }));

async function estimate(page, { bill = "210", lines = "2", zip = "35805" } = {}) {
  await page.locator("#e-bill").fill(bill);
  await page.locator("#e-lines").selectOption(lines);
  await page.locator("#e-zip").fill(zip);
  await page.locator("#e-go").click();
  await expect(page.locator("#estOut .big")).toBeVisible();
  await expectFilled(page, "r-plans");
}

test.describe("phone width", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the hook, the three fields and the red button all sit above the fold", async ({ page }) => {
    await gotoHome(page);
    await expect(page.locator("h1")).toHaveText("You're paying AT&T extra for the logo.");
    for (const id of ["e-bill", "e-lines", "e-zip"]) await expect(page.locator(`label[for=${id}]`)).toBeVisible();
    const go = page.locator("#e-go");
    await expect(go).toBeVisible();
    await expect(go).toHaveText("Show my savings");
    const box = await go.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    expect(box.height).toBeGreaterThanOrEqual(44);
    // The address box stays on the page, below the estimate
    await expect(page.locator("#h-addr")).toBeAttached();
  });

  test("Show my savings gives a yearly figure in place, with the plan and what you give up", async ({ page }) => {
    await gotoHome(page);
    const y0 = await page.evaluate(() => scrollY);
    await estimate(page);
    const rate = TX.rates.AL, best = priced(2, rate).filter(p => p.fee != null).sort((a, b) => a.month - b.month)[0];
    await expect(page.locator("#estOut .big")).toHaveText(`You could keep about ${usd((210 - best.month) * 12, 0)} a year.`);
    await expect(page.locator("#estOut")).toContainText(`${usd(best.month)} a month for 2 lines, out the door`);
    await expect(page.locator("#estOut")).toContainText("Alabama's");
    // The page doesn't jump to the results
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThan(5);
    // The full results agree with the estimate
    await expect(page.locator("#r-plans .res-hd h2").first()).toHaveText(new RegExp(`save[s]? you ${usd((210 - best.month) * 12, 0).replace("$", "\\$")} a year\\.$`));
  });
});

test("the estimator explains a missing bill or a bad ZIP, next to the field", async ({ page }) => {
  await gotoHome(page);
  await page.locator("#e-go").click();
  await expect(page.locator("#e-err")).toHaveText(/Enter what you pay AT&T/);
  await expect(page.locator("#e-bill")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#e-bill")).toBeFocused();
  await page.locator("#e-bill").fill("150");
  await page.locator("#e-zip").fill("12a");
  await expect(page.locator("#e-zip")).toHaveValue("12");
  await page.locator("#e-go").click();
  await expect(page.locator("#e-err")).toHaveText(/5-digit U\.S\. ZIP/);
  await expect(page.locator("#estOut")).toBeEmpty();
});

test("the proof line is worked out from plans.json and taxes.json, with its sources", async ({ page }) => {
  await gotoHome(page);
  const rate = TX.avg, lines = 2;
  const a = ATT.filter(p => p.t[lines - 1] != null).map(p => ({ ...p, month: otd(p, lines, rate) })).sort((x, y) => x.month - y.month)[0];
  const alt = priced(lines, rate).filter(p => !p.flag && p.fee != null).sort((x, y) => x.month - y.month)[0];
  const proof = page.locator("#proof");
  await expect(proof).toBeVisible();
  await expect(proof).toContainText(`AT&T's cheapest unlimited, 2 lines: ${usd(a.month)} a month out the door`);
  await expect(proof).toContainText(`${usd(alt.month)}`);
  await expect(proof).toContainText(`That's ${usd((a.month - alt.month) * 12, 0)} a year.`);
  await expect(proof).toContainText(`National average ${TX.year} wireless tax rate`);
  await expect(proof.locator("a", { hasText: "tax rates" })).toHaveAttribute("href", TX.source);
  await expect(proof.locator("a", { hasText: "AT&T" })).toHaveCount(1);
});

test("the needs picker re-ranks to plans that fit, never drops a plan, and stops at three", async ({ page }) => {
  await gotoHome(page);
  await estimate(page);
  const opts = page.locator("#r-plans .opt"), n = await opts.count();
  expect(n).toBe(priced(2, TX.rates.AL).length);
  const chips = page.locator("#needs input[name=need]");
  await expect(chips).toHaveCount(6);
  // Keyboard: the chips are real checkboxes with labels
  await page.locator("#needs label", { hasText: /slow/i }).first().click();
  await expect(page.locator("#r-plans .res-hd h2").first()).toHaveText(/fits? what you picked|No plan we compared is confirmed/);
  await expect(opts).toHaveCount(n);
  // Fits first, then not confirmed, then doesn't fit
  const tags = await opts.locator(".tags .tag").filter({ hasText: /^(Fits you|Not confirmed|Doesn't fit)$/ }).allTextContents();
  const order = { "Fits you": 0, "Not confirmed": 1, "Doesn't fit": 2 };
  expect(tags.length).toBe(n);
  expect(tags.map(t => order[t])).toEqual([...tags.map(t => order[t])].sort((x, y) => x - y));
  // A plan whose priority data is missing says "Not confirmed", it isn't left out
  const unknown = PLANS.find(p => !p.bund && p.t[1] != null && !(FEAT[`${p.c}|${p.p}`] || {}).priority_gb && !(FEAT[`${p.c}|${p.p}`] || {}).priority_after);
  if (unknown) await expect(opts.filter({ has: page.locator("h3", { hasText: unknown.c }) }).first()).toBeAttached();
  // At most three picks: the rest disable
  for (const v of ["hot", "intl"]) await page.locator(`#needs input[value=${v}]`).check({ force: true });
  await expect(page.locator("#needs input:checked")).toHaveCount(3);
  await expect(page.locator("#needs input:disabled")).toHaveCount(3);
  await expect(page.locator("#r-plans")).not.toContainText("undefined");
});

test("each plan says what you give up, and the catch panel defines deprioritization", async ({ page }) => {
  await gotoHome(page);
  await estimate(page);
  await expect(page.locator("#r-plans .give").first()).toContainText("What you give up:");
  await page.locator("#estOut a[href='#catch']").click();
  await expect(page.locator("#catch")).toHaveAttribute("open", "");
  await expect(page.locator("#catch dfn")).toHaveText("deprioritization");
  await expect(page.locator("#catch")).toContainText("There are three big networks: AT&T, Verizon and T-Mobile.");
});

test("AT&T-network plans show who owns them and how they reach AT&T's towers; unknown fees say so", async ({ page }) => {
  await gotoHome(page);
  await estimate(page);
  await page.locator("#morePlans > summary").click();
  const cr = PLANS.find(p => p.owned_by === "AT&T" && !p.bund && p.t[1] != null);
  const crCard = page.locator("#r-plans .opt").filter({ has: page.locator("h3", { hasText: cr.c }) }).first();
  await expect(crCard.locator(".tag", { hasText: "Owned by AT&T" })).toBeVisible();
  await expect(crCard.locator(".tag", { hasText: "AT&T network" })).toBeVisible();
  await expect(crCard.locator(".via")).toContainText("AT&T");
  const unk = PLANS.find(p => p.fee == null && !p.bund && p.t[1] != null);
  if (unk) {
    const card = page.locator("#r-plans .opt").filter({ has: page.locator("h3", { hasText: unk.c }) }).first();
    await expect(card.locator(".tag", { hasText: "Fees unknown" })).toBeVisible();
    await card.locator("summary").click();
    await expect(card.locator("table")).toContainText("Extra carrier fees: unknown, not included");
  }
});

// Wizard with a phone balance owed, Huntsville ZIP; every plan listed
async function owing(page, lines, owe, { bund = false } = {}) {
  await gotoHome(page, { keepWizard: true });
  {
    await page.locator("#wn").click();
    await page.locator("#w-bill").fill("300");
    await page.locator("#wn").click();
    for (let n = 2; n < lines; n++) await page.locator("#w-lp").click();
    for (let n = 2; n > lines; n--) await page.locator("#w-lm").click();
    await page.locator("#wn").click();
    await page.locator("#w-owe").fill(String(owe));
    await page.locator("#wn").click();
    await page.locator("#w-zip").fill("35805");
    await page.locator("#wn").click();
    // "I have or will get home internet" unlocks plans that need it (Spectrum)
    if (bund) await page.locator("#w-bund").check({ force: true });
    await page.locator("#wn").click();
    await expectFilled(page, "r-plans");
    const more = page.locator("#morePlans:not([open]) > summary");
    if (await more.count()) await more.click();
  }
}
const bal = (page, p) => page.locator("#r-plans .opt").filter({ has: page.locator("h3", { hasText: new RegExp(`^${p.c}\\s*${p.p}$`) }) }).locator("table tr").filter({ hasText: /Phone balance/ });

test("the payoff deal pays per line up to its cap, on at most max_lines lines, capped per account", async ({ page }) => {
  const tm = PLANS.find(p => p.c === "T-Mobile" && p.p === "Experience More"), po = tm.payoff;
  // 5 lines owing $5,000: $800 a line on at most 4 lines; per_account null means 4 x $800
  await owing(page, 5, 5000);
  const cap = po.per_account ?? po.per_line * po.max_lines;
  const covered = Math.min(Math.min(5000 / 5, po.per_line) * Math.min(5, po.max_lines), cap, 5000);
  expect(covered).toBe(3200);
  await expect(bal(page, tm)).toContainText(usd(5000 - covered));
  await expect(bal(page, tm)).toContainText(`up to ${usd(po.per_line, 0)} a line, ${po.max_lines} lines at most`);
});

const minDeal = PLANS.find(p => p.payoff && p.payoff.min_lines > 1 && p.payoff.per_account && p.t[0] != null);

test("a payoff deal with an account cap stops at it", async ({ page }) => {
  const sp = minDeal, po = sp.payoff;
  await owing(page, 5, 5000, { bund: !!sp.bund });
  const covered = Math.min(Math.min(5000 / 5, po.per_line) * Math.min(5, po.max_lines || 5), po.per_account, 5000);
  await expect(bal(page, sp)).toContainText(usd(5000 - covered));
  await expect(bal(page, sp)).toContainText(`${usd(po.per_account, 0)} an account at most`);
});

test("a payoff deal that needs more lines pays nothing below its minimum", async ({ page }) => {
  const sp = minDeal;
  await owing(page, 1, 600, { bund: !!sp.bund });
  await expect(bal(page, sp)).toContainText("Phone balance you'd still pay AT&T");
  await expect(bal(page, sp)).toContainText(usd(600));
});

test("the coverage section says brands on the same towers cover you the same, and providers show customer ratings", async ({ page }) => {
  await gotoHome(page);
  await heroSearch(page, ADDR.huntsville.q);
  const cov = await expectFilled(page, "r-cov");
  await expect(cov.locator(".net-note")).toContainText(/If (Verizon|T-Mobile) covers you, .+ covers you: same towers\./);
  await expect(cov.locator(".net-note")).toContainText("(owned by AT&T)");
  const net = await expectFilled(page, "r-net");
  const REL = readJSON("data/isp_reliability.json");
  const rel = net.locator(".rel");
  if (await rel.count()) {
    await expect(rel.first()).toContainText(/ACSI \d{4}: \d+ out of 100|J\.D\. Power \d{4}/);
    await expect(rel.first().locator("a").first()).toHaveAttribute("href", /^https:\/\//);
  }
  expect(Object.keys(REL.providers).length).toBeGreaterThan(0);
});

test("switch checklist links carry the answers so the checklist comes pre-filled", async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator(".nav a[href^='switch.html']").first()).toBeAttached();
  await expect(page.locator("#exit a[href^='switch.html']")).toHaveCount(1);
  await estimate(page, { bill: "185.5", lines: "3", zip: "35805" });
  const a = page.locator("#estOut a[href^='switch.html']");
  await a.focus();
  const q = new URL(await a.getAttribute("href"), "https://x/").searchParams;
  expect(Object.fromEntries(q)).toEqual({ svc: "w", lines: "3", bill: "185.5", st: "AL" });
  await a.click();
  await expect(page).toHaveURL(/switch\.html\?svc=w&lines=3&bill=185\.5&st=AL$/);
});
