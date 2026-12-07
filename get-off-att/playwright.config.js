// @ts-check
const { defineConfig, devices } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs");

// One free port per run. Workers re-evaluate this file but inherit the env var from the main process.
if (!process.env.GOA_PORT) {
  process.env.GOA_PORT = execFileSync("python3", ["-c",
    "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1]);s.close()"], { encoding: "utf8" }).trim();
}
const PORT = +process.env.GOA_PORT;

// @playwright/test is pinned to the preinstalled Playwright, so its bundled Chromium is normally found.
// Fallback for containers where only /opt/pw-browsers/chromium exists.
const launchOptions = {};
const FALLBACK = "/opt/pw-browsers/chromium";
let bundled = "";
try { bundled = require("playwright-core").chromium.executablePath(); } catch { /* not resolvable */ }
if (process.env.GOA_CHROMIUM) launchOptions.executablePath = process.env.GOA_CHROMIUM;
else if (!(bundled && fs.existsSync(bundled)) && fs.existsSync(FALLBACK)) launchOptions.executablePath = FALLBACK;

module.exports = defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.js$/,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    deviceScaleFactor: 1,
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    launchOptions,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], deviceScaleFactor: 1, viewport: { width: 1280, height: 900 } } }],
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
    cwd: __dirname,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "ignore",
    timeout: 30_000,
  },
});
