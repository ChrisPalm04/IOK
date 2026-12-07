/* "Coming soon near you": funded or committed broadband builds for a household's area.
   Data: data/future/{county5}.json, built by pipeline/build_future.py.
   goaFuture.lookup({block, county}) -> Promise<{asof, items:[...]}> (see pipeline/README_future.md). */
(function () {
  "use strict";
  var BASE = "data/future/";
  var cache = {};
  var indexP = null;
  var STATUS = { under_construction: 0, awarded: 1, announced: 2, completed: 3, defaulted: 4 };
  var FINE = { location: 1, block: 1, block_group: 1 };

  function rank(s) { return s in STATUS ? STATUS[s] : 9; }

  function getJSON(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function index() {
    if (!indexP) indexP = getJSON(BASE + "index.json");
    return indexP;
  }

  function shard(county) {
    if (!(county in cache)) cache[county] = getJSON(BASE + county + ".json");
    return cache[county];
  }

  function pad(v, n) {
    var s = v == null ? "" : String(v).replace(/\D/g, "");
    while (s && s.length < n) s = "0" + s;
    return s;
  }

  function lookup(opts) {
    opts = opts || {};
    var block = pad(opts.block, 15);
    if (block.length !== 15) block = "";
    var county = pad(opts.county, 5) || block.slice(0, 5);
    var bg = block.slice(0, 12);
    return index().then(function (ix) {
      var asof = (ix && ix.asof) || null;
      if (county.length !== 5) return { asof: asof, items: [] };
      return shard(county).then(function (d) {
        if (!d || !d.items) return { asof: asof, items: [] };
        var items = d.items.map(function (it) {
          var here = false, n = it.n == null ? null : it.n;
          if (FINE[it.scope] && it.g && block) {
            var k = it.scope === "block_group" ? bg : block;
            if (it.g[k] != null) { here = true; n = it.g[k]; }
          }
          return {
            kind: it.kind, provider: it.provider, tech: it.tech, scope: it.scope, here: here,
            locations: n, status: it.status, deadline: it.deadline || null,
            amount_usd: it.amount_usd == null ? null : it.amount_usd,
            source: it.source, source_date: it.source_date, note: it.note || null
          };
        });
        items.sort(function (a, b) {
          if (a.here !== b.here) return a.here ? -1 : 1;
          var s = rank(a.status) - rank(b.status);
          if (s) return s;
          var da = a.deadline || "9999", db = b.deadline || "9999";
          return da < db ? -1 : da > db ? 1 : 0;
        });
        return { asof: asof || d.asof, items: items };
      });
    });
  }

  window.goaFuture = { lookup: lookup };
})();
