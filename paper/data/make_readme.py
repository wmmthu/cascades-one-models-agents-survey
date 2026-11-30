"""Write the GitHub README: every company paper in the corpus, newest first.

usage: python make_readme.py <out README.md>
Reads data/paper_names.json (company, reading depth) and data/arxiv_meta/*.xml (title, first-version date).
Links in the README are relative to the repository root, where paper/ and slides/ sit side by side.
"""
import collections
import glob
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).parent
NS = {"a": "http://www.w3.org/2005/Atom"}
COMPANY = {"Meta": "Meta", "Google": "Google / YouTube", "LinkedIn与Microsoft": "LinkedIn / Microsoft",
           "Amazon": "Amazon", "Netflix": "Netflix", "Pinterest": "Pinterest", "Spotify": "Spotify", "Snap": "Snap",
           "其他美国公司": "Walmart / eBay / Uber", "快手": "Kuaishou", "字节跳动": "ByteDance", "阿里巴巴": "Alibaba",
           "蚂蚁": "Ant Group", "腾讯": "Tencent", "京东": "JD", "百度": "Baidu", "美团": "Meituan", "小红书": "Xiaohongshu",
           "华为": "Huawei", "其他中国公司": "NetEase / OPPO / Dewu"}
US = {"Meta", "Google", "LinkedIn与Microsoft", "Amazon", "Netflix", "Pinterest", "Spotify", "Snap", "其他美国公司"}
READING = {"deep": "**deep**", "brief": "brief", "disputed": "brief ¹"}

# Reviews compared in Table 1 of the survey (outside the paper corpus), newest first.
REVIEWS = [
    ("2026-10", "Self-Evolving Recommender Systems: A Survey and an Evaluation Audit", "Preprints.org", "https://www.preprints.org/manuscript/202610.2336"),
    ("2026-10", "From Prediction to Thinking: A Review of Reasoning in Industrial Recommender System", "Preprints.org", "https://www.preprints.org/manuscript/202610.2135"),
    ("2026-07", "Autonomous Information Seeking: A Roadmap for Agentic Recommender Systems", "arXiv", "https://arxiv.org/abs/2607.04433"),
    ("2026-05", "A Modular Survey for Semantic ID-Based Generative Recommendation", "Preprints.org", "https://www.preprints.org/manuscript/202605.0619"),
    ("2026-04", "Deep Learning to Rank in Industrial Search Engines, Recommender Systems, and Online Advertising: An Overview and New Perspectives", "ACM TOIS", "https://doi.org/10.1145/3797895"),
    ("2025-12", "Generative Recommendation: A Survey of Models, Systems, and Industrial Advances", "Preprints.org", "https://www.preprints.org/manuscript/202512.0741/v1"),
    ("2025-12", "A Survey of Generative Recommendation from a Tri-Decoupled Perspective: Tokenization, Architecture, and Optimization", "Preprints.org", "https://www.preprints.org/manuscript/202512.0203/v1"),
    ("2025-11", "Generative recommender systems: A comprehensive survey on model, framework, and application", "Information Fusion", "https://doi.org/10.1016/j.inffus.2025.103919"),
    ("2025-10", "A Survey on Generative Recommendation: Data, Model, and Tasks", "arXiv", "https://arxiv.org/abs/2510.27157"),
    ("2025-09", "A Survey of Real-World Recommender Systems: Challenges, Constraints, and Industrial Perspectives", "arXiv", "https://arxiv.org/abs/2509.06002"),
    ("2025-04", "A Survey of Foundation Model-Powered Recommender Systems: From Feature-Based, Generative to Agentic Paradigms", "arXiv", "https://arxiv.org/abs/2504.16420"),
    ("2024-08", "Auto-bidding and Auctions in Online Advertising: A Survey", "arXiv", "https://arxiv.org/abs/2408.07685"),
]


def cell(s):
    return " ".join(s.split()).replace("|", "\\|")


