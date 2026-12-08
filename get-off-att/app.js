/* Get Off AT&T: the home page app (wizard, address lookup, results). Moved out of index.html so the
   page can run under a strict Content-Security-Policy (docs/audits/security.md SEC-04).
   Rule for every HTML template here: each ${...} is esc(...), or a number formatter (usd, int, mbps, nf)
   that always returns a number string. Data URLs go through link()/safeUrl() (https only). */
{
/* ======== DATA. Fallbacks only: live values come from data/plans.json and data/taxes.json ======== */
let CHECKED = "7 Dec 2026";
// Plans come only from data/plans.json (no hard-coded copy to go stale). If it fails to load, the phone
// results say so instead of comparing against old prices.
// t: plan totals for 1..5 lines (null = not published, or not sold at that many lines when maxl says so).
// tax: taxes & fees included. fee: carrier fee per line. act: activation per line. maxl: sold only up to this many lines.
let PLANS = [];
let TAX = {AL:27.12,AK:29.09,AZ:27.34,AR:36.43,ID:17.78,IL:39.41,OR:23.96,WA:36.24}; // Tax Foundation 2026, combined %
let TAX_AVG = 28.81;
// Live values replace these fallbacks once data/plans.json and data/taxes.json load
let ATT = [], TAX_YEAR = 2026;
const fmtDate = s => /^\d{4}-\d{2}-\d{2}/.test(String(s || "")) ? new Date(String(s).slice(0,10) + "T12:00:00").toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"}) : String(s || "");
const longDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) ? new Date(s + "T12:00:00").toLocaleDateString("en-US", {month:"long", day:"numeric", year:"numeric"}) : "";
// Wireless plans from data/plans.json: numbers coerced, the rest left as strings for esc() (SEC-01)
const cleanPlan = p => {
  if (!p || typeof p !== "object" || !Array.isArray(p.t)) return null;
  const n = v => v == null || !isFinite(+v) ? null : +v;
  const maxl = n(p.maxl) >= 1 ? Math.floor(n(p.maxl)) : null;
  // Phone payoff deal: the "payoff" object; a bare legacy "kp" (cap per line) only when there is no payoff object
  const o = p.payoff && typeof p.payoff === "object" && !Array.isArray(p.payoff) ? p.payoff : null, pz = v => n(v) > 0 ? n(v) : null;
  const po = o && pz(o.per_line) ? {name: typeof o.name === "string" && o.name.trim() && o.name.length < 80 ? o.name.trim() : "switching deal",
      per_line: pz(o.per_line), max_lines: pz(o.max_lines), min_lines: pz(o.min_lines), per_account: pz(o.per_account),
      src: Array.isArray(o.src) ? o.src.find(u => typeof u === "string") || "" : typeof o.src === "string" ? o.src : ""}
    : pz(p.kp) ? {name: "switching deal", per_line: pz(p.kp), max_lines: null, min_lines: null, per_account: null, src: ""} : null;
  // Who owns the brand ("owned_by": "AT&T" for Cricket), shown as written; "via" names the network it runs on
  const own = [p.owned_by, p.own, p.owner].find(v => typeof v === "string" && v.trim() && v.length < 60) || "";
  const via = typeof p.via === "string" && p.via.trim() && p.via.length < 400 ? p.via.trim() : "";
  // fee/act null = unknown: $0 in the math, and every place that shows the price says the fees are unknown
  return {...p, t: p.t.slice(0, 5).map((v, k) => maxl && k >= maxl ? null : n(v)), fee: n(p.fee) || 0, act: n(p.act) || 0,
    feeUnk: n(p.fee) == null, actUnk: n(p.act) == null, pre: n(p.pre) || 0, po, own: own.trim(), via, tax: p.tax === true, maxl};
};
/* Phone payoff, best case: nothing below min_lines; otherwise the balance split evenly across lines, each line
   capped at per_line, at most max_lines lines, and the account capped at per_account (or per_line x max_lines). */
const payoff = (p, owe, lines) => {
  const o = p.po;
  if (!o || !(owe > 0) || !(lines > 0) || (o.min_lines && lines < o.min_lines)) return 0;
  const covered = Math.min(owe / lines, o.per_line) * Math.min(lines, o.max_lines || lines);
  const cap = o.per_account != null ? o.per_account : o.max_lines ? o.per_line * o.max_lines : Infinity;
  return Math.min(covered, cap, owe);
};
const getJSON = url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
let TAX_SRC = "";
const dataReady = Promise.all([getJSON("data/plans.json"), getJSON("data/taxes.json")]).then(([p, t]) => {
  if (p && Array.isArray(p.plans) && p.plans.length) { PLANS = p.plans.map(cleanPlan).filter(Boolean); ATT = Array.isArray(p.att) ? p.att.map(cleanPlan).filter(Boolean) : []; if (p.checked) CHECKED = fmtDate(p.checked); }
  if (t && t.rates) {
    const rates = {}; for (const [k, v] of Object.entries(t.rates)) if (NAMES[k] && isFinite(+v)) rates[k] = +v;
    TAX = rates; if (isFinite(+t.avg) && t.avg != null) TAX_AVG = +t.avg; if (/^\d{4}$/.test(String(t.year))) TAX_YEAR = +t.year;
    if (safeUrl(t.source)) { $("taxSrc").href = TAX_SRC = safeUrl(t.source); }
  }
  document.querySelectorAll(".ck-date").forEach(e => e.textContent = CHECKED);
  document.querySelectorAll(".tax-yr").forEach(e => e.textContent = TAX_YEAR);
  $("taxAvg").textContent = TAX_AVG.toFixed(2) + "%";
});
/* Plan features (data/plan_features.json, key "<carrier>|<plan>") and brand-level data priority
   (data/network_priority.json). Both optional: a plan without a field shows nothing for it. Brand rows the
   researchers mark contested, conflicting or inferred are not used. */
let FEAT = {}, NPRI = [];
const featReady = Promise.all([getJSON("data/plan_features.json"), getJSON("data/network_priority.json")]).then(([f, n]) => {
  if (f && f.plans && typeof f.plans === "object" && !Array.isArray(f.plans)) FEAT = f.plans;
  if (n && Array.isArray(n.brands)) NPRI = n.brands.filter(b => b && typeof b.brand === "string" && typeof b.priority === "string" && !/contested|conflict|inference|\[claim\]|not specified/i.test(String(b.detail || "")));
});
// "Data as of" dates come from data/manifest.json: site.js fills every [data-asof] in the page; the results
// reuse its copy (one request). Without site.js, fall back to a direct read.
let OOKLA = "July–September 2026";
const manifestReady = (window.goaSite ? goaSite.manifest : getJSON("data/manifest.json").then(m => {
  const by = {}; for (const d of (m && Array.isArray(m.datasets) ? m.datasets : [])) if (d && typeof d.id === "string") by[d.id] = d;
  document.querySelectorAll("[data-asof]").forEach(e => { const d = by[e.dataset.asof], t = d && !e.dataset.asofFmt && longDate(d.as_of); if (t) e.textContent = t; });
  return by;
})).then(by => { const o = by && by["ookla-counties"], q = o && window.goaSite && goaSite.fmtDate(o.as_of, "quarter"); if (q) OOKLA = q; return by || {}; });
// Polite mode (site.js POLITE) for markup rendered here
const politeIn = el => { if (window.goaSite && el) goaSite.polite(el); };
// The results page links to donate.html only once a real payment link exists
const hasHttps = o => o && typeof o === "object" && Object.entries(o).some(([k, v]) => typeof v === "string" ? /url$/.test(k) && /^https:\/\/\S+$/.test(v.trim()) : hasHttps(v));
const donateReady = getJSON("data/donate.json").then(hasHttps);

// % of U.S. land covered outdoors: 4G LTE and 5G-NR 7/1 Mbps, from the FCC's Mobile Broadband Provider
// Summary for the June 30, 2026 filings (national rows). LTE matches data/fcc/counties.json _nat after rounding.
const FCC = {A:{lte:59,g5:37},V:{lte:62,g5:32},T:{lte:50,g5:43}};
const FCCSRC = () => `FCC Mobile Broadband Provider Summary, ${$("covAsof") ? $("covAsof").textContent : "June 30, 2026"} filings`;
const FCCK = {A:"att",V:"vz",T:"tm"};
const NETN = {A:"AT&T",V:"Verizon",T:"T-Mobile",VT:"Verizon or T-Mobile",B:"Boost Mobile"};
const CARR = {att:"AT&T", vz:"Verizon", tm:"T-Mobile"};
const NAMES={AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",DC:"Washington, DC",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming"};
const R=[[5,5,"NY"],[10,27,"MA"],[28,29,"RI"],[30,38,"NH"],[39,49,"ME"],[50,54,"VT"],[55,55,"MA"],[56,59,"VT"],[60,69,"CT"],[70,89,"NJ"],[100,149,"NY"],[150,196,"PA"],[197,199,"DE"],[200,200,"DC"],[201,201,"VA"],[202,205,"DC"],[206,219,"MD"],[220,246,"VA"],[247,268,"WV"],[270,289,"NC"],[290,299,"SC"],[300,319,"GA"],[320,339,"FL"],[341,349,"FL"],[350,369,"AL"],[370,385,"TN"],[386,397,"MS"],[398,399,"GA"],[400,427,"KY"],[430,458,"OH"],[460,479,"IN"],[480,499,"MI"],[500,528,"IA"],[530,549,"WI"],[550,567,"MN"],[569,569,"DC"],[570,577,"SD"],[580,588,"ND"],[590,599,"MT"],[600,629,"IL"],[630,658,"MO"],[660,679,"KS"],[680,693,"NE"],[700,714,"LA"],[716,729,"AR"],[730,732,"OK"],[733,733,"TX"],[734,749,"OK"],[750,799,"TX"],[800,816,"CO"],[820,831,"WY"],[832,838,"ID"],[840,847,"UT"],[850,865,"AZ"],[870,884,"NM"],[885,885,"TX"],[889,898,"NV"],[900,961,"CA"],[967,968,"HI"],[970,979,"OR"],[980,994,"WA"],[995,999,"AK"]];
const stateOf = z => {const p=+z.slice(0,3); const r=R.find(([a,b])=>p>=a&&p<=b); return r?r[2]:null;};

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const usd = (n,d=0) => (n<0?"−":"")+"$"+Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
const num = v => { const n = parseFloat(String(v).replace(/[^0-9.]/g,"")); return isFinite(n) ? n : NaN; };
const int = n => Math.round(n).toLocaleString("en-US");
const mbps = n => n == null || !isFinite(+n) ? "–" : (n = +n, n >= 1000 && n % 1000 === 0 ? (n/1000) + " Gbps" : int(n) + " Mbps");
const nf = v => v != null && v !== "" && isFinite(+v) ? (+v).toLocaleString("en-US") : "–";
// https only, parsed; "" for anything else (SEC-02, SEC-08)
const safeUrl = u => { try { const x = new URL(String(u == null ? "" : u).trim()); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } };
// "opens in a new tab" is announced through a shared description (#newtab), so link text stays clean (a11y N14)
const NEWTAB = "";
// t is HTML: callers escape it
const link = (u, t, cls) => { const h = safeUrl(u); return h ? `<a${cls ? ` class="${cls}"` : ""} href="${esc(h)}" target="_blank" rel="noopener noreferrer" aria-describedby="newtab">${t}${NEWTAB}</a>` : ""; };
const sess = {get(){try{return JSON.parse(sessionStorage.getItem("goa-s"))}catch(e){return null}}, set(v){try{sessionStorage.setItem("goa-s",JSON.stringify(v))}catch(e){}}, clear(){try{sessionStorage.removeItem("goa-s")}catch(e){}}};
const store = {get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const rm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cName = c => c ? `${c.name}${{CT:" Planning Region", LA:" Parish", AK:"", DC:""}[c.st] ?? " County"}` : "";
const say = t => { $("resStatus").textContent = ""; setTimeout(() => { $("resStatus").textContent = t; }, 50); };
const busyBtn = (b, on, label) => { if (on) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); if (label) b.textContent = label; };
const isBusy = b => b.getAttribute("aria-disabled") === "true";
document.querySelectorAll(".ck-date").forEach(e => e.textContent = CHECKED);
$("w-st").insertAdjacentHTML("beforeend", Object.entries(NAMES).sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join(""));

/* Network fit for a plan's network vs AT&T (docs/research/contest/P2-2-network.md, "Network fit verdict").
   cx.sq: the FCC 2 km square at the address; cx.cty: the county. gap = best of the plan's networks minus AT&T,
   outdoors (gap) and in a car (gapc), in points of land claimed. One threshold everywhere: 5 points.
   Rules, first match wins: C0 AT&T's network -> same towers; C1 no local data -> test; C2 gap >= 5 -> better;
   C3 within 5 -> about the same; C5 in-car gap <= -5 -> weaker on the road; C4 bad AT&T signal -> worth
   testing; C6 AT&T ahead but your signal is bad -> test; C7 AT&T ahead by 5-15 -> test; C8 by 15+ -> AT&T wins.
   T1: every network under 80% here -> a "good" becomes "test". fit: good | test | poor. */
const COVK = 5;
function coverage(net, mine, cx){
  if (net === "A") return {v: "Same towers", cls: "save", fit: "good", local: true, why: "Runs on AT&T's own network, so your coverage stays the same as on your AT&T phone today."};
  if (net !== "VT" && !FCC[net]) return {v: "Not compared", cls: "", fit: "test", why: `We have no FCC coverage figures for ${NETN[net] ? NETN[net] + "'s" : "this"} network to compare with AT&T. Check its own map at your address.`};
  const keys = net === "VT" ? ["V","T"] : [net], a = FCC.A, best = keys.map(k => FCC[k]).sort((x,y) => y.lte - x.lte)[0];
  const nat = `Nationally, ${net === "VT" ? "its Verizon network's" : NETN[net] + "'s"} 4G LTE covers ${best.lte}% of U.S. land vs AT&T's ${a.lte}%, and 5G (7/1 Mbps) ${best.g5}% vs ${a.g5}%, outdoors, per the ${FCCSRC()}.`;
  const sq = cx && cx.sq && cx.sq.found !== undefined ? cx.sq : null, c = cx && cx.cty, cf = c && c.fcc;
  const d0 = sq || cf || null, v0 = (d, k, i) => +((d[k] || [])[i]) || 0;
  let gap = null, gapc = null, why = nat, thin = false;
  if (d0) {
    const k = keys.slice().sort((x,y) => v0(d0, FCCK[y], 0) - v0(d0, FCCK[x], 0))[0], them = v0(d0, FCCK[k], 0), us = v0(d0, "att", 0);
    gap = them - us; gapc = v0(d0, FCCK[k], 1) - v0(d0, "att", 1);
    thin = Math.max(us, v0(d0, "vz", 0), v0(d0, "tm", 0)) < 80;
    why = sq ? `In the 2 km square around your address, ${NETN[k]} claims 4G LTE on ${nf(them)}% of the land vs AT&T's ${nf(us)}%, outdoors, per FCC filings.`
      : `In ${cName(c)}, ${NETN[k]} claims 4G LTE on ${nf(them)}% of the land vs AT&T's ${nf(us)}%, outdoors, per FCC filings. ${nat}`;
    if (sq && cf) { const k2 = keys.slice().sort((x,y) => v0(cf, FCCK[y], 0) - v0(cf, FCCK[x], 0))[0]; why += ` Across ${cName(c)}: ${nf(cf[FCCK[k2]][0])}% vs ${nf(cf.att[0])}%.`; }
  }
  let v, cls = "warn", fit;
  if (gap == null) { v = "Test first"; fit = "test"; why += " We have no figures for your area, so test it before you move your number."; }
  else if (gap >= COVK && gapc > -COVK) { v = "Better"; cls = "save"; fit = "good"; }
  else if (gap > -COVK && gap < COVK && gapc > -COVK && mine !== "bad") { v = "About the same"; cls = ""; fit = "good"; }
  else if (gap > -COVK && gapc <= -COVK) { v = "Weaker on the road"; fit = "test"; why += " In a car, AT&T claims more. Test your commute first."; }
  else if (gap > -COVK) { v = "Worth testing"; fit = "good"; why += " Your AT&T signal is bad, so another network may well be better where you are."; }
  else if (mine === "bad") { v = "Worth testing"; fit = "test"; why += " AT&T claims more here, but your AT&T signal is bad. Test before you switch."; }
  else if (gap > -15) { v = "Test first"; fit = "test"; why += " AT&T claims more here. Test before you switch."; }
  else { v = "Worse"; fit = "poor"; why += " AT&T's towers win here. Plans on AT&T's own network keep them."; }
  if (thin && fit === "good") { fit = "test"; why += " Every network claims under 80% here, and maps are least reliable in thin areas, so test first."; }
  return {v, cls, why, fit, local: gap != null};
}

/* ---- plan features: data priority, hotspot, video, travel. Every reader returns null when the data
   doesn't say, and nothing is shown for it. ---- */
