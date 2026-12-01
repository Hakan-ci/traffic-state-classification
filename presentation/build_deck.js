// Builds the Phase 3 team deck: presentation/traffic_state_classification.pptx
//
//   cd presentation && npm install && node build_deck.js
//   node build_deck.js --tr                                                  # Turkish: ..._tr.pptx
//   soffice --headless --convert-to pdf traffic_state_classification.pptx   # PDF copy
//
// Every visible string is written as L("English", "Türkçe"), so both languages share one layout.
//
// Numbers on the results slides are read from reports/results/metrics.csv (test rows of the
// official end-of-Phase-2 run), so re-running the official training updates the deck.
// Other numbers are quoted from the notebooks named in each slide's speaker notes.

const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const FIG = (f) => path.join(ROOT, "reports", "figures", f);
const TR = process.argv.includes("--tr");
const L = (en, tr) => (TR ? tr : en);
const OUT = path.join(__dirname, TR ? "traffic_state_classification_tr.pptx" : "traffic_state_classification.pptx");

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
pres.title = L("Traffic State Classification: Smart City Digital Twin", "Trafik Durumu Sınıflandırması: Akıllı Şehir Dijital İkizi");
pres.subject = L("Forecasting each district's traffic state one hour ahead", "Her bölgenin trafik durumunu bir saat önceden tahmin etmek");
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
  persistence: L("Persistence", "Kalıcılık"), dummy: L("Dummy", "Dummy (çoğunluk)"), logreg: L("Logistic Regression", "Lojistik Regresyon"), knn: "k-NN",
  svm: "SVM (RBF)", decision_tree: L("Decision Tree", "Karar Ağacı"), random_forest: L("Random Forest", "Rastgele Orman"),
  xgboost: "XGBoost", lightgbm: "LightGBM", catboost: "CatBoost",
};
const f3 = (x) => x.toFixed(3);
const pct = (x) => L((100 * x).toFixed(1) + "%", "%" + (100 * x).toFixed(1));
const P = (v) => L(v + "%", "%" + v); // Turkish puts % before the number
const secs = (x) => Math.round(x) + " s";

// ---------------------------------------------------------------- layouts
const footer = { x: MX, y: 7.05, w: 8, h: 0.3, fontFace: THEME.bodyFontFace, fontSize: 10, color: C.text2 };
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { text: { text: L("Traffic State Classification · Smart City Digital Twin", "Trafik Durumu Sınıflandırması · Akıllı Şehir Dijital İkizi"), options: { ...footer, color: "8A949E" } } },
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
  s.addText(TEAM[m], { bold: true, color: C.text1, objectName: id("owner_text"), isTextBox: true, x: W - MX - w, y: 0.55, w, h: 0.45, fontSize: 12, align: "center", valign: "middle", margin: 0 });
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
  const labels = [L("Free", "Serbest"), L("Moderate", "Orta"), L("Heavy", "Yoğun")];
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
  text(s, L("true ↓   predicted →", "gerçek ↓   tahmin →"), { x, y: y + 3 * cell + 0.05, w: 1.1, h: 0.3, fontSize: 10, color: "5B6770", align: "right" });
}

// ================================================================ SLIDES
// ---- 1. Title & team (M1)
const SEC = { intro: L("Introduction", "Giriş"), data: L("Data", "Veri"), method: L("Method", "Yöntem"), results: L("Results", "Sonuçlar"), disc: L("Discussion", "Tartışma") };
const FREE = L("Free", "Serbest"), MOD = L("Moderate", "Orta"), HEAVY = L("Heavy", "Yoğun");
pres.addSection({ title: SEC.intro });
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: SEC.intro });
  // Signal light motif
  [C.accent4, C.accent3, C.accent2].forEach((c, i) => dot(s, MX, 1.05 + i * 0.55, 0.38, c));
  text(s, L("Traffic State Classification", "Trafik Durumu Sınıflandırması"), { x: MX + 0.75, y: 0.95, w: 11.5, h: 0.9, fontSize: 44, bold: true, fontFace: THEME.headFontFace, color: C.background1 });
  text(s, L("Forecasting each district's traffic state one hour ahead", "Her bölgenin trafik durumunu bir saat önceden tahmin etmek"), { x: MX + 0.75, y: 1.85, w: 11, h: 0.5, fontSize: 22, color: C.accent6 });

  const roles = [
    ["M1", L("Data loading, config, Logistic Regression, results", "Veri yükleme, yapılandırma, Lojistik Regresyon, sonuçlar")],
    ["M2", L("Target & time analysis, k-NN, SVM", "Hedef ve zaman analizi, k-NN, SVM")],
    ["M3", L("Features & leakage, Decision Tree, Random Forest", "Öznitelikler ve sızıntı, Karar Ağacı, Rastgele Orman")],
    ["M4", L("Lag features, XGBoost, LightGBM, CatBoost", "Gecikme öznitelikleri, XGBoost, LightGBM, CatBoost")],
  ];
  const cw = (CW - 3 * 0.3) / 4;
  roles.forEach(([m, r], i) => {
    const x = MX + i * (cw + 0.3), y = 4.3;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("member_card"), x, y, w: cw, h: 1.7, rectRadius: 0.12, fill: { color: "353C46" }, line: { color: "353C46" } });
    text(s, TEAM[m], { x: x + 0.25, y: y + 0.3, w: cw - 0.5, h: 0.45, fontSize: 17, fit: "shrink", bold: true, color: C.background1, fontFace: THEME.headFontFace });
    text(s, r, { x: x + 0.25, y: y + 0.85, w: cw - 0.5, h: 0.7, fontSize: 13, color: "C9CED4" });
  });
  s.addNotes(L(
    "M1 (Hakan): Welcome. We forecast the traffic state of each city district one hour ahead: Free, Moderate or Heavy. " +
    "Each of us owns one part of the pipeline and presents the three slides for that part. Order: M2 problem, M1 dataset, M2 target, M3 features, M1 method, M4 models and results, M2 errors, M3 importance and discussion, M4 conclusion.",
    "M1 (Hakan): Hoş geldiniz. Şehrin her bölgesinin trafik durumunu bir saat önceden tahmin ediyoruz: Serbest, Orta veya Yoğun. " +
    "Her birimiz iş akışının bir bölümünden sorumlu ve o bölümün üç slaytını sunuyor. Sıra: M2 problem, M1 veri seti, M2 hedef, M3 öznitelikler, M1 yöntem, M4 modeller ve sonuçlar, M2 hatalar, M3 öznitelik önemi ve tartışma, M4 sonuç."
  ));
}

