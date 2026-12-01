// Builds the Phase 3 team deck: presentation/traffic_state_classification.pptx
//
//   cd presentation && npm install && node build_deck.js
//   soffice --headless --convert-to pdf traffic_state_classification.pptx   # PDF copy
//
// Numbers on the results slides are read from reports/results/metrics.csv (test rows of the
// official end-of-Phase-2 run), so re-running the official training updates the deck.
// Other numbers are quoted from the notebooks named in each slide's speaker notes.

const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const FIG = (f) => path.join(ROOT, "reports", "figures", f);
const OUT = path.join(__dirname, "traffic_state_classification.pptx");

// ---------------------------------------------------------------- theme
// Asphalt + traffic-signal palette. Green / amber / red are used ONLY for the three classes.
const THEME = {
  name: "Traffic Signal",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2329", // text
    lt1: "FFFFFF",
    dk2: "2A3038", // asphalt (dark slides)
    lt2: "F1F3F5", // light panel
    accent1: "0E7C86", // teal: "our models" / highlight
    accent2: "2E9E5B", // Free
    accent3: "E09B12", // Moderate
    accent4: "CC3D3D", // Heavy
    accent5: "8A949E", // neutral grey
    accent6: "F2C230", // lane yellow (on dark slides)
    hlink: "0E7C86",
    folHlink: "5B6770",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Traffic State Classification: Smart City Digital Twin";
pres.subject = "Forecasting each district's traffic state one hour ahead";
pres.author = "Hakan Cihan, Hamzeh Alrifai, Cemal Faruk Tuğrul, Mesut Kaan";
const C = pres.SchemeColor;

const W = 13.333;
const MX = 0.6; // side margin
const CW = W - 2 * MX; // content width

const TEAM = {
  M1: "Hakan Cihan",
  M2: "Hamzeh Alrifai",
  M3: "Cemal Faruk Tuğrul",
  M4: "Mesut Kaan",
};

// ---------------------------------------------------------------- data
function readMetrics() {
  const lines = fs.readFileSync(path.join(ROOT, "reports", "results", "metrics.csv"), "utf8").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  return lines.slice(1).map((l) => {
    const v = l.split(",");
    const o = {};
    head.forEach((h, i) => (o[h] = i === 0 || h === "split" ? v[i] : Number(v[i])));
    return o;
  }).filter((r) => r.split === "test");
}
const METRICS = readMetrics();
const M = Object.fromEntries(METRICS.map((r) => [r.model, r]));
const NAMES = {
  persistence: "Persistence", dummy: "Dummy", logreg: "Logistic Regression", knn: "k-NN",
  svm: "SVM (RBF)", decision_tree: "Decision Tree", random_forest: "Random Forest",
  xgboost: "XGBoost", lightgbm: "LightGBM", catboost: "CatBoost",
};
const f3 = (x) => x.toFixed(3);
const pct = (x) => (100 * x).toFixed(1) + "%";
const secs = (x) => Math.round(x) + " s";

// ---------------------------------------------------------------- layouts
const footer = { x: MX, y: 7.05, w: 8, h: 0.3, fontFace: THEME.bodyFontFace, fontSize: 10, color: C.text2 };
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { text: { text: "Traffic State Classification · Smart City Digital Twin", options: { ...footer, color: "8A949E" } } },
    {
      placeholder: {
        options: { name: "title", type: "title", x: MX, y: 0.35, w: 9.5, h: 0.85, fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
  ],
  slideNumber: { x: W - MX - 0.6, y: 7.05, w: 0.6, h: 0.3, fontFace: THEME.bodyFontFace, fontSize: 10, color: "8A949E", align: "right" },
});
pres.defineSlideMaster({
  title: "DARK",
  background: { color: C.text2 },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: MX, y: 0.35, w: 9.5, h: 0.85, fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.background1, align: "left", valign: "middle", margin: 0 },
        text: "",
      },
    },
  ],
  slideNumber: { x: W - MX - 0.6, y: 7.05, w: 0.6, h: 0.3, fontFace: THEME.bodyFontFace, fontSize: 10, color: "8A949E", align: "right" },
});

// ---------------------------------------------------------------- helpers
let objN = 0;
const id = (p) => `${p}_${++objN}`;

function newSlide(master, section, title, owner) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  if (owner) ownerTag(s, owner, master === "DARK");
  return s;
}

// Owner pill, top right: who presents this slide.
function ownerTag(s, m, dark) {
  const w = 2.3;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    objectName: id("owner_pill"), x: W - MX - w, y: 0.55, w, h: 0.45, rectRadius: 0.22,
    fill: { color: dark ? C.background1 : C.background2 }, line: { color: dark ? C.background1 : C.background2 },
  });
  s.addText([
    { text: m + "  ", options: { bold: true, color: C.accent1 } },
    { text: TEAM[m], options: { color: C.text1 } },
  ], { objectName: id("owner_text"), isTextBox: true, x: W - MX - w, y: 0.55, w, h: 0.45, fontSize: 12, align: "center", valign: "middle", margin: 0 });
}

function text(s, t, o) {
  s.addText(t, { isTextBox: true, fontSize: 16, color: C.text1, valign: "top", margin: 0, objectName: id("text"), ...o });
}

function bullets(s, items, o) {
  const runs = items.map((it, i) => {
    const parts = Array.isArray(it) ? it : [{ text: it }];
    return parts.map((p, j) => ({
      text: p.text,
      options: {
        bold: !!p.bold, color: p.color || C.text1,
        ...(j === 0 ? { bullet: { indent: 16 }, paraSpaceAfter: 9 } : {}),
        ...(j === parts.length - 1 && i < items.length - 1 ? { breakLine: true } : {}),
      },
    }));
  }).flat();
  s.addText(runs, { isTextBox: true, fontSize: 16, valign: "top", margin: 0, objectName: id("bullets"), ...o });
}

function card(s, x, y, w, h, fill) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    objectName: id("card"), x, y, w, h, rectRadius: 0.12,
    fill: { color: fill || C.background2 }, line: { color: fill || C.background2 },
  });
}

