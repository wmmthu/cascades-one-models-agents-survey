"""Assign a source category and evidence grade to every corpus source.

usage: python classify_sources.py
Reads data/sources.csv (url, anchor_text_first_use, citations), rewrites it with
`category` and `grade` columns, and writes data/corpus_composition.json.
Rules are by domain, with a few URL-level overrides listed below.
"""
import csv
import json
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).parent

ARXIV = {"arxiv.org", "alphaxiv.org", "arxiv.deeppaper.ai"}
PROCEEDINGS = {"doi.org"}
INDEXES = {"github.com", "export.arxiv.org", "api.openalex.org"}
VENUES = {"recsys.acm.org", "kdd2026.kdd.org", "kdd.org", "cikm2025.org", "sigir.org", "wsdm-conference.org",
          "www2024.thewebconf.org", "www2026.thewebconf.org", "genai-personalization.github.io",
          "large-genrec.github.io", "largerecsys.github.io"}
FILINGS = {"s21.q4cdn.com", "s204.q4cdn.com", "s25.q4cdn.com", "ir.aboutamazon.com", "sec.gov"}
# reprints of official results announcements and earnings-call transcripts
FILING_URLS = {"https://www.itiger.com/news/2620623480", "https://www.itiger.com/hans/news/1127820772",
               "https://quantisnow.com/i/baidu-announces-third-quarter-2025-results-6283738",
               "https://investgame.net/news/pdf/2026-03-19-tencent_q4_2025_wp/",
               "https://pro.stockalarm.io/quote/KUASF/earnings", "https://m.gelonghui.com/news/5326487"}
OFFICIAL = {"blog.google", "engineering.fb.com", "tech.meituan.com", "about.ads.microsoft.com",
            "advertising.amazon.com", "blogs.bing.com", "aws.amazon.com", "microsoft.com", "netflixtechblog.com",
            "amazon.science", "uber.com", "about.fb.com", "airbnb.tech", "company.instacart.com", "eng.snap.com",
            "help.openai.com", "openai.com", "research.google", "tech.instacart.com", "aboutamazon.com"}
OFFICIAL_PREFIXES = ("https://www.linkedin.com/blog/engineering/", "https://medium.com/airbnb-engineering/",
                     "https://medium.com/pinterest-engineering/")
GRADE = {"arXiv preprints": "E1", "Proceedings / other preprint servers": "E1",
         "Official company sources": "E2", "Earnings & filings": "E2",
         "Venue & award pages": "E3", "Code, data & indexes": "E3",
         "Media & secondary commentary": "E4"}


# company results announcements distributed through PR Newswire Asia
FILING_PREFIXES = ("https://technode.global/prnasia/",)


def category(url):
    dom = urlparse(url).netloc.lower().removeprefix("www.")
    if url in FILING_URLS or dom in FILINGS or url.startswith(FILING_PREFIXES):
        return "Earnings & filings"
    if dom in ARXIV:
        return "arXiv preprints"
    if dom in PROCEEDINGS:
        return "Proceedings / other preprint servers"
    if dom in INDEXES:
        return "Code, data & indexes"
    if dom in VENUES:
        return "Venue & award pages"
    if dom in OFFICIAL or url.startswith(OFFICIAL_PREFIXES):
        return "Official company sources"
    return "Media & secondary commentary"


rows = list(csv.DictReader(open(HERE / "sources.csv", encoding="utf-8-sig")))
for r in rows:
    r["category"] = category(r["url"])
    r["grade"] = GRADE[r["category"]]
with open(HERE / "sources.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=["url", "anchor_text_first_use", "citations", "category", "grade"])
    w.writeheader()
    w.writerows(rows)

uniq = Counter(r["category"] for r in rows)
occ = Counter()
for r in rows:
    occ[r["category"]] += int(r["citations"])
comp = {"unique": len(rows), "occurrences": sum(occ.values()),
        "by_category_unique": dict(uniq), "by_category_occ": dict(occ),
        "by_grade_unique": dict(Counter(r["grade"] for r in rows))}
(HERE / "corpus_composition.json").write_text(json.dumps(comp, indent=1, ensure_ascii=False), encoding="utf-8")
print(json.dumps(comp, indent=1, ensure_ascii=False))
