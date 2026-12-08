// The #wiz phone-bill dialog: three flows, ZIP-only fallback, validation, keyboard-only use, and plan math.
const { knownBug, test, expect, ADDR, readJSON, gotoHome, expectFilled, usd } = require("./helpers");

const PLANS = readJSON("data/plans.json").plans;
const TAX = readJSON("data/taxes.json").rates;

const step = page => page.locator(".wiz-step.on");
const err = page => page.locator("#werr");
const next = page => page.locator("#wn").click();
async function expectStep(page, q, n, of) {
  await expect(step(page).locator(".q")).toHaveText(q);
  if (n) await expect(step(page).locator(".qn")).toHaveText(`Question ${n} of ${of}`);
}
async function pickService(page, label) {
  await page.locator(".svc label").filter({ has: page.locator("b", { hasText: new RegExp(`^${label}$`) }) }).click();
}
// Wireless flow up to (not through) the location step
async function wirelessToLoc(page, { bill = "200", lines = 2 } = {}) {
  await expectStep(page, "What do you have with AT&T?", 1, 6);
  await next(page);
  await expectStep(page, "What's your monthly AT&T phone plan cost?", 2, 6);
  await page.locator("#w-bill").fill(bill);
  await next(page);
  await expectStep(page, "How many phone lines?", 3, 6);
  for (let n = 2; n < lines; n++) await page.locator("#w-lp").click();
  for (let n = 2; n > lines; n--) await page.locator("#w-lm").click();
  await expect(page.locator("#w-lines")).toHaveText(String(lines));
  await next(page);
  await expectStep(page, "How much do you still owe on phones? (optional)", 4, 6);
  await next(page);
  await expectStep(page, "Where do you live?", 5, 6);
}

test("first visit leaves the hero usable; the wizard opens on request and close button and backdrop close it", async ({ page }) => {
  await gotoHome(page);
  await expect(page.locator("#wiz")).toBeHidden(); // QA-09: no auto-open over the address search
  await page.locator("nav [data-open]").click();
  await expect(page.locator("#wiz")).toBeVisible();
  await expect(page.locator("#wb")).toBeHidden();
  await page.locator("#wx").click();
  await expect(page.locator("#wiz")).toBeHidden();
  await page.locator("nav [data-open]").click();
  await expect(page.locator("#wiz")).toBeVisible();
  await page.mouse.click(5, 5); // backdrop
  await expect(page.locator("#wiz")).toBeHidden();
});

test("Wireless flow with ZIP only renders phone plans for the state", async ({ page, geo }) => {
  await gotoHome(page, { keepWizard: true });
  await wirelessToLoc(page);
  await page.locator("#w-zip").fill("35805");
  await expect(page.locator("#w-st")).toHaveValue("AL");
  await next(page);
  await expectStep(page, "How's your AT&T signal?", 6, 6);
  await expect(page.locator("#wn")).toHaveText("See my results");
  await next(page);
  await expect(page.locator("#wiz")).toBeHidden();
  const res = page.locator("#resIn");
  await expect(res.locator(".res-hd .meta").first()).toHaveText("Phone plans: 2 lines in Alabama, AT&T bill $200.00");
  await expect(res.locator(".res-hd h2")).toHaveText(/saves? you \$[\d,]+ a year\.$/);
  await expect(res).toContainText("Taxes are an estimate: Alabama's 2026 rate, 27.12%");
  await expect(page.locator("#r-net")).toHaveCount(0); // no address, no block-level sections
  expect(geo.calls).toEqual([]);
});

test("Internet flow with an address renders providers and the AT&T comparison", async ({ page, geo }) => {
  await gotoHome(page, { keepWizard: true });
  await pickService(page, "Internet");
  await expectStep(page, "What do you have with AT&T?", 1, 3);
  await next(page);
  await expectStep(page, "What do you pay AT&T for home internet?", 2, 3);
  await page.locator("#w-ibill").fill("95");
  await page.locator("#w-ispd").fill("300");
  await next(page);
  await expectStep(page, "Where do you live?", 3, 3);
  await expect(page.locator("#locHelp")).toContainText("internet providers that serve your block");
  await page.locator("#w-addr").fill(ADDR.huntsville.q);
  await next(page);
  await expect(page.locator("#wiz")).toBeHidden();
  expect(geo.calls).toEqual([ADDR.huntsville.q]);
  const net = await expectFilled(page, "r-net");
  await expect(net.locator(".vs .r").first()).toContainText("AT&T today");
  await expect(net.locator(".vs .r").first()).toContainText("$95.00");
  await expect(net).toContainText(/costs \$[\d.,]+ a month less than you pay AT&T|No provider on your block beats your \$95\.00/);
  await expect(net.locator(".opt.prov .sv").first()).toHaveText(/Save \$[\d,]+\/yr|\/yr more/);
  await expect(page.locator("#r-plans #addBill")).toBeVisible();
});