// Big number + caption
function stat(s, x, y, w, value, label, color) {
  text(s, value, { x, y, w, h: 0.8, fontSize: 40, bold: true, fontFace: THEME.headFontFace, color: color || C.accent1, valign: "bottom" });
  text(s, label, { x, y: y + 0.85, w, h: 0.6, fontSize: 13, color: C.text2 });
}

// Class "signal light" dot
function dot(s, x, y, d, color) {
  s.addShape(pres.shapes.OVAL, { objectName: id("dot"), x, y, w: d, h: d, fill: { color }, line: { color } });
}

function caption(s, t, o) {
  text(s, t, { fontSize: 11, color: "5B6770", italic: true, ...o });
}

function img(s, file, x, y, w, h, alt) {
  s.addImage({ path: FIG(file), x, y, w, h, altText: alt, objectName: id("figure") });
}

// Picture sized to a box while keeping its aspect ratio (PNG header read for the size).
function pngSize(file) {
  const b = fs.readFileSync(FIG(file));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
function imgFit(s, file, x, y, w, h, alt) {
  const p = pngSize(file);
  const r = Math.min(w / p.w, h / p.h);
  const iw = p.w * r, ih = p.h * r;
  img(s, file, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, alt);
}

const chartText = { catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", titleFontFace: "+mn-lt", legendFontFace: "+mn-lt" };
const chartQuiet = {
  ...chartText,
  catAxisLabelColor: "4A545E", valAxisLabelColor: "4A545E", catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  dataLabelFontSize: 11, dataLabelColor: "1F2329",
  valGridLine: { color: "E3E6E9", size: 0.75 }, catGridLine: { style: "none" },
  catAxisLineShow: false, valAxisLineShow: false,
};

// 3x3 confusion matrix drawn as shapes (row-normalised recall values).
function confusion(s, x, y, cell, vals, title) {
  const labels = ["Free", "Moderate", "Heavy"];
  const cls = [C.accent2, C.accent3, C.accent4];
  text(s, title, { x, y: y - 0.55, w: cell * 3 + 1.2, h: 0.4, fontSize: 16, bold: true });
  const gx = x + 1.2;
  labels.forEach((l, i) => {
    text(s, l, { x, y: y + i * cell, w: 1.1, h: cell, fontSize: 12, align: "right", valign: "middle", color: cls[i], bold: true });
    text(s, l, { x: gx + i * cell, y: y + 3 * cell + 0.05, w: cell, h: 0.3, fontSize: 12, align: "center", color: cls[i], bold: true });
  });
  vals.forEach((row, i) => row.forEach((v, j) => {
    const diag = i === j;
    // Shade by value: teal for the diagonal, grey-to-red for errors
    const fill = diag ? "0E7C86" : v >= 0.1 ? "F4C7C3" : v >= 0.04 ? "FBE5E3" : "F6F7F8";
    s.addShape(pres.shapes.RECTANGLE, { objectName: id("cm_cell"), x: gx + j * cell, y: y + i * cell, w: cell, h: cell, fill: { color: fill }, line: { color: "FFFFFF", width: 2 } });
    text(s, v.toFixed(2), { x: gx + j * cell, y: y + i * cell, w: cell, h: cell, fontSize: 18, bold: diag || v >= 0.1, align: "center", valign: "middle", color: diag ? C.background1 : C.text1 });
  }));
  text(s, "true ↓   predicted →", { x, y: y + 3 * cell + 0.05, w: 1.1, h: 0.3, fontSize: 10, color: "5B6770", align: "right" });
}

// ================================================================ SLIDES
// ---- 1. Title & team (M1)
pres.addSection({ title: "Introduction" });
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Introduction" });
  // Signal light motif
  [C.accent4, C.accent3, C.accent2].forEach((c, i) => dot(s, MX, 1.05 + i * 0.55, 0.38, c));
  text(s, "Traffic State Classification", { x: MX + 0.75, y: 0.95, w: 11, h: 0.9, fontSize: 44, bold: true, fontFace: THEME.headFontFace, color: C.background1 });
  text(s, "Forecasting each district's traffic state one hour ahead", { x: MX + 0.75, y: 1.85, w: 11, h: 0.5, fontSize: 22, color: C.accent6 });
  text(s, "Smart City Digital Twin dataset · classical ML vs. gradient boosting", { x: MX + 0.75, y: 2.4, w: 11, h: 0.4, fontSize: 16, color: "C9CED4" });

  const roles = [
    ["M1", "Data loading, config, Logistic Regression, results"],
    ["M2", "Target & time analysis, k-NN, SVM"],
    ["M3", "Features & leakage, Decision Tree, Random Forest"],
    ["M4", "Lag features, XGBoost, LightGBM, CatBoost"],
  ];
  const cw = (CW - 3 * 0.3) / 4;
  roles.forEach(([m, r], i) => {
    const x = MX + i * (cw + 0.3), y = 4.3;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("member_card"), x, y, w: cw, h: 2.0, rectRadius: 0.12, fill: { color: "353C46" }, line: { color: "353C46" } });
    text(s, m, { x: x + 0.25, y: y + 0.25, w: cw - 0.5, h: 0.35, fontSize: 14, bold: true, color: C.accent6 });
    text(s, TEAM[m], { x: x + 0.25, y: y + 0.6, w: cw - 0.5, h: 0.45, fontSize: 17, fit: "shrink", bold: true, color: C.background1, fontFace: THEME.headFontFace });
    text(s, r, { x: x + 0.25, y: y + 1.15, w: cw - 0.5, h: 0.7, fontSize: 13, color: "C9CED4" });
  });
  s.addNotes(
    "M1 (Hakan): Welcome. We forecast the traffic state of each city district one hour ahead: Free, Moderate or Heavy. " +
    "Each of us owns one part of the pipeline and presents the three slides for that part. Order: M2 problem, M1 dataset, M2 target, M3 features, M1 method, M4 models and results, M2 errors, M3 importance and discussion, M4 conclusion."
  );
}

