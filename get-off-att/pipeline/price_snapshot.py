#!/usr/bin/env python3
"""Fetch the carriers' own public plan pages and keep a small text snapshot of each.

Every first-party https URL the site cites for a price, fee, payoff limit, trial or plan feature is fetched
once, reduced to readable text and saved as pipeline/snapshots/<host>/<slug>.txt. pipeline/snapshots/index.json
records url, final_url, status, fetched_at, sha256 (of the saved text) and blocked yes/no for each one.
Re-running shows which pages changed since the last run (sha256 differs), so a person can re-read those.

Usage (from get-off-att/):
  python3 pipeline/price_snapshot.py               # fetch everything (about 10 minutes: 3 s between requests per host)
  python3 pipeline/price_snapshot.py --list        # print the URLs that would be fetched, fetch nothing
  python3 pipeline/price_snapshot.py --host www.visible.com   # only one host (repeatable)
  python3 pipeline/price_snapshot.py --url https://www.t-mobile.com/cell-phone-plans   # one URL (repeatable)
  python3 pipeline/price_snapshot.py --render      # pages listed in RENDER also get a headless-browser pass
                                                    # (pipeline/render_text.mjs, needs node + Playwright)
  python3 pipeline/price_snapshot.py --render-only # just that pass

Rules this script keeps (see pipeline/README_pricecheck.md):
  - an honest User-Agent (UA below), no cookies beyond what the page sets in this one request, no logins;
  - at most one request every 3 seconds per host (DELAY);
  - only hosts in FIRST_PARTY are fetched; third-party sites are never requested;
  - a 401/403/429/503, a challenge page or an empty shell is recorded as blocked and left alone (no retry).
Needs Python 3.9+, requests, beautifulsoup4 and pdftotext (poppler) for PDFs.
"""
import argparse, datetime, hashlib, json, os, re, subprocess, sys, tempfile, time
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "snapshots")
UA = "GetOffATT-pricecheck/1.0 (+public price verification)"
DELAY = 3.0          # seconds between two requests to the same host
TIMEOUT = 40
MAX_TEXT = 400_000   # characters kept per page (keeps snapshots small)

# Carrier hosts we may fetch. Anything else cited in the data (review sites, news sites, other subdomains) is
# listed in index.json as "skipped" and never requested.
FIRST_PARTY = {
    "www.att.com", "about.att.com", "www.verizon.com", "www.visible.com", "www.t-mobile.com", "www.mintmobile.com",
    "fi.google.com", "www.metrobyt-mobile.com", "tello.com", "www.usmobile.com", "www.totalwireless.com",
    "www.boostmobile.com", "help.boostmobile.com", "www.spectrum.com", "www.xfinity.com", "www.cricketwireless.com",
    "www.consumercellular.com", "www.redpocket.com",
}
# Bare domains the data cites that are the same site as a www host above.
CANONICAL_HOST = {"verizon.com": "www.verizon.com", "mintmobile.com": "www.mintmobile.com"}

# First-party pages that are not cited in the data but are where a carrier publishes the price the data took
# from a third-party page (used to check those claims against the carrier itself).
EXTRA = [
    "https://www.att.com/plans/unlimited-data-plans/",
    "https://www.att.com/internet/fiber/",
    "https://www.t-mobile.com/cell-phone-plans?INTNAV=tNav:Plans:AllPlans",
    "https://www.t-mobile.com/cell-phone-plans/experience-more",
    "https://www.t-mobile.com/cell-phone-plans/experience-beyond",
    "https://www.verizon.com/plans/unlimited/unlimited-ultimate/",
    "https://www.cricketwireless.com/cell-phone-plans/unlimited",
    "https://www.consumercellular.com/shopping/choose/plan",
    "https://www.consumercellular.com/plans",
    "https://www.redpocket.com/plans",
    "https://tello.com/buy/custom_plans",
    "https://www.metrobyt-mobile.com/phone-plans",
    "https://www.usmobile.com/plans",
    "https://www.boostmobile.com/plans",
    "https://www.xfinity.com/mobile/plans",
    "https://www.spectrum.com/mobile/plans",
    "https://www.totalwireless.com/plans",
    "https://www.mintmobile.com/plans/",
    "https://www.visible.com/plans",
]

