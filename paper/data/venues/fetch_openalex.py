"""Pull every OpenAlex work for six search/ads/rec venues, 2024-2026, with raw author affiliations.

Usage:
    python fetch_openalex.py [--out records.jsonl] [--cache DIR]

Writes (next to this script by default):
    records.jsonl   one JSON object per OpenAlex work (fields listed in RECORD FIELDS below)
    pull_meta.json  pull date (UTC), exact query URLs, per-source OpenAlex counts, API cost

No API key and no contact e-mail are sent. OpenAlex cursor paging needs a key, so the script
uses page=N&per-page=200 (fine up to 10,000 results per query; the largest source here has
about 3,000). --cache DIR stores each raw API page as JSON so the record file can be rebuilt
offline without re-querying.

RECORD FIELDS
    id, doi, title, venue (KDD/WWW/WSDM/CIKM/SIGIR/RecSys), venue_part (main/companion),
    year (conference edition year parsed from raw_source_name, e.g. KDD "30th"=2024, "31st"=2025,
          "32nd"=2026; falls back to OpenAlex publication_year if no edition is found. On the
          2026-11-23 pull the two agree for every record except one KDD and one SIGIR record
          whose publication_year is 2025 but whose volume is the 2026 edition),
    publication_year, edition_year (parsed from raw_source_name, may be null), publication_date,
    type, raw_source_name, authors: [{name, raw_affiliation_strings, institutions}]
"""
import argparse, datetime, json, os, re, sys, time, urllib.parse, urllib.request

API = "https://api.openalex.org/works"
USER_AGENT = "venue-bibliometrics-client/1.0"   # generic; no personal e-mail (no "polite pool")
YEARS = "2024-2026"
PER_PAGE = 200
SLEEP_S = 1.0                                     # pause between requests
SELECT = "id,doi,title,publication_year,publication_date,type,primary_location,authorships"

# OpenAlex source IDs (primary_location.source.id)
SOURCES = {
    "KDD":    "S4363608767",   # two volumes per year (V.1 / V.2 submission cycles)
    "WWW":    "S7407088480",   # includes Companion volumes
    "WSDM":   "S4363608885",
    "CIKM":   "S4393918199",
    "SIGIR":  "S4363608773",
    "RecSys": "S7407086088",
}

# Edition ordinal -> conference year, per venue (used for KDD's `year`, recorded for all venues).
ORD = {"first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5, "sixth": 6, "seventh": 7,
       "eighth": 8, "ninth": 9, "tenth": 10, "eleventh": 11, "twelfth": 12, "thirteenth": 13,
       "fourteenth": 14, "fifteenth": 15, "sixteenth": 16, "seventeenth": 17, "eighteenth": 18,
       "nineteenth": 19, "twentieth": 20}
EDITION_2024 = {"KDD": 30, "WSDM": 17, "CIKM": 33, "SIGIR": 47, "RecSys": 18}


def edition_year(venue, raw):
    raw = raw or ""
    if venue == "WWW":
        m = re.search(r"Web Conference (20\d\d)", raw, re.I)
        return int(m.group(1)) if m else None
    m = re.search(r"\b(\d{1,2})(?:st|nd|rd|th)\b", raw)
    n = int(m.group(1)) if m else None
    if n is None:
        m = re.search(r"\b(" + "|".join(ORD) + r")\b", raw, re.I)
        n = ORD[m.group(1).lower()] if m else None
    if n is None:
        return None
    return 2024 + n - EDITION_2024[venue]


def now_utc():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            body = getattr(e, "read", lambda: b"")()[:300]
            print(f"  retry {attempt + 1}: {e} {body!r}", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise SystemExit("giving up on " + url)


def fetch_source(venue, sid, cache):
    filt = f"primary_location.source.id:{sid},publication_year:{YEARS}"
    page, works, count, cost, urls, fetched = 1, [], None, 0.0, [], []
    while True:
        q = urllib.parse.urlencode({"filter": filt, "per-page": PER_PAGE, "page": page, "select": SELECT})
        url = f"{API}?{q}"
        cpath = os.path.join(cache, f"{venue}_p{page:03d}.json") if cache else None
        if cpath and os.path.exists(cpath):
            d = json.load(open(cpath, encoding="utf-8"))
        else:
            d = get(url)
            d["_fetched_utc"] = now_utc()
            if cpath:
                json.dump(d, open(cpath, "w", encoding="utf-8"), ensure_ascii=False)
            time.sleep(SLEEP_S)
        urls.append(url)
        fetched.append(d.get("_fetched_utc") or now_utc())
        count = d["meta"]["count"]
        cost += d["meta"].get("cost_usd") or 0.0
        works += d["results"]
        if not d["results"] or page * PER_PAGE >= count:
            break
        page += 1
    print(f"{venue}: {len(works)} works (OpenAlex count {count})", file=sys.stderr)
    return works, {"source_id": sid, "filter": filt, "openalex_count": count, "pages": page,
                   "first_url": urls[0], "cost_usd": round(cost, 6),
                   "fetched_utc_first": min(fetched), "fetched_utc_last": max(fetched)}


def to_record(venue, w):
    pl = w.get("primary_location") or {}
    raw = pl.get("raw_source_name") or ""
    part = "companion" if (venue == "WWW" and "companion" in raw.lower()) else "main"
    ey = edition_year(venue, raw)
    year = ey if ey is not None else w.get("publication_year")
    authors = []
    for a in w.get("authorships") or []:
        authors.append({
            "name": a.get("raw_author_name") or (a.get("author") or {}).get("display_name"),
            "raw_affiliation_strings": a.get("raw_affiliation_strings") or [],
            "institutions": [i.get("display_name") for i in a.get("institutions") or [] if i.get("display_name")],
        })
    return {"id": w["id"].rsplit("/", 1)[-1], "doi": w.get("doi"), "title": (w.get("title") or "").strip(),
            "venue": venue, "venue_part": part, "year": year, "publication_year": w.get("publication_year"),
            "edition_year": ey, "publication_date": w.get("publication_date"), "type": w.get("type"),
            "raw_source_name": raw, "authors": authors}


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(here, "records.jsonl"))
    ap.add_argument("--cache", default=None, help="directory for raw API pages (optional)")
    args = ap.parse_args()
    if args.cache:
        os.makedirs(args.cache, exist_ok=True)
    meta = {"pull_date_utc": None, "built_utc": now_utc(), "api": API, "years": YEARS, "select": SELECT,
            "user_agent": USER_AGENT, "api_key": None, "sources": {}}
    n, seen = 0, set()
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        for venue, sid in SOURCES.items():
            works, m = fetch_source(venue, sid, args.cache)
            kept = 0
            for w in works:
                if w["id"] in seen:          # page-based paging can repeat a work across pages
                    continue
                seen.add(w["id"])
                f.write(json.dumps(to_record(venue, w), ensure_ascii=False) + "\n")
                kept += 1
            m["records_written"] = kept
            meta["sources"][venue] = m
            n += kept
    meta["records_written"] = n
    pulled = meta["pull_date_utc"] = min(m["fetched_utc_first"] for m in meta["sources"].values())
    meta["cost_usd_total"] = round(sum(s["cost_usd"] for s in meta["sources"].values()), 6)
    json.dump(meta, open(os.path.join(os.path.dirname(os.path.abspath(args.out)), "pull_meta.json"), "w",
                         encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"wrote {n} records to {args.out} (pull {pulled})", file=sys.stderr)


if __name__ == "__main__":
    main()
