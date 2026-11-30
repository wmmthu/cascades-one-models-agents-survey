// Build the survey talk deck (Cascades, One-Models and Agents) in the visual style of the
// KDD 2026 GenRec tutorial slides: white canvas, blue title with a blue block and orange bar,
// navy body text, red emphasis, orange pills, beige numbered cards, navy table headers.
//
// usage (pptxgenjs, react, react-dom, react-icons and sharp must be resolvable via NODE_PATH):
//   NODE_PATH=<node_modules> node build_deck.js <out.pptx> <paper_dir> <apply_theme.js>
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");

const [OUT, PAPER, APPLY_THEME] = process.argv.slice(2);
const FIG = (f) => path.join(PAPER, "figures", f);

const THEME = {
  name: "Survey Talk",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F497D", lt1: "FFFFFF", dk2: "2F5597", lt2: "FBF3EC",
    accent1: "4472C4", accent2: "ED7D31", accent3: "E3262B", accent4: "A5A5A5",
    accent5: "1F4E79", accent6: "70AD47", hlink: "0563C1", folHlink: "954F72",
  },
};
// hex copies for options that only take hex (charts, a few tints)
const HX = { body: "1F497D", title: "2F5597", blue: "4472C4", orange: "ED7D31", red: "E3262B", navy: "1F4E79",
  gray: "7F7F7F", grid: "D9D9D9", rowAlt: "F2F5FA", cardLine: "F1DCCB", ruleBlue: "B4C7E7", lightBlue: "DEEBF7" };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in, the 960 x 540 pt canvas of the reference deck
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Cascades, One-Models and Agents";
pres.subject = "Survey talk: industrial search, advertising and recommendation in the LLM era (2023-2026)";
pres.author = "Anonymous author(s)";
const C = pres.SchemeColor;
const S = pres.shapes;
const W = 13.333;

// ------------------------------------------------------------------ layouts
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: "FFFFFF" },
  margin: [0.5, 0.5, 0.6, 0.5],
  objects: [
    { rect: { x: 0, y: 0.16, w: 0.2, h: 0.66, fill: { color: C.accent1 } } },
    { rect: { x: 0.27, y: 0.2, w: 0.055, h: 0.58, fill: { color: C.accent2 } } },
    { rect: { x: 13.2, y: 0.2, w: 0.055, h: 0.58, fill: { color: C.accent2 } } },
    { line: { x: 0.42, y: 0.92, w: 12.78, h: 0, line: { color: HX.ruleBlue, width: 0.75 } } },
    { text: { text: "Cascades, One-Models and Agents", options: { x: 9.9, y: 0.2, w: 3.2, h: 0.32, fontSize: 12, bold: true, color: C.text2, align: "right", margin: 0 } } },
    { text: { text: "Industrial search · ads · rec, 2023–2026", options: { x: 9.9, y: 0.5, w: 3.2, h: 0.28, fontSize: 10.5, color: C.accent2, align: "right", margin: 0 } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.42, y: 0.12, w: 9.4, h: 0.76, fontSize: 30, bold: true, color: C.text2, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "source", type: "body", x: 0.42, y: 7.02, w: 11.6, h: 0.3, fontSize: 9.5, italic: true, color: HX.gray, valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.45, y: 7.02, w: 0.6, h: 0.3, fontFace: "Calibri", fontSize: 10, color: "898989", align: "right" },
});
pres.defineSlideMaster({
  title: "TITLE",
  background: { color: "FFFFFF" },
  objects: [
    { rect: { x: 0, y: 0.5, w: 0.2, h: 0.66, fill: { color: C.accent1 } } },
    { rect: { x: 0.27, y: 0.54, w: 0.055, h: 0.58, fill: { color: C.accent2 } } },
    { rect: { x: 13.2, y: 0.54, w: 0.055, h: 0.58, fill: { color: C.accent2 } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 1.45, w: 11.53, h: 0.95, fontSize: 42, bold: true, color: C.text2, align: "center", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 1.4, y: 2.42, w: 10.53, h: 0.95, fontSize: 22, color: C.text1, align: "center", valign: "top", margin: 0 }, text: "" } },
  ],
});

// ------------------------------------------------------------------ helpers
const ICONS = {};
async function icon(name) {
  if (!ICONS[name]) {
    const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#FFFFFF", size: 256 }));
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    ICONS[name] = "image/png;base64," + png.toString("base64");
  }
  return ICONS[name];
}

// "**bold**" and "!!red!!" markup -> pptxgenjs runs
function runs(str, o = {}) {
  return String(str).split(/(\*\*[^*]+\*\*|!![^!]+!!)/g).filter((s) => s).map((p) => {
    if (p.startsWith("**")) return { text: p.slice(2, -2), options: { ...o, bold: true } };
    if (p.startsWith("!!")) return { text: p.slice(2, -2), options: { ...o, color: C.accent3, bold: true } };
    return { text: p, options: { ...o } };
  });
}

// items: string | {t, lvl, nb}; nb = no bullet
function para(items, { fontSize = 16, color = C.text1, after = 6, align } = {}) {
  const out = [];
  items.forEach((it, i) => {
    const item = typeof it === "string" ? { t: it } : it;
    const lvl = item.lvl || 0;
    const fs = item.size || (lvl ? fontSize - 1 : fontSize);
    const charOpts = { fontSize: fs, color: item.color || color };
    const paraOpts = { paraSpaceAfter: item.after ?? after };
    if (align) paraOpts.align = align;
    if (!item.nb) { paraOpts.bullet = { indent: lvl ? 14 : 16 }; paraOpts.indentLevel = lvl; }
    const r = runs(item.t, charOpts);
    Object.assign(r[0].options, paraOpts);
    if (i < items.length - 1) r[r.length - 1].options.breakLine = true;
    out.push(...r);
  });
  return out;
}
function text(slide, items, box, style = {}) {
  slide.addText(para(items, style), { isTextBox: true, valign: "top", margin: [2, 4, 2, 4], fit: "none", ...box });
}
function line(slide, str, box, o = {}) {
  slide.addText(runs(str, { fontSize: o.fontSize || 16, color: o.color || C.text1, bold: !!o.bold, italic: !!o.italic }),
    { isTextBox: true, margin: 0, valign: o.valign || "middle", align: o.align || "left", ...box });
}
function title(slide, t) { slide.addText(t, { placeholder: "title" }); }
function source(slide, t) { slide.addText(t, { placeholder: "source" }); }
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(S.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r ?? 0.14,
    fill: { color: o.fill || C.background2 }, line: Object.assign({ color: o.line || HX.cardLine, width: o.lw ?? 0.75 }, o.dash ? { dashType: o.dash } : {}) });
}
function circleNum(slide, x, y, d, n, color = C.accent3, fontSize = 18) {
  slide.addText(String(n), { shape: S.OVAL, x, y, w: d, h: d, fill: { color }, line: { color, width: 0 },
    color: C.background1, fontSize, bold: true, align: "center", valign: "middle", margin: 0 });
}
function pill(slide, x, y, w, h, t, color = C.accent2, fontSize = 13) {
  slide.addText(t, { shape: S.ROUNDED_RECTANGLE, rectRadius: 0.06, x, y, w, h, fill: { color }, line: { color, width: 0 },
    color: C.background1, bold: true, fontSize, align: "center", valign: "middle", margin: 0 });
}
async function iconCircle(slide, name, x, y, d, color = C.accent1) {
  slide.addShape(S.OVAL, { x, y, w: d, h: d, fill: { color }, line: { color, width: 0 } });
  slide.addImage({ data: await icon(name), x: x + d * 0.24, y: y + d * 0.24, w: d * 0.52, h: d * 0.52 });
}
function bigStat(slide, num, label, x, y, w, o = {}) {
  line(slide, num, { x, y, w, h: o.nh || 0.7 }, { fontSize: o.size || 34, bold: true, color: o.color || C.accent2, align: o.align || "left" });
  if (label) text(slide, [{ t: label, nb: true }], { x, y: y + (o.nh || 0.7), w, h: o.lh || 0.9 }, { fontSize: o.lsize || 14, after: 0, align: o.align });
}
function table(slide, header, rows, o) {
  const fsz = o.fontSize || 13;
  const head = header.map((h) => ({ text: h, options: { bold: true, color: C.background1, fill: { color: C.accent5 }, align: "center", valign: "middle", fontSize: fsz } }));
  const body = rows.map((r, i) => r.map((c, j) => {
    const fill = { color: (o.highlight === i) ? "FCE4D6" : (i % 2 ? HX.rowAlt : "FFFFFF") };
    const align = (o.align && o.align[j]) || "left";
    const base = { fontSize: fsz, color: C.text1, bold: j === 0 && o.firstBold !== false };
    return { text: runs(c === "" ? " " : c, base), options: { fill, align, valign: "middle" } };
  }));
  slide.addTable([head, ...body], { x: o.x, y: o.y, w: o.w, colW: o.colW, rowH: o.rowH, fontFace: "Calibri", fontSize: fsz,
    border: { type: "solid", pt: 1, color: "FFFFFF" }, margin: [2, 5, 2, 5], autoPage: false });
}
const CHART = { // shared chart styling, identical on every chart
  catAxisLabelColor: HX.body, valAxisLabelColor: HX.gray, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontFace: "+mn-lt", dataLabelFontSize: 12, dataLabelColor: HX.body,
  legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: HX.body, titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: HX.title,
  valGridLine: { color: "E7E6E6", size: 0.75 }, catGridLine: { style: "none" }, catAxisLineShow: true, catAxisLineColor: "BFBFBF",
  valAxisLineShow: false,
};

// ------------------------------------------------------------------ outline / section dividers
const SECTIONS = [
  { name: "Why this survey", sec: "1 Introduction" },
  { name: "Corpus and evidence grades", sec: "2 Corpus and grades",
    part: ["515 sources from two research rounds", "Four evidence grades, E1 to E4", "How 253 papers and 78 systems were read", "Threats to validity"] },
  { name: "Three steps and seven paradigms", sec: "3 Steps and paradigms",
    part: ["Step 1 scale the ranker → Step 2 generative models in (and replacing) the cascade → Step 3 LLM backbones and reasoning", "Seven paradigms, P1 to P7", "Two cross-cutting findings"] },
  { name: "Company lineages", sec: "4 Company lineages",
    part: ["9 US and 11 Chinese company groups", "What each one bet on", "The numbers each one reports"] },
  { name: "Deployment ledger and claims audit", sec: "5 Ledger and audit",
    part: ["Reported gains, MFU, cost and traffic side by side", "Disclosure of online experiments in 78 systems", "20 reporting issues and a reporting checklist"] },
  { name: "Where agents attach to the stack", sec: "6 Agents",
    part: ["Six layers, from search agents to R&D agents", "Who discloses what", "Reach versus measured effect"] },
  { name: "The US–China ecosystem", sec: "7 US–China ecosystem",
    part: ["Publication volume at six venues", "Awards and agenda-setting", "Four differences and one absence"] },
  { name: "Open problems and conclusion", sec: "8 Open problems",
    part: ["Six open problems", "What the evidence supports", "Q & A"] },
];
function outline(hi, sectionTitle) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle });
  title(s, "Outline");
  SECTIONS.forEach((sec, i) => {
    const y = 1.25 + i * 0.68;
    const on = i === hi;
    if (on) card(s, 0.62, y - 0.06, 6.75, 0.6, { r: 0.1 });
    circleNum(s, 0.8, y, 0.48, i + 1, on ? C.accent3 : (hi < 0 ? C.accent1 : "A6B8D8"), 17);
    line(s, sec.name, { x: 1.5, y, w: 5.8, h: 0.48 }, { fontSize: 21, bold: on, color: on ? C.accent3 : (hi < 0 || i > hi ? C.text1 : "8497B0") });
  });
  card(s, 7.75, 1.2, 5.05, 5.45, { fill: "FFFFFF", line: HX.ruleBlue, r: 0.08 });
  if (hi < 0) {
    line(s, "Scope", { x: 8.05, y: 1.4, w: 4.5, h: 0.45 }, { fontSize: 20, bold: true, color: C.accent2 });
    text(s, [
      "**Search**: web, e-commerce, in-app and AI search",
      "**Advertising**: ad retrieval and ranking, bidding, auctions, creatives, advertiser tools",
      "**Recommendation**: feeds, short video, e-commerce, local services, music and video",
      "**Window**: Nov 2023 – 3 Nov 2026",
      "**20 company groups**: 9 US, 11 Chinese",
    ], { x: 8.05, y: 1.95, w: 4.55, h: 4.5 }, { fontSize: 16, after: 10 });
  } else {
    line(s, "In this part", { x: 8.05, y: 1.4, w: 4.5, h: 0.45 }, { fontSize: 20, bold: true, color: C.accent2 });
    text(s, SECTIONS[hi].part, { x: 8.05, y: 1.95, w: 4.55, h: 4.5 }, { fontSize: 17, after: 12 });
  }
  return s;
}

