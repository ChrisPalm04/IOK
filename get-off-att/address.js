/* Address lookups. Real data only:
   - U.S. Census Bureau geocoder (geocoding.geo.census.gov): one address in, the matched address,
     its coordinates, ZIP, state, 2020 census block and county out. Called straight from the
     browser with JSONP inside a sandboxed iframe (geo.html); the address goes nowhere else.
   - FCC carrier coverage squares, data/fcc/tiles/{cx}-{cy}.json (pipeline/build_fcc_tiles.py)
   - Ookla measured speeds, data/tiles/{m|f}/{cx}-{cy}.json (pipeline/build_ookla.py)
   Both tile sets come in zoom-9 chunks (about 60 km) listed in an index.json (pipeline/shards.py), so a
   lookup downloads a few KB instead of a whole state; map.js loads the same chunks through goaAddr.tiles.
   window.goaAddr = {geocode, warm, carriers, measured, json, pretty, tiles: {index, chunk}} */
{
const cache = new Map();
// ?v=<content hash> from data/version.json (perf fix 5); shared with map.js and fixed.js
const goaV = window.goaV || (window.goaV = (() => {
  let P = null;
  const VER = /^data\/(tiles|fcc|fixed)\/|^data\/(places|zip2county)\.json$/;
  return url => {
    if (!VER.test(url)) return Promise.resolve([url, undefined]);
    P = P || fetch("data/version.json", {cache: "no-cache"}).then(r => r.ok ? r.json() : null)
      .then(j => j && j.data && typeof j.data === "object" ? j.data : null).catch(() => null);
    return P.then(m => {
      let k = "";
      if (m) for (const p in m) if (url.startsWith(p) && p.length > k.length && /^[\w.-]{1,40}$/.test(String(m[p]))) k = p;
      return k ? [url + "?v=" + m[k], undefined] : [url, {cache: "no-cache"}];
    });
  };
})());
// One fetch per file per page; null when the file is missing or broken
const json = url => {
  if (!cache.has(url)) cache.set(url, goaV(url).then(([u, o]) => fetch(u, o)).then(r => r.ok ? r.json() : null).catch(() => null));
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
let bridgeP = null, bridgeF = null, bridgeOff = null, mid = 0;
const pend = new Map();
// Drop the frame so the next lookup builds a fresh one (SR-03): after a timeout, or when the frame
// navigates, reloads or is removed, a kept frame would never answer again.
function resetBridge(f){
  if (f && f !== bridgeF) return;
  if (bridgeOff) bridgeOff();
  if (bridgeF) bridgeF.remove();
  bridgeP = bridgeF = bridgeOff = null;
  for (const [id, p] of pend) { pend.delete(id); p.reject(new Error("unreachable")); } // they would never be answered
}
function bridge(){
  if (bridgeP && bridgeF && bridgeF.isConnected) return bridgeP;
  if (bridgeP) resetBridge();
  bridgeP = new Promise((res, rej) => {
    const f = document.createElement("iframe");
    bridgeF = f;
    f.setAttribute("sandbox", "allow-scripts"); f.src = "geo.html"; f.hidden = true; f.tabIndex = -1; f.title = "Census geocoder";
    f.setAttribute("aria-hidden", "true");
    let ready = false;
    const t = setTimeout(() => { resetBridge(f); rej(new Error("unreachable")); }, 10000);
    // a second load means geo.html navigated or reloaded: its ready state and pending replies are gone
    let loads = 0;
    f.addEventListener("load", () => { if (++loads > 1) resetBridge(f); });
    const onMsg = e => {
      if (e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      if (e.data.ready) { if (!ready) { ready = true; clearTimeout(t); res(f); } return; }
      const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id);
      let d = null; try { d = e.data.ok && typeof e.data.d === "string" ? JSON.parse(e.data.d) : null; } catch (err) { d = null; }
      d && typeof d === "object" ? p.resolve(d) : p.reject(new Error("unreachable"));
    };
    addEventListener("message", onMsg);
    bridgeOff = () => { clearTimeout(t); removeEventListener("message", onMsg); };
    document.body.appendChild(f);
  });
  return bridgeP;
}
const BLOCK = /^\d{15}$/, CTY = /^\d{5}$/, ST = /^[A-Z]{2}$/, ZIP5 = /^\d{5}$/;
// Resolves to a list of matches (possibly empty); rejects when the geocoder can't be reached
async function geocode(q, ms = 20000){
  const id = ++mid;
  const d = await new Promise((resolve, reject) => {
    // a lookup that times out also retires the frame: the next one starts from a fresh bridge (SR-03)
    const t = setTimeout(() => { pend.delete(id); resetBridge(); reject(new Error("timeout")); }, ms);
    pend.set(id, {resolve: v => { clearTimeout(t); resolve(v); }, reject: e => { clearTimeout(t); reject(e); }});
    bridge().then(f => { if (pend.has(id) && f.contentWindow) f.contentWindow.postMessage({id, q: String(q).slice(0, 300)}, "*"); else if (pend.has(id)) { pend.delete(id); resetBridge(f); reject(new Error("unreachable")); } },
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

/* Tile chunks. kind "m" / "f" = Ookla mobile / home squares (zoom 16), "c" = FCC carrier squares (zoom 14).
   index(kind) -> Promise<{z, tz, asof, has: Set of chunk keys}|null>; key = cy * 2**z + cx.
   chunk(kind, cx, cy) -> Promise<decoded|null>: x, y (absolute tile numbers, Int32Array), then
   d, u, n (Ookla) or q: six Uint8Array of 0..20 (FCC: att, vz, tm outdoors, then in a car). */
const IDX = {m: "data/tiles/index.json", f: "data/tiles/index.json", c: "data/fcc/tiles/index.json"};
const indexes = new Map(), chunks = new Map();
function index(kind){
  if (!indexes.has(kind)) indexes.set(kind, json(IDX[kind]).then(ix => {
    const a = ix && (kind === "c" ? ix.k : ix[kind]);
    if (!Array.isArray(a) || !(Number.isInteger(ix.z) && Number.isInteger(ix.tz) && ix.z > 0 && ix.z < ix.tz && ix.tz <= 20)) return null;
    let k = 0; const has = new Set();
    for (const d of a) { if (!Number.isInteger(d) || d < 0 || (d === 0 && has.size)) return null; k += d; has.add(k); }
    return {z: ix.z, tz: ix.tz, asof: typeof ix.asof === "string" ? ix.asof : null, has};
  }));
  return indexes.get(kind);
}
// A malformed chunk decodes to null ("couldn't load"), never to squares outside the chunk or a throw (SR-09)
function decode(c, sh, cx, cy, kind){
  const xs = c.x, ys = c.y, side = 1 << sh;
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length !== ys.length || xs.length > side * side) return null;
  const N = xs.length, x = new Int32Array(N), y = new Int32Array(N), x0 = cx << sh, y0 = cy << sh;
  let px = 0, py = 0;
  for (let i = 0; i < N; i++) {
    const a = xs[i], b = ys[i];
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return null;
    if (b) px = 0; py += b; px += a;
    if (px >= side || py >= side) return null;
    x[i] = x0 + px; y[i] = y0 + py;
  }
  const col = (a, T, max) => {
    if (!Array.isArray(a) || a.length !== N) return null;
    const o = new T(N);
    for (let i = 0; i < N; i++) { const v = a[i]; if (typeof v !== "number" || !(v >= 0 && v <= max)) return null; o[i] = v; }
    return o;
  };
  if (kind === "c") {
    const q = Array.isArray(c.q) && c.q.length === 6 ? c.q.map(a => col(a, Uint8Array, 20)) : [null];
    return q.every(Boolean) ? {x, y, q, asof: typeof c.asof === "string" ? c.asof : null} : null;
  }
  const d = col(c.d, Float32Array, 1e6), u = col(c.u, Float32Array, 1e6), n = col(c.n, Float32Array, 1e9);
  return d && u && n ? {x, y, d, u, n} : null;
}
async function chunk(kind, cx, cy){
  const ix = await index(kind); if (!ix) return null;
  const key = cy * 2 ** ix.z + cx;
  if (!ix.has.has(key)) return {x: new Int32Array(0), y: new Int32Array(0), empty: true};
  const id = kind + ":" + key;
  if (!chunks.has(id)) {
    const url = kind === "c" ? `data/fcc/tiles/${cx}-${cy}.json` : `data/tiles/${kind}/${cx}-${cy}.json`;
    const p = json(url).then(c => { cache.delete(url); return c && typeof c === "object" ? decode(c, ix.tz - ix.z, cx, cy, kind) : null; });
    chunks.set(id, p);
    p.then(v => { if (!v) chunks.delete(id); });
    // keep memory bounded on long map sessions (oldest first)
    if (chunks.size > 240) for (const k of [...chunks.keys()].slice(0, 40)) chunks.delete(k);
  }
  return chunks.get(id);
}

/* The FCC square (zoom 14, about 2 km) holding the point.
   -> null if the data didn't load, else {asof, found, att:[outdoors, car], vz, tm} in percent.
   A square missing from the data means none of the three carriers filed 4G LTE there. */
async function carriers(st, lat, lng){
  if (!ST.test(st)) return null;
  const ix = await index("c"); if (!ix) return null;
  const [tx, ty] = tileXY(lat, lng, ix.tz), sh = ix.tz - ix.z;
  const d = await chunk("c", tx >> sh, ty >> sh); if (!d) return null;
  let i = -1;
  for (let j = 0; j < d.x.length; j++) if (d.x[j] === tx && d.y[j] === ty) { i = j; break; }
  const q = i < 0 ? [0,0,0,0,0,0] : d.q.map(a => a[i] * 5);
  return {asof: ix.asof || d.asof || null, found: i >= 0, att: [q[0], q[3]], vz: [q[1], q[4]], tm: [q[2], q[5]]};
}

/* Ookla squares (zoom 16, about 600 m) near the point, mobile (m) and home internet (f).
   -> null if the data didn't load, else {m: {near, down, up, tests, within}, f: {...}};
   near lists squares within `r` km by distance (falls back to the nearest one within 3 km). */
async function measured(st, lat, lng, r = 1){
  if (!ST.test(st)) return null;
  const ix = await index("m"); if (!ix) return null;
  const [hx, hy] = tileXY(lat, lng, 16), sh = 16 - ix.z, out = {};
  // every chunk within 8 squares of the point (1 to 4 chunks)
  const keys = new Set();
  for (const dx of [-8, 8]) for (const dy of [-8, 8]) keys.add(((hx + dx) >> sh) + "," + ((hy + dy) >> sh));
  const ks = [...keys].map(k => k.split(",").map(Number));
  const got = await Promise.all(["m", "f"].map(k => Promise.all(ks.map(([cx, cy]) => chunk(k, cx, cy)))));
  if (got.some(l => l.some(c => !c))) return null;
  ["m", "f"].forEach((k, ki) => {
    const all = [];
    for (const a of got[ki]) for (let i = 0; i < a.x.length; i++) {
      if (Math.abs(a.x[i] - hx) > 8 || Math.abs(a.y[i] - hy) > 8) continue;
      const [lo, la] = tileCenter(a.x[i], a.y[i], 16);
      all.push({d: km(lat, lng, la, lo), here: a.x[i] === hx && a.y[i] === hy, down: a.d[i], up: a.u[i], tests: a.n[i]});
    }
    all.sort((p, q) => p.d - q.d);
    let near = all.filter(s => s.d <= r || s.here), within = r;
    if (!near.length && all.length && all[0].d <= 3) { near = [all[0]]; within = Math.ceil(all[0].d * 10) / 10; }
    const tests = near.reduce((s, x) => s + x.tests, 0);
    out[k] = {near, within, tests, down: tests ? near.reduce((s, x) => s + x.down * x.tests, 0) / tests : null, up: tests ? near.reduce((s, x) => s + x.up * x.tests, 0) / tests : null};
  });
  return out;
}

window.goaAddr = {geocode, warm, carriers, measured, json, pretty, tiles: {index, chunk}};
}
