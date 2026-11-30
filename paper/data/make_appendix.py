"""Write sections/appendix_index.tex: every company paper in the corpus, grouped by company.

usage: python make_appendix.py   (reads data/paper_names.json and data/arxiv_meta/*.xml)
"""
import glob
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).parent
NS = {"a": "http://www.w3.org/2005/Atom"}
COMPANY = {"Meta": "Meta", "Google": "Google / YouTube", "LinkedIn与Microsoft": "LinkedIn and Microsoft",
           "Amazon": "Amazon", "Netflix": "Netflix", "Pinterest": "Pinterest", "Spotify": "Spotify", "Snap": "Snap",
           "其他美国公司": "Walmart, eBay, Uber", "快手": "Kuaishou", "字节跳动": "ByteDance", "阿里巴巴": "Alibaba",
           "蚂蚁": "Ant Group", "腾讯": "Tencent", "京东": "JD", "百度": "Baidu", "美团": "Meituan", "小红书": "Xiaohongshu",
           "华为": "Huawei", "其他中国公司": "NetEase, OPPO, Dewu"}
ORDER = list(COMPANY)


def esc(s):
    return re.sub(r"([&%$#_])", r"\\1", " ".join(s.split()))


meta = {}
for f in glob.glob(str(HERE / "arxiv_meta" / "*.xml")):
    for e in ET.parse(f).getroot().findall("a:entry", NS):
        m = re.search(r"(\d{4}\.\d{4,5})", e.find("a:id", NS).text)
        if m:
            meta[m.group(1)] = (" ".join(e.find("a:title", NS).text.split()), "20" + m.group(1)[:2] + "-" + m.group(1)[2:4])

names = json.load(open(HERE / "paper_names.json", encoding="utf-8"))
groups = {}
for key, v in names.items():
    if key.startswith("blog:") or key not in meta:
        continue
    groups.setdefault(v["company"], []).append((key, v))

lines = [r"\section{Paper index by company}", r"\label{app:index}",
         r"Every company-authored arXiv paper read for this survey, grouped by company and ordered by arXiv identifier; the date is the month encoded in the identifier. "
         r"\textbf{D} marks the 76 papers among the 78 deep-read systems (the other two, Amazon's COSMO and Rufus, are not on arXiv) that received a full reading (problem, task, method, formulas, architecture, results); "
         r"\textbf{B} marks brief readings; \textbf{?} marks papers whose company attribution we could not confirm from the author list. "
         r"Engineering blogs and filings used for the same companies are cited in the main text.", "",
         r"{\footnotesize", r"\begin{longtable}{@{}lp{0.62\linewidth}llr@{}}",
         r"\toprule \textbf{Date} & \textbf{Title} & \textbf{Ref.} & \textbf{arXiv ID} & \\ \midrule \endhead"]
total = 0
for comp in ORDER:
    rows = sorted(groups.get(comp, []), key=lambda kv: kv[0])
    if not rows:
        continue
    lines.append(rf"\multicolumn{{5}}{{@{{}}l}}{{\textbf{{{COMPANY[comp]}}} ({len(rows)})}} \\")
    for aid, v in rows:
        title, date = meta[aid]
        flag = {"deep": "D", "brief": "B", "disputed": "?"}[v["depth"]]
        key = "ax" + aid.replace(".", "_")
        lines.append(rf"{date} & {esc(title)} & \cite{{{key}}} & {aid} & {flag} \\")
        total += 1
    lines.append(r"\midrule")
lines[-1] = r"\bottomrule"
lines += [r"\end{longtable}", "}"]
(HERE.parent / "sections" / "appendix_index.tex").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("rows", total)
