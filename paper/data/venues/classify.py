"""Tag OpenAlex venue records by topic (title regex) and big-tech affiliation (raw affiliation regex).

Usage:
    python classify.py [--records records.jsonl] [--outdir .]

Reads records.jsonl (from fetch_openalex.py) and writes, next to it by default:
    tagged.csv                 one row per record with topic flags and matched companies
    venue_counts.json          counts per venue/part/year, yearly totals, per-company counts
    company_match_strings.csv  every distinct raw affiliation string that matched a company
                               (for auditing false positives)

All title regexes are applied case-insensitively to the OpenAlex title. A record is in a core
set if its title matches that set's regex; the generative subset of a core set is the records
of that set whose title also matches GENERATIVE. Company regexes are applied to each author's
raw_affiliation_strings; a record counts for a company if at least one author string matches.
"""
import argparse, collections, csv, json, os, re

# ---------------------------------------------------------------------------------------------
# Topic regexes (title, case-insensitive). Quote these verbatim in the paper.
# ---------------------------------------------------------------------------------------------
# Narrow recommendation / advertising filter.
CORE_RECADS = (r"recommend|advertis|\bads?\b(?![- ]hoc)|\bctr\b|\bcvr\b|click[- ]?through"
               r"|conversion[- ]rate|bidding|auction|collaborative[- ]filtering|semantic[- ]?id")
# Search / retrieval / ranking terms added for the broad filter ("low-rank" excluded).
SEARCH_TERMS = r"\bsearch|retriev|(?<!low-)(?<!low )\brank|re-?rank|\bquer(?:y|ies)|relevance"
# Broad search/ads/rec filter = CORE_RECADS or SEARCH_TERMS.
CORE_BROAD = CORE_RECADS + "|" + SEARCH_TERMS
# Generative / LLM terms (applied within a core set).
GENERATIVE_TERMS = (r"generative[\s-]+(?:rec|retriev|rank)|semantic[- ]?id|tokeni[sz]|\bm?llm"
                    r"|large language model|foundation model|scaling law")
AGENT_TERMS = r"\bagent"          # agent, agents, agentic, multi-agent, agent-based
GENERATIVE = GENERATIVE_TERMS + "|" + AGENT_TERMS

# ---------------------------------------------------------------------------------------------
# Company regexes (raw affiliation strings). Each entry: name -> pattern; flags are inline.
# Case-sensitive patterns are used where the name is also an ordinary word or a prefix
# (Meta, Ant, Snap, Apple, JD, Bing, Uber).
# ---------------------------------------------------------------------------------------------
CN_COMPANIES = {
    "Alibaba/Ant": (r"(?i:alibaba|taobao|tmall|alimama|alipay|aliexpress|aliyun|lazada|\bamap\b|autonavi"
                    r"|rajax|ele\.me|cainiao|fliggy|youku|xianyu|damo academy|mybank)"
                    r"|\bAnt\s?(?:Group|Financial|International|Digital|Research|Consumer Finance|Fortune)\b"
                    r"|\bANT GROUP\b"),
    "ByteDance":   r"(?i:byte\s?dance|douyin|tiktok|toutiao|volcano engine)",
    "Tencent":     r"(?i:tencent|wechat|weixin)",
    "Kuaishou":    r"(?i:kuaishou|\bkwai\b)",
    "Meituan":     r"(?i:meituan|dianping)",
    "Baidu":       r"(?i:baidu)",
    "JD":          r"\bJD\b|(?i:jingdong|jd\.com)",
    "Huawei":      r"(?i:huawei|noah['\u2019]s ark)",
    "Xiaohongshu": r"(?i:xiaohongshu|rednote|little red book)|\bXHS\b",
    "Pinduoduo":   r"(?i:pinduoduo|\btemu\b)|\bPDD\b",
    "NetEase":     r"(?i:netease)",
    "Didi":        r"(?i:\bdidi(?:\s?chuxing)?\b|didichuxing)",
}
US_COMPANIES = {
    "Google":            r"(?i:\bgoogle\b|deepmind|youtube)",
    "Meta":              r"\b(?:Meta|META)\b(?!-)|(?i:facebook|instagram)",
    "Amazon":            r"(?i:\bamazon\b)|\bAWS\b",      # \b excludes "Amazonas" (Brazil)
    "Microsoft/LinkedIn": r"(?i:microsoft|linkedin)|\bBing\b",
    "Apple":             r"\bApple\b",
    "Netflix":           r"(?i:netflix)",
    "Pinterest":         r"(?i:pinterest)",
    "Snap":              r"\bSnap\b|(?i:snapchat)",
    "Uber":              r"\bUber\b",
    "Airbnb":            r"(?i:airbnb)",
    "eBay":              r"(?i:\bebay\b)",
    "Walmart":           r"(?i:walmart|wal-mart)",
    "Etsy":              r"(?i:\betsy\b)",
    "Adobe":             r"(?i:\badobe\b)",
    "NVIDIA":            r"(?i:\bnvidia\b)",
    "Spotify":           r"(?i:spotify)",
}