const feat = p => { const f = p && FEAT[`${p.c}|${p.p}`]; return f && typeof f === "object" && !Array.isArray(f) ? f : {}; };
const fnum = v => typeof v === "number" && isFinite(v) ? v : null;
const isUnl = v => typeof v === "string" && /^unlimited$/i.test(v.trim());
const fstr = v => typeof v === "string" && v.trim() && v.length < 400 ? v.trim() : "";
const AFTER = {"same as postpaid": "same", "below postpaid": "below", "lowest": "lowest"};
const HOST = {A: "AT&T", V: "Verizon", T: "T-Mobile", VT: "Verizon or T-Mobile"};
const BIG = /^(AT&T|Verizon|T-Mobile)$/;
// "Visible", "Visible+", "Google Fi": a brand row matches the plan name, or the carrier when no other brand row starts with it
function brandPri(p){
  const lc = x => String(x).toLowerCase(), ok = NPRI.filter(b => String(p.net || "").includes(b.network));
  const full = ok.find(b => lc(b.brand) === lc(`${p.c} ${p.p}`) || lc(b.brand) === lc(p.p));
  if (full) return full;
  const byC = ok.filter(b => lc(b.brand) === lc(p.c));
  return byC.length && !NPRI.some(b => lc(b.brand) !== lc(p.c) && lc(b.brand).startsWith(lc(p.c))) ? byC[0] : null;
}
// gb: full-priority data per line (Infinity = all of it, 0 = none, null = unknown); after: priority beyond it
function prio(p){
  const f = feat(p), c1 = "pri_gb" in f, raw = c1 ? f.pri_gb : f.priority_gb;
  const gb = isUnl(raw) || (c1 && raw === null && fnum(f.pri_tier) != null) ? Infinity : fnum(raw) != null && raw >= 0 ? raw : null;
  let after = AFTER[f.priority_after] || null;
  if (!after && fnum(f.pri_tier) != null) after = f.pri_tier >= 3 ? "same" : f.pri_tier === 2 ? "below" : "lowest";
  if (gb == null && !after) { const b = brandPri(p); if (b) after = AFTER[b.priority] || null; }
  const cap = fnum(f.cap_gb);
  return {gb, after, cap: cap > 0 ? cap : null};
}
const fullPri = pr => pr.gb === Infinity || (pr.after === "same" && !(pr.gb > 0));
function hot(p){
  const f = feat(p), v = "hot_gb" in f ? f.hot_gb : f.hotspot_gb, aft = f.hot_kbps_after != null ? f.hot_kbps_after : f.hotspot_after;
  if (isUnl(v)) {
    const slow = fnum(aft) != null ? aft < 1000 : /kbps|\b[23]G\b/i.test(String(aft || ""));
    return slow ? {gb: 0, txt: "Hotspot only at slow speeds"} : {gb: Infinity, txt: "Unlimited hotspot"};
  }
  const n = fnum(v);
  return n == null || n < 0 ? null : {gb: n, txt: n === 0 ? "No hotspot" : `${nf(n)} GB hotspot`};
}
const video = p => { const v = fstr(feat(p).video); return /^(SD|480p)$/i.test(v) ? "Video in standard definition (480p)" : /^720p$/i.test(v) ? "Video at 720p" : ""; };
// Travel abroad: included roaming data in 100+ countries passes; paid passes, add-ons and "none" don't
function travel(p){
  const i = feat(p).intl;
  if (!i || typeof i !== "object" || Array.isArray(i)) return null;
  if (typeof i.data_roam === "string" || fnum(i.countries) != null) return (i.data_roam && i.data_roam !== "none") || i.countries >= 100 ? "ok" : "no";
  const o = fstr(i.other);
  if (!o) return null;
  const n = Math.max(0, ...[...o.matchAll(/(\d{2,3})\+?\s*(?:countries|destinations)/gi)].map(m => +m[1]));
  const neg = /\bnone\b|not included|add-on|pay[- ]per|\bpaid\b|pass(?:es)? extra|purchasable|auto-added|no included|no roaming|days?\/mo/i.test(o);
  return n >= 100 && /data/i.test(o) && !neg ? "ok" : "no";
}
// The priority badge and the "what you give up" line (P2-2 card "deprioritization")
function priBadge(p){
  const pr = prio(p), h = HOST[p.net] || "";
  if (fullPri(pr)) return {cls: "save", tag: "Full priority when busy", give: ""};
  const later = pr.after === "lowest" ? "goes to the back of the line" : "can slow down";
  const before = h && !BIG.test(p.c) ? `, before ${h}'s own customers` : "";
  if (pr.gb > 0) return {cls: "", tag: `Full priority for ${nf(pr.gb)} GB`, give: `After ${nf(pr.gb)} GB a month, data ${later} when a tower is busy${before}`};
  if (pr.after || pr.gb === 0) return {cls: "warn", tag: pr.after === "lowest" ? "Last in line when busy" : "Slows first when busy", give: `Data ${later} when a tower is busy${before}`};
  return null;
}
function giveUp(r){
  const out = [], pb = priBadge(r), h = hot(r), vd = video(r);
  if (pb && pb.give) out.push(pb.give);
  if (h && h.gb !== Infinity && !(h.gb >= 15)) out.push(h.txt);
  if (vd) out.push(vd);
  if (r.pre) out.push("You pay 12 months upfront");
  return out;
}
/* Needs picker (C1 3.4): each chip passes ("ok"), fails ("no", with a reason) or isn't confirmed ("?") */
const NEEDS = [["busy", "Fast even when it's busy"], ["steady", "Never slows down"], ["cheap", "Cheapest possible"], ["hot", "Hotspot"], ["intl", "Travel abroad"], ["cov", "Works where I live"]];
const NEED_MAX = 3;
let picked = [];
function needOne(k, r){
  const pr = prio(r);
  if (k === "busy") return fullPri(pr) || pr.gb >= 50 ? ["ok"] : pr.gb > 0 ? ["no", `Full priority only for ${nf(pr.gb)} GB`] : pr.after || pr.gb === 0 ? ["no", "Slows when a tower is busy"] : ["?", "data priority"];
  if (k === "steady") return pr.cap ? ["no", `Slowed after ${nf(pr.cap)} GB`] : fullPri(pr) ? ["ok"] : pr.gb > 0 ? ["no", `Can slow after ${nf(pr.gb)} GB`] : pr.after || pr.gb === 0 ? ["no", "Slows when a tower is busy"] : ["?", "data priority"];
  if (k === "hot") { const h = hot(r); return !h ? ["?", "hotspot"] : h.gb >= 15 ? ["ok"] : ["no", h.txt]; }
  if (k === "intl") { const t = travel(r); return !t ? ["?", "travel abroad"] : t === "ok" ? ["ok"] : ["no", "No roaming data included abroad"]; }
  if (k === "cov") return !r.cv.local ? ["?", "coverage (add your address)"] : r.cv.fit === "good" ? ["ok"] : r.cv.fit === "poor" ? ["no", "AT&T's towers win where you live"] : ["?", "coverage (test first)"];
  return ["ok"]; // cheap: no filter, cheapest first
}
function needFit(r){
  const res = picked.map(k => needOne(k, r)), no = res.filter(x => x[0] === "no").map(x => x[1]), un = res.filter(x => x[0] === "?").map(x => x[1]);
  return {st: no.length ? "miss" : un.length ? "unconf" : "fit", no, un};
}

/* ======== address lookup, shared by the hero and the wizard ======== */
let geo = null;
const ZIPRE = /\b(\d{5})(?:-\d{4})?\s*$/;
// Picker for several matches; onPick gets the chosen match
function picker(box, ms, onPick){
  box.innerHTML = `<div class="picks" role="group" aria-label="Matching addresses"><p class="meta">That matches ${ms.length} addresses. Pick yours:</p>${ms.map((m,k) => `<button type="button" class="pick" data-i="${k}">${esc(m.address)}</button>`).join("")}</div>`;
  box.querySelectorAll(".pick").forEach(b => b.onclick = () => { box.innerHTML = ""; onPick(ms[+b.dataset.i]); });
  box.querySelector(".pick").focus();
}
// The address fields (address.js): street, unit, city, state and ZIP. The unit is never geocoded; it rides on geo.
const HF = goaAddr.forms.h, WF = goaAddr.forms.w;
const isGeo = q => !!geo && !!q && q === goaAddr.keyOf(geo);
function setGeo(m, unit){
  geo = {...m, unit: goaAddr.cleanUnit(unit != null ? unit : m.unit)};
  const f = goaAddr.migrate(geo) || {};
  HF.set(f); WF.set(f);
  $("w-zip").value = m.zip; if (NAMES[m.st]) $("w-st").value = m.st;
}
const remember = () => $("w-rem").checked || $("h-rem").checked;
// Unticking Remember erases the saved address, ZIP and state at once (SEC-07, QA-03)
const forgetAddr = () => { const v = store.get("goa"); if (v && typeof v === "object") { v.geo = null; v.z = ""; v.st = ""; v.rem = false; store.set("goa", v); } };
const remSync = e => { $("h-rem").checked = $("w-rem").checked = e.target.checked; if (!e.target.checked) forgetAddr(); else if (geo && !$("results").hidden) save(readForm()); };
$("w-rem").onchange = remSync; $("h-rem").onchange = remSync;
$("h-addr").addEventListener("focus", () => goaAddr.warm(), {once: true});
$("h-addr").addEventListener("input", () => $("h-addr").removeAttribute("aria-invalid"));

// Continue with a ZIP only: county figures and prices, without the block's providers (UX-18, QA-01)
function zipOnly(z){
  geo = null; HF.clear(); WF.clear(); $("h-addr").removeAttribute("aria-invalid"); $("h-msg").innerHTML = "";
  if (z) { $("w-zip").value = z; if (stateOf(z)) $("w-st").value = stateOf(z); if (window.goaMap) goaMap.search(z); }
  open(null, firstMissing());
}
const zipBtn = (z, label) => `<button type="button" class="btn btn-quiet btn-sm" id="h-zip" data-z="${esc(z || "")}">${label}</button>`;
document.addEventListener("click", e => { const b = e.target.closest("#h-zip"); if (b) zipOnly(b.dataset.z); });
/* A single match for a different address (house number, street name or direction, ZIP) is not accepted
   silently: "Did you mean …?" (FQ-04). Street types (Dr/Blvd) and spelling of directions are ignored. */
const DIRS = {north:"n", south:"s", east:"e", west:"w", northeast:"ne", northwest:"nw", southeast:"se", southwest:"sw"};
const TYPES = new Set("st street dr drive blvd boulevard ave avenue rd road ln lane ct court pl place way pkwy parkway hwy highway cir circle ter terrace trl trail sq square plz plaza".split(" "));
function addrParts(a){
  const first = String(a).split(",")[0].toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  const num = /^\d+[a-z]?$/.test(first[0] || "") ? first.shift() : "";
  const dirs = [], name = [];
  for (const w of first) { const d = DIRS[w] || (/^(n|s|e|w|ne|nw|se|sw)$/.test(w) ? w : ""); if (d) dirs.push(d); else if (!TYPES.has(w)) name.push(w.replace(/^(\d+)(st|nd|rd|th)$/, "$1")); }
  const zip = (String(a).match(/\b(\d{5})(?:-\d{4})?\s*$/) || [])[1] || "";
  return {num, dirs: dirs.sort().join(" "), name: name.join(" "), zip};
}
function differs(q, m){
  const a = addrParts(q), b = addrParts(m.address);
  return (a.num && b.num && a.num !== b.num) || (a.name && b.name && a.name !== b.name) || (a.dirs && a.dirs !== b.dirs) || (a.zip && m.zip && a.zip !== m.zip);
}
function didYouMean(box, m, yes, edit){
  box.innerHTML = `<div class="picks" role="group" aria-label="Check the address"><p class="meta">We couldn't find that exact address. Did you mean <b>${esc(m.address)}</b>?</p><div class="res-btns"><button type="button" class="btn btn-primary btn-sm" id="dym-yes">Yes, use it</button><button type="button" class="btn btn-quiet btn-sm" id="dym-edit">Edit my address</button></div></div>`;
  $("dym-yes").onclick = () => { box.innerHTML = ""; yes(m); };
  $("dym-edit").onclick = () => { box.innerHTML = ""; edit(); };
  $("dym-yes").focus();
}

$("hAddr").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("h-msg"), go = $("h-go"), inp = $("h-addr");
  if (isBusy(go)) return;
  const bad = (html, el = inp) => { msg.innerHTML = html; el.setAttribute("aria-invalid", "true"); };
  const raw = inp.value.trim(), bareZip = /^\d{5}(-\d{4})?$/.test(raw), q = bareZip ? raw : HF.query(), f = HF.get();
  if (!q) { bad(`<p class="err">Enter your street address, city and state.</p>`); inp.focus(); return; }
  inp.removeAttribute("aria-invalid");
  if (!bareZip && !f.zip && !(f.city && f.st)) { const el = f.city ? $("h-st") : $("h-city"); bad(`<p class="err">Add your city and state, or your ZIP.</p>`, el); el.focus(); return; }
  if (isGeo(q)) { setGeo(geo, HF.unit()); showAddr(); return; }
  // A ZIP (or ZIP+4, FQ-09) on its own: show the county, and offer prices by ZIP (UX-18)
  if (/^\d{5}(-\d{4})?$/.test(q)) {
    const z = q.slice(0, 5);
    $("w-zip").value = z; const s = stateOf(z); if (s) $("w-st").value = s;
    const found = window.goaMap ? await goaMap.search(z) : false;
    msg.innerHTML = `<p class="meta">That's a ZIP. To find the providers on your block we need a street address.${found ? " Showing your county on the map for now." : window.goaMap ? " We couldn't find that ZIP on the map either." : ""}</p>${s ? `<p class="meta" style="margin-top:6px">${zipBtn(z, `See prices for ZIP ${esc(z)}`)}</p>` : ""}`;
    return;
  }
  busyBtn(go, true, "Looking up…"); msg.innerHTML = `<p class="meta">Asking the U.S. Census geocoder…</p>`;
  let ms;
  const z = (q.match(ZIPRE) || [])[1] || ($("w-zip").value.length === 5 ? $("w-zip").value : "");
  try { ms = await goaAddr.geocode(q); }
  catch (err) { bad(`<p class="err">The Census address service didn't answer. Try again in a moment.</p><p class="meta" style="margin-top:6px">Or ${zipBtn(z && stateOf(z) ? z : "", z && stateOf(z) ? `compare prices by ZIP ${esc(z)}` : "compare prices by ZIP")}</p>`); return; }
  finally { busyBtn(go, false, "Show my options"); }
  if (!ms.length) {
    bad(`<p class="err">The Census Bureau couldn't match that address. Check the street number and spelling, and include the city and state.</p>${z && stateOf(z) ? `<p class="meta" style="margin-top:6px">${zipBtn(z, `Use ZIP ${esc(z)} only`)} County figures and prices, without your block's providers.</p>` : ""}`);
    return;
  }
  msg.innerHTML = "";
  if (ms.length > 1) { picker(msg, ms, m => { setGeo(m, HF.unit()); showAddr(); }); return; }
  if (differs(q, ms[0])) { didYouMean(msg, ms[0], m => { setGeo(m, HF.unit()); showAddr(); }, () => { inp.focus(); inp.select(); }); return; }
  setGeo(ms[0], HF.unit()); showAddr();
});
function showAddr(){ const S = readForm(); save(S); render(S); }

