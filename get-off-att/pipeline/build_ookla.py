"""Aggregate Ookla open speed-test tiles (real measured tests) to US counties.

Inputs (args): ookla mobile parquet, ookla fixed parquet, Census county shapefile, output dir.
Outputs:
  counties.json  {geoid: {n: name, s: state, m: [down_mbps, up_mbps, lat_ms, tests, devices, tiles], f: [...]}}
  tiles/index.json + tiles/{m|f}/{cx}-{cy}.json  squares (zoom-16 slippy tiles, about 600 m: x, y, down, up,
      tests) in zoom-9 chunks, written by shards.write_ookla (format: README_shards.md). Then run
      python3 pipeline/reshard.py --version to refresh data/version.json.
Means are test-weighted, as Ookla recommends.
"""
import sys, json, os, collections
import numpy as np, pyarrow.parquet as pq, shapefile, shapely
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shards
from shapely.geometry import shape

mob, fix, shp, out = sys.argv[1:5]
STFIPS = {"01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA","15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI","27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND","39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA","53":"WA","54":"WV","55":"WI","56":"WY"}

r = shapefile.Reader(shp)
fields = [f[0] for f in r.fields[1:]]
geoms, meta = [], []
for sr in r.iterShapeRecords():
    rec = dict(zip(fields, sr.record))
    if rec["STATEFP"] not in STFIPS: continue
    geoms.append(shape(sr.shape.__geo_interface__)); meta.append((rec["GEOID"], rec["NAMELSAD"], STFIPS[rec["STATEFP"]]))
geoms = np.array(geoms, dtype=object)
tree = shapely.STRtree(geoms)
print("counties", len(meta))

counties = {g: {"n": n, "s": s} for g, n, s in meta}
tiles = {"m": [], "f": []}

for key, path in (("m", mob), ("f", fix)):
    t = pq.read_table(path, columns=["quadkey","tile_x","tile_y","avg_d_kbps","avg_u_kbps","avg_lat_ms","tests","devices"]).to_pandas()
    t = t[(t.tile_x > -180) & (t.tile_x < -64) & (t.tile_y > 17) & (t.tile_y < 72)]
    pts = shapely.points(t.tile_x.values, t.tile_y.values)
    pi, ci = tree.query(pts, predicate="within")
    t = t.iloc[pi].copy(); t["c"] = ci
    print(key, "US tiles", len(t))
    agg = collections.defaultdict(lambda: [0.0, 0.0, 0.0, 0, 0, 0])
    for q, d, u, l, n, dev, c in zip(t.quadkey, t.avg_d_kbps, t.avg_u_kbps, t.avg_lat_ms, t.tests, t.devices, t.c):
        a = agg[c]; a[0] += d*n; a[1] += u*n; a[2] += l*n; a[3] += n; a[4] += dev; a[5] += 1
        x = y = 0
        for i, ch in enumerate(q):
            b = int(ch); m = 1 << (15 - i)
            if b & 1: x |= m
            if b & 2: y |= m
        tiles[key].append((x, y, round(d/1000), round(u/1000), int(n)))
    for c, a in agg.items():
        counties[meta[c][0]][key] = [round(a[0]/a[3]/1000, 1), round(a[1]/a[3]/1000, 1), round(a[2]/a[3]), a[3], a[4], a[5]]

json.dump(counties, open(os.path.join(out, "counties.json"), "w"), separators=(",", ":"))
print("chunks, bytes", shards.write_ookla(tiles, os.path.join(out, "tiles")))
print("done")
