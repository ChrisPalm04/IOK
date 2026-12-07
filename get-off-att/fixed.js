/* goaFixed: address-level home-internet availability from the FCC Broadband Data Collection
   (as of 2026-06-30). Plain browser script, no modules. Data: data/fixed/{county5}.json,
   built by pipeline/build_fixed.py (format documented in pipeline/README_fixed.md). */
(function () {
  "use strict";
  var TECH = { 50: "fiber", 40: "cable", 10: "copper", 71: "fw_licensed", 70: "fw_unlicensed", 72: "fw_lbr", 0: "other", 60: "gso", 61: "ngso" };
  var RANK = { fiber: 0, cable: 1, fw_licensed: 2, fw_lbr: 3, fw_unlicensed: 4, copper: 5, other: 6 };
  var MAX_CACHE = 6;
  var cache = new Map(); // county5 -> Promise<decoded|null>

  function decode(raw) {
    // block suffix -> {i: block index, n: locations, k: combo, s: {pos: served}}
    var blocks = new Map();
    var suffix = 0, i, b = raw.b, n = raw.n, k = raw.k;
    var idx = new Array(b.length);
    for (i = 0; i < b.length; i++) {
      suffix += b[i];
      var key = String(suffix);
      while (key.length < 10) key = "0" + key;
      idx[i] = { n: n[i], k: k[i], s: null };
      blocks.set(key, idx[i]);
    }
    // partial service: [blockDelta, mask, served...] or [blockDelta, -count, pos, served, ...]
    var s = raw.s, bi = 0, j = 0;
    while (j < s.length) {
      bi += s[j++];
      var rec = idx[bi], m = s[j++];
      rec.s = {};
      if (m < 0) {
        for (var q = 0; q < -m; q++) { rec.s[s[j]] = s[j + 1]; j += 2; }
      } else {
        for (var pos = 0; m > 0; pos++) {
          if (m % 2 === 1) rec.s[pos] = s[j++];
          m = Math.floor(m / 2);
        }
      }
    }
    // combos are delta-encoded ascending offer indices
    raw.c = raw.c.map(function (c) {
      var out = [], acc = 0;
      for (var t = 0; t < c.length; t++) { acc += c[t]; out.push(acc); }
      return out;
    });
    raw._blocks = blocks;
    // optional side table of implausible filed speeds: [offerIndex, pid, techCode, down, up, reason]
    raw._flag = new Map((Array.isArray(raw.flags) ? raw.flags : []).filter(function (r) { return Array.isArray(r) && typeof r[0] === "number"; })
      .map(function (r) { return [r[0], String(r[5] || "flagged")]; }));
    // county summary: locations served per provider+technology (raw.tot = all locations with a terrestrial offer)
    raw.providers = (raw.cp || []).map(function (r) {
      var p = raw.p[r[0]];
      return { pid: p[0], brand: p[1], tech: TECH[r[1]] || "other", served: r[2], share: raw.tot ? r[2] / raw.tot : 0 };
    });
    raw.satellite = satellite(raw);
    return raw;
  }

  function load(c5) {
    if (cache.has(c5)) {
      var p = cache.get(c5);
      cache.delete(c5); cache.set(c5, p); // LRU bump
      return p;
    }
    var prom = fetch("data/fixed/" + c5 + ".json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (raw) { return raw ? decode(raw) : null; })
      .catch(function () { return null; });
    cache.set(c5, prom);
    prom.then(function (v) { if (v === null) cache.delete(c5); });
    while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    return prom;
  }

  function satellite(d) {
    return (d.sat || []).map(function (r) {
      return { pid: r[0], brand: r[1], tech: TECH[r[2]] || "gso", down: r[3], up: r[4], lowLat: r[5] === 1, countyShare: r[6] };
    });
  }

  function lookup(block15) {
    block15 = String(block15 || "").replace(/\D/g, "");
    if (block15.length !== 15) return Promise.resolve(null);
    var c5 = block15.slice(0, 5);
    return load(c5).then(function (d) {
      if (!d) return null;
      var rec = d._blocks.get(block15.slice(5));
      var res = { asof: d.asof, block: block15, county: c5, locations: rec ? rec.n : 0, offers: [], satellite: satellite(d) };
      if (!rec) return res; // no residential terrestrial location in this block: satellite only
      var combo = d.c[rec.k] || [];
      for (var j = 0; j < combo.length; j++) {
        var o = d.o[combo[j]], p = d.p[o[0]];
        var served = rec.s && rec.s[j] != null ? rec.s[j] : rec.n;
        res.offers.push({ pid: p[0], brand: p[1], tech: TECH[o[1]] || "other", down: o[2], up: o[3], lowLat: o[4] === 1,
          served: served, share: rec.n ? served / rec.n : 0, flagged: d._flag.has(combo[j]), flag: d._flag.get(combo[j]) || null });
      }
      res.offers.sort(function (a, b) {
        return (RANK[a.tech] - RANK[b.tech]) || (b.down - a.down) || (b.up - a.up) || (b.served - a.served);
      });
      return res;
    });
  }

  function county(c5) {
    c5 = String(c5 || "");
    if (!/^\d{5}$/.test(c5)) return Promise.resolve(null);
    return load(c5);
  }

  window.goaFixed = { lookup: lookup, county: county, TECH: TECH };
})();
