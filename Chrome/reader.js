// Onipat: chế độ đọc (popup) — nội dung dựng bằng DOM từ cây đã lọc, không dùng innerHTML
const api = browser;
const $ = (id) => document.getElementById(id);
const t = (k, f) => WO_T(k) || f;
const P = new URLSearchParams(location.search),
  tabId = parseInt(P.get("tabId"), 10);
const NS = "http://www.w3.org/2000/svg";
const THEMES = [
  ["light", "rdThemeLight", "Sáng", "#ffffff"],
  ["sepia", "rdThemeSepia", "Giấy", "#f4ecd8"],
  ["dim", "rdThemeDim", "Xám", "#2b2e36"],
  ["dark", "rdThemeDark", "Tối", "#0e0f12"],
];
const FONTS = [
  [
    "sans",
    "rdFontSans",
    "Không chân",
    "system-ui,'Segoe UI',Roboto,sans-serif",
  ],
  ["serif", "rdFontSerif", "Có chân", "Georgia,'Times New Roman',serif"],
  [
    "mono",
    "rdFontMono",
    "Đơn cách",
    "ui-monospace,Consolas,'Courier New',monospace",
  ],
  [
    "easy",
    "rdFontEasy",
    "Dễ đọc",
    "'Atkinson Hyperlegible',Verdana,Tahoma,sans-serif",
  ],
];
const ICON = {
  sm: "M5 12h14",
  lg: "M12 5v14M5 12h14",
  orig: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5",
};
function setIcon(id, n, title) {
  const b = $(id),
    s = document.createElementNS(NS, "svg");
  for (const [k, v] of [
    ["viewBox", "0 0 24 24"],
    ["width", "16"],
    ["height", "16"],
    ["fill", "none"],
    ["stroke", "currentColor"],
    ["stroke-width", "2"],
    ["stroke-linecap", "round"],
    ["stroke-linejoin", "round"],
  ])
    s.setAttribute(k, v);
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", ICON[n]);
  s.appendChild(p);
  b.textContent = "";
  b.appendChild(s);
  b.title = title;
}
setIcon("sm", "sm", t("rdSize", "Cỡ chữ") + " −");
setIcon("lg", "lg", t("rdSize", "Cỡ chữ") + " +");
setIcon("orig", "orig", t("rdOrig", "Mở trang gốc"));
$("font").title = t("rdFont", "Font chữ");
let pref = {
    theme: "light",
    size: 100,
    font: "sans",
    width: 720,
    images: true,
  },
  srcUrl = "";
const save = () =>
  api.storage.local
    .set({
      readerTheme: pref.theme,
      readerSize: pref.size,
      readerFont: pref.font,
    })
    .catch(() => {});
function applyPref() {
  document.documentElement.dataset.theme = pref.theme;
  document.documentElement.style.setProperty("--fs", pref.size);
  document.documentElement.style.setProperty("--w", pref.width + "px");
  const f = FONTS.find((x) => x[0] === pref.font) || FONTS[0];
  document.documentElement.style.setProperty("--ff", f[3]);
  $("pct").textContent = pref.size + "%";
  $("font").value = pref.font;
  for (const b of $("themes").children)
    b.classList.toggle("on", b.dataset.k === pref.theme);
}
for (const [k, key, def, col] of THEMES) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.k = k;
  b.style.background = col;
  b.title = t(key, def);
  b.addEventListener("click", () => {
    pref.theme = k;
    applyPref();
    save();
  });
  $("themes").appendChild(b);
}
for (const [k, key, def] of FONTS) {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = t(key, def);
  $("font").appendChild(o);
}
$("font").addEventListener("change", () => {
  pref.font = $("font").value;
  applyPref();
  save();
});
const size = (d) => {
  pref.size = Math.max(60, Math.min(220, pref.size + d));
  applyPref();
  save();
};
$("sm").addEventListener("click", () => size(-10));
$("lg").addEventListener("click", () => size(10));
$("orig").addEventListener("click", () => {
  if (srcUrl) api.tabs.create({ url: srcUrl });
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "+" || e.key === "=") size(10);
  else if (e.key === "-" || e.key === "_") size(-10);
  else if (e.key === "Escape") window.close();
});

const OK =
  /^(p|h1|h2|h3|h4|h5|h6|blockquote|pre|code|ul|ol|li|br|hr|strong|b|em|i|u|s|sub|sup|a|img|figure|figcaption|table|thead|tbody|tfoot|tr|td|th|caption|dl|dt|dd|mark|small|q|cite|abbr)$/;
function build(n, parent) {
  if (typeof n === "string") {
    parent.appendChild(document.createTextNode(n));
    return;
  }
  if (!Array.isArray(n) || !OK.test(n[0])) return;
  const e = document.createElement(n[0]),
    a = n[1] || {};
  if (n[0] === "a" && /^https?:/i.test(a.href || "")) {
    e.href = a.href;
    e.target = "_blank";
    e.rel = "noopener noreferrer";
  }
  if (n[0] === "img") {
    if (!pref.images || !/^https?:/i.test(a.src || "")) return;
    e.referrerPolicy = "no-referrer";
    e.loading = "lazy";
    e.src = a.src;
    e.alt = String(a.alt || "");
  }
  if (a.colspan) e.colSpan = a.colspan | 0;
  if (a.rowspan) e.rowSpan = a.rowspan | 0;
  for (const c of n[2] || []) build(c, e);
  parent.appendChild(e);
}
function show(msg) {
  const m = document.createElement("div");
  m.id = "msg";
  m.textContent = msg;
  $("art").textContent = "";
  $("art").appendChild(m);
}
(async () => {
  try {
    const v = Object.assign({}, WO_DEFAULTS, await api.storage.local.get(null));
    pref = {
      theme: v.readerTheme,
      size: v.readerSize,
      font: v.readerFont,
      width: v.readerWidth,
      images: v.readerImages,
    };
  } catch (_) {}
  applyPref();
  if (!tabId)
    return show(
      t("rdEmpty", "Không tìm thấy nội dung bài viết trên trang này"),
    );
  show(t("loadingText", "Đang tải..."));
  let r = null;
  try {
    r = await api.tabs.sendMessage(
      tabId,
      { type: "readerExtract" },
      { frameId: 0 },
    );
  } catch (_) {
    return show(t("rdBlocked", "Trang này không cho phép đọc"));
  }
  if (!r || !r.ok)
    return show(
      t("rdEmpty", "Không tìm thấy nội dung bài viết trên trang này"),
    );
  srcUrl = r.url;
  document.title = r.title || "Onipat";
  if (r.lang) document.documentElement.lang = r.lang;
  if (r.dir) $("art").dir = r.dir;
  const art = $("art");
  art.textContent = "";
  const h = document.createElement("h1");
  h.className = "t";
  h.textContent = r.title;
  art.appendChild(h);
  const by = [
    r.byline,
    r.site,
    r.date ? new Date(r.date).toLocaleDateString() : "",
  ]
    .filter((x) => x && x !== "Invalid Date")
    .join(" · ");
  if (by) {
    const d = document.createElement("div");
    d.className = "by";
    d.textContent = by;
    art.appendChild(d);
  }
  for (const n of r.content) build(n, art);
})();