# Pages whose prices are filled in by JavaScript: with --render they also get a headless-browser pass
# (pipeline/render_text.mjs), saved next to the plain snapshot as <slug>.rendered.txt. Value = extra arguments.
RENDER = {
    "https://www.t-mobile.com/cell-phone-plans": ["--lines"],
    "https://www.t-mobile.com/cell-phone-plans/international-roaming-plans": [],
    "https://www.att.com/plans/unlimited-data-plans/": [],
    "https://www.att.com/internet/fiber/": [],
    "https://www.att.com/dapbbfacts": [],
    "https://www.totalwireless.com/buy/plans/total-max5g-plan?category=smartphone": [],
    "https://www.totalwireless.com/plans/base-5g-unlimited": [],
    "https://www.totalwireless.com/m/byop": [],
    "https://www.consumercellular.com/shopping/choose/plan": [],
    "https://www.xfinity.com/learn/mobile/plan": [],
    "https://www.metrobyt-mobile.com/phone-plans": [],
    "https://www.cricketwireless.com/cell-phone-plans": [],
    "https://www.usmobile.com/plans": [],
}

CHALLENGE = re.compile(r"(access denied|pardon our interruption|are you a robot|verify you are (a )?human|"
                       r"captcha|just a moment\.\.\.|request unsuccessful\. incapsula|enable javascript and cookies to continue|"
                       r"you don't have permission to access)", re.I)


def cited_urls(root=ROOT):
    """Every http(s) URL the price/feature/payoff/trial data cites, as (url, where) pairs."""
    found = {}

    def add(v, where):
        if isinstance(v, list):
            for x in v: add(x, where)
        elif isinstance(v, str):
            for u in re.split(r"\s*;\s*", v):
                u = u.strip()
                if u.startswith("http"):
                    found.setdefault(u, set()).add(where)

    d = os.path.join(root, "data")
    plans = json.load(open(os.path.join(d, "plans.json")))
    for p in plans.get("plans", []) + plans.get("att", []):
        add(p.get("src"), "plans.json"); add(p.get("u"), "plans.json")
        if isinstance(p.get("payoff"), dict): add(p["payoff"].get("src"), "plans.json payoff")
    feats = json.load(open(os.path.join(d, "plan_features.json")))
    for v in feats.get("plans", {}).values():
        for s in (v.get("src") or {}).values(): add(s, "plan_features.json")
    sw = json.load(open(os.path.join(d, "switching.json")))
    for x in sw.get("payoff_programs", []): add(x.get("source"), "switching.json payoff_programs")
    for x in sw.get("tests", []): add(x.get("source"), "switching.json tests")
    isp = json.load(open(os.path.join(d, "isp_plans.json")))
    for prov in isp.get("providers", {}).values():
        if prov.get("name") != "AT&T": continue
        add(prov.get("plans_url"), "isp_plans.json AT&T"); add(prov.get("labels_url"), "isp_plans.json AT&T")
        for pl in prov.get("plans", []): add(pl.get("src"), "isp_plans.json AT&T")
    for u in EXTRA: found.setdefault(u, set()).add("extra (first-party page for a third-party-sourced claim)")
    return {u: sorted(w) for u, w in sorted(found.items())}


def canon(url):
    p = urlparse(url)
    host = (p.hostname or "").lower()
    if host in CANONICAL_HOST:
        url = url.replace(p.netloc, CANONICAL_HOST[host], 1); host = CANONICAL_HOST[host]
    return url, host


def slug_for(url):
    p = urlparse(url)
    s = (p.path.strip("/") or "index").replace("/", "__")
    if p.query: s += "__q_" + hashlib.sha1(p.query.encode()).hexdigest()[:8]
    s = re.sub(r"[^A-Za-z0-9._-]+", "-", s).strip("-")[:120]
    return s or "index"


def html_to_text(html):
    soup = BeautifulSoup(html, "html.parser")
    for t in soup(["script", "style", "noscript", "svg", "template", "iframe", "link", "meta"]):
        t.decompose()
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    lines, prev = [], None
    for raw in soup.get_text("\n").splitlines():
        line = re.sub(r"\s+", " ", raw).strip()
        if line and line != prev:
            lines.append(line)
        prev = line or prev
    return title, "\n".join(lines)


