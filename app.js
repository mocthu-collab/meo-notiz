// Meo.Notiz: PDF-Notizen im Browser. Die PDF verlässt den Computer nie;
// gespeichert werden nur die Notizen (localStorage), zugeordnet über den SHA-256 der Datei.
import * as pdfjsLib from "./vendor/pdf.min.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc = "./vendor/pdf.worker.min.mjs";
import { DICT } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const viewer = $("viewer");
const DEF_MARGIN = 240;
const CFG_V = 3;
// Pastell zuerst, dann einige kräftige Farben für Rahmen und Pfeile
const PALETTE = ["#F7A8C4", "#FFC89A", "#FFE680", "#A8E0A8", "#9FD3F5", "#C9B6FF", "#F4A6A6", "#B5EAD7",
  "#E53935", "#2F7FC9", "#2E9E5B", "#555555"];

// ------------------------------------------------------------------ Zustand
const S = {
  pdf: null, hash: null, name: "", pages: [], scale: 1.3, gen: 0,
  tool: "mark", items: [], sel: new Set(), numCur: 1, armed: false,
  editing: null, undo: [], els: new Map(), rendered: new Set(),
};
const cfg = loadCfg();

// Allgemeine Vorgaben: Gruppen A–D benennt jede Person selbst; „Fragen“ ist fest.
// Fragen-Tab: bei geschlossenem Rand entsteht nur ein ?-Symbol neben der Markierung.
function defaultTabs() {
  return [
    { id: "gA", side: "L", name: "Gruppe A", color: "#F7A8C4" },
    { id: "gB", side: "L", name: "Gruppe B", color: "#9FD3F5" },
    { id: "gC", side: "R", name: "Gruppe C", color: "#A8E0A8" },
    { id: "gD", side: "R", name: "Gruppe D", color: "#FFC89A" },
    { id: "fragen", side: "R", name: "Fragen", color: "#9FD3F5", kind: "frage", fixed: true },
  ];
}
function loadCfg() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("meonote:cfg") || "{}") || {}; } catch { saved = {}; }
  const c = Object.assign({ tabs: defaultTabs(), act: "gA", mw: { L: 0, R: 0 }, mwLast: { L: DEF_MARGIN, R: DEF_MARGIN },
    grow: true, hlAlpha: 0.45, qNum: false, links: true,
    lang: (navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en" }, saved);
  c.box = Object.assign({ stroke: "#E53935", sw: 1.5, fill: "#F7A8C4", hasFill: false, alpha: 0.35, tc: "#555555", fs: 10 }, c.box || {});
  c.arrow = Object.assign({ col: "#E53935", sw: 1.5, hs: "none", he: "tri" }, c.arrow || {});
  c.num = Object.assign({ col: "#2F7FC9", sz: 18, ns: "box" }, c.num || {});
  c.text = Object.assign({ fs: 0, ff: "sans", tc: "" }, c.text || {});
  if (saved.tabs && saved.v !== CFG_V) {
    // ältere Einstellungen: frühere Vorgabe-Tabs durch die neuen ersetzen, selbst angelegte behalten
    const oldDefault = ["Wörter", "Struktur", "Gedanken", "Fragen", "Allgemein", "Stichpunkte"];
    const own = saved.tabs.filter((t) => !(/^t[1-4]$/.test(t.id) && oldDefault.includes(t.name)));
    c.tabs = [...defaultTabs(), ...own];
  }
  if (!c.tabs.some((t) => t.kind === "frage")) c.tabs.push(defaultTabs()[4]);
  if (!c.tabs.some((t) => t.id === c.act)) c.act = c.tabs[0].id;
  c.v = CFG_V;
  return c;
}
const saveCfg = () => localStorage.setItem("meonote:cfg", JSON.stringify(cfg));
const uid = () => Math.random().toString(36).slice(2, 10);
const tabOf = (id) => cfg.tabs.find((t) => t.id === id);
const activeTab = () => tabOf(cfg.act) || cfg.tabs[0];

function lighten(hex, k = 0.84) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
function msg(t) { $("msg").textContent = t; }
// Wichtige Hinweise zusätzlich groß in der Mitte einblenden
function toast(t) {
  msg(t);
  let e = $("toast");
  if (!e) { e = document.createElement("div"); e.id = "toast"; document.body.appendChild(e); }
  e.textContent = t; e.classList.add("on");
  clearTimeout(toast.tm); toast.tm = setTimeout(() => e.classList.remove("on"), 2600);
}

// ------------------------------------------------------------------ Sprache (DE/EN)
function T(key, ...args) {
  const v = DICT[cfg.lang]?.[key] ?? DICT.de[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}
// Vorgabe-Tabs zeigen ihren Namen in der aktuellen Sprache, solange niemand sie umbenannt hat
function tabName(t) {
  if (t && ["gA", "gB", "gC", "gD", "fragen"].includes(t.id) && [DICT.de[t.id], DICT.en[t.id]].includes(t.name)) return T(t.id);
  return t?.name ?? "";
}
function applyI18n() {
  document.documentElement.lang = cfg.lang;
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.innerHTML = T(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-title]").forEach((e) => { e.title = T(e.dataset.i18nTitle); });
  document.querySelectorAll("[data-i18n-aria]").forEach((e) => e.setAttribute("aria-label", T(e.dataset.i18nAria)));
  document.querySelectorAll("[data-i18n-ph]").forEach((e) => { e.placeholder = T(e.dataset.i18nPh); });
  $("bLang").innerHTML = cfg.lang === "de" ? "<b>DE</b>/EN" : "DE/<b>EN</b>";
  if (!S.pdf) document.title = `Meo.Notiz – ${T("tagline")}`;
}

// ------------------------------------------------------------------ Speichern
let saveTimer = 0;
function persist() {
  if (!S.hash) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem("meonote:doc:" + S.hash, JSON.stringify({
        name: S.name, saved: new Date().toISOString(), items: S.items, numCur: S.numCur,
      }));
    } catch (e) { msg(T("saveFail", e.message)); }
  }, 300);
  updatePrintInfo();
}
function pushUndo() {
  S.undo.push(JSON.stringify({ items: S.items, numCur: S.numCur }));
  if (S.undo.length > 100) S.undo.shift();
}
function undo() {
  const s = S.undo.pop();
  if (!s) return msg(T("noUndo"));
  const d = JSON.parse(s);
  S.items = d.items; S.numCur = d.numCur; S.sel.clear();
  autoMargins(); redrawAll(); renderNums(); persist();
}

// ------------------------------------------------------------------ PDF öffnen
async function sha256(buf) {
  const h = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function openFile(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return msg(T("notPdf"));
  commitEdit();
  msg(T("loading"));
  const buf = await file.arrayBuffer();
  try {
    S.hash = await sha256(buf);
    S.pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
  } catch (e) { S.pdf = null; return msg(T("openFail", e.message)); }
  S.name = file.name; S.pages = [];
  for (let i = 1; i <= S.pdf.numPages; i++) {
    const vp = (await S.pdf.getPage(i)).getViewport({ scale: 1 });
    S.pages.push({ w: vp.width, h: vp.height });
  }
  const saved = JSON.parse(localStorage.getItem("meonote:doc:" + S.hash) || "null");
  S.items = saved?.items || []; S.numCur = saved?.numCur || 1;
  S.undo = []; S.sel.clear();
  autoMargins(false);
  $("welcome").hidden = true;
  document.title = `${file.name} – Meo.Notiz`;
  fitWidth();
  renderNums(); updatePrintInfo();
  msg(T("opened", file.name, S.pages.length) + (S.items.length ? T("restored", countNotes()) : ""));
  if (!$("contDlg").hidden) updateContDlg();
}
const countNotes = () => S.items.filter((i) => i.k === "note").length;

// ------------------------------------------------------------------ Seiten
function pageW(p) { return cfg.mw.L + S.pages[p].w + cfg.mw.R; }

function buildPages() {
  S.gen++; S.rendered.clear(); S.els.clear();
  viewer.textContent = "";
  const sc = S.scale;
  S.pages.forEach((pg, p) => {
    const d = document.createElement("div");
    d.className = "page"; d.dataset.p = p;
    d.style.width = pageW(p) * sc + "px"; d.style.height = pg.h * sc + "px";
    for (const side of ["L", "R"]) {
      const m = document.createElement("div");
      m.className = "marg " + side; m.style.width = cfg.mw[side] * sc + "px";
      if (!cfg.mw[side]) m.style.display = "none";
      d.appendChild(m);
    }
    viewer.appendChild(d);
    drawItems(p);
  });
  renderVisible();
}

// Nur sichtbare Seiten (plus etwas Vorlauf) zeichnen
let visQueued = false;
function renderVisible() {
  if (visQueued) return;
  visQueued = true;
  setTimeout(() => {
    visQueued = false;
    const top = viewer.scrollTop - 800, bottom = viewer.scrollTop + viewer.clientHeight + 800;
    for (const d of viewer.children) {
      if (d.offsetTop > bottom) break;
      if (d.offsetTop + d.offsetHeight >= top) renderPage(+d.dataset.p);
    }
  }, 40);
}

// Laufende Zeichnungen merken, damit Vorschau und Druck auf fertige Seiten warten
const renderJobs = new Map();
function renderPage(p) {
  if (S.rendered.has(p)) return renderJobs.get(p) || Promise.resolve();
  const job = renderPageNow(p); renderJobs.set(p, job); return job;
}
async function renderPageNow(p) {
  if (S.rendered.has(p)) return;
  S.rendered.add(p);
  const gen = S.gen, sc = S.scale;
  const page = await S.pdf.getPage(p + 1);
  if (gen !== S.gen) return;
  const vp = page.getViewport({ scale: sc });
  // Schärfe für Bildschirm und Druck, aber höchstens ~4 Megapixel je Seite (Speicher bei langen PDFs)
  const dpr = Math.min(Math.min(window.devicePixelRatio || 1, 2) * 1.5, Math.sqrt(4e6 / (vp.width * vp.height)));
  const cv = document.createElement("canvas");
  cv.width = Math.floor(vp.width * dpr); cv.height = Math.floor(vp.height * dpr);
  cv.style.width = vp.width + "px"; cv.style.height = vp.height + "px";
  cv.style.left = cfg.mw.L * sc + "px";
  const div = viewer.querySelector(`.page[data-p="${p}"]`);
  if (!div) return;
  div.prepend(cv);
  const done = page.render({ canvasContext: cv.getContext("2d"), viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] }).promise
    .catch((e) => { if (e?.name !== "RenderingCancelledException") msg(T("renderFail", p + 1)); });
  const tl = document.createElement("div");
  tl.className = "textLayer";
  tl.style.left = cfg.mw.L * sc + "px";
  tl.style.setProperty("--scale-factor", sc);
  div.appendChild(tl);
  try {
    await new pdfjsLib.TextLayer({ textContentSource: page.streamTextContent(), container: tl, viewport: vp }).render();
  } catch { /* gescannte PDF ohne Text: Markieren nicht möglich */ }
  // Verhindert, dass die Auswahl beim Ziehen über Leerräume bis ans Seitenende springt (wie im PDF.js-Viewer)
  const end = document.createElement("div");
  end.className = "endOfContent";
  tl.appendChild(end);
  tl.addEventListener("pointerdown", () => tl.classList.add("selecting"));
  await done;
}

