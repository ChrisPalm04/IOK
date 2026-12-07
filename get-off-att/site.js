/* Get Off AT&T: shared page script, loaded with `defer` on every page (CSP script-src 'self').
   1. Mobile menu: a disclosure button for the nav links under 760px (a11y N15). Without JS the links
      stay visible as a scrollable row, so nothing breaks.
   2. Polite mode: swaps the profane strings for the alternatives in docs/audits/content.md.
   3. "As of" dates: every [data-asof] element is filled from data/manifest.json. The text already in
      the page is the no-JS fallback.

   LAUNCH SWITCHES (one change each)
   - POLITE below: false keeps the owner's voice, true uses the polite strings.
   - Draft banners: --draft-banners in theme.css (block = shown, none = hidden). That switch is CSS so it
     works without JS too. */
(function () {
  "use strict";
  var POLITE = false;

  /* ---- 1. mobile menu ---- */
  var nav = document.querySelector(".nav"), links = nav && nav.querySelector(".links");
  if (nav && links) {
    if (!links.id) links.id = "navLinks";
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "nav-toggle"; btn.textContent = "Menu";
    btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", links.id);
    links.parentNode.insertBefore(btn, links);
    nav.classList.add("nav-js");
    var set = function (on, focusBtn) {
      nav.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
      if (!on && focusBtn) btn.focus();
    };
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open") && nav.contains(document.activeElement)) set(false, true);
    });
    document.addEventListener("click", function (e) { if (nav.classList.contains("open") && !nav.contains(e.target)) set(false); });
    // Back to the wide layout: the menu state no longer applies
    var wide = window.matchMedia("(min-width: 761px)");
    var onWide = function () { if (wide.matches) set(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
  }

  /* ---- 2. polite mode: <x data-polite="Polite text">Owner's text</x> ---- */
  var polite = function (root) {
    if (!POLITE) return;
    (root || document).querySelectorAll("[data-polite]").forEach(function (e) { e.textContent = e.getAttribute("data-polite"); });
  };
  polite(document);

  /* ---- 3. "as of" dates from data/manifest.json ----
     <span data-asof="DATASET_ID" [data-asof-field="as_of|built|checked"] [data-asof-fmt="long|short|month|quarter|q|year"]>fallback</span>
     DATASET_ID "@updated" reads the manifest's top-level "updated". */
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var fmt = function (s, how) {
    var m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(s == null ? "" : s));
    if (!m) return "";
    var y = m[1], mo = m[2] ? +m[2] : 0, d = m[3] ? +m[3] : 0;
    if (how === "year") return y;
    if (mo < 1 || mo > 12) return "";
    var q = Math.ceil(mo / 3);
    if (how === "q") return "Q" + q + " " + y;
    if (how === "quarter") return MONTHS[q * 3 - 3] + "–" + MONTHS[q * 3 - 1] + " " + y;
    if (how === "month") return MONTHS[mo - 1] + " " + y;
    if (!d || d > 31) return "";
    if (how === "short") return d + " " + MONTHS[mo - 1].slice(0, 3) + " " + y;
    return MONTHS[mo - 1] + " " + d + ", " + y;
  };
  // Resolved against this script's URL, so 404.html (served at any path) finds it too
  var here = document.currentScript && document.currentScript.src || location.href;
  var manifest = fetch(new URL("data/manifest.json", here).href).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  var byId = manifest.then(function (m) {
    var by = {};
    (m && Array.isArray(m.datasets) ? m.datasets : []).forEach(function (d) { if (d && typeof d.id === "string") by[d.id] = d; });
    if (m && typeof m.updated === "string") by["@updated"] = {as_of: m.updated};
    return by;
  });
  var fill = function (root) {
    return byId.then(function (by) {
      (root || document).querySelectorAll("[data-asof]").forEach(function (e) {
        var d = by[e.getAttribute("data-asof")], f = e.getAttribute("data-asof-field") || "as_of";
        var t = d && (f === "as_of" || f === "built" || f === "checked") ? fmt(d[f], e.getAttribute("data-asof-fmt") || "long") : "";
        if (t) e.textContent = t;
      });
      return by;
    });
  };
  fill(document);

  window.goaSite = Object.freeze({polite: polite, POLITE: POLITE, manifest: byId, fillDates: fill, fmtDate: fmt});
})();