YEARS = (2024, 2025, 2026)
PARTS = [("KDD", "main"), ("WWW", "main"), ("WWW", "companion"), ("SIGIR", "main"),
         ("RecSys", "main"), ("CIKM", "main"), ("WSDM", "main")]
FILTERS = ("core_recads", "core_broad")

RX = {k: re.compile(v, re.I) for k, v in [("core_recads", CORE_RECADS), ("core_broad", CORE_BROAD),
                                          ("generative", GENERATIVE), ("gen_terms", GENERATIVE_TERMS),
                                          ("agent", AGENT_TERMS)]}
CN_RX = {k: re.compile(v) for k, v in CN_COMPANIES.items()}
US_RX = {k: re.compile(v) for k, v in US_COMPANIES.items()}


def companies(rec, hits):
    cn, us = set(), set()
    for a in rec["authors"]:
        for s in a["raw_affiliation_strings"]:
            for group, table, out in (("CN", CN_RX, cn), ("US", US_RX, us)):
                for name, rx in table.items():
                    if rx.search(s):
                        out.add(name)
                        hits[(group, name, s)] += 1
    return sorted(cn), sorted(us)


def pct(a, b):
    return round(100.0 * a / b, 1) if b else None


def block(rows):
    """Counts for a list of tagged rows: n, CN, US, both, shares."""
    n = len(rows)
    cn = sum(r["cn_bigtech"] for r in rows)
    us = sum(r["us_bigtech"] for r in rows)
    both = sum(r["cn_bigtech"] and r["us_bigtech"] for r in rows)
    return {"n": n, "cn": cn, "us": us, "cn_and_us": both, "cn_pct": pct(cn, n), "us_pct": pct(us, n)}


