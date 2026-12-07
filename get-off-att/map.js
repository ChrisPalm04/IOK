/* Coverage explorer. Real data only:
   - Ookla open speed-test tiles (about 600 m squares), aggregated to counties by pipeline/build_ookla.py
   - Census county boundaries, ZIP-to-county and place points
   - FCC carrier coverage by county from pipeline/build_fcc.py: share of land with 4G LTE or better,
     as each carrier filed it with the FCC's Broadband Data Collection */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => n == null || !isFinite(+n) ? "–" : (+n).toLocaleString("en-US");
// Data files are rendered into HTML: coerce every figure to a number (or null) once, at load (SEC-01)
const nums = a => Array.isArray(a) ? a.map(v => v == null || !isFinite(+v) ? null : +v) : null;
const rm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const say = t => { const e = $("cmapSr"); if (e) e.textContent = t; };
// Census place names keep their legal suffix ("Huntsville city"); drop it for display
const placeName = n => String(n).replace(/ (city|town|village|CDP|borough|municipality)$/i, "");
const BINS = {
  d: {lim:[25,100,200,400], unit:"Mbps", lab:["Under 25","25–100","100–200","200–400","400+"], hi:true},
  u: {lim:[5,20,50,100], unit:"Mbps", lab:["Under 5","5–20","20–50","50–100","100+"], hi:true},
  l: {lim:[25,35,50,80], unit:"ms", lab:["Under 25","25–35","35–50","50–80","80+"], hi:false},
  cov: {lim:[25,50,75,90], unit:"of land covered", lab:["Under 25%","25–50%","50–75%","75–90%","90%+"], hi:true},
  gap: {lim:[-10,-3,3,10], unit:"best rival vs AT&T, % of land", lab:["AT&T 10+ pts ahead","AT&T 3–10 ahead","Within 3 pts","Rival 3–10 ahead","Rival 10+ ahead"], hi:true}
};
const CARRIERS = {att:"AT&T", vz:"Verizon", tm:"T-Mobile"};
const MEASURES = {
  m: [["d","Download"],["u","Upload"],["l","Latency"]],
  c: [["gap","Best rival vs AT&T"],["att","AT&T"],["vz","Verizon"],["tm","T-Mobile"]]
};
MEASURES.f = MEASURES.m;
const COL = ["#c20025","#f08a24","#f2c94c","#6cc27a","#0a8f52"];
const IDX = {d:0,u:1,l:2};
const box = $("cmap"), cv = $("cmapCanvas"), ctx = cv.getContext("2d"), status = $("cmapStatus");
let W = 0, H = 0, DPR = 1, T = d3.zoomIdentity, proj, path, counties, states, byId = new Map(), stats = {}, zips = {}, places = [];
let pin = null, pending = null, topoRef = null, P2 = null, CSS = null, lookupsP = null;
let fccTried = false, layer = "m", metric = "d", where = 0, sel = null, sel2 = null, raf = 0, fcc = null;
const tileCache = new Map(), cTileCache = new Map(), loading = new Set();

const binKey = () => layer === "c" ? (metric === "gap" ? "gap" : "cov") : metric;
const binOf = v => { const b = BINS[binKey()]; let i = b.lim.findIndex(x => v < x); if (i < 0) i = 4; return b.hi ? i : 4 - i; };
const colorFor = v => v == null ? null : COL[binOf(v)];
// FCC value for a county under the current carrier measure; null when the FCC has nothing for it
function carrierVal(id){
  const c = fcc && fcc[id]; if (!c) return null;
  if (metric !== "gap") return c[metric][where];
  return Math.max(c.vz[where], c.tm[where]) - c.att[where];
}
function countyVal(id){
  if (layer === "c") return carrierVal(id);
  const s = stats[id]?.[layer]; return s ? s[IDX[metric]] : null;
}

function legend(){
  const b = BINS[binKey()], order = b.hi ? [0,1,2,3,4] : [4,3,2,1,0];
  const unit = layer === "c" ? (metric === "gap" ? b.unit : `${CARRIERS[metric]}, ${b.unit}`) + (where ? ", in a car" : ", outdoors") : b.unit;
  $("cmapLegend").innerHTML = order.map((ci,k) => `<span><i style="background:${COL[ci]}"></i>${esc(b.lab[k])}</span>`).join("") + `<span class="u">${esc(unit)}</span><span><i class="nd"></i>${layer === "c" ? "No FCC data" : "No tests"}</span>`;
}