// ------------------------------------------------------------------ slides
async function build() {
  // ===== title =====
  pres.addSection({ title: "Title" });
  let s = pres.addSlide({ masterName: "TITLE", sectionTitle: "Title" });
  s.addText("Cascades, One-Models and Agents", { placeholder: "title" });
  s.addText("An Evidence-Graded Review of Industrial Search, Advertising and Recommendation in the LLM Era (2023–2026)", { placeholder: "subtitle" });
  const stats = [["515", "sources, each with an evidence grade"], ["253", "company papers read in full"],
    ["78", "systems deep-read and coded"], ["20", "company groups, US and China"]];
  stats.forEach(([n, l], i) => {
    const x = 0.94 + i * 2.95;
    card(s, x, 3.75, 2.6, 1.55, { r: 0.12 });
    line(s, n, { x, y: 3.85, w: 2.6, h: 0.7 }, { fontSize: 36, bold: true, color: C.accent2, align: "center" });
    line(s, l, { x: x + 0.15, y: 4.55, w: 2.3, h: 0.6 }, { fontSize: 14, align: "center", valign: "top" });
  });
  line(s, "Anonymous author(s)", { x: 1, y: 5.75, w: 11.33, h: 0.4 }, { fontSize: 18, bold: true, align: "center" });
  line(s, "Evidence cutoff 3 November 2026 · venue records pulled 23 November 2026", { x: 1, y: 6.15, w: 11.33, h: 0.35 }, { fontSize: 14, color: HX.gray, align: "center" });

  // ===== outline =====
  pres.addSection({ title: SECTIONS[0].sec });
  outline(-1, SECTIONS[0].sec);

  // ===== 1. introduction =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[0].sec });
  title(s, "Three years that rebuilt the recipe");
  line(s, "For a decade the recipe changed slowly", { x: 0.55, y: 1.15, w: 5.4, h: 0.45 }, { fontSize: 20, bold: true });
  ["Retrieval", "Pre-ranking", "Ranking", "Re-ranking"].forEach((st, i) => {
    const w = 3.6 - i * 0.45, x = 0.55 + (3.6 - w) / 2 + 0.6;
    s.addText(st, { shape: S.ROUNDED_RECTANGLE, rectRadius: 0.06, x, y: 1.8 + i * 0.68, w, h: 0.48,
      fill: { color: i === 2 ? HX.lightBlue : "FFFFFF" }, line: { color: C.text1, width: 1 }, fontSize: 15, color: C.text1, align: "center", valign: "middle", margin: 0 });
    if (i < 3) line(s, "↓", { x: 2.65, y: 2.28 + i * 0.68, w: 0.6, h: 0.2 }, { fontSize: 12, color: HX.orange, align: "center" });
  });
  text(s, ["A multi-stage cascade of embedding-heavy DLRMs: !!one model per stage, objective and surface!!",
    "Between Nov 2023 and Nov 2026 it changed faster than at any time since deep learning entered the field"],
  { x: 0.55, y: 4.65, w: 5.5, h: 1.6 }, { fontSize: 15, after: 8 });
  const intro = [["+12.4%", "Meta HSTU: a 1.5T-parameter sequential transducer lifts online metrics; power law in compute (2024)"],
    ["10.6%", "Kuaishou OneRec: operating cost of one generative model relative to the cascade it serves (2025)"],
    ["1 model", "Tencent GPR replaces the whole cascade of WeChat Channels ads (Nov 2025)"],
    [">1B", "monthly users of Google AI Mode, announced at I/O 2026"]];
  intro.forEach(([n, l], i) => {
    const x = 6.35 + (i % 2) * 3.3, y = 1.15 + Math.floor(i / 2) * 2.5;
    card(s, x, y, 3.1, 2.3);
    bigStat(s, n, l, x + 0.2, y + 0.15, 2.7, { size: 34, nh: 0.7, lh: 1.35 });
  });
  card(s, 0.55, 6.22, 12.25, 0.62, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "By 2026 LLM agents !!create campaigns for advertisers!!, !!answer shoppers!!, and !!propose and test changes to the recommender itself!!.",
    { x: 0.75, y: 6.22, w: 11.9, h: 0.62 }, { fontSize: 16 });
  source(s, "Sources: arXiv 2402.17152 (HSTU), 2506.13695 (OneRec), 2511.10138 (GPR); Google I/O 2026. All figures company-reported.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[0].sec });
  title(s, "Three gaps in existing reviews");
  line(s, "Existing reviews leave three structural gaps:", { x: 0.55, y: 1.1, w: 12, h: 0.45 }, { fontSize: 20, bold: true });
  const gaps = [
    ["One domain at a time", "FaLayerGroup", [
      "Search, ads and rec share infrastructure, models and teams, yet the LLM-era shift is reviewed per domain",
      "Gu et al. (TOIS 2026) span all three, stage by stage since 2000; LLM-era systems are one emerging category",
      "Generative-rec surveys treat search and ads as application scenarios"]],
    ["Claims repeated without grading", "FaBalanceScale", [
      "Online numbers are self-reported, on !!undisclosed traffic and durations!!, against unclear baselines",
      "The most detailed survey tabulates ~25 systems but neither grades sources nor cross-checks figures",
      "Two Oct 2026 preprints examine evidence, each within one topic"]],
    ["Agents as academic recommenders", "FaRobot", [
      "Agent surveys focus on agents that recommend, converse or simulate users",
      "In production, agents !!plan campaigns, become ad units, call search and run experiments!! on the ranking stack",
      "No review places these roles on one map"]],
  ];
  for (let i = 0; i < 3; i++) {
    const [t, ic, b] = gaps[i];
    const x = 0.55 + i * 4.17, y = 1.72, w = 3.9;
    card(s, x, y, w, 5.05);
    circleNum(s, x + 0.22, y + 0.22, 0.58, i + 1);
    line(s, t, { x: x + 0.95, y: y + 0.15, w: w - 1.1, h: 0.75 }, { fontSize: 20, bold: true, color: C.accent3 });
    await iconCircle(s, ic, x + w / 2 - 0.4, y + 1.0, 0.8, C.accent1);
    text(s, b, { x: x + 0.15, y: y + 1.95, w: w - 0.3, h: 3.0 }, { fontSize: 14, after: 7 });
  }
  source(s, "Gu, Zou and Li, ACM TOIS 2026; Liang and Zhang 2025 (Preprints.org 202512.0741); Han and Lyu 2026 (202610.2135); Yang and Shi 2026 (202610.2336).");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[0].sec });
  title(s, "How this survey differs from the closest reviews");
  const ck = "✓", pa = "○";
  table(s, ["Review", "Period", "Rec", "Search", "Ads", "Agents", "Lineages", "Grading"], [
    ["Liang & Zhang, industrial GR", "to 2025-11", ck, pa, pa, "", pa, ""],
    ["Tri-Decoupled GR", "to 2025-11", ck, pa, pa, pa, pa, ""],
    ["Data, model, task GR", "to 2026-05", ck, pa, "", pa, "", ""],
    ["Modular SID survey", "to 2026-05", ck, "", "", "", "", ""],
    ["Foundation-model RS", "to 2025-04", ck, "", "", ck, "", ""],
    ["Agentic RS roadmap", "to 2026-03", ck, "", "", ck, "", ""],
    ["Real-world RS", "2020–2024", ck, "", "", "", "", ""],
    ["Auto-bidding and auctions", "to 2024-08", "", "", ck, "", "", ""],
    ["Industrial deep learning-to-rank (TOIS)", "2000–2026", ck, ck, ck, "", "", ""],
    ["Model and framework GR", "to 2025", ck, "", "", "", pa, ""],
    ["Reasoning in industrial RS", "to 2026-10", ck, pa, "", "", pa, ck],
    ["Self-evolving RS, with audit", "to 2026-10", ck, pa, pa, ck, "", ck],
    ["**This survey**", "**2023-11 to 2026-11**", ck, ck, ck, ck, ck, ck],
  ], { x: 0.55, y: 1.12, w: 12.25, colW: [4.0, 2.05, 1.0, 1.0, 1.0, 1.05, 1.1, 1.05], rowH: 0.37, fontSize: 13,
    align: ["left", "center", "center", "center", "center", "center", "center", "center"], highlight: 12 });
  line(s, "✓ central topic   ○ partial (a section, recurring examples or an outlook)   blank: absent.   Grading = grading sources, checking figures for consistency, or auditing how results are reported; the two Oct 2026 reviews do this within one topic each.",
    { x: 0.55, y: 6.32, w: 12.25, h: 0.6 }, { fontSize: 12, color: HX.gray, valign: "top" });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[0].sec });
  title(s, "Five contributions");
  const contrib = [
    ["An evidence-graded corpus", "515 sources graded E1–E4; 253 company papers read in full; 78 systems deep-read; attribution checked against author lists", "FaDatabase"],
    ["A short taxonomy aligned with existing surveys", "Three overlapping steps and seven paradigms spanning search, ads and recommendation; lineages of 20 company groups", "FaProjectDiagram"],
    ["A deployment ledger and claims audit", "Online gains, MFU, operating cost and traffic share; disclosure coding of all 78 deep-read systems; !!20 reporting issues!! traced to their sources", "FaClipboardCheck"],
    ["A six-layer map of where agents attach", "Search, shopping, advertiser, ad-unit, R&D and meta-controller agents, and the agent as recommender", "FaRobot"],
    ["A US–China ecosystem analysis", "11,154 venue records from six conferences, awards, disclosure styles, base models and agent entry points", "FaGlobeAsia"],
  ];
  for (let i = 0; i < 5; i++) {
    const [t, b, ic] = contrib[i];
    const y = 1.18 + i * 1.1;
    card(s, 0.55, y, 12.25, 0.95, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
    circleNum(s, 0.75, y + 0.2, 0.55, i + 1, C.accent1, 18);
    line(s, t, { x: 1.5, y, w: 4.3, h: 0.95 }, { fontSize: 18, bold: true });
    line(s, b, { x: 5.9, y, w: 6.0, h: 0.95 }, { fontSize: 15 });
    await iconCircle(s, ic, 12.05, y + 0.2, 0.55, C.accent2);
  }

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[0].sec });
  title(s, "Four headline results");
  const res = [
    ["FaChartLine", "Cost moves far more than engagement", "−75 to −89%", "operating cost",
      "Deployed generative feed models report stay-time gains of !!0.16–1.24%!! (0.01–0.06% for pure generation); MFU rose 2–10×; transaction metrics move ~1–27%"],
    ["FaClipboardCheck", "Online claims are thinly disclosed", "19 / 61", "state traffic and duration",
      "61 of 78 deep-read systems report an online result, but only 19 state both traffic share and duration; we document !!20 reporting issues!!"],
    ["FaRobot", "Measured agent effects come from the supply side", "6 layers", "where agents attach",
      "Consumer agents reach the most users but rarely disclose conversion; most measured, self-reported effects come from !!advertiser, R&D and feed-controller agents!!"],
    ["FaGlobeAsia", "China publishes more; the US wins top industry awards", "≈ 2×", "Chinese vs US rec/ads papers",
      "At six venues (1.4–1.8× with search papers); US companies won KDD's applied-data-science best paper in each year 2024–2026"],
  ];
  for (let i = 0; i < 4; i++) {
    const [ic, h, n, nl, b] = res[i];
    const x = 0.55 + (i % 2) * 6.25, y = 1.15 + Math.floor(i / 2) * 2.85, w = 6.0;
    card(s, x, y, w, 2.65);
    await iconCircle(s, ic, x + 0.22, y + 0.22, 0.62, C.accent1);
    line(s, h, { x: x + 1.0, y: y + 0.2, w: w - 1.15, h: 0.65 }, { fontSize: 19, bold: true, color: C.accent3 });
    line(s, n, { x: x + 0.22, y: y + 1.0, w: 2.1, h: 0.6 }, { fontSize: 28, bold: true, color: C.accent2 });
    line(s, nl, { x: x + 0.22, y: y + 1.6, w: 2.1, h: 0.5 }, { fontSize: 12, color: HX.gray, valign: "top" });
    text(s, [{ t: b, nb: true }], { x: x + 2.45, y: y + 0.98, w: w - 2.6, h: 1.55 }, { fontSize: 14, after: 0 });
  }
  source(s, "All figures company-reported; see Sections 5–7 of the survey for the sources and caveats.");

  // ===== 2. corpus =====
  pres.addSection({ title: SECTIONS[1].sec });
  outline(1, SECTIONS[1].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[1].sec });
  title(s, "Corpus: 515 sources, each with an evidence grade");
  s.addChart(pres.charts.BAR, [{ name: "Unique sources", labels: ["E1 papers", "E2 official", "E3 venue / code", "E4 media"], values: [263, 90, 28, 134] }], {
    x: 0.55, y: 1.15, w: 5.7, h: 4.9, barDir: "bar", chartColors: [HX.blue], showValue: true, dataLabelPosition: "outEnd",
    showTitle: true, title: "Unique sources by grade (n = 515; 737 citations)", showLegend: false, catAxisOrientation: "maxMin",
    valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 60, ...{ ...CHART, valGridLine: { style: "none" } } });
  const grades = [["E1", "Papers and technical reports (arXiv, proceedings, other preprint servers), mostly company-authored"],
    ["E2", "Official non-paper sources: engineering blogs, product pages, press releases, earnings calls, filings"],
    ["E3", "Venue programmes and award pages, code repositories, bibliographic indexes"],
    ["E4", "Media reports, broker notes, practitioner blogs, community discussions"]];
  grades.forEach(([g, d], i) => {
    const y = 1.2 + i * 0.95;
    pill(s, 6.65, y + 0.12, 0.75, 0.5, g, i === 3 ? C.accent4 : C.accent2, 16);
    line(s, d, { x: 7.6, y, w: 5.2, h: 0.75 }, { fontSize: 15 });
  });
  card(s, 6.65, 5.1, 6.15, 1.65, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.1 });
  text(s, ["A grade describes the !!source!!, not the truth of a claim",
    "E1 and E2 numbers are reported as the company's own claim; E4 numbers only with a \"second-hand\" label",
    "The 90 official sources carry most business numbers (Meta's lifts, Amazon's usage, Kuaishou's revenue attribution)"],
  { x: 6.8, y: 5.18, w: 5.9, h: 1.55 }, { fontSize: 13.5, after: 3 });
  source(s, "Survey Table 2 and Figure 1(a). E4 sources concentrate in Chinese product launches and AI-search monetization, where official disclosure is thin.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[1].sec });
  title(s, "How the corpus was read");
  const steps = [["Two research rounds", "8 parallel searches by company cluster, then a gap-filling round: Chinese ad tools, consumer agents, Jul–Nov 2026 papers, awards"],
    ["515 sources graded", "Domain rules plus URL-level overrides; 737 citations in total"],
    ["253 arXiv papers read", "Full text, usually arXiv HTML; every number traced to a table or passage"],
    ["78 deep reads", "Task, method, formulas, architecture, offline and online results"],
    ["Coding and audit", "Traffic share and duration of online tests; 20 reporting issues"]];
  steps.forEach(([h, b], i) => {
    const x = 0.55 + i * 2.48, w = 2.3;
    s.addText(String(i + 1) + "  " + h, { shape: S.CHEVRON, x, y: 1.2, w, h: 0.75, fill: { color: i === 4 ? C.accent2 : C.accent1 },
      line: { color: "FFFFFF", width: 0 }, color: C.background1, fontSize: 13.5, bold: true, align: "center", valign: "middle", margin: [0, 18, 0, 18] });
    card(s, x, 2.1, w - 0.1, 1.95, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.08 });
    text(s, [{ t: b, nb: true }], { x: x + 0.08, y: 2.18, w: w - 0.26, h: 1.8 }, { fontSize: 13.5, after: 0 });
  });
  card(s, 0.55, 4.35, 12.25, 2.45);
  line(s, "Threats to validity", { x: 0.8, y: 4.45, w: 6, h: 0.45 }, { fontSize: 18, bold: true, color: C.accent3 });
  text(s, ["Readings LLM-assisted and checked for source agreement by one person; one coder, no agreement statistic",
    "The audit is not a systematic check: !!no error rate!! can be computed from its 20 cases"],
  { x: 0.8, y: 4.95, w: 5.85, h: 1.8 }, { fontSize: 14, after: 6 });
  text(s, ["The deep-read sample was chosen to represent companies, !!not drawn at random!!",
    "Coverage gaps: arXiv rate limits; Huawei Noah's Ark and ByteDance Seed likely under-covered; no PRISMA flow"],
  { x: 6.85, y: 4.95, w: 5.8, h: 1.8 }, { fontSize: 14, after: 6 });
  source(s, "Survey Sections 2.2 and 2.7.");

  // ===== 3. steps and paradigms =====
  pres.addSection({ title: SECTIONS[2].sec });
  outline(2, SECTIONS[2].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "Three overlapping steps");
  s.addImage({ path: FIG("fig_evolution.png"), x: 0.78, y: 1.08, w: 11.78, h: 11.78 * 976 / 2000, altText: "Evolution from the multi-stage cascade to three overlapping steps" });
  source(s, "Representative systems are placed by their main contribution; most companies pursue several steps at once. Numbers company-reported.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "Milestones in the US and China");
  s.addImage({ path: FIG("fig_timeline.png"), x: 1.6, y: 1.05, w: 10.13, h: 10.13 * 1140 / 2000, altText: "Timeline of US and Chinese milestones 2023 to 2026" });
  source(s, "Dated by first arXiv version, official blog, launch event or earnings call.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "What changed at each step");
  const st3 = [
    ["Step 1 · 2024", "Scale the ranker", ["HSTU: ranking as sequential transduction; power law over 3 orders of compute; 1.5T params, !!+12.4%!! online",
      "Wukong keeps scaling past 100 GFLOP per example", "Lifelong sequences of ~10⁶ actions (Kuaishou)",
      "LLMs stay offline: relevance labels (Bing), knowledge graphs (Amazon COSMO), query rewriting (Taobao)"]],
    ["Step 2 · 2025 onward", "Generative models enter the cascade; a few replace it", ["Items become semantic-ID strings, decoded autoregressively and aligned with reward models",
      "!!Replace!!: OneRec (feed), OneSearch (e-commerce search), GPR (WeChat Channels ads)", "In the cascade: MTGR, GenRank, PLUM, RecGPT",
      "Netflix GenPage (Jun 2026): the whole homepage over production candidates"]],
    ["Step 3 · late 2025 onward", "LLM backbones, post-training, reasoning", ["After DeepSeek-R1: RL with verifiable or model rewards (TaoSR1, OneRec-Think)",
      "Explicit reasoning is too costly per request, so it is compressed: OneLatent !!>17×!! throughput; RecGPT-V3 ~200× fewer reasoning-trace tokens",
      "Netflix GenRec: a post-trained open LLM as production ranker"]],
  ];
  st3.forEach(([p, h, b], i) => {
    const x = 0.55 + i * 4.17, w = 3.9;
    card(s, x, 1.12, w, 4.75);
    pill(s, x + 0.2, 1.3, 2.4, 0.42, p, i === 1 ? C.accent3 : C.accent2, 14);
    line(s, h, { x: x + 0.2, y: 1.82, w: w - 0.4, h: 0.75 }, { fontSize: 18, bold: true, valign: "top" });
    text(s, b, { x: x + 0.12, y: 2.6, w: w - 0.25, h: 3.2 }, { fontSize: 14, after: 6 });
  });
  card(s, 0.55, 6.03, 12.25, 0.82, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "!!The steps overlap!!: ByteDance kept scaling discriminative rankers (TokenMixer-Large, 7B online) and unified its cascade only in Sep 2026; Meta's ads backbone stayed discriminative (DHEN, Wukong, InterFormer, Kunlun).",
    { x: 0.75, y: 6.03, w: 11.9, h: 0.82 }, { fontSize: 14.5 });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "Seven paradigms");
  table(s, ["Paradigm", "US examples", "Chinese examples", "Typical online gain (self-reported)", "Main dispute"], [
    ["P1 Ranking scaling and MFU", "Wukong, Kunlun, GEM, TransX", "RankMixer, TokenMixer-Large, ReST, HELIX", "usage time +1.08%; ad conversions +3–6%", "has scaling saturated?"],
    ["P2 Semantic IDs and generative retrieval", "TIGER, PLUM, PinRec, PinGER, EGR", "COBRA, NEZHA, Pailitao 2.0, ICEGR, WeSearch, X-Rec", "new-Pin saves +3.60%; search orders or transactions +15.96–27.04%", "SID capacity, collisions, updates"],
    ["P3 One model for several stages or businesses", "merge stages: GenPage", "replace: OneRec, OneSearch, GPR; merge stages: OneTrans-V2, UNIQUE; merge businesses: OneModel, UGR", "stay time +0.16–1.24%; GMV +9.74%; OPEX −75 to −89%", "no independent replication"],
    ["P4 LLM as encoder, teacher, judge", "COSMO, LinkedIn judge, Pinterest VLM, Netflix judge", "KAR, NoteLLM, IDProxy, LORE, KuaFu", "relevance GoodRate +27% over three years", "ceiling of offline gains"],
    ["P5 Reasoning and RL", "Netflix GenRec, GR2, Meta GR", "OneRec-Think, OneLatent, RecGPT-V3, TGR-Reason", "GMV +3.97%; throughput >17×", "reward hacking, latency"],
    ["P6 Generative bidding and auctions", "Google mechanism design, Pinterest RL-PID", "AIGB, OneBid, LBM, GRAD, EGA, LLM-Auction", "GMV +2.18–2.81%; ROI up to +10.68%", "incentive compatibility"],
    ["P7 Inference cost and storage", "Andromeda, Adaptive Ranking, Bing SLM", "NEZHA, USDB, UBASE, KuaFu", "LLM serving cost −57%; sequence storage −42.1%", "no comparable $/QPS"],
  ], { x: 0.55, y: 1.1, w: 12.25, colW: [2.45, 2.35, 3.05, 2.6, 1.8], fontSize: 12.5, rowH: [0.42, 0.62, 0.72, 0.9, 0.62, 0.62, 0.62, 0.62] });
  source(s, "Each gain from the cited paper or post (survey Table 4). By 2026 the paradigms converge: LLM-style backbone + rec-specific post-training + inference-cost engineering.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "P1 · Ranking scaling made MFU a headline metric");
  s.addChart(pres.charts.BAR, [
    { name: "Before (reported baseline)", labels: ["RankMixer (ByteDance)", "OneRec training (Kuaishou)", "OneRec inference (Kuaishou)", "OneSearch (Kuaishou)", "Kunlun (Meta, B200)"], values: [4.5, 4.6, 11.2, 3.26, 17] },
    { name: "After", labels: ["RankMixer (ByteDance)", "OneRec training (Kuaishou)", "OneRec inference (Kuaishou)", "OneSearch (Kuaishou)", "Kunlun (Meta, B200)"], values: [45, 23.7, 28.8, 27.32, 37] },
  ], { x: 0.55, y: 1.1, w: 7.3, h: 5.1, barDir: "bar", barGrouping: "clustered", chartColors: ["BFBFBF", HX.orange], showValue: true,
    dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0#\"%\"", showLegend: true, legendPos: "b", catAxisOrientation: "maxMin",
    showTitle: true, title: "Model FLOPs utilization (%), before and after", valAxisMaxVal: 55, valAxisMinVal: 0, valAxisHidden: true, barGapWidthPct: 50, ...CHART, valGridLine: { style: "none" } });
  line(s, "Recommenders were memory-bound", { x: 8.15, y: 1.15, w: 4.7, h: 0.45 }, { fontSize: 19, bold: true });
  text(s, ["Meta: recommendation MFU !!3–15%!!, against 40–60% for LLMs",
    "RankMixer: 4.5% → 45%, a 1B ranker on the full Douyin feed",
    "Kunlun: 17% → 37% on B200 GPUs; Baidu UNIQUE reports 44.23% online",
    "At Meituan the 2025 move to generative rec was first a re-platforming of training and serving onto GPUs (TorchRec, TensorRT; second-hand summary)"],
  { x: 8.15, y: 1.7, w: 4.7, h: 4.6 }, { fontSize: 15, after: 9 });
  source(s, "Baselines differ (OneRec vs the old cascade's SIM-style models; Kunlun vs Meta's previous ads architecture): compare orders of magnitude only.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "P2 · Semantic IDs and their limits");
  card(s, 0.55, 1.12, 4.7, 4.72, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
  line(s, "Standard since TIGER (2023)", { x: 0.75, y: 1.25, w: 4.3, h: 0.45 }, { fontSize: 18, bold: true });
  text(s, ["Deployed at YouTube, Meta, Pinterest, Spotify, Kuaishou, Baidu, Taobao, JD and Amap", { t: "Limits became clear in 2025–2026:", nb: true, after: 4 },
    "Snap: SID models !!saturate!! whichever component is scaled; an LLM reading and writing text scales up to ~20% better",
    "A practitioner's replication (second-hand): ~10% SID collisions"],
  { x: 0.75, y: 1.75, w: 4.35, h: 4.0 }, { fontSize: 15, after: 8 });
  const resp = [["1", "Make SIDs stable and updatable", "Meta's GenRecs tokenization; Tmall's topology-preserving updates"],
    ["2", "Encode business value into IDs", "CRID; UAGR (value-aware SIDs)"],
    ["3", "Bypass discrete SIDs", "X-Rec: continuous generation by flow matching at 3.46× SID-decoding throughput; WeSearch rejects fixed hierarchical SIDs; Snap EGR indexes dense LLM embeddings"]];
  line(s, "Three responses", { x: 5.55, y: 1.1, w: 7, h: 0.45 }, { fontSize: 18, bold: true, color: C.accent3 });
  resp.forEach(([n, h, b], i) => {
    const y = 1.62 + i * 1.42;
    card(s, 5.55, y, 7.25, 1.28);
    circleNum(s, 5.75, y + 0.35, 0.55, n);
    line(s, h, { x: 6.5, y: y + 0.08, w: 6.1, h: 0.45 }, { fontSize: 17, bold: true });
    line(s, b, { x: 6.5, y: y + 0.5, w: 6.15, h: 0.75 }, { fontSize: 14, valign: "top" });
  });
  card(s, 0.55, 6.03, 12.25, 0.82, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "SIDs are becoming !!a compression interface for efficient decoding!!, not the source of recommendation quality.", { x: 0.75, y: 6.03, w: 11.9, h: 0.82 }, { fontSize: 16 });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "P3 · Three different things called \"one model\"");
  const om = [["Full replacement", "One generative model serves a whole surface", "FaCompressArrowsAlt",
      ["**OneRec**: Kuaishou's main feed", "**OneSearch**: Kuaishou e-commerce search", "**GPR**: WeChat Channels ads", "All three published full replacements are Chinese"]],
    ["Stage merging", "Some stages fold into one model; the rest of the cascade stays", "FaLayerGroup",
      ["**OneTrans-V2**: retrieval + pre-ranking + ranking, GMV +9.74%", "**Baidu UNIQUE**: retrieval + ranking", "**Netflix GenPage**: rows, titles and layout over production candidates; A/B win with !!20% lower!! serving latency"]],
    ["Business consolidation", "One ranker shared across business lines", "FaSitemap",
      ["**Xiaohongshu OneModel**: organic, ads and merchant feeds", "**Taobao UGR**: organic and ads"]]];
  for (let i = 0; i < 3; i++) {
    const [h, sub, ic, b] = om[i];
    const x = 0.55 + i * 4.17, w = 3.9;
    card(s, x, 1.12, w, 4.75);
    await iconCircle(s, ic, x + 0.22, 1.3, 0.65, i === 0 ? C.accent3 : C.accent1);
    line(s, h, { x: x + 1.0, y: 1.3, w: w - 1.1, h: 0.65 }, { fontSize: 20, bold: true, color: i === 0 ? C.accent3 : C.text2 });
    line(s, sub, { x: x + 0.22, y: 2.05, w: w - 0.4, h: 0.7 }, { fontSize: 14, italic: true, color: C.accent2, valign: "top" });
    text(s, b, { x: x + 0.12, y: 2.8, w: w - 0.25, h: 3.0 }, { fontSize: 14.5, after: 7 });
  }
  card(s, 0.55, 6.03, 12.25, 0.82, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "By late 2026 several published systems choose !!stage merging or business consolidation!! instead of full replacement.", { x: 0.75, y: 6.03, w: 11.9, h: 0.82 }, { fontSize: 16 });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "P3 · Small engagement gains, large cost savings");
  s.addChart(pres.charts.BAR, [
    { name: "With reward-model re-selection", labels: ["OneRec stay time, Kuaishou", "OneRec stay time, Kuaishou Lite", "OneSearch v2 orders"], values: [0.54, 1.24, 3.22] },
    { name: "Pure generation", labels: ["OneRec stay time, Kuaishou", "OneRec stay time, Kuaishou Lite", "OneSearch v2 orders"], values: [0.01, 0.06, -0.69] },
  ], { x: 0.55, y: 1.1, w: 6.9, h: 4.35, barDir: "col", barGrouping: "clustered", chartColors: [HX.blue, HX.orange], showValue: true,
    dataLabelPosition: "outEnd", dataLabelFormatCode: "+0.00\"%\";-0.00\"%\"", showLegend: true, legendPos: "b", showTitle: true,
    title: "Online change (%), company-reported", valAxisHidden: true, barGapWidthPct: 70, ...CHART, valGridLine: { style: "none" } });
  card(s, 0.55, 5.6, 6.9, 1.25, { r: 0.1 });
  line(s, "−75 to −89%", { x: 0.75, y: 5.65, w: 2.7, h: 1.15 }, { fontSize: 30, bold: true, color: C.accent2 });
  line(s, "operating cost of OneRec and OneSearch against the cascade; OneRec-V2 +0.467% and OneRec-Think +0.159% stay time", { x: 3.45, y: 5.65, w: 3.9, h: 1.15 }, { fontSize: 13.5 });
  line(s, "The counter-arguments are concrete", { x: 7.8, y: 1.1, w: 5, h: 0.45 }, { fontSize: 19, bold: true, color: C.accent3 });
  const ca = [["Alibaba LUM", "end-to-end generation gives up DLRM's engineering advantages"],
    ["Xiaohongshu GenRank", "gains come from the autoregressive architecture, not the generative training paradigm"],
    ["Meituan MTGR", "keeps all DLRM cross features; removing them would take ~100× compute to recover (second-hand)"],
    ["Meta LIGE-GR", "direct replacement is \"technically risky and organizationally disruptive\""]];
  ca.forEach(([h, b], i) => {
    const y = 1.65 + i * 1.3;
    card(s, 7.8, y, 5.0, 1.15, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.08 });
    line(s, h, { x: 7.98, y: y + 0.06, w: 4.7, h: 0.38 }, { fontSize: 15.5, bold: true });
    line(s, b, { x: 7.98, y: y + 0.44, w: 4.7, h: 0.68 }, { fontSize: 13.5, valign: "top" });
  });
  source(s, "arXiv 2506.13695, 2508.20900, 2510.11639, 2509.03236, 2502.08309, 2505.04180, 2505.18654, 2609.18148. Both Kuaishou replacements depend on a reward model that re-selects generated items.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "P4–P7 in brief");
  const p47 = [["FaChalkboardTeacher", "P4 · LLMs as encoders, teachers and judges", [
      "Most mature, least risky: offline knowledge and embeddings (KAR, COSMO, NoteLLM, IDProxy)",
      "Teachers for small relevance models (Bing, Walmart, Meituan, Xiaohongshu); judges in 2026 (LinkedIn 8B judge, Pinterest VLM, Netflix)",
      "In US stacks the LLM is mostly offline; Netflix GenRec is the exception"]],
    ["FaBrain", "P5 · Reasoning, RL and the latent turn", [
      "DPO → reward shaping from real feedback (OneRec-V2), GRPO (TaoSR1, JD GenRec), hierarchical RL (GPR)",
      "!!Reward hacking!!: Meta GR2's re-ranker earned reward by keeping the input order",
      "H2 2026: the cost of explicit CoT drives latent reasoning and on-policy distillation"]],
    ["FaGavel", "P6 · Generative bidding and auctions", [
      "Bidding: diffusion bid trajectories (AIGB) → bidding foundation models (OneBid, GRAD) and LLM bidders (LBM, SAGE)",
      "Auctions: generative allocation (CGA, NGA) → ads inside LLM answers (LLM-Auction)",
      "No production auction inside generated content found; Google's token auction won WWW 2024 best paper"]],
    ["FaServer", "P7 · Inference cost and storage", [
      "KV reuse and request-level compute: Meta serves a ~1T-parameter ranker within ~100 ms",
      "Fast decoding (NEZHA in a 30 ms budget; Snap SID-MLP 8.74×); distillation (Bing −57% serving cost)",
      "New in late 2026: storage — USDB −42.1% sequence storage; UBASE ~1T vectors"]]];
  for (let i = 0; i < 4; i++) {
    const [ic, h, b] = p47[i];
    const x = 0.55 + (i % 2) * 6.25, y = 1.12 + Math.floor(i / 2) * 2.9, w = 6.0;
    card(s, x, y, w, 2.72);
    await iconCircle(s, ic, x + 0.2, y + 0.18, 0.56, C.accent1);
    line(s, h, { x: x + 0.9, y: y + 0.18, w: w - 1.0, h: 0.56 }, { fontSize: 18, bold: true, color: C.text2 });
    text(s, b, { x: x + 0.12, y: y + 0.85, w: w - 0.25, h: 1.82 }, { fontSize: 14, after: 4 });
  }

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[2].sec });
  title(s, "Two cross-cutting findings");
  card(s, 0.55, 1.12, 6.0, 5.7);
  circleNum(s, 0.78, 1.33, 0.6, 1);
  line(s, "Context may matter more than parameters", { x: 1.55, y: 1.3, w: 4.9, h: 0.7 }, { fontSize: 20, bold: true, color: C.accent3 });
  line(s, "6.9% vs 1.3%", { x: 0.85, y: 2.25, w: 5.5, h: 0.8 }, { fontSize: 40, bold: true, color: C.accent2 });
  text(s, ["Netflix GenPage: richer context cut post-training loss by ~6.9%; scaling 120M → 900M parameters by ~1.3%",
    "The two figures come from !!separate ablations!! with different configurations and data snapshots",
    "Meta LLaTTE: semantic features steepen the scaling curve"],
  { x: 0.75, y: 3.15, w: 5.6, h: 3.5 }, { fontSize: 15, after: 9 });
  card(s, 6.8, 1.12, 6.0, 5.7);
  circleNum(s, 7.03, 1.33, 0.6, 2);
  line(s, "Objectives shift toward incrementality and satisfaction", { x: 7.8, y: 1.3, w: 4.9, h: 0.7 }, { fontSize: 20, bold: true, color: C.accent3 });
  const obj = [["+7.20%", "LinkedIn: long-term value from causal targeting"], ["−7%", "Spotify: recommendation impressions cut without losing consumption"],
    ["+2.67%", "YouTube Shorts: modelling latent enjoyment"], ["8.5M", "Netflix users in a study of how quality shifts consumption to mid-tail titles"]];
  obj.forEach(([n, l], i) => {
    const y = 2.25 + i * 1.1;
    line(s, n, { x: 7.05, y, w: 1.75, h: 0.9 }, { fontSize: 24, bold: true, color: C.accent2 });
    line(s, l, { x: 8.85, y, w: 3.8, h: 0.9 }, { fontSize: 15 });
  });
  source(s, "Netflix GenPage blog (Jun 2026); arXiv 2601.20083, 2608.10182, 2608.26804, 2609.32839, 2608.21274.");

  // ===== 4. lineages =====
  pres.addSection({ title: SECTIONS[3].sec });
  outline(3, SECTIONS[3].sec);
  const big3 = async (tt, cards, src) => {
    const sl = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[3].sec });
    title(sl, tt);
    cards.forEach(([name, tag, b], i) => {
      const x = 0.55 + i * 4.17, w = 3.9;
      card(sl, x, 1.12, w, 5.72);
      line(sl, name, { x: x + 0.2, y: 1.22, w: w - 0.4, h: 0.5 }, { fontSize: 21, bold: true, color: C.text2 });
      line(sl, tag, { x: x + 0.2, y: 1.72, w: w - 0.4, h: 0.72 }, { fontSize: 14.5, italic: true, color: C.accent2, valign: "top" });
      text(sl, b, { x: x + 0.12, y: 2.48, w: w - 0.25, h: 4.3 }, { fontSize: 14, after: 6 });
    });
    source(sl, src);
  };
  const six = async (tt, cards, src) => {
    const sl = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[3].sec });
    title(sl, tt);
    cards.forEach(([name, tag, b], i) => {
      const x = 0.55 + (i % 3) * 4.17, y = 1.1 + Math.floor(i / 3) * 2.9, w = 3.9;
      card(sl, x, y, w, 2.75);
      line(sl, name, { x: x + 0.2, y: y + 0.08, w: w - 0.4, h: 0.42 }, { fontSize: 18, bold: true, color: C.text2 });
      line(sl, tag, { x: x + 0.2, y: y + 0.48, w: w - 0.4, h: 0.35 }, { fontSize: 13.5, italic: true, color: C.accent2 });
      text(sl, b, { x: x + 0.1, y: y + 0.86, w: w - 0.2, h: 1.85 }, { fontSize: 13.5, after: 3 });
    });
    source(sl, src);
  };
  await big3("US lineages (1/2): Meta, Google, LinkedIn", [
    ["Meta", "A discriminative backbone with generative capabilities grafted on", [
      "2024: HSTU and Wukong answer \"can rec scale?\"; Andromeda moves ads retrieval to GPUs (recall +6%)",
      "2025: GEM ads foundation model — Instagram conversions !!+5%!!, Facebook Feed +3% (Q2 2025)",
      "2026: cheaper scaling — Kunlun MFU 17% → 37%; LLaTTE +4.3% conversions",
      "H2 2026: generative ad retrieval; app-ad conversions +9.6%; organic generative retrieval rolled out globally"]],
    ["Google and YouTube", "Teaching Gemini to speak YouTube", [
      "TIGER (2023): RQ-VAE semantic IDs with autoregressive retrieval",
      "PLUM (Oct 2025): Gemini MoE continually pre-trained on YouTube; the network's share of parameters rises from 0.4% to !!90%!!",
      "Search: AI Overviews → AI Mode (fan-out, Deep Search), >1B monthly users",
      "Ads: AI Max — typically +14% conversions or value at similar CPA/ROAS"]],
    ["LinkedIn and Microsoft", "The rise and retreat of \"one 150B model for everything\"", [
      "LiRank (Ads CTR +4.3%), LiNR GPU retrieval",
      "2025: 360Brew (150B, 30+ tasks) and LiGR — both arXiv versions later !!withdrawn!!",
      "2026: LLaMA-3 dual encoder for retrieval; Feed SR ranker, time spent +2.10%; LLM rankers did not win online",
      "Bing: GPT-4 relevance labels, then small models (−57% serving cost)"]],
  ], "Survey Section 4.1; arXiv 2402.17152, 2510.07784, 2602.10016, 2602.12354; Meta and Alphabet earnings; Google I/O 2026. Company-reported.");
  await six("US lineages (2/2): Amazon, Netflix and others", [
    ["Amazon", "Knowledge → assistants → ad agents", ["COSMO: LLM-mined commonsense for search relevance", "Rufus → Alexa for Shopping (>400M users); Amazon Ads Agent (Sep 2026)", "Rufus \"on track for >$10B\" incremental sales: second-hand, 7-day attribution"]],
    ["Netflix", "Four steps toward generative rec", ["UniCoRn → foundation model 2M→1B params", "GenRec LLM ranker (~10% traffic, 4 weeks) → GenPage homepage generation", "Explanation judge run as a maintained production system"]],
    ["Pinterest", "Shared representations first", ["OmniSage, PinFM, PinCLIP; PinRec outputs dense vectors", "PinGER: SIDs for fresh content, new-Pin saves +3.60%", "VLM used to measure search relevance"]],
    ["Spotify", "Joint search and recommendation", ["Joint generative retrieval; SIDs built for both tasks", "Conversational agent: listening !!+14%!!", "SID-based podcast discovery in production; NEO unified LLM"]],
    ["Snap", "The field's auditor", ["GRID open benchmark; SID saturation study", "EGR bypasses SIDs: dense retrieval, +2.91% conversion", "SID-MLP distils decoders into MLPs, 8.74× faster"]],
    ["Walmart, eBay, Uber", "LLMs as teachers, not rankers", ["Walmart distils a 7B relevance teacher into BERT", "Uber Eats: 1.5B Qwen2 encoder; Cart Assistant over search APIs", "eBay: own LLMs, then continued pre-training of Llama 3.1"]],
  ], "Survey Section 4.1. Amazon has no arXiv paper in the corpus; its systems are documented in a SIGMOD industry paper, blogs and earnings.");
  await big3("China lineages (1/2): Kuaishou, ByteDance, Alibaba", [
    ["Kuaishou", "The most complete generative replacement of a cascade", [
      "2024: TWIN V2, KuaiFormer — the cascade improved module by module",
      "OneRec (Feb 2025): OPEX !!10.6%!! of the cascade; MFU 23.7% / 28.8%; V2 found V1 spent 97.66% of compute in the encoder",
      "Same recipe in search (OneSearch, OPEX −75.4%) and local services (OneLoc)",
      "Management: OneRec added ~4–5% to domestic online marketing revenue (Q3 2025)"]],
    ["ByteDance", "Scale the discriminative ranker first, unify later", [
      "HLLM, LONGER, RankMixer: MFU 4.5% → 45%, a 1B ranker on the full Douyin feed",
      "TokenMixer-Large: 7B parameters online, 60% MFU on the ads backbone",
      "Sep 2026: OneTrans-V2 unifies retrieval, pre-ranking and ranking (GMV +9.74%; affiliation inferred)",
      "X-Rec: continuous generative retrieval without SIDs"]],
    ["Alibaba and Ant", "LLM reasoning attached to existing pipelines; generative retrieval in search", [
      "LUM: \"generative pre-training, discriminative application\"; RecGPT feeds LLM intent reasoning into the pipeline",
      "Search: TaoSR1, LORE (+27% GoodRate over 3 years); Pailitao 2.0 transactions !!+27.04%!!",
      "Ads: AIGB generative bidding; feed controllers DREAM, Astar",
      "Qwen app connected to Taobao (May 2026); Ant: payment layer for agents"]],
  ], "Survey Section 4.2; arXiv 2506.13695, 2508.20900, 2509.03236, 2507.15551, 2602.06563, 2609.28589, 2610.36958; Kuaishou Q3 2025 results.");
  await six("China lineages (2/2): Tencent, Baidu and others", [
    ["Tencent", "DLRM scaling → a generative one-model", ["Embedding collapse → multi-embedding designs", "LFM4Ads 4TB foundation model (GMV +2.45%)", "GPR replaces the WeChat Channels ads cascade; WeSearch serves 100% of search"]],
    ["Baidu", "The most agentic search", ["Master, planner, executor and writer agents; AI content on ~70% of mobile result pages", "Ads: COBRA, GRAB, UNIQUE; ICEGR orders !!+15.96%!!", "Creatives by agentic RL (Interactor, >140k advertisers)"]],
    ["Meituan", "Generative, but keep the DLRM features", ["MTGR: 65× per-sample compute on main delivery traffic", "Xiaotuan assistant: 14-day A/B, paid orders +6.13%", "EGA-V2: a fully generative ad pipeline, offline only"]],
    ["JD", "From ads and search to six scenarios", ["GRAM, LREF → OxygenREC (one MoE, six scenarios)", "GenRec: homepage clicks +9.5%, orders +8.7% (10%, 1 month)", "GRPO post-training of the generative recommender"]],
    ["Xiaohongshu", "Encoders → generative ranking → one ranker", ["NoteLLM note encoders; GenRank on HSTU", "OneModel: organic, ads and merchant ranking", "Open question: OneModel's feed gains equal GenRank's"]],
    ["Huawei and others", "LLMs at entry points", ["Huawei KAR: the LLM-as-knowledge template", "NetEase Melo music agent; OPPO and Dewu query generation", "Huawei: why large rec models scale; AI search over changing inventory"]],
  ], "Survey Section 4.2. Baidu's AI-content share is from management remarks (Oct 2025).");

  // ===== 5. ledger and audit =====
  pres.addSection({ title: SECTIONS[4].sec });
  outline(4, SECTIONS[4].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "Deployment ledger (company-reported)");
  table(s, ["System (company)", "Surface", "Reported online result", "Traffic, duration", "Cost and efficiency"], [
    ["HSTU (Meta)", "ranking, retrieval", "+12.4% on the main engagement task", "n/s", "1.5T parameters"],
    ["GEM (Meta)", "ads foundation model", "IG conversions +5%, FB Feed +3% (Q2 2025)", "targeted users, surfaces", "transfer 2× standard distillation"],
    ["Kunlun (Meta)", "ads ranking", "top-line +1.2%", "n/s", "MFU 17% → 37%"],
    ["GenRec (Netflix)", "ranking", "significant; core metric +0.006%", "~10%, 4 weeks", "serving cost ~1/3"],
    ["OneRec (Kuaishou)", "end-to-end feed", "stay time +0.54% / +1.24% with re-selection; +0.01% / +0.06% pure", "5% group, 1 week; later ~25% of QPS", "OPEX 10.6% of cascade"],
    ["OneSearch (Kuaishou)", "e-commerce search", "orders +3.22% with RM selection, −0.69% pure (v2)", "A/B n/s; 50% of mall search", "OPEX −75.4%; MFU 3.26% → 27.32%"],
    ["RankMixer (ByteDance)", "feed ranking", "usage time +1.08%, active days +0.3%", "~8 months", "MFU 4.5% → 45%"],
    ["OneTrans-V2 (ByteDance*)", "unified cascade", "GMV +9.74%", "50/50 user split", "3.2× throughput"],
    ["GPR (Tencent)", "ads one-model", "GMV +2.11% (first version)", "full traffic after launch; A/B n/s", "replaces three stages"],
    ["Pailitao 2.0 (Alibaba)", "image search", "transactions +27.04%", "~10%, ~14 days", "—"],
    ["GenRec (JD)", "home feed", "clicks +9.5%, orders +8.7%", "10%, 1 month", "—"],
  ], { x: 0.55, y: 1.08, w: 12.25, colW: [2.45, 1.75, 3.65, 2.35, 2.05], fontSize: 12, rowH: 0.43 });
  source(s, "n/s = not stated in the source. *Affiliation inferred. Full ledger with grades in survey Table 5.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "Three patterns in the ledger");
  const pat = [["0.16–1.24%", "Time spent in video feeds moves little", ["OneRec family stay-time gains; pure generation only +0.01% / +0.06%",
      "Netflix GenRec: core metric +0.006%", "Not failures: at this scale 0.1% is significant (Kuaishou's own threshold)"]],
    ["≈ 1–27%", "Transaction metrics move more", ["Pailitao 2.0 +27.04% · ICEGR +15.96%", "OneTrans-V2 +9.74% · JD GenRec +8.7%", "RecGPT-V3 +3.97% · GPR +2.11% · DREAM +1.31%"]],
    ["2–10×", "Cost moves most", ["MFU rises two- to tenfold", "Operating cost falls !!75–89%!!", "Meta: +8.3% clicks, +15.7% conversions on Facebook (Q2 2026, several models combined)"]]];
  pat.forEach(([n, h, b], i) => {
    const x = 0.55 + i * 4.17, w = 3.9;
    card(s, x, 1.12, w, 4.7);
    line(s, n, { x: x + 0.2, y: 1.25, w: w - 0.4, h: 0.85 }, { fontSize: 38, bold: true, color: C.accent2 });
    line(s, h, { x: x + 0.2, y: 2.1, w: w - 0.4, h: 0.5 }, { fontSize: 18, bold: true, color: C.accent3 });
    text(s, b, { x: x + 0.12, y: 2.7, w: w - 0.25, h: 3.0 }, { fontSize: 15, after: 9 });
  });
  card(s, 0.55, 5.98, 12.25, 0.87, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "!!Surface or metric?!! The largest figures come from generative retrieval in e-commerce search, but baselines, traffic and durations differ, so the evidence cannot separate the surface from the metric.",
    { x: 0.75, y: 5.98, w: 11.9, h: 0.87 }, { fontSize: 15 });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "Disclosure of online experiments (78 systems)");
  s.addChart(pres.charts.BAR, [
    { name: "Traffic share and duration stated", labels: ["China (49)", "US (29)"], values: [17, 2] },
    { name: "One of the two", labels: ["China (49)", "US (29)"], values: [15, 1] },
    { name: "Neither", labels: ["China (49)", "US (29)"], values: [14, 12] },
    { name: "No online result", labels: ["China (49)", "US (29)"], values: [3, 14] },
  ], { x: 0.55, y: 1.1, w: 7.6, h: 3.75, barDir: "bar", barGrouping: "stacked", chartColors: ["9DC3E6", "DEEBF7", "F8CBAD", "D9D9D9"],
    showValue: true, dataLabelPosition: "ctr", showLegend: true, legendPos: "b", catAxisOrientation: "maxMin", valAxisHidden: true,
    showTitle: true, title: "Systems by what their online results disclose", barGapWidthPct: 45, ...CHART, valGridLine: { style: "none" } });
  const disc = [["61 / 78", "report an online result"], ["19 / 61", "state both traffic share and duration; 26 state neither"], ["37% vs 13%", "both stated: China (17 of 46) vs US (2 of 15)"]];
  disc.forEach(([n, l], i) => {
    const y = 1.15 + i * 1.25;
    card(s, 8.45, y, 4.35, 1.1);
    line(s, n, { x: 8.6, y: y + 0.05, w: 1.95, h: 1.0 }, { fontSize: 24, bold: true, color: C.accent2 });
    line(s, l, { x: 10.55, y: y + 0.05, w: 2.15, h: 1.0 }, { fontSize: 13.5 });
  });
  card(s, 0.55, 5.0, 12.25, 1.85, { r: 0.1 });
  text(s, ["The sample was chosen to represent companies, !!not at random!!; US benchmark-oriented papers (Google, Snap, Spotify) widen the gap, which persists without pre-window systems, COSMO or Spotify",
    "US systems with online results rarely say how they were measured: HSTU, Lattice, Kunlun, LiRank, LiNR, Feed SR, PinRec and PinFM state neither",
    "Baselines are an equally common gap: Creative4U compares with random image selection; OneLatent's revenue gain is a posterior estimate"],
  { x: 0.7, y: 5.08, w: 12.0, h: 1.75 }, { fontSize: 13.5, after: 4 });
  source(s, "Coding sheet released with the survey (data/deep_dive_disclosure.csv). A deployment window counts as the duration when no single A/B length is given.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "Claims audit: 20 reporting issues in four classes");
  const cls = [["11", "Internal inconsistency", "One source gives different values for the same quantity", "RecGPT-V2 gives four versions of its online gains"],
    ["1", "Conflict between sources", "Two citable sources disagree", "MTGR inference cost −12% (paper) vs −44% (second-hand summary)"],
    ["5", "Broad framing", "A headline frames a figure more broadly than its measurement", "PinFM's \"20% more engagement\" is an offline swing"],
    ["3", "Withdrawn", "Removed from arXiv", "360Brew (licence), LiGR (claims), SWAG-Bid (compliance; restored)"]];
  cls.forEach(([n, h, d, e], i) => {
    const x = 0.55 + i * 3.1, w = 2.9;
    card(s, x, 1.12, w, 3.55);
    line(s, n, { x: x + 0.2, y: 1.18, w: 1.2, h: 0.9 }, { fontSize: 50, bold: true, color: C.accent3 });
    line(s, h, { x: x + 0.2, y: 2.05, w: w - 0.35, h: 0.45 }, { fontSize: 17, bold: true });
    line(s, d, { x: x + 0.2, y: 2.5, w: w - 0.35, h: 0.75 }, { fontSize: 13.5, valign: "top" });
    line(s, "e.g. " + e, { x: x + 0.2, y: 3.3, w: w - 0.35, h: 1.3 }, { fontSize: 13, italic: true, color: C.accent2, valign: "top" });
  });
  card(s, 0.55, 4.85, 6.0, 2.0, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
  line(s, "3 open questions (not counted)", { x: 0.75, y: 4.92, w: 5.6, h: 0.4 }, { fontSize: 16, bold: true });
  text(s, ["OneModel reports four feed gains equal to GenRank's", "OneRec pairs a 25% traffic share with gains from a 5% experiment",
    "NEZHA: a \"billion-level\" revenue increase without base or horizon"], { x: 0.7, y: 5.35, w: 5.75, h: 1.45 }, { fontSize: 13.5, after: 2 });
  card(s, 6.8, 4.85, 6.0, 2.0, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
  line(s, "Formula-level errors in 4 papers", { x: 7.0, y: 4.92, w: 5.6, h: 0.4 }, { fontSize: 16, bold: true });
  text(s, ["Token auction: a sign in the payment rule; PLUM: a missing log and mask", "OneLoc: DPO loss without its sigmoid; Baidu AI search: reversed RankNet sign",
    "Likely presentation errors; implementations not checked"], { x: 6.95, y: 5.35, w: 5.75, h: 1.45 }, { fontSize: 13.5, after: 2 });
  source(s, "Each case checked against its sources; locations and arXiv versions in survey Appendix B. Not a systematic check: no error rate can be computed.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "What the audit found: examples");
  table(s, ["System", "What the source says", "Class"], [
    ["RecGPT-V2", "Item-scenario online gains in four versions: abstract CTR +2.98%; Table 6 +3.01%; conclusion +4.68%", "Internal"],
    ["LFM4Ads (v1)", "AUC gain 0.005 in the text, 0.0005 in the table; corrected in v2", "Internal"],
    ["RankMixer", "Online parameter growth \"over 100-fold\" in the introduction, 70-fold in contributions, deployment and table", "Internal"],
    ["PinFM", "\"20% increase in engagement with new items\" is an offline hit-rate swing; online fresh saves +5.70%", "Broad framing"],
    ["RecGPT-V3", "\"200-fold\" cut in output-token cost is a design ratio; measured output is 23× shorter", "Broad framing"],
    ["GRAB (Baidu)", "The same +3.05% is a revenue gain in the abstract and a CPM gain in the body", "Broad framing"],
    ["MTGR (Meituan)", "Inference cost −12% against the DLRM in the paper; −44% in a second-hand summary", "Between sources"],
    ["LiGR (LinkedIn)", "Latest version withdrawn by its authors, citing discrepancies in the paper's claims", "Withdrawn"],
  ], { x: 0.55, y: 1.1, w: 12.25, colW: [2.2, 8.15, 1.9], fontSize: 14, rowH: 0.6, align: ["left", "left", "center"] });
  source(s, "Most cases are editorial, but they matter because surveys and media copy the abstract.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[4].sec });
  title(s, "A reporting checklist for industrial claims");
  const chk = ["Name the baseline system and what changed relative to it", "State treatment traffic share, experiment duration and the significance test",
    "Distinguish observed metrics from model-estimated ones (revenue estimators, simulated value)", "State the traffic slice when it is not the main product (cache-served, long-tail, regional app)",
    "Report pure-model results separately from results with re-selection, rules or filters", "Report MFU with the hardware, precision and baseline configuration",
    "Give efficiency claims as end-to-end ratios, not only for the best component", "Keep abstract, text and table numbers identical; version-note any change"];
  chk.forEach((t, i) => {
    const x = 0.55 + Math.floor(i / 4) * 6.25, y = 1.15 + (i % 4) * 1.18;
    card(s, x, y, 6.0, 1.02, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
    circleNum(s, x + 0.2, y + 0.24, 0.55, i + 1, C.accent1, 17);
    line(s, t, { x: x + 0.95, y, w: 4.9, h: 1.02 }, { fontSize: 15.5 });
  });
  card(s, 0.55, 5.98, 12.25, 0.87, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "None of these items reveals a business secret. Two concurrent reviews propose similar minimum disclosures for reasoning systems (Han & Lyu) and for agent-driven optimization loops (Yang & Shi).",
    { x: 0.75, y: 5.98, w: 11.9, h: 0.87 }, { fontSize: 14.5 });

  // ===== 6. agents =====
  pres.addSection({ title: SECTIONS[5].sec });
  outline(5, SECTIONS[5].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[5].sec });
  title(s, "Six layers where agents attach to the stack");
  s.addImage({ path: FIG("fig_agents.png"), x: 1.67, y: 1.05, w: 10.0, h: 10.0 * 1160 / 2000, altText: "Six layers at which LLM agents attach to search, ads and recommendation" });
  source(s, "Solid boxes: in production. Dashed: the agent as recommender, deployed only on conversational or side surfaces. Figures company-reported.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[5].sec });
  title(s, "Layers 1–2: search and shopping agents");
  const l12 = [["FaSearch", "Layer 1 · Search agents", ">1B", "monthly AI Mode users; queries ~3× as long as traditional searches", [
      "Google: AI Overviews → AI Mode with query fan-out, Deep Search and background agents",
      "Baidu: master, planner, executor and writer agents that call search as a tool",
      "WeChat: DeepSeek alongside Hunyuan (2025); retrieval moved to WeSearch (2026)",
      "!!Augmentation, not replacement!!: the index and rankers remain, called by a model"]],
    ["FaShoppingCart", "Layer 2 · Shopping and local services", ">400M", "Alexa for Shopping users over 12 months; interactions +570%", [
      "Typical engineering (Uber Cart Assistant): LLM plan → search APIs → LLM judge → deterministic cart",
      "China: super-app skills — Taobao in the Qwen app, JD, Meituan Xiaotuan 2.0",
      "Only published online A/B: Meituan Xiaotuan, paid orders !!+6.13%!! in 14 days",
      "Conversion otherwise missing (Doubao <0.2% of Douyin e-commerce GMV, media estimate)"]]];
  for (let i = 0; i < 2; i++) {
    const [ic, h, n, nl, b] = l12[i];
    const x = 0.55 + i * 6.25, w = 6.0;
    card(s, x, 1.12, w, 5.72);
    await iconCircle(s, ic, x + 0.2, 1.3, 0.6, C.accent1);
    line(s, h, { x: x + 0.95, y: 1.3, w: w - 1.1, h: 0.6 }, { fontSize: 20, bold: true, color: C.text2 });
    line(s, n, { x: x + 0.25, y: 2.05, w: 1.9, h: 0.8 }, { fontSize: 34, bold: true, color: C.accent2 });
    line(s, nl, { x: x + 2.2, y: 2.05, w: w - 2.4, h: 0.8 }, { fontSize: 13.5 });
    text(s, b, { x: x + 0.12, y: 3.05, w: w - 0.25, h: 3.75 }, { fontSize: 14.5, after: 7 });
  }
  source(s, "Alphabet and Amazon Q3 2026 results; Google I/O 2025–2026; arXiv 2506.17188, 2611.00530, 2608.30685; Uber engineering blog. JD and Doubao figures second-hand.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[5].sec });
  title(s, "Layers 3–4: advertiser agents, agentic ad units");
  const kinds = [["Advisory agents", "converse", "Google Ads Advisor, Tencent Miaowen, Alimama AI Xiaowan"],
    ["Operating agents", "execute: create campaigns, adjust bids and budgets", "Amazon Ads Agent, Meta business assistant, Kuaishou UAX, ByteDance Qiance, Alimama Wanxiangtai"],
    ["Re-modelling", "ranking, bidding and creative models become generative", "Meta Generative Recommender, Kuaishou bidding FM, ad-video generators — !!only this restructures the stack!!"]];
  kinds.forEach(([h, sub, ex], i) => {
    const x = 0.55 + i * 4.17, w = 3.9;
    card(s, x, 1.12, w, 2.35);
    line(s, h, { x: x + 0.2, y: 1.2, w: w - 0.4, h: 0.45 }, { fontSize: 18, bold: true, color: i === 2 ? C.accent3 : C.text2 });
    line(s, sub, { x: x + 0.2, y: 1.63, w: w - 0.4, h: 0.6 }, { fontSize: 13.5, italic: true, color: C.accent2, valign: "top" });
    line(s, ex, { x: x + 0.2, y: 2.23, w: w - 0.4, h: 1.2 }, { fontSize: 13.5, valign: "top" });
  });
  card(s, 0.55, 3.65, 7.6, 3.2, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.1 });
  line(s, "What platforms disclose", { x: 0.75, y: 3.72, w: 7, h: 0.42 }, { fontSize: 17, bold: true });
  text(s, [{ t: "**US — effect sizes, all self-reported**", nb: true, after: 2 }, "Meta assistant suggestions ≈ +5% conversions at equal cost", "Google AI Max typically +14% conversions or value",
    "Advantage+ run-rate >$75B — !!a volume, not an effect!!"], { x: 0.7, y: 4.15, w: 3.75, h: 2.65 }, { fontSize: 13.5, after: 3 });
  text(s, [{ t: "**China — mostly usage, often second-hand**", nb: true, after: 2 }, "Alimama: >3.1B calls during 618 (2026)", "Kuaishou UAX: >70% of external-loop spend",
    "Tencent: marketing services +19% (FY2025), attributed to AIM+ and its ads FM"], { x: 4.45, y: 4.15, w: 3.6, h: 2.65 }, { fontSize: 13.5, after: 3 });
  card(s, 8.35, 3.65, 4.45, 3.2);
  await iconCircle(s, "FaComments", 8.52, 3.78, 0.52, C.accent2);
  line(s, "Layer 4 · Ad units become agents", { x: 9.15, y: 3.78, w: 3.55, h: 0.52 }, { fontSize: 15.5, bold: true, color: C.text2 });
  text(s, ["Click → conversation → transaction", "Meta Business Agents: >1M businesses a week", "OpenAI: sponsored agents in ChatGPT ads",
    "Baidu: merchant agent at the bottom of results; Google tests Business Agent for Leads"], { x: 8.45, y: 4.42, w: 4.25, h: 2.4 }, { fontSize: 13.5, after: 3 });
  source(s, "Meta Q1–Q2 2026 results; Google AI Max page; Tencent FY2025 results; Kuaishou Q3 2025 results; Alimama (618 2026). No figure isolates what the agent adds.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[5].sec });
  title(s, "Layer 5: R&D and meta-controller agents");
  table(s, ["System (company)", "What it does", "Reported effect (self-reported)"], [
    ["Ranking Engineer Agent (Meta)", "Runs the experiment lifecycle for ads ranking models", "3 engineers delivered 8 improvements that took 16 (~5× output)"],
    ["KernelEvolve (Meta)", "Generates GPU kernels", "Andromeda inference throughput +60% or more"],
    ["Self-evolving loop (Google, YouTube)", "Offline agent searches model changes; online agent validates on north-star metrics", "Several production launches"],
    ["CORAL (Meta)", "Continual loop reconfiguring retrieval, ranking and serving", "A/B gains on two social platforms"],
    ["DREAM (Taobao)", "Tunes ranking and re-ranking parameters behind one guarded outlet", "GMV +1.31%"],
    ["Astar (Lazada)", "Trained to propose improvement directions", "Proposal success 0.68 vs 0.32 for experts; GMV +4.86% (5 days)"],
    ["AgentX (Kuaishou)", "Proposes, implements and A/B-tests recommender changes", ">RMB 100M annual revenue"],
    ["RecSys Factory (Tencent)", "Bounds autonomy to typed decision points", "78.6% success over 78 days"],
  ], { x: 0.55, y: 1.08, w: 12.25, colW: [3.15, 4.9, 4.2], fontSize: 13, rowH: 0.56 });
  card(s, 0.55, 6.15, 12.25, 0.72, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "!!A sample, not a census!!: our corpus holds 5 of the 27 loops audited by Yang & Shi (2026); of their 19 with online tests, none corrects for the many rounds tested.",
    { x: 0.75, y: 6.15, w: 11.9, h: 0.72 }, { fontSize: 14 });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[5].sec });
  title(s, "Reach versus measured effect");
  // schematic quadrant: x = reach, y = measured and disclosed effect (qualitative positions)
  const qx = 0.95, qy = 1.25, qw = 6.6, qh = 5.0;
  s.addShape(S.RECTANGLE, { x: qx, y: qy, w: qw, h: qh, fill: { color: "FFFFFF" }, line: { color: HX.ruleBlue, width: 1 } });
  s.addShape(S.LINE, { x: qx + qw / 2, y: qy, w: 0, h: qh, line: { color: HX.ruleBlue, width: 0.75, dashType: "dash" } });
  s.addShape(S.LINE, { x: qx, y: qy + qh / 2, w: qw, h: 0, line: { color: HX.ruleBlue, width: 0.75, dashType: "dash" } });
  line(s, "Reach (users) →", { x: qx, y: qy + qh + 0.05, w: qw, h: 0.35 }, { fontSize: 13, color: HX.gray, align: "right" });
  s.addText("Measured, disclosed effect →", { x: 0.6 - qh / 2, y: qy + qh / 2 - 0.2, w: qh, h: 0.4, rotate: 270, fontSize: 13, color: HX.gray, align: "right", valign: "middle", margin: 0, isTextBox: true });
  const bub = [["Search agents", "AI Mode >1B users; conversion not disclosed", qx + 4.1, qy + 3.95, C.accent1],
    ["Shopping agents", "Alexa for Shopping >400M; one public A/B", qx + 2.7, qy + 3.05, C.accent1],
    ["Advertiser agents", "Meta ≈ +5% conversions; AI Max +14%", qx + 1.55, qy + 1.45, C.accent2],
    ["R&D and feed controllers", "REA ~5× output; DREAM, Astar GMV", qx + 0.2, qy + 0.45, C.accent2],
    ["Agent as recommender", "side surfaces only (Spotify +14%)", qx + 0.2, qy + 2.75, "A5A5A5"]];
  bub.forEach(([h, l, x, y, col]) => {
    s.addShape(S.ROUNDED_RECTANGLE, { x, y, w: 2.35, h: 0.82, rectRadius: 0.1, fill: { color: col }, line: { color: col, width: 0 } });
    line(s, "**" + h + "**", { x: x + 0.1, y: y + 0.05, w: 2.15, h: 0.34 }, { fontSize: 13, color: C.background1 });
    line(s, l, { x: x + 0.1, y: y + 0.38, w: 2.15, h: 0.4 }, { fontSize: 11, color: C.background1, valign: "top" });
  });
  line(s, "Schematic: positions are qualitative", { x: qx + qw - 3.05, y: qy + 0.05, w: 3, h: 0.3 }, { fontSize: 10.5, italic: true, color: HX.gray, align: "right" });
  text(s, ["Consumer agents launched first and reached the most people, but !!almost never disclose conversion!! (Spotify and Meituan are the exceptions)",
    "Most measured effects come from agents acting for advertisers and engineers or tuning the main feed",
    "A plausible reason: bounded action space, measurable reward, cheap rollback",
    "Figures are self-reported, in different units and mostly not incremental — they do not rank the layers"],
  { x: 7.95, y: 1.2, w: 4.85, h: 5.5 }, { fontSize: 15.5, after: 12 });

  // ===== 7. ecosystem =====
  pres.addSection({ title: SECTIONS[6].sec });
  outline(6, SECTIONS[6].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[6].sec });
  title(s, "Publication volume at six venues");
  s.addChart(pres.charts.BAR, [
    { name: "Chinese big tech", labels: ["2024", "2025", "2026"], values: [198, 209, 259] },
    { name: "US big tech", labels: ["2024", "2025", "2026"], values: [99, 110, 134] },
  ], { x: 0.55, y: 1.1, w: 6.6, h: 5.0, barDir: "col", barGrouping: "clustered", chartColors: [HX.orange, HX.blue], showValue: true,
    dataLabelPosition: "outEnd", showLegend: true, legendPos: "b", showTitle: true, title: "Rec and ads papers with ≥1 big-tech author (KDD, WWW, SIGIR, CIKM, RecSys, WSDM)",
    valAxisHidden: true, barGapWidthPct: 60, ...CHART, valGridLine: { style: "none" } });
  line(s, "≈ 2×", { x: 7.5, y: 1.1, w: 1.8, h: 0.85 }, { fontSize: 44, bold: true, color: C.accent2 });
  line(s, "Chinese vs US: 26–28% vs 14% of all rec/ads papers", { x: 9.3, y: 1.1, w: 3.5, h: 0.85 }, { fontSize: 15 });
  text(s, ["With search, retrieval and ranking titles the ratio falls to !!1.4–1.8×!!",
    "Generative, LLM and agent subset: 92 → 307 papers; China ~30%, US 24% → ~20%",
    "RecSys is the only venue where US companies lead (106 vs 70, pooled)",
    "Alibaba & Ant 51 → 76 · Kuaishou 38 → 61 · ByteDance 4 → 24 · Huawei 38 → 24",
    "Meta 16 → 38 · Google flat (27, 22, 24)"], { x: 7.5, y: 2.1, w: 5.3, h: 4.6 }, { fontSize: 15, after: 9 });
  source(s, "OpenAlex, 11,154 records pulled 23 Nov 2026; title-based topic filter; affiliation-string matching. SIGIR 2024 and WWW 2026 companion incompletely indexed: trends, not exact shares.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[6].sec });
  title(s, "Volume and recognition diverge");
  card(s, 0.55, 1.12, 6.0, 4.6);
  await iconCircle(s, "FaTrophy", 0.75, 1.3, 0.62, C.accent2);
  line(s, "Top industry awards went to US companies", { x: 1.55, y: 1.3, w: 4.9, h: 0.62 }, { fontSize: 18, bold: true, color: C.text2 });
  table(s, ["Award", "Winner"], [
    ["KDD ADS best paper 2024", "LinkedIn (LiGNN)"], ["KDD ADS best paper 2025", "Netflix (decision rules across weak experiments)"],
    ["KDD ADS best paper 2026", "Meta (MCGrad multicalibration)"], ["RecSys 2026 best industry paper", "Google (value alignment and experimentation)"],
  ], { x: 0.75, y: 2.1, w: 5.6, colW: [2.25, 3.35], fontSize: 12.5, rowH: 0.48 });
  line(s, "Measurement, experimentation and retrieval infrastructure; !!generative rec won none of these!!", { x: 0.75, y: 5.0, w: 5.6, h: 0.65 }, { fontSize: 14, valign: "top" });
  card(s, 6.8, 1.12, 6.0, 4.6);
  await iconCircle(s, "FaMedal", 7.0, 1.3, 0.62, C.accent1);
  line(s, "Generative rec and Chinese companies", { x: 7.8, y: 1.3, w: 4.9, h: 0.62 }, { fontSize: 18, bold: true, color: C.text2 });
  text(s, ["CIKM 2025: NetEase Climber best applied paper; Snap's SID handbook best resource paper",
    "Chinese companies: runner-up, honourable-mention and student awards (Ant and Kuaishou at KDD 2025; two Kuaishou runner-ups at WSDM 2026)",
    "OneRec papers and the RecGPT report appear in none of the six venues' 2024–2026 proceedings"], { x: 6.95, y: 2.1, w: 5.7, h: 3.5 }, { fontSize: 14.5, after: 9 });
  card(s, 0.55, 5.9, 12.25, 0.95, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.08 });
  line(s, "Chinese companies shape the agenda anyway: Kuaishou taught the KDD 2026 generative-rec tutorial, an Alibaba executive gave a KDD 2026 keynote, and Tencent set the KDD Cup 2026 task.",
    { x: 0.75, y: 5.9, w: 11.9, h: 0.95 }, { fontSize: 15 });
  source(s, "We did not check RecSys 2024 and 2025 industry awards.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[6].sec });
  title(s, "Four differences and one absence");
  table(s, ["Dimension", "United States", "China"], [
    ["Published systems", "Early prototypes (HSTU, TIGER, Wukong); page-level stage merging (GenPage); the top industry awards", "Most full replacements on main traffic (OneRec, OneSearch, GPR); ≈ 2× the rec/ads papers"],
    ["Architecture", "Offline giant model, efficient online model, representation transfer; generative retrieval for fresh content", "More full replacements and stage merging; from 2026, one ranker across business lines"],
    ["Disclosure", "Relative multiples in blogs; conversion lifts on earnings calls (Meta); 63 of 69 official non-filing sources", "MFU, OPEX and QPS share in papers; revenue attribution in results (Kuaishou, Tencent)"],
    ["Base models", "Gemini, Muse, Llama and other open weights", "Qwen as the most common open base; in-house MoE (TBStars, LongCat) kept off the ranking path"],
    ["Agent entry", "Open protocols (ACP, AP2, UCP, MCP) and cross-company distribution", "Super-app skills (Qwen with Taobao and Alipay); Tencent as connector"],
  ], { x: 0.55, y: 1.08, w: 12.25, colW: [2.0, 5.15, 5.1], fontSize: 13, rowH: [0.42, 0.78, 0.78, 0.78, 0.7, 0.62] });
  card(s, 0.55, 5.35, 12.25, 1.5);
  await iconCircle(s, "FaQuestion", 0.75, 5.55, 0.62, C.accent3);
  line(s, "An absence: Pinduoduo and Temu", { x: 1.55, y: 5.45, w: 10.9, h: 0.45 }, { fontSize: 17, bold: true, color: C.accent3 });
  line(s, "No arXiv paper and no relevant patents; management rarely discusses AI on earnings calls. One of the most algorithm-driven commerce platforms is almost silent in public.",
    { x: 1.55, y: 5.9, w: 11.1, h: 0.85 }, { fontSize: 14.5, valign: "top" });
  source(s, "Observations about our corpus, which was not sampled at random; not estimates for each country (survey Table 7).");

  // ===== 8. open problems and conclusion =====
  pres.addSection({ title: SECTIONS[7].sec });
  outline(7, SECTIONS[7].sec);
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[7].sec });
  title(s, "Open problems");
  const op = [["FaMoneyBillWave", "Monetizing AI answers", "Meta (AI inside ranking) revenue +26% in Q3 2026; Google gives no figures for ads in AI Mode. \"AI helps in-stack ranking, hurts entry-point monetization\" is a hypothesis to track"],
    ["FaGlobe", "The cost to the open web", "Pew: result-link clicks 8% with an AI summary vs 15% without; Seer: organic CTR 0.61% vs 1.62%. EU probe; UK CMA opt-out"],
    ["FaFingerprint", "Capacity of semantic IDs", "Saturation, collisions and updates. Will SID-free generation (X-Rec, WeSearch, EGR) replace the SID compromise?"],
    ["FaCalculator", "Comparable cost accounting", "OneRec-V1 spent 97.66% of compute on encoding; no company publishes comparable $/query; MFU uses different hardware and baselines"],
    ["FaRedo", "Replication and evaluation", "No independent evaluation of an end-to-end generative system against a tuned cascade; need shared benchmarks (RecIF-Bench)"],
    ["FaShieldAlt", "Governance of agents", "Attribution windows differ; chat becomes an ads signal (Meta, Dec 2025); autonomy boundaries are set by each company"]];
  for (let i = 0; i < 6; i++) {
    const [ic, h, b] = op[i];
    const x = 0.55 + (i % 3) * 4.17, y = 1.12 + Math.floor(i / 3) * 2.9, w = 3.9;
    card(s, x, y, w, 2.72);
    await iconCircle(s, ic, x + 0.2, y + 0.18, 0.55, i < 2 ? C.accent2 : C.accent1);
    line(s, h, { x: x + 0.88, y: y + 0.18, w: w - 1.0, h: 0.55 }, { fontSize: 17, bold: true, color: C.text2 });
    line(s, b, { x: x + 0.2, y: y + 0.85, w: w - 0.35, h: 1.8 }, { fontSize: 14.5, valign: "top" });
  }
  source(s, "Survey Section 8; Meta, Amazon and Alphabet Q3 2026 results; Pew Research Center (2025); Seer Interactive (2026); arXiv 2508.20900, 2512.24762.");

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[7].sec });
  title(s, "Conclusion");
  card(s, 0.55, 1.12, 12.25, 1.0, { fill: HX.lightBlue, line: HX.lightBlue, r: 0.1 });
  line(s, "The unit of competition moved from model architecture to !!system capability!!: hardware utilization + post-training + context engineering + automated iteration",
    { x: 0.75, y: 1.12, w: 11.9, h: 1.0 }, { fontSize: 17, bold: true });
  const pats = [["Cost moves far more than engagement", "Video-feed stay time +0.16–1.24% (pure generation 0.01–0.06%) next to OPEX −75–89%; transaction metrics ~1–27%, largest in generative retrieval for search"],
    ["LLM representations pay off at the cold start", "Reported online gains cluster in cold-start and fresh supply (PinFM, IDProxy, NoteLLM); no study compares use cases on equal terms"],
    ["Measured agent effects come from the supply side", "Consumer agents reach the most users but rarely disclose conversion; advertiser, engineer and feed-controller effects are self-reported and seldom incremental"]];
  pats.forEach(([h, b], i) => {
    const y = 2.32 + i * 1.08;
    circleNum(s, 0.7, y + 0.2, 0.55, i + 1, C.accent1, 17);
    line(s, h, { x: 1.45, y, w: 4.0, h: 0.95 }, { fontSize: 16.5, bold: true });
    line(s, b, { x: 5.5, y, w: 7.3, h: 0.95 }, { fontSize: 14.5 });
  });
  card(s, 0.55, 5.6, 12.25, 1.25);
  line(s, "The weakest part of the field is its evidence", { x: 0.75, y: 5.65, w: 11.9, h: 0.45 }, { fontSize: 18, bold: true, color: C.accent3 });
  line(s, "Nearly every number is self-reported; under a third of deep-read systems with online results state traffic and duration; 20 reporting issues. Evidence grades, the ledger and the checklist aim to make the next round of claims easier to compare and check.",
    { x: 0.75, y: 6.08, w: 11.9, h: 0.75 }, { fontSize: 14.5, valign: "top" });

  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: SECTIONS[7].sec });
  title(s, "Q & A");
  line(s, "Thanks for Listening!", { x: 0.55, y: 1.9, w: 12.25, h: 1.0 }, { fontSize: 40, bold: true, color: C.accent3, align: "center" });
  card(s, 2.4, 3.35, 8.55, 2.6, { fill: HX.rowAlt, line: HX.rowAlt, r: 0.12 });
  line(s, "Released with the survey", { x: 2.7, y: 3.5, w: 8, h: 0.45 }, { fontSize: 18, bold: true, color: C.accent2 });
  text(s, ["List of 515 sources with grades and citation counts", "Disclosure coding of the 78 deep-read systems",
    "11,154 OpenAlex venue records, topic filters, company matches and counts", "Scripts for the figures, the bibliography and the paper index"],
  { x: 2.7, y: 4.0, w: 8, h: 1.9 }, { fontSize: 15.5, after: 5 });
  line(s, "Self-reported company numbers are reported as each company's claims and have not been independently reproduced.", { x: 0.55, y: 6.3, w: 12.25, h: 0.4 }, { fontSize: 12.5, italic: true, color: HX.gray, align: "center" });

  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(APPLY_THEME);
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT, "slides:", pres.slides.length);
}

build().catch((e) => { console.error(e); process.exit(1); });