def summarise(rows, flt):
    core = [r for r in rows if r[flt]]
    out = block(core)
    out["generative"] = block([r for r in core if r["generative"]])
    out["generative"]["pct_of_core"] = pct(out["generative"]["n"], out["n"])
    out["generative_excl_agent"] = block([r for r in core if r["gen_terms"]])
    return out


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument("--records", default=os.path.join(here, "records.jsonl"))
    ap.add_argument("--outdir", default=here)
    args = ap.parse_args()

    recs = [json.loads(l) for l in open(args.records, encoding="utf-8")]
    hits = collections.Counter()
    rows = []
    for r in recs:
        t = r["title"] or ""
        cn, us = companies(r, hits)
        rows.append({
            "openalex_id": r["id"], "doi": r["doi"] or "", "venue": r["venue"], "venue_part": r["venue_part"],
            "year": r["year"], "title": t,
            "core_recads": int(bool(RX["core_recads"].search(t))),
            "core_broad": int(bool(RX["core_broad"].search(t))),
            "generative": int(bool(RX["generative"].search(t))),
            "gen_terms": int(bool(RX["gen_terms"].search(t))),
            "agent_terms": int(bool(RX["agent"].search(t))),
            "cn_bigtech": int(bool(cn)), "us_bigtech": int(bool(us)),
            "cn_companies": ";".join(cn), "us_companies": ";".join(us),
            "matched_companies": ";".join(cn + us),
        })

    cols = ["openalex_id", "doi", "venue", "venue_part", "year", "title", "core_recads", "core_broad",
            "generative", "gen_terms", "agent_terms", "cn_bigtech", "us_bigtech", "cn_companies",
            "us_companies", "matched_companies"]
    with open(os.path.join(args.outdir, "tagged.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for row in sorted(rows, key=lambda x: (x["venue"], x["venue_part"], x["year"], x["openalex_id"])):
            w.writerow(row)

    with open(os.path.join(args.outdir, "company_match_strings.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["group", "company", "raw_affiliation_string", "author_occurrences"])
        for (g, name, s), n in sorted(hits.items(), key=lambda x: (x[0][0], x[0][1], -x[1], x[0][2])):
            w.writerow([g, name, s, n])

    # ---------------- counts ----------------
    cells = []
    for v, p in PARTS:
        for y in YEARS:
            sub = [r for r in rows if r["venue"] == v and r["venue_part"] == p and r["year"] == y]
            cell = {"venue": v, "part": p, "year": y, "total_records": len(sub)}
            for flt in FILTERS:
                cell[flt] = summarise(sub, flt)
            cells.append(cell)
    totals = {}
    for y in YEARS:
        sub = [r for r in rows if r["year"] == y]
        totals[str(y)] = {"total_records": len(sub), **{flt: summarise(sub, flt) for flt in FILTERS}}
    sub = [r for r in rows if r["year"] in YEARS]
    totals["all"] = {"total_records": len(sub), **{flt: summarise(sub, flt) for flt in FILTERS}}

    def per_company(pred):
        out = {}
        for group, table in (("CN", CN_COMPANIES), ("US", US_COMPANIES)):
            key = "cn_companies" if group == "CN" else "us_companies"
            out[group] = {name: {str(y): sum(1 for r in rows if r["year"] == y and pred(r)
                                             and name in r[key].split(";")) for y in YEARS}
                          for name in table}
        return out

    comp = {}
    for flt in FILTERS:
        comp[flt] = per_company(lambda r, f=flt: r[f])
        comp[flt + "/generative"] = per_company(lambda r, f=flt: r[f] and r["generative"])
        comp[flt + "/generative_excl_agent"] = per_company(lambda r, f=flt: r[f] and r["gen_terms"])

    pooled = []
    for v, p in PARTS:
        sub = [r for r in rows if r["venue"] == v and r["venue_part"] == p and r["year"] in YEARS]
        pooled.append({"venue": v, "part": p, "years": "2024-2026", "total_records": len(sub),
                       **{flt: summarise(sub, flt) for flt in FILTERS}})

    def gt(items, flt, sub=None):
        out = []
        for c in items:
            b = c[flt] if sub is None else c[flt][sub]
            if b["us"] > b["cn"]:
                out.append(f"{c['venue']} {c['part']} {c.get('year', c.get('years'))}: US {b['us']} > CN {b['cn']}")
        return out

    us_gt_cn = {}
    for flt in FILTERS:
        us_gt_cn[flt] = gt(cells, flt)
        us_gt_cn[flt + "/generative"] = gt(cells, flt, "generative")
        us_gt_cn[flt + " (pooled 2024-2026)"] = gt(pooled, flt)

    meta = {}
    pm = os.path.join(os.path.dirname(os.path.abspath(args.records)), "pull_meta.json")
    if os.path.exists(pm):
        meta = json.load(open(pm, encoding="utf-8"))
    out = {
        "pull_date_utc": meta.get("pull_date_utc"),
        "records": len(rows),
        "definitions": {
            "title_regex_flags": "case-insensitive (re.I), applied to the OpenAlex title",
            "CORE_RECADS": CORE_RECADS, "SEARCH_TERMS": SEARCH_TERMS, "CORE_BROAD": CORE_BROAD,
            "GENERATIVE_TERMS": GENERATIVE_TERMS, "AGENT_TERMS": AGENT_TERMS, "GENERATIVE": GENERATIVE,
            "generative": "records of a core set whose title also matches GENERATIVE",
            "generative_excl_agent": "records of a core set whose title matches GENERATIVE_TERMS (no agent terms)",
            "cn / us": "records with >=1 author raw affiliation string matching any CN / US company regex",
            "cn_pct / us_pct": "cn / n and us / n in percent (n = records in that set)",
            "CN_COMPANIES": CN_COMPANIES, "US_COMPANIES": US_COMPANIES,
            "year": "conference edition year from the volume name (see fetch_openalex.py)",
        },
        "cells": cells,
        "totals_by_year": totals,
        "venue_totals_2024_2026": pooled,
        "companies_by_year": comp,
        "cells_us_gt_cn": us_gt_cn,
    }
    json.dump(out, open(os.path.join(args.outdir, "venue_counts.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)

    # ---------------- console summary ----------------
    for flt in FILTERS:
        print(f"\n== {flt} ==")
        print("venue part | records 24/25/26 | n | CN | US | gen n(CN/US)")
        for v, p in PARTS:
            cs = [c for c in cells if c["venue"] == v and c["part"] == p]
            f = lambda k: " / ".join(str(c[flt][k]) for c in cs)
            g = " / ".join(f"{c[flt]['generative']['n']}({c[flt]['generative']['cn']}/{c[flt]['generative']['us']})" for c in cs)
            print(f"{v} {p} | {' / '.join(str(c['total_records']) for c in cs)} | {f('n')} | {f('cn')} | {f('us')} | {g}")
        t = [totals[str(y)] for y in YEARS]
        print("TOTAL records", [x["total_records"] for x in t],
              "n", [x[flt]["n"] for x in t],
              "CN", [(x[flt]["cn"], x[flt]["cn_pct"]) for x in t],
              "US", [(x[flt]["us"], x[flt]["us_pct"]) for x in t])
        print("  generative n", [x[flt]["generative"]["n"] for x in t],
              "CN", [(x[flt]["generative"]["cn"], x[flt]["generative"]["cn_pct"]) for x in t],
              "US", [(x[flt]["generative"]["us"], x[flt]["generative"]["us_pct"]) for x in t])
        print("  generative excl agent n", [x[flt]["generative_excl_agent"]["n"] for x in t],
              "CN", [x[flt]["generative_excl_agent"]["cn"] for x in t],
              "US", [x[flt]["generative_excl_agent"]["us"] for x in t])
        print("  US > CN cells:", us_gt_cn[flt])
        print("  US > CN cells (generative):", us_gt_cn[flt + "/generative"])
        print("  US > CN pooled:", us_gt_cn[flt + " (pooled 2024-2026)"])
        for group in ("CN", "US"):
            print(f"  {group}:", ", ".join(f"{k} {'/'.join(str(v[str(y)]) for y in YEARS)}"
                                          for k, v in comp[flt][group].items()))
            print(f"  {group} gen:", ", ".join(f"{k} {'/'.join(str(v[str(y)]) for y in YEARS)}"
                                              for k, v in comp[flt + '/generative'][group].items()))


if __name__ == "__main__":
    main()