/* ======== wizard ======== */
const d = $("wiz"), all = [...d.querySelectorAll(".wiz-step")], byK = k => all.find(x => x.dataset.k === k);
const FLOW = {w:["svc","bill","lines","owe","loc","sig"], i:["svc","ibill","loc"], b:["svc","bill","lines","owe","ibill","loc","sig"]};
const svc = () => (d.querySelector("input[name=w-svc]:checked") || {}).value || "w";
let i = 0, lines = 2, busy = false;
const flow = () => FLOW[svc()];
const show = () => {
  const f = flow(), cur = f[i];
  all.forEach(s => s.classList.toggle("on", s.dataset.k === cur));
  $("prog").style.gridTemplateColumns = `repeat(${f.length},minmax(0,1fr))`;
  $("prog").innerHTML = f.map((_,k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("");
  byK(cur).querySelector(".qn").textContent = `Question ${i+1} of ${f.length}`;
  $("locHelp").textContent = svc() === "w" ? "Your address finds each carrier's coverage on your street and sets your state's taxes." : "Your address finds the internet providers that serve your block, what they charge, and what's being built.";
  $("wb").style.visibility = i ? "visible" : "hidden";
  $("wn").textContent = i === f.length - 1 ? "See my results" : "Next";
  $("werr").textContent = ""; $("wstat").textContent = ""; $("w-pick").innerHTML = "";
  d.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid"));
  // Focus follows the step, so it never drops to <body> when a step has no text field (a11y B2)
  d.setAttribute("aria-labelledby", byK(cur).querySelector(".q").id);
  if (d.open) focusStep();
};
// Synchronous, so focus can't land late on a field the user has already left
const focusStep = () => {
  const st = byK(flow()[i]);
  (st.querySelector("input:not([type=radio]):not([type=checkbox])") || st.querySelector("input[type=radio]:checked") || st.querySelector(".q")).focus();
};
// The first step the current flow still needs an answer for (after "what do you have")
const firstMissing = () => {
  const f = flow();
  if (f.includes("bill") && !(num($("w-bill").value) > 0)) return "bill";
  if (f.includes("ibill") && !(num($("w-ibill").value) > 0)) return "ibill";
  return "loc";
};
const open = (e, step) => { e && e.preventDefault && e.preventDefault(); const k = step ? flow().indexOf(step) : -1; i = k > 0 ? k : 0; show(); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute("open",""); focusStep(); };
document.querySelectorAll("[data-open]").forEach(b => { b.setAttribute("aria-haspopup", "dialog"); b.addEventListener("click", open); });
const zipOk = () => { const z = $("w-zip").value; return z.length === 5 && !!stateOf(z); };
const check = () => {
  const k = flow()[i];
  const bad = (id, m) => { const f = $(id); if (f) f.setAttribute("aria-invalid", "true"); return m; };
  if (k === "bill" && !(num($("w-bill").value) > 0)) return bad("w-bill", "Enter your monthly phone plan cost.");
  if (k === "ibill" && !(num($("w-ibill").value) > 0)) return bad("w-ibill", "Enter your monthly internet bill.");
  if (k === "loc" && $("w-addr").value.trim()) { WF.normalize(); const f = WF.get(); if (!f.zip && !(f.city && f.st)) return bad(f.city ? "w-st" : "w-city", "Add your city and state, or your ZIP."); }
  if (k === "loc" && !$("w-addr").value.trim()) {
    if (svc() !== "w" && !zipOk()) return bad("w-zip", "Enter your street address, or at least your 5-digit ZIP.");
    if (!$("w-st").value && !zipOk()) return bad("w-zip", "Enter your address, a valid ZIP or pick a state."); }
  return "";
};
// Geocode the wizard's address; true when we can move on
async function locate(){
  const a = WF.query();
  if (!a) { geo = null; return true; }
  if (isGeo(a)) { setGeo(geo, WF.unit()); return true; }
  busy = true; const wn = $("wn"), txt = wn.textContent; busyBtn(wn, true, "Finding your address…"); $("wstat").textContent = "Finding your address…";
  let ms;
  try { ms = await goaAddr.geocode(a); }
  catch (e) { $("w-addr").setAttribute("aria-invalid", "true"); $("werr").textContent = "The Census address service didn't answer. Try again, or clear the address and use your ZIP."; return false; }
  finally { busy = false; busyBtn(wn, false, txt); $("wstat").textContent = ""; }
  if (!ms.length) {
    const z = (a.match(ZIPRE) || [])[1] || ($("w-zip").value.length === 5 ? $("w-zip").value : "");
    $("w-addr").setAttribute("aria-invalid", "true");
    $("werr").innerHTML = `The Census Bureau couldn't match that address. Check the street number and spelling, and include the city and state.${z && stateOf(z) ? ` <button type="button" class="btn btn-quiet btn-sm" id="w-zonly" style="margin-top:8px">Continue with ZIP ${esc(z)} only</button>` : " Or clear it and use your ZIP."}`;
    if ($("w-zonly")) $("w-zonly").onclick = () => { geo = null; WF.clear(); HF.clear(); $("w-zip").value = z; $("w-st").value = stateOf(z); next(); };
    return false;
  }
  if (ms.length > 1) { $("werr").textContent = ""; picker($("w-pick"), ms, m => { setGeo(m, WF.unit()); next(); }); return false; }
  if (differs(a, ms[0])) { $("werr").textContent = ""; didYouMean($("w-pick"), ms[0], m => { setGeo(m, WF.unit()); next(); }, () => { $("w-addr").focus(); $("w-addr").select(); }); return false; }
  setGeo(ms[0], WF.unit()); return true;
}
const next = () => { if (i < flow().length - 1) { i++; show(); } else { closing = true; d.close(); run(); } };
let closing = false;
$("wf").addEventListener("submit", async e => {
  e.preventDefault(); if (busy) return;
  const m = check(); if (m) { $("werr").textContent = m; const f = d.querySelector(".wiz-step.on [aria-invalid]"); if (f) f.focus(); return; }
  if (flow()[i] === "loc" && !(await locate())) return;
  // Internet with only a ZIP: say what that costs before moving on (UX-19)
  if (flow()[i] === "loc" && svc() !== "w" && !$("w-addr").value.trim() && !$("w-pick").querySelector("#w-zgo")) return zipOnlyAsk();
  next();
});
const zipOnlyAsk = () => {
  $("werr").textContent = "";
  $("w-pick").innerHTML = `<div class="picks" role="group" aria-labelledby="w-zq"><p class="meta" id="w-zq">With just a ZIP we can't list providers or prices, only local speeds. Add your street address to compare prices.</p><div class="res-btns"><button type="button" class="btn btn-primary btn-sm" id="w-zadd">Add my address</button><button type="button" class="btn btn-quiet btn-sm" id="w-zgo">Continue with ZIP</button></div></div>`;
  $("w-zadd").onclick = () => { $("w-pick").innerHTML = ""; $("w-addr").focus(); };
  $("w-zgo").onclick = () => { $("w-pick").innerHTML = ""; next(); };
  $("w-zadd").focus();
};
d.addEventListener("change", e => { if (e.target.name === "w-svc") show(); });
$("w-addr").addEventListener("input", () => { $("w-pick").innerHTML = ""; });
d.addEventListener("input", e => e.target.removeAttribute && e.target.removeAttribute("aria-invalid"));
$("w-addr").addEventListener("focus", () => goaAddr.warm(), {once: true});
// Closing the wizard without finishing: put focus back somewhere useful (a11y M7)
d.addEventListener("close", () => { if (closing) { closing = false; return; } if (!document.activeElement || document.activeElement === document.body) $("h-addr").focus(); });
$("wb").addEventListener("click", () => { if (i > 0) { i--; show(); } });
$("wx").addEventListener("click", () => d.close());
d.addEventListener("click", e => { if (e.target === d) d.close(); });
$("w-lm").onclick = () => { lines = Math.max(1, lines - 1); $("w-lines").textContent = lines; };
$("w-lp").onclick = () => { lines = Math.min(5, lines + 1); $("w-lines").textContent = lines; };
$("w-zip").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g,"").slice(0,5); if (e.target.value.length === 5) { const s = stateOf(e.target.value); if (s) $("w-st").value = s; } });

/* ======== results ======== */
function readForm(){
  const g = isGeo(WF.key()) ? {...geo, unit: WF.unit()} : null;
  return {sv: svc(), zip: g ? g.zip : $("w-zip").value, bill: num($("w-bill").value), owe: num($("w-owe").value) || 0, ibill: num($("w-ibill").value), ispd: num($("w-ispd").value),
    st: (g && NAMES[g.st] ? g.st : "") || $("w-st").value || stateOf($("w-zip").value), lines,
    mine: (d.querySelector("input[name=w-sig]:checked") || {}).value || "ok", bund: $("w-bund").checked, geo: g};
}
/* What's saved (privacy.html "Your answers" must match): the answers themselves (service, bills, speed,
   lines, owed, signal, bundle) always; where you live (address, block, coordinates, ZIP and state) only
   with Remember ticked. Without a place there is nothing to show on return, so no results are restored. */
function save(S){
  const rem = remember();
  store.set("goa", {sv: S.sv, bill: S.bill, ibill: S.ibill, ispd: S.ispd, lines: S.lines, owe: S.owe, mine: S.mine, bund: S.bund, rem,
    st: rem ? S.st : "", z: rem ? S.zip : "", geo: rem ? S.geo : null});
  // This tab's copy, place included, so Back from methodology.html shows the same results (FQ-06).
  // sessionStorage ends with the tab; Forget clears it too.
  sess.set({sv: S.sv, bill: S.bill, ibill: S.ibill, ispd: S.ispd, lines: S.lines, owe: S.owe, mine: S.mine, bund: S.bund, st: S.st, z: S.zip, geo: S.geo, y: 0});
}
function run(){ const S = readForm(); save(S); render(S); }

let tok = 0, settled = false;
// Fill a section. Sections announce nothing while results load: one summary message goes out when all have
// settled (UX-13). A section that arrives after that announces its own heading.
const fill = (my, id, html) => { if (my === tok && $(id)) { const el = $(id); el.innerHTML = html; el.removeAttribute("aria-busy");
  if (el.querySelector(".fut-empty")) { const a = $("resIn").querySelector(`.res-toc a[href="#${id}"]`); if (a) a.remove(); }
  const t = el.querySelector("h2"); if (t && t.id) { el.setAttribute("aria-labelledby", t.id); el.removeAttribute("aria-label"); }
  if (settled && t) say(t.textContent); } };
const loadingSec = (id, label, what) => `<section class="res-sec" id="${id}" aria-busy="true" aria-label="${label}"><div class="meta">${label}</div><p class="meta">${what}</p></section>`;
// The section name is part of the heading, so the headings list says which section you're in (UX-08)
const secHd = (label, title, id) => `<h2 id="${id}-h"><span class="meta sec-l">${label}</span><span class="sr-only">: </span>${title}</h2>`;

/* Results summary (UX-02): the answer first. sum is filled by each section as it resolves. */
function sumBody(S, sum, A, phoneOn){
  const P = sum.phone, N = sum.net;
  const yr = (P && P.saves ? P.year : 0) + (N && N.best ? N.best.yr : 0);
  const pending = (phoneOn && !P) || (A && S.sv !== "w" && !N);
  const total = Math.round(yr) >= 1 ? `You could save about ${usd(yr)} a year` : pending ? "Working out your savings…" : phoneOn || S.ibill > 0 ? "We didn't find a cheaper option than what you pay now" : "Here's what you can get where you live";
  const li = [];
  if (S.sv !== "i") li.push(`<li><b>Phone:</b> ${!phoneOn ? `<button type="button" class="btn btn-quiet btn-sm" id="sumBill">Add your phone bill to see your savings</button>`
    : !P ? "comparing plans…" : P.err ? "plan prices didn't load. Refresh to try again."
    : P.fit === "none" ? `no plan we compared is confirmed to fit everything you picked. <a href="#r-plans">See the plans</a>`
    : P.saves ? `${esc(P.names)}, ${usd(P.month,2)}/mo out the door (with taxes and fees)${P.fit ? ", and it fits what you picked" : ""}. Save ${usd(P.year)}/yr. <a href="#r-plans">See it</a>`
    : `no plan we compared costs less than your ${usd(S.bill,2)}. <a href="#r-plans">See every plan</a>`}</li>`);
  if (S.sv !== "w") li.push(`<li><b>Home internet:</b> ${!A ? `add your street address to see providers and prices. <a href="#hAddr" id="sumAddr">Look up my address</a>`
    : !N ? "checking the providers on your block…"
    : N.best ? `${esc(N.best.name)}, ${usd(N.best.m,2)}/mo at its regular price${N.need ? `, about ${mbps(N.need)} or faster` : ""}. Save ${usd(N.best.yr)}/yr. <a href="#r-net">See all ${int(N.count)} provider${N.count === 1 ? "" : "s"}</a>`
    : `${N.count ? `${int(N.count)} provider${N.count === 1 ? "" : "s"} on your block` : "no provider files service on your block"}${S.ibill > 0 && N.count ? ", none cheaper than what you pay" + (N.need ? " at your speed" : "") : ""}. <a href="#r-net">Details</a>`}</li>`);
  if (sum.cov) li.push(`<li><b>Signal:</b> ${sum.cov} ${A ? '<a href="#r-cov">Details</a>' : ""}</li>`);
  return `<p class="big" id="sum-total">${total}</p><ul class="facts">${li.join("")}</ul>
    <div class="hero-cta">${phoneOn && P && !P.err ? '<a class="btn btn-primary btn-sm" href="#r-plans">See the best phone plan</a><a class="btn btn-quiet btn-sm" href="#catch">What\'s the catch?</a>' : ""}<button type="button" class="btn btn-red btn-sm" id="fo-top">How to leave</button><a class="btn btn-quiet btn-sm" href="switch.html">Switch checklist</a></div>`;
}

async function render(S){
  SW = S;
  const my = ++tok; settled = false; await Promise.all([dataReady, manifestReady, featReady]); if (my !== tok) return;
  const A = !!S.geo, g = S.geo, h = [], phoneOn = S.sv !== "i" && S.bill > 0, sum = {};
  if (!A && S.zip && window.goaMap) { try { await goaMap.lookups(); } catch (e) { /* ZIP lookups unavailable: state-level results */ } if (my !== tok) return; }
  const cty = () => window.goaMap ? (A ? goaMap.countyById(g.county) || goaMap.county(g.zip) : goaMap.county(S.zip)) : null;
  // Puerto Rico and the territories: one clear message, and no requests for files that don't exist (FQ-05)
  const TERR = {PR: "Puerto Rico", VI: "the U.S. Virgin Islands", GU: "Guam", AS: "American Samoa", MP: "the Northern Mariana Islands"};
  if (A && !NAMES[g.st]) {
    const where = TERR[g.st] || "this area";
    $("resIn").innerHTML = `<div class="res-hd"><div class="stack-s"><div class="meta">Your results for</div><h2 id="res-h" tabindex="-1">${esc(g.address)}</h2></div><div class="res-btns"><button class="btn btn-quiet btn-sm" id="newAddr">Another address</button></div></div>
      <div class="note" style="margin-top:var(--s5)"><svg aria-hidden="true"><use href="#info"/></svg><span>We don't have provider data for ${esc(where)} yet. This site covers the 50 states and DC. ${link("https://broadbandmap.fcc.gov/home", "The FCC map lists every provider at your address")}.</span></div>`;
    $("results").hidden = false;
    $("newAddr").onclick = () => { $("top").scrollIntoView({behavior: rm() ? "auto" : "smooth"}); $("h-addr").select(); $("h-addr").focus({preventScroll: true}); };
    requestAnimationFrame(() => { if (my === tok) $("results").scrollIntoView({behavior: rm() ? "auto" : "smooth"}); });
    if (!S.quiet) $("res-h").focus({preventScroll: true});
    say(`We don't have provider data for ${where} yet.`);
    return;
  }
  if (A) {
    // Phone users came for the phone answer: plans and coverage first (UX-02)
    const secs = [["r-net", "Home internet", loadingSec("r-net", "Home internet", "Looking up the providers on your block…")],
      ["r-fut", "Coming to your area", loadingSec("r-fut", "Coming to your area", "Looking up planned builds…")],
      ["r-cov", "Phone coverage", loadingSec("r-cov", "Phone coverage at your address", "Loading carrier filings and speed tests…")],
      ["r-plans", "Phone plans", phoneOn ? loadingSec("r-plans", "Phone plans", "Comparing plans…") : `<section class="res-sec" id="r-plans" aria-labelledby="r-plans-h">${secHd("Phone plans", "Compare phone plans, out the door", "r-plans")}<p class="lead" style="margin-top:var(--s3)">Add your AT&amp;T phone bill and line count to see every plan with your state's taxes, and how each network covers your address.</p><button class="btn btn-primary" style="margin-top:var(--s4)" id="addBill">Add my phone bill</button></section>`]];
    if (phoneOn) secs.unshift(...secs.splice(2, 2).reverse());
    h.push(`<div class="res-hd"><div class="stack-s"><div class="meta">Your results for</div><h2 id="res-h" tabindex="-1">${esc(g.address)}</h2><p class="meta">Census block ${esc(g.block)} (the few streets around you)${g.countyName ? `, ${esc(g.countyName)}` : ""}. Matched by the U.S. Census geocoder.</p>${g.unit ? `<p class="meta res-unit" id="res-unit">Results are for your building at ${esc(g.address)}. Everything below is looked up by census block or map square, not by unit, so your unit (${esc(g.unit)}) doesn't change it. It wasn't sent anywhere.</p>` : ""}</div><div class="res-btns"><button class="btn btn-quiet btn-sm" id="newAddr">Another address</button><button class="btn btn-quiet btn-sm" id="edit">Change answers</button></div></div>
      <nav class="res-toc" aria-label="Your results">${secs.map(([id, l]) => `<a href="#${id}">${l}</a>`).join("")}</nav>`);
    secs.forEach(x => h.push(x[2]));
    h.push(OPT_SLOTS);
    h.push(`<div class="note" style="margin-top:var(--s7)"><svg aria-hidden="true"><use href="#info"/></svg><span>Something wrong for your address? Providers and carriers file this data themselves. ${link("https://broadbandmap.fcc.gov/home", "Check the FCC map for your exact address and challenge wrong data")}. It's free, and providers must respond. <a href="methodology.html">How we get the numbers</a>.</span></div>`);
  } else {
    const ph = phoneOn ? `<div id="r-plans" style="${S.sv === "b" ? "margin-top:var(--s7)" : ""}">${phone(S, {cty: cty()}, true, sum)}</div>` : "";
    if (phoneOn && S.sv === "b") h.push(ph);
    if (S.sv !== "w") h.push(`<div${phoneOn ? ' style="margin-top:var(--s7)"' : ""}>${internet(S, cty(), S.sv === "i" || phoneOn)}</div>`);
    if (S.sv !== "w" && cty()) h.push(loadingSec("r-fut", "Coming to your area", "Looking up planned builds…"));
    if (phoneOn && S.sv !== "b") h.push(ph);
    // Wireless without a bill (e.g. a ZIP-only start): never an empty page (QA-01)
    if (S.sv === "w" && !phoneOn) h.push(`<div class="res-hd"><div class="stack-s"><div class="meta">Phone plans${S.st && NAMES[S.st] ? ` in ${esc(NAMES[S.st])}` : ""}</div><h2 id="res-h" tabindex="-1">Compare phone plans, out the door</h2></div></div><p class="lead" style="margin-top:var(--s3)">Add your AT&amp;T phone bill and line count to see every plan with your state's taxes, and how each network covers your area.</p><button class="btn btn-primary" style="margin-top:var(--s4)" id="addBill">Add my phone bill</button>`);
    h.push(OPT_SLOTS);
  }
  h.push(`<div class="redfield" style="margin-top:var(--s7);border-radius:var(--r3);padding:var(--s6)"><div class="end"><div class="stack-s"><h2 id="fo-h" data-polite="Ready? Leave AT&amp;T.">Ready? Tell AT&amp;T to fuck off.</h2><p class="lead">Here's how to leave without losing your number.</p><p><a href="switch.html">Open your switch checklist</a></p></div><button class="btn btn-white btn-xl" id="fo" aria-controls="exit">Show me how to leave</button></div></div><p class="meta" id="donateLine" hidden style="margin-top:var(--s4)">This site has no ads and takes no commissions. If it helped, you can <a href="donate.html">chip in toward hosting</a>.</p>`);
  $("resIn").innerHTML = h.join("");
  // The first heading of the results takes focus; the page doesn't read out the whole block (a11y B1)
  const rh = $("resIn").querySelector("h2");
  if (rh) { rh.id = "res-h"; rh.tabIndex = -1; }
  // The summary goes right after the first header (UX-02)
  const hd = $("resIn").querySelector(".res-hd");
  const sumHTML = `<section class="res-sum card" id="res-sum" aria-labelledby="sum-h"><h2 id="sum-h" class="sr-only">Your answer</h2><div id="sum-in">${sumBody(S, sum, A, phoneOn)}</div></section>`;
  if (hd) hd.insertAdjacentHTML("afterend", sumHTML); else $("resIn").insertAdjacentHTML("afterbegin", sumHTML);
  const wire = () => {
    $("sumBill") && ($("sumBill").onclick = addBill);
    $("fo-top") && ($("fo-top").onclick = showExit);
  };
  const drawSum = () => { if (my === tok && $("sum-in")) { $("sum-in").innerHTML = sumBody(S, sum, A, phoneOn); wire(); } };
  sumHook = drawSum;
  // Adding the bill starts at the first question still missing, not question 1 (UX-03)
  const addBill = () => { const r = d.querySelector("input[name=w-svc][value=b]"); if (S.sv === "i" && r) r.checked = true; open(null, firstMissing()); };
  wire();
  politeIn($("resIn"));
  $("results").hidden = false;
  $("edit") && ($("edit").onclick = open);
  // Once there are results, the nav button changes the answers rather than "starting" (UX-10)
  document.querySelectorAll(".nav [data-open]").forEach(n => { n.textContent = "Change answers"; });
  $("addBill") && ($("addBill").onclick = addBill);
  $("newAddr") && ($("newAddr").onclick = () => { $("top").scrollIntoView({behavior: rm() ? "auto" : "smooth"}); $("h-addr").select(); $("h-addr").focus({preventScroll: true}); });
  $("fo").onclick = showExit;
  donateReady.then(ok => { if (ok && my === tok && $("donateLine")) $("donateLine").hidden = false; });
  // Fill the map first: it changes the page height above the results. Then scroll on the next frame (UX-01).
  if (window.goaMap) { if (A) goaMap.mark(g.lat, g.lng, "Your address", g.county); else if (S.zip) goaMap.search(S.zip); }
  // The hero estimate shows its own number in place, so the page stays where it is (S.stay)
  if (!S.stay) requestAnimationFrame(() => { if (my === tok) $("results").scrollIntoView({behavior: rm() ? "auto" : "smooth"}); });
  if (rh && !S.quiet) rh.focus({preventScroll: true});
  const done = ps => Promise.allSettled(ps).then(() => { if (my !== tok) return; drawSum(); settled = true; say(`Results ready${A ? ` for ${g.address}` : ""}. ${$("sum-total").textContent}.`); });
  const fx = {};
  if (!A) {
    optSecs(my, null);
    const c = cty(), ps = [];
    if ($("r-fut") && c) ps.push(futureSec(my, {block: null, county: c.id}, false, S.st).then(x => fill(my, "r-fut", x)));
    done(ps);
    return;
  }
  // Address mode: everything below loads in parallel and fills in as it arrives
  const sqP = goaAddr.carriers(g.st, g.lat, g.lng).catch(() => null);
  const msP = goaAddr.measured(g.st, g.lat, g.lng, 1).catch(() => null);
  const netP = fixedSec(S, msP, fx);
  optSecs(my, netP.then(() => fx.pids || null, () => null));
  const ps = [
    netP.then(x => { sum.net = fx.sum || {count: 0}; fill(my, "r-net", x); drawSum(); }).catch(() => { sum.net = {count: 0}; fill(my, "r-net", secHd("Home internet", "Home internet providers didn't load", "r-net") + `<p class="meta">Refresh to try again.</p>`); drawSum(); })
      .then(() => msP).then(ms => measSlot(my, ms)),
    futureSec(my, {block: g.block, county: g.block.slice(0, 5)}, true, g.st).then(x => fill(my, "r-fut", x)),
    Promise.all([sqP, msP]).then(([sq, ms]) => { fill(my, "r-cov", coverageSec(S, sq, ms, cty(), sum)); drawSum(); })];
  if (phoneOn) ps.push(sqP.then(sq => { fill(my, "r-plans", phone(S, {sq, cty: cty()}, false, sum)); drawSum(); }));
  done(ps);
}