async function renderAllPages() {
  for (let p = 0; p < S.pages.length; p++) await renderPage(p);
}

// ------------------------------------------------------------------ Anmerkungen zeichnen
// Notizen im Rand speichern x relativ zum Rand (xr); freie Notizen (side "P") x relativ zur PDF-Seite.
function noteX(n) {
  if (n.side === "L") return -cfg.mw.L + n.xr;
  if (n.side === "R") return S.pages[n.p].w + n.xr;
  return n.x;
}
const px = (v) => v * S.scale + "px";
const X = (x) => (x + cfg.mw.L) * S.scale;   // Seitenkoordinate (pt) -> Pixel im Seiten-Div
const colorOf = (it) => it.col || (tabOf(it.tab)?.color) || "#9C84E8";

function renderRich(el, text) {
  el.textContent = "";
  el.classList.toggle("empty", !text);
  for (const part of (text || "").split(/(\*\*[^*]+\*\*)/)) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**")) {
      const b = document.createElement("b"); b.textContent = part.slice(2, -2); el.appendChild(b);
    } else el.appendChild(document.createTextNode(part));
  }
}

function drawItems(p) {
  const div = viewer.querySelector(`.page[data-p="${p}"]`);
  if (!div) return;
  div.querySelectorAll(".note,.num,.hl,.box,svg.links,svg.arrows").forEach((e) => {
    if (S.editing && e.dataset.id === S.editing) return;
    S.els.delete(e.dataset.id); e.remove();
  });
  const sc = S.scale;
  for (const it of S.items) {
    if (it.p !== p) continue;
    if (it.k === "hl") {
      const c = rgba(colorOf(it), cfg.hlAlpha);
      for (const [x, y, w, h] of it.rects) {
        const e = document.createElement("div");
        e.className = "hl"; e.dataset.id = it.id; e.style.background = c;
        e.style.left = X(x) + "px"; e.style.top = px(y); e.style.width = px(w); e.style.height = px(h);
        div.appendChild(e);
      }
    } else if (it.k === "num") {
      const e = document.createElement("div");
      e.className = "num" + (it.qn ? " q" : " ns-" + (it.ns || "box")) + (S.sel.has(it.id) ? " sel" : ""); e.dataset.id = it.id;
      e.style.left = X(it.x) + "px"; e.style.top = px(it.y);
      if (it.qn) {
        // Fragesymbol: ? immer rot, Nummer schwarz
        e.innerHTML = `<span class="qm">?</span>` + (cfg.qNum ? `<span class="qd">-${it.qn}</span>` : "");
        e.style.height = px(16); e.style.fontSize = px(11);
        e.style.padding = `0 ${px(4)}`; e.style.minWidth = px(16); e.style.borderWidth = px(1.2);
      } else {
        const s = it.sz || 18, c = it.col || "#2F7FC9";
        e.textContent = it.n;
        e.style.width = e.style.height = px(s); e.style.fontSize = px(s * 0.6);
        e.style.borderColor = e.style.color = c;
      }
      div.appendChild(e); S.els.set(it.id, e);
    } else if (it.k === "box") {
      if (S.editing === it.id) { S.els.set(it.id, div.querySelector(`.box[data-id="${it.id}"]`)); continue; }
      const e = document.createElement("div");
      e.className = "box" + (S.sel.has(it.id) ? " sel" : ""); e.dataset.id = it.id;
      placeBox(e, it);
      renderRich(e, it.text || "");
      const g = document.createElement("span"); g.className = "grip"; e.appendChild(g);
      div.appendChild(e); S.els.set(it.id, e);
    } else if (it.k === "note") {
      if (it.side !== "P" && cfg.mw[it.side] < 1) continue;   // Rand geschlossen: Notiz ausblenden
      if (S.editing === it.id) { S.els.set(it.id, div.querySelector(`.note[data-id="${it.id}"]`)); continue; }
      const c = colorOf(it);
      const e = document.createElement("div");
      e.className = "note" + (S.sel.has(it.id) ? " sel" : ""); e.dataset.id = it.id;
      e.dataset.ph = (tabName(tabOf(it.tab)) || T("note")) + " …";
      e.style.background = lighten(c); e.style.borderColor = lighten(c, 0.45); e.style.color = it.tc || shade(c);
      placeNote(e, it);
      renderRich(e, it.text);
      const g = document.createElement("span"); g.className = "grip"; e.appendChild(g);
      div.appendChild(e); S.els.set(it.id, e);
    }
  }
  drawLinks(p);
  drawArrows(p);
}
// Gezeichnete Pfeile (Werkzeug „Pfeil“)
function drawArrows(p) {
  const div = viewer.querySelector(`.page[data-p="${p}"]`);
  if (!div) return;
  div.querySelector("svg.arrows")?.remove();
  const list = S.items.filter((i) => i.p === p && i.k === "arrow");
  if (!list.length) return;
  const NS = "http://www.w3.org/2000/svg", sc = S.scale;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "arrows");
  svg.setAttribute("width", div.style.width); svg.setAttribute("height", div.style.height);
  for (const a of list) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "arrow" + (S.sel.has(a.id) ? " sel" : "")); g.dataset.id = a.id;
    const x1 = X(a.x1), y1 = a.y1 * sc, x2 = X(a.x2), y2 = a.y2 * sc;
    const sw = Math.max(1, a.sw * sc), len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, hs = Math.max(7, (4 + a.sw * 2.5) * sc);
    const [hsT, heT] = arrowEnds(a), op = a.a ?? 1;
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); g.appendChild(e); return e; };
    // Ende zeichnen; (vx, vy) zeigt von der Linie zur Spitze. Rückgabe: um wie viel die Linie kürzer wird
    const end = (type, tx, ty, vx, vy) => {
      const cx = tx - vx * hs, cy = ty - vy * hs, w = hs * 0.45;
      const L = `${cx - vy * w},${cy + vx * w}`, Rr = `${cx + vy * w},${cy - vx * w}`;
      if (type === "tri") { mk("polygon", { points: `${tx},${ty} ${L} ${Rr}`, fill: a.col, opacity: op }); return hs * 0.85; }
      if (type === "open") { mk("polyline", { points: `${L} ${tx},${ty} ${Rr}`, fill: "none", stroke: a.col, "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: op }); return 0; }
      if (type === "dot") { mk("circle", { cx: tx, cy: ty, r: Math.max(3, hs * 0.32), fill: a.col, opacity: op }); return 0; }
      if (type === "bar") { mk("line", { x1: tx - vy * w, y1: ty + vx * w, x2: tx + vy * w, y2: ty - vx * w, stroke: a.col, "stroke-width": sw, "stroke-linecap": "round", opacity: op }); return 0; }
      return 0;
    };
    mk("line", { x1, y1, x2, y2, class: "hit" });
    const line = mk("line", { stroke: a.col, "stroke-width": sw, "stroke-linecap": "round", opacity: op });
    const cutE = end(heT, x2, y2, ux, uy), cutS = end(hsT, x1, y1, -ux, -uy);
    line.setAttribute("x1", x1 + ux * cutS); line.setAttribute("y1", y1 + uy * cutS);
    line.setAttribute("x2", x2 - ux * cutE); line.setAttribute("y2", y2 - uy * cutE);
    // Griffe an Anfang und Ende (sichtbar, wenn der Pfeil ausgewählt ist)
    mk("circle", { cx: x1, cy: y1, r: 5, class: "ah", "data-end": "1" });
    mk("circle", { cx: x2, cy: y2, r: 5, class: "ah", "data-end": "2" });
    svg.appendChild(g); S.els.set(a.id, g);
  }
  div.appendChild(svg);
}
// Enden eines Pfeils: [Anfang, Ende]; ältere Pfeile hatten nur „head“
function arrowEnds(a) {
  if (a.hs || a.he) return [a.hs || "none", a.he || "none"];
  return { both: ["tri", "tri"], none: ["none", "none"] }[a.head] || ["none", "tri"];
}
function placeNote(e, it) {
  e.style.left = X(noteX(it)) + "px"; e.style.top = px(it.y);
  e.style.width = px(it.w); e.style.fontSize = px(it.fs);
  e.style.fontFamily = FONTS[it.ff] || "";
}
const FONTS = { serif: "Georgia, \"Times New Roman\", serif", hand: "\"Segoe Print\", \"Chalkboard SE\", \"Comic Sans MS\", cursive" };
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
function placeBox(e, it) {
  e.style.left = X(it.x) + "px"; e.style.top = px(it.y);
  e.style.width = px(it.w); e.style.height = px(it.h);
  e.style.border = `${Math.max(0.5, it.sw * S.scale)}px solid ${it.stroke}`;
  e.style.background = it.hasFill ? rgba(it.fill, it.alpha) : "transparent";
  e.style.color = it.tc; e.style.fontSize = px(it.fs);
}
// etwas dunkler, damit Pastell-Linien sichtbar bleiben
function deeper(hex) {
  const n = parseInt(hex.slice(1), 16);
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * 0.8).toString(16).padStart(2, "0")).join("");
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * 0.62).toString(16).padStart(2, "0")).join("");
}