def pdf_to_text(data):
    with tempfile.TemporaryDirectory() as tmp:
        f = os.path.join(tmp, "x.pdf")
        open(f, "wb").write(data)
        r = subprocess.run(["pdftotext", "-layout", f, "-"], capture_output=True, timeout=120)
        txt = r.stdout.decode("utf8", "replace")
    return "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in txt.splitlines() if l.strip())


def classify(status, text):
    if status in (401, 403, 407, 429, 503): return True, f"HTTP {status}"
    if status >= 400: return False, f"HTTP {status}"
    head = text[:3000]
    if CHALLENGE.search(head) and len(text) < 6000: return True, "challenge or access-denied page"
    if len(text) < 400: return True, "empty shell (under 400 characters of text)"
    return False, ""


class Polite:
    def __init__(self):
        self.last = {}
        self.s = requests.Session()
        self.s.headers.update({"User-Agent": UA, "Accept": "text/html,application/pdf;q=0.9,*/*;q=0.5",
                               "Accept-Language": "en-US,en;q=0.8"})

    def get(self, url, host):
        wait = self.last.get(host, 0) + DELAY - time.time()
        if wait > 0: time.sleep(wait)
        try:
            self.s.cookies.clear()   # no cookies carried between pages
            r = self.s.get(url, timeout=TIMEOUT, allow_redirects=True)
            return r
        finally:
            self.last[host] = time.time()