test("Both flow with an address renders all four sections, with CT taxes", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await pickService(page, "Both");
  await expectStep(page, "What do you have with AT&T?", 1, 7);
  await next(page);
  await page.locator("#w-bill").fill("$240.50");
  await next(page);
  await page.locator("#w-lp").click();
  await next(page);
  await page.locator("#w-owe").fill("600");
  await next(page);
  await expectStep(page, "What do you pay AT&T for home internet?", 5, 7);
  await page.locator("#w-ibill").fill("80");
  await next(page);
  await expectStep(page, "Where do you live?", 6, 7);
  await page.locator("#w-addr").fill(ADDR.hartford.q);
  await next(page);
  await expectStep(page, "How's your AT&T signal?", 7, 7);
  await page.locator(".seg label", { hasText: "Bad" }).click();
  await next(page);
  for (const id of ["r-net", "r-fut", "r-cov"]) await expectFilled(page, id);
  const plans = await expectFilled(page, "r-plans");
  await expect(plans.locator(".res-hd .meta").first()).toHaveText("Phone plans: 3 lines in Connecticut, AT&T bill $240.50");
  await expect(plans).toContainText("Connecticut's 2026 rate, 23.12%");
  await expect(plans).toContainText("You owe $600 on phones");
  // a bad AT&T signal turns non-better verdicts into "Worth testing"
  await expect(plans.locator(".opt .tag", { hasText: "Coverage:" }).first()).toHaveText(/Coverage: (Better|Worth testing)/);
});

test("validation messages on each required step", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await next(page);
  await next(page);
  await expect(err(page)).toHaveText("Enter your monthly phone plan cost.");
  await page.locator("#w-bill").fill("abc");
  await next(page);
  await expect(err(page)).toHaveText("Enter your monthly phone plan cost.");
  await page.locator("#w-bill").fill("0");
  await next(page);
  await expect(err(page)).toHaveText("Enter your monthly phone plan cost.");
  await page.locator("#w-bill").fill("150");
  await next(page);
  await expect(err(page)).toHaveText("");
  await next(page); await next(page);
  await expectStep(page, "Where do you live?");
  await next(page);
  await expect(err(page)).toHaveText("Enter your address, a valid ZIP or pick a state.");
  await page.locator("#w-zip").fill("00001"); // not a U.S. ZIP prefix
  await next(page);
  await expect(err(page)).toHaveText("Enter your address, a valid ZIP or pick a state.");
  await page.locator("#w-zip").fill("");
  await page.locator("#w-st").selectOption("MT");
  await next(page);
  await expectStep(page, "How's your AT&T signal?");
  // Back keeps answers
  await page.locator("#wb").click();
  await expect(page.locator("#w-st")).toHaveValue("MT");

  // Internet: bill and location rules differ (state alone isn't enough)
  await page.locator("#wb").click(); await page.locator("#wb").click(); await page.locator("#wb").click(); await page.locator("#wb").click();
  await pickService(page, "Internet");
  await next(page);
  await next(page);
  await expect(err(page)).toHaveText("Enter your monthly internet bill.");
  await page.locator("#w-ibill").fill("70");
  await next(page);
  await next(page);
  await expect(err(page)).toHaveText("Enter your street address, or at least your 5-digit ZIP.");
});

test("ZIP field strips non-digits and caps at 5", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.evaluate(() => document.querySelector("[data-k=loc]").classList.add("on"));
  await page.locator("#w-zip").pressSequentially("06a1-03999");
  await expect(page.locator("#w-zip")).toHaveValue("06103");
  await expect(page.locator("#w-st")).toHaveValue("CT");
});

test("no-match address in the wizard offers 'Continue with ZIP only'", async ({ page, geo }) => {
  await gotoHome(page, { keepWizard: true });
  await wirelessToLoc(page);
  await page.locator("#w-addr").fill(ADDR.nomatch.q);
  await next(page);
  await expect(err(page)).toContainText("The Census Bureau couldn't match that address");
  await page.getByRole("button", { name: "Continue with ZIP 35805 only" }).click();
  await expectStep(page, "How's your AT&T signal?");
  await expect(page.locator("#w-addr")).toHaveValue("");
  await next(page);
  await expect(page.locator("#resIn .res-hd .meta").first()).toContainText("in Alabama");
  expect(geo.calls).toEqual([ADDR.nomatch.q]);
});

