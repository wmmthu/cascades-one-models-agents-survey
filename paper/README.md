---
pretty_name: "Cascades, One-Models and Agents (survey source)"
language:
- en
tags:
- recommender-systems
- search
- advertising
- generative-recommendation
- llm-agents
- survey
---

# Cascades, One-Models and Agents — survey source

An evidence-graded review of industrial search, advertising and recommendation at US and Chinese
big-tech companies, November 2023 – 3 November 2026. English, ACM `acmart` (`acmsmall`, `nonacm`),
suitable for ACM Computing Surveys or arXiv.

## Build

With [Tectonic](https://tectonic-typesetting.github.io/) on the path:

```powershell
tectonic main.tex
```

Tectonic downloads the TeX packages it needs on first run. It writes `main.pdf` and runs BibTeX
itself. It prints a harmless "internal consistency problem when checking if main.bbl changed"
warning; the output has no undefined references.

## Regenerating inputs

Run from this folder. Each script rewrites one generated file.

| Output | Command | Reads |
|---|---|---|
| `references.bib` | `python -I data/make_bib.py references.bib data/arxiv_meta/chunk_aa.xml data/arxiv_meta/chunk_ab.xml data/arxiv_meta/chunk_ac.xml data/arxiv_meta/chunk_ad.xml data/arxiv_meta/chunk_ae.xml` | arXiv API dumps, `data/misc_sources.bib` |
| `sections/appendix_index.tex` | `python -I data/make_appendix.py` | `data/paper_names.json`, `data/arxiv_meta/` |
| GitHub `README.md` (paper list, newest first) | `python -I data/make_readme.py <out>` | `data/paper_names.json`, `data/arxiv_meta/` |
| `data/sources.csv` (category, grade columns), `data/corpus_composition.json` | `python -I data/classify_sources.py` | `data/sources.csv` |
| `data/venues/records.jsonl` | `python -I data/venues/fetch_openalex.py` | OpenAlex API (keyless; see `data/venues/README.md`) |
| `data/venues/tagged.csv`, `venue_counts.json` | `python -I data/venues/classify.py` | `data/venues/records.jsonl` |
| `figures/*.pdf`, `figures/*.png` | `python figures/make_figures.py` | `data/deep_dive_disclosure.csv`, `data/corpus_composition.json`, `data/venues/venue_counts.json`, values in the script; needs matplotlib and Chrome for the diagram figures |

arXiv keys have the form `ax<yymm>_<num>` (for example `ax2402_17152` for arXiv 2402.17152).
Non-arXiv sources (blogs, earnings calls, venue pages, media) are kept by hand in
`data/misc_sources.bib`.

## Syncing to Hugging Face

`sync_hf.py` uploads this folder to a Hugging Face dataset repo (private when it creates one;
an existing repo keeps its visibility) and removes remote files that no longer exist here.
Build logs and `.aris/` are skipped. The token is read from `HF_TOKEN` and never written to disk.

```powershell
$env:HF_TOKEN = "<write token>"; python sync_hf.py
```

Options: `--repo <name or user/name>` (default `cascades-one-models-agents-survey`),
`--public` (only when creating the repo).

## Syncing to GitHub

`sync_github.py` mirrors this folder and `../slides/` into a local clone of the GitHub repo
(`../github/<name>/`), rebuilds the repo's README (`data/make_readme.py`: every company paper in the
corpus, newest first), commits and pushes. On the first run it creates the repo, private unless
`--public` is given; commits use the account's GitHub noreply address, set in the clone only. It needs
`git` and the GitHub CLI (`gh`) logged in.

```powershell
python sync_github.py
```

Options: `--repo <name or user/name>` (default `cascades-one-models-agents-survey`), `--public`,
`--message <commit message>`, `--no-push`.

## Layout

| Path | Content |
|---|---|
| `main.tex` | title, abstract, section order |
| `sections/1_intro.tex` | motivation, comparison with prior surveys (Table 1), contributions |
| `sections/2_method.tex` | scope, corpus, attribution, evidence grades E1–E4, disclosure coding, corpus limitations |
| `sections/3_paradigms.tex` | three overlapping steps and the seven paradigms (P1–P7) |
| `sections/4_lineages.tex` | per-company lineages, US then China |
| `sections/5_ledger.tex` | deployment ledger, disclosure results, claims audit, reporting checklist |
| `sections/6_agents.tex` | six layers where LLM agents attach to the stack |
| `sections/7_ecosystem.tex` | venue bibliometrics, awards, five US–China differences |
| `sections/8_open.tex`, `9_conclusion.tex` | open problems, conclusion |
| `sections/appendix_audit.tex` | claims-audit ledger: 17 reporting discrepancies, three withdrawals and three uncounted open questions |
| `sections/appendix_method.tex` | venue-statistics method |
| `sections/appendix_index.tex` | generated index of the 253 company papers |
| `data/deep_dive_disclosure.csv` | disclosure coding of the 78 deep-read systems |
| `data/corpus_composition.json` | source counts by evidence grade |
| `data/paper_names.json` | company and reading depth for each arXiv id |
| `data/venues/` | OpenAlex records for six venues (2024–2026), title filters, company matching, counts used in Section 7 and Figure 6 |
| `data/sources.csv` | the 515 corpus sources (URL, anchor text at first use, citation count, source type, evidence grade), extracted from the second-round report and kept as cited there; one of them (`blog.google/products/search/search-io-2026/`) no longer resolves, and the bibliography cites Google's I/O 2026 announcements page instead |

## Status

Draft (`.aris/assurance.txt` = `draft`). The author block is anonymous. Reviewed by a separate
Claude reviewer (two rounds) and by Codex (gpt-6-astra; round 1: 4/10 and round 2: 6/10, both
major revision; round 3: 8/10, minor revision; round 4, a focused check of the round-3 fixes:
8/10, accept subject to one wording correction). This version includes that correction and the
fixes for all earlier rounds; the one-sentence round-4 correction has not itself been
re-reviewed. Review records are in `../reviews/` (not uploaded to Hugging Face or GitHub). Self-reported
company numbers are reported as the company's claims and have not been independently reproduced.

On 2026-11-26 a second prior-work check found three close reviews the paper had not cited (Gu et
al., ACM TOIS 2026; two Preprints.org reviews of October 2026). The introduction, Table 1,
Sections 2, 5 and 6 and the bibliometric appendix were revised to cite and position against them,
and eight arXiv papers and seven other works were added to the bibliography as out-of-corpus
citations (`data/arxiv_meta/chunk_ae.xml`, the last block of `data/misc_sources.bib`). No count in
the graded corpus changed. These edits have not been reviewed by Codex.

Before submission, the author should:

- fill in the author block and check the "use of generative AI" statement in Section 2.7
  against the venue's policy;
- double-code a sample of the disclosure sheet with a second coder (Section 2.6 says no
  agreement statistic exists yet);
- decide where to host `data/` and add the URL to the data-availability statement.
