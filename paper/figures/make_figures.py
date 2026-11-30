"""Generate every figure of the survey (vector PDF; PNG previews for checking).

usage: python make_figures.py
Charts are drawn with matplotlib; diagrams are HTML/SVG printed to PDF with headless Chrome.
"""
import csv
import json
import subprocess
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

HERE = Path(__file__).parent
DATA = HERE.parent / "data"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
US, CN, INK, MUTED, GRID, ACCENT = "#2a78d6", "#eb6834", "#1f2328", "#6b7480", "#e3e7eb", "#0a6670"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": "#c5ced6", "axes.labelcolor": INK,
    "xtick.color": MUTED, "ytick.color": MUTED, "axes.spines.top": False, "axes.spines.right": False,
    "pdf.fonttype": 42,
})


def save(fig, name):
    fig.savefig(HERE / f"{name}.pdf", bbox_inches="tight")
    fig.savefig(HERE / f"{name}.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


# ------------------------------------------------------------------ MFU dumbbell
def fig_mfu():
    rows = [("RankMixer", "ByteDance, feed ranking", CN, 4.5, 45.0),
            ("OneRec (training)", "Kuaishou, end-to-end generation", CN, 4.6, 23.7),
            ("OneRec (inference)", "Kuaishou, end-to-end generation", CN, 11.2, 28.8),
            ("OneSearch", "Kuaishou, e-commerce search", CN, 3.26, 27.32),
            ("Kunlun", "Meta, ads ranking (B200)", US, 17.0, 37.0)]
    fig, ax = plt.subplots(figsize=(6.4, 2.6))
    for i, (name, sub, col, b, a) in enumerate(rows):
        y = len(rows) - 1 - i
        ax.plot([b, a], [y, y], color="#9aa4ad", lw=1.6, zorder=1)
        ax.scatter([b], [y], s=42, facecolor="white", edgecolor="#9aa4ad", lw=1.6, zorder=2)
        ax.scatter([a], [y], s=48, color=col, zorder=3)
        ax.text(b - 1.0, y, f"{b:g}", ha="right", va="center", fontsize=8, color=MUTED)
        ax.text(a + 1.0, y, f"{a:g}%", ha="left", va="center", fontsize=8.5, color=INK, fontweight="bold")
    ax.set_yticks(range(len(rows)))
    ax.set_yticklabels([f"{r[0]}\n{r[1]}" for r in reversed(rows)], fontsize=8)
    ax.set_xlim(-6, 52)
    ax.set_xticks([0, 10, 20, 30, 40, 50])
    ax.set_xlabel("Model FLOPs utilization (%)")
    ax.xaxis.grid(True, color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    ax.scatter([], [], s=42, facecolor="white", edgecolor="#9aa4ad", label="before (reported baseline)")
    ax.scatter([], [], s=48, color=CN, label="after, Chinese company")
    ax.scatter([], [], s=48, color=US, label="after, US company")
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.22), ncol=4, fontsize=7.5, frameon=False)
    save(fig, "fig_mfu")


# ------------------------------------------------------------------ venue counts
def fig_counts():
    years = ["2024", "2025", "2026"]
    vc = json.load(open(DATA / "venues" / "venue_counts.json", encoding="utf-8"))["totals_by_year"]
    core = [vc[y]["core_recads"] for y in years]
    panels = [("Recommendation and advertising papers", [c["cn"] for c in core], [c["us"] for c in core], 300),
              ("of which generative / LLM / agent", [c["generative"]["cn"] for c in core],
               [c["generative"]["us"] for c in core], 100)]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.4))
    for ax, (title, cn, us, top) in zip(axes, panels):
        xs = range(len(years))
        ax.bar([x - 0.19 for x in xs], cn, 0.36, color=CN, label="Chinese big tech")
        ax.bar([x + 0.19 for x in xs], us, 0.36, color=US, label="US big tech")
        for x, v in zip(xs, cn):
            ax.text(x - 0.19, v + top * 0.015, str(v), ha="center", fontsize=7.5, color=INK)
        for x, v in zip(xs, us):
            ax.text(x + 0.19, v + top * 0.015, str(v), ha="center", fontsize=7.5, color=INK)
        ax.set_xticks(list(xs))
        ax.set_xticklabels(years)
        ax.set_ylim(0, top * 1.08)
        ax.set_title(title, fontsize=8.5, color=INK, loc="left")
        ax.yaxis.grid(True, color=GRID, lw=0.8)
        ax.set_axisbelow(True)
    axes[0].legend(fontsize=7.5, frameon=False, loc="upper left")
    fig.tight_layout()
    save(fig, "fig_counts")