// ---- 2. Problem (M2)
{
  const s = newSlide("CONTENT", SEC.intro, L("Why forecast traffic state one hour ahead?", "Neden bir saat önceden tahmin etmeli?"), "M2");
  bullets(s, [
    [{ text: L("Act before congestion builds: ", "Sıkışıklık oluşmadan önlem alın: "), bold: true }, { text: L("re-route traffic, retime signals, add buses", "trafiği yönlendirin, sinyal sürelerini ayarlayın, otobüs ekleyin") }],
    [{ text: L("One hour is actionable: ", "Bir saat, harekete geçmek için yeterli: "), bold: true }, { text: L("long enough to respond, short enough to forecast well", "müdahale için yeterince uzun, iyi tahmin için yeterince kısa") }],
    [{ text: L("A three-class state ", "Üç sınıflı durum "), bold: true }, { text: L("(Free / Moderate / Heavy) is what operators and drivers act on", "(Serbest / Orta / Yoğun), operatörlerin ve sürücülerin karar verdiği bilgidir") }],
  ], { x: MX, y: 1.6, w: 5.6, h: 2.8, fontSize: L(18, 17) });

  // t -> t+1 diagram
  const y0 = 1.75, bx = 6.9;
  card(s, bx, y0, 2.4, 2.3);
  text(s, L("Hour t", "Saat t"), { x: bx + 0.2, y: y0 + 0.2, w: 2.0, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  text(s, L("Everything known now: traffic, weather, transit, air quality, grid, district, calendar, past hours",
    "Şu an bilinen her şey: trafik, hava, toplu taşıma, hava kalitesi, elektrik şebekesi, bölge, takvim, geçmiş saatler"), { x: bx + 0.2, y: y0 + 0.65, w: 2.0, h: 1.55, fontSize: 13 });
  s.addShape(pres.shapes.RIGHT_ARROW, { objectName: id("arrow"), x: bx + 2.55, y: y0 + 0.85, w: 0.8, h: 0.55, fill: { color: C.accent5 }, line: { color: C.accent5 } });
  text(s, "model", { x: bx + 2.45, y: y0 + 1.45, w: 1.0, h: 0.3, fontSize: 11, color: "5B6770", align: "center" });
  card(s, bx + 3.5, y0, 2.4, 2.3);
  text(s, L("Hour t + 1", "Saat t + 1"), { x: bx + 3.7, y: y0 + 0.2, w: 2.0, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  [[FREE, C.accent2], [MOD, C.accent3], [HEAVY, C.accent4]].forEach(([l, c], i) => {
    dot(s, bx + 3.75, y0 + 0.82 + i * 0.45, 0.28, c);
    text(s, l, { x: bx + 4.15, y: y0 + 0.78 + i * 0.45, w: 1.6, h: 0.36, fontSize: 15, valign: "middle" });
  });

  card(s, MX, 4.75, CW, 1.75, "E7F2F3");
  text(s, L("Task", "Görev"), { x: MX + 0.3, y: 4.95, w: 2, h: 0.4, fontSize: 18, bold: true, color: C.accent1 });
  text(s, L("One row = (district, hour t). Inputs are known at t; the label is the state at t + 1. " +
    "Current congestion, speed and volume are legal inputs, because the label comes from the next hour.",
    "Bir satır = (bölge, saat t). Girdiler t anında bilinir; etiket t + 1'deki durumdur. " +
    "Anlık sıkışıklık, hız ve hacim geçerli girdilerdir, çünkü etiket bir sonraki saatten gelir."),
    { x: MX + 0.3, y: 5.4, w: CW - 0.6, h: 0.9, fontSize: 16 });
  text(s, L("The bar to beat is persistence: \"next hour = this hour\", which is already right 78% of the time.",
    "Geçilmesi gereken çıta kalıcılık (persistence) kuralı: \"sonraki saat = bu saat\"; bu kural zaten %78 doğru."),
    { x: MX + 0.3, y: 5.95, w: CW - 0.6, h: 0.45, fontSize: 16, bold: true });
  s.addNotes(L(
    "M2 (Hamzeh): Traffic operators need to know where congestion will be soon, not where it is now. One hour gives time to act. " +
    "We frame it as classification: for every district and hour t, predict the state at t+1. Because the label is in the future, using the current measurements is not leakage. " +
    "The honest baseline is persistence, which already gets 78% because traffic is sticky; a model is only useful if it beats that.\n\n" +
    "Likely Q: Why classification, not regression on congestion? A: Operators act on states; we also keep the regression target in the data for future work.\n" +
    "Likely Q: Why one hour? A: It is the decision horizon for signal timing and re-routing; longer horizons are future work.",
    "M2 (Hamzeh): Trafik operatörleri sıkışıklığın şu an nerede olduğunu değil, yakında nerede olacağını bilmek ister. Bir saat, harekete geçmek için zaman tanır. " +
    "Problemi sınıflandırma olarak kurduk: her bölge ve saat t için t+1'deki durumu tahmin ediyoruz. Etiket gelecekte olduğu için anlık ölçümleri kullanmak sızıntı değildir. " +
    "Dürüst referans noktası kalıcılık kuralıdır; trafik 'yapışkan' olduğu için zaten %78 doğru. Bir model ancak bunu geçerse işe yarar.\n\n" +
    "Olası soru: Neden sıkışıklık üzerinde regresyon değil de sınıflandırma? Cevap: Operatörler durumlara göre karar verir; regresyon hedefi gelecekteki çalışmalar için veride duruyor.\n" +
    "Olası soru: Neden bir saat? Cevap: Sinyal süresi ve yönlendirme kararları için ufuk budur; daha uzun ufuklar gelecek çalışma."
  ));
}

// ---- 3. Dataset (M1)
pres.addSection({ title: SEC.data });
{
  const s = newSlide("CONTENT", SEC.data, L("Dataset: a synthetic smart-city digital twin", "Veri seti: sentetik bir akıllı şehir dijital ikizi"), "M1");
  const st = [
    [L("3 years", "3 yıl"), L("hourly, 2023–2025", "saatlik, 2023–2025")],
    ["20", L("districts (D01–D20)", "bölge (D01–D20)")],
    ["8", L("tables joined", "tablo birleştirildi")],
    [L("520,802", "520 802"), L("rows × 67 columns after joins", "satır × 67 sütun (birleştirme sonrası)")],
  ];
  const sw = CW / 4;
  st.forEach(([v, l], i) => stat(s, MX + i * sw, 1.35, sw - 0.3, v, l));

  // Table join sketch
  const y = 3.35;
  card(s, MX, y, CW, 3.15);
  text(s, L("How the tables join", "Tablolar nasıl birleşiyor"), { x: MX + 0.3, y: y + 0.2, w: 5, h: 0.4, fontSize: 16, bold: true });
  const hub = { x: MX + 4.6, y: y + 1.25, w: 2.9, h: 1.0 };
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("hub"), ...hub, rectRadius: 0.1, fill: { color: C.accent1 }, line: { color: C.accent1 } });
  text(s, [{ text: L("traffic", "trafik"), options: { bold: true, breakLine: true } }, { text: L("hour × district (main table)", "saat × bölge (ana tablo)") }], { ...hub, fontSize: 14, color: C.background1, align: "center", valign: "middle" });
  const left = [L("weather", "hava durumu"), L("public transport", "toplu taşıma"), L("air quality", "hava kalitesi"), L("power grid", "elektrik şebekesi")];
  left.forEach((t, i) => {
    const bx = MX + 0.4, by = y + 0.75 + i * 0.6;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("tbl"), x: bx, y: by, w: 2.4, h: 0.45, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: "C9CED4" } });
    text(s, t, { x: bx, y: by, w: 2.4, h: 0.45, fontSize: 13, align: "center", valign: "middle" });
    s.addShape(pres.shapes.LINE, { objectName: id("join"), x: bx + 2.4, y: by + 0.22, w: hub.x - bx - 2.4, h: hub.y + 0.5 - by - 0.22, line: { color: "A7AFB7", width: 1.25 } });
  });
  text(s, L("same hour t, same district", "aynı saat t, aynı bölge"), { x: MX + 2.85, y: y + 2.8, w: 2.4, h: 0.3, fontSize: 11, color: "5B6770", italic: true });
  const right = [
    [L("districts", "bölgeler"), L("static profile", "sabit profil")],
    [L("city events", "şehir etkinlikleri"), L("event at t + 1", "t + 1'deki etkinlik")],
    [L("emergencies", "acil durumlar"), L("dispatches at t", "t'deki çağrılar")],
  ];
  right.forEach(([t, d], i) => {
    const bx = MX + 9.0, by = y + 0.75 + i * 0.8;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("tbl"), x: bx, y: by, w: 2.6, h: 0.6, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: "C9CED4" } });
    text(s, [{ text: t, options: { bold: true, breakLine: true } }, { text: d, options: { fontSize: 11, color: "5B6770" } }], { x: bx, y: by, w: 2.6, h: 0.6, fontSize: 13, align: "center", valign: "middle" });
    s.addShape(pres.shapes.LINE, { objectName: id("join"), x: hub.x + hub.w, y: hub.y + 0.5, w: bx - hub.x - hub.w, h: by + 0.3 - hub.y - 0.5, flipV: by + 0.3 < hub.y + 0.5, line: { color: "A7AFB7", width: 1.25 } });
  });
  caption(s, L("Source: Kaggle “Smart City Digital Twin Ecosystem Dataset”. Fully simulated, so patterns are cleaner than in real cities.",
    "Kaynak: Kaggle “Smart City Digital Twin Ecosystem Dataset”. Tamamen simülasyon; desenler gerçek şehirlere göre daha düzenli."),
    { x: MX, y: 6.6, w: CW, h: 0.3 });
  s.addNotes(L(
    "M1 (Hakan): The data is a simulated digital twin of a city: 20 districts, every hour for 3 years. " +
    "The main table is traffic. We join weather, public transport, air quality and power grid on the same hour and district, plus the static district profile, scheduled city events for the next hour, and emergency dispatches in the current hour. " +
    "After cleaning duplicates and joining we have about 520 thousand rows and 67 columns. Important: it is synthetic, which we come back to in the discussion.\n\n" +
    "Likely Q: Why join so many tables? A: They are all known at hour t, so they are fair inputs; the trees tell us later which ones matter.\n" +
    "Likely Q: What about missing values? A: About 1% per table, always whole-row sensor failures; imputed by median / most frequent.",
    "M1 (Hakan): Veri, bir şehrin simüle edilmiş dijital ikizi: 20 bölge, 3 yıl boyunca her saat. " +
    "Ana tablo trafik. Hava durumu, toplu taşıma, hava kalitesi ve elektrik şebekesini aynı saat ve bölge üzerinden birleştiriyoruz; ayrıca sabit bölge profilini, bir sonraki saat için planlanan şehir etkinliklerini ve mevcut saatteki acil çağrıları ekliyoruz. " +
    "Tekrarları temizleyip birleştirdikten sonra yaklaşık 520 bin satır ve 67 sütun elde ediyoruz. Önemli: veri sentetik; tartışma bölümünde buna döneceğiz.\n\n" +
    "Olası soru: Neden bu kadar çok tablo birleştirildi? Cevap: Hepsi t anında bilinir, yani adil girdilerdir; hangilerinin önemli olduğunu ağaç modelleri sonra gösteriyor.\n" +
    "Olası soru: Eksik değerler? Cevap: Tablo başına yaklaşık %1, her zaman tüm satırı etkileyen sensör arızası; medyan / en sık değer ile dolduruldu."
  ));
}