function size(){
  const r = box.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
  if (states) { proj = d3.geoAlbersUsa().fitExtent([[12,12],[W-12,H-12]], states); path = d3.geoPath(proj, ctx); tileCache.forEach(t => t.proj = null); cTileCache.forEach(t => t.proj = null); buildP2(); }
  draw();
}
/* Project the topology's arcs once per map size and keep each county, the county borders and the
   states as Path2D, so a frame only fills cached paths (docs/audits/performance.md fix 1). */
function buildP2(){
  const t = {type: topoRef.type, objects: topoRef.objects}, [sx, sy] = topoRef.transform.scale, [tx, ty] = topoRef.transform.translate;
  t.arcs = topoRef.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return proj([x*sx+tx, y*sy+ty]) || [NaN, NaN]; }); });
  const mk = g => { const p = new Path2D(); d3.geoPath(null, p)(g); return p; };
  const fs = topojson.feature(t, t.objects.counties).features;
  P2 = {c: new Map(fs.map(f => [f.properties.GEOID, mk(f)])), borders: mk(topojson.mesh(t, t.objects.counties)), states: mk(topojson.feature(t, t.objects.states))};
}
// Theme colours are read once, and again only when the colour scheme changes
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { CSS = null; draw(); });

function tilePoly(x, y, n = 65536){
  const lon0 = x / n * 360 - 180, lon1 = (x + 1) / n * 360 - 180;
  const lat = yy => Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / n))) * 180 / Math.PI;
  const a = proj([lon0, lat(y)]), c = proj([lon1, lat(y + 1)]);
  return a && c ? [a[0], a[1], c[0] - a[0], c[1] - a[1]] : null;
}
function projectTiles(t){
  const out = {m: [], f: []};
  for (const k of ["m","f"]) { const a = t[k]; for (let i = 0; i < a.length; i += 5) { const r = tilePoly(a[i], a[i+1]); if (r) out[k].push(r[0], r[1], r[2], r[3], a[i+2], a[i+3], a[i+4]); } }
  t.proj = out;
}
// FCC carrier squares: decode deltas and packed values once, project per map size
function projectCTiles(t){
  // 14 numbers per square: four projected corners, then six values in percent
  const a = t.t, out = [], n = 1 << t.z, lat = yy => Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / n))) * 180 / Math.PI;
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i += 3) {
    x += a[i]; y += a[i+1]; let v = a[i+2];
    const l0 = x / n * 360 - 180, l1 = (x + 1) / n * 360 - 180, t0 = lat(y), t1 = lat(y + 1);
    const p = [proj([l0, t0]), proj([l1, t0]), proj([l1, t1]), proj([l0, t1])];
    if (p.some(q => !q)) continue;
    for (const q of p) out.push(q[0], q[1]);
    for (let j = 0; j < 6; j++) { out.push(v % 21 * 5); v = Math.floor(v / 21); }
  }
  t.proj = out;
}
const CI = {att:0, vz:1, tm:2};
function squareVal(a, i){
  const o = i + 8 + where * 3;
  return metric === "gap" ? Math.max(a[o+1], a[o+2]) - a[o] : a[o + CI[metric]];
}