def main(out):
    meta = {}
    for f in glob.glob(str(HERE / "arxiv_meta" / "*.xml")):
        for e in ET.parse(f).getroot().findall("a:entry", NS):
            m = re.search(r"(\d{4}\.\d{4,5})", e.find("a:id", NS).text)
            if m:
                meta[m.group(1)] = (" ".join(e.find("a:title", NS).text.split()), e.find("a:published", NS).text[:10])
    names = json.load(open(HERE / "paper_names.json", encoding="utf-8"))
    rows = []
    for aid, v in names.items():
        if aid.startswith("blog:"):
            continue
        title, date = meta[aid]
        rows.append({"id": aid, "title": title, "date": date, "company": v["company"], "depth": v["depth"]})
    rows.sort(key=lambda r: (r["date"], r["id"]), reverse=True)

    n = len(rows)
    n_us = sum(r["company"] in US for r in rows)
    n_deep = sum(r["depth"] == "deep" for r in rows)
    by_month = collections.OrderedDict()
    for r in rows:
        by_month.setdefault(r["date"][:7], []).append(r)
    years = collections.OrderedDict()
    for m in by_month:
        years.setdefault(m[:4], []).append(m)

    L = []
    L += ["# Cascades, One-Models and Agents: paper list", "",
          "Company-authored papers on **industrial search, advertising and recommendation in the LLM era**, "
          "collected for the survey *Cascades, One-Models and Agents: An Evidence-Graded Review of Industrial Search, "
          "Advertising and Recommendation in the LLM Era (2023–2026)*. **Newest first.**", "",
          "📄 [Survey (PDF)](paper/main.pdf) · 🎞️ [Slides (PDF)](slides/Cascades_OneModels_Agents_talk.pdf) · "
          "[Slides (PPTX)](slides/Cascades_OneModels_Agents_talk.pptx) · 🗂️ [Data and scripts](paper/data/) · "
          "🛠️ [Build instructions](paper/README.md)", "",
          f"**{n} papers** from 20 company groups ({n_us} US, {n - n_us} Chinese) · "
          f"**{n_deep}** deep-read · first arXiv versions from {rows[-1]['date'][:7]} to {rows[0]['date'][:7]} · "
          "evidence cutoff 3 November 2026", "",
          "> Dates are the first arXiv version. Companies are attributed from the author lists. *Deep* marks the papers "
          "read in full for the survey's ledger and disclosure coding (problem, task, method, formulas, architecture, "
          "offline and online results); *brief* marks shorter readings. All online numbers in these papers are "
          "company-reported; the survey grades the evidence behind them.", ""]
    L += ["## Contents", ""]
    for y, months in years.items():
        links = " · ".join(f"[{m}](#{m}) ({len(by_month[m])})" for m in months)
        L.append(f"- **{y}** ({sum(len(by_month[m]) for m in months)}): {links}")
    L += ["- [Papers by company](#papers-by-company)", "- [Related reviews](#related-reviews)", ""]

    for y, months in years.items():
        L += [f"## {y}", ""]
        for m in months:
            L += [f"### {m}", "", "| Date | Paper | Company | Region | Reading |", "|---|---|---|---|---|"]
            for r in by_month[m]:
                region = "US" if r["company"] in US else "China"
                L.append(f"| {r['date']} | [{cell(r['title'])}](https://arxiv.org/abs/{r['id']}) | "
                         f"{COMPANY[r['company']]} | {region} | {READING[r['depth']]} |")
            L.append("")

    L += ["## Papers by company", "", "| Company | Region | Papers | Deep-read | Latest |", "|---|---|---:|---:|---|"]
    comp = collections.defaultdict(list)
    for r in rows:
        comp[r["company"]].append(r)
    for c in sorted(comp, key=lambda c: (c not in US, -len(comp[c]), COMPANY[c])):
        rs = comp[c]
        L.append(f"| {COMPANY[c]} | {'US' if c in US else 'China'} | {len(rs)} | {sum(x['depth'] == 'deep' for x in rs)} | {rs[0]['date']} |")
    L += ["", "Amazon's systems (COSMO, Rufus, Alexa for Shopping, Amazon Ads Agent) are documented in a SIGMOD "
          "industry paper, engineering blogs and earnings calls rather than on arXiv; the survey cites them directly.",
          "", "¹ Company attribution could not be confirmed from the author list.", ""]

    L += ["## Related reviews", "", "The closest reviews, compared in Table 1 of the survey (newest first).", "",
          "| Date | Review | Venue |", "|---|---|---|"]
    for d, t, v, u in REVIEWS:
        L.append(f"| {d} | [{cell(t)}]({u}) | {v} |")
    L += ["", "## Regenerating this page", "",
          "`python paper/data/make_readme.py README.md` rebuilds this list from `paper/data/paper_names.json` and the "
          "arXiv metadata in `paper/data/arxiv_meta/`; `python paper/sync_github.py` mirrors `paper/` and `slides/` "
          "into the repository, rebuilds the page and pushes.", ""]
    Path(out).write_text("\n".join(L), encoding="utf-8")
    print(f"{n} papers, {len(by_month)} months -> {out}")


if __name__ == "__main__":
    main(sys.argv[1])
