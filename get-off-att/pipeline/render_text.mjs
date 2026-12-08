// Render one carrier page in headless Chromium and print its visible text (document.body.innerText) to stdout.
// Called by pipeline/price_snapshot.py --render for pages whose prices are filled in by JavaScript.
//
//   node pipeline/render_text.mjs <url>            # page text
//   node pipeline/render_text.mjs <url> --lines    # also step the page's own "phone lines" counter from 1 to 5
//                                                  # (buttons labelled "Decrement/Increment phone line count",
//                                                  # t-mobile.com) and print the plan names and prices shown
//                                                  # for each line count, 3 s apart
//
// Politeness: honest User-Agent (no browser spoofing), a fresh context per page (no stored cookies), only the
// page's own host and its first-party script hosts are loaded (images, media, fonts, styles and third-party
// trackers are aborted, which keeps the load light), no clicks, no logins, no challenge solving. The caller
// spaces page loads 3 s apart per host. Exit code 3 = the page did not load (status in stderr).
import { createRequire } from "module";
import fs from "fs";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const UA = "GetOffATT-pricecheck/1.0 (+public price verification)";
const url = process.argv[2];
const STEP_LINES = process.argv.includes("--lines");
if (!url) { console.error("usage: node pipeline/render_text.mjs <url>"); process.exit(2); }

const launch = {};
const FALLBACK = "/opt/pw-browsers/chromium";
try {
  const p = require("playwright-core").chromium.executablePath();
  if (!(p && fs.existsSync(p)) && fs.existsSync(FALLBACK)) launch.executablePath = FALLBACK;
} catch { if (fs.existsSync(FALLBACK)) launch.executablePath = FALLBACK; }
if (process.env.GOA_CHROMIUM) launch.executablePath = process.env.GOA_CHROMIUM;

const host = new URL(url).hostname;
const site = host.split(".").slice(-2).join(".");   // t-mobile.com, verizon.com, ...
const browser = await chromium.launch(launch);
let code = 0;
try {
  const ctx = await browser.newContext({ userAgent: UA, serviceWorkers: "block", viewport: { width: 1280, height: 1600 } });
  await ctx.route("**/*", (route) => {
    const r = route.request();
    const h = new URL(r.url()).hostname;
    const t = r.resourceType();
    if (["image", "media", "font", "stylesheet"].includes(t)) return route.abort();
    if (!(h === site || h.endsWith("." + site))) return route.abort();
    return route.continue();
  });
  const page = await ctx.newPage();
  const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  const status = resp ? resp.status() : 0;
  try { await page.waitForLoadState("networkidle", { timeout: 20000 }); } catch { /* keep what rendered */ }
  await page.waitForTimeout(3000);
  const text = await page.evaluate(() => document.body ? document.body.innerText : "");
  process.stdout.write(`STATUS: ${status}\n${text}\n`);
  if (STEP_LINES) {
    const dec = page.getByRole("button", { name: "Decrement phone line count" }).first();
    const inc = page.getByRole("button", { name: "Increment phone line count" }).first();
    for (let i = 0; i < 8 && (await dec.getAttribute("aria-disabled")) !== "true"; i++) {
      await dec.click(); await page.waitForTimeout(3000);
    }
    for (let n = 1; n <= 5; n++) {
      if (n > 1) { await inc.click(); await page.waitForTimeout(3000); }
      const shown = await page.evaluate(() => document.body.innerText.split("\n")
        .filter((l) => /^T-Mix|original price|for \d+ phone line|^Most |^Our lowest/.test(l.trim())));
      process.stdout.write(`\n=== LINES SELECTED: ${n} ===\n${shown.join("\n")}\n`);
    }
  }
  if (status >= 400) code = 3;
} catch (e) {
  console.error(String(e).slice(0, 300));
  code = 3;
} finally {
  await browser.close();
}
process.exit(code);