# ------------------------------------------------------------------ evidence: corpus + disclosure
def fig_evidence():
    comp = json.load(open(DATA / "corpus_composition.json", encoding="utf-8"))["by_category_unique"]
    order = [("arXiv preprints", "Papers (arXiv)"), ("Proceedings / other preprint servers", "Proceedings, other preprints"),
             ("Official company sources", "Official blogs and product pages"), ("Earnings & filings", "Earnings calls and filings"),
             ("Venue & award pages", "Venue and award pages"), ("Code, data & indexes", "Code, data, indexes"),
             ("Media & secondary commentary", "Media and practitioner commentary")]
    grade_col = {"Papers (arXiv)": ACCENT, "Proceedings, other preprints": ACCENT,
                 "Official blogs and product pages": "#5f9ea4", "Earnings calls and filings": "#5f9ea4",
                 "Venue and award pages": "#a9c7ca", "Code, data, indexes": "#a9c7ca",
                 "Media and practitioner commentary": "#c9a26b"}
    rows = list(csv.DictReader(open(DATA / "deep_dive_disclosure.csv", encoding="utf-8")))

    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.8, 2.5), gridspec_kw={"width_ratios": [1.15, 1]})
    labels = [lab for _, lab in order]
    vals = [comp.get(k, 0) for k, _ in order]
    a1.barh(range(len(labels))[::-1], vals, color=[grade_col[l] for l in labels])
    for y, v in zip(range(len(labels))[::-1], vals):
        a1.text(v + 3, y, str(v), va="center", fontsize=7.5, color=INK)
    a1.set_yticks(range(len(labels))[::-1])
    a1.set_yticklabels(labels, fontsize=7.5)
    a1.set_xlim(0, 300)
    a1.set_title(f"(a) {sum(vals)} unique sources by type", fontsize=8.5, loc="left", color=INK)
    a1.xaxis.grid(True, color=GRID, lw=0.8)
    a1.set_axisbelow(True)

    cats = [("offline or no A/B", "#d5dbe0"), ("online, neither traffic\nnor duration", "#c9a26b"),
            ("online, one of the two", "#8fb7bb"), ("online, traffic and\nduration", ACCENT)]
    for i, reg in enumerate(["US", "CN"]):
        s = [r for r in rows if r["region"] == reg]
        on = [r for r in s if r["online_result"] == "Y"]
        both = sum(1 for r in on if r["traffic_share"] == "Y" and r["duration"] == "Y")
        none = sum(1 for r in on if r["traffic_share"] == "N" and r["duration"] == "N")
        counts = [len(s) - len(on), none, len(on) - both - none, both]
        left = 0
        for (lab, col), c in zip(cats, counts):
            frac = c / len(s)
            a2.barh(1 - i, frac, left=left, color=col, edgecolor="white", lw=1, label=lab if i == 0 else None)
            if c and frac >= 0.07:
                a2.text(left + frac / 2, 1 - i, str(c), ha="center", va="center", fontsize=7.5, color=INK)
            elif c:
                a2.annotate(str(c), (left + frac / 2, 1 - i + 0.3), ha="center", va="bottom", fontsize=7.5, color=INK)
            left += frac
    a2.set_yticks([1, 0])
    a2.set_yticklabels([f"US (n={sum(1 for r in rows if r['region']=='US')})",
                        f"China (n={sum(1 for r in rows if r['region']=='CN')})"], fontsize=7.5)
    a2.set_xlim(0, 1)
    a2.set_xticks([0, 0.5, 1])
    a2.set_xticklabels(["0%", "50%", "100%"])
    a2.set_title("(b) online-experiment disclosure, 78 deep dives", fontsize=8.5, loc="left", color=INK)
    a2.legend(fontsize=6.6, frameon=False, ncol=2, loc="upper center", bbox_to_anchor=(0.5, -0.18))
    fig.tight_layout()
    save(fig, "fig_evidence")