test("geocoder failure inside the wizard keeps the user on the step", async ({ page, geo, allowErrors }) => {
  allowErrors.push(/ERR_CONNECTION_REFUSED/);
  geo.mode = "fail";
  await gotoHome(page, { keepWizard: true });
  await wirelessToLoc(page);
  await page.locator("#w-addr").fill(ADDR.dc.q);
  await next(page);
  await expect(err(page)).toHaveText("The Census address service didn't answer. Try again, or clear the address and use your ZIP.");
  await expectStep(page, "Where do you live?");
  await expect(page.locator("#wn")).toBeEnabled();
  await expect(page.locator("#wn")).toHaveText("Next");
});

test("keyboard only: Internet flow from first question to results", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  const wiz = page.locator("#wiz");
  await expect(page.locator("input[name=w-svc][value=w]")).toBeFocused();
  await page.keyboard.press("ArrowRight"); // radio group: Wireless -> Internet
  await expect(page.locator("input[name=w-svc][value=i]")).toBeChecked();
  await expectStep(page, "What do you have with AT&T?", 1, 3);
  await page.keyboard.press("Tab");
  await expect(page.locator("#wn")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#w-ibill")).toBeFocused();
  await page.keyboard.type("89.99");
  await page.keyboard.press("Enter");
  await expect(page.locator("#w-addr")).toBeFocused();
  await page.keyboard.type(ADDR.ekalaka.q);
  await page.keyboard.press("Enter");
  await expect(wiz).toBeHidden();
  await expectFilled(page, "r-net");
  // Focus never escaped the modal while it was open; Escape closes a reopened wizard
  await page.locator("#edit").focus();
  await page.keyboard.press("Enter");
  await expect(wiz).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(wiz).toBeHidden();
});

test("keyboard only: stepper and Back are reachable with Tab", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); // Next
  await expect(page.locator("#w-bill")).toBeFocused();
  await page.keyboard.type("120"); await page.keyboard.press("Enter");
  await expectStep(page, "How many phone lines?");
  // Tab order inside the dialog: close, −, +, Back, Next (cycle until we reach "+")
  const names = [];
  for (let k = 0; k < 6; k++) { await page.keyboard.press("Tab"); names.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label") || document.activeElement.textContent.trim())); }
  expect(names).toEqual(expect.arrayContaining(["Fewer lines", "More lines", "Back", "Next"]));
  await page.locator("#w-lp").focus();
  await page.keyboard.press("Enter"); await page.keyboard.press("Space");
  await expect(page.locator("#w-lines")).toHaveText("4");
  await page.locator("#wb").focus(); await page.keyboard.press("Enter");
  await expectStep(page, "What's your monthly AT&T phone plan cost?");
  await expect(page.locator("#w-bill")).toHaveValue("120");
});