// ---- 2. Problem (M2)
{
  const s = newSlide("CONTENT", "Introduction", "Why forecast traffic state one hour ahead?", "M2");
  bullets(s, [
    [{ text: "Act before congestion builds: ", bold: true }, { text: "re-route traffic, retime signals, add buses" }],
    [{ text: "One hour is actionable: ", bold: true }, { text: "long enough to respond, short enough to forecast well" }],
    [{ text: "A three-class state ", bold: true }, { text: "(Free / Moderate / Heavy) is what operators and drivers act on" }],
  ], { x: MX, y: 1.6, w: 5.6, h: 2.6, fontSize: 18 });

  // t -> t+1 diagram
  const y0 = 1.75, bx = 6.9;
  card(s, bx, y0, 2.4, 2.3);
  text(s, "Hour t", { x: bx + 0.2, y: y0 + 0.2, w: 2.0, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  text(s, "Everything known now: traffic, weather, transit, air quality, grid, district, calendar, past hours", { x: bx + 0.2, y: y0 + 0.65, w: 2.0, h: 1.5, fontSize: 13 });
  s.addShape(pres.shapes.RIGHT_ARROW, { objectName: id("arrow"), x: bx + 2.55, y: y0 + 0.85, w: 0.8, h: 0.55, fill: { color: C.accent5 }, line: { color: C.accent5 } });
  text(s, "model", { x: bx + 2.45, y: y0 + 1.45, w: 1.0, h: 0.3, fontSize: 11, color: "5B6770", align: "center" });
  card(s, bx + 3.5, y0, 2.4, 2.3);
  text(s, "Hour t + 1", { x: bx + 3.7, y: y0 + 0.2, w: 2.0, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  [["Free", C.accent2], ["Moderate", C.accent3], ["Heavy", C.accent4]].forEach(([l, c], i) => {
    dot(s, bx + 3.75, y0 + 0.82 + i * 0.45, 0.28, c);
    text(s, l, { x: bx + 4.15, y: y0 + 0.78 + i * 0.45, w: 1.6, h: 0.36, fontSize: 15, valign: "middle" });
  });

  card(s, MX, 4.75, CW, 1.75, "E7F2F3");
  text(s, "Task", { x: MX + 0.3, y: 4.95, w: 2, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  text(s, "One row = (district, hour t). Inputs are known at t; the label is the state at t + 1. " +
    "Current congestion, speed and volume are legal inputs, because the label comes from the next hour.",
    { x: MX + 0.3, y: 5.4, w: CW - 0.6, h: 0.9, fontSize: 16 });
  text(s, "The bar to beat is persistence: \"next hour = this hour\", which is already right 78% of the time.",
    { x: MX + 0.3, y: 5.95, w: CW - 0.6, h: 0.45, fontSize: 16, bold: true });
  s.addNotes(
    "M2 (Hamzeh): Traffic operators need to know where congestion will be soon, not where it is now. One hour gives time to act. " +
    "We frame it as classification: for every district and hour t, predict the state at t+1. Because the label is in the future, using the current measurements is not leakage. " +
    "The honest baseline is persistence, which already gets 78% because traffic is sticky; a model is only useful if it beats that.\n\n" +
    "Likely Q: Why classification, not regression on congestion? A: Operators act on states; we also keep the regression target in the data for future work.\n" +
    "Likely Q: Why one hour? A: It is the decision horizon for signal timing and re-routing; longer horizons are future work."
  );
}

// ---- 3. Dataset (M1)
pres.addSection({ title: "Data" });
{
  const s = newSlide("CONTENT", "Data", "Dataset: a synthetic smart-city digital twin", "M1");
  const st = [["3 years", "hourly, 2023–2025"], ["20", "districts (D01–D20)"], ["8", "tables joined"], ["520,802", "rows × 67 columns after joins"]];
  const sw = CW / 4;
  st.forEach(([v, l], i) => stat(s, MX + i * sw, 1.35, sw - 0.3, v, l));

  // Table join sketch
  const y = 3.35;
  card(s, MX, y, CW, 3.15);
  text(s, "How the tables join", { x: MX + 0.3, y: y + 0.2, w: 5, h: 0.4, fontSize: 16, bold: true });
  const hub = { x: MX + 4.6, y: y + 1.25, w: 2.9, h: 1.0 };
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("hub"), ...hub, rectRadius: 0.1, fill: { color: C.accent1 }, line: { color: C.accent1 } });
  text(s, [{ text: "traffic", options: { bold: true, breakLine: true } }, { text: "hour × district (main table)" }], { ...hub, fontSize: 14, color: C.background1, align: "center", valign: "middle" });
  const left = ["weather", "public transport", "air quality", "power grid"];
  left.forEach((t, i) => {
    const bx = MX + 0.4, by = y + 0.75 + i * 0.6;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("tbl"), x: bx, y: by, w: 2.4, h: 0.45, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: "C9CED4" } });
    text(s, t, { x: bx, y: by, w: 2.4, h: 0.45, fontSize: 13, align: "center", valign: "middle" });
    s.addShape(pres.shapes.LINE, { objectName: id("join"), x: bx + 2.4, y: by + 0.22, w: hub.x - bx - 2.4, h: hub.y + 0.5 - by - 0.22, line: { color: "A7AFB7", width: 1.25 } });
  });
  text(s, "same hour t, same district", { x: MX + 2.85, y: y + 2.8, w: 2.4, h: 0.3, fontSize: 11, color: "5B6770", italic: true });
  const right = [["districts", "static profile"], ["city events", "event at t + 1"], ["emergencies", "dispatches at t"]];
  right.forEach(([t, d], i) => {
    const bx = MX + 9.0, by = y + 0.75 + i * 0.8;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("tbl"), x: bx, y: by, w: 2.6, h: 0.6, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: "C9CED4" } });
    text(s, [{ text: t, options: { bold: true, breakLine: true } }, { text: d, options: { fontSize: 11, color: "5B6770" } }], { x: bx, y: by, w: 2.6, h: 0.6, fontSize: 13, align: "center", valign: "middle" });
    s.addShape(pres.shapes.LINE, { objectName: id("join"), x: hub.x + hub.w, y: hub.y + 0.5, w: bx - hub.x - hub.w, h: by + 0.3 - hub.y - 0.5, flipV: by + 0.3 < hub.y + 0.5, line: { color: "A7AFB7", width: 1.25 } });
  });
  caption(s, "Source: Kaggle “Smart City Digital Twin Ecosystem Dataset”. Fully simulated, so patterns are cleaner than in real cities.",
    { x: MX, y: 6.6, w: CW, h: 0.3 });
  s.addNotes(
    "M1 (Hakan): The data is a simulated digital twin of a city: 20 districts, every hour for 3 years. " +
    "The main table is traffic. We join weather, public transport, air quality and power grid on the same hour and district, plus the static district profile, scheduled city events for the next hour, and emergency dispatches in the current hour. " +
    "After cleaning duplicates and joining we have about 520 thousand rows and 67 columns. Important: it is synthetic, which we come back to in the discussion.\n\n" +
    "Likely Q: Why join so many tables? A: They are all known at hour t, so they are fair inputs; the trees tell us later which ones matter.\n" +
    "Likely Q: What about missing values? A: About 1% per table, always whole-row sensor failures; imputed by median / most frequent."
  );
}