function draw(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
function paint(){
  if (!counties) return;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  ctx.setTransform(DPR*T.k,0,0,DPR*T.k,DPR*T.x,DPR*T.y);
  const showTiles = T.k >= 5 && (layer === "c" ? cTileCache.size > 0 : metric !== "l");
  if (!CSS) { const css = id => getComputedStyle($(id)).color; CSS = [css("cmapNd"), css("cmapCl"), css("cmapSl")]; }
  const [nd, cl, sl] = CSS;
  for (const f of counties.features) {
    const v = countyVal(f.id), p = P2.c.get(f.id); if (!p) continue;
    ctx.fillStyle = v != null ? colorFor(v) : nd;
    ctx.globalAlpha = showTiles && v != null ? .22 : 1; ctx.fill(p); ctx.globalAlpha = 1;
  }
  if (showTiles && layer === "c") {
    // one path per color bin; a same-color hairline stroke closes the seams between squares
    const bins = COL.map(() => new Path2D());
    for (const t of cTileCache.values()) {
      if (!t.proj) projectCTiles(t);
      const a = t.proj;
      for (let i = 0; i < a.length; i += 14) {
        const b = bins[binOf(squareVal(a, i))];
        b.moveTo(a[i], a[i+1]); b.lineTo(a[i+2], a[i+3]); b.lineTo(a[i+4], a[i+5]); b.lineTo(a[i+6], a[i+7]); b.closePath();
      }
    }
    ctx.lineWidth = .6 / T.k; ctx.lineJoin = "miter";
    bins.forEach((b, k) => { ctx.fillStyle = ctx.strokeStyle = COL[k]; ctx.fill(b); ctx.stroke(b); });
  } else if (showTiles) {
    for (const [st, t] of tileCache) {
      if (!t.proj) projectTiles(t);
      const a = t.proj[layer], mi = metric === "d" ? 4 : metric === "u" ? 5 : -1;
      if (mi < 0) continue;
      const pad = .35 / T.k;
      for (let i = 0; i < a.length; i += 7) { ctx.fillStyle = colorFor(a[i+mi]); ctx.fillRect(a[i]-pad, a[i+1]-pad, a[i+2]+2*pad, a[i+3]+2*pad); }
    }
  }
  ctx.lineWidth = .5 / T.k; ctx.strokeStyle = cl;
  if (T.k > 2.2 || !showTiles) ctx.stroke(P2.borders);
  ctx.lineWidth = 1.2 / T.k; ctx.strokeStyle = sl;
  ctx.stroke(P2.states);
  if (sel) { ctx.lineWidth = 2.5 / T.k; ctx.strokeStyle = "#0c0d10"; ctx.beginPath(); path(sel); ctx.stroke(); ctx.lineWidth = 1.2 / T.k; ctx.strokeStyle = "#fff"; ctx.stroke(); }
  // the looked-up address: a red dot with a white ring, constant size on screen
  const pp = pin && proj([pin[1], pin[0]]);
  if (pp) { ctx.beginPath(); ctx.arc(pp[0], pp[1], 7 / T.k, 0, 2 * Math.PI); ctx.fillStyle = "#e4002b"; ctx.fill(); ctx.lineWidth = 2.5 / T.k; ctx.strokeStyle = "#fff"; ctx.stroke(); }
}

// One download and one parse per file, shared with address.js when it is loaded
const getJSON = url => window.goaAddr ? goaAddr.json(url) : fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
async function loadTiles(st){
  if (!/^[A-Z]{2}$/.test(st || "")) return;
  if (layer === "c") return loadCTiles(st);
  if (tileCache.has(st) || loading.has(st)) return;
  loading.add(st); status.textContent = `Loading street-level tests for ${st}…`;
  try { const t = await getJSON(`data/tiles/${st}.json`); if (!t) throw 0; tileCache.set(st, t); if (tileCache.size > 4) tileCache.delete(tileCache.keys().next().value); }
  catch (e) { status.textContent = `Couldn't load tiles for ${st}.`; say(status.textContent); loading.delete(st); draw(); return; }
  loading.delete(st); status.textContent = ""; draw();
}
async function loadCTiles(st){
  const key = "c:" + st;
  if (cTileCache.has(st) || loading.has(key)) return;
  loading.add(key); status.textContent = `Loading carrier coverage squares for ${st}…`;
  try { const t = await getJSON(`data/fcc/tiles/${st}.json`); if (!t) throw 0; cTileCache.set(st, t); if (cTileCache.size > 4) cTileCache.delete(cTileCache.keys().next().value); status.textContent = ""; }
  catch (e) { status.textContent = `Couldn't load carrier squares for ${st}.`; say(status.textContent); }
  loading.delete(key); draw();
}
function visibleStates(){
  const out = [];
  for (const f of states.features) {
    const [[x0,y0],[x1,y1]] = d3.geoPath(proj).bounds(f);
    const a = T.apply([x0,y0]), b = T.apply([x1,y1]);
    if (b[0] > 0 && a[0] < W && b[1] > 0 && a[1] < H) out.push(f.properties.ST);
  }
  return out;
}

function zoomTo(f, pad = .82){
  const [[x0,y0],[x1,y1]] = d3.geoPath(proj).bounds(f);
  const k = Math.min(300, pad / Math.max((x1-x0)/W, (y1-y0)/H));
  const t = d3.zoomIdentity.translate(W/2, H/2).scale(k).translate(-(x0+x1)/2, -(y0+y1)/2);
  d3.select(cv).transition().duration(rm() ? 0 : 750).call(zoom.transform, t);
}
function zoomPoint(lon, lat, k = 60){
  const p = proj([lon, lat]); if (!p) return;
  d3.select(cv).transition().duration(rm() ? 0 : 750).call(zoom.transform, d3.zoomIdentity.translate(W/2, H/2).scale(k).translate(-p[0], -p[1]));
}
function countyAt(lon, lat){ return counties.features.find(f => d3.geoContains(f, [lon, lat])); }

function row(lbl, s, i, unit){ return `<div class="kv"><span>${lbl}</span><b class="num">${s ? fmt(s[i]) + " " + unit : "–"}</b></div>`; }
const asOf = () => !/^\d{4}-\d{2}-\d{2}$/.test(fcc._asof || "") ? "" : new Date(fcc._asof + "T12:00:00").toLocaleDateString("en-US", {month:"long", day:"numeric", year:"numeric"});
function carrierRows(id){
  if (!fcc) return `<p class="meta">Loading the FCC's carrier coverage filings…</p>`;
  const c = fcc[id];
  if (!c) return `<p class="meta">The FCC's summary lists no mobile coverage filings for this county.</p>`;
  const best = Math.max(c.vz[0], c.tm[0]), gap = Math.round(best - c.att[0]) || 0;
  const rows = Object.keys(CARRIERS).map(k => `<div class="kv${k === "att" ? " kv-att" : ""}"><span>${esc(CARRIERS[k])}</span><b class="num">${fmt(c[k][0])}% <span class="meta">· ${fmt(c[k][1])}%</span></b></div>`).join("");
  const verdict = gap >= 3 ? `${best === c.vz[0] ? "Verizon" : "T-Mobile"} claims ${gap} points more of this county than AT&amp;T.`
    : gap <= -3 ? `AT&amp;T claims ${-gap} points more of this county than Verizon or T-Mobile.`
    : "AT&amp;T and the best rival claim about the same share of this county.";
  return `<div class="kv kv-cols"><span>Share of land, 4G LTE or better</span><b>Outdoors <span class="meta">· In a car</span></b></div>${rows}
    <p class="meta" style="margin-top:8px">${verdict} These are the carriers' own claims, filed with the FCC, as of ${esc(asOf())}.${c.e ? " Connecticut planning regions are estimated from the FCC's figures for the former counties, weighted by land area." : ""}</p>`;
}
function select(f, place, announce = true){
  sel = f; draw();
  sel2 = [f, place];
  if (!f) { $("cmapPanel").innerHTML = $("cmapPanel").dataset.empty; cv.setAttribute("aria-label", baseLabel()); return; }
  const s = stats[f.id] || {}, m = s.m, x = s.f;
  const carrierBlock = `<div class="kv-h">Carrier coverage, FCC filings</div>` + carrierRows(f.id);
  $("cmapPanel").innerHTML = `<div class="meta">${place ? esc(place) + " is in" : "County"}</div><h3>${esc(f.properties.NAME)}${{CT:" Planning Region", LA:" Parish", AK:"", DC:""}[f.properties.ST] ?? " County"}, ${esc(f.properties.ST)}</h3>
    ${layer === "c" ? carrierBlock : ""}
    <div class="kv-h">Mobile, measured</div>${row("Download", m, 0, "Mbps")}${row("Upload", m, 1, "Mbps")}${row("Latency", m, 2, "ms")}<div class="kv"><span>Speed tests</span><b class="num">${m ? fmt(m[3]) : "0"}</b></div>
    <div class="kv-h">Home internet, measured</div>${row("Download", x, 0, "Mbps")}${row("Upload", x, 1, "Mbps")}<div class="kv"><span>Speed tests</span><b class="num">${x ? fmt(x[3]) : "0"}</b></div>
    ${layer === "c" ? "" : carrierBlock}<p class="meta" style="margin-top:12px">Speeds: averages weighted by test count, Ookla Speedtest data, July–Sept 2026, all carriers combined.</p>`;
  const nm = `${f.properties.NAME}${{CT:" Planning Region", LA:" Parish", AK:"", DC:""}[f.properties.ST] ?? " County"}, ${f.properties.ST}`;
  cv.setAttribute("aria-label", `${baseLabel()}. Selected: ${nm}`);
  if (announce) say(`${nm} selected. Mobile download ${m && m[0] != null ? fmt(m[0]) + " Mbps" : "not measured"}. Details in the panel beside the map.`);
  loadTiles(f.properties.ST);
}

const zoom = d3.zoom().scaleExtent([1, 400]).on("zoom", e => { T = e.transform; draw(); }).on("end", () => { if (T.k >= 5) visibleStates().slice(0,3).forEach(loadTiles); $("cmapHint").hidden = T.k >= 5; });
const baseLabel = () => layer === "c" ? "Map of carrier coverage by county, from FCC filings" : "Map of measured speeds by county";
d3.select(cv).call(zoom).on("click", e => {
  const [mx, my] = d3.pointer(e), p = proj.invert(T.invert([mx, my]));
  if (!p) return; const f = countyAt(p[0], p[1]); if (f) select(f);
});

function setLayer(l){
  const prev = layer; layer = l;
  if (MEASURES[l] !== MEASURES[prev]) {
    $("cmapMetric").innerHTML = MEASURES[l].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
    metric = MEASURES[l][0][0];
  }
  $("cmapWhereL").hidden = l !== "c";
  $("cmapHint").textContent = l === "c" ? "Zoom in to see 2 km squares from the carriers' FCC filings. Click a county for all three carriers." : "Zoom in to see 600 m street-level squares. Click a county for details.";
  $("cmapHint").hidden = T.k >= 5;
  if (T.k >= 5) visibleStates().slice(0,3).forEach(loadTiles);
  cv.setAttribute("aria-label", baseLabel());
  legend(); draw(); if (sel2 && sel2[0]) select(sel2[0], sel2[1], false);
}
$("cmapLayer").addEventListener("change", e => setLayer(e.target.value));
$("cmapMetric").addEventListener("change", e => { metric = e.target.value; legend(); draw(); });
$("cmapWhere").addEventListener("change", e => { where = +e.target.value; legend(); draw(); });
$("cmapReset").addEventListener("click", () => { pin = null; select(null); d3.select(cv).transition().duration(rm() ? 0 : 500).call(zoom.transform, d3.zoomIdentity); say("Map reset to the whole country."); });
// Keyboard and button alternatives to drag, wheel and pinch (WCAG 2.1.1, 2.5.7)
const zoomBy = k => d3.select(cv).transition().duration(rm() ? 0 : 250).call(zoom.scaleBy, k);
const panBy = (dx, dy) => d3.select(cv).transition().duration(rm() ? 0 : 250).call(zoom.translateBy, dx / T.k, dy / T.k);
$("cmapZoom").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !counties) return;
  if (b.dataset.z) zoomBy(+b.dataset.z); else { const [dx, dy] = b.dataset.p.split(",").map(Number); panBy(dx, dy); }
});
cv.addEventListener("keydown", e => {
  if (!counties) return;
  const P = {ArrowUp: [0, 80], ArrowDown: [0, -80], ArrowLeft: [80, 0], ArrowRight: [-80, 0]}[e.key];
  if (P) panBy(...P);
  else if (e.key === "+" || e.key === "=") zoomBy(2);
  else if (e.key === "-" || e.key === "_") zoomBy(.5);
  else if (e.key === "Enter" || e.key === " ") { const p = proj.invert(T.invert([W / 2, H / 2])), f = p && countyAt(p[0], p[1]); if (f) select(f); else say("No county at the centre of the map."); }
  else return;
  e.preventDefault();
});