// Show the exit plan and move focus to it (a11y M5)
function showExit(e){
  if (e && e.preventDefault) e.preventDefault();
  const x = $("exit"), hd = x.querySelector("h2"); x.hidden = false; hd.tabIndex = -1;
  x.scrollIntoView({behavior: rm() ? "auto" : "smooth"}); hd.focus({preventScroll: true});
}

/* ---- 1. Home internet at the address ---- */
const TECH = {fiber:["Fiber",1,"Fiber to the home"], cable:["Cable",2,"Cable (coax)"], fw_licensed:["5G/4G home internet",3,"5G home internet (wireless, no cable to your house)"], fw_lbr:["Fixed wireless",4,"Wireless home internet from a local company"], copper:["DSL",5,"DSL (older phone-line internet)"], fw_unlicensed:["Fixed wireless",6,"Wireless home internet from a local company"], other:["Other",7,"Other technology"]};
const WIRED = new Set(["fiber","cable","copper"]);
const tl = t => TECH[t] || TECH.other;
const isAtt = (pid, name) => String(pid) === "130077" || /^at&t\b/i.test(name || "");
const pct = s => s == null ? null : s > 1 ? s / 100 : s;
function reach(o, n){
  if (o.served != null && n) return o.served >= n ? (n === 1 ? "Serves the one home or business the FCC counts on your block" : `Serves all ${int(n)} homes and businesses the FCC counts on your block`) : `Serves ${int(o.served)} of the ${int(n)} homes and businesses the FCC counts on your block`;
  const s = pct(o.share); return s != null ? `Serves ${Math.round(s * 100)}% of the locations on your block` : "";
}
const monthly = p => (+p.price || 0) + (+p.equipment || 0);
/* Regular (post-promo) price. null when only a promo price is published: "price_after_unknown": true, or an
   intro period with no after-price. Such a price is never used as the long-run price in savings or ranking. */
const regUnknown = p => p.price_after_unknown === true || p.price_after === "unknown" || (+p.intro_months > 0 && (p.price_after == null || !isFinite(+p.price_after)));
const later = p => regUnknown(p) ? null : p.price_after != null && isFinite(+p.price_after) ? +p.price_after + (+p.equipment || 0) : monthly(p);
const laterSort = p => { const v = later(p); return v == null ? Infinity : v; };
const PROMO_ONLY = "promo price; regular price not published";
// An FCC speed of 0 means none was reported
const fccSpd = n => +n > 0 ? mbps(+n) : "";
const spdPair = (dn, up) => +dn > 0 ? `up to ${mbps(+dn)} down${+up > 0 ? ` / ${mbps(+up)} up` : ""} advertised` : "speed not reported";
// Cheapest plan at about the user's current speed (or the cheapest at all), among plans this block can get
// Plan families for matching a provider's own plans to what it filed: cable and fiber are one wired family,
// since cable companies often file fiber and the reverse (PM-08)
const pfam = t => /^fw_|^fixed_wireless$/.test(t) ? "fixed_wireless" : t === "gso" || t === "ngso" || t === "satellite" ? "satellite" : t === "cable" || t === "fiber" ? "wired" : t;
// "Starting at" prices vary by area: labeled, and never picked as the best alternative (PM-09)
const isStarting = p => p.starting === true;
/* Cheapest plan at about the user's current speed (or the cheapest at all), among plans this block can get.
   eff: the speed we credit a plan with. Fixed wireless and satellite are sold as one product, so their
   advertised speed is capped at the FCC filing for the block (PM-02); null = not published (PM-03). */
