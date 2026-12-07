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
/* Colour-blind-safe ramps (a11y N10/UX-23), worst -> best, one set per map ground. Lightness is monotone,
   so the order survives every type of colour blindness; hue runs orange (worse) -> blue (better). Checked
   with a deuteranopia/protanopia/tritanopia simulation (Machado 2009, severity 100): every pair of swatches
   is at least 18 deltaE (CAM02-UCS) apart (diverging: 15), and every swatch is >= 3:1 against the ground
   (light #f7f7f8, dark #101215). The old red-to-green ramp: 11.9 and 1.48:1. */
const PAL = {
  light: {seq: ["#db7314","#92604b","#61596d","#2a40ad","#242244"], div: ["#783605","#ae5900","#8a8a8a","#0074c0","#00489b"]},
  dark: {seq: ["#a04700","#d4714e","#a6999e","#6bb0ff","#bfddff"], div: ["#ffce7c","#e99239","#6f6f6f","#59aded","#a5deff"]}
};
const IDX = {d:0,u:1,l:2};
const box = $("cmap"), cv = $("cmapCanvas"), ctx = cv.getContext("2d"), status = $("cmapStatus");
let W = 0, H = 0, DPR = 1, T = d3.zoomIdentity, proj, path, counties, states, byId = new Map(), stats = {}, zips = {}, places = [];
let pin = null, pending = null, topoRef = null, P2 = null, CSS = null, lookupsP = null;
let fccTried = false, layer = "m", metric = "d", where = 0, sel = null, sel2 = null, raf = 0, fcc = null;
/* Street-level squares come in zoom-9 chunks (about 60 km; pipeline/shards.py) through goaAddr.tiles,
   shared with the address lookups. Only chunks in view are loaded (perf fix 2). */
const chunks = new Map(); // "kind:cx-cy" -> {kind, d (decoded), proj, bins}
const MAXC = {m: 40, f: 16, c: 64}; // more chunks than this in view: ask the user to zoom in
let tooMany = false, loadSeq = 0;

const binKey = () => layer === "c" ? (metric === "gap" ? "gap" : "cov") : metric;
const binOf = v => { const b = BINS[binKey()]; let i = b.lim.findIndex(x => v < x); if (i < 0) i = 4; return b.hi ? i : 4 - i; };
const theme = () => (CSS && CSS[3]) ? "dark" : "light";
const COL = () => PAL[theme()][binKey() === "gap" ? "div" : "seq"];
const colorFor = v => v == null ? null : COL()[binOf(v)];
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
  readCSS();
  $("cmapLegend").innerHTML = order.map((ci,k) => `<span><i style="background:${COL()[ci]}"></i>${esc(b.lab[k])}</span>`).join("") + `<span class="u">${esc(unit)}</span><span><i class="nd"></i>${layer === "c" ? "No FCC data" : "No tests"}</span>`;
}