// ZIP and place lookups are only needed for search and the ZIP flows: load them on first use (perf fix 3)
const lookups = () => lookupsP || (lookupsP = Promise.all([getJSON("data/zip2county.json"), getJSON("data/places.json")])
  .then(([z, p]) => { if (!z || !p) throw new Error("lookups"); zips = z; places = Array.isArray(p) ? p : []; })
  .catch(e => { lookupsP = null; throw e; }));
const notFound = t => { status.textContent = t; say(t); return false; };
// -> true when a county was selected
async function search(q){
  q = String(q).trim(); if (!q) return false;
  try { await lookups(); } catch (e) { return notFound("Search data didn't load. Refresh to try again."); }
  if (!counties) { await new Promise(r => { const w = () => counties ? r() : setTimeout(w, 100); w(); }); }
  status.textContent = "";
  if (/^\d{5}$/.test(q)) {
    const c = zips[q], f = c && byId.get(c);
    if (!f) return notFound(`ZIP ${q} not found.`);
    select(f, "ZIP " + q); zoomTo(f, .6); return true;
  }
  const [name, st] = q.split(",").map(s => s.trim().toLowerCase());
  const hit = places.find(p => p[0].toLowerCase().replace(/ (city|town|village|cdp|borough|municipality)$/,"") === name && (!st || p[1].toLowerCase() === st))
    || places.find(p => p[0].toLowerCase().startsWith(name) && (!st || p[1].toLowerCase() === st));
  if (!hit) return notFound(`No place called “${q}”. Try “Huntsville, AL” or a ZIP.`);
  const f = countyAt(hit[3], hit[2]); if (f) select(f, `${placeName(hit[0])}, ${hit[1]}`);
  zoomPoint(hit[3], hit[2], 80);
  return !!f;
}
$("cmapForm").addEventListener("submit", e => { e.preventDefault(); search($("cmapQ").value); });
$("cmapQ").addEventListener("focus", () => { lookups().catch(() => {}); });
$("cmapQ").addEventListener("input", async e => {
  try { await lookups(); } catch (err) { return; }
  const q = e.target.value.trim().toLowerCase(); if (q.length < 3 || /^\d/.test(q)) { $("cmapList").innerHTML = ""; return; }
  $("cmapList").innerHTML = places.filter(p => p[0].toLowerCase().startsWith(q)).slice(0, 8).map(p => `<option value="${esc(placeName(p[0]))}, ${esc(p[1])}">`).join("");
});

