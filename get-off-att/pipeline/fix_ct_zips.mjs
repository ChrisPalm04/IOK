// Re-point Connecticut ZIPs in data/zip2county.json from the former CT counties (09001–09015) to the
// 2022 planning regions (09110–09190) that data/us.topo.json draws. Each ZIP goes to the region that
// holds its Census ZCTA internal point.
// Two PO-box ZIPs have no ZCTA point; they were set by town afterwards: 06376 (Old Lyme) -> 09130, 06615 (Stratford) -> 09120.
// Usage: node fix_ct_zips.mjs 2023_Gaz_zcta_national.txt   (run from get-off-att/; needs d3-geo, topojson-client)
// Gazetteer: https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2023_Gazetteer/2023_Gaz_zcta_national.zip
import fs from "node:fs";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";

const topo = JSON.parse(fs.readFileSync("data/us.topo.json"));
const regions = feature(topo, topo.objects.counties).features.filter(f => f.properties.STATEFP === "09");
const pts = new Map();
for (const line of fs.readFileSync(process.argv[2], "utf8").split("\n").slice(1)) {
  const c = line.split("\t");
  if (c.length > 6) pts.set(c[0], [+c[6], +c[5]]);
}
const zips = JSON.parse(fs.readFileSync("data/zip2county.json"));
let moved = 0, missed = [];
for (const [z, c] of Object.entries(zips)) {
  if (!/^090(0[1-9]|1[0-5])$/.test(c)) continue;
  const p = pts.get(z), r = p && regions.find(f => geoContains(f, p));
  if (r) { zips[z] = r.properties.GEOID; moved++; } else missed.push(z);
}
fs.writeFileSync("data/zip2county.json", JSON.stringify(zips));
console.log("moved", moved, "ZIPs; no ZCTA point or outside every region:", missed.join(" ") || "none");