def snapshot(polite, url, host):
    rec = {"url": url, "host": host, "fetched_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
    try:
        r = polite.get(url, host)
    except requests.RequestException as e:
        rec.update(status=0, blocked=True, reason=f"request failed: {type(e).__name__}: {str(e)[:200]}")
        return rec, None
    final = r.url
    rec["final_url"] = final
    rec["status"] = r.status_code
    if (urlparse(final).hostname or "") not in FIRST_PARTY:
        rec.update(blocked=False, reason=f"redirected off the first-party list to {urlparse(final).hostname}; not saved")
        return rec, None
    ctype = r.headers.get("content-type", "")
    if "pdf" in ctype or final.lower().endswith(".pdf"):
        title, text = "", pdf_to_text(r.content)
    else:
        title, text = html_to_text(r.text)
    text = text[:MAX_TEXT]
    blocked, reason = classify(r.status_code, text)
    rec["blocked"] = blocked
    if reason: rec["reason"] = reason
    body = f"URL: {url}\nFINAL_URL: {final}\nSTATUS: {r.status_code}\nTITLE: {title}\n\n{text}\n"
    return rec, body


def render(polite, url, host, extra):
    """Headless-browser pass for a page that fills its prices in with JavaScript (pipeline/render_text.mjs)."""
    rec = {"url": url + "#rendered", "host": host, "rendered": True,
           "fetched_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
    wait = polite.last.get(host, 0) + DELAY - time.time()
    if wait > 0: time.sleep(wait)
    try:
        r = subprocess.run(["node", os.path.join(HERE, "render_text.mjs"), url] + extra, cwd=ROOT,
                           capture_output=True, timeout=300)
    except subprocess.TimeoutExpired:
        rec.update(status=0, blocked=True, reason="render timed out"); return rec
    finally:
        polite.last[host] = time.time()
    out = r.stdout.decode("utf8", "replace")
    m = re.match(r"STATUS: (\d+)\n", out)
    status = int(m.group(1)) if m else 0
    text = out[m.end():] if m else out
    lines, prev = [], None
    for raw in text.splitlines():
        line = re.sub(r"\s+", " ", raw).strip()
        if line and line != prev: lines.append(line)
        prev = line or prev
    text = "\n".join(lines)[:MAX_TEXT]
    blocked, reason = classify(status, text)
    if not m: blocked, reason = True, "render failed: " + r.stderr.decode("utf8", "replace")[:200]
    rec.update(status=status, blocked=blocked)
    if reason: rec["reason"] = reason
    body = f"URL: {url}\nRENDERED: headless Chromium, {UA}\nSTATUS: {status}\n\n{text}\n"
    rel = os.path.join(host, slug_for(url) + ".rendered.txt")
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf8").write(body)
    rec.update(file=rel, sha256=hashlib.sha256(text.encode()).hexdigest(), chars=len(body))
    return rec


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", action="store_true", help="print the URL list and exit")
    ap.add_argument("--host", action="append", help="only fetch this host (repeatable)")
    ap.add_argument("--url", action="append", help="only fetch this URL (repeatable)")
    ap.add_argument("--render", action="store_true", help="also run pipeline/render_text.mjs for RENDER pages")
    ap.add_argument("--render-only", action="store_true", help="only the headless-browser pass (RENDER pages)")
    a = ap.parse_args()

    urls = cited_urls()
    if a.url: urls = {u: urls.get(u, ["command line"]) for u in a.url}
    plan = []
    for u, where in urls.items():
        cu, host = canon(u)
        plan.append((u, cu, host, where))
    if a.host: plan = [x for x in plan if x[2] in set(a.host)]
    if a.render_only: plan, a.render = [], True
    if a.list:
        for u, cu, host, where in plan:
            print(("FETCH " if host in FIRST_PARTY and cu.startswith("https://") else "skip  ") + u)
        return 0

    os.makedirs(OUT, exist_ok=True)
    idx_path = os.path.join(OUT, "index.json")
    old = {}
    if os.path.exists(idx_path):
        old = {r["url"]: r for r in json.load(open(idx_path)).get("pages", [])}
    new = dict(old)
    polite, changed, seen_final = Polite(), [], {}
    # interleave hosts so the 3 s per-host spacing costs little wall time
    plan.sort(key=lambda x: (x[2], x[1]))
    byhost = {}
    for x in plan: byhost.setdefault(x[2], []).append(x)
    order = []
    while any(byhost.values()):
        for h in list(byhost):
            if byhost[h]: order.append(byhost[h].pop(0))
    for u, cu, host, where in order:
        if host not in FIRST_PARTY or not cu.startswith("https://"):
            new[u] = {"url": u, "host": host, "status": None, "blocked": False, "skipped": True,
                      "reason": "not a first-party carrier host on the fetch list; never requested", "cited_in": where}
            continue
        rec, body = snapshot(polite, cu, host)
        rec["cited_in"] = where
        if cu != u: rec["requested_url"] = cu
        if body is not None:
            rel = os.path.join(host, slug_for(cu) + ".txt")
            path = os.path.join(OUT, rel)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, "w", encoding="utf8").write(body)
            rec["file"] = rel
            rec["sha256"] = hashlib.sha256(body.split("\n\n", 1)[1].encode()).hexdigest()
            rec["chars"] = len(body)
        prev = old.get(u)
        if prev and prev.get("sha256") and rec.get("sha256") and prev["sha256"] != rec["sha256"]:
            rec["changed_since"] = prev.get("fetched_at"); changed.append(u)
        new[u] = rec
        flag = "BLOCKED " if rec.get("blocked") else ""
        print(f"{rec.get('status')!s:>4} {flag}{u} {rec.get('reason', '')}", flush=True)

    if a.render:
        hosts = set(a.host or [])
        for u, extra in RENDER.items():
            cu, host = canon(u)
            if (hosts and host not in hosts) or (a.url and u not in a.url): continue
            rec = render(polite, cu, host, extra)
            key = u + "#rendered"
            prev = old.get(key)
            if prev and prev.get("sha256") and rec.get("sha256") and prev["sha256"] != rec["sha256"]:
                rec["changed_since"] = prev.get("fetched_at"); changed.append(key)
            new[key] = rec
            print(f"{rec.get('status')!s:>4} {'BLOCKED ' if rec.get('blocked') else ''}{key} {rec.get('reason', '')}", flush=True)

    pages = sorted(new.values(), key=lambda r: r["url"])
    json.dump({"generated": datetime.date.today().isoformat(), "user_agent": UA, "delay_s_per_host": DELAY,
               "note": "sha256 is of the saved page text (after the header lines). blocked = the site refused or "
                       "served a challenge/empty page; skipped = not a first-party host on the fetch list.",
               "pages": pages}, open(idx_path, "w"), indent=1)
    print(f"\n{sum(1 for r in pages if r.get('file'))} saved, {sum(1 for r in pages if r.get('blocked'))} blocked, "
          f"{sum(1 for r in pages if r.get('skipped'))} skipped (not first-party). Changed since last run: {len(changed)}")
    for u in changed: print("  CHANGED", u)
    return 0


if __name__ == "__main__":
    sys.exit(main())