const countyById = c => c && byId.has(c) ? {id: c, name: byId.get(c).properties.NAME, st: byId.get(c).properties.ST, s: stats[c], fcc: fcc && fcc[c] || null} : null;
// Mark an address, select its county (by GEOID, else the county the point falls in) and zoom to street level
function mark(lat, lng, label, id){
  if (!counties || !proj) { pending = [lat, lng, label, id]; return; }
  pin = [lat, lng];
  const f = (id && byId.get(id)) || countyAt(lng, lat);
  if (f) select(f, label, false); else draw();
  zoomPoint(lng, lat, 140);
}
window.goaMap = {
  search, ready: () => !!counties && fccTried, mark, lookups,
  // county(zip) answers once lookups() has resolved; before that it returns null
  county: z => countyById(zips[z]), countyById,
  countyAt: (lng, lat) => counties ? (countyAt(lng, lat) || {}).id || null : null
};

(async () => {
  status.textContent = "Loading county data…";
  try {
    const [topo, c] = await Promise.all([fetch("data/us.topo.json").then(r => r.json()), fetch("data/counties.json").then(r => r.json())]);
    const FIPS = {"01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA","15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI","27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND","39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA","53":"WA","54":"WV","55":"WI","56":"WY"};
    topoRef = topo; counties = topojson.feature(topo, topo.objects.counties);
    counties.features.forEach(f => { f.id = f.properties.GEOID; f.properties.ST = FIPS[f.properties.STATEFP]; byId.set(f.id, f); });
    states = topojson.feature(topo, topo.objects.states); states.features.forEach(f => f.properties.ST = FIPS[f.properties.STATEFP]);
    stats = c || {};
    for (const v of Object.values(stats)) if (v && typeof v === "object") { v.m = nums(v.m); v.f = nums(v.f); }
    legend(); size(); status.textContent = "";
    // ResizeObserver fires once on observe; skip it when the size hasn't changed (perf item 8)
    new ResizeObserver(() => { const r = box.getBoundingClientRect(); if (r.width !== W || r.height !== H) size(); }).observe(box);
    fcc = await getJSON("data/fcc/counties.json");
    if (fcc) for (const [k, v] of Object.entries(fcc)) if (k[0] !== "_" && v) for (const c2 of ["att","vz","tm"]) v[c2] = nums(v[c2]) || [null, null];
    fccTried = true;
    if (fcc) { if (asOf()) $("cmapFccDate").textContent = asOf(); draw(); if (sel2 && sel2[0]) select(sel2[0], sel2[1], false); }
    if (pending) { mark(...pending); pending = null; }
    else if (layer === "c" && !fcc) { status.textContent = "FCC coverage data didn't load. Refresh to try again."; say(status.textContent); }
  } catch (e) { status.textContent = "Map data didn't load. Refresh to try again."; say(status.textContent); }
})();
}
