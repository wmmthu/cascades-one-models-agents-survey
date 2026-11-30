# Venue bibliometrics (OpenAlex), 2024–2026

Record-level rebuild of the venue counts in Section 7 / Appendix "Bibliometric method".
The original early-November 2026 pull kept only an aggregate table. That table is reproduced
and compared below.

## Files

| file | content |
|---|---|
| `fetch_openalex.py` | pulls every OpenAlex work for the six sources and writes `records.jsonl` and `pull_meta.json` |
| `records.jsonl` | 11,154 records: id, doi, title, venue, venue_part (main/companion), year, publication_year, edition_year, raw_source_name, type, and authors with `raw_affiliation_strings` (plus OpenAlex institution names) |
| `pull_meta.json` | pull date, exact query URLs, per-source OpenAlex counts, API cost |
| `classify.py` | regexes as named constants. Writes `tagged.csv`, `venue_counts.json` and `company_match_strings.csv` |
| `tagged.csv` | one row per record: openalex_id, doi, venue, venue_part, year, title, core_recads, core_broad, generative, gen_terms, agent_terms, cn_bigtech, us_bigtech, cn/us/matched companies |
| `venue_counts.json` | per venue/part/year, yearly totals with percentages, venue totals pooled over 2024–26, per-company counts by year (each core set and its generative subset), cells where US > CN |
| `company_match_strings.csv` | every distinct raw affiliation string that matched a company, for auditing false positives |

## Rerun

```
python fetch_openalex.py            # about 60 requests at 1 req/s; keyless; about $0.006 of the shared OpenAlex budget
python classify.py                  # offline; prints the tables below
```

`--cache DIR` on the fetch script saves the raw API pages so the records can be rebuilt offline.
No API key, no contact e-mail, and a generic User-Agent (`venue-bibliometrics-client/1.0`).
Keyless OpenAlex does not allow cursor paging, so the script pages with `page=N&per-page=200`. For
every source, the unique IDs it retrieved equal the `meta.count` OpenAlex reported. A second,
uncached pull on the same day returned byte-identical records.

**Pull date: 2026-11-23 (UTC 17:21).**

Query: `primary_location.source.id:<SID>,publication_year:2024-2026`. Source IDs:
- KDD S4363608767
- WWW S7407088480
- WSDM S4363608885
- CIKM S4393918199
- SIGIR S4363608773
- RecSys S7407086088

`year` is the conference edition, taken from `raw_source_name`. For KDD, "30th"=2024, "31st"=2025 and "32nd"=2026, and each year has a V.1 and a V.2 volume. WWW is split into main and companion on "Companion" in `raw_source_name`. For every record except two, the edition year equals `publication_year`. The two exceptions (one KDD, one SIGIR) have publication year 2025 and belong to the 2026 edition. A probe of publication years 2023 and 2027 found no 2024–26 editions outside the filter. All record types are counted: 11,145 conference papers, 6 reviews and 3 software papers. These include workshop, tutorial and demo entries.

## Definitions (verbatim from `classify.py`)

Title regexes are case-insensitive and applied to the OpenAlex title.

```
CORE_RECADS      = recommend|advertis|\bads?\b(?![- ]hoc)|\bctr\b|\bcvr\b|click[- ]?through|conversion[- ]rate|bidding|auction|collaborative[- ]filtering|semantic[- ]?id
SEARCH_TERMS     = \bsearch|retriev|(?<!low-)(?<!low )\brank|re-?rank|\bquer(?:y|ies)|relevance
CORE_BROAD       = CORE_RECADS | SEARCH_TERMS
GENERATIVE_TERMS = generative[\s-]+(?:rec|retriev|rank)|semantic[- ]?id|tokeni[sz]|\bm?llm|large language model|foundation model|scaling law
AGENT_TERMS      = \bagent
GENERATIVE       = GENERATIVE_TERMS | AGENT_TERMS     (counted only inside a core set)
```

