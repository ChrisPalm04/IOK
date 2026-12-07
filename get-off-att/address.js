/* Address lookups. Real data only:
   - U.S. Census Bureau geocoder (geocoding.geo.census.gov): one address in, the matched address,
     its coordinates, ZIP, state, 2020 census block and county out. Called straight from the
     browser with JSONP inside a sandboxed iframe (geo.html); the address goes nowhere else.
   - FCC carrier coverage squares, data/fcc/tiles/{ST}.json (pipeline/build_fcc_tiles.py)
   - Ookla measured speeds, data/tiles/{ST}.json (pipeline/build_ookla.py)
   window.goaAddr = {geocode, warm, carriers, measured, json, pretty} */
{
const cache = new Map();
// One fetch per file per page; null when the file is missing or broken
const json = url => {
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => r.ok ? r.json() : null).catch(() => null));
  return cache.get(url);
};

// "4800 BRADFORD BLVD NW, HUNTSVILLE, AL, 35805" -> "4800 Bradford Blvd NW, Huntsville, AL 35805"
const KEEP = /^(N|S|E|W|NE|NW|SE|SW|PO|US|FM|CR|SR|II|III|IV)$/;
function pretty(a){
  const p = String(a).split(/,\s*/);
  if (p.length >= 3 && /^\d{5}/.test(p[p.length - 1]) && /^[A-Z]{2}$/.test(p[p.length - 2])) {
    const zip = p.pop(), st = p.pop();
    return p.map(s => s.toLowerCase().replace(/\b[a-z0-9]+/g, w => KEEP.test(w.toUpperCase()) ? w.toUpperCase() : /^\d+(st|nd|rd|th)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(", ") + `, ${st} ${zip}`;
  }
  return a;
}

// The geocoder's JSONP runs in a sandboxed, opaque-origin iframe (geo.html + geo-bridge.js); only
// plain JSON text comes back, and every field is validated here before the page uses it (SEC-03).
let bridgeP = null, mid = 0;
const pend = new Map();
function bridge(){
  if (bridgeP) return bridgeP;
  bridgeP = new Promise((res, rej) => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts"); f.src = "geo.html"; f.hidden = true; f.tabIndex = -1; f.title = "Census geocoder";
    f.setAttribute("aria-hidden", "true");
    const t = setTimeout(() => { bridgeP = null; f.remove(); rej(new Error("unreachable")); }, 10000);
    addEventListener("message", e => {
      if (e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      if (e.data.ready) { clearTimeout(t); res(f); return; }
      const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id);
      let d = null; try { d = e.data.ok && typeof e.data.d === "string" ? JSON.parse(e.data.d) : null; } catch (err) { d = null; }
      d && typeof d === "object" ? p.resolve(d) : p.reject(new Error("unreachable"));
    });
    document.body.appendChild(f);
  });
  return bridgeP;
}
const BLOCK = /^\d{15}$/, CTY = /^\d{5}$/, ST = /^[A-Z]{2}$/, ZIP5 = /^\d{5}$/;
// Resolves to a list of matches (possibly empty); rejects when the geocoder can't be reached
async function geocode(q, ms = 20000){
  const id = ++mid;
  const d = await new Promise((resolve, reject) => {
    const t = setTimeout(() => { pend.delete(id); reject(new Error("timeout")); }, ms);
    pend.set(id, {resolve: v => { clearTimeout(t); resolve(v); }, reject: e => { clearTimeout(t); reject(e); }});
    bridge().then(f => { if (pend.has(id)) f.contentWindow.postMessage({id, q: String(q).slice(0, 300)}, "*"); },
      e => { const p = pend.get(id); if (p) { pend.delete(id); p.reject(e); } });
  });
  const seen = new Set(), out = [];
  const list = d.result && Array.isArray(d.result.addressMatches) ? d.result.addressMatches : [];
  for (const m of list.slice(0, 20)) {
    if (!m || typeof m !== "object") continue;
    const g = m.geographies || {}, b = (g["2020 Census Blocks"] || [])[0], c = (g.Counties || [])[0], a = m.addressComponents || {};
    const lat = +(m.coordinates || {}).y, lng = +(m.coordinates || {}).x, block = String(b && b.GEOID);
    if (!BLOCK.test(block) || !isFinite(lat) || !isFinite(lng) || typeof m.matchedAddress !== "string") continue;
    const k = m.matchedAddress + block; if (seen.has(k)) continue; seen.add(k);
    const county = c && CTY.test(String(c.GEOID)) ? String(c.GEOID) : block.slice(0, 5);
    out.push({address: pretty(m.matchedAddress.slice(0, 200)), lat, lng, block, county,
      zip: ZIP5.test(a.zip) ? a.zip : "", st: ST.test(a.state) ? a.state : "",
      countyName: c && typeof c.NAME === "string" ? c.NAME.slice(0, 100) : ""});
  }
  return out;
}
// Start the bridge early (e.g. when the address box gets focus). It contacts no one until a lookup.
const warm = () => { bridge().catch(() => {}); };

const tileXY = (lat, lng, z) => {
  const n = 2 ** z, r = lat * Math.PI / 180;
  return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)];
};
const tileCenter = (x, y, z) => {
  const n = 2 ** z;
  return [(x + .5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / n))) * 180 / Math.PI];
};
const km = (lat1, lng1, lat2, lng2) => Math.hypot((lng2 - lng1) * Math.cos(lat1 * Math.PI / 180) * 111.32, (lat2 - lat1) * 110.57);