// ---- 4. Target (M2)
{
  const s = newSlide("CONTENT", SEC.data, L("Target: sticky, except at rush-hour edges", "Hedef: kalıcı, yoğun saat geçişleri hariç"), "M2");
  // Thresholds strip
  text(s, L("Derived from congestion_index at t + 1", "t + 1'deki congestion_index'ten türetildi"), { x: MX, y: 1.4, w: 4.4, h: 0.35, fontSize: 15, bold: true });
  const seg = [[FREE, "< 25", C.accent2, 0.521], [MOD, "25–50", C.accent3, 0.311], [HEAVY, "≥ 50", C.accent4, 0.168]];
  const sx = MX, sy = 1.85, sw = 4.2;
  let cx = sx;
  seg.forEach(([l, r, c, p]) => {
    const w = sw * p;
    s.addShape(pres.shapes.RECTANGLE, { objectName: id("class_bar"), x: cx, y: sy, w, h: 0.55, fill: { color: c }, line: { color: "FFFFFF", width: 1.5 } });
    text(s, P(Math.round(p * 100)), { x: cx, y: sy, w, h: 0.55, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
    cx += w;
  });
  seg.forEach(([l, r, c], i) => {
    dot(s, sx, 2.6 + i * 0.4, 0.22, c);
    text(s, [{ text: l + "  ", options: { bold: true } }, { text: L("congestion ", "sıkışıklık ") + r, options: { color: "5B6770" } }], { x: sx + 0.35, y: 2.55 + i * 0.4, w: 3.8, h: 0.32, fontSize: 14, valign: "middle" });
  });
  bullets(s, [
    [{ text: L("Imbalanced 3 : 1 ", "Dengesiz (3 : 1) "), bold: true }, { text: L("→ macro-F1 is our main metric", "→ ana metriğimiz macro-F1") }],
    [{ text: L("Sticky: ", "Kalıcı: "), bold: true }, { text: L("87% of Free, 67% of Moderate, 72% of Heavy hours keep their state", "Serbest saatlerin %87'si, Orta'nın %67'si, Yoğun'un %72'si durumunu korur") }],
    [{ text: L("Persistence fails in 6 hours ", "Kalıcılık 6 saatte başarısız "), bold: true }, { text: L("(06, 07, 10, 16, 20, 23): right only ~40% there, 91% elsewhere", "(06, 07, 10, 16, 20, 23): orada yalnızca ~%40, diğer saatlerde %91 doğru") }],
    [{ text: L("No drift ", "Kayma yok "), bold: true }, { text: L("between train / val / test (Heavy 16.8 / 16.6 / 17.1%)", "eğitim / doğrulama / test arasında (Yoğun %16.8 / %16.6 / %17.1)") }],
  ], { x: MX, y: 3.95, w: 4.4, h: 2.9, fontSize: 15 });
  imgFit(s, "02_persistence_by_hour.png", 5.2, 1.35, W - MX - 5.2, 5.0, L("Stacked bars per target hour: share of rows where the state stays the same, escalates or de-escalates. Six transition hours drop to about 40% same state.",
    "Hedef saat başına yığılmış çubuklar: durumun aynı kaldığı, kötüleştiği veya iyileştiği satırların payı. Altı geçiş saatinde aynı kalma payı yaklaşık %40'a düşer."));
  caption(s, L("Training split, notebook 02. Grey = persistence right; orange/blue = state changes.",
    "Eğitim verisi, notebook 02. Gri = kalıcılık doğru; turuncu/mavi = durum değişiyor."), { x: 5.2, y: 6.45, w: W - MX - 5.2, h: 0.3 });
  s.addNotes(L(
    "M2 (Hamzeh): The raw data has no state column, so we cut next hour's congestion index at 25 and 50. Free is half the data, Heavy only 17%, so we report macro-F1. " +
    "The state is sticky: most hours keep the state they had. But look at the chart: in six hours (night/day switch at 06 and 23, rush-hour start and end at 07, 10, 16, 20) persistence is right only about 40% of the time. These hours hold two thirds of all persistence errors, so this is exactly where a model can win. " +
    "The class mix does not drift between train, validation and test, so the chronological split is fair.\n\n" +
    "Likely Q: Why 25 and 50? A: Fixed in Phase 1 to give three usable classes (52/31/17%) on the 0–120 index; they live in configs/config.yaml and can be changed.\n" +
    "Likely Q: Is 17% Heavy enough? A: Yes for trees and boosting; for the SVMs class_weight='balanced' even lowered macro-F1 slightly.",
    "M2 (Hamzeh): Ham veride durum sütunu yok; bu yüzden bir sonraki saatin sıkışıklık endeksini 25 ve 50'den bölüyoruz. Verinin yarısı Serbest, Yoğun yalnızca %17; bu nedenle macro-F1 raporluyoruz. " +
    "Durum kalıcıdır: çoğu saat önceki durumunu korur. Ama grafiğe bakın: altı saatte (06 ve 23'te gece/gündüz geçişi; 07, 10, 16, 20'de yoğun saat başlangıcı ve bitişi) kalıcılık yalnızca yaklaşık %40 doğru. Bu saatler kalıcılık hatalarının üçte ikisini içeriyor; modelin kazanabileceği yer tam olarak burası. " +
    "Sınıf dağılımı eğitim, doğrulama ve test arasında kaymıyor; dolayısıyla kronolojik bölme adil.\n\n" +
    "Olası soru: Neden 25 ve 50? Cevap: 1. aşamada 0–120 endeksinde kullanılabilir üç sınıf (%52/%31/%17) verecek şekilde sabitlendi; configs/config.yaml içinde duruyor ve değiştirilebilir.\n" +
    "Olası soru: %17 Yoğun yeterli mi? Cevap: Ağaçlar ve boosting için evet; SVM'lerde class_weight='balanced' macro-F1'i hatta biraz düşürdü."
  ));
}

// ---- 5. Features & leakage (M3)
{
  const s = newSlide("CONTENT", SEC.data, L("Features, time patterns and leakage", "Öznitelikler, zaman desenleri ve sızıntı"), "M3");
  // Left: leakage check as native chart
  text(s, L("Leakage test: a depth-2 tree only matches persistence", "Sızıntı testi: 2 derinlikli ağaç yalnızca kalıcılığa eşit"), { x: MX, y: 1.4, w: 6.2, h: 0.4, fontSize: 16, bold: true });
  s.addChart(pres.charts.BAR, [{ name: L("Validation accuracy (%)", "Doğrulama doğruluğu (%)"), labels: [L("Majority class", "Çoğunluk sınıfı"), L("Persistence", "Kalıcılık"), L("Decision tree, depth 2", "Karar ağacı, derinlik 2")], values: [52.2, 78.2, 78.3] }], {
    objectName: id("chart"), x: MX, y: 1.85, w: 6.2, h: 2.6, barDir: "bar",
    chartColors: ["8A949E"], showValue: true, dataLabelFormatCode: TR ? '"%"0.0' : '0.0"%"', dataLabelPosition: "outEnd",
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25, showLegend: false, ...chartQuiet,
    catAxisOrientation: "maxMin",
  });
  caption(s, L("A leaky feature would push the tree towards 100%. It splits on current congestion at ≈25 and ≈52, i.e. it re-learns persistence.",
    "Sızıntılı bir öznitelik ağacı %100'e iterdi. Ağaç anlık sıkışıklığı ≈25 ve ≈52'den bölüyor, yani kalıcılığı yeniden öğreniyor."), { x: MX, y: 4.5, w: 6.2, h: 0.5 });

  // Right: findings cards
  const rx = 7.3, rw = W - MX - rx;
  const items = [
    [L("No future information", "Gelecek bilgisi yok"), L("Every input is aligned to hour t; city events correctly mark t + 1. Nothing dropped for leakage.",
      "Tüm girdiler saat t'ye hizalı; şehir etkinlikleri doğru şekilde t + 1'i işaretliyor. Sızıntı nedeniyle hiçbir sütun çıkarılmadı.")],
    [L("Hour of day drives the label", "Etiketi günün saati belirliyor"), L("Night ≈ 100% Free; weekday rush hours 61–63% Heavy; weekends have no rush peaks; no monthly seasonality.",
      "Gece ≈ %100 Serbest; hafta içi yoğun saatler %61–63 Yoğun; hafta sonu zirve yok; aylık mevsimsellik yok.")],
    [L("13 redundant columns dropped", "13 gereksiz sütun çıkarıldı"), L("Exact copies (e.g. feels-like vs. temperature, grid stress vs. load) and 4 uninformative sensor-status columns.",
      "Birebir kopyalar (ör. hissedilen ve gerçek sıcaklık, şebeke stresi ve yükü) ve bilgi taşımayan 4 sensör durumu sütunu.")],
    [L("Missing ≈ 1% per table", "Tablo başına ≈ %1 eksik"), L("Always a full sensor failure, random w.r.t. the label; imputed in the pipeline.",
      "Her zaman tam sensör arızası, etiketten bağımsız; iş akışında dolduruluyor.")],
  ];
  items.forEach(([h, b], i) => {
    const y = 1.4 + i * 1.32;
    card(s, rx, y, rw, 1.18);
    text(s, h, { x: rx + 0.25, y: y + 0.12, w: rw - 0.5, h: 0.35, fontSize: 15, bold: true, color: C.accent1 });
    text(s, b, { x: rx + 0.25, y: y + 0.48, w: rw - 0.5, h: 0.65, fontSize: 13 });
  });
  card(s, MX, 5.2, 6.2, 1.3, "E7F2F3");
  text(s, L("Why can a deeper tree reach ~92% then? Calendar + district alone give ~84%; adding the current state gives ~91%. The simulator's daily profile is very regular: “congestion now + hour” tells where traffic is heading.",
    "Peki daha derin bir ağaç nasıl ~%92'ye ulaşıyor? Yalnızca takvim + bölge ~%84 veriyor; anlık durum eklenince ~%91. Simülatörün günlük profili çok düzenli: “şu anki sıkışıklık + saat” trafiğin nereye gittiğini söylüyor."),
    { x: MX + 0.25, y: 5.3, w: 5.7, h: 1.15, fontSize: 14 });
  s.addNotes(L(
    "M3 (Cemal): Before modelling we checked for future information. A depth-2 tree scores 78.3%, the same as persistence, and its splits sit at the label thresholds. A leak would push it towards 100%. We also checked the time alignment of every joined table. " +
    "Hour of day is the strongest time driver: nights are always Free, weekday rush hours are mostly Heavy, weekends have no rush. " +
    "We dropped 13 columns that are exact copies of others or carry no signal, and we kept current congestion, speed and volume on purpose. " +
    "The big jump of deeper trees to 92% is not a leak: calendar and district alone already reach 84%.\n\n" +
    "Likely Q: How do you know there is no leak? A: Depth-2 test, single-feature t vs t+1 correlation check, and exact timestamp alignment checks of each table.\n" +
    "Likely Q: Why drop columns tree models could ignore? A: Smaller, cleaner feature set; validation score unchanged.",
    "M3 (Cemal): Modellemeden önce gelecek bilgisi olup olmadığını kontrol ettik. 2 derinlikli bir ağaç %78.3 alıyor, kalıcılıkla aynı; bölmeleri de etiket eşiklerinde. Sızıntı olsaydı %100'e yaklaşırdı. Ayrıca birleştirilen her tablonun zaman hizalamasını kontrol ettik. " +
    "En güçlü zaman etkeni günün saati: geceler hep Serbest, hafta içi yoğun saatler çoğunlukla Yoğun, hafta sonu yoğunluk yok. " +
    "Başka sütunların birebir kopyası olan veya sinyal taşımayan 13 sütunu çıkardık; anlık sıkışıklık, hız ve hacmi bilerek tuttuk. " +
    "Derin ağaçların %92'ye sıçraması sızıntı değil: yalnızca takvim ve bölge bile %84'e ulaşıyor.\n\n" +
    "Olası soru: Sızıntı olmadığını nereden biliyorsunuz? Cevap: 2 derinlik testi, tek öznitelikle t ve t+1 korelasyon kontrolü ve her tablonun zaman damgası hizalama kontrolleri.\n" +
    "Olası soru: Ağaç modellerinin zaten yok sayabileceği sütunları neden çıkardınız? Cevap: Daha küçük ve temiz öznitelik seti; doğrulama skoru değişmedi."
  ));
}

// ---- 6. Method (M1)
pres.addSection({ title: SEC.method });
{
  const s = newSlide("CONTENT", SEC.method, L("Method: one pipeline, a chronological split", "Yöntem: tek iş akışı, kronolojik bölme"), "M1");
  // Pipeline steps
  const steps = [
    [L("Label", "Etiket"), L("state of congestion at t + 1 (Free / Moderate / Heavy)", "t + 1'deki sıkışıklık durumu (Serbest / Orta / Yoğun)")],
    [L("Join", "Birleştirme"), L("7 context tables on (hour t, district)", "7 bağlam tablosu (saat t, bölge) üzerinden")],
    [L("Features", "Öznitelikler"), L("time (hour, weekday, month) + lags t-1, t-2, t-24, t-168 and 3 h / 24 h rolling means, past only",
      "zaman (saat, gün, ay) + t-1, t-2, t-24, t-168 gecikmeleri ve 3 sa / 24 sa hareketli ortalamalar, yalnızca geçmiş")],
    [L("Preprocess", "Ön işleme"), L("impute missing, one-hot categoricals, scale for linear / distance models",
      "eksikleri doldur, kategorikleri one-hot kodla, doğrusal / mesafe modelleri için ölçekle")],
  ];
  const sw = (CW - 3 * 0.25) / 4;
  steps.forEach(([h, b], i) => {
    const x = MX + i * (sw + 0.25), y = 1.45;
    card(s, x, y, sw, 1.95);
    s.addShape(pres.shapes.OVAL, { objectName: id("step_num"), x: x + 0.2, y: y + 0.2, w: 0.42, h: 0.42, fill: { color: C.accent1 }, line: { color: C.accent1 } });
    text(s, String(i + 1), { x: x + 0.2, y: y + 0.2, w: 0.42, h: 0.42, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
    text(s, h, { x: x + 0.75, y: y + 0.22, w: sw - 0.9, h: 0.4, fontSize: 16, bold: true, valign: "middle" });
    text(s, b, { x: x + 0.2, y: y + 0.8, w: sw - 0.4, h: 1.1, fontSize: 13 });
  });

  // Split timeline
  const ty = 4.0;
  text(s, L("Chronological split 70 / 10 / 20 (never shuffled)", "Kronolojik bölme 70 / 10 / 20 (asla karıştırılmadı)"), { x: MX, y: ty - 0.05, w: 8, h: 0.4, fontSize: 16, bold: true });
  const parts = [
    [L("Train", "Eğitim"), L("Jan 2023–Feb 2025", "Oca 2023–Şub 2025"), L("364,528 rows", "364 528 satır"), 0.7, "4A545E"],
    [L("Val", "Doğr."), L("Feb–May 2025", "Şub–May 2025"), L("52,057 rows", "52 057 satır"), 0.1, "8A949E"],
    ["Test", L("May–Dec 2025", "May–Ara 2025"), L("104,177 rows", "104 177 satır"), 0.2, "0E7C86"],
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
    { text: L("Why not random? ", "Neden rastgele değil? "), options: { bold: true, color: C.accent1 } },
    { text: L("Neighbouring hours are near-copies; shuffling puts the future in the training set and inflates scores. We also drop the last hour before each cut-off so no label comes from the next split. Tuning on val; test used once.",
      "Komşu saatler neredeyse kopyadır; karıştırmak geleceği eğitim setine sokar ve skorları şişirir. Her kesimden önceki son saati de atıyoruz, böylece hiçbir etiket sonraki bölümden gelmez. Ayar doğrulamada; test yalnızca bir kez kullanıldı.") },
  ], { x: MX + 0.25, y: 6.05, w: CW - 0.5, h: 0.75, fontSize: 14, valign: "middle" });
  s.addNotes(L(
    "M1 (Hakan): Every model uses the same pipeline from src/. The label is next hour's state. We join the context tables on the current hour and district, add calendar features and M4's lag and rolling features (computed per district, looking backwards only), then impute, one-hot encode, and scale where the model needs it. " +
    "The split is by time: the oldest 70% for training, then 10% validation, then the newest 20% as test. A random split would let the model see hours right next to the test hours, which is cheating for a forecast. Since the label comes from t+1, we also drop the last hour before each cut-off. All tuning used validation; the test set was used once, in the official run.\n\n" +
    "Likely Q: Why not cross-validation? A: Time-series CV is possible, but one long chronological hold-out (7 months, 104k rows) is already stable; validation and test scores differ by < 0.005.\n" +
    "Likely Q: Do lag features leak? A: No, they look only backwards, and a unit test checks that no lag uses future rows.",
    "M1 (Hakan): Tüm modeller src/ içindeki aynı iş akışını kullanıyor. Etiket bir sonraki saatin durumu. Bağlam tablolarını mevcut saat ve bölge üzerinden birleştiriyor, takvim özniteliklerini ve M4'ün gecikme ve hareketli ortalama özniteliklerini (bölge bazında, yalnızca geriye bakarak) ekliyoruz; sonra eksikleri dolduruyor, one-hot kodluyor ve gereken modeller için ölçekliyoruz. " +
    "Bölme zamana göre: en eski %70 eğitim, sonra %10 doğrulama, en yeni %20 test. Rastgele bölme, modelin test saatlerinin hemen yanındaki saatleri görmesine izin verir; bu bir tahmin için hiledir. Etiket t+1'den geldiği için her kesimden önceki son saati de atıyoruz. Tüm ayarlar doğrulama setinde yapıldı; test seti resmi çalıştırmada yalnızca bir kez kullanıldı.\n\n" +
    "Olası soru: Neden çapraz doğrulama değil? Cevap: Zaman serisi CV mümkün, ama tek ve uzun bir kronolojik test dönemi (7 ay, 104 bin satır) zaten kararlı; doğrulama ve test skorları 0.005'ten az farklı.\n" +
    "Olası soru: Gecikme öznitelikleri sızıntı yapar mı? Cevap: Hayır, yalnızca geriye bakıyorlar ve bir birim testi hiçbir gecikmenin gelecek satırları kullanmadığını kontrol ediyor."
  ));
}

// ---- 7. Models overview (M4)
pres.addSection({ title: SEC.results });
{
  const s = newSlide("CONTENT", SEC.results, L("Models: from a simple rule to boosting", "Modeller: basit kuraldan boosting'e"), "M4");
  const fam = [
    [L("Baseline", "Referans"), L("Dummy, Persistence", "Dummy, Kalıcılık"), L("majority class; next hour = this hour", "çoğunluk sınıfı; sonraki saat = bu saat")],
    [L("Linear", "Doğrusal"), L("Logistic Regression", "Lojistik Regresyon"), L("tuned C, class weights", "ayarlı C, sınıf ağırlıkları")],
    [L("Distance", "Mesafe"), "k-NN, SVM", L("k = 31; RBF kernel, C / γ grid", "k = 31; RBF çekirdek, C / γ ızgarası")],
    [L("Trees", "Ağaçlar"), L("Decision Tree, Random Forest", "Karar Ağacı, Rastgele Orman"), L("depth 12; 25 trees, depth 25", "derinlik 12; 25 ağaç, derinlik 25")],
    ["Boosting", "XGBoost, LightGBM, CatBoost", L("learning rate, depth / leaves, early stopping", "öğrenme oranı, derinlik / yaprak, erken durdurma")],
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

  text(s, L("How the boosting models work and were tuned", "Boosting modelleri nasıl çalışır ve nasıl ayarlandı"), { x: MX, y: 4.4, w: 9, h: 0.4, fontSize: 18, bold: true });
  bullets(s, [
    L("Trees are built one after another; each new tree corrects the errors of the ones before", "Ağaçlar art arda kurulur; her yeni ağaç öncekilerin hatalarını düzeltir"),
    L("Tuned on the validation set: learning rate and depth / number of leaves", "Doğrulama setinde ayarlandı: öğrenme oranı ve derinlik / yaprak sayısı"),
    L("Number of trees chosen by early stopping on validation; the test set is never used for tuning", "Ağaç sayısı doğrulamada erken durdurma ile seçildi; test seti ayar için hiç kullanılmadı"),
    L("Every tuned setting is registered in src/models.py, so one command (python -m src.train) reproduces all results", "Tüm ayarlar src/models.py'ye kaydedildi; tek komut (python -m src.train) tüm sonuçları yeniden üretir"),
  ], { x: MX, y: 4.9, w: CW, h: 2.0, fontSize: 16 });
  s.addNotes(L(
    "M4 (Mesut): We compared five model families of increasing flexibility. Two baselines: the majority class and persistence. Then Logistic Regression, the distance-based k-NN and SVM, single trees and random forests, and three gradient-boosting libraries. " +
    "Boosting builds trees one after another, each fixing the mistakes of the previous ones. We tuned learning rate and tree size on validation and let early stopping on validation choose the number of trees.\n\n" +
    "Likely Q: Why three boosting libraries? A: They differ in how they grow trees and handle categories; comparing them shows the result is not library-specific.\n" +
    "Likely Q: Did you tune the test set? A: No. Tuning used validation only; the test set was used once in the official run.",
    "M4 (Mesut): Esnekliği giderek artan beş model ailesini karşılaştırdık. İki referans: çoğunluk sınıfı ve kalıcılık. Ardından Lojistik Regresyon, mesafe tabanlı k-NN ve SVM, tekil ağaçlar ve rastgele ormanlar, ve üç gradient boosting kütüphanesi. " +
    "Boosting ağaçları art arda kurar; her ağaç öncekilerin hatalarını düzeltir. Öğrenme oranını ve ağaç boyutunu doğrulamada ayarladık, ağaç sayısını doğrulamada erken durdurma belirledi.\n\n" +
    "Olası soru: Neden üç boosting kütüphanesi? Cevap: Ağaç büyütme ve kategorik değişkenleri işleme biçimleri farklı; karşılaştırmak sonucun kütüphaneye bağlı olmadığını gösteriyor.\n" +
    "Olası soru: Test setinde ayar yaptınız mı? Cevap: Hayır. Ayar yalnızca doğrulamada yapıldı; test seti resmi çalıştırmada bir kez kullanıldı."
  ));
}

// ---- 8. Leaderboard (M4)
{
  const s = newSlide("CONTENT", SEC.results, L("Every model beats persistence; boosting leads", "Tüm modeller kalıcılığı geçiyor; boosting önde"), "M4");
  const order = METRICS.slice().sort((a, b) => b.macro_f1 - a.macro_f1);
  s.addChart(pres.charts.BAR, [{ name: "Macro-F1 (test)", labels: order.map((r) => NAMES[r.model] || r.model), values: order.map((r) => Number(r.macro_f1.toFixed(3))) }], {
    objectName: id("chart"), x: MX, y: 1.35, w: 7.4, h: 5.45, barDir: "bar", barGapWidthPct: 45,
    chartColors: order.map((r) => ["xgboost", "lightgbm", "catboost"].includes(r.model) ? HEX.accent1 : r.model === "persistence" ? HEX.accent4 : r.model === "dummy" ? "C9CED4" : "8A949E"),
    showValue: true, dataLabelFormatCode: "0.000", dataLabelPosition: "outEnd",
    valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: "0.00",
    showLegend: false, showTitle: true, title: L("Macro-F1 on the test set (May–Dec 2025)", "Test setinde macro-F1 (May–Ara 2025)"), titleFontSize: 13, titleColor: "4A545E",
    catAxisOrientation: "maxMin", ...chartQuiet,
  });

  const rx = 8.4, rw = W - MX - rx;
  const best = M.catboost, lgb = M.lightgbm, rf = M.random_forest, per = M.persistence;
  stat(s, rx, 1.35, rw, f3(best.macro_f1), L(`macro-F1 for the 3 boosters (tied), ${pct(best.accuracy)} accuracy`, `3 boosting modelinin macro-F1'i (eşit), ${pct(best.accuracy)} doğruluk`));
  stat(s, rx, 2.95, rw, "+" + f3(best.macro_f1 - per.macro_f1), L(`over persistence (${f3(per.macro_f1)} macro-F1, ${pct(per.accuracy)} accuracy)`, `kalıcılığın üzerinde (${f3(per.macro_f1)} macro-F1, ${pct(per.accuracy)} doğruluk)`), C.accent4);
  card(s, rx, 4.6, rw, 2.2);
  bullets(s, [
    L(`LightGBM: same score in ${secs(lgb.fit_seconds)} vs. ${secs(best.fit_seconds)} for CatBoost`, `LightGBM: aynı skor ${secs(lgb.fit_seconds)}'de, CatBoost ${secs(best.fit_seconds)}`),
    L(`Random Forest is within ${f3(best.macro_f1 - rf.macro_f1)} at ${secs(rf.fit_seconds)}`, `Rastgele Orman ${f3(best.macro_f1 - rf.macro_f1)} geride, yalnızca ${secs(rf.fit_seconds)}`),
    L("Validation and test scores differ by < 0.005", "Doğrulama ve test skorları arasındaki fark < 0.005"),
  ], { x: rx + 0.25, y: 4.8, w: rw - 0.5, h: 1.9, fontSize: 14 });
  s.addNotes(L(
    "M4 (Mesut): This is the test-set leaderboard from the official run. Every model beats persistence, even Logistic Regression. " +
    `The three boosters are tied at ${f3(best.macro_f1)} macro-F1 and ${pct(best.accuracy)} accuracy, ${f3(best.macro_f1 - per.macro_f1)} above persistence. ` +
    `LightGBM gets the same score about ${(best.fit_seconds / lgb.fit_seconds).toFixed(1)}x faster than CatBoost, and Random Forest is only ${f3(best.macro_f1 - rf.macro_f1)} behind at a fraction of the training time. ` +
    "There is a clear ladder: rule < linear < distance < trees ≈ boosting.\n\n" +
    "Likely Q: Are the boosters really tied? A: Yes, differences are below 0.001, far inside day-to-day noise (bootstrap intervals about ±0.008).\n" +
    "Likely Q: Why is the gap trees-vs-boosting so small? A: One deep tree already captures the regular daily profile of the synthetic data; there is little left to add.",
    "M4 (Mesut): Bu, resmi çalıştırmadaki test seti sıralaması. Tüm modeller kalıcılığı geçiyor, Lojistik Regresyon bile. " +
    `Üç boosting modeli ${f3(best.macro_f1)} macro-F1 ve ${pct(best.accuracy)} doğrulukla eşit; kalıcılığın ${f3(best.macro_f1 - per.macro_f1)} üzerinde. ` +
    `LightGBM aynı skoru CatBoost'tan yaklaşık ${(best.fit_seconds / lgb.fit_seconds).toFixed(1)} kat hızlı alıyor; Rastgele Orman ise eğitim süresinin çok küçük bir kısmıyla yalnızca ${f3(best.macro_f1 - rf.macro_f1)} geride. ` +
    "Net bir merdiven var: kural < doğrusal < mesafe < ağaçlar ≈ boosting.\n\n" +
    "Olası soru: Boosting modelleri gerçekten eşit mi? Cevap: Evet, farklar 0.001'in altında; günden güne gürültünün çok içinde (bootstrap aralıkları yaklaşık ±0.008).\n" +
    "Olası soru: Ağaçlar ile boosting arasındaki fark neden bu kadar küçük? Cevap: Tek bir derin ağaç sentetik verinin düzenli günlük profilini zaten yakalıyor; eklenecek pek bir şey kalmıyor."
  ));
}

// ---- 9. Confusion matrices (M2)
{
  const s = newSlide("CONTENT", SEC.results, L("Errors: Moderate is the boundary class", "Hatalar: Orta sınıfı sınırda kalıyor"), "M2");
  // Values read from reports/figures/cm_catboost.png and cm_logreg.png (official run, test, row-normalised).
  confusion(s, MX, 2.0, 1.05, [[0.96, 0.04, 0.00], [0.08, 0.90, 0.02], [0.00, 0.10, 0.90]], L(`Best: CatBoost (macro-F1 ${f3(M.catboost.macro_f1)})`, `En iyi: CatBoost (macro-F1 ${f3(M.catboost.macro_f1)})`));
  confusion(s, MX + 4.75, 2.0, 1.05, [[0.92, 0.08, 0.00], [0.12, 0.84, 0.05], [0.01, 0.16, 0.83]], L(`Weakest learned: LogReg (${f3(M.logreg.macro_f1)})`, `En zayıf öğrenen: LogReg (${f3(M.logreg.macro_f1)})`));
  caption(s, L("Test set, share of each true class (rows sum to 1).", "Test seti, her gerçek sınıfın payı (satır toplamı 1)."), { x: MX, y: 5.95, w: 9, h: 0.3 });

  const rx = 10.05, rw = W - MX - rx;
  card(s, rx, 1.45, rw, 4.6);
  bullets(s, [
    [{ text: L("Errors are between neighbours: ", "Hatalar komşu sınıflar arasında: "), bold: true }, { text: L("Free and Heavy are almost never confused", "Serbest ve Yoğun neredeyse hiç karışmıyor") }],
    [{ text: L("Heavy under-called as Moderate: ", "Yoğun'u Orta sanma: "), bold: true }, { text: L("10% CatBoost, 16% LogReg, 26% persistence (val)", "CatBoost %10, LogReg %16, kalıcılık %26 (doğr.)") }],
    [{ text: L("Gains come from the 6 transition hours: ", "Kazanç 6 geçiş saatinden geliyor: "), bold: true }, { text: L("SVM 85% vs. persistence 41% there", "orada SVM %85, kalıcılık %41") }],
  ], { x: rx + 0.25, y: 1.7, w: rw - 0.5, h: 4.2, fontSize: 15 });
  s.addNotes(L(
    "M2 (Hamzeh): Left is the best model, CatBoost; right the weakest learned model, Logistic Regression. Rows are the true class. " +
    "Almost all mistakes are between neighbouring classes; Free is practically never confused with Heavy. Moderate is the hardest class because it sits between the other two. " +
    "The costly error is calling a Heavy hour Moderate: 10% for CatBoost, 16% for LogReg, and about 26% for persistence. " +
    "Most of the gain over persistence comes from the six transition hours from slide 4: there the RBF SVM is right 85% of the time against 41% for persistence (validation, notebook 06).\n\n" +
    "Likely Q: Could you trade Moderate errors for Heavy recall? A: Yes, with class weights or a lower Heavy threshold; listed as future work.\n" +
    "Likely Q: Why is LogReg weakest? A: The hour effect is non-linear (two rush blocks, wraps at midnight); a linear model can't express it from the raw hour.",
    "M2 (Hamzeh): Solda en iyi model CatBoost, sağda en zayıf öğrenen model Lojistik Regresyon. Satırlar gerçek sınıf. " +
    "Hataların neredeyse tamamı komşu sınıflar arasında; Serbest pratikte hiç Yoğun ile karışmıyor. Orta en zor sınıf, çünkü diğer ikisinin arasında duruyor. " +
    "Maliyetli hata, Yoğun bir saati Orta olarak tahmin etmek: CatBoost'ta %10, LogReg'de %16, kalıcılıkta yaklaşık %26. " +
    "Kalıcılığa karşı kazancın çoğu 4. slayttaki altı geçiş saatinden geliyor: orada RBF SVM %85 doğru, kalıcılık %41 (doğrulama, notebook 06).\n\n" +
    "Olası soru: Orta hatalarını Yoğun duyarlılığı (recall) için takas edebilir misiniz? Cevap: Evet, sınıf ağırlıkları veya daha düşük bir Yoğun eşiğiyle; gelecek çalışmalarda var.\n" +
    "Olası soru: LogReg neden en zayıf? Cevap: Saatin etkisi doğrusal değil (iki yoğun saat bloğu, gece yarısında başa dönüyor); doğrusal bir model bunu ham saat değerinden ifade edemiyor."
  ));
}

// ---- 10. Feature importance (M3)
{
  const s = newSlide("CONTENT", SEC.results, L("Feature importance: hour of day leads", "Öznitelik önemi: günün saati önde"), "M3");
  imgFit(s, "07_feature_importance.png", MX, 1.3, 8.4, 3.6, L("Random forest feature importance, top 12 by permutation. Left: impurity (MDI) on train. Right: permutation drop in validation macro-F1. Hour dominates with 0.081.",
    "Rastgele orman öznitelik önemi, permütasyona göre ilk 12. Sol: eğitimde safsızlık (MDI). Sağ: doğrulama macro-F1'indeki permütasyon düşüşü. Saat 0.081 ile baskın."));
  caption(s, L("Random Forest, notebook 07. Left: impurity on train. Right: drop in validation macro-F1 when a column is shuffled.",
    "Rastgele Orman, notebook 07. Sol: eğitimde safsızlık. Sağ: bir sütun karıştırılınca doğrulama macro-F1'indeki düşüş."), { x: MX, y: 4.95, w: 8.4, h: 0.3 });
  const rx = 9.4, rw = W - MX - rx;
  stat(s, rx, 1.35, rw, "0.081", L("macro-F1 lost when hour is shuffled: 8× more than any other column", "saat karıştırılınca kaybedilen macro-F1: diğer tüm sütunlardan 8× fazla"));
  card(s, rx, 3.0, rw, 2.25);
  bullets(s, [
    L("Methods agree only moderately (rank ρ = 0.75)", "Yöntemler yalnızca orta düzeyde uyumlu (sıra ρ = 0.75)"),
    L("Current congestion, speed, volume: high by impurity, ≤ 0.004 by permutation", "Anlık sıkışıklık, hız, hacim: safsızlığa göre yüksek, permütasyona göre ≤ 0.004"),
  ], { x: rx + 0.25, y: 3.2, w: rw - 0.5, h: 1.95, fontSize: 14 });
  card(s, MX, 5.5, CW, 1.1, "E7F2F3");
  text(s, [
    { text: L("Lesson: ", "Ders: "), options: { bold: true, color: C.accent1 } },
    { text: L("“unimportant by permutation” can mean “redundant”, not “useless”. Current traffic and its lags carry the same information, so shuffling one costs little. Lags tell the model where traffic is heading, which overlaps with the hour.",
      "“permütasyona göre önemsiz” demek “gereksiz” olabilir, “işe yaramaz” değil. Anlık trafik ve gecikmeleri aynı bilgiyi taşır; birini karıştırmanın bedeli az. Gecikmeler trafiğin nereye gittiğini söyler, bu da saatle örtüşür.") },
  ], { x: MX + 0.25, y: 5.6, w: CW - 0.5, h: 0.9, fontSize: 14, valign: "middle" });
  s.addNotes(L(
    "M3 (Cemal): We compared two importance methods on the Random Forest. Impurity is measured on training data; permutation measures how much validation macro-F1 drops when we shuffle one column. " +
    "Both put hour of day first. Shuffling the hour costs 0.081 macro-F1, eight times more than any other column. " +
    "The big disagreement is current traffic: impurity ranks congestion, speed and volume high, but shuffling any one of them barely hurts, because the others and their lags carry the same information. So low permutation importance means redundant, not useless.\n\n" +
    "Likely Q: Which method do you trust? A: Permutation for 'what the model needs on unseen data', impurity only as a hint; impurity is biased to continuous columns.\n" +
    "Likely Q: Then why not drop congestion? A: Permutation of one column can't show the value of a correlated group; current congestion alone already gives ~78% (the depth-2 tree on slide 5).",
    "M3 (Cemal): Rastgele Orman üzerinde iki önem yöntemini karşılaştırdık. Safsızlık eğitim verisinde ölçülür; permütasyon ise bir sütunu karıştırdığımızda doğrulama macro-F1'inin ne kadar düştüğünü ölçer. " +
    "İkisi de günün saatini birinci sıraya koyuyor. Saati karıştırmak 0.081 macro-F1'e mal oluyor; bu diğer tüm sütunlardan sekiz kat fazla. " +
    "Büyük anlaşmazlık anlık trafikte: safsızlık sıkışıklık, hız ve hacmi üst sıralara koyuyor, ama herhangi birini karıştırmak neredeyse hiç zarar vermiyor; çünkü diğerleri ve gecikmeleri aynı bilgiyi taşıyor. Yani düşük permütasyon önemi gereksiz demek, işe yaramaz değil.\n\n" +
    "Olası soru: Hangi yönteme güveniyorsunuz? Cevap: 'Modelin görmediği veride neye ihtiyaç duyduğu' için permütasyona; safsızlık yalnızca bir ipucu, sürekli sütunlara karşı yanlı.\n" +
    "Olası soru: O zaman neden sıkışıklığı çıkarmıyorsunuz? Cevap: Tek sütunun permütasyonu, ilişkili bir grubun değerini gösteremez; anlık sıkışıklık tek başına zaten ~%78 veriyor (5. slayttaki 2 derinlikli ağaç)."
  ));
}

// ---- 11. Discussion (M3)
pres.addSection({ title: SEC.disc });
{
  const s = newSlide("CONTENT", SEC.disc, L("Discussion: surprises and limits", "Tartışma: sürprizler ve sınırlar"), "M3");
  const cols = [
    [L("Surprises", "Sürprizler"), C.accent1, [
      L("A single depth-12 tree is within 0.008 of boosting", "Tek bir 12 derinlikli ağaç boosting'in yalnızca 0.008 gerisinde"),
      L("Lag features changed scores by < 0.001: current congestion, speed and volume are already inputs", "Gecikme öznitelikleri skoru < 0.001 değiştirdi: anlık sıkışıklık, hız ve hacim zaten girdi"),
      L("92% looked like a leak, but calendar + district alone reach ~84%", "%92 sızıntı gibi göründü, ama yalnızca takvim + bölge ~%84'e ulaşıyor"),
    ]],
    [L("Limits of synthetic data", "Sentetik verinin sınırları"), C.accent4, [
      L("Patterns are step-like and identical every weekday; real traffic is noisier", "Desenler basamaklı ve her hafta içi günü aynı; gerçek trafik daha gürültülü"),
      L("Bus occupancy is capped at 150% in 49% of rows (generator saturation)", "Otobüs doluluğu satırların %49'unda %150'de sabitlenmiş (üreteç doygunluğu)"),
      L("No seasonality, no drift: real data would need retraining over time", "Mevsimsellik ve kayma yok: gerçek veride zamanla yeniden eğitim gerekir"),
      L("Scores here are an upper bound for a real deployment", "Buradaki skorlar gerçek bir kullanım için üst sınırdır"),
    ]],
  ];
  const cw = (CW - 0.4) / 2;
  cols.forEach(([h, col, items], i) => {
    const x = MX + i * (cw + 0.4), y = 1.45;
    card(s, x, y, cw, 4.4);
    dot(s, x + 0.3, y + 0.33, 0.3, col);
    text(s, h, { x: x + 0.75, y: y + 0.25, w: cw - 1, h: 0.45, fontSize: 20, bold: true, fontFace: THEME.headFontFace });
    bullets(s, items, { x: x + 0.3, y: y + 1.0, w: cw - 0.6, h: 3.3, fontSize: 17 });
  });
  card(s, MX, 6.05, CW, 0.75, "E7F2F3");
  text(s, [
    { text: L("Takeaway: ", "Çıkarım: "), options: { bold: true, color: C.accent1 } },
    { text: L("the pipeline would carry over to a real city; the 92% would probably not.", "iş akışı gerçek bir şehre taşınabilir; %92 büyük olasılıkla taşınamaz.") },
  ], { x: MX + 0.25, y: 6.05, w: CW - 0.5, h: 0.75, fontSize: 16, valign: "middle" });
  s.addNotes(L(
    "M3 (Cemal): Three surprises. First, a single tree of depth 12 is almost as good as boosting. Second, M4's lag features barely changed the scores, because the current-hour measurements already summarise the recent past. Third, 92% accuracy looked suspicious, but our checks showed calendar and district alone reach 84%: the simulator is very regular. " +
    "That is also the main limit: the data is synthetic. Every weekday looks the same, bus occupancy saturates at 150%, there is no seasonality or drift. On real sensor data we would expect lower scores and would need to retrain over time.\n\n" +
    "Likely Q: Would this work in a real city? A: The pipeline would, the scores would not transfer; we would expect real data to be noisier and to drift.\n" +
    "Likely Q: How would you detect drift? A: Monitor the class mix and persistence accuracy per month, as notebook 02 did for train / val / test.",
    "M3 (Cemal): Üç sürpriz. Birincisi, 12 derinlikli tek bir ağaç neredeyse boosting kadar iyi. İkincisi, M4'ün gecikme öznitelikleri skorları neredeyse hiç değiştirmedi; çünkü anlık ölçümler yakın geçmişi zaten özetliyor. Üçüncüsü, %92 doğruluk şüpheli göründü, ama kontrollerimiz yalnızca takvim ve bölgenin %84'e ulaştığını gösterdi: simülatör çok düzenli. " +
    "Bu aynı zamanda ana sınır: veri sentetik. Her hafta içi günü aynı görünüyor, otobüs doluluğu %150'de doyuyor, mevsimsellik ve kayma yok. Gerçek sensör verisinde daha düşük skorlar bekleriz ve zamanla yeniden eğitim gerekir.\n\n" +
    "Olası soru: Bu gerçek bir şehirde işe yarar mı? Cevap: İş akışı evet, skorlar aynen taşınmaz; gerçek verinin daha gürültülü olmasını ve kaymasını bekleriz.\n" +
    "Olası soru: Kaymayı nasıl tespit edersiniz? Cevap: Sınıf dağılımını ve kalıcılık doğruluğunu aylık izleyerek; notebook 02'de eğitim / doğrulama / test için yaptığımız gibi."
  ));
}

// ---- 12. Conclusion (M4)
{
  const s = newSlide("DARK", SEC.disc, L("Conclusion & future work", "Sonuç ve gelecek çalışmalar"), "M4");
  const lgb = M.lightgbm, best = M.catboost, per = M.persistence;
  const cw = (CW - 0.5) / 2;
  const cols = [
    [L("Conclusion", "Sonuç"), [
      L(`Boosting reaches ${pct(best.accuracy)} accuracy and ${f3(best.macro_f1)} macro-F1 one hour ahead`, `Boosting bir saat önceden ${pct(best.accuracy)} doğruluk ve ${f3(best.macro_f1)} macro-F1'e ulaşıyor`),
      L(`+${f3(best.macro_f1 - per.macro_f1)} macro-F1 over persistence; the gain comes from rush-hour transitions`, `Kalıcılığa göre +${f3(best.macro_f1 - per.macro_f1)} macro-F1; kazanç yoğun saat geçişlerinden geliyor`),
      L(`LightGBM is the best accuracy / speed trade-off (${secs(lgb.fit_seconds)} fit)`, `LightGBM en iyi doğruluk / hız dengesi (${secs(lgb.fit_seconds)} eğitim)`),
      L("Hour of day plus the current traffic state carry most of the signal", "Sinyalin çoğunu günün saati ve anlık trafik durumu taşıyor"),
    ]],
    [L("Future work", "Gelecek çalışmalar"), [
      L("CatBoost with native categorical features", "Yerel kategorik özniteliklerle CatBoost"),
      L("Longer horizons (3 h, 6 h)", "Daha uzun ufuklar (3 sa, 6 sa)"),
      L("Class weights / threshold tuning for the Heavy class", "Yoğun sınıfı için sınıf ağırlıkları / eşik ayarı"),
      L("Real (non-synthetic) sensor data", "Gerçek (sentetik olmayan) sensör verisi"),
    ]],
  ];
  cols.forEach(([h, items], i) => {
    const x = MX + i * (cw + 0.5), y = 1.5;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: id("card"), x, y, w: cw, h: 4.6, rectRadius: 0.12, fill: { color: "353C46" }, line: { color: "353C46" } });
    text(s, h, { x: x + 0.35, y: y + 0.3, w: cw - 0.7, h: 0.5, fontSize: 22, bold: true, fontFace: THEME.headFontFace, color: C.accent6 });
    bullets(s, items.map((t) => [{ text: t, color: C.background1 }]), { x: x + 0.35, y: y + 1.05, w: cw - 0.7, h: 3.4, fontSize: 17 });
  });
  [C.accent4, C.accent3, C.accent2].forEach((c, i) => dot(s, MX + i * 0.45, 6.5, 0.3, c));
  text(s, L("Thank you. Questions?", "Teşekkürler. Sorular?"), { x: MX + 1.5, y: 6.42, w: 6, h: 0.45, fontSize: 18, bold: true, color: C.background1, valign: "middle" });
  s.addNotes(L(
    `M4 (Mesut): To conclude: gradient boosting forecasts next hour's traffic state with ${pct(best.accuracy)} accuracy and ${f3(best.macro_f1)} macro-F1, clearly above the persistence rule. ` +
    "The gain comes from the rush-hour transitions that persistence cannot see. LightGBM gives the same score as CatBoost in a fraction of the time. " +
    "Next steps: native categorical handling in CatBoost, longer horizons, tuning for Heavy recall, and above all testing on real sensor data.\n\n" +
    "Likely Q: Which model would you deploy? A: LightGBM: tied best score, fastest booster to retrain.\n" +
    "Likely Q: What would change on a 6-hour horizon? A: Current traffic would matter less and calendar more; we expect scores closer to the calendar-only ~84%.",
    `M4 (Mesut): Sonuç olarak: gradient boosting bir sonraki saatin trafik durumunu ${pct(best.accuracy)} doğruluk ve ${f3(best.macro_f1)} macro-F1 ile tahmin ediyor; kalıcılık kuralının açıkça üzerinde. ` +
    "Kazanç, kalıcılığın göremediği yoğun saat geçişlerinden geliyor. LightGBM, CatBoost ile aynı skoru çok daha kısa sürede veriyor. " +
    "Sonraki adımlar: CatBoost'ta yerel kategorik işleme, daha uzun ufuklar, Yoğun duyarlılığı için ayar ve en önemlisi gerçek sensör verisiyle test.\n\n" +
    "Olası soru: Hangi modeli kullanıma alırdınız? Cevap: LightGBM: en iyi skorla eşit ve yeniden eğitimi en hızlı boosting modeli.\n" +
    "Olası soru: 6 saatlik ufukta ne değişir? Cevap: Anlık trafik daha az, takvim daha çok önem kazanır; skorların yalnızca takvimle elde edilen ~%84'e yaklaşmasını bekleriz."
  ));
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
