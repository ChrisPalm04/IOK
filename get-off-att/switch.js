/* Get Off AT&T: "Your switch plan" (switch.html). Loaded with `defer` (CSP script-src 'self').
   No address, no network calls beyond this site's own data files:
     data/plans.json     prices (out the door = plan + fee per line + tax, as on the home page)
     data/taxes.json     wireless tax by state, national average by default
     data/switching.json checklist steps, free trials, payoff programs
   Three parts, all recomputed live from the questions:
     1. When to leave: the calculator in docs/research/contest/P2-3-lockin.md section 2.
     2. Discounts and the fiber bundle (P2-4 discount_step and split_bundle).
     3. A personal checklist (P2-3 checklist_rules), ticks saved in localStorage under "goa-switch".
   Where a fact-check (docs/research/contest/factcheck-A/B) corrected a figure in the data files, the
   corrected value is used here and the override is listed in FIX with the reason.

   Query parameters (from the home page result): ?lines=1-5 &owe=<total phone balance, $>
   &bill=<monthly AT&T phone bill, $> &svc=w|b|i &st=<state code> &left=<payments left> &credit=<monthly promo credit, $> */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "goa-switch";
  var TERM = 36;          // AT&T installment term in months, 0% APR (factcheck-B att-installment-36mo)
  var TIE = 25;           // "leave now" unless waiting saves at least this much (P2-3 tie_margin)
  var DEFAULT_LEFT = 18;  // payments left when only a total is known (P2-3 calculator fallback)

  /* ---------- fact-check corrections to data/switching.json and lockin.json ---------- */
  var FCB = "docs/research/contest/factcheck-B.md";
  // T-Mobile Keep & Switch: data says "4 or 8 lines"; factcheck-B tmo-keep-switch (CORRECTED) says up to 4,
  // after 90+ days and 3+ payments on the old plan, new accounts only. Spectrum is not in switching.json yet:
  // factcheck-B spectrum-payoff (CORRECTED): $500 a line, 2 to 5 lines, needs Spectrum Internet.
  // Caps (per_line_max, max_lines, min_lines, per_account_max), method and conditions come from
  // data/switching.json payoff_programs. Only the 3-payment rule is kept here, because the calculator
  // needs it as a number (it's in T-Mobile's conditions text). Programs without a per-line amount
  // (Verizon: no confirmed offer; US Mobile: a loan, unverified) are never counted as payback.
  var MIN_PAYMENTS = {"T-Mobile": 3};
  // Free trials you can run while AT&T stays on (factcheck-B trial-verizon, trial-tmobile, trial-visible: VERIFIED).
  // US Mobile is left out on purpose: its trial starts by porting your number in, which ends that AT&T line
  // (factcheck-B trial-usmobile, CORRECTED).
  // Fallback only: data/switching.json tests[] (requires_port_in: false) replaces this once loaded.
  var TRIALS = [
    {brand: "Verizon", net: "V", days: 30, note: "free eSIM, no credit card", src: "https://www.verizon.com/plans/free-trial"},
    {brand: "Visible", net: "V", days: 15, note: "free eSIM on Verizon's network, no card", src: "https://www.visible.com/help/free-trial"},
    {brand: "T-Mobile", net: "T", days: 30, note: "free eSIM in the T-Life app", src: "https://www.t-mobile.com/support/coverage/t-mobile-trial"}
  ];
  // AT&T Fiber regular prices with AutoPay (att.com/internet/fiber, checked 2026-12-08). The $35-$100 prices are a
  // 12-month new-customer promo, not a wireless bundle price. AT&T publishes a wireless bundle discount only for
  // 5 Gig ($25/mo); for the other speeds it is unknown (bundled: null). Replaced by data/isp_plans.json once loaded.
  var FIBER = {src: "https://www.att.com/internet/fiber/",
    tiers: {"300": {name: "Fiber 300", alone: 50, bundled: null}, "500": {name: "Fiber 500", alone: 65, bundled: null},
      "1G": {name: "Fiber 1 Gig", alone: 80, bundled: null}, "5G": {name: "Fiber 5 Gig", alone: 125, bundled: 100}}};
  // Step text the fact-checks corrected (applied over data/switching.json)
  var FIX = {
    trial: {detail: "Keep AT&T on your phone and add a free trial eSIM as a second line. Test at home, at work, on your commute and indoors.",
      why: "the trial list is added per plan below"},
    "payoff-plan": {detail: "Porting ends the line, and AT&T bills the rest of the phone balance on the final bill. There is no early-termination fee on installment plans. Pay it yourself and claim a rival's payback if your new carrier has one, or wait if the calculator says so.",
      why: "factcheck-B usm-free-your-phone (unverifiable, left out)"},
    equipment: {pitfall: "Keep the store receipt. It's your proof if a non-return fee shows up on the final bill.",
      why: "the automatic-refund window is unconfirmed (factcheck-B att-gateway-return)"}
  };
  var ORDER = ["wait-date", "wait-nopay", "wait-nextup", "save-bill", "account-number", "check-lock", "compat", "internet-install",
    "payoff-plan", "trial", "payoff-unlock", "account-lock", "time-port", "pin", "port", "verify",
    "internet-cancel", "equipment", "final-bill", "claim-payoff"];

  /* ---------- helpers ---------- */
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var firstUrl = function (u) { return safeUrl(String(u || "").split(/\s*;\s*/)[0]); };
  var safeUrl = function (u) { return /^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : ""; };
  var cents = function (n) { return Math.round(n * 100) / 100; };
  var usd = function (n, d) {
    if (!isFinite(n)) return "–";
    d = d == null ? 2 : d;
    return (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", {minimumFractionDigits: d, maximumFractionDigits: d});
  };
  var src = function (u, label) {
    var list = String(u || "").split(/\s*;\s*/);
    if (list.length > 1) return list.map(function (x, k) { return src(x, k ? "" : label); }).filter(Boolean).join(" ");
    u = safeUrl(u); if (!u) return "";
    var host = label || u.replace(/^https:\/\/(www\.)?/, "").split("/")[0];
    return '<a class="chip" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" aria-describedby="newtab">' + esc(host) + "</a>";
  };
  var label = function (p) { return p.c === p.p ? p.c : p.c + " " + p.p; };
  var num = function (v) { var x = parseFloat(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(x) ? x : null; };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var monthFrom = function (w) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + w); return MONTHS[d.getMonth()] + " " + d.getFullYear(); };
  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } }
  };

  /* ---------- the calculator (pure; exposed for tests) ----------
     A: AT&T service-only monthly. phones: [{B, n, C, k}] balance, payments left, promo credit a month, credits left.
     options: [{id, R, one, prog: {perLine, lineCap, minLines, minPayments} | null}], lines.
     Months are AT&T bill cycles; w = 0 is porting near the end of the current one (paid in full either way). */
  function payback(prog, phones, w, lines) {
    if (!prog || !(prog.perLine > 0)) return 0;
    if (prog.minLines && lines < prog.minLines) return 0;
    var bal = phones.filter(function (p) { return !prog.minPayments || (TERM - p.n) + w >= prog.minPayments; })
      .map(function (p) { return Math.max(0, p.B - p.B / p.n * w); })
      .sort(function (a, b) { return b - a; }).slice(0, prog.lineCap || Infinity);
    var sum = bal.reduce(function (s, b) { return s + Math.min(b, prog.perLine); }, 0);
    return prog.accountMax > 0 ? Math.min(sum, prog.accountMax) : sum;
  }
  function calc(inp) {
    var A = inp.A, phones = inp.phones || [], lines = inp.lines || 1, f = inp.f || 0, tie = inp.tie == null ? TIE : inp.tie;
    var sumB = phones.reduce(function (s, p) { return s + p.B; }, 0);
    var T = Math.max(12, phones.reduce(function (m, p) { return Math.max(m, p.k, p.n); }, 0) + 12);
    var W = phones.reduce(function (m, p) { return Math.max(m, p.k); }, 0);
    var credits = function (w) { return phones.reduce(function (s, p) { return s + p.C * Math.min(w + f, p.k); }, 0); };
    var stay = cents(T * A + sumB - credits(T));
    var opts = (inp.options || []).map(function (o) {
      var cost = [];
      for (var w = 0; w <= Math.min(W, T - 1); w++) cost.push(cents(w * A + (T - w) * o.R + sumB - credits(w) - payback(o.prog, phones, w, lines) + (o.one || 0)));
      var best = 0; cost.forEach(function (c, w) { if (c < cost[best]) best = w; });
      return {id: o.id, R: o.R, one: o.one || 0, cost: cost, wBest: best, now: cost[0], best: cost[best],
        back: cents(payback(o.prog, phones, 0, lines)), marginal: cost.length > 1 ? cents(cost[1] - cost[0]) : cents(A - o.R),
        upfront: cents(sumB + o.R + (o.one || 0))};
    });
    if (!opts.length) return {T: T, W: W, stay: stay, opts: opts, sumB: cents(sumB)};
    var now = opts.reduce(function (a, b) { return b.now < a.now ? b : a; });
    var any = opts.reduce(function (a, b) { return b.best < a.best ? b : a; });
    var wait = any.wBest > 0 && now.now - any.best >= tie;
    var pick = wait ? any : now, w = wait ? any.wBest : 0;
    return {T: T, W: W, stay: stay, opts: opts, sumB: cents(sumB), pick: pick.id, wait: w, cost: wait ? any.best : now.now,
      saveVsWait: cents(now.now - any.best), saveVsStay: cents(stay - (wait ? any.best : now.now)),
      forfeit: cents(phones.reduce(function (s, p) { return s + p.C * (p.k - Math.min(w + f, p.k)); }, 0))};
  }

  /* ---------- data ---------- */
  var getJSON = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
  var D = {plans: [], att: [], rates: {}, avg: 28.81, taxSrc: "", steps: [], programs: [], notTest: [], ok: false, sw: false};
  var cleanPlan = function (p) {
    if (!p || typeof p !== "object" || !Array.isArray(p.t)) return null;
    var n = function (v) { return v == null || !isFinite(+v) ? null : +v; };
    return {c: String(p.c || ""), p: String(p.p || ""), net: String(p.net || ""), t: p.t.slice(0, 5).map(n), fee: n(p.fee) || 0, act: n(p.act) || 0,
      tax: p.tax === true, kp: n(p.kp) || 0, bund: !!p.bund, maxl: n(p.maxl), src: safeUrl(p.src) || safeUrl(p.u)};
  };
  var price = function (p, lines, rate) {
    var t = p && p.t[lines - 1];
    if (t == null || (p.maxl && lines > p.maxl)) return null;
    var fees = p.fee * lines, tax = p.tax ? 0 : (t + fees) * rate / 100;
    return cents(t + fees + tax);
  };

  /* ---------- state ---------- */
  var S = {svc: "w", lines: 1, bill: null, inc: true, plan: "", st: "", phones: [], unl: "unsure", disc: [], tier: "300", keep: false, pick: "", done: []};
  var NETS = {V: "Verizon's network", T: "T-Mobile's network", VT: "Verizon's or T-Mobile's network (your pick)", B: "Boost's network"};

  function readForm() {
    var r = document.querySelector('input[name="svc"]:checked'); S.svc = r ? r.value : "w";
    S.lines = Math.min(5, Math.max(1, +$("lines").value || 1));
    S.bill = num($("bill").value); S.inc = $("billInc").checked; S.plan = $("plan").value; S.st = $("st").value;
    var u = document.querySelector('input[name="unl"]:checked'); S.unl = u ? u.value : "unsure";
    S.disc = [].slice.call(document.querySelectorAll('input[name="disc"]:checked')).map(function (e) { return e.value; });
    S.tier = $("tier").value; S.keep = $("keepFiber").checked;
    S.phones = [].slice.call(document.querySelectorAll("#phoneRows .phone")).map(function (row) {
      return {B: num(row.querySelector(".pb").value), n: num(row.querySelector(".pn").value), C: num(row.querySelector(".pc").value)};
    });
  }
  function writeForm() {
    var r = document.querySelector('input[name="svc"][value="' + S.svc + '"]'); if (r) r.checked = true;
    $("lines").value = String(S.lines); $("bill").value = S.bill == null ? "" : S.bill; $("billInc").checked = S.inc !== false;
    if (S.plan && $("plan").querySelector('option[value="' + CSS.escape(S.plan) + '"]')) $("plan").value = S.plan;
    if (S.st && $("st").querySelector('option[value="' + CSS.escape(S.st) + '"]')) $("st").value = S.st;
    var u = document.querySelector('input[name="unl"][value="' + S.unl + '"]'); if (u) u.checked = true;
    document.querySelectorAll('input[name="disc"]').forEach(function (e) { e.checked = S.disc.indexOf(e.value) >= 0; });
    if (FIBER.tiers[S.tier]) $("tier").value = S.tier; $("keepFiber").checked = !!S.keep;
    $("phoneRows").innerHTML = ""; S.phones.forEach(function (p) { addPhone(p); });
    syncPhoneUI();
  }
  var rowN = 0;
  function addPhone(p) {
    p = p || {}; var i = ++rowN, row = document.createElement("fieldset");
    row.className = "phone";
    row.innerHTML = '<legend class="label">Phone ' + '<span class="pnum"></span></legend><div class="phone-grid">' +
      '<div class="field"><label for="pb' + i + '">Balance left</label><div class="input"><b>$</b><input id="pb' + i + '" class="pb" inputmode="decimal" autocomplete="off" value="' + esc(p.B == null ? "" : p.B) + '"></div></div>' +
      '<div class="field"><label for="pn' + i + '">Payments left</label><div class="input"><input id="pn' + i + '" class="pn" inputmode="numeric" autocomplete="off" value="' + esc(p.n == null ? "" : p.n) + '"><span class="unit">of 36</span></div></div>' +
      '<div class="field"><label for="pc' + i + '">Promo credit a month</label><div class="input"><b>$</b><input id="pc' + i + '" class="pc" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(p.C == null || p.C === 0 ? "" : p.C) + '"></div></div>' +
      '</div><button type="button" class="linkish rm">Remove this phone</button>';
    $("phoneRows").appendChild(row);
    return row;
  }
  function syncPhoneUI() {
    var rows = document.querySelectorAll("#phoneRows .phone");
    rows.forEach(function (r, k) { r.querySelector(".pnum").textContent = k + 1; r.querySelector(".rm").setAttribute("aria-label", "Remove phone " + (k + 1)); });
    $("addPhone").hidden = rows.length >= S.lines;
    $("phoneNone").hidden = rows.length > 0;
    var phone = S.svc !== "i";
    document.querySelectorAll("[data-phone]").forEach(function (e) { e.hidden = !phone; });
    document.querySelectorAll("[data-net]").forEach(function (e) { e.hidden = S.svc === "w"; });
    $("keepRow").hidden = S.svc !== "b";
  }
  function save() { store.set({v: 1, a: {svc: S.svc, lines: S.lines, bill: S.bill, inc: S.inc, plan: S.plan, st: S.st, phones: S.phones, unl: S.unl, disc: S.disc, tier: S.tier, keep: S.keep, pick: S.pick}, done: S.done}); }

  /* ---------- compute everything ---------- */
  function model() {
    var rate = S.st && D.rates[S.st] != null ? D.rates[S.st] : D.avg, lines = S.lines;
    var phones = S.phones.filter(function (p) { return p.B > 0; }).slice(0, lines).map(function (p) {
      var n = Math.min(TERM, Math.max(1, Math.round(p.n > 0 ? p.n : DEFAULT_LEFT))), C = p.C > 0 ? p.C : 0;
      return {B: p.B, n: n, C: C, k: C > 0 ? n : 0, guessN: !(p.n > 0)};
    });
    var I = phones.reduce(function (s, p) { return s + p.B / p.n; }, 0), C = phones.reduce(function (s, p) { return s + p.C; }, 0);
    var attPlan = D.att.filter(function (p) { return p.p === S.plan; })[0] || D.att[0];
    var A, Asrc;
    if (S.bill > 0) { A = cents(S.inc ? S.bill - I + C : S.bill); Asrc = "bill"; }
    else { A = price(attPlan, lines, rate); Asrc = "plan"; }
    var tier = FIBER.tiers[S.tier] || FIBER.tiers["300"];
    var loss = S.svc === "b" && S.keep && tier.bundled != null ? tier.alone - tier.bundled : 0;
    var rows = D.plans.map(function (p) { return {p: p, m: price(p, lines, rate)}; }).filter(function (x) { return x.m != null; });
    var cheapest = rows.filter(function (x) { return !x.p.bund; }).sort(function (a, b) { return a.m - b.m; })[0];
    var options = [];
    var opt = function (id, x, prog, label) { options.push({id: id, x: x, label: label, R: cents(x.m + loss), one: x.p.act * lines, prog: prog}); };
    if (cheapest) opt("cheap", cheapest, null, "Cheapest plan");
    if (phones.length) D.programs.forEach(function (g, k) {
      var per = g && +g.per_line_max;
      if (!(per > 0) || typeof g.brand !== "string" || (+g.min_lines > 0 && lines < +g.min_lines)) return;
      // T-Mobile: only the plans our data marks as Keep & Switch eligible (kp)
      var x = rows.filter(function (r) { return r.p.c === g.brand && (g.brand !== "T-Mobile" || r.p.kp > 0); }).sort(function (a, b) { return a.m - b.m; })[0];
      if (!x) return;
      opt("pay" + k, x, {perLine: per, lineCap: +g.max_lines > 0 ? +g.max_lines : Infinity, minLines: +g.min_lines || 0, accountMax: +g.per_account_max || 0,
        minPayments: MIN_PAYMENTS[g.brand] || 0, brand: g.brand, method: String(g.method || ""), max: String(g.max || ""), conditions: String(g.conditions || ""), src: String(g.source || "")},
        "Pays back your phone" + (x.p.bund ? ", needs " + g.brand.replace(/ Mobile$/, "") + " home internet" : ""));
    });
    var res = A > 0 && options.length ? calc({A: A, phones: phones, options: options, lines: lines}) : null;
    return {rate: rate, lines: lines, phones: phones, I: cents(I), C: cents(C), A: A, Asrc: Asrc, attPlan: attPlan, options: options, res: res, loss: loss, tier: tier, cheapest: cheapest, rows: rows};
  }

  /* ---------- render: when to leave ---------- */
  function renderCalc(M) {
    var out = $("calcOut"), v = $("verdict");
    if (S.svc === "i") { v.innerHTML = "<p class=\"lead\">Home internet only: there's no phone balance to time. Skip to the checklist.</p>"; out.innerHTML = ""; return; }
    if (!D.ok) { v.innerHTML = '<p class="err">Prices didn\'t load. Reload the page to try again.</p>'; out.innerHTML = ""; return; }
    if (!M.res) { v.innerHTML = '<p class="err">' + (S.bill > 0 ? "That bill is lower than the phone payments you entered. Check the bill, or untick \"includes my phone payments\"." : "Pick your AT&amp;T plan or enter your bill.") + "</p>"; out.innerHTML = ""; return; }
    var R = M.res, byId = {}; R.opts.forEach(function (o) { byId[o.id] = o; });
    var meta = {}; M.options.forEach(function (o) { meta[o.id] = o; });
    var best = byId[R.pick], bm = meta[R.pick], name = function (id) { return esc(label(meta[id].x.p)); };
    var h = R.saveVsStay <= 0
      ? '<p class="verdict-h">Staying is cheaper for you.</p><p class="lead">On these numbers, AT&amp;T costs ' + usd(-R.saveVsStay) + " less than " + name(R.pick) + " over the next " + R.T + " months. Keep it, and check again when your plan or phone changes.</p>"
      : R.wait
      ?'<p class="verdict-h">Wait ' + R.wait + " month" + (R.wait > 1 ? "s" : "") + ". Then go.</p><p class=\"lead\">Leave around <b>" + monthFrom(R.wait) + "</b> for " + name(R.pick) + ". Waiting saves you " + usd(R.saveVsWait) + " compared with leaving now, because your promo credits keep coming while you wait.</p>"
      : '<p class="verdict-h">Leave now.</p><p class="lead">Go to ' + name(R.pick) + ". Over the next " + R.T + " months that costs <b>" + usd(R.saveVsStay) + " less</b> than staying with AT&amp;T" + (R.saveVsWait > 0 ? ", and " + usd(R.saveVsWait) + " less than waiting for your last promo credit" : "") + ".</p>";
    if (!R.wait && best.marginal > 0 && R.saveVsStay > 0) h +="<p>Each month you wait costs you about <b>" + usd(best.marginal) + "</b>.</p>";
    if (R.forfeit > 0) h += "<p>Leaving " + (R.wait ? "then" : "now") + " gives up " + usd(R.forfeit) + " in promo credits. That's already counted above.</p>";
    v.innerHTML = h;
    // Options table
    var t = '<div class="tbl"><table class="calc-t"><caption>Total cost over the next ' + R.T + " months: every AT&amp;T bill, phone balance and new plan, minus credits and paybacks</caption>" +
      '<thead><tr><th scope="col">Option</th><th scope="col">Monthly</th><th scope="col">Leave now</th><th scope="col">Best month</th></tr></thead><tbody>';
    R.opts.forEach(function (o) {
      var m = meta[o.id];
      t += '<tr' + (o.id === R.pick ? ' class="pick"' : "") + '><th scope="row">' + name(o.id) + '<span class="meta">' + esc(m.label) + " · " + esc(NETS[m.x.p.net] || "") + " " + src(m.x.p.src) + "</span></th>" +
        '<td class="num">' + usd(o.R) + "</td><td class=\"num\">" + usd(o.now) + "</td><td class=\"num\">" + (o.wBest ? "wait " + o.wBest + " mo: " + usd(o.best) : "now") + "</td></tr>";
    });
    t += '<tr class="stay"><th scope="row">Stay with AT&amp;T<span class="meta">' + (M.Asrc === "bill" ? "your bill" : esc(M.attPlan.p) + ", " + M.lines + " line" + (M.lines > 1 ? "s" : "")) + "</span></th><td class=\"num\">" + usd(M.A) + '</td><td class="num">' + usd(R.stay) + "</td><td></td></tr></tbody></table></div>";
    // Payback details
    var pb = "";
    M.options.forEach(function (m) {
      if (!m.prog) return;
      var o = byId[m.id], c = byId.cheap;
      pb += '<div class="opt"><h3>' + esc(m.prog.brand) + " pays back " + usd(o.back) + "</h3>" +
        "<p>You pay AT&amp;T " + usd(R.sumB) + " first. " + esc(m.prog.brand) + " pays back " + usd(o.back) + (m.prog.method ? " (" + esc(m.prog.method.replace(/;.*$/, "")) + ")" : "") + ". " + esc(m.prog.max) + ". " + esc(m.prog.conditions) + " " + src(m.prog.src) + "</p>";
      if (c && o.R > c.R && o.back > 0) {
        var be = (o.back - (o.one - c.one)) / (o.R - c.R);
        pb += "<p>It costs " + usd(o.R - c.R) + " a month more than " + name("cheap") + (be > 0 ? ", so the cheaper plan catches up after <b>" + be.toFixed(1) + " months</b>." : ", and the payback doesn't cover the difference.") + "</p>";
      }
      if (m.prog.minPayments && M.phones.some(function (p) { return TERM - p.n < m.prog.minPayments; })) pb += '<p class="flag">A phone with fewer than 3 payments made doesn\'t qualify yet. We left it out of the payback until it does.</p>';
      pb += "</div>";
    });
    var cash = M.phones.length ? '<ul class="facts"><li><b>Cash you need to leave now:</b> ' + usd(best.upfront) + " (phone balance " + usd(R.sumB) + ", first month " + usd(best.R) + (best.one ? ", activation " + usd(best.one) : "") + "). AT&amp;T bills the balance on the final bill and won't unlock a phone until it's paid. " + src("https://www.att.com/support/article/wireless/KM1395721", "att.com") + "</li>" + (best.back ? "<li><b>Money back:</b> " + usd(best.back) + "</li>" : "") + "</ul>" : "";
    // Show the math
    var lossNote = M.loss ? "<li>Every option includes the " + usd(M.loss) + " a month bundle discount you'd lose on " + esc(M.tier.name) + " " + src(FIBER.src) + ".</li>"
      : S.svc === "b" && S.keep && M.tier.bundled == null ? "<li>If your AT&amp;T bill shows a wireless discount on " + esc(M.tier.name) + ", you'd lose it when the phones leave. AT&amp;T doesn't publish that amount for this speed, so it isn't counted here.</li>" : "";
    var math = '<details class="sat"><summary>Show the math</summary><ul class="facts">' +
      "<li>AT&amp;T service each month: <b>" + usd(M.A) + "</b>" + (M.Asrc === "bill" ? (S.inc && M.phones.length ? " = your bill " + usd(S.bill) + " − phone payments " + usd(M.I) + " + promo credits " + usd(M.C) : " = your bill") : " = " + esc(M.attPlan.p) + " for " + M.lines + " line" + (M.lines > 1 ? "s" : "") + ", plus the $" + M.attPlan.fee.toFixed(2) + " line fee and " + M.rate.toFixed(2) + "% tax " + src(M.attPlan.src)) + ".</li>" +
      "<li>Other plans are out the door: plan + carrier fees + " + M.rate.toFixed(2) + "% wireless tax (" + (S.st ? esc(S.st) : "national average") + ") unless the price includes tax. " + src(D.taxSrc, "Tax Foundation") + "</li>" + lossNote +
      "<li>AT&amp;T phones are 0% over 36 months with no early-termination fee, so the phone costs the same whether you leave or stay. Only the promo credits you give up, any payback and the monthly price gap change the answer. " + src("https://www.att.com/support/article/wireless/KM1106686", "att.com") + "</li>" +
      "<li>We assume the credit for the month you port in is lost, and count " + R.T + " months (your last credit plus a year).</li>" +
      (M.phones.some(function (p) { return p.guessN; }) ? "<li class=\"flag\">We guessed " + DEFAULT_LEFT + " payments left where you didn't say. The exact number is on your bill.</li>" : "") +
      "<li>Total = months at AT&amp;T × " + usd(M.A) + " + months on the new plan × its price + phone balance − promo credits received − payback + activation fees.</li></ul>" +
      '<p class="meta">More on the method in <a href="methodology.html#switch-math">How we get the numbers</a>.</p></details>';
    out.innerHTML = t + cash + pb + math;
    // Checklist target
    var sel = $("pick"), cur = S.pick && byId[S.pick] ? S.pick : R.pick;
    sel.innerHTML = R.opts.map(function (o) { return '<option value="' + o.id + '"' + (o.id === cur ? " selected" : "") + ">" + name(o.id) + "</option>"; }).join("");
    S.pick = cur;
  }

  /* ---------- render: discounts and bundle ---------- */
  function renderDisc(M) {
    var h = [], rate = M.rate, n = M.lines, c = M.cheapest, row = function (cc, pp) { return M.rows.filter(function (x) { return x.p.c === cc && x.p.p === pp; })[0]; };
    var att = function (pp) { return D.att.filter(function (p) { return p.p === pp; })[0]; };
    var otd = function (plan, fee) { return cents((plan + fee * n) * (1 + rate / 100)); };
    if (S.svc === "i") { $("discOut").innerHTML = ""; return; }
    if (S.disc.indexOf("employer") >= 0) {
      var prem = att("Unlimited Premium 2.0"), vp = row("Visible", "Visible+ Pro"), um = row("US Mobile", "Unlimited Premium");
      var pt = prem && prem.t[n - 1];
      h.push('<div class="opt"><h3>Employer discount</h3><p>AT&amp;T\'s employer (Signature) discount is up to 20%, and only on Unlimited Premium 2.0. ' + src("https://www.att.com/wireless/what-is-att-signature-program/", "att.com") + "</p>" +
        (pt != null ? "<p>At the full 20% off, Premium 2.0 for " + n + " line" + (n > 1 ? "s" : "") + " is " + usd(otd(pt * 0.8, prem.fee)) + " a month out the door." + (vp ? " Visible+ Pro, also unlimited premium data, is " + usd(vp.m) + " with taxes in " + src(vp.p.src) + "." : "") + (um ? " US Mobile Unlimited Premium is " + usd(um.m) + " " + src(um.p.src) + "." : "") + "</p>" : "") +
        "<p>Your bill already includes the discount, so the calculator above uses your real bill.</p></div>");
    }
    if (S.disc.indexOf("military") >= 0) {
      var mil = {3: 130}[n], tfee = (row("T-Mobile", "T-Mix More") || {p: {fee: 5.49}}).p.fee;
      h.push('<div class="opt"><h3>Military and veterans</h3><p>AT&amp;T\'s military discount is up to 20%, on Unlimited Premium 2.0. ' + src("https://www.att.com/support/article/wireless/KM1436361", "att.com") + "</p>" +
        (mil ? "<p>T-Mobile T-Mix More with Military Savings is $" + mil + " for " + n + " line" + (n > 1 ? "s" : "") + " with AutoPay (sale price; T-Mobile's page shows only the 3-line price), " + usd(otd(mil, tfee)) + " out the door. " + src("https://www.t-mobile.com/cell-phone-plans", "t-mobile.com") + "</p>" : "") +
        (c ? "<p>No verification needed: " + esc(label(c.p)) + " is " + usd(c.m) + " for " + n + " line" + (n > 1 ? "s" : "") + ". " + src(c.p.src) + "</p>" : "") + "</div>");
    }
    if (S.disc.indexOf("55") >= 0) {
      var p55 = {1: 40, 2: 70}[n], v = att("Unlimited Value 2.0");
      h.push('<div class="opt"><h3>AT&amp;T Unlimited 55+</h3><p>$40 for one line or $70 for two, with AutoPay. Two lines at most. ' + src("https://about.att.com/story/2025/55-plus.html", "about.att.com") + "</p>" +
        (p55 && v ? "<p>With the $" + v.fee.toFixed(2) + " line fee and tax that's " + usd(otd(p55, v.fee)) + " a month" + (c ? ", against " + usd(c.m) + " for " + esc(label(c.p)) : "") + ".</p>" : "<p>You have " + n + " lines, so 55+ doesn't fit your account.</p>") + "</div>");
    }
    if (S.disc.indexOf("responder") >= 0) {
      h.push('<div class="opt"><h3>First responders on FirstNet</h3><p><span class="tag">Our view</span> If you\'re on duty and rely on FirstNet, keep that one line. FirstNet is measured at the highest network priority class (QCI 6) by Coverage Critic. ' + src("https://coveragecritic.com/mobile-phone-service/qci-qos-class-identifiers-explained", "coveragecritic.com") + " Move the other lines.</p><p>We don't show a FirstNet price: AT&amp;T's 2026 FirstNet lineup isn't confirmed yet.</p></div>");
    }
    // Split the bundle (P2-4 split_bundle)
    if (S.svc === "b") {
      var tier = M.tier, known = tier.bundled != null, fb = known ? tier.bundled : tier.alone;
      var stayBoth = M.A > 0 ? cents(M.A + fb) : null, split = c ? cents(tier.alone + c.m) : null;
      var line = stayBoth != null && split != null && !known
        ? (split < stayBoth ? "<p class=\"verdict-h sm\">Keep AT&amp;T " + esc(tier.name) + " on its own. Move the phones.</p><p>You'd save about <b>" + usd(stayBoth - split) + " a month</b>, unless the wireless discount on your fiber bill is bigger than that.</p>"
          : "<p class=\"verdict-h sm\">Your bundle wins. Keep it.</p><p>Moving only the phones would cost " + usd(split - stayBoth) + " a month more, before any bundle discount you'd also lose.</p>")
        : stayBoth != null && split != null
        ? (split < stayBoth ? "<p class=\"verdict-h sm\">Keep AT&amp;T " + esc(tier.name) + " on its own. Move the phones.</p><p>You'd still save <b>" + usd(stayBoth - split) + " a month</b>.</p>"
          : "<p class=\"verdict-h sm\">Your bundle wins. Keep it.</p><p>Moving only the phones would cost " + usd(split - stayBoth) + " a month more.</p>")
        : "";
      h.push('<div class="opt" id="split"><h3>Split the bundle?</h3>' + line +
        '<table class="calc-t"><tbody><tr><th scope="row">Keep both at AT&amp;T<span class="meta">phone service ' + usd(M.A) + " + " + esc(tier.name) + (known ? " with wireless $" + tier.bundled : " $" + tier.alone + " before any wireless discount on your bill") + "</span></th><td class=\"num\">" + usd(stayBoth) + "</td></tr>" +
        '<tr><th scope="row">Keep ' + esc(tier.name) + " alone, move the phones<span class=\"meta\">$" + tier.alone + (c ? " + " + esc(label(c.p)) + " " + usd(c.m) : "") + "</span></th><td class=\"num\">" + usd(split) + "</td></tr></tbody></table>" +
        "<p class=\"meta\">AT&amp;T Fiber regular prices with AutoPay: " + Object.keys(FIBER.tiers).map(function (k) { var x = FIBER.tiers[k]; return esc(x.name) + " $" + x.alone + (x.bundled != null ? " ($" + x.bundled + " with eligible AT&amp;T wireless)" : ""); }).join("; ") + ". New customers pay less for the first 12 months, but you already have AT&amp;T Fiber, so that promo doesn't apply. " + src(FIBER.src, "att.com") + "</p>" +
        (n <= 2 ? "<p class=\"meta\">Also worth a look: AT&amp;T OneConnect bundles 1 Gig fiber and wireless for $90 (one person) or $120 (two), taxes and fees included. " + src("https://www.androidauthority.com/att-oneconnect-plan-3653551/", "androidauthority.com") + "</p>" : "") +
        "</div>");
    }
    $("discOut").innerHTML = h.length ? h.join("") : '<p class="meta">No discount or bundle? Then your bill is AT&amp;T\'s regular price, and the calculator above has the whole story.</p>';
  }

  /* ---------- render: test before you leave ---------- */
  function renderTrials(M) {
    var pick = M.options.filter(function (o) { return o.id === S.pick; })[0], net = pick ? pick.x.p.net : "";
    var list = TRIALS.filter(function (t) { return !net || net.indexOf(t.net) >= 0 || net === "B"; });
    if (!list.length) list = TRIALS;
    var credits = M.phones.some(function (p) { return p.C > 0; }), owe = M.phones.length > 0;
    var how = S.svc === "i" ? "<p>Home internet has no free trial here. Book the new provider's install before you cancel AT&amp;T, and run both for a day.</p>"
      : (owe && credits ? '<p class="flag">Your phone is on a promo and not paid off, so it\'s locked. Borrow an unlocked phone for the trial. Don\'t pay off a promo phone just to test: if you then stay, the credits are gone.</p>'
        : owe && S.unl !== "yes" ? "<p>Your phone isn't paid off, so it's probably locked. Run the trial after you pay off and unlock, before you port. Or borrow an unlocked phone.</p>"
          : "<p>Your phone needs to be unlocked and support eSIM. Your AT&amp;T line keeps working while you test.</p>");
    $("trialOut").innerHTML = S.svc === "i" ? how : how + '<ul class="facts">' + list.map(function (t) { return "<li><b>" + esc(t.brand) + ": " + t.days + " days</b>, " + esc(t.note) + ". One trial per 12 months. " + src(t.src) + "</li>"; }).join("") +
      "</ul>" + (D.notTest.length ? D.notTest : [{brand: "US Mobile", src: "https://www.usmobile.com/blog/free-esim-trial/"}]).map(function (x) { return '<p class="meta">Not a test: ' + esc(x.brand) + "'s free trial starts by moving your number there, which ends that line at AT&amp;T. " + src(x.src) + "</p>"; }).join("");
  }

  /* ---------- render: checklist ---------- */
  function buildSteps(M) {
    var by = {}; D.steps.forEach(function (s) { if (s && s.id) by[s.id] = s; });
    var R = M.res, owe = M.phones.length > 0 && S.svc !== "i", credits = M.phones.some(function (p) { return p.C > 0; });
    var pick = M.options.filter(function (o) { return o.id === S.pick; })[0], prog = pick && pick.prog;
    var ids = [];
    if (S.svc !== "i") ids.push("account-number", "check-lock", "compat", "account-lock", "time-port", "pin", "port", "verify", "final-bill", "trial");
    if (owe) ids.push("save-bill", "payoff-plan", "payoff-unlock");
    if (owe && prog) ids.push("claim-payoff");
    if ((S.svc === "i" || S.svc === "b") && !(S.svc === "b" && S.keep)) ids.push("internet-install", "internet-cancel", "equipment");
    if (S.svc === "i") ids.push("final-bill");
    var wait = R && R.wait && S.svc !== "i";
    if (wait) ids.push("wait-date", "wait-nopay", "wait-nextup");
    var order = ORDER.slice();
    if (owe && !credits && S.unl !== "yes") { order.splice(order.indexOf("trial"), 1); order.splice(order.indexOf("payoff-unlock") + 1, 0, "trial"); }
    var CUSTOM = {
      "wait-date": {title: "Put " + (R && R.wait ? monthFrom(R.wait) : "") + " in your calendar", detail: "That's when your promo credits stop being worth more than switching. Start the steps below then.", time: "2 min", source: ""},
      "wait-nopay": {title: "Don't pay off early while you wait", detail: "On a promo deal, the monthly credits stop if you pay off early, upgrade, or cancel the line.", time: "", source: "https://about.att.com/story/2025/apple-holiday-deals.html"},
      "wait-nextup": {title: "Cancel Next Up Anytime if you have it", detail: "It costs $10 a month and none of it goes toward your phone balance.", time: "5 min", source: "https://www.att.com/plans/next-up-anytime/"}
    };
    var steps = [];
    order.forEach(function (id) {
      if (ids.indexOf(id) < 0) return;
      var s = CUSTOM[id] || by[id];
      if (!s) return; // missing in data: show nothing rather than a broken step
      var fx = FIX[id] || {}, extra = [], warn = "";
      var st = {id: id, title: s.title, detail: fx.detail || s.detail, time: fx.time || s.time, cost: fx.cost || s.cost, pitfall: fx.pitfall || s.pitfall, source: s.source, src2: fx.src2};
      if (id === "save-bill") warn = "Download the bill that shows your payoff amount before you pay anything. Payback programs need it.";
      if (id === "port") warn = "Don't call AT&T to cancel. The port closes the line. Cancel first and you can lose your number.";
      if (id === "check-lock" && owe) extra.push("Your phone unlocks after you pay the " + usd(M.res ? M.res.sumB : 0) + " balance, once it's more than 60 days old.");
      if (id === "trial") {
        extra.push(owe && credits ? "Use a borrowed unlocked phone. Don't pay off a promo phone just to test." : owe && S.unl !== "yes" ? "Do this after the payoff and unlock, before you port." : "Run it on your own phone if it's unlocked.");
        var net = pick ? pick.x.p.net : "";
        var tl = TRIALS.filter(function (t) { return !net || net.indexOf(t.net) >= 0; });
        st.detail += " " + (tl.length ? tl : TRIALS).map(function (t) { return t.brand + " " + t.days + " days"; }).join(", ") + ".";
        st.source = (tl[0] || TRIALS[0]).src;
      }
      if ((id === "pin" || id === "port") && M.lines > 1) extra.push("One PIN covers all " + M.lines + " numbers and expires in 4 days. Port them all in one sitting.");
      if (id === "port" && S.disc.indexOf("responder") >= 0) extra.push("Keeping a FirstNet line? Don't port that number.");
      if ((id === "pin" || id === "port") && wait) extra.push("Wait until " + monthFrom(R.wait) + ".");
      if (id === "time-port" && M.A > 0) extra.push("AT&T charges the whole bill period. On a " + usd(M.A) + " bill, porting on day 26 of a 30-day cycle wastes about " + usd(M.A * 4 / 30) + "; on day 2, " + usd(M.A * 28 / 30) + ".");
      if (id === "claim-payoff" && prog) {
        extra.push(prog.brand + " pays back up to " + usd(prog.perLine, 0) + " a phone" + (prog.method ? " (" + prog.method.replace(/;.*$/, "") + ")" : "") + ". For you: " + usd(M.res ? (M.res.opts.filter(function (o) { return o.id === pick.id; })[0] || {}).back : 0) + ".");
        st.source = prog.src || st.source;
        if (prog.brand !== "T-Mobile") st.detail = "Upload AT&T's final bill (or financing screenshots) for each number: carrier, phone model, term, phone number and payoff amount.";
      }
      if (id === "equipment") extra.push("Return within 21 days to The UPS Store or FedEx Office.");
      st.extra = extra; st.warn = warn;
      steps.push(st);
    });
    return steps;
  }
  var minutes = function (s, lines) { var m = /^(\d+)\s*min(\s+per phone)?/.exec(String(s.time || "")); return m ? +m[1] * (m[2] ? lines : 1) : 0; };
  var STEPS = [];
  function renderChecklist(M) {
    if (!D.sw) { $("checkList").innerHTML = '<li class="err">The checklist didn\'t load. Reload the page to try again.</li>'; return; }
    STEPS = buildSteps(M);
    var mins = STEPS.reduce(function (s, x) { return s + minutes(x, M.lines); }, 0);
    $("checkSum").textContent = STEPS.length + " steps · about " + (mins >= 90 ? Math.round(mins / 6) / 10 + " hours" : mins + " minutes") + " of your time, plus waiting · keep your number";
    $("checkList").innerHTML = STEPS.map(function (s, k) {
      var on = S.done.indexOf(s.id) >= 0;
      return '<li class="ck' + (on ? " done" : "") + '" data-id="' + esc(s.id) + '"><input type="checkbox" id="ck-' + esc(s.id) + '"' + (on ? " checked" : "") + ' aria-describedby="ckd-' + esc(s.id) + '">' +
        '<div><label for="ck-' + esc(s.id) + '"><span class="ckn">' + (k + 1) + ".</span> " + esc(s.title) + "</label>" +
        '<div id="ckd-' + esc(s.id) + '" class="ckd"><p>' + esc(s.detail) + "</p>" +
        s.extra.map(function (e) { return "<p><b>For you:</b> " + esc(e) + "</p>"; }).join("") +
        (s.warn ? '<p class="dont"><b>Don\'t:</b> ' + esc(s.warn) + "</p>" : "") +
        (s.pitfall ? '<p class="meta">Watch out: ' + esc(s.pitfall) + "</p>" : "") +
        '<p class="meta">' + [s.time ? "Time: " + esc(s.time) : "", s.cost ? "Cost: " + esc(s.cost) : ""].filter(Boolean).join(" · ") + " " + src(s.source) + (s.src2 ? " " + src(s.src2) : "") + "</p>" +
        '<p class="err" role="alert"></p></div></div></li>';
    }).join("");
    progress();
  }
  function progress() {
    var ids = STEPS.map(function (s) { return s.id; }), n = ids.filter(function (id) { return S.done.indexOf(id) >= 0; }).length;
    $("checkProg").textContent = n + " of " + ids.length + " done";
    $("checkBar").style.width = (ids.length ? Math.round(n / ids.length * 100) : 0) + "%";
    $("checkDone").hidden = !(ids.length && n === ids.length);
  }

  /* ---------- wire up ---------- */
  var M = null;
  function update() {
    readForm(); syncPhoneUI();
    M = model();
    renderCalc(M); renderDisc(M); renderTrials(M); renderChecklist(M);
    save();
  }
  function fromQuery() {
    var q = new URLSearchParams(location.search), any = false, v;
    if ((v = q.get("svc")) && /^[wbi]$/.test(v)) { S.svc = v; any = true; }
    if ((v = num(q.get("lines"))) && v >= 1 && v <= 5) { S.lines = Math.round(v); any = true; }
    if ((v = num(q.get("bill"))) && v > 0 && v < 10000) { S.bill = cents(v); any = true; }
    if ((v = q.get("st")) && /^[A-Z]{2}$/.test(v)) { S.st = v; any = true; }
    var owe = num(q.get("owe"));
    if (owe != null && owe >= 0 && owe < 100000) {
      any = true;
      var left = num(q.get("left")), cr = num(q.get("credit"));
      S.phones = owe > 0 ? [{B: cents(owe), n: left > 0 && left <= TERM ? Math.round(left) : null, C: cr > 0 ? cents(cr) : null}] : [];
    }
    return any;
  }

  function init(data) {
    var plans = data[0], taxes = data[1], sw = data[2], isp = data[3];
    if (plans && Array.isArray(plans.plans)) { D.plans = plans.plans.map(cleanPlan).filter(Boolean); D.att = (plans.att || []).map(cleanPlan).filter(Boolean); D.ok = D.plans.length > 0 && D.att.length > 0; }
    if (taxes && taxes.rates) { Object.keys(taxes.rates).forEach(function (k) { if (/^[A-Z]{2}$/.test(k) && isFinite(+taxes.rates[k])) D.rates[k] = +taxes.rates[k]; }); if (isFinite(+taxes.avg)) D.avg = +taxes.avg; D.taxSrc = safeUrl(taxes.source); }
    if (sw && Array.isArray(sw.steps)) { D.steps = sw.steps; D.programs = Array.isArray(sw.payoff_programs) ? sw.payoff_programs : []; D.sw = true; }
    if (sw && Array.isArray(sw.tests)) {
      var NET = {Verizon: "V", Visible: "V", "T-Mobile": "T"}, t = [];
      sw.tests.forEach(function (x) {
        if (!x || typeof x.brand !== "string" || !(+x.days > 0) || !/trial/i.test(String(x.offer || ""))) return;
        if (x.requires_port_in === true) { D.notTest.push({brand: x.brand, src: firstUrl(x.source)}); return; }
        if (x.requires_port_in !== false) return; // unknown: don't call it a test
        t.push({brand: x.brand, net: NET[x.brand] || "", days: +x.days, note: String(x.cost || ""), src: firstUrl(x.source)});
      });
      if (t.length) TRIALS = t;
    }
    var att = isp && isp.providers && Object.keys(isp.providers).map(function (k) { return isp.providers[k]; }).filter(function (p) { return p && p.name === "AT&T"; })[0];
    if (att && Array.isArray(att.plans)) {
      var TIER = {300: "300", 500: "500", 1000: "1G", 5000: "5G"};
      att.plans.forEach(function (p) {
        var k = p && p.tech === "fiber" && TIER[+p.down];
        var reg = p && p.price_after != null && isFinite(+p.price_after) && +p.price_after > 0 ? +p.price_after : +(p && p.price);
        if (k && isFinite(reg) && reg > 0) {
          var wd = p.wireless_discount != null && isFinite(+p.wireless_discount) && +p.wireless_discount > 0 && +p.wireless_discount < reg ? +p.wireless_discount : null;
          FIBER.tiers[k] = {name: FIBER.tiers[k].name, alone: reg, bundled: wd != null ? reg - wd : null};
          if (safeUrl(p.src)) FIBER.src = p.src;
        }
      });
    }
    // Fill the selects
    $("plan").innerHTML = D.att.map(function (p) { return '<option value="' + esc(p.p) + '">' + esc(p.p) + "</option>"; }).join("");
    $("st").innerHTML = '<option value="">National average (' + D.avg.toFixed(2) + "%)</option>" + Object.keys(D.rates).sort().map(function (k) { return '<option value="' + k + '">' + k + " (" + D.rates[k].toFixed(2) + "%)</option>"; }).join("");
    var saved = store.get();
    if (saved && saved.v === 1 && saved.a) {
      ["svc", "lines", "bill", "inc", "plan", "st", "unl", "tier", "keep", "pick"].forEach(function (k) { if (saved.a[k] != null) S[k] = saved.a[k]; });
      if (Array.isArray(saved.a.phones)) S.phones = saved.a.phones.filter(function (p) { return p && typeof p === "object"; }).slice(0, 5).map(function (p) { return {B: num(p.B), n: num(p.n), C: num(p.C)}; });
      if (Array.isArray(saved.a.disc)) S.disc = saved.a.disc.filter(function (x) { return typeof x === "string"; });
      if (Array.isArray(saved.done)) S.done = saved.done.filter(function (x) { return typeof x === "string"; });
    }
    if (fromQuery()) $("fromHome").hidden = false;
    writeForm(); update();
    $("form").hidden = false; $("nojs").hidden = true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = $("q");
    form.addEventListener("submit", function (e) { e.preventDefault(); update(); $("calc-h").focus(); });
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    $("addPhone").addEventListener("click", function () { var r = addPhone({}); readForm(); syncPhoneUI(); r.querySelector(".pb").focus(); update(); });
    $("phoneRows").addEventListener("click", function (e) {
      var b = e.target.closest(".rm"); if (!b) return;
      b.closest(".phone").remove(); update(); $("addPhone").hidden ? $("lines").focus() : $("addPhone").focus();
    });
    $("pick").addEventListener("change", function () { S.pick = $("pick").value; update(); });
    $("checkList").addEventListener("change", function (e) {
      var box = e.target.closest('input[type="checkbox"]'); if (!box) return;
      var li = box.closest(".ck"), id = li.getAttribute("data-id"), err = li.querySelector(".err");
      err.textContent = "";
      // Payoff order trap (P2-3): the bill showing the payoff amount must be saved before paying off
      if (box.checked && id === "payoff-unlock" && STEPS.some(function (s) { return s.id === "save-bill"; }) && S.done.indexOf("save-bill") < 0) {
        box.checked = false; err.textContent = "Save the bill that shows your payoff amount first (step " + (STEPS.map(function (s) { return s.id; }).indexOf("save-bill") + 1) + "). Payback programs need it, and it's gone once you pay.";
        return;
      }
      S.done = S.done.filter(function (x) { return x !== id; }); if (box.checked) S.done.push(id);
      li.classList.toggle("done", box.checked); progress(); save();
    });
    $("forget").addEventListener("click", function () {
      store.clear();
      S = {svc: "w", lines: 1, bill: null, inc: true, plan: D.att[0] ? D.att[0].p : "", st: "", phones: [], unl: "unsure", disc: [], tier: "300", keep: false, pick: "", done: []};
      writeForm(); M = model(); renderCalc(M); renderDisc(M); renderTrials(M); renderChecklist(M);
      $("forgetMsg").textContent = "Your answers and ticks are erased from this browser.";
    });
    Promise.all([getJSON("data/plans.json"), getJSON("data/taxes.json"), getJSON("data/switching.json"), getJSON("data/isp_plans.json")]).then(init);
  });

  window.goaSwitch = Object.freeze({calc: calc, payback: payback, price: price, FIBER: FIBER, trials: function () { return TRIALS.slice(); }, programs: function () { return D.programs.slice(); }});
})();
