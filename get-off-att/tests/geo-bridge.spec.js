// SR-01 / SR-10: geo.html only works as the sandboxed child of one of our own pages.
// Each host page frames geo.html and records whether the bridge says {ready:true}.
const fs = require("fs");
const path = require("path");
const { test, expect, ROOT } = require("./helpers");

const READY = JSON.stringify({ ready: true });
const host = (src, sandbox) => `<!DOCTYPE html><html><body><script>
window.got = [];
addEventListener("message", e => window.got.push(JSON.stringify(e.data)));
const f = document.createElement("iframe");
${sandbox ? 'f.setAttribute("sandbox", "allow-scripts");' : ""}
f.src = ${JSON.stringify(src)};
f.onload = () => setTimeout(() => { window.loaded = true; }, 300);
document.body.appendChild(f);
</script></body></html>`;

// Serve the real geo.html and geo-bridge.js at a stand-in public origin, so a second (attacker) origin
// can frame them. (Chromium blocks a localhost page from framing 127.0.0.1, so two local origins won't do.)
const SITE = "https://site.example/", EVIL = "https://evil.example/";
async function serveSite(page) {
  for (const f of ["geo.html", "geo-bridge.js"])
    await page.route(SITE + f, r => r.fulfill({ status: 200, contentType: f.endsWith(".js") ? "text/javascript" : "text/html", body: fs.readFileSync(path.join(ROOT, f)) }));
}
async function frame(page, at, src, sandbox) {
  await page.route(at, r => r.fulfill({ status: 200, contentType: "text/html", body: host(src, sandbox) }));
  await page.goto(at);
  await page.waitForFunction(() => window.loaded === true);
  return page.evaluate(() => window.got);
}

test("SR-10: our own page with the sandbox gets a working bridge", async ({ page }) => {
  expect(await frame(page, new URL("sr10-host.html", test.info().project.use.baseURL).href, "geo.html", true)).toContain(READY);
  await serveSite(page);
  expect(await frame(page, SITE + "host.html", SITE + "geo.html", true)).toContain(READY);
});

test("SR-10: framed without the sandbox by our own origin, the bridge refuses to run", async ({ page }) => {
  expect(await frame(page, new URL("sr10-host.html", test.info().project.use.baseURL).href, "geo.html", false)).toEqual([]);
});

test("SR-10: framed by another site, with or without a sandbox, the bridge refuses to run", async ({ page }) => {
  await serveSite(page);
  expect(await frame(page, EVIL + "a.html", SITE + "geo.html", false)).toEqual([]);
  expect(await frame(page, EVIL + "b.html", SITE + "geo.html", true)).toEqual([]);
});

test("SR-10: opened directly, the bridge does nothing", async ({ page }) => {
  const asked = [];
  page.on("request", r => { if (/geocoding\.geo\.census\.gov/.test(r.url())) asked.push(r.url()); });
  await page.goto("geo.html");
  await page.evaluate(() => postMessage({ id: 1, q: "1 Main St" }, "*"));
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);
});