/* The FCC square (zoom 14, about 2 km) holding the point.
   -> null if the state's file didn't load, else {asof, found, att:[outdoors, car], vz, tm} in percent.
   A square missing from the file means none of the three carriers filed 4G LTE there. */
async function carriers(st, lat, lng){
  if (!ST.test(st)) return null;
  const d = await json(`data/fcc/tiles/${st}.json`); if (!d || !d.t) return null;
  const z = d.z || 14, [tx, ty] = tileXY(lat, lng, z), a = d.t;
  let x = 0, y = 0, v = null;
  for (let i = 0; i < a.length; i += 3) {
    x += a[i]; y += a[i+1];
    if (y === ty && x === tx) { v = a[i+2]; break; }
    if (y > ty) break;
  }
  const q = []; let w = v || 0;
  for (let j = 0; j < 6; j++) { q.push(w % 21 * 5); w = Math.floor(w / 21); }
  return {asof: d.asof || null, found: v != null, att: [q[0], q[3]], vz: [q[1], q[4]], tm: [q[2], q[5]]};
}

/* Ookla squares (zoom 16, about 600 m) near the point, mobile (m) and home internet (f).
   -> null if the state's file didn't load, else {m: {near, down, up, tests, within}, f: {...}};
   near lists squares within `r` km by distance (falls back to the nearest one within 3 km). */
async function measured(st, lat, lng, r = 1){
  if (!ST.test(st)) return null;
  const d = await json(`data/tiles/${st}.json`); if (!d) return null;
  const [hx, hy] = tileXY(lat, lng, 16), out = {};
  for (const k of ["m", "f"]) {
    const a = d[k] || [], all = [];
    for (let i = 0; i < a.length; i += 5) {
      if (Math.abs(a[i] - hx) > 8 || Math.abs(a[i+1] - hy) > 8) continue;
      const [lo, la] = tileCenter(a[i], a[i+1], 16);
      all.push({d: km(lat, lng, la, lo), here: a[i] === hx && a[i+1] === hy, down: a[i+2], up: a[i+3], tests: a[i+4]});
    }
    all.sort((p, q) => p.d - q.d);
    let near = all.filter(s => s.d <= r || s.here), within = r;
    if (!near.length && all.length && all[0].d <= 3) { near = [all[0]]; within = Math.ceil(all[0].d * 10) / 10; }
    const tests = near.reduce((s, x) => s + x.tests, 0);
    out[k] = {near, within, tests, down: tests ? near.reduce((s, x) => s + x.down * x.tests, 0) / tests : null, up: tests ? near.reduce((s, x) => s + x.up * x.tests, 0) / tests : null};
  }
  return out;
}

window.goaAddr = {geocode, warm, carriers, measured, json, pretty};
}
