// One-off: record real U.S. Census geocoder replies for the suite's addresses.
// Stores the JSON payload only (no JSONP wrapper); tests re-wrap it with whatever callback the page asks for.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const A = require("./fixtures/addresses");
const GEO = "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?benchmark=Public_AR_Current&vintage=Current_Current&layers=2020%20Census%20Blocks,Counties&format=jsonp";
for (const [k, a] of Object.entries(A)) {
  const url = `${GEO}&callback=REC&address=${encodeURIComponent(a.q)}`;
  const body = execFileSync("curl", ["-sS", "-m", "60", url], { encoding: "utf8" });
  const m = body.match(/REC\(([\s\S]*)\);?\s*$/);
  if (!m) throw new Error(`${k}: unexpected reply: ${body.slice(0, 200)}`);
  const json = JSON.parse(m[1]);
  json._recorded = { address: a.q, at: new Date().toISOString().slice(0, 10) };
  fs.writeFileSync(path.join(__dirname, "fixtures", "geocoder", a.file), JSON.stringify(json, null, 1) + "\n");
  console.log(k, (json.result.addressMatches || []).map(m => m.matchedAddress + " " + ((m.geographies["2020 Census Blocks"] || [])[0] || {}).GEOID));
}
