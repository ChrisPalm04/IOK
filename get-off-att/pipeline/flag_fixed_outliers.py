"""Add the build_fixed.py outlier "flags" table to existing data/fixed shards without re-downloading.

Usage: python3 pipeline/flag_fixed_outliers.py [data/fixed]

Works on the county files (whole shards or county heads: "p", "o" and "flags" live there; block parts
in data/fixed/{county5}/ are not touched). Each file is decoded with json, checked to re-encode byte-for-byte (same compact format as
build_fixed.py writes), given "flags" from build_fixed.outlier_flags() (or has a stale "flags" removed),
and written back. No FCC value is changed. Idempotent.
"""
import glob, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_fixed import outlier_flags  # noqa: E402


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "data", "fixed")
    files = sorted(glob.glob(os.path.join(root, "[0-9][0-9][0-9][0-9][0-9].json")))
    shards = rows = delta = 0
    for fn in files:
        txt = open(fn).read()
        raw = json.loads(txt)
        if json.dumps(raw, separators=(",", ":")) != txt:
            sys.exit(f"{fn}: does not re-encode to identical bytes; refusing to rewrite")
        old = raw.pop("flags", None)
        flags = outlier_flags(raw["p"], raw["o"])
        parts = raw.pop("parts", None)
        if flags:
            raw["flags"] = flags
            shards += 1; rows += len(flags)
        if parts is not None:
            raw["parts"] = parts  # stays last, as pipeline/shards.py writes it
        if flags != (old or []):
            new = json.dumps(raw, separators=(",", ":"))
            delta += len(new) - len(txt)
            with open(fn + ".tmp", "w") as f:
                f.write(new)
            os.replace(fn + ".tmp", fn)
    print(f"{len(files)} shards, {shards} with flags, {rows} flagged offers, size change {delta:+,} bytes")


if __name__ == "__main__":
    main()
