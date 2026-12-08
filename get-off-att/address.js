/* Address lookups. Real data only:
   - U.S. Census Bureau geocoder (geocoding.geo.census.gov): one address in, the matched address,
     its coordinates, ZIP, state, 2020 census block and county out. Called straight from the
     browser with JSONP inside a sandboxed iframe (geo.html); the address goes nowhere else.
   - FCC carrier coverage squares, data/fcc/tiles/{cx}-{cy}.json (pipeline/build_fcc_tiles.py)
   - Ookla measured speeds, data/tiles/{m|f}/{cx}-{cy}.json (pipeline/build_ookla.py)
   Both tile sets come in zoom-9 chunks (about 60 km) listed in an index.json (pipeline/shards.py), so a
   lookup downloads a few KB instead of a whole state; map.js loads the same chunks through goaAddr.tiles.
   window.goaAddr = {geocode, warm, carriers, measured, json, pretty, tiles: {index, chunk},
     parse, splitUnit, compose, clean, keyOf, cleanUnit, migrate, forms: {h, w}, STATES} */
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
// Resolves to a list of matches (possibly empty); rejects when the geocoder can't be reached.
// q: one line, or {line1, city, st, zip}. Either way the unit is taken out first (clean, below): only the
// building's street, city, state and ZIP leave the page.
async function geocode(q, ms = 20000){
  const id = ++mid;
  q = clean(q);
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

/* ======== Street addresses: separate fields, and the unit never leaves the page ========
   Five fields with WHATWG autofill tokens (address-line1, address-line2, address-level2, address-level1,
   postal-code). A whole address pasted or typed into the street box is split into them. Secondary unit
   designators (USPS Publication 28, appendix C2) are moved out of the street line before the geocoder
   sees it: our data is looked up by census block, so the unit can't change the results.
   Rule of thumb: when unsure, leave the street alone. A street name is never cut, only a trailing unit. */
const STATES = {AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",
  DC:"District of Columbia",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",
  KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",
  MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",
  NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",
  SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",
  WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",PR:"Puerto Rico"};
const BYNAME = new Map(Object.entries(STATES).map(([k, v]) => [v.toUpperCase(), k]));
const words = s => new Set(s.split(" "));
// Publication 28 C2: designator -> 1 if it needs a number or letter after it ("Apt 4B"), 0 if not ("Rear")
const DESIG = {APARTMENT:1, APT:1, BUILDING:1, BLDG:1, DEPARTMENT:1, DEPT:1, FLOOR:1, FL:1, FLR:1, HANGAR:1, HNGR:1, KEY:1,
  LOT:1, PIER:1, ROOM:1, RM:1, SLIP:1, SPACE:1, SPC:1, STOP:1, SUITE:1, STE:1, TRAILER:1, TRLR:1, UNIT:1,
  BASEMENT:0, BSMT:0, FRONT:0, FRNT:0, LOBBY:0, LBBY:0, LOWER:0, LOWR:0, OFFICE:0, OFC:0, PENTHOUSE:0, PH:0,
  REAR:0, SIDE:0, UPPER:0, UPPR:0};
// Designators that are also everyday street-name words: a unit only right after a street type or direction
// ("12 Main St Lot 4", never "12 Lot Rd", "500 Pier Ave" or "9 Rear Admiral Dr")
const WORDY = words("KEY LOT PIER SLIP STOP SPACE SIDE REAR FRONT LOWER UPPER LOBBY OFFICE BASEMENT HANGAR");
const FLOORW = words("FLOOR FL FLR");
const DIRS = words("N S E W NE NW SE SW NORTH SOUTH EAST WEST NORTHEAST NORTHWEST SOUTHEAST SOUTHWEST");
// Street types. After one, a bare trailing "4B" is a unit ("123 Main St 4B"); roads that carry a route
// number ("County Road 45", "Hwy 72") are told apart below.
const SUFFIX = words("ST STREET AVE AV AVENUE DR DRIVE BLVD BOULEVARD LN LANE CT COURT PL PLACE WAY CIR CIRCLE TER TERRACE " +
  "TRL TRAIL PKWY PARKWAY SQ SQUARE PLZ PLAZA RD ROAD LOOP ALY ALLEY XING CV COVE PT POINT RDG RIDGE HTS PATH WALK ROW RUN");
const ROADNO = words("HWY HIGHWAY RTE ROUTE FM CR SR RR HC BOX COUNTY STATE INTERSTATE I US TWP TOWNSHIP");
const ROADQ = words("COUNTY CO STATE FARM RANCH FOREST TOWNSHIP TWP PARISH PRIVATE");
const ORD = /^\d+(ST|ND|RD|TH)$/;
const up = w => String(w || "").toUpperCase().replace(/\.$/, "");
// "4B", "12", "3-C", "B-12", "200A", "A", "#12" (not street words like "Dr" or "Ave")
const isRange = w => { const u = up(w).replace(/^#/, ""); return u.length > 0 && u.length <= 8 && !SUFFIX.has(u) && !ROADNO.has(u)
  && (/^\d+[A-Z]{0,2}$/.test(u) || /^[A-Z]{1,2}\d*$/.test(u) || /^\d+[-/][A-Z0-9]{1,4}$/.test(u) || /^[A-Z]-\d+$/.test(u)); };
const hasDigit = w => /\d/.test(w);
// A house number (or a grid number like W156N9370) opens the street; without one nothing is stripped
// (PO Box, RR 2 Box 15, HC 1 Box 5, "URB Las Gladiolas" stay as typed)
const isHouse = w => /^[NSEW]?\d[\dA-Z]*([-/]\d+[A-Z]?)?$/i.test(String(w || ""));
const toks = s => String(s).replace(/([A-Za-z.])#/g, "$1 #").trim().split(/\s+/).filter(Boolean);

// One unit starting at t[p] -> the index after it, or -1
function unitAt(t, p){
  const w = t[p], u = up(w);
  if (/^#./.test(w)) return isRange(w) ? p + 1 : -1;
  if (u === "#") return p + 1 < t.length && isRange(t[p + 1]) ? p + 2 : -1;
  if (ORD.test(u) && FLOORW.has(up(t[p + 1]))) return p + 2; // "2nd Floor"
  if (!Object.prototype.hasOwnProperty.call(DESIG, u)) return -1;
  let q = p + 1; const hash = t[q] === "#"; if (hash) q++;
  if (q < t.length && isRange(t[q])) return q + 1;
  return DESIG[u] || hash ? -1 : q;
}
// Units from t[p] to the very end ("Bldg 5 Apt 2")
function chainAt(t, p){ let q = p; while (q < t.length) { const r = unitAt(t, q); if (r < 0) return false; q = r; } return q > p; }
// May a unit start at t[p] of this street line?
function canStart(t, p){
  if (p < 2 || !isHouse(t[0])) return false;
  const u = up(t[p]), prev = up(t[p - 1]);
  if (u[0] === "#") return !ROADNO.has(prev) && prev !== "RD" && prev !== "ROAD"; // "County Road #4", "Hwy #12"
  if (WORDY.has(u)) return SUFFIX.has(prev) || DIRS.has(prev) || (hasDigit(prev) && ROADNO.has(up(t[p - 2])));
  return true;
}
// Is a comma-separated piece a unit by itself ("Apt 4B", "#12", "4B")?
function unitSeg(s){ const t = toks(s); return t.length > 0 && (chainAt(t, 0) || (t.length === 1 && isRange(t[0]) && hasDigit(t[0]))); }

// "123 Main St Apt 4B" -> {street: "123 Main St", unit: "Apt 4B"}; anything it isn't sure of stays in street
function splitUnit(line){
  const segs = String(line || "").split(",").map(s => s.trim()).filter(Boolean), units = [];
  // trailing comma pieces that are units: "123 Main St, Apt 4B", "123 Main St, 4B"
  while (segs.length > 1 && unitSeg(segs[segs.length - 1]) && isHouse(toks(segs[0])[0])) units.unshift(segs.pop());
  const last = segs.length ? toks(segs[segs.length - 1]) : [], n = last.length;
  let cut = -1;
  for (let p = 2; p < n; p++) if (canStart(last, p) && chainAt(last, p)) { cut = p; break; }
  // a bare "4B" after a street type: "123 Main St 4B", "123 Main St NW 4B"
  if (cut < 0 && n >= 4 && isHouse(last[0]) && isRange(last[n - 1]) && hasDigit(last[n - 1]) && !ORD.test(up(last[n - 1]))) {
    let s = n - 2; if (DIRS.has(up(last[s])) && s >= 3) s--;
    const sx = up(last[s]);
    if (s >= 2 && SUFFIX.has(sx) && !((sx === "RD" || sx === "ROAD") && ROADQ.has(up(last[s - 1])))) cut = n - 1;
  }
  if (cut >= 0) { units.unshift(last.slice(cut).join(" ")); segs[segs.length - 1] = last.slice(0, cut).join(" "); }
  return {street: segs.join(", "), unit: units.join(" ")};
}

// The ZIP and the state off the end of a one-line address
const ZIPEND = /(?:^|[\s,]+)(\d{5})(?:-\d{4})?\s*$/;
const NAMESRE = new RegExp(`(?:^|[\\s,])(${[...BYNAME.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/ /g, "\\s+")).join("|")}|[A-Z]{2})\\s*$`, "i");
// Without a comma or ZIP, a 2-letter state needs a street type earlier and a city between ("12 Oak Ct" is not Connecticut)
function cityBefore(t){ for (let i = 2; i < t.length - 1; i++) if (SUFFIX.has(up(t[i])) || ROADNO.has(up(t[i]))) return true; return false; }

/* One line -> {line1, line2, city, st, zip}. Whatever it can't place stays in line1, as typed. */
function parse(text){
  let s = String(text || "").replace(/\s*[\r\n]+\s*/g, ", ").replace(/\bD\.\s?C\./gi, "DC").replace(/\s+/g, " ").replace(/[\s,;]+$/, "").trim();
  const out = {line1: "", line2: "", city: "", st: "", zip: ""};
  if (/^\d{5}(-\d{4})?$/.test(s)) { out.line1 = s; return out; } // a bare ZIP is the caller's business
  let m = s.match(ZIPEND);
  if (m && m.index > 0) { out.zip = m[1]; s = s.slice(0, m.index).replace(/[\s,]+$/, ""); }
  m = s.match(NAMESRE);
  const at = m ? m.index + m[0].indexOf(m[1]) : 0;
  if (at > 0) {
    const raw = m[1].replace(/\s+/g, " ").toUpperCase(), code = raw.length === 2 ? (STATES[raw] ? raw : "") : BYNAME.get(raw) || "";
    const before = s.slice(0, at), comma = /,\s*$/.test(before), pieces = before.split(",").filter(x => x.trim()).length;
    // A full state name needs a ZIP, or a city before it ("…, Washington" alone is a city); a 2-letter code
    // needs a comma before it or anywhere earlier, a ZIP after it, or a city between it and the street
    const ok = code && (raw.length === 2 ? (comma || out.zip || before.includes(",") || cityBefore(toks(before))) : (out.zip || (comma && pieces >= 2)));
    if (ok) { out.st = code; s = before.replace(/[\s,]+$/, ""); }
  }
  let segs = s.split(",").map(x => x.trim()).filter(Boolean);
  if (segs.length > 1) {
    // the last piece is the city, unless it is a unit or a street (starts with a house number)
    const lastSeg = segs[segs.length - 1];
    if (!unitSeg(lastSeg) && !isHouse(toks(lastSeg)[0])) out.city = segs.pop();
  } else if (segs.length === 1 && (out.st || out.zip)) {
    // no commas: "123 Main St Apt 4B Huntsville AL" -> the city follows the street type, direction and unit
    const t = toks(segs[0]);
    for (let i = 2; i < t.length - 1; i++) {
      const u = up(t[i]);
      if (!SUFFIX.has(u) && !ROADNO.has(u)) continue;
      let j = i + 1;
      // a route number ("Hwy 72", "County Road 45") or a bare unit ("Main St 4B"): street side either way
      if (j < t.length - 1 && hasDigit(t[j]) && isRange(t[j])) j++;
      if (j < t.length && DIRS.has(up(t[j]))) j++; // a trailing direction is the street's, never a city
      for (let r; j < t.length && (r = unitAt(t, j)) > 0 && r < t.length;) j = r;
      if (j < t.length) { out.city = t.slice(j).join(" "); segs = [t.slice(0, j).join(" ")]; }
      break;
    }
  }
  const sp = splitUnit(segs.join(", "));
  out.line1 = sp.street; out.line2 = sp.unit;
  return out;
}
// {line1, city, st, zip} -> "123 Main St, Huntsville, AL 35805". Never the unit.
function compose(f){
  const line1 = splitUnit(f && f.line1).street;
  if (!line1) return "";
  return [line1, String(f.city || "").trim(), [String(f.st || "").trim(), String(f.zip || "").trim()].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}
// What the geocoder gets for any input: one clean line without the unit
function clean(q){
  if (q && typeof q === "object") return compose(q);
  const s = String(q || "").trim();
  return /^\d{5}(-\d{4})?$/.test(s) ? s : compose(parse(s)) || s;
}
// A matched place (geo) as the fields hold it, for "is this still the address we looked up?"
const keyOf = g => compose(migrate(typeof g === "string" ? {address: g} : g) || {});
// A unit for display and storage: short, plain characters only
const cleanUnit = u => typeof u === "string" ? u.replace(/[^\w #./-]/g, "").replace(/\s+/g, " ").trim().slice(0, 40) : "";
// A saved place, old shape (one line in geo.address) or new (plus geo.unit) -> the five fields
function migrate(g){
  if (!g || typeof g !== "object" || typeof g.address !== "string") return null;
  const f = parse(g.address.slice(0, 200));
  return {line1: f.line1, line2: cleanUnit(g.unit) || cleanUnit(f.line2), city: f.city,
    st: f.st || (ST.test(g.st) ? g.st : ""), zip: f.zip || (ZIP5.test(g.zip) ? g.zip : "")};
}

/* The two address forms: hero (h-) and wizard (w-). Fields: {p}-addr, -unit, -city, -st, -zip. */
function form(p){
  const el = k => document.getElementById(p + "-" + k);
  const K = {line1: "addr", line2: "unit", city: "city", st: "st", zip: "zip"};
  const val = k => { const e = el(K[k]); return e ? String(e.value || "").trim() : ""; };
  const put = (k, v) => {
    const e = el(K[k]); if (!e || v == null) return;
    v = String(v);
    if (e.tagName === "SELECT") {
      if (v && STATES[v] && ![...e.options].some(o => o.value === v)) e.add(new Option(STATES[v], v));
      if (!v || [...e.options].some(o => o.value === v)) e.value = v;
    }
    else e.value = k === "zip" ? v.replace(/\D/g, "").slice(0, 5) : v;
  };
  const F = {
    get: () => ({line1: val("line1"), line2: val("line2"), city: val("city"), st: val("st"), zip: val("zip")}),
    set(o){ for (const k in K) if (o && o[k] != null) put(k, o[k]); },
    // Forget the street (Another address, ZIP only); the ZIP and state stay
    clear(){ put("line1", ""); put("line2", ""); put("city", ""); },
    // A whole address in the street box goes to its fields; a unit moves to the unit box
    normalize(){
      const f = F.get();
      if (!f.line1 || /^\d{5}(-\d{4})?$/.test(f.line1)) return;
      const P = parse(f.line1);
      if (!P.line1) return;
      F.set({line1: P.line1, city: P.city || null, st: P.st || null, zip: P.zip || null, line2: P.line2 && !f.line2 ? P.line2 : null});
    },
    // The one line the geocoder gets ("" without a street)
    query(){ F.normalize(); const f = F.get(); return f.line1 ? compose(f) : ""; },
    key(){ const f = F.get(); return f.line1 ? compose(f) : ""; },
    unit(){ const f = F.get(); return cleanUnit(f.line2 || splitUnit(f.line1).unit); },
  };
  const street = el("addr");
  if (street) {
    // Pasting a whole address ("123 Main St Apt 4B, Huntsville, AL 35805") fills every field at once
    street.addEventListener("paste", e => {
      const t = e.clipboardData && e.clipboardData.getData("text");
      const all = !street.value || (street.selectionStart === 0 && street.selectionEnd === street.value.length);
      if (!t || !all) return;
      const P = parse(t);
      if (!P.line1 || !(P.city || P.st || P.zip || P.line2)) return;
      e.preventDefault();
      F.set({line1: P.line1, line2: P.line2 || null, city: P.city || null, st: P.st || null, zip: P.zip || null});
      street.dispatchEvent(new Event("input", {bubbles: true}));
    });
    street.addEventListener("change", F.normalize);
  }
  // Typing in a field clears its error mark; the ZIP keeps digits only
  for (const k of ["unit", "city", "st", "zip"]) { const e = el(k); if (e) e.addEventListener(e.tagName === "SELECT" ? "change" : "input", () => e.removeAttribute("aria-invalid")); }
  const z = el("zip"); if (z && p === "h") z.addEventListener("input", () => { const v = z.value.replace(/\D/g, "").slice(0, 5); if (v !== z.value) z.value = v; });
  return F;
}
const forms = {h: form("h"), w: form("w")};
// The hero estimator's ZIP fills the street form's ZIP, unless the visitor typed one there
{
  const ez = document.getElementById("e-zip"), hz = document.getElementById("h-zip");
  if (ez && hz) {
    let own = false;
    hz.addEventListener("input", e => { if (e.isTrusted) own = !!hz.value; });
    const pre = () => { const v = ez.value.replace(/\D/g, ""); if (v.length === 5 && (!own || !hz.value)) hz.value = v; };
    ez.addEventListener("input", pre); ez.addEventListener("change", pre);
    addEventListener("DOMContentLoaded", pre);
  }
  // The wizard's state list (built by app.js) gets Puerto Rico, which the address forms accept
  addEventListener("DOMContentLoaded", () => {
    const s = document.getElementById("w-st");
    if (s && ![...s.options].some(o => o.value === "PR")) s.add(new Option("Puerto Rico", "PR"));
  });
}

window.goaAddr = {geocode, warm, carriers, measured, json, pretty, tiles: {index, chunk},
  parse, splitUnit, compose, clean, keyOf, cleanUnit, migrate, forms, STATES};
}