function size(){
  const r = box.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
  if (states) { proj = d3.geoAlbersUsa().fitExtent([[12,12],[W-12,H-12]], states); path = d3.geoPath(proj, ctx); chunks.forEach(t => { t.proj = null; t.bins = null; }); buildP2(); }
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
// Theme colours (and the ramp: light or dark ground) are read once, and again when the colour scheme changes
function readCSS(){
  if (CSS) return;
  const css = id => getComputedStyle($(id)).color;
  const bg = (getComputedStyle(box).backgroundColor.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  CSS = [css("cmapNd"), css("cmapCl"), css("cmapSl"), .2126 * bg[0] + .7152 * bg[1] + .0722 * bg[2] < 128];
}
const recolor = () => { CSS = null; chunks.forEach(t => t.bins = null); if (counties) { legend(); draw(); } };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
new MutationObserver(recolor).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme", "class", "style"]});

const kind = () => layer === "c" ? "c" : layer;
const tlat = (y, n) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
// Project a chunk's squares once per map size: corners (x0,y0,x1,y1,x2,y2,x3,y3) per square, plus a bounding box
function projectChunk(t){
  const d = t.d, n = t.kind === "c" ? 16384 : 65536, N = d.x.length;
  const xy = new Float32Array(N * 8), ok = new Uint8Array(N);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < N; i++) {
    const l0 = d.x[i] / n * 360 - 180, l1 = (d.x[i] + 1) / n * 360 - 180, t0 = tlat(d.y[i], n), t1 = tlat(d.y[i] + 1, n);
    const p = [proj([l0, t0]), proj([l1, t0]), proj([l1, t1]), proj([l0, t1])];
    if (p.some(q => !q)) continue;
    ok[i] = 1;
    for (let j = 0; j < 4; j++) {
      const [px, py] = p[j]; xy[i * 8 + j * 2] = px; xy[i * 8 + j * 2 + 1] = py;
      if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py;
    }
  }
  t.proj = {xy, ok, box: [bx0, by0, bx1, by1]};
}
const CI = {att:0, vz:1, tm:2};
function squareVal(t, i){
  const d = t.d;
  if (t.kind !== "c") return metric === "d" ? d.d[i] : d.u[i];
  const q = j => d.q[j + where * 3][i] * 5;
  return metric === "gap" ? Math.max(q(1), q(2)) - q(0) : q(CI[metric]);
}
/* Squares grouped by colour bin, cached until the measure, the theme or the map size changes.
   Ookla (600 m): index lists per bin, drawn with fillRect and culled to the view (fast path).
   FCC (2 km): one Path2D per bin (quads; at most 1,024 squares per chunk). */
function chunkBins(t){
  const key = [metric, where, theme()].join("|");
  if (t.bins && t.bins.key === key) return t.bins.paths;
  if (!t.proj) projectChunk(t);
  if (t.kind !== "c") {
    const lists = [[], [], [], [], []], ok = t.proj.ok;
    for (let i = 0; i < ok.length; i++) if (ok[i]) lists[binOf(squareVal(t, i))].push(i);
    t.bins = {key, paths: lists.map(l => Int32Array.from(l))};
    return t.bins.paths;
  }
  const {xy, ok} = t.proj, paths = [0,1,2,3,4].map(() => new Path2D());
  for (let i = 0; i < ok.length; i++) {
    if (!ok[i]) continue;
    // grown 4% about the centre so neighbours overlap: no hairline seams, and no per-frame stroke
    const b = paths[binOf(squareVal(t, i))], o = i * 8, mx = (xy[o] + xy[o+4]) / 2, my = (xy[o+1] + xy[o+5]) / 2, g = 1.04;
    const X = j => mx + (xy[o+j] - mx) * g, Y = j => my + (xy[o+j+1] - my) * g;
    b.moveTo(X(0), Y(0)); b.lineTo(X(2), Y(2)); b.lineTo(X(4), Y(4)); b.lineTo(X(6), Y(6)); b.closePath();
  }
  t.bins = {key, paths};
  return paths;
}

function draw(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
function paint(){
  if (!counties) return;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  ctx.setTransform(DPR*T.k,0,0,DPR*T.k,DPR*T.x,DPR*T.y);
  const K = kind(), vis = [];
  if (T.k >= 5 && !tooMany && (K === "c" || metric !== "l")) {
    // chunks of the current kind that overlap the view (culled on their projected bounding box)
    const [vx0, vy0] = T.invert([0, 0]), [vx1, vy1] = T.invert([W, H]);
    for (const t of chunks.values()) {
      if (t.kind !== K || !t.d) continue;
      if (!t.proj) projectChunk(t);
      const b = t.proj.box; if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
      vis.push(t);
    }
  }
  const showTiles = vis.length > 0;
  readCSS();
  const [nd, cl, sl] = CSS;
  for (const f of counties.features) {
    const v = countyVal(f.id), p = P2.c.get(f.id); if (!p) continue;
    ctx.fillStyle = v != null ? colorFor(v) : nd;
    ctx.globalAlpha = showTiles && v != null ? .22 : 1; ctx.fill(p); ctx.globalAlpha = 1;
  }
  if (showTiles) {
    // one path per colour bin and chunk (squares slightly overlap, see chunkBins)
    const col = COL(), [vx0, vy0] = T.invert([0, 0]), [vx1, vy1] = T.invert([W, H]), pad = .35 / T.k;
    for (const t of vis) {
      const bins = chunkBins(t), xy = t.proj.xy;
      bins.forEach((b, k) => {
        ctx.fillStyle = col[k];
        if (t.kind === "c") { ctx.fill(b); return; }
        for (let j = 0; j < b.length; j++) {
          const o = b[j] * 8, x = xy[o], y = xy[o+1], x2 = xy[o+4], y2 = xy[o+5];
          if (x2 < vx0 || x > vx1 || y2 < vy0 || y > vy1) continue;
          ctx.fillRect(x - pad, y - pad, x2 - x + 2 * pad, y2 - y + 2 * pad);
        }
      });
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
const HINT = () => layer === "c" ? "Zoom in to see 2 km squares from the carriers' FCC filings. Click a county for all three carriers." : "Zoom in to see 600 m street-level squares. Click a county for details.";
function hint(){
  const h = $("cmapHint");
  if (T.k < 5) { h.textContent = HINT(); h.hidden = false; }
  else if (tooMany) { h.textContent = "Zoom in closer to see the squares for this area."; h.hidden = false; }
  else h.hidden = true;
}
// lon/lat box of the view (sampled: the Albers USA insets are not rectangles in lon/lat)
function viewBox(){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const p = proj.invert(T.invert([W * i / 4, H * j / 4])); if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
  }
  return x0 <= x1 ? [x0, Math.max(-85, y0), x1, Math.min(85, y1)] : null;
}
// Load the chunks in view for the current layer (zoom 5 and closer)
async function loadVisible(){
  const seq = ++loadSeq, K = kind();
  if (!counties || T.k < 5 || !window.goaAddr || (K !== "c" && metric === "l")) { tooMany = false; hint(); draw(); return; }
  const ix = await goaAddr.tiles.index(K);
  if (seq !== loadSeq) return;
  const b = viewBox();
  if (!ix || !b) { if (!ix) { status.textContent = "Couldn't load the street-level squares. Refresh to try again."; say(status.textContent); } return; }
  const n = 2 ** ix.z, tx = lon => Math.max(0, Math.min(n - 1, Math.floor((lon + 180) / 360 * n)));
  const ty = lat => { const r = lat * Math.PI / 180; return Math.max(0, Math.min(n - 1, Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n))); };
  const want = [];
  for (let cy = ty(b[3]); cy <= ty(b[1]); cy++) for (let cx = tx(b[0]); cx <= tx(b[2]); cx++) if (ix.has.has(cy * n + cx)) want.push([cx, cy]);
  tooMany = want.length > MAXC[K]; hint();
  if (tooMany) { draw(); return; }
  const miss = want.filter(([cx, cy]) => !chunks.has(`${K}:${cx}-${cy}`));
  if (miss.length) status.textContent = K === "c" ? "Loading carrier coverage squares…" : "Loading street-level tests…";
  const got = await Promise.all(miss.map(([cx, cy]) => goaAddr.tiles.chunk(K, cx, cy).then(d => [cx, cy, d])));
  let failed = false;
  for (const [cx, cy, d] of got) {
    if (!d) { failed = true; continue; }
    const id = `${K}:${cx}-${cy}`; chunks.delete(id); chunks.set(id, {kind: K, d, proj: null, bins: null});
  }
  // bounded memory: drop the oldest chunks that are not in view
  const keep = new Set(want.map(([cx, cy]) => `${K}:${cx}-${cy}`));
  for (const id of chunks.keys()) { if (chunks.size <= 160) break; if (!keep.has(id)) chunks.delete(id); }
  if (seq === loadSeq) {
    status.textContent = failed ? "Couldn't load some squares here. Zoom or pan to try again." : "";
    if (failed) say(status.textContent);
  }
  draw();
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
}

/* Touch (a11y N16 / UX-09): one finger scrolls the page; two fingers pan and pinch the map. "Explore map"
   (shown on touch screens) switches one-finger panning on. Mouse, wheel and keys work as before. */
let exploring = false;
const zoom = d3.zoom().scaleExtent([1, 400])
  .filter(e => e.type.startsWith("touch") ? exploring || (e.touches && e.touches.length > 1) : (!e.ctrlKey || e.type === "wheel") && !e.button)
  .on("zoom", e => { T = e.transform; draw(); }).on("end", () => { loadVisible(); });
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
  loadVisible();
  cv.setAttribute("aria-label", baseLabel());
  legend(); draw(); if (sel2 && sel2[0]) select(sel2[0], sel2[1], false);
}
$("cmapLayer").addEventListener("change", e => setLayer(e.target.value));
$("cmapMetric").addEventListener("change", e => { metric = e.target.value; legend(); loadVisible(); });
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

// Touch: the second finger often lands in its own touchstart, which d3 would treat as a one-finger pan.
// Re-send it with both touches so the gesture starts as a pinch.
cv.addEventListener("touchstart", e => {
  if (exploring || e.touches.length !== 2 || e.changedTouches.length !== 1 || e.__goa) return;
  try {
    const t = [...e.touches], ev = new TouchEvent("touchstart", {touches: t, targetTouches: [...e.targetTouches], changedTouches: t, cancelable: true, bubbles: true});
    ev.__goa = true; e.stopImmediatePropagation(); cv.dispatchEvent(ev);
  } catch (err) { /* TouchEvent constructor missing: d3 pans with the second finger */ }
}, {capture: true, passive: true});
const tip = document.createElement("div");
tip.className = "cmap-tip"; tip.hidden = true; tip.setAttribute("aria-hidden", "true");
tip.textContent = "Use two fingers to move the map, or tap Explore map";
const exploreBtn = document.createElement("button");
exploreBtn.type = "button"; exploreBtn.className = "cmap-explore"; exploreBtn.setAttribute("aria-pressed", "false");
exploreBtn.textContent = "Explore map";
box.append(tip, exploreBtn);
const coarse = matchMedia("(pointer: coarse)");
const showExplore = () => { exploreBtn.hidden = !coarse.matches; if (!coarse.matches && exploring) setExplore(false); };
function setExplore(on){
  exploring = on; box.classList.toggle("on", on);
  exploreBtn.setAttribute("aria-pressed", String(on)); exploreBtn.textContent = on ? "Done exploring" : "Explore map";
  tip.hidden = true;
}
exploreBtn.addEventListener("click", () => setExplore(!exploring));
coarse.addEventListener("change", showExplore); showExplore();
let tipT = 0;
box.addEventListener("touchmove", e => {
  if (exploring || e.touches.length !== 1) return;
  tip.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 1800);
}, {passive: true});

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
  countyAt: (lng, lat) => counties ? (countyAt(lng, lat) || {}).id || null : null,
  // current zoom transform and loaded square chunks (read-only; tests and debugging)
  view: () => ({k: T.k, x: T.x, y: T.y, chunks: [...chunks.keys()], tooMany, exploring})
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