A record counts for a company when at least one author's raw affiliation string matches that company's regex. Word boundaries are used throughout. Ambiguous names are matched case-sensitively: Meta, Ant, Snap, Apple, JD, Bing and Uber. The full patterns are in `classify.py`.

- **CN:** Alibaba/Ant (Taobao, Tmall, Alimama, Alipay, AliExpress, Aliyun, Lazada, Amap, AutoNavi, Rajax, Ele.me, Cainiao, Fliggy, Youku, Xianyu, DAMO, MYbank, Ant Group/International/Digital/Research/Consumer Finance), ByteDance (Douyin, TikTok, Toutiao, Volcano Engine), Tencent (WeChat, Weixin), Kuaishou (Kwai), Meituan (Dianping), Baidu, JD (Jingdong), Huawei (Noah's Ark), Xiaohongshu (RedNote, XHS), Pinduoduo (PDD, Temu), NetEase, Didi.
- **US:** Google (DeepMind, YouTube), Meta (Facebook, Instagram), Amazon (AWS), Microsoft/LinkedIn (Bing), Apple, Netflix, Pinterest, Snap, Uber, Airbnb, eBay, Walmart, Etsy, Adobe, NVIDIA, Spotify.

The matches were audited in `company_match_strings.csv` and no false positives were found. `\bMeta\b` does not match "Metadata", "Metallurgy" or "MetaLight". `\bAmazon\b` does not match "Amazonas" (Brazil). Pinduoduo, Didi, Uber and Etsy have no core-set papers. Joint labs, such as "Zhejiang University–Ant Group Joint Laboratory" and "Nankai-Baidu Joint Lab", count for the company. Every author has at least one raw affiliation string. Matching on OpenAlex institution names instead would add a single record (Meituan, CIKM 2026).

## New totals (pull 2026-11-23)

Percentages are shares of the core set.

| filter | year | records | core n | with CN | with US | generative n | gen CN | gen US | gen excl. agent n (CN/US) |
|---|---|---|---|---|---|---|---|---|---|
| core_recads | 2024 | 2,889 | 717 | 198 (27.6%) | 99 (13.8%) | 92 | 28 (30.4%) | 22 (23.9%) | 88 (27/22) |
| core_recads | 2025 | 3,585 | 793 | 209 (26.4%) | 110 (13.9%) | 171 | 49 (28.7%) | 34 (19.9%) | 161 (48/31) |
| core_recads | 2026 | 4,680 | 958 | 259 (27.0%) | 134 (14.0%) | 307 | 94 (30.6%) | 63 (20.5%) | 279 (89/51) |
| core_broad | 2024 | 2,889 | 1,055 | 249 (23.6%) | 174 (16.5%) | 153 | 42 (27.5%) | 34 (22.2%) | 146 (39/33) |
| core_broad | 2025 | 3,585 | 1,295 | 286 (22.1%) | 170 (13.1%) | 282 | 72 (25.5%) | 50 (17.7%) | 261 (69/45) |
| core_broad | 2026 | 4,680 | 1,741 | 386 (22.2%) | 220 (12.6%) | 483 | 123 (25.5%) | 81 (16.8%) | 411 (111/65) |

**Venue-year cells where US > CN.**

| filter | cell | US | CN |
|---|---|---|---|
| core_recads | RecSys 2024 | 28 | 26 |
| core_recads | RecSys 2025 | 31 | 15 |
| core_recads | RecSys 2026 | 47 | 29 |
| core_recads | WSDM 2026 | 13 | 11 |
| core_recads | WWW companion 2026 | 7 | 3 |
| core_broad | RecSys 2024 | 32 | 27 |
| core_broad | RecSys 2025 | 35 | 15 |
| core_broad | RecSys 2026 | 62 | 36 |
| core_broad | WSDM 2026 | 18 | 15 |
| core_broad | WWW companion 2026 | 10 | 9 |

- RecSys 2024 flips because Spotify, which is headquartered in Sweden, is on the US list. Without Spotify, RecSys 2024 under core_recads is US 25 against CN 26.
- Pooled over 2024–26, RecSys is the only venue with US > CN: 106 vs 70 under core_recads and 129 vs 78 under core_broad.
- In the old table, WSDM 2026 (13 vs 11) and WWW companion 2026 (7 vs 3) also had US > CN, and RecSys 2024 had CN > US (27 vs 26).

**Per-company counts (core_recads, 2024/2025/2026).**

| company | counts | generative subset |
|---|---|---|
| Alibaba/Ant | 51/47/76 | 6/10/27 |
| Kuaishou | 38/44/61 | 2/7/19 |
| Huawei | 38/35/24 | 9/12/11 |
| Tencent | 32/27/26 | |
| Meituan | 18/17/19 | |
| ByteDance | 4/17/24 | |
| JD | 6/10/13 | |
| Baidu | 9/8/6 | |
| Xiaohongshu | 3/3/8 | |
| NetEase | 2/4/5 | |
| Google | 27/22/24 | 9/6/9 |
| Meta | 16/17/38 | 2/6/19 |
| Amazon | 25/18/18 | |
| Microsoft/LinkedIn | 15/20/17 | |
| Snap | 2/10/14 | 0/2/10 |
| Spotify | 6/8/11 | |
| Pinterest | 2/5/3 | |
| Netflix | 4/4/2 | |

Counts for the broad filter and for every venue-year cell are in `venue_counts.json`.

## Comparison with the old aggregate table (core_recads, 2024/2025/2026)

| venue | records old → new | core n old → new | CN old → new | US old → new | gen n (CN/US) old | new, excl. agent | new, incl. agent |
|---|---|---|---|---|---|---|---|
| KDD | 642/844/1475 → 636/837/1473 | 88/111/164 → 87/111/164 | 37/45/75 → 36/45/72 | 17/17/21 → 17/18/24 | 8(1/4) / 15(5/2) / 57(23/11) | 8(1/4) / 15(5/2) / 58(22/14) | 9(1/4) / 15(5/2) / 61(25/14) |
| WWW main | 432/447/723 → 428/442/723 | 83/79/112 → 83/79/112 | 25/23/35 → 25/23/32 | 10/13/9 → 10/13/9 | 5(2/1) / 13(7/3) / 30(11/4) | 5(2/1) / 13(7/3) / 29(10/4) | 6(3/1) / 13(7/3) / 32(11/5) |
| WWW comp. | 354/532/237 → 352/531/232 | 66/86/25 → 66/85/25 | 28/34/3 → 27/33/3 | 11/16/7 → 12/13/7 | 11(5/2) / 24(8/2) / 9(0/3) | 11(5/2) / 24(8/2) / 9(0/3) | 11(5/2) / 28(8/2) / 10(0/4) |
| SIGIR | 389/540/685 → 389/537/684 | 123/141/182 → 120/140/181 | 27/44/55 → 26/41/54 | 11/15/21 → 11/14/20 | 16(3/2) / 32(10/3) / 60(19/7) | 14(3/2) / 32(9/3) / 61(18/7) | 16(3/2) / 35(9/5) / 64(18/9) |
| RecSys | 217/239/284 → same | 189/185/217 → 188/186/216 | 27/15/30 → 26/15/29 | 26/27/43 → 28/31/47 | 30(8/7) / 36(5/8) / 46(10/13) | 30(7/8) / 36(5/12) / 45(9/12) | 30(7/8) / 38(5/13) / 59(10/18) |
| CIKM | 697/852/1073 → 695/850/1070 | 120/148/205 → 118/147/206 | 46/42/60 → 42/41/58 | 14/13/14 → 12/14/14 | 15(8/2) / 36(12/6) / 62(25/7) | 15(8/2) / 35(12/6) / 64(25/7) | 15(8/2) / 36(13/6) / 67(25/8) |
| WSDM | 175/150/216 → 172/149/214 | 55/45/54 → 55/45/54 | 16/12/11 → 16/11/11 | 11/7/13 → 9/7/13 | 5(1/3) / 6(2/3) / 13(5/4) | 5(1/3) / 6(2/3) / 13(5/4) | 5(1/3) / 6(2/3) / 14(5/5) |

Totals by year:

| | old | new |
|---|---|---|
| records | 11,203 | 11,154 |
| core n | 724/795/959 | 717/793/958 |
| CN | 206/215/269 | 198/209/259 |
| US | 100/108/128 | 99/110/134 |
| generative n | 90/162/277 | 92/171/307 with agent terms; 88/161/279 without |

The differences come from four sources.

1. **Index updates.** OpenAlex now returns 49 fewer records, between 0 and 7 fewer per venue-year. This is consistent with records being merged or removed since early November. RecSys and SIGIR 2024 are unchanged.
2. **Topic regex.**
   - The old narrow filter reproduces almost exactly with `\bads?\b` and without the "ad hoc" exclusion: 719/795/958 against the old 724/795/959. The remaining gap matches the dropped records.
   - `(?![- ]hoc)` removes 5 "ad hoc retrieval" false positives. The paper's description of the core filter (ranking, retrieval, search, query, relevance) is `core_broad`, not the filter behind the old table.
   - The old generative subset reproduces without agent terms: 88/161/275 against the old 90/162/277 (with `\bllms?\b`).
   - The paper's text says "or agent terms". Adding `\bagent` brings the subset to 92/171/307. Most of the additions are LLM-agent recommenders; a few are not ("strategic agents", "bidding agents", "online travel agent").
3. **Company lists.**
   - Per-company counts match the old ones to within ±2.
   - The old group totals cannot be rebuilt from the listed companies. The old lists ended in "等" (etc.) and included firms not named in the notes.
   - On the CN side, adding OPPO and Shopee gives 204/216/268. These two firms are not in the current CN list.
   - On the US side, the old list seems to have excluded Spotify and included firms such as Salesforce. Removing Spotify and adding Salesforce gives 98/107/124.
   - Both checks were diagnostic only and are not used in the released counts.
4. **Old broad variant.** Only KDD and RecSys shares were reported. The new broad shares are close:
   - KDD CN 39.0/36.4/34.9% (old 38.2/36.0/35.6) and US 21.1/15.8/11.2% (old 22.1/16.7/10.3).
   - RecSys CN 13.7/7.7/14.5% (old 14.5/7.4/15.0) and US 16.2/17.9/24.9% (old 15.5/17.2/22.8).
   - The old broad regex is lost. The new one uses `\bsearch` (not matching "research") and excludes "low-rank".

## Known gaps

- **SIGIR 2024 is under-indexed.** It has 389 records, well below the number published.
- **WWW 2026 companion is incomplete.** It has 232 records against 531 in 2025, and 5 records fewer than in early November.
- **CIKM 2026** already has 1,070 records under the 35th-edition volume.
- **Track separation.** Workshop, tutorial and demo records are included. KDD ADS cannot be separated from the research track, and the WWW industry track cannot be split out of the main volume.
- **Title-only classification.** It misses papers whose titles lack the keywords. It also admits papers that are not about search, ads or recommendation.
  - Among `core_broad` titles that are not in `core_recads`, about 230 are retrieval-augmented generation and about 125 match only "query" (many are database or graph queries). About 10 are "architecture search".
  - In `core_recads`, the "auction" term admits mechanism-design papers.
- **Excluded companies.** OPPO, Xiaomi, Lenovo, iFLYTEK, Bilibili, Ping An and Shopee are not on the CN list. Salesforce, IBM, Intel and similar firms are not on the US list.
- **Company basis.** Companies are counted by company, not by location: Huawei Ireland counts as CN and Amazon Shanghai counts as US.
- **Raw affiliations are verbatim OpenAlex data.** A few strings contain an e-mail address.
