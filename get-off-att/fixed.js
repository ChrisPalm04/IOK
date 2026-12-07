/* goaFixed: address-level home-internet availability from the FCC Broadband Data Collection
   (as of 2026-06-30). Plain browser script, no modules. Data: data/fixed/{county5}.json (whole shard, or a
   county head) and data/fixed/{county5}/{i}.json (block parts of large counties), built by
   pipeline/build_fixed.py + pipeline/shards.py (formats: pipeline/README_fixed.md, README_shards.md). */
(function () {
  "use strict";
  var TECH = { 50: "fiber", 40: "cable", 10: "copper", 71: "fw_licensed", 70: "fw_unlicensed", 72: "fw_lbr", 0: "other", 60: "gso", 61: "ngso" };
  var RANK = { fiber: 0, cable: 1, fw_licensed: 2, fw_lbr: 3, fw_unlicensed: 4, copper: 5, other: 6 };
  var MAX_CACHE = 6, MAX_PARTS = 12;
  var cache = new Map(); // county5 -> Promise<decoded head|null>
  var partCache = new Map(); // "county5/i" -> Promise<decoded part|null>

  // ?v=<content hash> from data/version.json so the host can cache data files as immutable (perf fix 5).
  // Shared with map.js and address.js; only data/tiles, data/fcc, data/fixed, places and zip2county wait for it.
  var goaV = window.goaV || (window.goaV = (function () {
    var P = null, VER = /^data\/(tiles|fcc|fixed)\/|^data\/(places|zip2county)\.json$/;
    return function (url) {
      if (!VER.test(url)) return Promise.resolve([url, undefined]);
      P = P || fetch("data/version.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j && j.data && typeof j.data === "object" ? j.data : null; }).catch(function () { return null; });
      return P.then(function (m) {
        var k = "";
        if (m) for (var p in m) if (url.indexOf(p) === 0 && p.length > k.length && /^[\w.-]{1,40}$/.test(String(m[p]))) k = p;
        return k ? [url + "?v=" + m[k], undefined] : [url, { cache: "no-cache" }];
      });
    };
  })());
  function getJSON(url) {
    return goaV(url).then(function (a) { return fetch(a[0], a[1]); })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  // Block records of a whole small-county shard or of one part of a large county:
  // b (suffixes, delta), n, k (combo per block), c (combos, delta), s (partial service)
  // A malformed file throws here; lookup() then rejects ("data didn't load") instead of looping or
  // reading past the arrays (SR-09). nOffers = length of the county's offer table.
  function bad(what) { throw new Error("fixed data: " + what); }
  var isInt = function (v) { return typeof v === "number" && v % 1 === 0 && v >= 0; };
  function decodeBlocks(raw, nOffers) {
    // block suffix -> {i: block index, n: locations, k: combo, s: {pos: served}}
    var blocks = new Map();
    var suffix = 0, i, b = raw.b, n = raw.n, k = raw.k;
    if (!Array.isArray(b) || !Array.isArray(n) || !Array.isArray(k) || !Array.isArray(raw.c) || !Array.isArray(raw.s)) bad("block arrays");
    if (n.length !== b.length || k.length !== b.length) bad("block array lengths");
    var idx = new Array(b.length);
    for (i = 0; i < b.length; i++) {
      if (!isInt(b[i]) || !isInt(n[i]) || !isInt(k[i]) || k[i] >= raw.c.length) bad("block record");
      suffix += b[i];
      var key = String(suffix);
      while (key.length < 10) key = "0" + key;
      idx[i] = { n: n[i], k: k[i], s: null };
      blocks.set(key, idx[i]);
    }
    // partial service: [blockDelta, mask, served...] or [blockDelta, -count, pos, served, ...]
    var s = raw.s, bi = 0, j = 0;
    while (j < s.length) {
      if (!isInt(s[j])) bad("partial-service block");
      bi += s[j++];
      var rec = idx[bi], m = s[j++];
      if (!rec || typeof m !== "number" || m % 1 !== 0 || m > 4294967295 || -m > s.length) bad("partial-service record");
      rec.s = {};
      if (m < 0) {
        if (j - 2 * m > s.length) bad("partial-service pairs");
        for (var q = 0; q < -m; q++) { rec.s[s[j]] = s[j + 1]; j += 2; }
      } else {
        for (var pos = 0; m > 0; pos++) {
          if (m % 2 === 1) { if (j >= s.length) bad("partial-service counts"); rec.s[pos] = s[j++]; }
          m = Math.floor(m / 2);
        }
      }
    }
    // combos are delta-encoded ascending offer indices
    var c = raw.c.map(function (c) {
      if (!Array.isArray(c)) bad("combo");
      var out = [], acc = 0;
      for (var t = 0; t < c.length; t++) { if (!isInt(c[t])) bad("combo entry"); acc += c[t]; if (acc >= nOffers) bad("offer index"); out.push(acc); }
      return out;
    });
    return { blocks: blocks, c: c };
  }

  // County file: the whole shard (small counties) or a head without blocks plus "parts" (first block
  // suffix of parts 1..n-1, data/fixed/{county5}/{i}.json). pipeline/README_shards.md
  function decode(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.p) || !Array.isArray(raw.o)) bad("county file");
    raw.o.forEach(function (o) { if (!Array.isArray(o) || o.length < 5 || !isInt(o[0]) || o[0] >= raw.p.length) bad("offer"); });
    raw.p.forEach(function (p) { if (!Array.isArray(p)) bad("provider"); });
    (raw.cp || []).forEach(function (r) { if (!Array.isArray(r) || !isInt(r[0]) || r[0] >= raw.p.length) bad("county totals"); });
    if (raw.sat != null && !Array.isArray(raw.sat)) bad("satellite");
    if (Array.isArray(raw.parts)) {
      raw._parts = raw.parts;
      raw.parts.forEach(function (v, i) { if (!isInt(v) || (i && v <= raw.parts[i - 1])) bad("parts"); });
    } else { var d = decodeBlocks(raw, raw.o.length); raw._blocks = d.blocks; raw.c = d.c; }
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

  function cached(map, key, max, make) {
    if (map.has(key)) {
      var p = map.get(key);
      map.delete(key); map.set(key, p); // LRU bump
      return p;
    }
    var prom = make();
    map.set(key, prom);
    prom.then(function (v) { if (v === null && map.get(key) === prom) map.delete(key); }, function () { if (map.get(key) === prom) map.delete(key); });
    while (map.size > max) map.delete(map.keys().next().value);
    return prom;
  }
  function load(c5) {
    return cached(cache, c5, MAX_CACHE, function () {
      // missing file -> null ("not available yet"); malformed file -> rejection ("didn't load")
      return getJSON("data/fixed/" + c5 + ".json").then(function (raw) { return raw ? decode(raw) : null; });
    });
  }
  // -> {blocks, c} holding the block (the county file itself when it is not split)
  function blocksFor(d, suffix10) {
    if (!d._parts) return Promise.resolve({ blocks: d._blocks, c: d.c });
    var v = +suffix10, lo = 0, hi = d._parts.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (d._parts[mid] <= v) lo = mid + 1; else hi = mid; }
    var key = d.county + "/" + lo;
    return cached(partCache, key, MAX_PARTS, function () {
      return getJSON("data/fixed/" + key + ".json").then(function (raw) { if (!raw) bad("missing part"); return decodeBlocks(raw, d.o.length); });
    });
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
      return blocksFor(d, block15.slice(5)).then(function (part) { return result(d, part, block15, c5); });
    });
  }

  function result(d, part, block15, c5) {
    {
      var rec = part.blocks.get(block15.slice(5));
      var res = { asof: d.asof, block: block15, county: c5, locations: rec ? rec.n : 0, offers: [], satellite: satellite(d) };
      if (!rec) return res; // no residential terrestrial location in this block: satellite only
      var combo = part.c[rec.k] || [];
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
    }
  }

  function county(c5) {
    c5 = String(c5 || "");
    if (!/^\d{5}$/.test(c5)) return Promise.resolve(null);
    return load(c5);
  }

  window.goaFixed = { lookup: lookup, county: county, TECH: TECH };
})();