function drawLinks(p) {
  const div = viewer.querySelector(`.page[data-p="${p}"]`);
  if (!div) return;
  div.querySelector("svg.links")?.remove();
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "links");
  svg.setAttribute("width", div.style.width); svg.setAttribute("height", div.style.height);
  const sc = S.scale;
  for (const n of S.items) {
    if (!cfg.links || n.p !== p || n.k !== "note" || !n.anchors?.length) continue;
    if (n.side !== "P" && cfg.mw[n.side] < 1) continue;
    const el = S.els.get(n.id);
    const h = el ? el.offsetHeight / sc : n.fs * 1.6;
    const c = colorOf(n);
    const nx = noteX(n);
    for (const a of n.anchors) {
      const toRight = a.x > nx + n.w;          // Notiz links vom Text -> Pfeil startet rechts
      const sx = toRight ? nx + n.w : nx;
      const sy = n.y + Math.min(h / 2, n.fs * 0.8);
      const line = document.createElementNS(NS, "line");
      line.setAttribute("x1", X(sx)); line.setAttribute("y1", sy * sc);
      line.setAttribute("x2", X(a.x)); line.setAttribute("y2", a.y * sc);
      line.setAttribute("stroke", deeper(c)); line.setAttribute("stroke-width", Math.max(1, 0.9 * sc));
      line.setAttribute("stroke-dasharray", `${4 * sc} ${3 * sc}`); line.setAttribute("opacity", "0.75");
      svg.appendChild(line);
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", X(a.x)); dot.setAttribute("cy", a.y * sc); dot.setAttribute("r", 2.2 * sc);
      dot.setAttribute("fill", deeper(c));
      svg.appendChild(dot);
    }
  }
  div.appendChild(svg);
}

function redrawAll() { S.pages.forEach((_, p) => drawItems(p)); updateSide(); }

// Notizen in einem Rand, die sich überlappen, nach unten schieben (Reihenfolge bleibt)
function unstack(pages) {
  for (const p of new Set(pages)) {
    let moved = false;
    for (const side of ["L", "R"]) {
      let bottom = -Infinity;
      const col = S.items.filter((n) => n.k === "note" && n.p === p && n.side === side).sort((a, b) => a.y - b.y);
      for (const n of col) {
        const el = S.els.get(n.id);
        const h = el ? el.offsetHeight / S.scale : n.fs * 1.6;
        if (n.y < bottom + 4) { n.y = bottom + 4; moved = true; }
        bottom = n.y + h;
      }
    }
    if (moved) drawItems(p);
  }
}

// ------------------------------------------------------------------ Notizen anlegen
function ensureMargin(side) {
  if (cfg.mw[side] >= 60) return false;
  cfg.mw[side] = Math.max(60, cfg.mwLast?.[side] || DEF_MARGIN); saveCfg(); syncMarginInputs(); buildPages();
  return true;
}
// Ein Rand ist nur offen, wenn dort Notizen stehen (oder er von Hand geöffnet wurde).
function autoMargins(rebuild = true) {
  let changed = false;
  for (const side of ["L", "R"]) {
    const has = S.items.some((n) => n.k === "note" && n.side === side);
    if (has && cfg.mw[side] < 1) { cfg.mw[side] = cfg.mwLast[side] || DEF_MARGIN; changed = true; }
    if (!has && cfg.mw[side] > 0) { cfg.mwLast[side] = cfg.mw[side]; cfg.mw[side] = 0; changed = true; }
  }
  if (changed) { saveCfg(); syncMarginInputs(); if (rebuild && S.pdf) buildPages(); }
}

function freeY(p, side, want, h) {
  const others = S.items.filter((n) => n.k === "note" && n.p === p && n.side === side)
    .map((n) => ({ y: n.y, h: (S.els.get(n.id)?.offsetHeight || n.fs * 20) / S.scale }))
    .sort((a, b) => a.y - b.y);
  let y = Math.max(4, want);
  for (const o of others) if (y < o.y + o.h + 4 && y + h > o.y - 4) y = o.y + o.h + 6;
  return y;
}

function newNote(p, side, x, y, tab, extra = {}) {
  const mw = cfg.mw[side] || DEF_MARGIN;
  const w = side === "P" ? 170 : Math.max(60, mw - 20);
  const fs = extra.fs || lastFontSize(p);
  const n = Object.assign({ id: uid(), k: "note", p, side, tab: tab.id, col: tab.color, w, fs, text: "", anchors: [], tc: cfg.noteTc || undefined }, extra);
  if (side === "P") n.x = x; else n.xr = 10;
  n.y = side === "P" ? y : freeY(p, side, y, fs * 1.6 + 8);
  return n;
}
// Neue Notizen übernehmen die Schrift der letzten Notiz; die erste wird so groß gewählt,
// dass sie auf A4 gedruckt etwa 11 pt hat.
function lastFontSize(p = 0) {
  const notes = S.items.filter((i) => i.k === "note");
  if (notes.length) return notes[notes.length - 1].fs;
  return S.pages[p] ? Math.max(12, Math.ceil(11 / printFactor(p) * 2) / 2) : 14;
}

function markSelection(shift) {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  // Auswahl auf ganze Wörter erweitern
  const W = /[\p{L}\p{N}_\-]/u;
  if (range.startContainer.nodeType === 3) {
    let i = range.startOffset; const t = range.startContainer.data;
    while (i > 0 && W.test(t[i - 1])) i--;
    range.setStart(range.startContainer, i);
  }
  if (range.endContainer.nodeType === 3) {
    let i = range.endOffset; const t = range.endContainer.data;
    while (i < t.length && W.test(t[i])) i++;
    range.setEnd(range.endContainer, i);
  }
  const div = (range.startContainer.parentElement || range.startContainer).closest?.(".page");
  if (!div) return;
  const p = +div.dataset.p, R = div.getBoundingClientRect(), sc = S.scale, pg = S.pages[p];
  const quote = sel.toString().replace(/\s+/g, " ").trim();
  let rects = [...range.getClientRects()]
    .map((r) => [(r.left - R.left) / sc - cfg.mw.L, (r.top - R.top) / sc, r.width / sc, r.height / sc])
    .filter(([x, y, w, h]) => w > 1 && h > 2 && x > -2 && x + w < pg.w + 2 && y >= 0 && y < pg.h);
  sel.removeAllRanges();
  if (!rects.length || !quote) return;
  // Rechtecke derselben Zeile zusammenfassen
  rects.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const lines = [];
  for (const r of rects) {
    const l = lines.find((q) => Math.abs((q[1] + q[3] / 2) - (r[1] + r[3] / 2)) < Math.min(q[3], r[3]) / 2);
    if (l) { const x1 = Math.min(l[0], r[0]), x2 = Math.max(l[0] + l[2], r[0] + r[2]); l[0] = x1; l[2] = x2 - x1; l[1] = Math.min(l[1], r[1]); l[3] = Math.max(l[3], r[3]); }
    else lines.push([...r]);
  }
  const tab = activeTab();
  pushUndo();
  const first = lines[0];
  const anchor = (side) => side === "L" ? { x: first[0], y: first[1] + first[3] / 2 }
    : { x: lines[0][0] + lines[0][2], y: first[1] + first[3] / 2 };
  // Mit Umschalttaste: zur zuletzt angelegten Notiz desselben Tabs hinzufügen
  const last = shift && [...S.items].reverse().find((i) => i.k === "note" && i.p === p && i.tab === tab.id);
  if (last) {
    last.anchors.push(anchor(last.side));
    S.items.push({ id: uid(), k: "hl", p, rects: lines, tab: tab.id, col: tab.color, note: last.id, quote });
    persist(); drawItems(p);
    return msg(T("addedToLast"));
  }
  // Fragen-Tab: nächste Fragenummer ?-n (läuft über das ganze Dokument)
  const qn = tab.kind === "frage" ? Math.max(0, ...S.items.map((i) => i.qn || 0)) + 1 : 0;
  if (qn && cfg.mw[tab.side] < 1) {
    // Rand geschlossen: nur das Symbol ?-n rechts neben der Markierung
    const lastLine = lines[lines.length - 1];
    const b = { id: uid(), k: "num", p, qn, tab: tab.id, col: tab.color, x: Math.min(lastLine[0] + lastLine[2] + 2, pg.w - 22), y: lastLine[1] - 9, quote };
    S.items.push(b, { id: uid(), k: "hl", p, rects: lines, tab: tab.id, col: tab.color, note: b.id, quote });
    persist(); drawItems(p);
    return msg(T("qMarked", tab.side));
  }
  const rebuilt = ensureMargin(tab.side);
  // Die Notiz übernimmt den markierten Text; bei Fragen beginnt sie mit ? bzw. ?-n
  const n = newNote(p, tab.side, 0, first[1] - 3, tab, { quote, text: qn ? (cfg.qNum ? `?-${qn} ` : "? ") : quote });
  if (qn) n.qn = qn;
  n.anchors.push(anchor(tab.side));
  S.items.push(n, { id: uid(), k: "hl", p, rects: lines, tab: tab.id, col: tab.color, note: n.id, quote });
  persist();
  drawItems(p);
  if (rebuilt) msg(T("marginOpened", tab.side));
  startEdit(n.id);
}