// ---- 4. Target (M2)
{
  const s = newSlide("CONTENT", "Data", "Target: sticky, except at rush-hour edges", "M2");
  // Thresholds strip
  text(s, "Derived from congestion_index at t + 1", { x: MX, y: 1.4, w: 4.2, h: 0.35, fontSize: 15, bold: true });
  const seg = [["Free", "< 25", C.accent2, 0.521], ["Moderate", "25–50", C.accent3, 0.311], ["Heavy", "≥ 50", C.accent4, 0.168]];
  const sx = MX, sy = 1.85, sw = 4.2;
  let cx = sx;
  seg.forEach(([l, r, c, p]) => {
    const w = sw * p;
    s.addShape(pres.shapes.RECTANGLE, { objectName: id("class_bar"), x: cx, y: sy, w, h: 0.55, fill: { color: c }, line: { color: "FFFFFF", width: 1.5 } });
    text(s, Math.round(p * 100) + "%", { x: cx, y: sy, w, h: 0.55, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
    cx += w;
  });
  seg.forEach(([l, r, c], i) => {
    dot(s, sx, 2.6 + i * 0.4, 0.22, c);
    text(s, [{ text: l + "  ", options: { bold: true } }, { text: "congestion " + r, options: { color: "5B6770" } }], { x: sx + 0.35, y: 2.55 + i * 0.4, w: 3.8, h: 0.32, fontSize: 14, valign: "middle" });
  });
  bullets(s, [
    [{ text: "Imbalanced 3 : 1 ", bold: true }, { text: "→ macro-F1 is our main metric" }],
    [{ text: "Sticky: ", bold: true }, { text: "87% of Free, 67% of Moderate, 72% of Heavy hours keep their state" }],
    [{ text: "Persistence fails in 6 hours ", bold: true }, { text: "(06, 07, 10, 16, 20, 23): right only ~40% there, 91% elsewhere" }],
    [{ text: "No drift ", bold: true }, { text: "between train / val / test (Heavy 16.8 / 16.6 / 17.1%)" }],
  ], { x: MX, y: 3.95, w: 4.3, h: 2.9, fontSize: 15 });
  imgFit(s, "02_persistence_by_hour.png", 5.2, 1.35, W - MX - 5.2, 5.0, "Stacked bars per target hour: share of rows where the state stays the same, escalates or de-escalates. Six transition hours drop to about 40% same state.");
  caption(s, "Training split, notebook 02. Grey = persistence right; orange/blue = state changes.", { x: 5.2, y: 6.45, w: W - MX - 5.2, h: 0.3 });
  s.addNotes(
    "M2 (Hamzeh): The raw data has no state column, so we cut next hour's congestion index at 25 and 50. Free is half the data, Heavy only 17%, so we report macro-F1. " +
    "The state is sticky: most hours keep the state they had. But look at the chart: in six hours (night/day switch at 06 and 23, rush-hour start and end at 07, 10, 16, 20) persistence is right only about 40% of the time. These hours hold two thirds of all persistence errors, so this is exactly where a model can win. " +
    "The class mix does not drift between train, validation and test, so the chronological split is fair.\n\n" +
    "Likely Q: Why 25 and 50? A: Fixed in Phase 1 to give three usable classes (52/31/17%) on the 0–120 index; they live in configs/config.yaml and can be changed.\n" +
    "Likely Q: Is 17% Heavy enough? A: Yes for trees and boosting; for the SVMs class_weight='balanced' even lowered macro-F1 slightly."
  );
}

// ---- 5. Features & leakage (M3)
{
  const s = newSlide("CONTENT", "Data", "Features, time patterns and leakage", "M3");
  // Left: leakage check as native chart
  text(s, "Leakage test: a depth-2 tree only matches persistence", { x: MX, y: 1.4, w: 6.2, h: 0.4, fontSize: 16, bold: true });
  s.addChart(pres.charts.BAR, [{ name: "Validation accuracy (%)", labels: ["Majority class", "Persistence", "Decision tree, depth 2"], values: [52.2, 78.2, 78.3] }], {
    objectName: id("chart"), x: MX, y: 1.85, w: 6.2, h: 2.6, barDir: "bar",
    chartColors: ["8A949E"], showValue: true, dataLabelFormatCode: '0.0"%"', dataLabelPosition: "outEnd",
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25, showLegend: false, ...chartQuiet,
    catAxisOrientation: "maxMin",
  });
  caption(s, "A leaky feature would push the tree towards 100%. It splits on current congestion at ≈25 and ≈52, i.e. it re-learns persistence.", { x: MX, y: 4.5, w: 6.2, h: 0.5 });

  // Right: findings cards
  const rx = 7.3, rw = W - MX - rx;
  const items = [
    ["No future information", "Every input is aligned to hour t; city events correctly mark t + 1. Nothing dropped for leakage."],
    ["Hour of day drives the label", "Night ≈ 100% Free; weekday rush hours 61–63% Heavy; weekends have no rush peaks; no monthly seasonality."],
    ["13 redundant columns dropped", "Exact copies (e.g. feels-like vs. temperature, grid stress vs. load) and 4 uninformative sensor-status columns."],
    ["Missing ≈ 1% per table", "Always a full sensor failure, random w.r.t. the label; imputed in the pipeline."],
  ];
  items.forEach(([h, b], i) => {
    const y = 1.4 + i * 1.32;
    card(s, rx, y, rw, 1.18);
    text(s, h, { x: rx + 0.25, y: y + 0.12, w: rw - 0.5, h: 0.35, fontSize: 15, bold: true, color: C.accent1 });
    text(s, b, { x: rx + 0.25, y: y + 0.48, w: rw - 0.5, h: 0.65, fontSize: 13 });
  });
  card(s, MX, 5.2, 6.2, 1.3, "E7F2F3");
  text(s, "Why can a deeper tree reach ~92% then? Calendar + district alone give ~84%; adding the current state gives ~91%. The simulator's daily profile is very regular: “congestion now + hour” tells where traffic is heading.",
    { x: MX + 0.25, y: 5.35, w: 5.7, h: 1.05, fontSize: 14 });
  s.addNotes(
    "M3 (Cemal): Before modelling we checked for future information. A depth-2 tree scores 78.3%, the same as persistence, and its splits sit at the label thresholds. A leak would push it towards 100%. We also checked the time alignment of every joined table. " +
    "Hour of day is the strongest time driver: nights are always Free, weekday rush hours are mostly Heavy, weekends have no rush. " +
    "We dropped 13 columns that are exact copies of others or carry no signal, and we kept current congestion, speed and volume on purpose. " +
    "The big jump of deeper trees to 92% is not a leak: calendar and district alone already reach 84%.\n\n" +
    "Likely Q: How do you know there is no leak? A: Depth-2 test, single-feature t vs t+1 correlation check, and exact timestamp alignment checks of each table.\n" +
    "Likely Q: Why drop columns tree models could ignore? A: Smaller, cleaner feature set; validation score unchanged."
  );
}

// ---- 6. Method (M1)
pres.addSection({ title: "Method" });
{
  const s = newSlide("CONTENT", "Method", "Method: one pipeline, a chronological split", "M1");
  // Pipeline steps
  const steps = [
    ["Label", "state of congestion at t + 1 (Free / Moderate / Heavy)"],
    ["Join", "7 context tables on (hour t, district)"],
    ["Features", "time (hour, weekday, month) + lags t-1, t-2, t-24, t-168 and 3 h / 24 h rolling means, past only"],
    ["Preprocess", "impute missing, one-hot categoricals, scale for linear / distance models"],
  ];
  const sw = (CW - 3 * 0.25) / 4;
  steps.forEach(([h, b], i) => {
    const x = MX + i * (sw + 0.25), y = 1.45;
    card(s, x, y, sw, 1.85);
    s.addShape(pres.shapes.OVAL, { objectName: id("step_num"), x: x + 0.2, y: y + 0.2, w: 0.42, h: 0.42, fill: { color: C.accent1 }, line: { color: C.accent1 } });
    text(s, String(i + 1), { x: x + 0.2, y: y + 0.2, w: 0.42, h: 0.42, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
    text(s, h, { x: x + 0.75, y: y + 0.22, w: sw - 0.9, h: 0.4, fontSize: 16, bold: true, valign: "middle" });
    text(s, b, { x: x + 0.2, y: y + 0.8, w: sw - 0.4, h: 1.0, fontSize: 13 });
  });

  // Split timeline
  const ty = 4.0;
  text(s, "Chronological split 70 / 10 / 20 (never shuffled)", { x: MX, y: ty - 0.05, w: 8, h: 0.4, fontSize: 16, bold: true });
  const parts = [
    ["Train", "Jan 2023–Feb 2025", "364,528 rows", 0.7, "4A545E"],
    ["Val", "Feb–May 2025", "52,057 rows", 0.1, "8A949E"],
    ["Test", "May–Dec 2025", "104,177 rows", 0.2, "0E7C86"],
  ];
  let x = MX;
  parts.forEach(([n, d, r, p, col]) => {
    const w = CW * p - 0.06;
    s.addShape(pres.shapes.RECTANGLE, { objectName: id("split"), x, y: ty + 0.5, w, h: 0.75, fill: { color: col }, line: { color: col } });
    text(s, n, { x: x + 0.12, y: ty + 0.5, w: w - 0.2, h: 0.75, fontSize: 16, bold: true, color: C.background1, valign: "middle" });
    text(s, [{ text: d, options: { breakLine: true } }, { text: r, options: { color: "5B6770" } }], { x, y: ty + 1.33, w, h: 0.6, fontSize: 12 });
    x += CW * p;
  });
  card(s, MX, 6.0, CW, 0.85, "E7F2F3");
  text(s, [
    { text: "Why not random? ", options: { bold: true, color: C.accent1 } },
    { text: "Neighbouring hours are near-copies; shuffling puts the future in the training set and inflates scores. We also drop the last hour before each cut-off so no label comes from the next split. Tuning on val; test used once." },
  ], { x: MX + 0.25, y: 6.07, w: CW - 0.5, h: 0.72, fontSize: 14, valign: "middle" });
  s.addNotes(
    "M1 (Hakan): Every model uses the same pipeline from src/. The label is next hour's state. We join the context tables on the current hour and district, add calendar features and M4's lag and rolling features (computed per district, looking backwards only), then impute, one-hot encode, and scale where the model needs it. " +
    "The split is by time: the oldest 70% for training, then 10% validation, then the newest 20% as test. A random split would let the model see hours right next to the test hours, which is cheating for a forecast. Since the label comes from t+1, we also drop the last hour before each cut-off. All tuning used validation; the test set was used once, in the official run.\n\n" +
    "Likely Q: Why not cross-validation? A: Time-series CV is possible, but one long chronological hold-out (7 months, 104k rows) is already stable; validation and test scores differ by < 0.005.\n" +
    "Likely Q: Do lag features leak? A: No, they look only backwards, and a unit test checks that no lag uses future rows."
  );
}

// ---- 7. Models overview (M4)
pres.addSection({ title: "Results" });
{
  const s = newSlide("CONTENT", "Results", "Models: from a simple rule to boosting", "M4");
  const fam = [
    ["Baseline", "Dummy, Persistence", "majority class; next hour = this hour"],
    ["Linear", "Logistic Regression", "tuned C, class weights"],
    ["Distance", "k-NN, SVM", "k = 31; RBF kernel, C / γ grid"],
    ["Trees", "Decision Tree, Random Forest", "depth 12; 25 trees, depth 25"],
    ["Boosting", "XGBoost, LightGBM, CatBoost", "learning rate, depth / leaves, early stopping"],
  ];
  const fw = (CW - 4 * 0.35) / 5;
  fam.forEach(([h, m, d], i) => {
    const x = MX + i * (fw + 0.35), y = 1.5;
    const last = i === fam.length - 1;
    card(s, x, y, fw, 2.5, last ? C.accent1 : C.background2);
    text(s, h, { x: x + 0.2, y: y + 0.2, w: fw - 0.4, h: 0.45, fontSize: 18, bold: true, fontFace: THEME.headFontFace, color: last ? C.background1 : C.accent1 });
    text(s, m, { x: x + 0.2, y: y + 0.75, w: fw - 0.4, h: 0.8, fontSize: 15, bold: true, color: last ? C.background1 : C.text1 });
    text(s, d, { x: x + 0.2, y: y + 1.55, w: fw - 0.4, h: 0.85, fontSize: 12, color: last ? "E7F2F3" : "5B6770" });
    if (i < fam.length - 1) s.addShape(pres.shapes.RIGHT_ARROW, { objectName: id("arrow"), x: x + fw + 0.05, y: y + 1.05, w: 0.25, h: 0.35, fill: { color: "C9CED4" }, line: { color: "C9CED4" } });
  });

  text(s, "How the boosting models work and were tuned", { x: MX, y: 4.4, w: 8, h: 0.4, fontSize: 18, bold: true });
  bullets(s, [
    "Trees are built one after another; each new tree corrects the errors of the ones before",
    "Tuned on the validation set: learning rate and depth / number of leaves",
    "Number of trees chosen by early stopping on validation; the test set is never used for tuning",
    "Every tuned setting is registered in src/models.py, so one command (python -m src.train) reproduces all results",
  ], { x: MX, y: 4.9, w: CW, h: 2.0, fontSize: 16 });
  s.addNotes(
    "M4 (Mesut): We compared five model families of increasing flexibility. Two baselines: the majority class and persistence. Then Logistic Regression, the distance-based k-NN and SVM, single trees and random forests, and three gradient-boosting libraries. " +
    "Boosting builds trees one after another, each fixing the mistakes of the previous ones. We tuned learning rate and tree size on validation and let early stopping on validation choose the number of trees.\n\n" +
    "Likely Q: Why three boosting libraries? A: They differ in how they grow trees and handle categories; comparing them shows the result is not library-specific.\n" +
    "Likely Q: Did you tune the test set? A: No. Tuning used validation only; the test set was used once in the official run."
  );
}

// ---- 8. Leaderboard (M4)
{
  const s = newSlide("CONTENT", "Results", "Every model beats persistence; boosting leads", "M4");
  const order = METRICS.slice().sort((a, b) => b.macro_f1 - a.macro_f1);
  s.addChart(pres.charts.BAR, [{ name: "Macro-F1 (test)", labels: order.map((r) => NAMES[r.model] || r.model), values: order.map((r) => Number(r.macro_f1.toFixed(3))) }], {
    objectName: id("chart"), x: MX, y: 1.35, w: 7.4, h: 5.45, barDir: "bar", barGapWidthPct: 45,
    chartColors: order.map((r) => ["xgboost", "lightgbm", "catboost"].includes(r.model) ? HEX.accent1 : r.model === "persistence" ? HEX.accent4 : r.model === "dummy" ? "C9CED4" : "8A949E"),
    showValue: true, dataLabelFormatCode: "0.000", dataLabelPosition: "outEnd",
    valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
    showLegend: false, showTitle: true, title: "Macro-F1 on the test set (May–Dec 2025)", titleFontSize: 13, titleColor: "4A545E",
    catAxisOrientation: "maxMin", ...chartQuiet,
  });

  const rx = 8.4, rw = W - MX - rx;
  const best = M.catboost, lgb = M.lightgbm, rf = M.random_forest, per = M.persistence;
  stat(s, rx, 1.35, rw, f3(best.macro_f1), `macro-F1 for the 3 boosters (tied), ${pct(best.accuracy)} accuracy`);
  stat(s, rx, 2.95, rw, "+" + f3(best.macro_f1 - per.macro_f1), `over persistence (${f3(per.macro_f1)} macro-F1, ${pct(per.accuracy)} accuracy)`, C.accent4);
  card(s, rx, 4.6, rw, 2.2);
  bullets(s, [
    `LightGBM: same score in ${secs(lgb.fit_seconds)} vs. ${secs(best.fit_seconds)} for CatBoost`,
    `Random Forest is within ${f3(best.macro_f1 - rf.macro_f1)} at ${secs(rf.fit_seconds)}`,
    "Validation and test scores differ by < 0.005",
  ], { x: rx + 0.25, y: 4.8, w: rw - 0.5, h: 1.9, fontSize: 14 });
  s.addNotes(
    "M4 (Mesut): This is the test-set leaderboard from the official run. Every model beats persistence, even Logistic Regression. " +
    `The three boosters are tied at ${f3(best.macro_f1)} macro-F1 and ${pct(best.accuracy)} accuracy, ${f3(best.macro_f1 - per.macro_f1)} above persistence. ` +
    `LightGBM gets the same score about ${(best.fit_seconds / lgb.fit_seconds).toFixed(1)}x faster than CatBoost, and Random Forest is only ${f3(best.macro_f1 - rf.macro_f1)} behind at a fraction of the training time. ` +
    "There is a clear ladder: rule < linear < distance < trees ≈ boosting.\n\n" +
    "Likely Q: Are the boosters really tied? A: Yes, differences are below 0.001, far inside day-to-day noise (bootstrap intervals about ±0.008).\n" +
    "Likely Q: Why is the gap trees-vs-boosting so small? A: One deep tree already captures the regular daily profile of the synthetic data; there is little left to add."
  );
}

// ---- 9. Confusion matrices (M2)
{
  const s = newSlide("CONTENT", "Results", "Errors: Moderate is the boundary class", "M2");
  // Values read from reports/figures/cm_catboost.png and cm_logreg.png (official run, test, row-normalised).
  confusion(s, MX, 2.0, 1.05, [[0.96, 0.04, 0.00], [0.08, 0.90, 0.02], [0.00, 0.10, 0.90]], `Best: CatBoost (macro-F1 ${f3(M.catboost.macro_f1)})`);
  confusion(s, MX + 4.75, 2.0, 1.05, [[0.92, 0.08, 0.00], [0.12, 0.84, 0.05], [0.01, 0.16, 0.83]], `Weakest learned: LogReg (${f3(M.logreg.macro_f1)})`);
  caption(s, "Test set, share of each true class (rows sum to 1).", { x: MX, y: 5.95, w: 9, h: 0.3 });

  const rx = 10.05, rw = W - MX - rx;
  card(s, rx, 1.45, rw, 4.6);
  bullets(s, [
    [{ text: "Errors are between neighbours: ", bold: true }, { text: "Free and Heavy are almost never confused" }],
    [{ text: "Heavy under-called as Moderate: ", bold: true }, { text: "10% CatBoost, 16% LogReg, 26% persistence (val)" }],
    [{ text: "Gains come from the 6 transition hours: ", bold: true }, { text: "SVM 85% vs. persistence 41% there" }],
  ], { x: rx + 0.25, y: 1.7, w: rw - 0.5, h: 4.2, fontSize: 15 });
  s.addNotes(
    "M2 (Hamzeh): Left is the best model, CatBoost; right the weakest learned model, Logistic Regression. Rows are the true class. " +
    "Almost all mistakes are between neighbouring classes; Free is practically never confused with Heavy. Moderate is the hardest class because it sits between the other two. " +
    "The costly error is calling a Heavy hour Moderate: 10% for CatBoost, 16% for LogReg, and about 26% for persistence. " +
    "Most of the gain over persistence comes from the six transition hours from slide 4: there the RBF SVM is right 85% of the time against 41% for persistence (validation, notebook 06).\n\n" +
    "Likely Q: Could you trade Moderate errors for Heavy recall? A: Yes, with class weights or a lower Heavy threshold; listed as future work.\n" +
    "Likely Q: Why is LogReg weakest? A: The hour effect is non-linear (two rush blocks, wraps at midnight); a linear model can't express it from the raw hour."
  );
}

// ---- 10. Feature importance (M3)
{
  const s = newSlide("CONTENT", "Results", "Feature importance: hour of day leads", "M3");
  imgFit(s, "07_feature_importance.png", MX, 1.3, 8.4, 3.6, "Random forest feature importance, top 12 by permutation. Left: impurity (MDI) on train. Right: permutation drop in validation macro-F1. Hour dominates with 0.081.");
  caption(s, "Random Forest, notebook 07. Left: impurity on train. Right: drop in validation macro-F1 when a column is shuffled.", { x: MX, y: 4.95, w: 8.4, h: 0.3 });
  const rx = 9.4, rw = W - MX - rx;
  stat(s, rx, 1.35, rw, "0.081", "macro-F1 lost when hour is shuffled: 8× more than any other column");
  card(s, rx, 3.0, rw, 2.25);
  bullets(s, [
    "Methods agree only moderately (rank ρ = 0.75)",
    "Current congestion, speed, volume: high by impurity, ≤ 0.004 by permutation",
  ], { x: rx + 0.25, y: 3.2, w: rw - 0.5, h: 1.95, fontSize: 14 });
  card(s, MX, 5.5, CW, 1.1, "E7F2F3");
  text(s, [
    { text: "Lesson: ", options: { bold: true, color: C.accent1 } },
    { text: "“unimportant by permutation” can mean “redundant”, not “useless”. Current traffic and its lags carry the same information, so shuffling one costs little. Lags tell the model where traffic is heading, which overlaps with the hour." },
  ], { x: MX + 0.25, y: 5.6, w: CW - 0.5, h: 0.9, fontSize: 14, valign: "middle" });
  s.addNotes(
    "M3 (Cemal): We compared two importance methods on the Random Forest. Impurity is measured on training data; permutation measures how much validation macro-F1 drops when we shuffle one column. " +
    "Both put hour of day first. Shuffling the hour costs 0.081 macro-F1, eight times more than any other column. " +
    "The big disagreement is current traffic: impurity ranks congestion, speed and volume high, but shuffling any one of them barely hurts, because the others and their lags carry the same information. So low permutation importance means redundant, not useless.\n\n" +
    "Likely Q: Which method do you trust? A: Permutation for 'what the model needs on unseen data', impurity only as a hint; impurity is biased to continuous columns.\n" +
    "Likely Q: Then why not drop congestion? A: Permutation of one column can't show the value of a correlated group; current congestion alone already gives ~78% (the depth-2 tree on slide 5)."
  );
}

// ---- 11. Discussion (M3)
pres.addSection({ title: "Discussion" });
{
  const s = newSlide("CONTENT", "Discussion", "Discussion: surprises and limits", "M3");
  const cols = [
    ["Surprises", C.accent1, [
      "A single depth-12 tree is within 0.008 of boosting",
      "Lag features changed scores by < 0.001: current congestion, speed and volume are already inputs",
      "92% looked like a leak, but calendar + district alone reach ~84%",
    ]],
    ["Limits of synthetic data", C.accent4, [
      "Patterns are step-like and identical every weekday; real traffic is noisier",
      "Bus occupancy is capped at 150% in 49% of rows (generator saturation)",
      "No seasonality, no drift: real data would need retraining over time",
      "Scores here are an upper bound for a real deployment",
    ]],
  ];
  const cw = (CW - 0.4) / 2;
  cols.forEach(([h, col, items], i) => {
    const x = MX + i * (cw + 0.4), y = 1.45;
    card(s, x, y, cw, 4.4);
    dot(s, x + 0.3, y + 0.33, 0.3, col);
    text(s, h, { x: x + 0.75, y: y + 0.25, w: cw - 1, h: 0.45, fontSize: 20, bold: true, fontFace: THEME.headFontFace });
    bullets(s, items, { x: x + 0.3, y: y + 1.0, w: cw - 0.6, h: 3.2, fontSize: 17 });
  });
  card(s, MX, 6.05, CW, 0.75, "E7F2F3");
  text(s, [
    { text: "Takeaway: ", options: { bold: true, color: C.accent1 } },
    { text: "the pipeline would carry over to a real city; the 92% would probably not." },
  ], { x: MX + 0.25, y: 6.05, w: CW - 0.5, h: 0.75, fontSize: 16, valign: "middle" });
  s.addNotes(
    "M3 (Cemal): Three surprises. First, a single tree of depth 12 is almost as good as boosting. Second, M4's lag features barely changed the scores, because the current-hour measurements already summarise the recent past. Third, 92% accuracy looked suspicious, but our checks showed calendar and district alone reach 84%: the simulator is very regular. " +
    "That is also the main limit: the data is synthetic. Every weekday looks the same, bus occupancy saturates at 150%, there is no seasonality or drift. On real sensor data we would expect lower scores and would need to retrain over time.\n\n" +
    "Likely Q: Would this work in a real city? A: The pipeline would, the scores would not transfer; we would expect real data to be noisier and to drift.\n" +
    "Likely Q: How would you detect drift? A: Monitor the class mix and persistence accuracy per month, as notebook 02 did for train / val / test."
  );
}

// ---- 12. Conclusion (M4)
{
  const s = newSlide("DARK", "Discussion", "Conclusion & future work", "M4");
  const lgb = M.lightgbm, best = M.catboost, per = M.persistence;
  const cw = (CW - 0.5) / 2;
  const cols = [
    ["Conclusion", [
      `Boosting reaches ${pct(best.accuracy)} accuracy and ${f3(best.macro_f1)} macro-F1 one hour ahead`,
      `+${f3(best.macro_f1 - per.macro_f1)} macro-F1 over persistence; the gain comes from rush-hour transitions`,
      `LightGBM is the best accuracy / speed trade-off (${secs(lgb.fit_seconds)} fit)`,
      "Hour of day plus the current traffic state carry most of the signal",
    ]],
    ["Future work", [
      "CatBoost with native categorical features",
      "Longer horizons (3 h, 6 h)",
      "Class weights / threshold tuning for the Heavy class",
      "Real (non-synthetic) sensor data",
    ]],
  ];
  cols.forEach(([h, items], i) => {
    const x = MX + i * (cw + 0.5), y = 1.5;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("card"), x, y, w: cw, h: 4.6, rectRadius: 0.12, fill: { color: "353C46" }, line: { color: "353C46" } });
    text(s, h, { x: x + 0.35, y: y + 0.3, w: cw - 0.7, h: 0.5, fontSize: 22, bold: true, fontFace: THEME.headFontFace, color: C.accent6 });
    bullets(s, items.map((t) => [{ text: t, color: C.background1 }]), { x: x + 0.35, y: y + 1.05, w: cw - 0.7, h: 3.4, fontSize: 17 });
  });
  [C.accent4, C.accent3, C.accent2].forEach((c, i) => dot(s, MX + i * 0.45, 6.5, 0.3, c));
  text(s, "Thank you. Questions?", { x: MX + 1.5, y: 6.42, w: 6, h: 0.45, fontSize: 18, bold: true, color: C.background1, valign: "middle" });
  s.addNotes(
    `M4 (Mesut): To conclude: gradient boosting forecasts next hour's traffic state with ${pct(best.accuracy)} accuracy and ${f3(best.macro_f1)} macro-F1, clearly above the persistence rule. ` +
    "The gain comes from the rush-hour transitions that persistence cannot see. LightGBM gives the same score as CatBoost in a fraction of the time. " +
    "Next steps: native categorical handling in CatBoost, longer horizons, tuning for Heavy recall, and above all testing on real sensor data.\n\n" +
    "Likely Q: Which model would you deploy? A: LightGBM: tied best score, fastest booster to retrain.\n" +
    "Likely Q: What would change on a 6-hour horizon? A: Current traffic would matter less and calendar more; we expect scores closer to the calendar-only ~84%."
  );
}

// ---------------------------------------------------------------- write + theme colors
// pptxgenjs writes Office's stock palette; replace it with THEME so scheme colors resolve to ours.
async function applyTheme(file) {
  const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(file), { createFolders: false });
  const part = "ppt/theme/theme1.xml";
  const slots = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
  const scheme = `<a:clrScheme name="${THEME.name}">` + slots.map((k) => `<a:${k}><a:srgbClr val="${HEX[k]}"/></a:${k}>`).join("") + "</a:clrScheme>";
  let xml = await zip.file(part).async("string");
  xml = xml.replace(/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/, () => scheme)
    .replace(/(<a:(?:theme|fontScheme)\b[^>]*?\bname=")[^"]*"/g, (_, h) => `${h}${THEME.name}"`);
  zip.file(part, xml);
  // pptxgenjs writes crossesAt="autoZero", which PowerPoint rejects; the valid form is <c:crosses val="autoZero"/>.
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/charts\/chart\d+\.xml$/.test(n))) {
    const c = await zip.file(f).async("string");
    zip.file(f, c.replace(/<c:crossesAt val="autoZero"\/>/g, '<c:crosses val="autoZero"/>'));
  }
  // Drop folder entries (some cloud services fail to open zips that contain them).
  for (const [n, f] of Object.entries(zip.files)) if (f.dir) delete zip.files[n];
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT);
  console.log("wrote " + path.relative(ROOT, OUT));
})();
