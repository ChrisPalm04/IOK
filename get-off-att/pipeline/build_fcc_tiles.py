"""Street-level carrier coverage squares from the FCC's hexagon coverage files.

Each carrier files where it claims 4G LTE coverage as H3 resolution-9 hexagons (about 0.1 km2),
flagged environment 0 (outdoors, standing still) or 1 (in a moving vehicle, which also counts as
outdoors). Each hexagon appears once. This script counts, for every zoom-14 slippy-map square
(about 2 km across in the U.S.), how much of the square AT&T, Verizon and T-Mobile each cover,
outdoors and in a car, and writes one file per state for the map to load on zoom.

Usage: python3 build_fcc_tiles.py OUT_DIR CACHE_DIR [AL,GA,...]   (needs FCC_USERNAME, FCC_HASH_VALUE; pip install h3 numpy)
  Downloads about 10 GB (153 zip files) into CACHE_DIR, one at a time, deleting each after use.

Output: OUT_DIR/tiles/index.json + OUT_DIR/tiles/{cx}-{cy}.json, zoom-9 chunks written by
  shards.write_fcc (format: README_shards.md): per square six values q = round(share * 20), each 0..20
  (5% steps), for att outdoors, vz outdoors, tm outdoors, att in car, vz in car, tm in car.
  Then run python3 pipeline/reshard.py --version to refresh data/version.json.
  Share = summed true area of the covered hexagons (h3.cell_area per cell) / spherical area of the
  square, so squares that are partly water or outside the U.S. read lower. (Files built before
  2026-12-07 used count x h3.average_hexagon_area(9), about 4-5% above real res-9 cells at U.S.
  latitudes, so partly covered squares could read one 5% step high: audit DV-01.) Squares are not split by state: a square on a state line pools every state's hexagons.
"""
import io, json, math, os, sys, time, urllib.request, zipfile
from fcc_http import fcc_open  # credentials stay on the FCC host across redirects (SEC-09)
import numpy as np, h3
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shards

API = "https://broadbandmap.fcc.gov/api/public/map"
CARRIERS = ["130077", "131425", "130403"]  # AT&T, Verizon, T-Mobile: order of the packed values
STFIPS = {"01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA","15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI","27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND","39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA","53":"WA","54":"WV","55":"WI","56":"WY"}
Z = 14
N = 1 << Z


def get(path, dest=None):
    for attempt in range(5):
        try:
            with fcc_open(API + path, timeout=900) as r:
                if dest is None:
                    return r.read()
                with open(dest + ".part", "wb") as f:
                    while chunk := r.read(1 << 20):
                        f.write(chunk)
                os.replace(dest + ".part", dest)
                return dest
        except Exception as e:
            print("  retry", attempt + 1, e, flush=True); time.sleep(10 * (attempt + 1))
    sys.exit("download failed: " + path)


def read_dbf(data):
    """Environment flags and H3 ids from a dBase table, read as fixed-width bytes."""
    n = int.from_bytes(data[4:8], "little"); hl = int.from_bytes(data[8:10], "little"); rl = int.from_bytes(data[10:12], "little")
    fields, off = {}, 1
    for i in range(32, hl - 1, 32):
        fields[data[i:i+11].split(b"\0")[0].decode()] = (off, data[i+16]); off += data[i+16]
    a = np.frombuffer(data, dtype=np.uint8, count=n * rl, offset=hl).reshape(n, rl)
    o, l = fields["environmnt"]; env = a[:, o:o+l].copy().view(f"S{l}").ravel().astype(int)
    o, l = fields["h3_res9_id"]; ids = a[:, o:o+15].copy().view("S15").ravel()
    return env, ids


def tiles_of(ids):
    """Zoom-14 square key and true area (km2) of every hexagon."""
    lat = np.empty(len(ids)); lng = np.empty(len(ids)); area = np.empty(len(ids))
    for i, c in enumerate(ids):
        h = c.decode()
        lat[i], lng[i] = h3.cell_to_latlng(h)
        area[i] = h3.cell_area(h, "km^2")
    x = np.clip(((lng + 180) / 360 * N).astype(np.int64), 0, N - 1)
    s = np.sin(np.radians(lat))
    y = np.clip(((0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * N).astype(np.int64), 0, N - 1)
    return x * N + y, area


def main():
    out, cache = sys.argv[1:3]
    only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    os.makedirs(cache, exist_ok=True)
    dates = [d["as_of_date"] for d in json.loads(get("/listAsOfDates"))["data"] if d["data_type"] == "availability"]
    for as_of in sorted(dates, reverse=True):
        files = [f for f in json.loads(get(f"/downloads/listAvailabilityData/{as_of}"))["data"]
                 if f["category"] == "Provider" and f["subcategory"] == "Hexagon Coverage" and f["technology_type"] == "Mobile Broadband"
                 and f["technology_code"] == "400" and f["provider_id"] in CARRIERS and f["state_fips"] in STFIPS
                 and (only is None or STFIPS[f["state_fips"]] in only)]
        if files: break
    print(len(files), "files as of", as_of, flush=True)

    parts = []  # (tile keys, column 0..5, state index) per file, reduced at the end
    st_list = sorted(STFIPS)
    for n, f in enumerate(sorted(files, key=lambda f: (f["state_fips"], f["provider_id"]))):
        t0 = time.time()
        zpath = get(f"/downloads/downloadFile/availability/{f['file_id']}", os.path.join(cache, f"{f['file_id']}.zip"))
        with zipfile.ZipFile(zpath) as z:
            env, ids = read_dbf(z.read([m for m in z.namelist() if m.endswith(".dbf")][0]))
        os.remove(zpath)
        keys, area = tiles_of(ids)
        c = CARRIERS.index(f["provider_id"])
        si = st_list.index(f["state_fips"])
        parts.append((keys, area, c, si))                        # outdoors: every hexagon
        parts.append((keys[env == 1], area[env == 1], c + 3, si))  # in a car
        print(f"{n+1}/{len(files)} {STFIPS[f['state_fips']]} {f['provider_name'][:12]} {len(ids):,} hexes {time.time()-t0:.0f}s", flush=True)

    allk = np.unique(np.concatenate([p[0] for p in parts]))
    covered = np.zeros((len(allk), 6))          # km2 of covered hexagons per square and column
    votes = np.zeros((len(allk), len(st_list)), dtype=np.int64)
    for keys, area, col, si in parts:
        idx = np.searchsorted(allk, keys)
        covered[:, col] += np.bincount(idx, weights=area, minlength=len(allk))
        if col < 3: votes[:, si] += np.bincount(idx, minlength=len(allk))
    x, y = allk // N, allk % N
    # exact area of the Web-Mercator square on a sphere of the authalic radius (h3's cell_area uses the same)
    lat0 = np.arctan(np.sinh(math.pi * (1 - 2 * y / N))); lat1 = np.arctan(np.sinh(math.pi * (1 - 2 * (y + 1) / N)))
    sq_km2 = 6371.007180918475 ** 2 * (2 * math.pi / N) * (np.sin(lat0) - np.sin(lat1))
    q = np.clip(np.rint(covered / sq_km2[:, None] * 20), 0, 20).astype(np.int64)
    packed = (q * (21 ** np.arange(6))).sum(axis=1)
    state = votes.argmax(axis=1)

    # the state vote is no longer stored (chunks are geographic); a square counts once, wherever it lies
    chunks, nbytes = shards.write_fcc(list(zip(x.tolist(), y.tolist(), packed.tolist())), as_of, os.path.join(out, "tiles"))
    print("squares", len(x), "chunks", chunks, "done", flush=True)


main()