// ------------------------------------------------------------------ Bearbeiten
function startEdit(id) {
  commitEdit();
  const it = S.items.find((i) => i.id === id);
  const el = S.els.get(id);
  if (!it || !el) return;
  pushUndo();
  S.editing = id;
  el.classList.add("edit"); el.classList.remove("empty");
  el.textContent = it.text;
  el.contentEditable = "plaintext-only";
  if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
  el.focus();
  const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  el.oninput = () => drawLinks(it.p);
}
function commitEdit() {
  if (!S.editing) return;
  const id = S.editing; S.editing = null;
  const it = S.items.find((i) => i.id === id);
  const el = viewer.querySelector(`.note[data-id="${id}"],.box[data-id="${id}"]`);
  if (it && el) {
    it.text = el.innerText.replace(/\n+$/, "");
    el.remove(); S.els.delete(id);
    drawItems(it.p); unstack([it.p]);
  }
  persist();
}

// ------------------------------------------------------------------ Maus
let drag = null;
viewer.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || !S.pdf) return;
  const div = e.target.closest(".page");
  const noteEl = e.target.closest(".note,.num,.box,.arrow");
  if (noteEl && noteEl.dataset.id === S.editing) return;
  if (S.editing) commitEdit();
  if (e.target.classList.contains("ah")) {
    const it = S.items.find((i) => i.id === noteEl.dataset.id);
    drag = { kind: "end", it, end: e.target.dataset.end, div, moved: false };
    document.body.classList.add("drawing"); e.preventDefault(); return;
  }
  if (e.target.classList.contains("grip")) {
    const it = S.items.find((i) => i.id === noteEl.dataset.id);
    drag = { kind: "resize", it, x0: e.clientX, y0: e.clientY, w0: it.w, h0: it.h, fs0: it.fs, moved: false };
    e.preventDefault(); return;
  }
  if (S.tool === "box" && div && !noteEl) {
    const R = div.getBoundingClientRect();
    const x = (e.clientX - R.left) / S.scale - cfg.mw.L, y = (e.clientY - R.top) / S.scale;
    const st = cfg.box;
    const it = { id: uid(), k: "box", p: +div.dataset.p, x, y, w: 1, h: 1, text: "", ...st };
    drag = { kind: "draw", it, x0: x, y0: y, div, moved: false };
    document.body.classList.add("drawing"); window.getSelection().removeAllRanges();
    e.preventDefault(); return;
  }
  if (S.tool === "arrow" && div && !noteEl) {
    const R = div.getBoundingClientRect();
    const x = (e.clientX - R.left) / S.scale - cfg.mw.L, y = (e.clientY - R.top) / S.scale;
    const it = { id: uid(), k: "arrow", p: +div.dataset.p, x1: x, y1: y, x2: x, y2: y, col: cfg.arrow.col, sw: cfg.arrow.sw, a: cfg.arrow.a ?? 1, hs: arrowEnds(cfg.arrow)[0], he: arrowEnds(cfg.arrow)[1] };
    drag = { kind: "draw", it, div, moved: false };
    document.body.classList.add("drawing"); window.getSelection().removeAllRanges();
    e.preventDefault(); return;
  }
  if (noteEl) {
    const id = noteEl.dataset.id;
    if (e.shiftKey || e.ctrlKey) S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id);
    else if (!S.sel.has(id)) { S.sel.clear(); S.sel.add(id); }
    refreshSel();
    const items = S.items.filter((i) => S.sel.has(i.id) && i.p === +div.dataset.p);
    drag = { kind: "move", items, start: items.map((i) => ({ i, x: i.k === "note" && i.side !== "P" ? i.xr : i.x, y: i.y, a: i.k === "arrow" ? [i.x1, i.y1, i.x2, i.y2] : null })), x0: e.clientX, y0: e.clientY, moved: false };
    e.preventDefault(); return;
  }
  if (!div) { S.sel.clear(); refreshSel(); return; }
  const R = div.getBoundingClientRect();
  const x = (e.clientX - R.left) / S.scale - cfg.mw.L, y = (e.clientY - R.top) / S.scale;
  const p = +div.dataset.p;
  if (S.tool === "num") {
    pushUndo();
    const s = cfg.num.sz;
    S.items.push({ id: uid(), k: "num", p, x: x - s / 2, y: y - s / 2, n: S.numCur, col: cfg.num.col, sz: s, ns: cfg.num.ns });
    S.numCur++; persist(); drawItems(p); renderNums();
    e.preventDefault(); return;
  }
  if (S.tool === "text") {
    pushUndo();
    const side = x < 0 ? "L" : x > S.pages[p].w ? "R" : "P";
    const n = newNote(p, side, x, y, activeTab(), cfg.text.fs ? { fs: cfg.text.fs } : {});
    if (cfg.text.ff && cfg.text.ff !== "sans") n.ff = cfg.text.ff;
    if (cfg.text.tc) n.tc = cfg.text.tc;
    if (side !== "P") n.xr = side === "L" ? x + cfg.mw.L : x - S.pages[p].w;
    n.y = y;
    S.items.push(n); drawItems(p); startEdit(n.id);
    e.preventDefault(); return;
  }
  if (S.tool === "select" || !e.target.closest(".textLayer")) { S.sel.clear(); refreshSel(); }
});

window.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const sc = S.scale;
  if (!drag.moved) {
    drag.moved = true; pushUndo();
    if (drag.kind === "draw") { S.items.push(drag.it); drawItems(drag.it.p); }
  }
  if (drag.kind === "end") {
    const R = drag.div.getBoundingClientRect(), pg = S.pages[drag.it.p], it = drag.it;
    let x = Math.max(-cfg.mw.L, Math.min(pg.w + cfg.mw.R, (e.clientX - R.left) / sc - cfg.mw.L));
    let y = Math.max(0, Math.min(pg.h, (e.clientY - R.top) / sc));
    const [ox, oy] = drag.end === "1" ? [it.x2, it.y2] : [it.x1, it.y1];
    if (e.shiftKey) {   // Shift: in 15°-Schritten
      const ang = Math.round(Math.atan2(y - oy, x - ox) / (Math.PI / 12)) * (Math.PI / 12), d = Math.hypot(x - ox, y - oy);
      x = ox + Math.cos(ang) * d; y = oy + Math.sin(ang) * d;
    }
    if (drag.end === "1") { it.x1 = x; it.y1 = y; } else { it.x2 = x; it.y2 = y; }
    drawArrows(it.p); return;
  }
  if (drag.kind === "draw") {
    // Seitenlage bei jeder Bewegung neu messen (die Ansicht kann beim Ziehen scrollen)
    const R = drag.div.getBoundingClientRect(), pg = S.pages[drag.it.p];
    const x = Math.max(-cfg.mw.L, Math.min(pg.w + cfg.mw.R, (e.clientX - R.left) / sc - cfg.mw.L));
    const y = Math.max(0, Math.min(pg.h, (e.clientY - R.top) / sc));
    const it = drag.it;
    if (it.k === "arrow") {
      if (e.shiftKey) {
        const ang = Math.round(Math.atan2(y - it.y1, x - it.x1) / (Math.PI / 12)) * (Math.PI / 12), d = Math.hypot(x - it.x1, y - it.y1);
        it.x2 = it.x1 + Math.cos(ang) * d; it.y2 = it.y1 + Math.sin(ang) * d;
      } else { it.x2 = x; it.y2 = y; }
      drawArrows(it.p); return;
    }
    it.x = Math.min(x, drag.x0); it.y = Math.min(y, drag.y0);
    it.w = Math.abs(x - drag.x0); it.h = Math.abs(y - drag.y0);
    const el = S.els.get(it.id); if (el) placeBox(el, it);
    return;
  }
  if (drag.kind === "resize" && drag.it.k === "box") {
    const it = drag.it;
    it.w = Math.max(8, drag.w0 + (e.clientX - drag.x0) / sc);
    it.h = Math.max(8, drag.h0 + (e.clientY - drag.y0) / sc);
    placeBox(S.els.get(it.id), it); return;
  }
  if (drag.kind === "resize") {
    const it = drag.it;
    it.w = Math.max(40, Math.round(drag.w0 + (e.clientX - drag.x0) / sc));
    if (cfg.grow) it.fs = Math.max(5, Math.round(drag.fs0 * it.w / drag.w0 * 2) / 2);
    placeNote(S.els.get(it.id), it); drawLinks(it.p); updateSide();
  } else {
    const dx = (e.clientX - drag.x0) / sc, dy = (e.clientY - drag.y0) / sc;
    for (const s of drag.start) {
      const i = s.i;
      if (i.k === "arrow") { i.x1 = s.a[0] + dx; i.y1 = s.a[1] + dy; i.x2 = s.a[2] + dx; i.y2 = s.a[3] + dy; continue; }
      if (i.k === "note" && i.side !== "P") i.xr = s.x + dx; else i.x = s.x + dx;
      i.y = s.y + dy;
      const el = S.els.get(i.id);
      if (!el) continue;
      if (i.k === "note") placeNote(el, i); else if (i.k === "box") placeBox(el, i); else { el.style.left = X(i.x) + "px"; el.style.top = px(i.y); }
    }
    if (drag.start.length) { drawLinks(drag.start[0].i.p); if (drag.start.some((s) => s.a)) drawArrows(drag.start[0].i.p); }
  }
});
window.addEventListener("pointerup", () => {
  const d = drag; drag = null;
  document.body.classList.remove("drawing");
  if (!d?.moved) return;
  if (d.kind === "draw") {
    const tiny = d.it.k === "arrow" ? Math.hypot(d.it.x2 - d.it.x1, d.it.y2 - d.it.y1) < 6 : d.it.w < 6 || d.it.h < 6;
    if (tiny) { S.items = S.items.filter((i) => i !== d.it); drawItems(d.it.p); return; }
    S.sel.clear(); S.sel.add(d.it.id); refreshSel();
  }
  if (d.kind === "resize" && d.it.k === "note") unstack([d.it.p]);
  if (d.kind === "move" && d.items.length === 1 && d.items[0].k === "note") tryMerge(d.items[0]);
  persist();
});

