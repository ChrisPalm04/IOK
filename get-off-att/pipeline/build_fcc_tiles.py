"""Street-level carrier coverage squares from the FCC's hexagon coverage files.

Each carrier files where it claims 4G LTE coverage as H3 resolution-9 hexagons (about 0.1 km2),
flagged environment 0 (outdoors, standing still) or 1 (in a moving vehicle, which also counts as
outdoors). Each hexagon appears once. This script counts, for every zoom-14 slippy-map square
(about 2 km across in the U.S.), how much of the square AT&T, Verizon and T-Mobile each cover,
outdoors and in a car, and writes one file per state for the map to load on zoom.

Usage: python3 build_fcc_tiles.py OUT_DIR CACHE_DIR [AL,GA,...]   (needs FCC_USERNAME, FCC_HASH_VALUE; pip install h3 numpy)
  Downloads about 10 GB (153 zip files) into CACHE_DIR, one at a time, deleting each after use.

Output: OUT_DIR/tiles/{ST}.json  {"z": 14, "asof": "2026-06-30", "t": [dx, dy, v, dx, dy, v, ...]}
  Squares sorted by y then x; dx, dy are deltas from the previous square (the first from 0, 0).
  v packs six values q = round(share * 20), each 0..20 (5% steps), as sum(q[j] * 21**j) for
  j = att outdoors, vz outdoors, tm outdoors, att in car, vz in car, tm in car.
  Share = hexagons covered x hexagon area / square area, so squares that are partly water or
  outside the U.S. read lower. A square on a state line goes to the state with the most hexagons.
"""
import io, json, math, os, sys, time, urllib.request, zipfile
import numpy as np, h3

API = "https://broadbandmap.fcc.gov/api/public/map"
CARRIERS = ["130077", "131425", "130403"]  # AT&T, Verizon, T-Mobile: order of the packed values
STFIPS = {"01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA","15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI","27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND","39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA","53":"WA","54":"WV","55":"WI","56":"WY"}
Z = 14
N = 1 << Z


def get(path, dest=None):
    req = urllib.request.Request(API + path, headers={"username": os.environ["FCC_USERNAME"], "hash_value": os.environ["FCC_HASH_VALUE"]})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=900) as r:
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
    lat = np.empty(len(ids)); lng = np.empty(len(ids))
    for i, c in enumerate(ids):
        lat[i], lng[i] = h3.cell_to_latlng(c.decode())
    x = np.clip(((lng + 180) / 360 * N).astype(np.int64), 0, N - 1)
    s = np.sin(np.radians(lat))
    y = np.clip(((0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * N).astype(np.int64), 0, N - 1)
    return x * N + y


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
    hex_km2 = h3.average_hexagon_area(9, "km^2")

    parts = []  # (tile keys, column 0..5, state index) per file, reduced at the end
    st_list = sorted(STFIPS)
    for n, f in enumerate(sorted(files, key=lambda f: (f["state_fips"], f["provider_id"]))):
        t0 = time.time()
        zpath = get(f"/downloads/downloadFile/availability/{f['file_id']}", os.path.join(cache, f"{f['file_id']}.zip"))
        with zipfile.ZipFile(zpath) as z:
            env, ids = read_dbf(z.read([m for m in z.namelist() if m.endswith(".dbf")][0]))
        os.remove(zpath)
        keys = tiles_of(ids)
        c = CARRIERS.index(f["provider_id"])
        si = st_list.index(f["state_fips"])
        parts.append((keys, c, si))                  # outdoors: every hexagon
        parts.append((keys[env == 1], c + 3, si))    # in a car
        print(f"{n+1}/{len(files)} {STFIPS[f['state_fips']]} {f['provider_name'][:12]} {len(ids):,} hexes {time.time()-t0:.0f}s", flush=True)

    allk = np.unique(np.concatenate([p[0] for p in parts]))
    counts = np.zeros((len(allk), 6), dtype=np.int64)
    votes = np.zeros((len(allk), len(st_list)), dtype=np.int64)
    for keys, col, si in parts:
        u, cnt = np.unique(keys, return_counts=True)
        idx = np.searchsorted(allk, u)
        counts[idx, col] += cnt
        if col < 3: votes[idx, si] += cnt
    x, y = allk // N, allk % N
    lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (y + 0.5) / N))))
    sq_km2 = (40075.016686 / N * np.cos(np.radians(lat))) ** 2
    q = np.clip(np.rint(counts * hex_km2 / sq_km2[:, None] * 20), 0, 20).astype(np.int64)
    packed = (q * (21 ** np.arange(6))).sum(axis=1)
    state = votes.argmax(axis=1)

    os.makedirs(os.path.join(out, "tiles"), exist_ok=True)
    total = 0
    for si, fips in enumerate(st_list):
        m = state == si
        if not m.any(): continue
        order = np.lexsort((x[m], y[m]))
        xs, ys, vs = x[m][order], y[m][order], packed[m][order]
        dx = np.diff(xs, prepend=0); dy = np.diff(ys, prepend=0)
        flat = np.column_stack([dx, dy, vs]).ravel().tolist()
        path = os.path.join(out, "tiles", STFIPS[fips] + ".json")
        json.dump({"z": Z, "asof": as_of, "t": flat}, open(path, "w"), separators=(",", ":"))
        total += m.sum()
    print("squares", total, "done", flush=True)


main()
