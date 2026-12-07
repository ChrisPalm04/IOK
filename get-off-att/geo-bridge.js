/* Runs inside <iframe sandbox="allow-scripts" src="geo.html">: an opaque origin with no access to the
   site's DOM, localStorage or cookies. The Census geocoder only answers JSONP (no CORS), so its reply
   runs here, and only plain JSON text goes back to the page, which validates every field (address.js).
   See docs/audits/security.md SEC-03. */
"use strict";
(function () {
  var GEO = "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?benchmark=Public_AR_Current&vintage=Current_Current&layers=2020%20Census%20Blocks,Counties&format=jsonp";
  var n = 0;
  addEventListener("message", function (e) {
    var m = e.data;
    if (e.source !== parent || !m || typeof m.id !== "number" || typeof m.q !== "string") return;
    var cb = "g" + (++n), s = document.createElement("script"), done = false;
    var reply = function (ok, d) {
      if (done) return; done = true;
      window[cb] = function () {}; s.remove();
      var text = null;
      if (ok) { try { text = JSON.stringify(d); } catch (err) { ok = false; } }
      // An opaque origin can't name the parent's origin; the parent checks e.source instead.
      parent.postMessage({ id: m.id, ok: ok, d: text }, "*");
    };
    window[cb] = function (d) { reply(true, d); };
    s.onerror = function () { reply(false); };
    s.src = GEO + "&callback=" + cb + "&address=" + encodeURIComponent(m.q.slice(0, 300));
    document.head.appendChild(s);
  });
  parent.postMessage({ ready: true }, "*");
})();