// Eine Notiz auf eine andere gezogen: auf Wunsch zu einer zusammenführen
function tryMerge(a) {
  const ea = S.els.get(a.id); if (!ea) return;
  const ra = ea.getBoundingClientRect();
  const b = S.items.find((n) => {
    if (n === a || n.k !== "note" || n.p !== a.p) return false;
    const eb = S.els.get(n.id); if (!eb) return false;
    const rb = eb.getBoundingClientRect();
    const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
    const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    return ox > Math.min(ra.width, rb.width) * 0.3 && oy > Math.min(ra.height, rb.height) * 0.3;
  });
  if (!b) return;
  if (!confirm(T("confirmMerge"))) { unstack([a.p]); persist(); return; }
  const [top, bot] = a.y <= b.y ? [a, b] : [b, a];
  top.text = [top.text, bot.text].filter((t) => t && t.trim()).join("\n----------\n");
  top.anchors = [...(top.anchors || []), ...(bot.anchors || [])];
  S.items.forEach((h) => { if (h.k === "hl" && h.note === bot.id) h.note = top.id; });
  S.items = S.items.filter((i) => i !== bot);
  S.sel.clear(); S.sel.add(top.id);
  drawItems(top.p); unstack([top.p]); refreshSel(); persist();
  msg(T("merged"));
}

viewer.addEventListener("dblclick", (e) => {
  const el = e.target.closest(".note,.box");
  if (el && el.dataset.id !== S.editing) startEdit(el.dataset.id);
});
// Textstelle unter einem Punkt; beginnt der Zug knapp neben dem Wort, wird bis zu 30 px seitlich gesucht.
function caretAt(x, y, dir) {
  for (let dx = 0; dx <= 30; dx += 3) {
    const cx = x + dir * dx;
    const hit = document.elementFromPoint(cx, y);
    if (!hit || hit.tagName !== "SPAN" || !hit.closest(".textLayer")) continue;
    if (document.caretPositionFromPoint) {
      const c = document.caretPositionFromPoint(cx, y);
      if (c?.offsetNode?.nodeType === 3) return [c.offsetNode, c.offset];
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(cx, y);
      if (r?.startContainer?.nodeType === 3) return [r.startContainer, r.startOffset];
    }
    const t = hit.firstChild;
    if (t?.nodeType === 3) return [t, dir > 0 ? 0 : t.length];
  }
  return null;
}
let markStart = null;
viewer.addEventListener("pointerdown", (e) => {
  markStart = S.tool === "mark" && e.target.closest(".textLayer") ? [e.clientX, e.clientY] : null;
}, true);
document.addEventListener("mouseup", (e) => {
  viewer.querySelectorAll(".textLayer.selecting").forEach((t) => t.classList.remove("selecting"));
  if (S.tool !== "mark" || drag) return;
  const start = markStart; markStart = null;
  setTimeout(() => {
    const s = window.getSelection();
    let n = s && !s.isCollapsed && s.anchorNode;
    // Hat der Browser nichts ausgewählt (Zug begann neben dem Text), Auswahl selbst bilden
    if (!n && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) {
      const fwd = e.clientY > start[1] + 4 || (Math.abs(e.clientY - start[1]) <= 4 && e.clientX >= start[0]);
      const a = caretAt(start[0], start[1], fwd ? 1 : -1), b = caretAt(e.clientX, e.clientY, fwd ? -1 : 1);
      if (a && b) {
        const r = document.createRange();
        r.setStart(...(fwd ? a : b)); r.setEnd(...(fwd ? b : a));
        if (!r.collapsed) { s.removeAllRanges(); s.addRange(r); n = s.anchorNode; }
      }
    }
    if (n && (n.nodeType === 1 ? n : n.parentElement).closest(".textLayer")) markSelection(e.shiftKey);
  }, 0);
});
viewer.addEventListener("focusout", (e) => {
  if (S.editing && e.target.dataset?.id === S.editing) commitEdit();
});
viewer.addEventListener("wheel", (e) => {
  if (!e.ctrlKey || !S.pdf) return;
  e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
}, { passive: false });
viewer.addEventListener("scroll", () => {
  if (!S.pdf) return;
  renderVisible();
  const mid = viewer.scrollTop + viewer.clientHeight / 2;
  let p = 0;
  for (const d of viewer.children) if (d.offsetTop <= mid) p = +d.dataset.p;
  $("pageInfo").textContent = T("page", p + 1, S.pages.length, Math.round(S.scale / 1.3333 * 100));
});

// ------------------------------------------------------------------ Auswahl & Seitenleiste
function refreshSel() {
  viewer.querySelectorAll(".note,.num,.box,.arrow").forEach((e) => e.classList.toggle("sel", S.sel.has(e.dataset.id)));
  updateSide(); updateBoxPanel(); renderPalette(); updateContext();
}
function selNotes() { return S.items.filter((i) => i.k === "note" && S.sel.has(i.id)); }
function updateSide() {
  const ns = selNotes(), all = countNotes();
  $("selInfo").textContent = !ns.length ? T("selNone")
    : ns.length === all && all > 1 ? T("selAll", all) : T("selSome", ns.length);
  $("fs").value = ns.length ? ns[0].fs : lastFontSize();
  $("fw").value = ns.length ? ns[0].w : "";
  $("grow").checked = cfg.grow;
}
$("fs").addEventListener("change", () => {
  const v = parseFloat($("fs").value), ns = selNotes();
  if (!ns.length || !(v > 0)) return;
  pushUndo(); ns.forEach((n) => (n.fs = v));
  redrawAll(); unstack(ns.map((n) => n.p)); persist();
});
$("fw").addEventListener("change", () => {
  const v = parseFloat($("fw").value), ns = selNotes();
  if (!ns.length || !(v >= 40)) return;
  pushUndo();
  ns.forEach((n) => { if (cfg.grow) n.fs = Math.round(n.fs * v / n.w * 2) / 2; n.w = v; });
  redrawAll(); unstack(ns.map((n) => n.p)); persist();
});
$("grow").addEventListener("change", () => { cfg.grow = $("grow").checked; saveCfg(); });

function updateBoxPanel() { renderPalette(); }

function deleteSel() {
  if (!S.sel.size) return msg(T("nothingSel"));
  pushUndo();
  const ids = new Set(S.sel);
  S.items = S.items.filter((i) => !ids.has(i.id) && !(i.k === "hl" && ids.has(i.note)));
  S.sel.clear(); persist(); redrawAll(); autoMargins();
}

// ------------------------------------------------------------------ Nummern
function renderNums() {
  const box = $("nums"); box.textContent = "";
  const start = Math.floor((S.numCur - 1) / 3) * 3 + 1;
  for (let k = start; k < start + 3; k++) {
    const b = document.createElement("button");
    b.textContent = k; b.title = T("numSet", k);
    if (S.tool === "num" && k === S.numCur) b.classList.add("on");
    b.onclick = () => { S.numCur = k; setTool("num"); };
    box.appendChild(b);
  }
  const r = document.createElement("button");
  r.className = "reset"; r.textContent = "↺ 1"; r.title = T("numReset");
  r.onclick = () => { S.numCur = 1; persist(); renderNums(); };
  box.appendChild(r);
}