function pickPlan(prov, offers, need){
  const top = {}; offers.forEach(o => { const f = pfam(o.tech); top[f] = Math.max(top[f] || 0, +o.down || 0); });
  const maxAll = Math.max(0, ...Object.values(top));
  const wl = p => /^(fixed_wireless|satellite)$/.test(pfam(p.tech));
  const ok = ((prov && prov.plans) || []).filter(p => p.price != null && (!p.tech || top[pfam(p.tech)] != null) && (wl(p) || !(p.down > (p.tech ? top[pfam(p.tech)] : maxAll) * 1.1)))
    .map(p => { const f = top[pfam(p.tech)], d = +p.down > 0 ? +p.down : null;
      const eff = wl(p) ? (f > 0 ? (d ? Math.min(d, f) : null) : d) : d;
      return {...p, eff, capped: wl(p) && d != null && f > 0 && f < d}; });
  const unmatched = !ok.length && !!(prov && prov.plans && prov.plans.length);
  if (!ok.length) return {ok, best: null, unmatched};
  const meets = ok.filter(p => !(need > 0) || (p.eff != null && p.eff >= need * .9));
  const cheap = (a, b) => (isStarting(a) ? 1 : 0) - (isStarting(b) ? 1 : 0) || laterSort(a) - laterSort(b) || monthly(a) - monthly(b);
  const known = ok.filter(p => p.eff != null);
  const best = meets.length ? meets.slice().sort(cheap)[0] : known.length ? known.slice().sort((a,b) => b.eff - a.eff)[0] : ok.slice().sort(cheap)[0];
  // Cheapest plan of any known speed, for the "if you can live with a slower plan" line (PM-01)
  const any = ok.filter(p => !isStarting(p) && later(p) != null).sort(cheap)[0] || null;
  return {ok: ok.sort((a,b) => (a.down||0) - (b.down||0) || monthly(a) - monthly(b)), best, any, short: !meets.length && best.eff != null, unknown: !meets.length && best.eff == null};
}
// "$40.00/mo for 12 months, then $85.00/mo": promo and regular price at the same weight (FQ-07)
function priceTxt(p){
  const m = monthly(p), r = later(p), mo = +p.intro_months > 0 ? ` for ${int(+p.intro_months)} month${+p.intro_months === 1 ? "" : "s"}` : "";
  if (regUnknown(p)) return `${usd(m,2)}/mo${mo}, promo; regular price not published`;
  return r != null && Math.abs(r - m) > .005 ? `${usd(m,2)}/mo${mo}, then ${usd(r,2)}/mo` : `${usd(m,2)}/mo`;
}
const equipTxt = p => p.equipment == null ? ", equipment fee not published" : +p.equipment ? `, includes ${usd(+p.equipment,2)}/mo equipment` : "";
function planRows(ps){
  const spd = p => [+p.down > 0 ? `${mbps(p.down)} down` : "", +p.up > 0 ? `${mbps(p.up)} up` : ""].filter(Boolean).join(" / ") || "Speed not published";
  return ps.map(p => `<tr><td>${esc(p.name || "Plan")}<br><span class="meta">${spd(p)}${p.capped ? `, FCC filing here ${mbps(p.eff)}` : ""}${+p.typical_down > 0 ? `, typically ${mbps(p.typical_down)}` : ""}${+p.data_cap_gb > 0 ? `, ${int(+p.data_cap_gb)} GB data cap` : ""}${+p.contract_months > 0 ? `, ${int(+p.contract_months)}-month contract` : ""}${equipTxt(p)}${+p.one_time ? `, ${usd(+p.one_time,2)} one-time` : ""}${isStarting(p) ? ", starting price" : ""}${p.price_note ? `. ${esc(p.price_note)}` : ""}${p.src ? ` · ${link(p.src, "source")}${p.checked ? `, checked ${esc(fmtDate(p.checked))}` : ""}` : ""}</span></td><td>${priceTxt(p)}</td></tr>`).join("");
}
// The measured-speed rows for the slot in "Home internet". null = still loading (same two rows, so no jump).
function measBody(ms){
  const f = ms && ms.f;
  if (ms === null) return `<div class="kv"><span>Measured home internet nearby, all providers</span><b class="num">Loading…</b></div><p class="meta" style="margin-top:6px">Speed tests near your address, Ookla Speedtest open data.</p>`;
  if (!(f && f.tests)) return `<div class="kv"><span>Measured home internet nearby, all providers</span><b>No tests</b></div><p class="meta" style="margin-top:6px">No home internet speed tests recorded within about 1 km, Ookla Speedtest open data, ${esc(OOKLA)}.</p>`;
  return `<div class="kv"><span>Measured home internet within ${nf(f.within)} km, all providers</span><b class="num">${mbps(f.down)} down / ${mbps(f.up)} up</b></div><p class="meta" style="margin-top:6px">${int(f.tests)} speed test${f.tests === 1 ? "" : "s"} in ${f.near.length} square${f.near.length === 1 ? "" : "s"} of about 600 m, Ookla Speedtest open data, ${esc(OOKLA)}.</p>`;
}
const measSlot = (my, ms) => { if (my !== tok) return; const el = $("resIn").querySelector("[data-meas]"); if (el) { el.innerHTML = measBody(ms || false); el.removeAttribute("aria-busy"); } };
async function fixedSec(S, msP, fx = {}){
  const g = S.geo, L = "Home internet";
  // Measured speeds (Ookla tiles) load separately: providers don't wait for them (FQ-03). The slot keeps
  // its height while they load, then measSlot() fills it in place.
  const meas = `<div class="meas" data-meas aria-busy="true">${measBody(null)}</div>`;
  const notYet = () => secHd(L, "Providers by address aren't available yet", "r-net") + `<p class="lead" style="margin-top:var(--s3)">We're still loading the FCC's provider-by-address data into this site. Until then, the FCC's own map lists every provider at your address.</p><div style="margin-top:var(--s4)">${meas}</div><div style="margin-top:var(--s4)">${link("https://broadbandmap.fcc.gov/home", "Check my address on the FCC map", "btn btn-primary btn-sm")}</div>`;
  if (!window.goaFixed) return notYet();
  const [r, isp, REL] = await Promise.all([goaFixed.lookup(g.block).catch(() => undefined), goaAddr.json("data/isp_plans.json"), goaAddr.json("data/isp_reliability.json")]);
  if (r === null) return notYet(); // no FCC file for this county on the site yet
  if (r === undefined) return secHd(L, "The FCC provider data didn't load", "r-net") + `<p class="meta" style="margin-top:var(--s3)">Refresh to try again, or check the ${link("https://broadbandmap.fcc.gov/home", "FCC map")}.</p>${meas}`;
  const offers = (r && r.offers) || [], sats = (r && r.satellite) || [], n = r && r.locations;
  const P = (isp && isp.providers) || {}, need = S.ispd > 0 ? S.ispd : 0, ib = S.ibill > 0 ? S.ibill : 0;
  const groups = new Map();
  for (const o of offers) { const k = String(o.pid); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
  const G = [...groups].map(([pid, os]) => {
    os.sort((a,b) => tl(a.tech)[1] - tl(b.tech)[1] || (b.down||0) - (a.down||0));
    const prov = P[pid], name = (prov && prov.name) || os[0].brand || "Unknown provider";
    return {pid, os, prov, name, att: isAtt(pid, name), wired: os.some(o => WIRED.has(o.tech)), pk: pickPlan(prov, os, need)};
  }).sort((a,b) => tl(a.os[0].tech)[1] - tl(b.os[0].tech)[1] || (b.os[0].down||0) - (a.os[0].down||0));
  fx.pids = new Set([...G.map(x => x.pid), ...sats.map(x => String(x.pid))]);
  const wired = G.filter(x => x.wired), rivals = wired.filter(x => !x.att);
  let title;
  if (!G.length) title = n ? "No home internet provider files service on your block" : "The FCC counts no homes on your census block";
  else if (wired.length && !rivals.length && wired.every(x => x.att)) title = "AT&amp;T is the only wired internet provider on your block";
  else if (!wired.length) title = "No wired internet reaches your block";
  else title = `${wired.length} wired provider${wired.length === 1 ? "" : "s"} on your block${G.length > wired.length ? `, plus ${G.length - wired.length} wireless` : ""}`;
  const lead = [];
  if (n) lead.push(`The FCC records home internet location by location. ${n === 1 ? "The FCC counts one home or business on your census block" : `Your census block has ${int(n)} homes and businesses`}; a provider listed here serves at least one of them, so check that it serves yours.`);
  if (wired.length && !rivals.length) lead.push(`Your only other choices are ${G.length > wired.length ? "wireless home internet and " : ""}satellite.`);
  // Cheapest real alternative to the AT&T internet bill, at the user's speed or faster (PM-01). A slower plan
  // only appears as a labeled second line. Only published regular prices count; "starting at" prices don't.
  const NOT_INCL = " (plan price only; taxes, fees and install not included)";
  let cmp = "";
  if (ib) {
    const cand = G.filter(x => !x.att), byM = (a, b) => a.m - b.m;
    const b = cand.filter(x => x.pk.best && !x.pk.short && !x.pk.unknown && !isStarting(x.pk.best) && later(x.pk.best) != null).map(x => ({x, p: x.pk.best, m: later(x.pk.best)})).sort(byM)[0];
    const slow = need ? cand.filter(x => x.pk.any && x.pk.any.eff != null && x.pk.any.eff < need * .9).map(x => ({x, p: x.pk.any, m: later(x.pk.any)})).filter(a => a.m < ib && (!b || a.m < b.m)).sort(byM)[0] : null;
    const promoOnly = cand.filter(x => x.pk.best && !x.pk.short && later(x.pk.best) == null).length;
    const nm = a => `<b>${esc(a.x.name)} ${esc(a.p.name || "")}</b>`, less = a => `costs ${usd(ib - a.m,2)} a month less than you pay AT&amp;T, ${usd((ib - a.m) * 12)} a year, at its regular price`;
    const v = b || slow, bars = v ? `<div class="vs" style="margin-top:var(--s5)" role="img" aria-label="Monthly, regular price: AT&amp;T today ${usd(ib,2)}, ${esc(v.x.name)} ${usd(v.m,2)}"><div class="meta">${need ? `Monthly, regular price, plan price only${b ? `, about ${mbps(need)} or faster` : ", slower than your plan"}` : "Cheapest plan on your block, regular price, plan price only"}</div>
      <div class="r"><span>AT&amp;T today</span><div class="bar red"><i style="width:${Math.min(100, ib / Math.max(ib, v.m) * 100)}%"></i></div><span class="num">${usd(ib,2)}</span></div>
      <div class="r"><span>${esc(v.x.name)}</span><div class="bar save"><i style="width:${Math.min(100, v.m / Math.max(ib, v.m) * 100)}%"></i></div><span class="num">${usd(v.m,2)}</span></div></div>` : "";
    const main = b ? (b.m < ib ? `${nm(b)} ${less(b)}${need ? `, at about your ${mbps(need)} or faster` : ""}${NOT_INCL}.` : need ? `Nothing on your block at about ${mbps(need)} or faster costs less than your ${usd(ib,2)} AT&amp;T bill at its regular price.` : `No provider on your block beats your ${usd(ib,2)} AT&amp;T bill at its regular price.`)
      : need && slow ? `No other provider here publishes a regular price for a plan at about ${mbps(need)} or faster.` : "";
    if (b && b.m < ib) fx.best = {name: `${b.x.name} ${b.p.name || ""}`.trim(), m: b.m, yr: (ib - b.m) * 12};
    // No speed given: say what speed the cheapest plan is, and offer to compare like for like (UX-04)
    const spdNote = !need && b && b.m < ib ? ` That's ${b.p.eff != null ? mbps(b.p.eff) : "a plan with no published speed"}. If your AT&amp;T plan is faster, <button type="button" class="linkish" id="addSpd">add your speed</button> to compare like for like.` : "";
    const second = slow ? ` If you can live with ${mbps(slow.p.eff)}: ${nm(slow)} ${less(slow)}${NOT_INCL}.` : "";
    const promo = promoOnly ? ` ${promoOnly === 1 ? "One provider publishes" : `${int(promoOnly)} providers publish`} only a promo price, so ${promoOnly === 1 ? "it isn't" : "they aren't"} in this comparison.` : "";
    cmp = main || second ? bars + `<p style="margin-top:var(--s3)">${main}${spdNote}${second}${promo}</p>`
      : promoOnly ? `<p class="meta" style="margin-top:var(--s4)">The providers we have prices for on your block publish only a promo price, so we can't say what you'd pay after it ends or compare it to your ${usd(ib,2)} AT&amp;T bill. Their FCC broadband labels show the regular price.</p>`
      : (rivals.length ? `<p class="meta" style="margin-top:var(--s4)">We don't have regular prices yet for the other providers on your block${need ? ` at about ${mbps(need)}` : ""}, so we can't compare them to your ${usd(ib,2)} AT&amp;T bill. Their FCC broadband labels show the full monthly price.</p>` : "");
  }
  const card = x => {
    const p = x.pk.best, lbl = x.prov && x.prov.labels_url;
    const reg = p ? later(p) : null, save = ib && p && !x.att && reg != null && !x.pk.short && !x.pk.unknown && !isStarting(p) ? ib - reg : null;
    const yr = save == null ? 0 : Math.round(Math.abs(save) * 12), atReg = p && reg != null && Math.abs(reg - monthly(p)) > .005 ? ` at its ${usd(reg,2)} regular price` : "";
    const sv = save == null ? "<span></span>" : yr < 1 ? `<span class="sv neg">Same as you pay</span>` : `<span class="sv ${save > 0 ? "" : "neg"}">${save > 0 ? `Save <span class="num">${usd(save * 12)}/yr</span>` : `<span class="num">${usd(-save * 12)}/yr</span> more`}${atReg}</span>`;
    const why = !p ? "" : x.pk.short ? " (the fastest they sell here; slower than your plan)" : x.pk.unknown ? " (speed not published)" : reg == null ? ` (${PROMO_ONLY})` : isStarting(p) ? " (starting price; varies by area)" : need ? " (cheapest at about your speed or faster, regular price)" : " (cheapest at regular price)";
    const spd = p ? (p.capped ? `${mbps(p.down)} advertised, FCC filing here ${mbps(p.eff)}, ` : +p.down > 0 ? `${mbps(p.down)}, ` : "speed not published, ") : "";
    const techName = t => { const l = tl(t)[0]; return /^[A-Z][a-z]/.test(l) ? l.toLowerCase() : l; };
    return `<div class="opt prov"><div class="opt-top"><h3>${esc(x.name)}${x.att && !/^AT&T/i.test(x.name) ? ' <span class="tag red">AT&amp;T</span>' : ""}</h3>${p ? `<span class="price">${priceTxt(p)}</span>${sv}` : `<span class="meta">${x.pk.unmatched ? `No published plan for its ${esc(techName(x.os[0].tech))} service here` : "Price not collected yet"}</span><span></span>`}</div>
      <div class="tags">${x.os.map(o => `<span class="tag ${o.tech === "fiber" ? "save" : ""}">${esc(tl(o.tech)[0])}</span>`).join("")}${x.os.some(o => pct(o.share) != null && pct(o.share) < .5) ? '<span class="tag warn">Serves part of your block</span>' : ""}</div>
      <ul class="facts">${x.os.map(o => `<li><b>${o.tech === "copper" && +o.down > 140 ? "Copper (DSL/G.fast)" : esc(tl(o.tech)[2])}:</b> ${spdPair(o.down, o.up)}${o.flagged ? " (as filed with the FCC; likely a filing error)" : ""}${o.lowLat === false ? ", high latency" : ""}. ${esc(reach(o, n))}.</li>`).join("")}
        ${p ? `<li><b>${esc(p.name || "Cheapest plan")}</b>${why}: ${spd}${priceTxt(p)}${equipTxt(p).replace(", includes", ", including")}${+p.one_time ? `, plus ${usd(+p.one_time,2)} up front` : ""}.</li>` : ""}</ul>${relLine(REL, x.pid)}
      <details><summary>${x.pk.ok.length ? `All ${x.pk.ok.length} plan${x.pk.ok.length === 1 ? "" : "s"} available here, fees and sources` : "Where to find prices"}</summary>${x.pk.ok.length ? `<table>${planRows(x.pk.ok)}</table>` : ""}
        <p>${lbl ? link(lbl, "FCC broadband labels") + " (every fee, by law)" : "Ask for the FCC broadband label: providers must show the full monthly price and every fee."}${x.prov && x.prov.plans_url ? ` · ${link(x.prov.plans_url, "Plan page")}` : ""}${isp && isp.checked ? ` · Prices checked ${esc(fmtDate(isp.checked))}` : ""}</p></details></div>`;
  };
  const sat = sats.length ? `<details class="sat"><summary>Satellite, available almost anywhere with a clear view of the sky (${sats.length})</summary>${sats.map(s => { const pr = P[String(s.pid)], pk = pickPlan(pr, [{tech: s.tech, down: s.down}], 0), p = pk.ok.slice().sort((a,b) => laterSort(a) - laterSort(b) || monthly(a) - monthly(b))[0];
      return `<div class="kv"><span><b>${esc((pr && pr.name) || s.brand)}</b> · ${s.tech === "ngso" ? "newer satellite (like Starlink)" : "older satellite, slow to respond (laggy for video calls)"} · ${+s.down > 0 ? `up to ${mbps(s.down)}${+s.up > 0 ? ` / ${mbps(s.up)}` : ""}` : "speed not reported"}${pct(s.countyShare) != null ? ` · offered at ${Math.round(pct(s.countyShare) * 100)}% of your county's locations` : ""}</span><b class="num">${p ? (regUnknown(p) ? `from ${usd(monthly(p),2)}/mo, promo` : Math.abs(later(p) - monthly(p)) > .005 ? `${usd(monthly(p),2)}/mo promo, then ${usd(later(p),2)}` : `from ${usd(monthly(p),2)}/mo`) : ""}</b></div>`; }).join("")}</details>` : "";
  fx.sum = {count: G.length, need, best: fx.best || null};
  return secHd(L, title, "r-net") + (lead.length ? `<p class="lead" style="margin-top:var(--s3)">${lead.join(" ")}</p>` : "") + cmp
    + (G.length ? `<div style="margin-top:var(--s5)">${G.map(card).join("")}</div>` : `<p class="meta" style="margin-top:var(--s3)">${n ? "" : "The FCC's location list has no residential location on your block, so no wired provider is listed for it. "}Check the FCC map for your exact address: filings change every six months, and you can add a missing location.</p>`)
    + sat + (meas ? `<div style="margin-top:var(--s5)">${meas}</div>` : "")
    + `<p class="src">Providers, technologies and speeds: FCC National Broadband Map, provider filings${r && r.asof ? ` as of ${esc(fmtDate(r.asof))}` : ""}, top advertised speeds by location. Prices: each provider's plan pages and broadband labels${isp && isp.checked ? `, checked ${esc(fmtDate(isp.checked))}` : ""}.${isp ? "" : " Prices aren't loaded yet."}</p>`;
}
/* Customer satisfaction for a provider, from data/isp_reliability.json (ACSI and J.D. Power), with its sources.
   Shown only where the file has a score for this FCC provider ID. Scores are national or regional, not your street. */
function relLine(R, pid){
  const x = R && R.providers && R.providers[String(pid)], S = (R && R.sources) || {}, own = x && x.src && typeof x.src === "object" ? x.src : {};
  if (!x || typeof x !== "object") return "";
  const yr = v => /^\d{4}$/.test(String(v)) ? String(v) : "", out = [], src = u => { const h = link(u, "source"); return h ? ` (${h})` : ""; };
  const a = x.acsi;
  if (a && fnum(a.score) != null && yr(a.year)) out.push(`ACSI ${yr(a.year)}: ${int(a.score)} out of 100${fstr(a.brand) ? ` for ${esc(a.brand)}` : ""}${src(own.acsi || S[`acsi_${yr(a.year)}`])}`);
  const jd = (Array.isArray(x.jdpower) ? x.jdpower : []).filter(j => j && fnum(j.score) != null && fnum(j.rank) != null && yr(j.year) && fstr(j.region));
  if (jd.length) out.push(`J.D. Power ${yr(jd[0].year)}: ${jd.map(j => `${esc(j.region)} ${int(j.score)}, ranked ${int(j.rank)}${j.tie === true ? " (tied)" : ""}`).join("; ")}${src(own.jdpower || S[`jdpower_${yr(jd[0].year)}`])}`);
  return out.length ? `<p class="rel"><b>Customer ratings:</b> ${out.join(". ")}. National or regional surveys, not your street.</p>` : "";
}
const DISCLAIM = `Carriers and providers file coverage and availability with the FCC themselves. Prices change. Check with the provider at your address before you switch. <a href="methodology.html">How we get the numbers</a>.`;
// ZIP mode: county measured speeds only
function internet(S, c, solo){
  const {zip, ibill, ispd} = S, f = c && c.s && c.s.f, m = c && c.s && c.s.m;
  const where = c ? `${esc(cName(c))}, ${esc(c.st)}` : `ZIP ${esc(zip)}`;
  const perMbps = ispd > 0 ? `<div class="kv"><span>You pay per Mbps of plan speed</span><b class="num">${usd(ibill/ispd,3)}</b></div>` : "";
  return `<div class="res-hd"><div class="stack-s"><div class="meta">Home internet: ${where}, AT&amp;T bill ${usd(ibill,2)}</div><h2>${f ? `Homes near you measure ${nf(f[0])} Mbps on average.` : "No home internet speed tests recorded in your county."}</h2></div>${solo ? '<button class="btn btn-quiet btn-sm" id="edit">Change answers</button>' : ""}</div>
    <div class="res-grid"><div class="stmt"><div class="stmt-hd"><h3>Measured in ${where}</h3><span class="tag">Real speed tests</span></div>
      <div class="stmt-row"><span>Home internet download</span><span class="num">${f ? nf(f[0]) + " Mbps" : "–"}</span></div>
      <div class="stmt-row"><span>Home internet upload</span><span class="num">${f ? nf(f[1]) + " Mbps" : "–"}</span></div>
      <div class="stmt-row"><span>Delay (lower is better)</span><span class="num">${f ? nf(f[2]) + " ms" : "–"}</span></div>
      <div class="stmt-row"><span>Speed tests behind these numbers</span><span class="num">${f ? nf(f[3]) : "0"}</span></div>
      <div class="stmt-row"><span>Mobile download, same county</span><span class="num">${m ? nf(m[0]) + " Mbps" : "–"}</span></div>
      <div class="stmt-total"><div><div class="meta">Your AT&amp;T internet</div><div class="big num" style="color:var(--ink)">${usd(ibill,2)}<span style="font-size:.4em;letter-spacing:0">/mo</span></div></div>${ispd>0?`<span class="tag">${nf(ispd)} Mbps plan</span>`:""}</div></div>
    <div class="res-side"><div class="stack-s"><div class="meta">Who can serve your address</div><p style="font-size:15px;color:var(--ink-2)">Wired internet depends on your exact street address. Enter it at the top of the page and we'll list every provider the FCC has on your block, with prices.</p></div>
      ${perMbps}<a class="btn btn-primary btn-sm" href="#hAddr" id="toAddr">Look up my address</a>
      <div class="note"><svg aria-hidden="true"><use href="#info"/></svg><span>Averages are Ookla Speedtest data, ${esc(OOKLA)}, all providers combined.</span></div></div></div>
    <p class="meta" style="margin-top:var(--s4)">${DISCLAIM}</p>`;
}
document.addEventListener("click", e => { if (e.target.closest("#addSpd")) open(null, "ibill"); });
document.addEventListener("click", e => { if (e.target.closest("#toAddr, #footAddr, #sumAddr")) { e.preventDefault(); $("top").scrollIntoView({behavior: rm() ? "auto" : "smooth"}); $("h-addr").focus({preventScroll: true}); } });

/* ---- 2. Coming to your area ---- */
const KIND = {bead:"BEAD grant", rdof:"FCC RDOF award", cpf:"Capital Projects Fund", reconnect:"USDA ReConnect", state:"State grant", grant:"Grant", announced:"Announced build", private:"Announced build", award:"Award"};
const STATUS = {under_construction:"Under construction", awarded:"Awarded", announced:"Announced", completed:"Completed", defaulted:"Defaulted"};
// Statewide BEAD totals, shown when we have nothing finer for the address
async function beadState(st){
  const d = await goaAddr.json("data/future/states.json"), x = d && d.states && d.states[st];
  if (!x || !x.locations) return "";
  const t = x.tech || {}, parts = [["fiber","with fiber"],["fixed_wireless","with fixed wireless"],["cable","with cable"],["satellite","by satellite"]].filter(([k]) => t[k] > 0).map(([k, w]) => `${int(t[k])} ${w}`);
  return `<div class="note" style="margin-top:var(--s4)"><svg aria-hidden="true"><use href="#info"/></svg><span><b>Statewide, not your address:</b> ${esc(x.name)}'s federal BEAD grants will pay to connect ${int(x.locations)} homes and businesses that lack good internet${parts.length ? `, ${parts.join(", ")}` : ""}${x.bead_cost_usd ? `, for ${usd(+x.bead_cost_usd)}` : ""} (${safeUrl(x.locations_source) ? `location count: ${link(x.locations_source, "source")}${x.locations_source_date ? `, ${esc(fmtDate(x.locations_source_date))}` : ""}; ` : ""}the U.S. Commerce Department, ${link(x.source || x.page, "NTIA")}${x.ntia_updated ? `, updated ${esc(fmtDate(x.ntia_updated))}` : ""}). BEAD is federal money for internet where service is poor. Your state's broadband office publishes which addresses get it; ${link(x.page, `see ${esc(x.name)}'s BEAD page`)}.</span></div>`;
}
async function futureSec(my, q, addr, st){
  const L = "Coming to your area";
  const bead = beadState(st);
  if (!window.goaFuture) return secHd(L, "Address-level records aren't available yet", "r-fut") + (await bead || `<p class="meta" style="margin-top:var(--s3)">We're still collecting grant and build records. Check back soon.</p>`);
  // Skip the per-county request when the index says there's no file for it (saves a 404)
  const ix = await goaAddr.json("data/future/index.json"), cs = ix && Array.isArray(ix.counties) ? ix.counties.map(c => typeof c === "object" && c ? String(c.county || c.id || c.geoid || "") : String(c)) : null;
  const r = cs && !cs.includes(String(q.county)) ? {asof: ix.asof, items: []} : await goaFuture.lookup(q).catch(() => null);
  if (!r) return secHd(L, "Planned builds didn't load", "r-fut") + `<p class="meta" style="margin-top:var(--s3)">Refresh to try again.</p>`;
  const items = (r.items || []).slice().sort((a,b) => (b.here ? 1 : 0) - (a.here ? 1 : 0));
  const here = items.filter(x => x.here).length;
  const sb = items.length ? "" : await bead;
  const title = here ? `${here} funded or announced build${here === 1 ? " includes" : "s include"} your ${addr ? "block" : "area"}` : items.length ? `Builds are planned in your county, not ${addr ? "on your block" : "confirmed for your street"}` : sb ? "No address-level build records here yet" : "Nothing funded or announced here yet";
  const row = x => `<div class="opt"><div class="opt-top"><h3>${esc(x.provider || "Provider not named")} <span style="font-weight:500;color:var(--ink-2)">${esc(KIND[x.kind] || x.kind || "")}</span></h3>${x.amount_usd ? `<span class="num">${usd(+x.amount_usd)}</span>` : "<span></span>"}<span></span></div>
    <div class="tags">${x.here ? '<span class="tag save"><i></i>Includes your block</span>' : x.scope ? `<span class="tag">${esc(x.scope)}</span>` : ""}${x.tech ? `<span class="tag">${esc(TECH[x.tech] ? tl(x.tech)[0] : x.tech)}</span>` : ""}${x.status ? `<span class="tag ${/default|cancel|withdraw|revok/i.test(x.status) ? "warn" : ""}">${esc(STATUS[x.status] || x.status)}</span>` : ""}</div>
    <p class="sub">${[x.locations ? `${int(x.locations)} locations` : "", x.deadline ? `deadline ${esc(fmtDate(x.deadline))}` : "", x.note ? esc(x.note) : ""].filter(Boolean).join(" · ")}${x.source ? ` · ${link(x.source, "Source")}${x.source_date ? `, ${esc(fmtDate(x.source_date))}` : ""}` : ""}</p></div>`;
  // Nothing for this address: one collapsed line, not a full section between the user and their answer (UX-18)
  if (!items.length) return `<details class="sat fut-empty"><summary>${secHd(L, title, "r-fut")}</summary>${sb || `<p class="meta" style="margin-top:var(--s3)">No grants or announced builds in our records for your ${addr ? "block or county" : "county"} yet.</p>`}<p class="src">${sb ? "NTIA BEAD Final Proposal overviews, statewide" : "Public grant and award records"}${r.asof ? `, compiled ${esc(fmtDate(r.asof))}` : ""}.</p></details>`;
  return secHd(L, title, "r-fut") + (items.length ? `<p class="meta" style="margin-top:var(--s3)">Grants and announced builds that cover your ${addr ? "block" : "county"} come first. Money awarded isn't service installed: deadlines run years out and some awards fall through.</p><div style="margin-top:var(--s4)">${items.map(row).join("")}</div>` : `<p class="meta" style="margin-top:var(--s3)">No grants or announced builds in our records for your ${addr ? "block or county" : "county"} yet.</p>${sb}`)
    + `<p class="src">${items.length ? "Public grant and award records, linked on each item" : sb ? "NTIA BEAD Final Proposal overviews, statewide" : "Public grant and award records"}${r.asof ? `, compiled ${esc(fmtDate(r.asof))}` : ""}.</p>`;
}

/* ---- 3. Phone coverage at the address ---- */
// Coverage figures as a real table, so each percentage is tied to its carrier and column (UX-07)
const covTable = (cap, d) => `<table class="cov-t"><caption>${cap}</caption><thead><tr><th scope="col">Carrier</th><th scope="col">Outdoors</th><th scope="col">In a car</th></tr></thead><tbody>${Object.keys(CARR).map(k => `<tr${k === "att" ? ' class="kv-att"' : ""}><th scope="row">${CARR[k]}</th><td class="num">${nf(d[k][0])}%</td><td class="num">${nf(d[k][1])}%</td></tr>`).join("")}</tbody></table>`;
// The heading leads with the answer to "will I lose signal?" (UX-20); sum gets the same line for the summary
function coverageSec(S, sq, ms, c, sum = {}){
  const L = "Phone coverage at your address", m = ms && ms.m, cf = c && c.fcc;
  let title = "Carrier filings for your spot didn't load", body = "";
  const verdict = (d, where) => {
    const a = +d.att[0] || 0, best = ["vz","tm"].sort((x,y) => d[y][0] - d[x][0])[0], other = best === "vz" ? "tm" : "vz", gap = (+d[best][0] || 0) - a;
    const bothNear = Math.abs(gap) < 5 && Math.abs((+d[other][0] || 0) - a) < 5;
    return gap <= -5 ? `AT&amp;T claims more coverage ${where} than the others. Test before you switch.` : gap >= 5 ? `${CARR[best]} claims more coverage ${where} than AT&amp;T`
      : bothNear ? `All three networks claim about the same coverage ${where}` : `${CARR[best]} claims about the same coverage as AT&amp;T ${where}`;
  };
  const claims = d => `AT&amp;T claims 4G or 5G signal outdoors on ${nf(d.att[0])}% of it, Verizon ${nf(d.vz[0])}% and T-Mobile ${nf(d.tm[0])}%.`;
  if (sq) {
    title = !sq.found ? "No carrier files 4G coverage around you" : verdict(sq, "around you");
    body = `<p class="lead" style="margin-top:var(--s3)">${!sq.found ? "None of AT&amp;T, Verizon or T-Mobile told the FCC they cover the 2 km (1¼ mile) square around your address with 4G LTE." : `In the 2 km (1¼ mile) square around your address, ${claims(sq)}`} These are the carriers' own claims. Indoors is usually weaker.</p>
      <div class="cov-grid">${covTable("2 km square around you, 4G or 5G signal", sq)}${cf ? covTable(`All of ${esc(cName(c))}`, cf) : ""}</div>`;
  } else if (cf) {
    title = verdict(cf, `across ${esc(cName(c))}`);
    body = `<p class="lead" style="margin-top:var(--s3)">Across the county, ${claims(cf)} These are the carriers' own claims.</p><div class="cov-grid">${covTable(`All of ${esc(cName(c))}, 4G or 5G signal`, cf)}</div>`;
  }
  sum.cov = sq || cf ? title.replace(/\.?$/, ".") : "";
  // Which brands rent which network (data/plans.json "net"), said plainly (P2-2 cards same-towers, keep-the-towers)
  const by = n => [...new Set(PLANS.filter(p => p.net === n && !BIG.test(p.c)).map(p => p.c + (p.own ? ` (owned by ${p.own})` : "")))];
  const bV = by("V"), bT = by("T"), bA = by("A"), d0 = sq && sq.found ? sq : cf;
  const lead = d0 ? (["vz", "tm"].sort((x, y) => (+d0[y][0] || 0) - (+d0[x][0] || 0))[0]) : "vz", attAhead = d0 && (+d0.att[0] || 0) - Math.max(+d0.vz[0] || 0, +d0.tm[0] || 0) >= COVK;
  const ex = lead === "tm" ? [bT[0], "T-Mobile"] : [bV[0], "Verizon"], ex2 = ex[0] ? ex : bV[0] ? [bV[0], "Verizon"] : [bT[0], "T-Mobile"];
  const parts = [bV.length ? `${andJoin(bV)} on Verizon's` : "", bT.length ? `${andJoin(bT)} on T-Mobile's` : "", bA.length ? `${andJoin(bA)} on AT&T's` : ""].filter(Boolean);
  const netNote = parts.length ? `<p class="net-note"><b>Same towers, different bill.</b> Cheaper brands rent these three networks: ${esc(parts.join("; "))}.${ex2[0] ? ` If ${ex2[1]} covers you, ${esc(ex2[0])} covers you: same towers.` : ""}${attAhead ? ` AT&amp;T claims the most here. ${bA.length ? `${esc(andJoin(bA))} ${bA.length > 1 ? "run" : "runs"} on AT&amp;T's own towers, so you can keep them for less.` : "Plans on AT&amp;T's own network keep these towers; we don't have their prices yet."} Test any other network before you move your number.` : ""}</p>` : "";
  body += netNote;
  const near = m && m.near.length ? `<div class="kv-h" style="margin-top:var(--s5)">Measured mobile speeds within ${nf(m.within)} km, all carriers</div>
    <div class="kv"><span>Average of ${int(m.tests)} test${m.tests === 1 ? "" : "s"}</span><b class="num">${mbps(m.down)} down / ${mbps(m.up)} up</b></div>
    ${m.near.slice(0, 5).map(s => `<div class="kv"><span>${s.here ? "Your square" : `${s.d < .1 ? "Next door" : s.d.toFixed(1) + " km away"}`} <span class="meta">· ${int(s.tests)} test${s.tests === 1 ? "" : "s"}</span></span><b class="num">${mbps(s.down)} / ${mbps(s.up)}</b></div>`).join("")}
    ${m.tests < 10 ? `<p class="meta" style="margin-top:6px">Few tests here, so treat these as a hint, not a verdict.</p>` : ""}`
    : `<p class="meta" style="margin-top:var(--s4)">No mobile speed tests recorded within 3 km of your address.</p>`;
  return secHd(L, title, "r-cov") + body + near
    + `<p class="src">Coverage: FCC National Broadband Map, carriers' own 4G LTE filings${sq && sq.asof ? ` as of ${esc(fmtDate(sq.asof))}` : ""}, share of land in the 2 km (1¼ mile) map square holding your address. Speeds: Ookla Speedtest open data, ${esc(OOKLA)}, about 600 m squares.</p>`;
}

/* ---- 5. Optional sections: "Cheaper options if money is tight" (data/assistance.json) and "What AT&T has
   charged and raised" (data/att_fees.json). Each renders only when data/manifest.json lists its file and the
   file validates; otherwise nothing is requested and nothing is shown. Every string is escaped; links are
   https only. ---- */
const OPT_SLOTS = `<div id="r-help-slot"></div><div id="r-fees-slot"></div>`;
const isStr = v => typeof v === "string" && v.trim() !== "" && v.length < 2000;
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !isNaN(Date.parse(v));
const isMonth = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v));
const amt = v => typeof v === "number" && isFinite(v) && v >= 0;
// "2026-08-05" -> 5 Aug 2026, "2026-08" -> August 2026, other text as written
const when = v => isDay(v) ? fmtDate(v) : isMonth(v) ? (window.goaSite ? goaSite.fmtDate(v, "month") : v) : String(v);
// source may list several URLs separated by ";": keep the https ones
const srcs = v => typeof v === "string" ? v.split(/\s*;\s*/).map(safeUrl).filter(Boolean) : [];
// Unconfirmed: an explicit flag, or the researcher's own wording ("no AT&T confirmation was found", "; confirm)")
const UNCONF = /\bunconfirmed\b|\bnot (?:yet )?(?:confirmed|verified)\b|\bno [\w&]+ confirmation\b|;\s*confirm\)/i;
const unconfirmed = x => x.unconfirmed === true || x.flag === 1 || x.flag === true || Object.values(x).some(v => typeof v === "string" && UNCONF.test(v));
const optData = {};
function optJSON(path, check){
  if (!optData[path]) optData[path] = manifestReady.then(by => Object.values(by).some(d => d && d.path === path) ? getJSON(path) : null)
    .then(x => { const ok = Array.isArray(x) ? x.filter(i => i && typeof i === "object" && !Array.isArray(i) && check(i)) : []; return ok.length ? ok : null; });
  return optData[path];
}
const okAssist = x => isStr(x.program) && isStr(x.who_qualifies) && isStr(x.what_you_get) && (amt(x.monthly_price_or_discount) || isStr(x.monthly_price_or_discount))
  && (x.providers == null || (Array.isArray(x.providers) && x.providers.length && x.providers.every(p => /^\d{1,10}$/.test(String(p)))))
  && !!safeUrl(x.how_to_apply_url) && srcs(x.source).length > 0 && (isDay(x.source_date) || isMonth(x.source_date));
