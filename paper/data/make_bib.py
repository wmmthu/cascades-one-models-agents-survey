"""Build references.bib: arXiv entries from arXiv API Atom dumps + hand-curated non-arXiv sources.

usage: python make_bib.py <out.bib> <atom.xml> [<atom.xml> ...]
Keys: ax<yymm>_<num> for arXiv papers (e.g. ax2402_17152); misc keys come from misc_sources.bib.
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {"a": "http://www.w3.org/2005/Atom"}
LATEX_ESC = {"&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#", "_": r"\_"}


def esc(s):
    s = " ".join(s.split())
    return "".join(LATEX_ESC.get(ch, ch) for ch in s)


def main(out, files):
    seen = {}
    for f in files:
        for e in ET.parse(f).getroot().findall("a:entry", NS):
            m = re.search(r"(\d{4})\.(\d{4,5})", e.find("a:id", NS).text)
            if not m:
                continue
            aid = f"{m.group(1)}.{m.group(2)}"
            if aid in seen:
                continue
            authors = [a.find("a:name", NS).text.strip() for a in e.findall("a:author", NS)]
            title = esc(e.find("a:title", NS).text)
            year = e.find("a:published", NS).text[:4]
            seen[aid] = (
                f"@misc{{ax{m.group(1)}_{m.group(2)},\n"
                f"  title = {{{{{title}}}}},\n"
                f"  author = {{{' and '.join(esc(a) for a in authors)}}},\n"
                f"  eprint = {{{aid}}},\n"
                f"  archiveprefix = {{arXiv}},\n"
                f"  year = {{{year}}},\n"
                f"  url = {{https://arxiv.org/abs/{aid}}}\n}}\n"
            )
    misc = (Path(__file__).parent / "misc_sources.bib").read_text(encoding="utf-8")
    Path(out).write_text("\n".join(seen[k] for k in sorted(seen)) + "\n" + misc, encoding="utf-8")
    print(f"{len(seen)} arXiv entries + misc -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