// ------------------------------------------------------------------ Tabs
function renderTabs() {
  for (const side of ["L", "R"]) {
    const box = $("tabs" + side); box.textContent = "";
    for (const t of cfg.tabs.filter((t) => t.side === side)) {
      const b = document.createElement("span");
      b.className = "tab" + (t.id === cfg.act ? " act" : "");
      b.textContent = tabName(t); b.title = T("tab_t");
      b.style.background = lighten(t.color); b.style.borderColor = lighten(t.color, 0.4); b.style.color = shade(t.color);
      b.onclick = () => { cfg.act = t.id; saveCfg(); setTool("mark"); renderTabs(); };
      b.ondblclick = () => renameTab(t);
      b.oncontextmenu = (e) => { e.preventDefault(); tabMenu(t, e.clientX, e.clientY); };
      box.appendChild(b);
    }
  }
  renderPalette();
}
function renameTab(t) {
  const n = prompt(T("tabName"), tabName(t));
  if (n && n.trim()) { t.name = n.trim().slice(0, 30); saveCfg(); renderTabs(); redrawAll(); }
}
function pickColor(t) {
  const c = $("colorPick"); c.value = t.color;
  c.oninput = () => { t.color = c.value; S.items.forEach((i) => { if (i.tab === t.id) i.col = t.color; }); saveCfg(); persist(); renderTabs(); redrawAll(); };
  c.click();
}
function tabMenu(t, x, y) {
  const other = t.side === "L" ? "R" : "L";
  showMenu(x, y, [
    [T("m_rename"), () => renameTab(t)],
    [T("m_color"), () => pickColor(t)],
    [other === "R" ? T("m_toR") : T("m_toL"), () => { t.side = other; saveCfg(); renderTabs(); }],
    [T("m_delTab"), () => {
      if (t.fixed) return msg(T("fixedTab"));
      if (cfg.tabs.length < 2) return msg(T("minOneTab"));
      if (!confirm(T("confirmDelTab", tabName(t)))) return;
      cfg.tabs = cfg.tabs.filter((q) => q !== t);
      if (cfg.act === t.id) cfg.act = cfg.tabs[0].id;
      saveCfg(); renderTabs();
    }],
  ]);
}
document.querySelectorAll(".addtab").forEach((b) => b.onclick = () => {
  const n = prompt(T("newTab"));
  if (!n || !n.trim()) return;
  const used = new Set(cfg.tabs.map((t) => t.color));
  const t = { id: uid(), side: b.dataset.side, name: n.trim().slice(0, 30), color: PALETTE.find((c) => !used.has(c)) || PALETTE[cfg.tabs.length % PALETTE.length] };
  cfg.tabs.push(t); cfg.act = t.id; saveCfg(); renderTabs(); setTool("mark");
});