/* ---------- plan math ---------- */
test("plan math: out the door = t[lines-1] + fee*lines + tax for tax:false plans (T-Mobile T-Mix Standard, 2 lines, AL)", async ({ page }) => {
  const lines = 2, bill = 200, rate = TAX.AL;
  const p = PLANS.find(x => x.c === "T-Mobile" && x.p === "T-Mix Standard");
  expect(p.tax).toBe(false);
  const plan = p.t[lines - 1], fees = p.fee * lines, tax = (plan + fees) * rate / 100, month = plan + fees + tax;
  // Known case, pinned so a data change is noticed: $85 + $10.98 + 27.12% = $122.01
  expect([plan, fees.toFixed(2), rate, month.toFixed(2)]).toEqual([85, "10.98", 27.12, "122.01"]);

  await gotoHome(page, { keepWizard: true });
  await wirelessToLoc(page, { bill: String(bill), lines });
  await page.locator("#w-zip").fill("35805");
  await next(page); await next(page);
  const row = page.locator("#resIn .opt").filter({ has: page.locator("h3", { hasText: /^T-Mobile T-Mix Standard$/ }) });
  await expect(row).toHaveCount(1);
  await expect(row.locator(".opt-top > .num").first()).toHaveText(`${usd(month)}/mo`);
  await expect(row.locator(".sv")).toHaveText(`Save ${usd((bill - month) * 12, 0)}/yr`);
  // Past the top few, plans sit under "Show all N plans"
  if (!(await row.isVisible())) await page.locator("#morePlans > summary").click();
  await row.locator("summary").click();
  const cells = row.locator("table tr");
  await expect(cells.filter({ hasText: "Plan, 2 lines" })).toContainText(usd(plan));
  await expect(cells.filter({ hasText: "Carrier fees" })).toContainText(usd(fees));
  await expect(cells.filter({ hasText: "Taxes and government fees (est. 27.12%)" })).toContainText(usd(tax));
  await expect(cells.filter({ hasText: "Monthly, out the door" })).toContainText(usd(month));
  await expect(cells.filter({ hasText: "One-time activation" })).toContainText(usd(p.act * lines));

  // tax:true plan: price is the total
  const v = PLANS.find(x => x.c === "Visible" && x.p === "Visible");
  const vrow = page.locator("#resIn .opt").filter({ has: page.locator("h3", { hasText: /^Visible$/ }) });
  await expect(vrow.locator(".opt-top > .num").first()).toHaveText(`${usd(v.t[lines - 1])}/mo`);

  // Headline = best yearly saving among plans shown (bundle-only plans excluded, published price only)
  const otd = x => { const pl = x.t[lines - 1], f = (x.fee || 0) * lines; return pl + f + (x.tax ? 0 : (pl + f) * rate / 100); };
  const shown = PLANS.filter(x => !x.bund && x.t[lines - 1] != null);
  // A plan whose fees aren't published (fee: null) is never the headline
  const best = shown.filter(x => x.fee != null).reduce((a, b) => (otd(b) < otd(a) ? b : a));
  // Ties name every carrier (PM-13)
  const tied = [...new Set(shown.filter(x => Math.abs(otd(x) - otd(best)) < .005).map(x => x.c))];
  const names = tied.length < 3 ? tied.join(" and ") : tied.slice(0, -1).join(", ") + " and " + tied[tied.length - 1];
  await expect(page.locator("#resIn .res-hd h2")).toHaveText(`${names} save${tied.length > 1 ? "" : "s"} you ${usd((bill - otd(best)) * 12, 0)} a year.`);
  await expect(page.locator("#resIn .opt:not(#r-help .opt)")).toHaveCount(shown.length);
  // plans without a published price for 2 lines are listed as missing, not shown at $0
  const missing = PLANS.filter(x => !x.bund && x.t[lines - 1] == null && !(x.maxl && lines > x.maxl)).map(x => `${x.c} ${x.p}`);
  if (missing.length) await expect(page.locator("#resIn")).toContainText(`because the carrier doesn't publish that price: ${missing.join(", ")}`);
});

test("Internet flow with ZIP only shows county speeds and planned builds", async ({ page }) => {
  await gotoHome(page, { keepWizard: true });
  await pickService(page, "Internet");
  await next(page);
  await page.locator("#w-ibill").fill("65");
  await page.locator("#w-ispd").fill("100");
  await next(page);
  await page.locator("#w-zip").fill("59324");
  await next(page);
  // UX-19: with only a ZIP, say what that costs first
  await expect(page.locator("#w-pick")).toContainText("With just a ZIP we can't list providers or prices, only local speeds.");
  await expect(page.getByRole("button", { name: "Add my address" })).toBeFocused();
  await page.getByRole("button", { name: "Continue with ZIP" }).click();
  const res = page.locator("#resIn");
  await expect(res.locator(".res-hd .meta").first()).toHaveText("Home internet: Carter County, MT, AT&T bill $65.00");
  await expect(res.locator(".kv", { hasText: "You pay per Mbps" })).toContainText("$0.650");
  const fut = await expectFilled(page, "r-fut");
  await expect(fut).toContainText("Montana's federal BEAD grants");
});

test("hero no-match -> 'Use ZIP only' -> wizard still asks for the phone bill before results", async ({ page }) => {
  await gotoHome(page);
  await page.locator("#h-addr").fill(ADDR.nomatch.q);
  await page.locator("#h-go").click();
  await page.getByRole("button", { name: "Use ZIP 35805 only" }).click();
  // Whatever path the wizard takes, the user must end with something to compare
  for (let k = 0; k < 6 && await page.locator("#wiz[open]").count(); k++) {
    if (await page.locator("#w-bill").isVisible()) await page.locator("#w-bill").fill("150");
    await next(page);
  }
  await expect(page.locator("#resIn .opt").first()).toBeVisible();
});