const okFee = x => isStr(x.item) && (amt(x.amount) || isStr(x.amount)) && (x.since == null || isStr(x.since)) && (x.note == null || typeof x.note === "string")
  && srcs(x.source).length > 0 && (isDay(x.source_date) || isMonth(x.source_date));
const srcLine = x => { const u = srcs(x.source); return `${u.map((h, k) => link(h, u.length > 1 ? `Source ${k + 1}` : "Source")).join(", ")}, ${esc(when(x.source_date))}`; };
const UNC_TAG = '<span class="tag warn">Unconfirmed</span>';
function helpSec(items, pids, names){
  // Address mode: nationwide programs plus the plans of providers on the block. ZIP or state: provider plans
  // go behind a disclosure, since we can't say they serve the address.
  const all = items.filter(x => !x.providers), prov = items.filter(x => x.providers && (!pids || x.providers.some(p => pids.has(String(p)))));
  if (!all.length && !prov.length) return "";
  const who = x => x.providers ? x.providers.map(p => names[String(p)] || `FCC provider ${p}`) : null;
  const card = x => { const p = x.monthly_price_or_discount, w = who(x), u = unconfirmed(x);
    return `<div class="opt"><div class="opt-top"><h3>${esc(x.program)}</h3>${amt(p) ? `<span class="num">${usd(p,2)}/mo</span>` : "<span></span>"}<span></span></div>
      ${u || !w ? `<div class="tags">${w ? "" : '<span class="tag">Any provider in the program</span>'}${u ? UNC_TAG : ""}</div>` : ""}
      <ul class="facts"><li><b>Who qualifies:</b> ${esc(x.who_qualifies)}</li><li><b>What you get:</b> ${esc(x.what_you_get)}</li>${amt(p) ? "" : `<li><b>Price or discount:</b> ${esc(p)}</li>`}${w ? `<li><b>Offered by:</b> ${esc(w.join(", "))}${pids ? "" : ", only where it serves your address"}</li>` : ""}</ul>
      <p class="sub">${link(x.how_to_apply_url, `How to apply for ${esc(x.program)}`)} · ${srcLine(x)}</p></div>`; };
  return `<section class="res-sec" id="r-help">${secHd("If money is tight", "Cheaper options if money is tight", "r-help")}
    <p class="meta" style="margin-top:var(--s3)">Discount programs and low-cost plans for phone and home internet. Each one has its own rules, so check that you qualify before you apply.${pids ? (prov.length ? " Provider plans are listed because that provider files service on your block." : "") : ""}</p>
    <div style="margin-top:var(--s4)">${all.map(card).join("")}${pids ? prov.map(card).join("") : ""}</div>
    ${!pids && prov.length ? `<details class="sat"><summary>Low-cost plans from ${int(prov.length)} provider${prov.length === 1 ? "" : "s"}, if they serve your address</summary>${prov.map(card).join("")}</details>` : ""}</section>`;
}
const FEES_SHOWN = 6;
function feesSec(items){
  const row = x => `<div class="kv"><span><b>${esc(x.item)}</b>${unconfirmed(x) ? " " + UNC_TAG : ""}<br><span class="meta">${[x.since != null ? `Since ${esc(when(x.since))}` : "", x.note ? esc(x.note) : ""].filter(Boolean).join(". ")}${x.since != null || x.note ? " " : ""}${srcLine(x)}</span></span><b${amt(x.amount) ? ' class="num"' : ""}>${amt(x.amount) ? usd(x.amount,2) : esc(x.amount)}</b></div>`;
  const top = items.slice(0, FEES_SHOWN), rest = items.slice(FEES_SHOWN);
  return `<section class="res-sec" id="r-fees">${secHd("AT&amp;T's charges", "What AT&amp;T has charged and raised", "r-fees")}
    <p class="meta" style="margin-top:var(--s3)">Fees and price increases AT&amp;T has added, each with its public source. Check your own bill for what applies to you.</p>
    <div style="margin-top:var(--s4)">${top.map(row).join("")}</div>
    ${rest.length ? `<details class="sat"><summary>${int(rest.length)} more charge${rest.length === 1 ? "" : "s"} and increases</summary>${rest.map(row).join("")}</details>` : ""}</section>`;
}
// pidsP: providers on the block (address mode), or null when unknown (ZIP or state results)
function optSecs(my, pidsP){
  const put = (slot, id, label, html) => {
    if (my !== tok || !html || !$(slot)) return;
    $(slot).outerHTML = html;
    const toc = $("resIn").querySelector(".res-toc");
    if (toc) toc.insertAdjacentHTML("beforeend", `<a href="#${id}">${label}</a>`);
  };
  Promise.all([optJSON("data/assistance.json", okAssist), pidsP]).then(async ([items, pids]) => {
    if (!items) return;
    const isp = items.some(x => x.providers) && window.goaAddr ? await goaAddr.json("data/isp_plans.json") : null, names = {};
    for (const [k, v] of Object.entries((isp && isp.providers) || {})) if (v && typeof v.name === "string") names[k] = v.name;
    put("r-help-slot", "r-help", "If money is tight", helpSec(items, pids, names));
  });
  optJSON("data/att_fees.json", okFee).then(items => { if (items) put("r-fees-slot", "r-fees", "AT&amp;T's charges", feesSec(items)); });
}