function showMenu(x, y, entries) {
  const m = $("menu"); m.textContent = "";
  for (const [label, fn] of entries) {
    const b = document.createElement("button"); b.textContent = label;
    b.onclick = () => { m.hidden = true; fn(); };
    m.appendChild(b);
  }
  m.style.left = x + "px"; m.style.top = y + "px"; m.hidden = false;
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#menu")) $("menu").hidden = true; });

viewer.addEventListener("contextmenu", (e) => {
  const el = e.target.closest(".note,.num,.box,.arrow");
  if (!el) return;
  e.preventDefault();
  if (!S.sel.has(el.dataset.id)) { S.sel.clear(); S.sel.add(el.dataset.id); refreshSel(); }
  const it = S.items.find((i) => i.id === el.dataset.id);
  const entries = [[T("m_delete"), deleteSel]];
  if (it.k === "note") {
    entries.unshift([T("m_edit"), () => startEdit(it.id)]);
    for (const t of cfg.tabs) if (t.id !== it.tab) entries.push([T("m_moveTo", tabName(t)), () => {
      pushUndo(); it.tab = t.id; it.col = t.color;
      S.items.forEach((h) => { if (h.k === "hl" && h.note === it.id) { h.tab = t.id; h.col = t.color; } });
      if (it.side !== "P" && it.side !== t.side) { it.side = t.side; it.xr = 10; ensureMargin(t.side); }
      persist(); redrawAll();
    }]);
  }
  showMenu(e.clientX, e.clientY, entries);
});

// ------------------------------------------------------------------ Ränder, Zoom, Werkzeuge
function syncMarginInputs() {
  for (const s of ["L", "R"]) {
    $("mw" + s).value = cfg.mw[s] || cfg.mwLast[s] || DEF_MARGIN;
    $("open" + s).checked = cfg.mw[s] > 0;
    $("row" + s).classList.toggle("on", cfg.mw[s] > 0);
  }
}
for (const side of ["L", "R"]) {
  $("mw" + side).addEventListener("change", (e) => {
    const v = Math.max(0, Math.min(600, Math.round(+e.target.value || 0)));
    if (v > 0) cfg.mwLast[side] = v;
    cfg.mw[side] = v; syncMarginInputs();
    saveCfg(); if (S.pdf) buildPages(); updatePrintInfo();
  });
  $("open" + side).addEventListener("change", (e) => {
    if (e.target.checked) cfg.mw[side] = cfg.mwLast[side] || DEF_MARGIN;
    else { if (cfg.mw[side] > 0) cfg.mwLast[side] = cfg.mw[side]; cfg.mw[side] = 0; }
    saveCfg(); syncMarginInputs(); if (S.pdf) buildPages(); updatePrintInfo();
  });
}

function zoom(f) {
  if (!S.pdf) return;
  const ratio = viewer.scrollTop / Math.max(1, viewer.scrollHeight);
  S.scale = Math.max(0.4, Math.min(5, S.scale * f));
  buildPages();
  viewer.scrollTop = ratio * viewer.scrollHeight;
  viewer.dispatchEvent(new Event("scroll"));
}
function fitWidth() {
  if (!S.pdf) return;
  const maxW = Math.max(...S.pages.map((_, p) => pageW(p)));
  S.scale = Math.max(0.4, (viewer.clientWidth - 40) / maxW);
  zoom(1);
}
$("zIn").onclick = () => zoom(1.15);
$("zOut").onclick = () => zoom(1 / 1.15);
$("zFit").onclick = fitWidth;

function setTool(t) {
  S.tool = t;
  document.querySelectorAll(".tool").forEach((b) => b.classList.toggle("on", b.dataset.tool === t));
  document.body.className = document.body.className.replace(/\bt-\w+/g, "").trim() + " t-" + t;
  renderNums();
  if (S.ready) {
    if (t !== "select" && S.sel.size) { S.sel.clear(); refreshSel(); }
    renderPalette(); updateContext();
  }
}
document.querySelectorAll(".tool").forEach((b) => b.onclick = () => setTool(b.dataset.tool));

// ------------------------------------------------------------------ Druck
// Jede Seite samt Rändern wird auf A4 quer eingepasst (281 × 194 mm bedruckbar).
const A4 = { w: 281 * 72 / 25.4, h: 194 * 72 / 25.4 };
function printFactor(p) { return Math.min(A4.w / pageW(p), A4.h / S.pages[p].h); }
const marginNotes = () => S.items.filter((i) => i.k === "note" && i.side !== "P");
function updatePrintInfo() {
  const el = $("printInfo"); if (!el) return;
  const notes = marginNotes();
  el.classList.remove("warn");
  if (!S.pdf || !notes.length) { el.textContent = T("noNotes"); $("pFsVal").textContent = ""; return; }
  const min = Math.min(...notes.map((n) => n.fs * printFactor(n.p)));
  el.textContent = T("printMin", min.toFixed(1)) + (min < 8 ? T("printSmall") : T("printOk"));
  if (min < 8) el.classList.add("warn");
  $("pFsVal").textContent = min.toFixed(1) + " pt";
}

// Druckdialog: Vorschau eines Blatts + Schriftgröße der Randnotizen
const PV = { p: 0, final: false };
function openPrintDialog(final = false) {
  if (!S.pdf) return toast(T("pdfFirst"));
  commitEdit();
  PV.final = final === true;
  // Titel und Knopf: Drucken oder „Als PDF fertigstellen“
  document.querySelector("#printDlg h3").textContent = T(PV.final ? "finalTitle" : "pd_title");
  $("pGo").textContent = T(PV.final ? "finalGo" : "pd_go");
  $("pdFinalHint").hidden = !PV.final;
  if (!marginNotes().length && !PV.final) return doPrint();   // ohne Randnotizen gibt es nichts einzustellen
  if (!marginNotes().length) { $("pdFs").hidden = true; } else $("pdFs").hidden = false;
  const mid = viewer.scrollTop + viewer.clientHeight / 2;
  PV.p = 0; for (const d of viewer.children) if (d.offsetTop <= mid) PV.p = +d.dataset.p;
  // lieber eine Seite mit Randnotizen zeigen
  if (marginNotes().length && !marginNotes().some((n) => n.p === PV.p)) PV.p = marginNotes()[0].p;
  $("printDlg").hidden = false;
  updatePrintInfo(); drawPreview();
}
async function drawPreview() {
  const p = PV.p, sheet = $("pvSheet");
  $("pvInfo").textContent = T("pd_sheet", p + 1, S.pages.length);
  await renderPage(p);
  const src = viewer.querySelector(`.page[data-p="${p}"]`); if (!src) return;
  // A4 quer, 8 mm Rand (wie @page)
  const W = 360, H = W * 210 / 297, pxPerPt = W / (297 * 72 / 25.4), m = 8 * 72 / 25.4 * pxPerPt;
  sheet.style.width = W + "px"; sheet.style.height = H + "px"; sheet.textContent = "";
  const clone = src.cloneNode(true);
  clone.querySelector(".textLayer")?.remove();
  const cvs = src.querySelectorAll("canvas"), cc = clone.querySelectorAll("canvas");
  cc.forEach((c, k) => { try { c.getContext("2d").drawImage(cvs[k], 0, 0); } catch {} });
  const s = printFactor(p) * pxPerPt / S.scale;
  const w = pageW(p) * S.scale * s;
  clone.style.transform = `scale(${s})`;
  clone.style.left = Math.max(m, (W - w) / 2) + "px"; clone.style.top = m + "px";
  sheet.appendChild(clone);
}
function closePrintDialog() { $("printDlg").hidden = true; $("pvSheet").textContent = ""; }
function scaleMarginNotes(d) {
  pushUndo();
  for (const n of marginNotes()) n.fs = Math.max(5, Math.min(60, n.fs + d));
  persist(); redrawAll(); unstack([...new Set(marginNotes().map((n) => n.p))]);
  updatePrintInfo(); updateSide(); drawPreview();
}
$("pFsDown").onclick = () => scaleMarginNotes(-1);
$("pFsUp").onclick = () => scaleMarginNotes(1);
$("pvPrev").onclick = () => { if (PV.p > 0) { PV.p--; drawPreview(); } };
$("pvNext").onclick = () => { if (PV.p < S.pages.length - 1) { PV.p++; drawPreview(); } };
$("pCancel").onclick = closePrintDialog;
$("pGo").onclick = () => { closePrintDialog(); doPrint(); };
$("printDlg").addEventListener("pointerdown", (e) => { if (e.target.id === "printDlg") closePrintDialog(); });

async function doPrint() {
  if (!S.pdf) return toast(T("pdfFirst"));
  commitEdit();
  toast(T("printPrep"));
  await renderAllPages();
  // 1 CSS-px = 0,75 pt beim Drucken
  viewer.querySelectorAll(".page").forEach((d) => {
    const p = +d.dataset.p;
    d.style.setProperty("--print-zoom", (printFactor(p) / 0.75 / S.scale).toFixed(4));
  });
  msg(T("printOpen"));
  window.print();
}
$("bPrint").onclick = () => openPrintDialog(false);
$("bFinal").onclick = () => openPrintDialog(true);

// ------------------------------------------------------------------ Zusammenfassung
// Alle Notizen auf einer Seite, nach Kategorien (Tabs) in deren Farbe geordnet
function openSummary() {
  if (!S.pdf) return toast(T("pdfFirst"));
  commitEdit();
  const body = $("sumBody"); body.textContent = "";
  const quotesOf = (id) => S.items.filter((h) => h.k === "hl" && h.note === id).map((h) => h.quote).filter(Boolean);
  // Einträge: Notizen und reine Fragezeichen (ohne Notiz)
  const entries = S.items.filter((i) => i.k === "note" || (i.k === "num" && i.qn));
  if (!entries.length) { body.textContent = T("sumEmpty"); $("sumDlg").hidden = false; return; }
  const order = cfg.tabs.map((t) => t.id);
  const groups = new Map();
  for (const it of entries) {
    const key = order.includes(it.tab) ? it.tab : "_";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  const keys = [...order.filter((k) => groups.has(k)), ...(groups.has("_") ? ["_"] : [])];
  for (const key of keys) {
    const tab = tabOf(key), col = tab?.color || "#9C84E8";
    const list = groups.get(key).sort((a, b) => a.p - b.p || a.y - b.y);
    const sec = document.createElement("section"); sec.className = "sumSec";
    sec.style.setProperty("--c", col); sec.style.setProperty("--cl", lighten(col)); sec.style.setProperty("--cd", shade(col));
    const h = document.createElement("h4");
    h.innerHTML = `<span class="dot"></span>${esc(tab ? tabName(tab) : T("note"))} <small>${T("sumCount", list.length)}</small>`;
    sec.appendChild(h);
    for (const it of list) {
      const row = document.createElement("button"); row.className = "sumItem"; row.type = "button";
      const pg = document.createElement("span"); pg.className = "pg"; pg.textContent = T("sumPage", it.p + 1);
      const box = document.createElement("div"); box.className = "txt";
      const quotes = it.k === "note" ? quotesOf(it.id) : [it.quote].filter(Boolean);
      const text = it.k === "note" ? (it.text || "").trim() : (it.qn ? `?-${it.qn}` : "");
      for (const q of quotes) if (q !== text) { const qe = document.createElement("div"); qe.className = "q"; qe.textContent = cfg.lang === "de" ? "„" + q + "“" : "“" + q + "”"; box.appendChild(qe); }
      if (text) { const te = document.createElement("div"); te.className = "t"; renderRich(te, text); box.appendChild(te); }
      row.append(pg, box);
      row.onclick = () => jumpTo(it);
      sec.appendChild(row);
    }
    body.appendChild(sec);
  }
  $("sumDlg").hidden = false;
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function jumpTo(it) {
  $("sumDlg").hidden = true;
  const d = viewer.querySelector(`.page[data-p="${it.p}"]`); if (!d) return;
  viewer.scrollTo({ top: Math.max(0, d.offsetTop + it.y * S.scale - viewer.clientHeight / 3), behavior: "smooth" });
  setTimeout(() => { S.sel.clear(); S.sel.add(it.id); refreshSel(); }, 350);
}
$("bSum").onclick = openSummary;
$("sumClose").onclick = () => { $("sumDlg").hidden = true; };
$("sumDlg").addEventListener("pointerdown", (e) => { if (e.target.id === "sumDlg") $("sumDlg").hidden = true; });

// ------------------------------------------------------------------ Export / Import
function exportNotes() {
  if (!S.pdf) return toast(T("pdfFirst"));
  commitEdit();
  const data = { app: "Meo.Notiz", version: 1, doc: { name: S.name, sha256: S.hash, pages: S.pages.length },
    tabs: cfg.tabs, numCur: S.numCur, items: S.items };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download = S.name.replace(/\.pdf$/i, "") + ".meonote.json";
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  msg(T("exported"));
}
async function importNotes(file) {
  if (!file) return;
  if (!S.pdf) return toast(T("importFirst"));
  let d;
  try { d = JSON.parse(await file.text()); } catch { return msg(T("badFile")); }
  if (!Array.isArray(d.items)) return msg(T("badFile"));
  if (d.doc?.sha256 && d.doc.sha256 !== S.hash &&
      !confirm(T("otherDoc", d.doc.name))) return;
  pushUndo();
  for (const t of d.tabs || []) if (!tabOf(t.id)) cfg.tabs.push(t);
  saveCfg(); renderTabs();
  S.items = d.items.filter((i) => i.p < S.pages.length); S.numCur = d.numCur || 1;
  persist(); redrawAll(); renderNums();
  msg(T("imported", countNotes())); $("contDlg").hidden = true;
}

// Weiterbearbeiten: zwei Schritte – erst die PDF, dann die Arbeitsdatei
function updateContDlg() {
  const ok = !!S.pdf;
  $("contS1").classList.toggle("done", ok);
  $("contPdfName").textContent = ok ? "✓ " + S.name : "";
  $("contJsonName").textContent = ok ? T("contFind", S.name.replace(/\.pdf$/i, "") + ".meonote.json") : "";
  $("contJson").disabled = !ok;
  $("contSave").disabled = !ok;
  $("contSaveName").textContent = ok ? T("contSaveAs", S.name.replace(/\.pdf$/i, "") + ".meonote.json") : "";
}
function openContDlg() { updateContDlg(); $("contDlg").hidden = false; }
$("bImport").onclick = openContDlg;
$("contPdf").onclick = () => $("filePdf").click();
$("contJson").onclick = () => $("fileJson").click();
$("contSave").onclick = () => { exportNotes(); $("contDlg").hidden = true; };
$("contClose").onclick = () => { $("contDlg").hidden = true; };
$("contDlg").addEventListener("pointerdown", (e) => { if (e.target.id === "contDlg") $("contDlg").hidden = true; });
$("fileJson").onchange = (e) => { importNotes(e.target.files[0]); e.target.value = ""; };
$("bOpen").onclick = () => $("filePdf").click();
$("filePdf").onchange = (e) => { openFile(e.target.files[0]); e.target.value = ""; };
$("bUndo").onclick = undo;
$("bDelete").onclick = deleteSel;

const frame = $("frame");
frame.addEventListener("dragover", (e) => { e.preventDefault(); frame.classList.add("drag"); });
frame.addEventListener("dragleave", () => frame.classList.remove("drag"));
frame.addEventListener("drop", (e) => { e.preventDefault(); frame.classList.remove("drag"); openFile(e.dataTransfer.files[0]); });

// ------------------------------------------------------------------ Tastatur
document.addEventListener("keydown", (e) => {
  const typing = S.editing || /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") {
    if (!$("printDlg").hidden) { closePrintDialog(); return; }
    if (!$("sumDlg").hidden) { $("sumDlg").hidden = true; return; }
    if (!$("contDlg").hidden) { $("contDlg").hidden = true; return; }
    if (S.editing) { commitEdit(); return; }
    S.sel.clear(); S.armed = false; renderNums(); refreshSel(); $("menu").hidden = true; return;
  }
  if (mod && e.key.toLowerCase() === "p") { e.preventDefault(); openPrintDialog(false); return; }
  if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); exportNotes(); return; }
  if (mod && e.key.toLowerCase() === "o") { e.preventDefault(); $("filePdf").click(); return; }
  if (typing) return;
  if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  else if (mod && e.key.toLowerCase() === "a") {
    e.preventDefault();
    S.sel = new Set(S.items.filter((i) => i.k === "note").map((i) => i.id)); refreshSel();
  } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteSel(); }
  else if (!mod && !e.altKey) {
    const t = { v: "select", h: "mark", t: "text", r: "box", p: "arrow", n: "num" }[e.key.toLowerCase()];
    if (t) setTool(t);
  }
});

