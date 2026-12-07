/* donate.html: renders data/donate.json with textContent only; payment links must be https.
   Moved out of the page so it runs under the site's Content-Security-Policy (SEC-04). */
(function(){
  const $ = id => document.getElementById(id);
  const ok = u => typeof u === "string" && /^https:\/\/[^\s"<>]+$/i.test(u.trim());
  const usd = (n, d) => "$" + Number(n).toLocaleString("en-US", {minimumFractionDigits: d, maximumFractionDigits: d});
  const whole = n => usd(n, Number(n) % 1 ? 2 : 0);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const arrow = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#arrow"); s.appendChild(u); s.setAttribute("aria-hidden", "true"); return s; };
  const link = (href, cls, text) => { const a = el("a", cls, text); a.href = href.trim(); a.rel = "noopener noreferrer"; return a; };

  function render(c){
    c = c || {};
    // costs
    const rows = $("costRows"); rows.textContent = "";
    let total = 0;
    (c.costs || []).forEach(x => {
      const r = el("div", "stmt-row"), l = el("span", null, x.item || "");
      if (x.note) l.appendChild(el("span", "why", x.note));
      const has = typeof x.monthly_usd === "number";
      if (has) total += x.monthly_usd;
      r.append(l, el("span", "num", has ? usd(x.monthly_usd, 2) : "unpaid"));
      rows.appendChild(r);
    });
    if (!rows.children.length) rows.appendChild(el("div", "stmt-row", "Costs not published yet."));
    $("costTotal").textContent = c.costs && c.costs.length ? usd(total, 2) : "–";
    if (c.costs_confirmed) { const t = $("estTag"); t.className = "tag save"; t.innerHTML = "<i></i>Confirmed"; }

    // one-time
    const once = c.one_time || {}, oa = $("onceAmts");
    (once.presets || []).filter(p => ok(p.url)).forEach(p => oa.appendChild(link(p.url, "btn btn-primary", whole(p.amount_usd))));
    if (ok(once.custom_url)) { const a = link(once.custom_url, oa.children.length ? "btn btn-quiet" : "btn btn-primary", "Choose your amount"); a.appendChild(arrow()); oa.appendChild(a); }
    $("onceCard").hidden = !oa.children.length;

    // monthly
    const ma = $("monthAmts");
    (c.monthly || []).filter(p => ok(p.url)).forEach(p => ma.appendChild(link(p.url, "btn btn-quiet", whole(p.amount_usd) + "/mo")));
    $("monthCard").hidden = !ma.children.length;
    $("giveGrid").hidden = $("onceCard").hidden && $("monthCard").hidden;

    // alternates
    const al = $("alts");
    (c.alternates || []).filter(a => ok(a.url)).forEach(a => {
      const x = link(a.url, null, null); x.append(el("b", null, a.name || "Donate"), arrow());
      if (a.note) x.appendChild(el("span", null, a.note));
      al.appendChild(x);
    });
    $("altBlock").hidden = !al.children.length;
    $("soon").hidden = !($("giveGrid").hidden && $("altBlock").hidden);

    // taxes
    if (c.recipient) $("recip").textContent = c.recipient;
    if (c.tax_deductible && c.fiscal_sponsor && c.fiscal_sponsor.name) {
      $("taxLine").textContent = "Donations are tax-deductible to the extent the law allows, through our fiscal sponsor, " + c.fiscal_sponsor.name + ", a 501(c)(3) nonprofit. Your receipt comes from them.";
    }
    if (c.updated) $("upd").textContent = "Page config last updated " + c.updated + ".";

    // reports
    const rb = $("repBody");
    (c.reports || []).forEach(r => {
      const tr = el("tr"); tr.append(el("td", null, r.month || ""), el("td", "num", usd(r.in_usd || 0, 2)), el("td", "num", usd(r.out_usd || 0, 2)));
      const td = el("td"); if (ok(r.url) || /^[\w./-]+$/.test(r.url || "")) td.appendChild(link(r.url, null, "Read")); tr.appendChild(td);
      rb.appendChild(tr);
    });
    $("repTable").hidden = !rb.children.length;
    $("noRep").hidden = !!rb.children.length;
  }

  fetch("data/donate.json", {cache: "no-cache"}).then(r => r.ok ? r.json() : null).catch(() => null).then(render);
})();