# ------------------------------------------------------------------ HTML diagrams
CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Arial, Helvetica, sans-serif; color: #1f2328; background: #fff; }
.chip { font-size: 12px; padding: 5px 7px; border-radius: 4px; border: 1px solid #c5ced6; background: #fff; text-align: center; color: #44515c; }
.big { font-weight: 700; color: #1f2328; border-color: #0a6670; background: #e3f1f2; padding: 11px 7px; }
.tok { font-family: Consolas, monospace; font-size: 11px; border-style: dashed; }
.think { border-style: dotted; border-color: #0a6670; color: #0a6670; }
.ghost { opacity: .45; }
.arr { text-align: center; color: #8a949c; font-size: 11px; line-height: 1.1; }
"""


def print_html(name, body, w, h):
    html = (f"<!doctype html><html><head><meta charset='utf-8'><style>@page {{ size: {w}px {h}px; margin: 0; }}"
            f"html,body {{ width: {w}px; height: {h}px; }}{CSS}</style></head><body>{body}</body></html>")
    p = HERE / f"{name}.html"
    p.write_text(html, encoding="utf-8")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=4000",
                    f"--print-to-pdf={HERE / (name + '.pdf')}", p.as_uri()], check=True, capture_output=True, timeout=120)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                    f"--window-size={w},{h}", "--virtual-time-budget=4000", f"--screenshot={HERE / (name + '.png')}",
                    p.as_uri()], check=True, capture_output=True, timeout=120)
    p.unlink()


def fig_evolution():
    stages = [
        ("Starting point: before 2023", "Multi-stage cascade of task-specific models",
         ["<div class='chip'>Multi-channel retrieval</div>", "<div class='arr'>&darr;</div>", "<div class='chip'>Pre-ranking</div>",
          "<div class='arr'>&darr;</div>", "<div class='chip'>Ranking</div>", "<div class='arr'>&darr;</div>", "<div class='chip'>Re-ranking</div>"],
         "One model per stage, objective and surface; DLRM-style, memory-bound, single-digit MFU",
         "DCNv2 &middot; DIN/SIM &middot; TWIN &middot; DHEN", "",
         "Meta Lattice has merged ~100 such models and plans ~200 more"),
        ("Step 1: 2024", "Scale the ranker into a GPU-efficient large model",
         ["<div class='chip ghost'>Retrieval</div>", "<div class='arr'>&darr;</div>", "<div class='chip ghost'>Pre-ranking</div>",
          "<div class='arr'>&darr;</div>", "<div class='chip big'>Large ranking model</div>", "<div class='arr'>&darr;</div>",
          "<div class='chip ghost'>Re-ranking</div>"],
         "The cascade stays; the ranker becomes a Transformer or stacked FM over long behaviour sequences",
         "HSTU &middot; Wukong &middot; LiRank", "TWIN V2 &middot; RankMixer &middot; LONGER",
         "HSTU: 1.5T parameters, +12.4% online, power-law in training compute"),
        ("Step 2: 2025 onward", "Generative models enter the cascade; a few replace it",
         ["<div class='chip'>User behaviour sequence</div>", "<div class='arr'>&darr;</div>", "<div class='chip big'>Generative model</div>",
          "<div class='arr'>&darr;</div>",
          "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:4px'><div class='chip tok'>&lt;a12&gt;</div><div class='chip tok'>&lt;b07&gt;</div><div class='chip tok'>&lt;c33&gt;</div></div>",
          "<div class='arr'>&darr;</div>", "<div class='chip'>Items</div>"],
         "Items become tokens (mostly Semantic-ID strings) decoded autoregressively; reward models and DPO/RL align business goals",
         "In cascade: TIGER (2023) &middot; PLUM &middot; PinRec &middot; merge stages: GenPage (2026)", "Replace: OneRec, OneSearch, GPR &middot; in cascade: MTGR",
         "OneRec: OPEX 10.6% of the cascade's; traffic share stated two ways"),
        ("Step 3: 2025 H2 to 2026", "LLM backbone, post-training and reasoning",
         ["<div class='chip'>Text + SID input</div>", "<div class='arr'>&darr;</div>", "<div class='chip big'>LLM backbone</div>",
          "<div class='arr'>&darr;</div>", "<div class='chip think'>Reasoning tokens (offline or latent)</div>",
          "<div class='arr'>&darr;</div>", "<div class='chip tok'>SID &rarr; items</div>"],
         "Qwen, Gemini or Llama backbones continually pre-trained on behaviour; RL on real user feedback",
         "Netflix GenRec &middot; Meta GR", "RecGPT &middot; OneRec-Think &middot; OneLatent",
         "RecGPT-V3: reasoning-trace tokens cut ~200x by latent intent reasoning"),
    ]
    cols = []
    for when, name, pipe, note, us, cn, metric in stages:
        works = (f"<div style='color:#2a78d6'>{us}</div>" if us else "") + (f"<div style='color:#eb6834'>{cn}</div>" if cn else "")
        if not us and not cn:
            works = f"<div style='color:#44515c'>{us or 'DCNv2 &middot; DIN/SIM &middot; TWIN &middot; DHEN'}</div>"
        cols.append(
            f"<div style='padding:0 14px;border-left:1px solid #dde3e8;display:flex;flex-direction:column;gap:8px'>"
            f"<div style='font-size:11px;color:#74808b;letter-spacing:.04em'>{when}</div>"
            f"<div style='font-size:14px;font-weight:700;height:38px'>{name}</div>"
            f"<div style='background:#f1f4f6;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:2px;height:250px'>{''.join(pipe)}"
            f"<div style='margin-top:auto;font-size:11px;color:#74808b;line-height:1.35'>{note}</div></div>"
            f"<div style='font-family:Consolas,monospace;font-size:11px;line-height:1.55;height:90px'>{works}</div>"
            f"<div style='font-size:11.5px;color:#44515c;border-top:1px dashed #c5ced6;padding-top:6px;line-height:1.4'>{metric}</div></div>")
    body = (f"<div style='display:grid;grid-template-columns:repeat(4,1fr);padding:14px 4px 10px;width:1000px'>{''.join(cols)}</div>"
            "<div style='padding:0 18px;font-size:11px;color:#74808b'><span style='color:#2a78d6'>&#9632;</span> US company "
            "&nbsp;&nbsp;<span style='color:#eb6834'>&#9632;</span> Chinese company</div>")
    body = body.replace("<div style='padding:0 14px;border-left:1px solid #dde3e8;", "<div style='padding:0 14px;border-left:1px solid #dde3e8;", 1)
    print_html("fig_evolution", body, 1000, 488)


TIMELINE = {
    "US": [
        [("2024-02", "HSTU", "Meta: generative recommenders"), ("2024-03", "Wukong", "Meta: scaling law for ads ranking"),
         ("2024-05", "AI Overviews", "Google: generative search summaries"), ("2024-10", "Ads in AI Overviews", "Google: US mobile launch"),
         ("2024-12", "Andromeda", "Meta: GPU ads retrieval")],
        [("2025-03", "AI Mode", "Google: query fan-out"), ("2025-05", "AI Max for Search", "Google: intent-matched ads"),
         ("2025-10", "PLUM", "YouTube: LLM generative retrieval"), ("2025-11", "GEM", "Meta: ads foundation model"),
         ("2025-11", "Rufus on Bedrock", "Amazon: multi-model routing")],
        [("2026-02", "Kunlun", "Meta: unified ranking architecture"), ("2026-03", "Feed LLM retrieval", "LinkedIn: one LLM, many sources"),
         ("2026-03", "Adaptive Ranking", "Meta: ~1T-parameter online ranker"), ("2026-05", "AI Mode >1B MAU", "Google I/O 2026"),
         ("2026-05", "Alexa for Shopping", "Amazon: succeeds Rufus")],
        [("2026-07", "Generative Recommender", "Meta: LLM ad retrieval"), ("2026-08", "GenRec", "Netflix: post-trained LLM ranker"),
         ("2026-09", "Amazon Ads Agent", "Amazon: full-funnel campaigns"), ("2026-10", "PinGER", "Pinterest: generative retrieval"),
         ("2026-10", "Organic GR rollout", "Meta: global, Reels and Feed")],
    ],
    "China": [
        [("2023-11", "BEQUE", "Taobao: LLM query rewriting"), ("2024-03", "NoteLLM", "Xiaohongshu: LLM note embeddings"),
         ("2024-07", "TWIN V2", "Kuaishou: million-length sequences"), ("2024-09", "HLLM", "ByteDance: hierarchical LLM rec"),
         ("2024-11", "KuaiFormer", "Kuaishou: Transformer retrieval")],
        [("2025-02", "OneRec", "Kuaishou: end-to-end generation"), ("2025-05", "MTGR / GenRank", "Meituan, Xiaohongshu"),
         ("2025-07", "RankMixer / RecGPT", "ByteDance, Taobao"), ("2025-07", "Baidu search revamp", "AI content on 64% of pages"),
         ("2025-11", "GPR", "Tencent: Channels ads, full traffic")],
        [("2026-02", "GRAB", "Baidu: generative CTR ranking"), ("2026-02", "TokenMixer-Large", "ByteDance: 7B online ranker"),
         ("2026-05", "Qwen x Taobao", "4B products behind one agent"), ("2026-06", "AgentX", "Kuaishou: R&D agent")],
        [("2026-07", "RecGPT-V3", "Taobao: latent reasoning"), ("2026-07", "Xiaotuan 2.0", "Meituan: ordering agent"),
         ("2026-08", "DREAM / Astar", "Taobao, Lazada: meta-control"), ("2026-09", "OneTrans-V2 / TGR", "ByteDance, Tencent: unify cascade"),
         ("2026-10", "OneLatent", "Kuaishou: latent reasoning")],
    ],
}


def fig_timeline():
    heads = ["Nov 2023 &ndash; 2024", "2025", "2026 H1", "2026 Jul&ndash;Nov"]
    out = ["<div style='display:grid;grid-template-columns:64px repeat(4,1fr);width:1000px;padding:8px'>",
           "<div></div>"] + [f"<div style='font-size:12px;color:#74808b;padding:6px 10px;border-bottom:1px solid #dde3e8'>{h}</div>" for h in heads]
    for reg, col, wash in (("US", "#2a78d6", "#f0f6fd"), ("China", "#eb6834", "#fdf4ef")):
        out.append(f"<div style='font-size:13px;font-weight:700;color:{col};padding:10px 0;border-bottom:1px solid #dde3e8'>{reg}</div>")
        for cell in TIMELINE[reg]:
            evs = "".join(f"<div style='display:grid;grid-template-columns:52px 1fr;gap:4px;font-size:11.5px;line-height:1.3;margin-bottom:6px'>"
                          f"<div style='font-family:Consolas,monospace;font-size:10.5px;color:#74808b'>{t}</div>"
                          f"<div><b>{n}</b><br><span style='color:#44515c'>{k}</span></div></div>" for t, n, k in cell)
            out.append(f"<div style='background:{wash};border-left:1px solid #dde3e8;border-bottom:1px solid #dde3e8;padding:8px 10px'>{evs}</div>")
    out.append("</div>")
    print_html("fig_timeline", "".join(out), 1000, 570)


def fig_agents():
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="580" viewBox="0 0 1000 580" font-family="Arial, Helvetica, sans-serif">',
         '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" fill="#8a949c"/></marker></defs>']

    def box(x, y, w, h, fill="#fff", stroke="#c5ced6", dash=None, rx=8):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}"{d}/>')

    def text(x, y, t, size=12.5, weight="normal", fill="#44515c", anchor="start"):
        s.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{t}</text>')

    def arrow(x1, y1, x2, y2):
        s.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#8a949c" stroke-width="1.5" marker-end="url(#ah)"/>')

    # top: user-entry agents
    box(250, 12, 500, 120)
    text(266, 36, "(1)+(2) User-entry agents: retrieval and ranking become tools", 14, "bold", "#1f2328")
    text(266, 60, "Search: Google AI Mode / Deep Search | Baidu four-agent search | WeChat AI search")
    text(266, 82, "Shopping and local life: Alexa for Shopping | Qwen x Taobao | JD | Meituan Xiaotuan")
    text(266, 112, "AI Mode &gt;1B MAU | Baidu ~70% AI content | Alexa for Shopping 400M+ users", 12, fill="#0a6670")
    arrow(500, 132, 500, 178)
    text(510, 160, "query fan-out, tool calls to catalog and service APIs", 11.5, fill="#74808b")
    # centre: the stack
    box(250, 182, 500, 214, "#f1f4f6", "#dde3e8", rx=10)
    text(266, 206, "Search / ads / recommendation ranking stack", 14, "bold", "#1f2328")
    for i, lab in enumerate(["Retrieval", "Pre-ranking", "Ranking", "Re-ranking"]):
        bx = 268 + i * 118
        box(bx, 222, 96, 34, rx=5)
        text(bx + 48, 244, lab, 12.5, anchor="middle")
        if i < 3:
            arrow(bx + 98, 239, bx + 116, 239)
    box(268, 272, 464, 110, "#e3f1f2", "#0a6670", rx=6)
    text(284, 296, "Re-modelled stack: reasoning inside generative models", 13, "bold", "#0a6670")
    text(284, 320, "Taobao RecGPT | Kuaishou OneRec-Think / OneLatent", 12.5)
    text(284, 342, "Meta Generative Recommender | Netflix GenRec", 12.5)
    text(284, 368, "offline reasoning, latent tokens, strict latency budgets", 11.5, fill="#74808b")
    # left: advertiser agents
    box(8, 182, 220, 214)
    text(22, 206, "(3) Advertiser agents", 13.5, "bold", "#1f2328")
    for j, line in enumerate(["Google Ads Advisor", "Amazon Ads Agent | Ads MCP", "Meta business assistant",
                              "Alimama AI Wanxiang", "Tencent AIM+ | Miaowen", "ByteDance Qianchuan | Kuaishou UAX"]):
        text(22, 232 + j * 22, line, 11.5)

    text(22, 382, "Advantage+ run-rate &gt;$75B", 12, fill="#0a6670")
    arrow(228, 290, 246, 290)
    text(237, 174, "budgets, bids, creatives", 11.5, fill="#74808b", anchor="middle")
    # right: ad units as agents
    box(772, 182, 220, 214)
    text(786, 206, "(4) Ad units become agents", 13.5, "bold", "#1f2328")
    for j, line in enumerate(["Meta Business Agents", "Google Business Agent for Leads", "OpenAI Sponsored Agents",
                              "Microsoft Brand Agents", "Baidu merchant agents"]):
        text(786, 232 + j * 22, line, 12)
    text(786, 382, "Meta: &gt;1M businesses per week", 12, fill="#0a6670")
    arrow(752, 290, 770, 290)
    text(763, 174, "new ad formats", 11.5, fill="#74808b", anchor="middle")
    # bottom: R&D and meta-control
    box(250, 430, 500, 134)
    text(266, 454, "(5) R&amp;D and meta-controller agents", 14, "bold", "#1f2328")
    text(266, 480, "R&amp;D: Meta REA / KernelEvolve | LinkedIn AutoTorch | Kuaishou AgentX")
    text(266, 504, "Meta-control: Taobao DREAM / MetaStrategy | Lazada Astar | Tencent RecSys Factory")
    text(266, 538, "REA ~5x engineering output | DREAM GMV +1.31% | Astar GMV +4.86%", 12, fill="#0a6670")
    arrow(500, 430, 500, 400)
    # agent as recommender
    box(772, 430, 220, 134, dash="5 4", stroke="#8a949c")
    text(786, 454, "(6) Agent as recommender", 13.5, "bold", "#44515c")
    text(786, 480, "Spotify conversational agent", 12)
    text(786, 500, "NetEase Melo | Kuaishou EvoRec", 12)
    text(786, 520, "ByteDance STEPS (Douyin push)", 12)
    text(786, 546, "no main-feed deployment found", 12, fill="#74808b")
    s.append("</svg>")
    print_html("fig_agents", "".join(s), 1000, 580)


if __name__ == "__main__":
    fig_mfu()
    fig_counts()
    fig_evidence()
    fig_evolution()
    fig_timeline()
    fig_agents()
    print("figures written to", HERE)