// ------------------------------------------------------------------ Start
// ------------------------------------------------------------------ Stil-Tafel
// Eine Tafel für alle Werkzeuge (wie „Kiểu dáng“ in der Desktop-Version).
// Sind Objekte ausgewählt, gilt sie für diese, sonst als Vorgabe für das aktive Werkzeug.
// Jedes Werkzeug zeigt nur seine eigenen Einstellungen
const SUPPORT = {
  note: ["stroke", "alpha"],                          // Markieren: Farbe, Deckkraft
  text: ["ff", "fs", "tc"],                           // Textfeld: Schrift, Größe, Textfarbe
  box: ["stroke", "sw", "fill", "hasFill", "alpha"],  // Rahmen: Rand, Hintergrund
  arrow: ["stroke", "sw", "hs", "he"],                // Pfeil: Farbe, Stärke, Anfang, Ende
  num: ["nst", "stroke", "fs"],                       // Nummerierung: Darstellung, Farbe, Größe
};
const kindOf = (i) => (i.k === "note" && i.side === "P" ? "text" : i.k);

function styleTarget() {
  const sel = S.items.filter((i) => S.sel.has(i.id) && ["note", "box", "arrow"].includes(i.k) || (S.sel.has(i.id) && i.k === "num" && !i.qn));
  if (sel.length) { const k = kindOf(sel[0]); return { kind: k, sel: sel.filter((i) => kindOf(i) === k) }; }
  return { kind: { text: "text", box: "box", arrow: "arrow", num: "num" }[S.tool] || "note", sel: null };
}
function styGet(kind, it, k) {
  if (kind === "note") {
    const c = it ? colorOf(it) : activeTab().color;
    if (k === "stroke") return c;
    if (k === "alpha") return cfg.hlAlpha;
    if (k === "tc") return (it ? it.tc : cfg.noteTc) || shade(c);
    return undefined;
  }
  if (kind === "text") {
    if (k === "fs") return it ? it.fs : cfg.text.fs || 14;
    if (k === "ff") return (it ? it.ff : cfg.text.ff) || "sans";
    if (k === "tc") return (it ? it.tc : cfg.text.tc) || shade(it ? colorOf(it) : activeTab().color);
    return undefined;
  }
  if (kind === "box") return (it || cfg.box)[k];
  if (kind === "arrow") { const o = it || cfg.arrow; return k === "stroke" ? o.col : k === "alpha" ? o.a ?? 1 : k === "hs" ? arrowEnds(o)[0] : k === "he" ? arrowEnds(o)[1] : o[k]; }
  if (kind === "num") { const o = it || cfg.num; return k === "stroke" ? o.col : k === "fs" ? o.sz : k === "nst" ? o.ns || "box" : undefined; }
}
function stySet(kind, it, k, v) {
  if (kind === "note") {
    if (k === "alpha") cfg.hlAlpha = v;
    else if (k === "tc") { if (it) it.tc = v; else cfg.noteTc = v; }
    else if (k === "stroke") {
      if (it) { it.col = v; S.items.forEach((h) => { if (h.k === "hl" && h.note === it.id) h.col = v; }); }
      else { const tab = activeTab(); tab.color = v; S.items.forEach((i) => { if (i.tab === tab.id) i.col = v; }); renderTabs(); }
    }
  } else if (kind === "text") { (it || cfg.text)[k] = v; }
  else if (kind === "box") { const o = it || cfg.box; o[k] = v; if (k === "fill") o.hasFill = true; }
  else if (kind === "arrow") {
    const o = it || cfg.arrow;
    if (k === "hs" || k === "he") { [o.hs, o.he] = arrowEnds(o); delete o.head; }
    o[k === "stroke" ? "col" : k === "alpha" ? "a" : k] = v;
  }
  else if (kind === "num") { (it || cfg.num)[{ stroke: "col", fs: "sz", nst: "ns" }[k]] = v; }
}
function applyStyle(k, v, live = false) {
  const t = styleTarget();
  if (t.sel) { if (!live) pushUndo(); t.sel.forEach((i) => stySet(t.kind, i, k, v)); } else stySet(t.kind, null, k, v);
  saveCfg(); persist(); redrawAll();
}
function renderPalette() {
  if (!$("styFor")) return;
  const t = styleTarget(), it = t.sel?.[0] || null, sup = SUPPORT[t.kind];
  $("styFor").textContent = T("k_" + t.kind) + (t.sel ? " " + T("nSel", t.sel.length) : t.kind === "note" ? ` · ${tabName(activeTab())}` : "");
  $("lStroke").textContent = T(t.kind === "box" ? "border" : "color");
  $("sFf").value = styGet(t.kind, it, "ff") || "sans";
  for (const [id, k] of [["sHs", "hs"], ["sHe", "he"], ["sNst", "nst"]]) {
    const v = styGet(t.kind, it, k);
    $(id).querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
  }
  document.querySelectorAll("#fsStyle [data-k]").forEach((row) => row.classList.toggle("off", !sup.includes(row.dataset.k)));
  for (const k of ["stroke", "fill", "tc"]) $("c_" + k).style.background = styGet(t.kind, it, k) || "#ffffff";
  $("sSw").value = styGet(t.kind, it, "sw") ?? "";
  $("sHasFill").checked = !!styGet(t.kind, it, "hasFill");
  $("sAlpha").value = styGet(t.kind, it, "alpha") ?? 1;
  $("sFs").value = styGet(t.kind, it, "fs") ?? "";
}
// Farbfelder öffnen die Pastell-Palette
function openPop(k, btn) {
  const pop = $("cpop"); pop.textContent = "";
  for (const c of PALETTE) {
    const b = document.createElement("button"); b.className = "sw"; b.style.background = c; b.title = c;
    b.onclick = () => { pop.hidden = true; applyStyle(k, c); };
    pop.appendChild(b);
  }
  const own = document.createElement("button"); own.className = "own"; own.textContent = T("ownColor");
  own.onclick = () => {
    pop.hidden = true;
    const cp = $("colorPick"), t = styleTarget();
    cp.value = styGet(t.kind, t.sel?.[0] || null, k) || "#ffffff";
    cp.oninput = () => applyStyle(k, cp.value, true);
    cp.click();
  };
  pop.appendChild(own);
  const r = btn.getBoundingClientRect();
  pop.style.left = Math.max(8, r.right - 210) + "px"; pop.style.top = r.bottom + 4 + "px"; pop.hidden = false;
}
for (const k of ["stroke", "fill", "tc"]) $("c_" + k).onclick = (e) => { e.stopPropagation(); openPop(k, e.currentTarget); };
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#cpop,.cpill")) $("cpop").hidden = true; });
$("sSw").addEventListener("change", (e) => { const v = parseFloat(e.target.value); if (v > 0) applyStyle("sw", v); });
$("sFs").addEventListener("change", (e) => { const v = parseFloat(e.target.value); if (v > 0) applyStyle("fs", v); });
$("sHasFill").addEventListener("change", (e) => applyStyle("hasFill", e.target.checked));
$("sFf").addEventListener("change", (e) => applyStyle("ff", e.target.value));
for (const [id, k] of [["sHs", "hs"], ["sHe", "he"]]) $(id).querySelectorAll("button").forEach((b) => b.onclick = () => applyStyle(k, b.dataset.v));
// Richtung umkehren: Anfang und Ende tauschen
$("sSwap").onclick = () => {
  const t = styleTarget(); if (t.kind !== "arrow") return;
  const list = t.sel || [cfg.arrow];
  if (t.sel) pushUndo();
  list.forEach((o) => { const [s, e] = arrowEnds(o); o.hs = e; o.he = s; delete o.head; });
  saveCfg(); persist(); redrawAll(); renderPalette();
};
$("sNst").querySelectorAll("button").forEach((b) => b.onclick = () => applyStyle("nst", b.dataset.v));
$("sAlpha").addEventListener("pointerdown", () => { if (styleTarget().sel) pushUndo(); });
$("sAlpha").addEventListener("input", (e) => applyStyle("alpha", parseFloat(e.target.value), true));
// Seitenleiste: Abschnitte passend zum Werkzeug bzw. zur Auswahl
function updateContext() {
  const kinds = new Set(S.items.filter((i) => S.sel.has(i.id)).map((i) => i.k));
  $("fsNote").hidden = !(S.tool === "mark" || S.items.some((i) => S.sel.has(i.id) && i.k === "note" && i.side !== "P"));
  $("fsNum").hidden = S.tool !== "num";
  $("fsStyle").hidden = S.tool === "select" && !S.sel.size;
}
$("links").checked = cfg.links;
$("links").addEventListener("change", (e) => { cfg.links = e.target.checked; saveCfg(); redrawAll(); });$("qNum").checked = cfg.qNum;
$("qNum").addEventListener("change", (e) => { cfg.qNum = e.target.checked; saveCfg(); redrawAll(); });

// Sprachumschalter
function setLang(l) {
  cfg.lang = l; saveCfg(); applyI18n();
  renderTabs(); renderNums(); updateSide(); updatePrintInfo(); renderPalette();
  if (S.pdf) { redrawAll(); viewer.dispatchEvent(new Event("scroll")); }
}
$("bLang").onclick = () => setLang(cfg.lang === "de" ? "en" : "de");
applyI18n();
S.ready = true;
updatePrintInfo();
syncMarginInputs(); renderTabs(); renderNums(); setTool("mark"); updateSide(); updateBoxPanel(); renderPalette();
window.addEventListener("resize", () => { if (S.pdf) viewer.dispatchEvent(new Event("scroll")); });