/* ---- 4. Phone plans ---- */
// "Verizon's network", "Verizon's or T-Mobile's network"
const netOf = net => net === "VT" ? "Verizon's or T-Mobile's network" : NETN[net] ? `${NETN[net]}'s network` : "its own network";
const ownTag = p => p.own ? `<span class="tag red">Owned by ${esc(p.own)}</span>` : "";
// fee/act null in the data: the price shown leaves them out, and says so
const feeTag = p => p.feeUnk || p.actUnk ? '<span class="tag warn">Fees unknown</span>' : "";
// "via" names the network a brand runs on (AT&T-network plans); an "Owned by X." opening repeats the owner tag
const viaLine = p => { const o = `Owned by ${p.own}.`, v = p.own && p.via.toLowerCase().startsWith(o.toLowerCase()) ? p.via.slice(o.length).trim() : p.via; return v ? `<p class="sub via">${esc(v)}</p>` : ""; };
// Out the door for every plan at the visitor's line count and state. Shared by the hero estimate and the results.
function quote(S){
  const {lines, st, bund, owe = 0, bill} = S, rate = TAX[st] ?? TAX_AVG;
  const otd = p => { const plan = p.t[lines-1], fees = (p.fee || 0) * lines, tax = p.tax ? 0 : (plan + fees) * rate / 100, month = plan + fees + tax; return {...p, plan, fees, tax, month}; };
  const rows = PLANS.filter(p => (bund || !p.bund) && p.t[lines-1] != null).map(p => {
    const r = otd(p);
    return {...r, save: bill - r.month, year: (bill - r.month) * 12, covered: payoff(p, owe, lines)};
  }).sort((a,b) => b.year - a.year);
  const att = ATT.filter(p => p.t && p.t[lines-1] != null).map(otd).sort((a,b) => a.month - b.month);
  return {rows, att, a0: att[0], rate};
}
const andJoin = a => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
// Plans section state, so the needs picker can re-rank in place
let PH = null, sumHook = null, SW = null;
const PLANS_SHOWN = 5;
function phone(S, cx, zipMode, sum = {}){
  PH = {S, cx, zipMode, sum};
  const {bill, owe, lines, st, mine, bund} = S;
  if (!PLANS.length) sum.phone = {err: true};
  if (!PLANS.length) return `<div class="res-hd"><div class="stack-s"><div class="meta">Phone plans</div><h2 id="r-plans-h">Phone plan prices didn't load</h2></div>${zipMode && S.sv === "w" ? '<button class="btn btn-quiet btn-sm" id="edit">Change answers</button>' : ""}</div><p class="meta" style="margin-top:var(--s3)">We won't compare your bill against old prices. Refresh to try again.</p>`;
  const Q = quote(S), rate = Q.rate, rateNote = TAX[st] != null ? `${esc(NAMES[st])}'s ${+TAX_YEAR} rate` : `the ${+TAX_YEAR} national average`;
  const all = Q.rows.map(r => ({...r, cv: coverage(r.net, mine, cx)})), att = Q.att, a0 = Q.a0;
  all.forEach(r => { r.nf = needFit(r); });
  // AT&T's towers lead at this address (both other networks "test" or "poor" on local figures): plans on AT&T's
  // network go first (P2-2 card "keep-the-towers")
  const other = ["V", "T"].map(n => coverage(n, mine, cx)), attLeads = other.every(c => c.local && c.fit !== "good") && other.some(c => /Test first|Worse/.test(c.v));
  const onAtt = all.filter(r => r.net === "A");
  const RANK = {fit: 0, unconf: 1, miss: 2};
  const rows = all.slice().sort((a, b) => (picked.length ? RANK[a.nf.st] - RANK[b.nf.st] : 0) || (attLeads ? (a.net === "A" ? 0 : 1) - (b.net === "A" ? 0 : 1) : 0) || b.year - a.year);
  const gone = PLANS.filter(p => (bund || !p.bund) && p.t[lines-1] == null), name = p => `${p.c} ${p.p}`;
  // Past maxl a plan isn't sold at that size: that's "not offered", not an unconfirmed price (RF-5)
  const notSold = gone.filter(p => p.maxl && lines > p.maxl), missing = gone.filter(p => !(p.maxl && lines > p.maxl)).map(name);
  const fits = picked.length ? rows.filter(r => r.nf.st === "fit") : rows;
  const known = fits.filter(r => !r.feeUnk), lead = known.length ? known : fits;
  const b = lead[0] || rows[0], bFits = !!fits[0], L = `${lines} line${lines>1?"s":""}`, h = [];
  const max = Math.max(bill, b ? b.month : 0, a0 ? a0.month : 0);
  // A definition list, so each amount is tied to its label (UX-07)
  const receipt = r => `<dl class="stmt-rows"><div class="stmt-row"><dt>${esc(r.p)}, ${L}</dt><dd class="num">${usd(r.plan,2)}</dd></div>
    <div class="stmt-row"><dt>Extra carrier fees${r.feeUnk ? ": unknown, not included" : r.fee?` (${usd(r.fee,2)} a line)`:""}</dt><dd class="num">${r.feeUnk ? "?" : usd(r.fees,2)}</dd></div>
    <div class="stmt-row"><dt>${r.tax?`Taxes and government fees <span class="meta">est. ${rate.toFixed(2)}%</span>`:"Taxes: already in the price"}</dt><dd class="num">${r.tax ? usd(r.tax,2) : "—"}</dd></div>
    <div class="stmt-row"><dt><b>Monthly, out the door</b></dt><dd class="num"><b>${usd(r.month,2)}</b></dd></div></dl>`;
  // Ties name every carrier (PM-13); "saves you $0" never shows (PM-14)
  const tied = b ? [...new Set(lead.filter(r => Math.abs(r.month - b.month) < .005).map(r => r.c))] : [];
  const saves = b && bFits && Math.round(b.year) >= 1;
  sum.phone = {saves, names: andJoin(tied), month: b ? b.month : 0, year: b ? b.year : 0, fit: picked.length ? (bFits ? "fit" : "none") : ""};
  if (zipMode && b) sum.cov = `Coverage vs AT&amp;T for ${esc(b.c)}: ${esc(b.cv.v)}.`;
  const s1 = tied.length > 1 ? "" : "s";
  const head = !picked.length ? (saves ? `${esc(andJoin(tied))} save${s1} you ${usd(b.year)} a year.` : "You're already paying the same as or less than every plan we compared.")
    : !bFits ? "No plan we compared is confirmed to fit everything you picked."
    : saves ? `${esc(andJoin(tied))} fit${s1} what you picked and save${s1} you ${usd(b.year)} a year.` : `The cheapest plan that fits what you picked costs ${usd(Math.abs(b.year))} a year more than you pay.`;
  h.push(`<div class="res-hd"><div class="stack-s"><div class="meta">Phone plans: ${L} in ${esc(NAMES[st] || "your state")}, AT&amp;T bill ${usd(bill,2)}</div><h2 id="r-plans-h">${head}</h2></div>${zipMode && S.sv === "w" ? '<button class="btn btn-quiet btn-sm" id="edit">Change answers</button>' : ""}</div>`);
  const tags = r => { const pb = priBadge(r); return `<span class="tag">${esc(NETN[r.net] || r.net)} network</span>${ownTag(r)}${feeTag(r)}<span class="tag ${r.cv.cls}"><i></i>Coverage: ${esc(r.cv.v)}</span>${pb ? `<span class="tag ${pb.cls}">${esc(pb.tag)}</span>` : ""}`; };
  const give = r => { const g = giveUp(r); return g.length ? `<p class="give"><b>What you give up:</b> ${esc(g.join(". "))}. <a href="#catch">What's the catch?</a></p>` : ""; };
  const kpLim = r => { const o = r.po, cap = o.per_account != null ? o.per_account : o.max_lines ? o.per_line * o.max_lines : 0;
    return [`up to ${usd(o.per_line)} a line`, o.max_lines ? `${int(o.max_lines)} line${o.max_lines === 1 ? "" : "s"} at most` : "", o.min_lines > 1 ? `${int(o.min_lines)} lines at least` : "", cap ? `${usd(cap)} an account at most` : ""].filter(Boolean).join(", "); };
  const kpNote = r => !r.po ? "" : r.po.min_lines && lines < r.po.min_lines ? ` ${esc(r.c)}'s ${esc(r.po.name)} needs at least ${int(r.po.min_lines)} lines, so it pays nothing for ${L}.`
    : ` ${esc(r.c)}'s ${esc(r.po.name)} pays back up to ${usd(r.covered)} of it, best case (${kpLim(r)}).`;
  if (b) h.push(`<div class="res-grid"><div class="stmt"><div class="stmt-hd"><h3>${esc(b.c)}${b.p && b.p !== b.c ? ` ${esc(b.p)}` : ""}, ${picked.length ? (bFits ? "cheapest that fits you" : "cheapest, not confirmed to fit") : "cheapest"}${tied.length > 1 ? ` <span class="meta">(tied with ${esc(andJoin(tied.filter(c => c !== b.c)))})</span>` : ""}</h3><span class="tag">${esc(netOf(b.net)).replace(/^./, c => c.toUpperCase())}</span></div>${viaLine(b)}${receipt(b)}
    <div class="stmt-total"><div><div class="meta">${b.save > 0 ? "You keep" : "Costs you more"}</div><div class="big num" style="${b.save>0?"":"color:var(--ink)"}">${usd(Math.abs(b.year))}<span style="font-size:.4em;letter-spacing:0">/yr</span></div></div><span class="tag ${b.save>0?"save":""}"><i></i>${usd(Math.abs(b.save),2)} ${b.save>0?"less":"more"} a month</span></div></div>
    <div class="res-side"><div class="vs" role="img" aria-label="Monthly, out the door: AT&amp;T today ${usd(bill,2)}${a0 ? `, AT&amp;T's own price ${usd(a0.month,2)}` : ""}, ${esc(b.c)} ${usd(b.month,2)}"><div class="meta">Monthly, out the door</div>
      <div class="r"><span>AT&amp;T today</span><div class="bar red"><i style="width:${bill / max * 100}%"></i></div><span class="num">${usd(bill,2)}</span></div>
      ${a0 ? `<div class="r"><span>AT&amp;T's own price${a0 && a0.flag ? " (unconfirmed)" : ""}</span><div class="bar"><i style="width:${a0.month / max * 100}%"></i></div><span class="num">${usd(a0.month,2)}</span></div>` : ""}
      <div class="r"><span>${esc(b.c)}</span><div class="bar save"><i style="width:${b.month / max * 100}%"></i></div><span class="num">${usd(b.month,2)}</span></div></div>
      ${a0 ? `<p style="font-size:15px;color:var(--ink-2)">AT&amp;T's own ${esc(a0.p)} for ${L} costs ${usd(a0.month,2)} a month out the door today${bill - a0.month >= 5 ? `, ${usd(bill - a0.month,2)} less than you pay. Older plans and add-ons explain some of the gap` : a0.month > bill ? ". That's more than you pay now, so you're likely on an older, cheaper plan. Switching AT&amp;T plans wouldn't save you money" : ""}.${a0.flag ? ` <span class="flag">AT&amp;T's price for ${L} is unconfirmed.</span>` : ""}</p>` : ""}
      <div class="tags">${tags(b)}</div>${give(b)}
      <hr class="rule"><div class="stack-s"><div class="meta">Coverage vs AT&amp;T</div><div><span class="tag ${b.cv.cls}"><i></i>${esc(b.cv.v)}</span></div><p style="font-size:15px;color:var(--ink-2)">${esc(b.cv.why)}</p></div>
      ${owe > 0 ? `<div class="note"><svg aria-hidden="true"><use href="#info"/></svg><span>You owe ${usd(owe)} on phones. Leaving makes it due on your last AT&amp;T bill, whichever carrier you pick.${kpNote(b)}</span></div>` : ""}
      <div class="res-btns">${link(b.u, `See ${esc(b.c)} plans`, "btn btn-quiet btn-sm")}<a class="btn btn-primary btn-sm" href="switch.html">Start my switch checklist</a></div></div></div>`);
  // Needs picker (C1 3.4)
  const nFit = picked.length ? rows.filter(r => r.nf.st === "fit").length : 0, nUn = picked.length ? rows.filter(r => r.nf.st === "unconf").length : 0;
  const nMsg = picked.length ? `${int(nFit)} of ${int(rows.length)} plans fit what you picked${nUn ? `; ${int(nUn)} more aren't confirmed either way` : ""}. Savings are always against your ${usd(bill,2)} bill.` : "Pick what you need and we'll rank the cheapest plans that fit. Plans whose details we couldn't confirm say so.";
  PH.msg = picked.length ? `${int(nFit)} plan${nFit === 1 ? " fits" : "s fit"} what you picked.${bFits && b ? ` Cheapest: ${b.c} ${b.p}, ${usd(b.month,2)} a month.` : ""}` : "Plans ranked by price.";
  h.push(`<fieldset class="needs" id="needs"><legend>What matters to you? <span class="meta">Pick up to ${NEED_MAX}</span></legend><div class="chips">${NEEDS.map(([k, l]) => `<label class="chip"><input type="checkbox" name="need" value="${k}"${picked.includes(k) ? " checked" : ""}${!picked.includes(k) && picked.length >= NEED_MAX ? " disabled" : ""}><span>${esc(l)}</span></label>`).join("")}</div><p class="meta">${nMsg}</p></fieldset>`);
  // "What's the catch?" (C1 3.3, P2-2 cards same-towers and deprioritization): every figure is computed from the data
  const brands = n => [...new Set(all.filter(r => r.net === n && !BIG.test(r.c)).map(r => r.c))];
  const ex = brands("V")[0] || brands("T")[0], exNet = brands("V")[0] ? "Verizon" : "T-Mobile";
  const aPri = a0 ? prio(a0) : null;
  const steady = all.filter(r => fullPri(prio(r))).sort((x, y) => x.month - y.month)[0];
  h.push(`<details class="catch" id="catch"><summary>What's the catch?</summary>
    <p>There are three big networks: AT&amp;T, Verizon and T-Mobile. Cheaper brands don't build towers; they rent these.${ex ? ` ${esc(ex)} runs on ${exNet}'s towers, so if ${exNet} covers you, ${esc(ex)} covers you too.` : ""}</p>
    <p>The real catch is <dfn id="deprio">deprioritization</dfn>: when a tower is packed, the network serves its higher-priority customers first and everyone else's data waits, so it slows down. On a quiet tower it makes no difference. You'd notice it at a stadium, a festival or a jammed downtown at rush hour.${aPri && aPri.gb > 0 && aPri.gb !== Infinity ? ` AT&amp;T does it too: its ${esc(a0.p)} has full priority only for the first ${nf(aPri.gb)} GB a month.` : ""}</p>
    ${steady && a0 && steady.month < a0.month ? `<p>Want to skip the line? Pick <b>Never slows down</b> above. ${esc(steady.c)} ${esc(steady.p)} keeps full priority for ${usd(steady.month,2)} a month out the door for ${L}, vs ${usd(a0.month,2)} for AT&amp;T's ${esc(a0.p)}.</p>` : ""}
    <p class="meta">Data priority from each carrier's plan pages and published tests (data/plan_features.json, data/network_priority.json). <a href="methodology.html">How we get the numbers</a>.</p></details>`);
  if (attLeads) h.push(`<div class="note" style="margin-top:var(--s4)"><svg aria-hidden="true"><use href="#info"/></svg><span>AT&amp;T's network claims more coverage where you live. ${onAtt.length ? `${esc(andJoin([...new Set(onAtt.map(r => r.c + (r.own ? ` (owned by ${r.own})` : "")))]))} ${onAtt.length > 1 ? "run" : "runs"} on AT&amp;T's own towers, so your coverage stays the same, and ${onAtt.length > 1 ? "they're" : "it's"} listed first.` : "Plans on AT&amp;T's own network keep the same towers. We don't have their prices yet."}</span></div>`);
  h.push(`<div class="stack-s" style="margin-top:var(--s7)"><h3 class="d2" style="font-size:clamp(24px,3vw,32px)">${picked.length ? "Cheapest that fits you first" : "Every option, out the door"}</h3><p class="meta">${picked.length ? "Plans that fit everything you picked come first, then plans we couldn't confirm, then plans that don't fit." : "Ranked by yearly savings on the monthly price."} One-time costs are listed on each plan. Taxes are an estimate: ${rateNote}, ${rate.toFixed(2)}%, on plans that don't include them. Prices with autopay where offered. Checked ${esc(CHECKED)}.</p><p class="meta">${DISCLAIM}</p></div><div style="margin-top:var(--s4)">`);
  const fitTag = r => !picked.length ? "" : r.nf.st === "fit" ? '<span class="tag fit-ok">Fits you</span>' : r.nf.st === "unconf" ? '<span class="tag warn">Not confirmed</span>' : '<span class="tag fit-no">Doesn\'t fit</span>';
  const why = r => !picked.length || r.nf.st === "fit" ? "" : `<p class="why-not">${r.nf.no.length ? `Doesn't fit: ${esc(r.nf.no.join("; "))}.` : ""}${r.nf.un.length ? `${r.nf.no.length ? " " : ""}Not confirmed: ${esc(r.nf.un.join(", "))}.` : ""}</p>`;
  const card = r => `<div class="opt${picked.length && r.nf.st === "miss" ? " miss" : ""}"><div class="opt-top"><h3>${esc(r.c)}${r.p && r.p !== r.c ? ` <span style="font-weight:500;color:var(--ink-2)">${esc(r.p)}</span>` : ""}</h3><span class="num">${usd(r.month,2)}/mo</span><span class="num sv ${r.save>0?"":"neg"}">${r.save>0?"Save "+usd(r.year)+"/yr":usd(-r.year)+"/yr more"}</span></div>
    <div class="tags">${fitTag(r)}${tags(r)}${r.bund?'<span class="tag red">Needs home internet</span>':""}${r.flag?'<span class="tag warn">Some figures unconfirmed</span>':""}</div>${viaLine(r)}${why(r)}${give(r)}
    ${r.act || r.pre ? `<p class="sub">One-time: ${[r.act ? `${usd(r.act*lines,2)} activation` : "", r.pre ? `${usd(r.t[lines-1] != null ? 12*r.t[lines-1] : r.pre*lines,2)} paid upfront for 12 months, before taxes` : ""].filter(Boolean).join(", ")}. Not in the monthly or yearly figures.</p>` : ""}
    <details><summary>Receipt, coverage and source</summary><table>
      <tr><td>Plan, ${L}</td><td>${usd(r.plan,2)}</td></tr>${r.feeUnk ? `<tr><td>Extra carrier fees: unknown, not included</td><td>?</td></tr>` : r.fees?`<tr><td>Extra carrier fees</td><td>${usd(r.fees,2)}</td></tr>`:""}
      <tr><td>${r.tax?`Taxes and government fees (est. ${rate.toFixed(2)}%)`:"Taxes: already in the price"}</td><td>${r.tax ? usd(r.tax,2) : "—"}</td></tr>
      <tr class="t"><td>Monthly, out the door</td><td>${usd(r.month,2)}</td></tr>
      ${r.actUnk ? `<tr><td>One-time activation: unknown, not included</td><td>?</td></tr>` : r.act?`<tr><td>One-time activation</td><td>${usd(r.act*lines,2)}</td></tr>`:""}${r.pre?`<tr><td>Paid upfront, 12 months, before taxes</td><td>${usd(r.t[lines-1] != null ? 12*r.t[lines-1] : r.pre*lines,2)}</td></tr>`:""}
      ${owe>0?`<tr><td>${r.covered > 0 ? `Phone balance after ${esc(r.po.name)} (best case: ${kpLim(r)})` : "Phone balance you'd still pay AT&amp;T"}</td><td>${usd(owe-r.covered,2)}</td></tr>`:""}
    </table><p>${esc(r.n || "")} ${esc(r.cv.why)}</p><p>${link(r.src || r.u, "Plan page")}${r.checked ? `, checked ${esc(fmtDate(r.checked))}` : ""} · ${link(r.cov, "Check coverage at your address")}</p></details></div>`;
  const top = rows.slice(0, PLANS_SHOWN), rest = rows.slice(PLANS_SHOWN);
  h.push(top.map(card).join(""));
  if (rest.length) h.push(`<details class="sat more-plans" id="morePlans"><summary>Show all ${int(rows.length)} plans</summary>${rest.map(card).join("")}</details>`);
  h.push(`</div>`);
  if (notSold.length) h.push(`<p class="meta" style="margin-top:var(--s3)">Not offered for ${L}: ${esc(notSold.map(p => `${name(p)} (${p.maxl === 1 ? "single line only" : `up to ${p.maxl} lines`})`).join(", "))}.</p>`);
  if (missing.length) h.push(`<p class="meta" style="margin-top:var(--s3)">Not shown for ${L} because the carrier doesn't publish that price: ${esc(missing.join(", "))}.</p>`);
  if (att.length) h.push(`<details class="sat"><summary>AT&amp;T's own current plans for ${L}</summary>${att.map(a => `<div class="kv"><span>${esc(a.p)}${a.flag ? ` <span class="flag">· price for ${L} unconfirmed</span>` : ""}<br><span class="meta">${esc(a.n || "")} ${usd(a.fees,2)} fees, ${usd(a.tax,2)} taxes. ${link(a.src || a.u, "Source")}</span></span><b class="num">${usd(a.month,2)}/mo</b></div>`).join("")}</details>`);
  return h.join("");
}
// The needs picker re-ranks the plans in place; focus stays on the chip that changed
function redrawPlans(val){
  const el = $("r-plans");
  if (!PH || !el) return;
  const box = () => el.querySelector("#needs"), y0 = box() ? box().getBoundingClientRect().top : null;
  const t = document.createElement("div"); t.innerHTML = phone(PH.S, PH.cx, PH.zipMode, PH.sum);
  el.replaceChildren(...t.childNodes);
  // Keep the picker where it was on screen (the summary above it can change height)
  if (y0 != null && box()) scrollBy(0, box().getBoundingClientRect().top - y0);
  const ed = el.querySelector("#edit"); if (ed) ed.onclick = open;
  const f = el.querySelector(`#needs input[value="${val}"]`); if (f) f.focus({preventScroll: true});
  politeIn(el);
  if (sumHook) sumHook();
  say(PH.msg);
}
document.addEventListener("change", e => {
  const t = e.target;
  if (!t || !t.closest || !t.closest("#needs") || t.name !== "need") return;
  picked = [...document.querySelectorAll("#needs input[name=need]:checked")].map(x => x.value).filter(k => NEEDS.some(n => n[0] === k)).slice(0, NEED_MAX);
  redrawPlans(t.value);
});
// In-page links to the catch panel and the needs picker open and focus them
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href="#catch"], a[href="#needs"]');
  if (!a) return;
  const id = a.getAttribute("href").slice(1), el = $(id);
  if (!el) return;
  e.preventDefault();
  if (id === "catch") { el.open = true; const s = el.querySelector("summary"); el.scrollIntoView({behavior: rm() ? "auto" : "smooth", block: "start"}); s.focus({preventScroll: true}); }
  else { el.scrollIntoView({behavior: rm() ? "auto" : "smooth", block: "start"}); const c = el.querySelector("input:not(:disabled)"); if (c) c.focus({preventScroll: true}); }
});

$("footExit").addEventListener("click", showExit);
/* Links to the switch checklist carry what the visitor already told us, so their plan comes pre-filled:
   switch.html?svc=&lines=&bill=&owe=&st= (all optional). Set just before the link is used. */
const swURL = () => {
  const S = SW, q = new URLSearchParams();
  if (!S) return "switch.html";
  if (/^[wbi]$/.test(S.sv)) q.set("svc", S.sv);
  if (S.sv !== "i") {
    if (S.lines >= 1 && S.lines <= 5) q.set("lines", String(S.lines));
    if (S.bill > 0) q.set("bill", String(Math.round(S.bill * 100) / 100));
    if (S.owe > 0) q.set("owe", String(Math.round(S.owe * 100) / 100));
  }
  if (NAMES[S.st]) q.set("st", S.st);
  const t = q.toString();
  return t ? `switch.html?${t}` : "switch.html";
};
["focusin", "mousedown", "touchstart", "click"].forEach(ev => document.addEventListener(ev, e => {
  const a = e.target && e.target.closest && e.target.closest('a[href^="switch.html"]');
  if (a) a.setAttribute("href", swURL());
}, {passive: true}));
$("forget").addEventListener("click", () => { SW = null; try { localStorage.removeItem("goa"); } catch (e) { /* storage blocked */ } sess.clear(); $("h-rem").checked = $("w-rem").checked = false; $("forgetMsg").textContent = "Your saved answers and address are erased from this browser."; });
$("copy").onclick = async () => { try { await navigator.clipboard.writeText($("msg").textContent); $("copyMsg").textContent = "Copied."; } catch(e) { $("copyMsg").textContent = "Select the text and copy it."; } };

/* ======== the hero estimate (C1 3.2, steps 0-1): bill, lines and ZIP give a dollar figure at once, with no
   geocoder call. The full results are built below it without moving the page. ======== */
const planName = r => `${esc(r.c)}${r.p && r.p !== r.c ? ` ${esc(r.p)}` : ""}${r.own ? ` (owned by ${esc(r.own)})` : ""}`;
/* Proof line under the hook (P2-5 option A): AT&T's cheapest unlimited for 2 lines out the door vs the cheapest
   plan we list, both from data/plans.json, taxed with data/taxes.json (the visitor's state when known). */
function proofLine(st){
  const Q = quote({lines: 2, st, bill: 0, owe: 0, bund: false}), a = Q.a0;
  const alt = Q.rows.filter(r => !r.flag && !r.feeUnk).sort((x, y) => x.month - y.month)[0];
  if (!a || !alt || !(alt.month < a.month)) return "";
  const known = TAX[st] != null;
  const src = [link(a.src || a.u, "AT&amp;T"), link(alt.src || alt.u, esc(alt.c)), TAX_SRC ? link(TAX_SRC, "tax rates") : ""].filter(Boolean).join(", ");
  return `AT&amp;T's cheapest unlimited, 2 lines${known ? ` in ${esc(NAMES[st])}` : ""}: <b>${usd(a.month,2)}</b> a month out the door${a.flag ? " (AT&amp;T price unconfirmed)" : ""}. ${planName(alt)}, on ${esc(netOf(alt.net))}: <b>${usd(alt.month,2)}</b>${alt.tax > 0 ? " with tax" : ", taxes in"}. That's <b>${usd((a.month - alt.month) * 12)}</b> a year. <span class="meta">${known ? `${esc(NAMES[st])}'s` : "National average"} ${+TAX_YEAR} wireless tax rate. Sources: ${src}.</span>`;
}
const showProof = st => dataReady.then(() => { const h = proofLine(st), p = $("proof"); p.innerHTML = h; p.hidden = !h; });
$("e-zip").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 5); });
["e-bill", "e-zip"].forEach(id => $(id).addEventListener("input", () => { $(id).removeAttribute("aria-invalid"); $("e-err").textContent = ""; }));
$("est").addEventListener("submit", async e => {
  e.preventDefault();
  const bill = num($("e-bill").value), z = $("e-zip").value.trim(), ln = Math.min(5, Math.max(1, parseInt($("e-lines").value, 10) || 2)), err = $("e-err");
  const bad = (id, m) => { $(id).setAttribute("aria-invalid", "true"); err.textContent = m; $(id).focus(); };
  if (!(bill > 0)) return bad("e-bill", "Enter what you pay AT&T a month, like 180.");
  if (z && !(z.length === 5 && stateOf(z))) return bad("e-zip", "Enter a 5-digit U.S. ZIP, or leave it blank to use the national average tax.");
  await dataReady; await featReady;
  // The answers carry into the wizard, so "Change answers" starts from them
  if (svc() === "i") d.querySelector("input[name=w-svc][value=b]").checked = true;
  $("w-bill").value = String(bill); lines = ln; $("w-lines").textContent = ln;
  if (z) { $("w-zip").value = z; $("w-st").value = stateOf(z); if (geo && geo.zip !== z) { geo = null; HF.clear(); WF.clear(); } $("h-zip").value = z; }
  const S = readForm(), out = $("estOut");
  if (!PLANS.length) { out.innerHTML = `<div class="est-out"><p>Plan prices didn't load, and we won't guess with old ones. Refresh to try again.</p></div>`; return; }
  const Q = quote(S), b = Q.rows.find(r => !r.feeUnk) || Q.rows[0], saves = b && Math.round(b.year) >= 1, L = `${ln} line${ln > 1 ? "s" : ""}`;
  const place = TAX[S.st] != null ? `${NAMES[S.st]}'s ${TAX_YEAR} tax rate` : `the ${TAX_YEAR} national average tax rate`;
  const give = saves ? giveUp(b) : [];
  out.innerHTML = `<div class="est-out"><p class="big${saves ? "" : " neutral"}">${saves ? `You could keep about ${usd(b.year)} a year.` : "Honestly? You're on a good deal."}</p>
    <p>${saves ? `${planName(b)}, on ${esc(netOf(b.net))}: ${usd(b.month,2)} a month for ${L}, out the door. You pay AT&amp;T ${usd(bill,2)}.` : `Nothing we compared beats ${usd(bill,2)} a month for ${L}.${b ? ` The cheapest is ${planName(b)} at ${usd(b.month,2)}.` : ""}`}</p>
    ${give.length ? `<p class="meta"><b>What you give up:</b> ${esc(give.join(". "))}.</p>` : ""}
    <p class="meta">A rough estimate with ${esc(place)}. Nobody paid to be ranked.</p>
    <div class="res-btns"><a class="btn btn-primary btn-sm" href="#needs">Pick what matters to me</a><a class="btn btn-quiet btn-sm" href="#catch">What's the catch?</a><button type="button" class="btn btn-quiet btn-sm" id="estAddr">Check coverage at my address</button><a class="btn btn-quiet btn-sm" href="switch.html">Start my switch checklist</a></div></div>`;
  $("estAddr").onclick = () => { $("hAddr").scrollIntoView({behavior: rm() ? "auto" : "smooth", block: "center"}); $("h-addr").focus({preventScroll: true}); };
  showProof(S.st);
  save(S); render({...S, quiet: true, stay: true});
});

/* restore or first visit */
$("results").hidden = true;
addEventListener("DOMContentLoaded", () => showProof($("w-st").value));
// Restore: every stored value is validated before use (SEC-07). No wizard on first visit (a11y M7, QA-09).
// Back or Forward to this page: this tab's own copy wins (FQ-06). It holds the place even without Remember,
// and the scroll position. A reload or a new visit uses only what "Remember" allows.
const navType = (() => { try { return performance.getEntriesByType("navigation")[0].type; } catch (e) { return ""; } })();
const ss0 = navType === "back_forward" ? sess.get() : null, ss = ss0 && typeof ss0 === "object" && !Array.isArray(ss0) ? ss0 : null;
const s0 = ss || store.get("goa"), s = s0 && typeof s0 === "object" ? s0 : null;
// Keep where the reader was, for Back (pagehide also fires when the page goes into the back/forward cache)
addEventListener("pagehide", () => { const v = sess.get(); if (v && typeof v === "object" && !$("results").hidden) { v.y = Math.round(scrollY); sess.set(v); } });
if (s) {
  const pick = (v, ok, dflt) => ok.includes(v) ? v : dflt;
  const pos = v => isFinite(+v) && +v > 0 ? String(+v) : "";
  const validGeo = g => g && typeof g === "object" && /^\d{15}$/.test(g.block) && /^\d{5}$/.test(g.county) && /^[A-Z]{2}$/.test(g.st)
    && /^(\d{5})?$/.test(g.zip || "") && isFinite(+g.lat) && isFinite(+g.lng) && typeof g.address === "string" && g.address.length < 200
    ? {address: g.address, block: g.block, county: g.county, st: g.st, zip: g.zip || "", lat: +g.lat, lng: +g.lng, countyName: typeof g.countyName === "string" ? g.countyName.slice(0, 100) : "", unit: goaAddr.cleanUnit(g.unit)} : null;
  const sv = pick(s.sv, ["w","i","b"], "w"), mine = pick(s.mine, ["good","ok","bad"], "ok"), lrem = !!(store.get("goa") || {}).rem, rem = ss ? true : s.rem === true, g = rem ? validGeo(s.geo) : null;
  d.querySelector(`input[name=w-svc][value=${sv}]`).checked = true;
  d.querySelector(`input[name=w-sig][value=${mine}]`).checked = true;
  $("w-ibill").value = pos(s.ibill); $("w-ispd").value = pos(s.ispd); $("w-bill").value = pos(s.bill); $("w-owe").value = pos(s.owe);
  lines = Math.min(5, Math.max(1, parseInt(s.lines, 10) || 2)); $("w-lines").textContent = lines;
  $("w-bund").checked = s.bund === true;
  $("e-bill").value = pos(s.bill); $("e-lines").value = String(lines);
  if (rem) { $("w-zip").value = $("e-zip").value = /^\d{5}$/.test(s.z) ? s.z : ""; $("w-st").value = NAMES[s.st] ? s.st : ""; }
  $("w-rem").checked = $("h-rem").checked = ss ? lrem : rem;
  if (g) setGeo(g);
  if (g || (rem && $("w-st").value && (+$("w-bill").value > 0 || +$("w-ibill").value > 0))) {
    // Wait for the map (it supplies county names), but not forever: results don't need it (QA-02)
    const t0 = Date.now();
    const y = ss && isFinite(+s.y) && +s.y > 0 ? +s.y : 0;
    // Back to the same spot once every section has filled in (their heights change until then)
    const back = () => { const t1 = Date.now(), w = () => settled ? scrollTo(0, y) : Date.now() - t1 < 10000 && setTimeout(w, 100); w(); };
    const go = () => (window.goaMap && goaMap.ready()) || !window.goaMap || Date.now() - t0 > 5000 ? (render({...readForm(), quiet: true}), y ? back() : scrollTo(0,0)) : setTimeout(go, 150);
    go();
  }
}
}
