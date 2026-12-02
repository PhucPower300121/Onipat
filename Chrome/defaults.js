var WO_DEFAULTS = {
  on: true,
  siteRules: {
    "youtube.com": ["referer"],
    "youtube-nocookie.com": ["referer"],
    "music.youtube.com": ["annoy"],
    "open.spotify.com": ["annoy"],
    "soundcloud.com": ["annoy"],
    "zingmp3.vn": ["annoy"],
    "nhaccuatui.com": ["annoy"],
    "google.com": ["fonts", "gstatic"],
    "office.com": ["fonts"],
    "microsoft365.com": ["fonts"],
    "office365.com": ["fonts"],
    "cloud.microsoft": ["fonts"],
    "live.com": ["fonts"],
    "sharepoint.com": ["fonts"],
    "office.net": ["fonts"],
    "sharepointonline.com": ["fonts"],
    "canva.com": ["fonts"],
    "figma.com": ["fonts"],
    "notion.so": ["fonts"],
    "overleaf.com": ["fonts"],
    "zoho.com": ["fonts"],
    "onlyoffice.com": ["fonts"],
    "lucid.app": ["fonts"],
    "lucidchart.com": ["fonts"],
    "miro.com": ["fonts"],
    "prezi.com": ["fonts"],
    "pitch.com": ["fonts"],
    "slides.com": ["fonts"],
    "coda.io": ["fonts"],
    "airtable.com": ["fonts"],
    "dropbox.com": ["fonts"],
    "adobe.com": ["fonts"],
    "photopea.com": ["fonts"],
  },
  rulesV: 4,
  hideCanvas: true,
  offscreen: false,
  glLow: false,
  dpr: 0,
  fps: 0,
  ytH264: true,
  imgWidth: 0,
  lazy: true,
  stubTrackers: true,
  stubGTM: false,
  noAnim: false,
  discardMin: 0,
  webrtc: "public",
  canvasNoise: false,
  blockAds: true,
  blockTrackers: true,
  blockAntiAB: true,
  chatOpt: true,
  wsBatch: 0,
  textCache: true,
  opaqueHosts: "",
  mediaBar: true,
  mediaMinSize: 120,
  dlFolder: "Onipat",
  dlSaveAs: false,
  cssPrune: false,
  cssVarPrune: false,
  superReload: false,
  superReloadDelay: 3,
  skipHidden: true,
  skipHiddenFrames: false,
  tidy: true,
  tidyScripts: false,
  noSW: false,
  skipRedirect: true,
  skipInterstitial: true,
  skipRedirectGeneric: false,
  fontSpoof: false,
  fontAllow:
    "Arial,Helvetica,Times New Roman,Times,Courier New,Courier,Verdana,Georgia,Tahoma,Trebuchet MS,Segoe UI,Calibri,Cambria,Consolas,Impact,Comic Sans MS,Lucida Console,Palatino Linotype,Roboto,Liberation Sans,Liberation Serif,Liberation Mono,DejaVu Sans,DejaVu Serif,DejaVu Sans Mono,Noto Sans,Noto Serif,Menlo,Monaco,SF Pro,San Francisco,Apple Color Emoji,Segoe UI Emoji,Segoe UI Symbol,Noto Color Emoji",
  ytFacade: true,
  blockGstatic: false,
  audioBuf: true,
  ytAdaptive: true,
  mediaDiscardMin: 0,
  recycle: 0,
  bgTimers: 0,
  minTimer: false,
  muteConsole: false,
  hideDR: true,
  cleanUrl: true,
  cleanExtra: "",
  ytNoAmbient: true,
  ytNonstop: false,
  classicSearch: false,
  searchNewTab: false,
  idleFps: 0,
  ytCapFix: true,
  ytCapEvery: 0,
  ytCapNodes: 150,
  lightFx: false,
  passive: false,
  pauseVideo: true,
  cvAuto: false,
  blockFonts: false,
  blockGoogleExtras: false,
  blockOneTap: true,
  autoplay: "all",
  autoplayMuted: true,
  permNotif: true,
  permGeo: true,
  permMedia: false,
  permGesture: true,
  referer: "smart",
  lang: "auto",
  readerTheme: "light",
  readerFont: "sans",
  readerSize: 100,
  readerWidth: 720,
  readerImages: true,
  readerMenu: true,
  devMenu: false,
  devColor: "hex",
  devCenter: false,
  devPanel: "right",
  devCapture: false,
  zoomBtn: true,
  viewerStart: "fit",
  viewerStep: 1.25,
  viewerBg: "theme",
  viewerStatus: true,
  unRight: false,
  unSelect: false,
  unKeys: false,
  theme: "dark",
  iconStyle: "default",
  dsMinTabs: 0,
  dsMaxCheck: 50,
  dsJobs: 10,
  dsPinned: false,
  dsStartup: false,
  dsStartupPinned: false,
  dsIdleOnly: false,
  dsIdleMin: 5,
  dsKeepAudible: true,
  dsKeepPaused: false,
  dsKeepForm: true,
  dsKeepNotif: false,
  dsKeepOffline: false,
  dsNow: "",
  dsMenuTab: true,
  dsZzz: true,
};

var _wo_hl = { s: null, v: [] };
function WO_hostList(s) {
  s = String(s || "");
  if (_wo_hl.s === s) return _wo_hl.v;
  _wo_hl.s = s;
  _wo_hl.v = s
    .toLowerCase()
    .split(/[\s,;]+/)
    .map(function (x) {
      return x
        .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
        .replace(/^\*\.?/, "")
        .replace(/[\/:?#].*$/, "")
        .replace(/^\./, "");
    })
    .filter(Boolean);
  return _wo_hl.v;
}
function WO_hostIn(host, s) {
  host = String(host || "").toLowerCase();
  return WO_hostList(s).some(function (x) {
    return host === x || host.endsWith("." + x);
  });
}

// ---- Quy tắc theo trang: siteRules = { host: [nhóm bị loại trừ] }, '*' = loại trừ toàn bộ ----
var WO_GROUPS = [
  "media",
  "block",
  "fonts",
  "gstatic",
  "referer",
  "privacy",
  "links",
  "perf",
  "copy",
  "yt",
  "tabs",
  "annoy",
];
// giá trị "trung tính" của từng nhóm khi trang bị loại trừ khỏi nhóm đó
var WO_NEUTRAL = {
  media: { mediaBar: false },
  block: {
    blockAds: false,
    blockTrackers: false,
    blockAntiAB: false,
    stubTrackers: false,
    stubGTM: false,
    blockGoogleExtras: false,
    blockOneTap: false,
  },
  fonts: { blockFonts: false },
  gstatic: { blockGstatic: false },
  referer: { referer: "off" },
  privacy: {
    webrtc: "off",
    canvasNoise: false,
    fontSpoof: false,
    hideDR: false,
  },
  links: {
    cleanUrl: false,
    skipRedirect: false,
    skipInterstitial: false,
    skipRedirectGeneric: false,
    classicSearch: false,
  },
  perf: {
    hideCanvas: false,
    offscreen: false,
    glLow: false,
    dpr: 0,
    fps: 0,
    idleFps: 0,
    lazy: false,
    imgWidth: 0,
    noAnim: false,
    textCache: false,
    passive: false,
    cssPrune: false,
    cssVarPrune: false,
    tidy: false,
    tidyScripts: false,
    noSW: false,
    audioBuf: false,
    wsBatch: 0,
    recycle: 0,
    bgTimers: 0,
    minTimer: false,
    muteConsole: false,
    skipHidden: false,
    skipHiddenFrames: false,
    lightFx: false,
    pauseVideo: false,
    cvAuto: false,
    superReload: false,
  },
  copy: { unRight: false, unSelect: false, unKeys: false },
  yt: {
    ytH264: false,
    ytAdaptive: false,
    ytFacade: false,
    ytNoAmbient: false,
    ytNonstop: false,
    ytCapFix: false,
  },
  tabs: {},
  annoy: {
    autoplay: "off",
    permNotif: false,
    permGeo: false,
    permMedia: false,
  },
};
function WO_rule(rules, host) {
  // gộp nhóm bị loại trừ của host (kể cả domain cha)
  host = String(host || "").toLowerCase();
  var out = [];
  if (!rules || typeof rules !== "object") return out;
  for (var k in rules)
    if (host === k || host.endsWith("." + k)) out = out.concat(rules[k] || []);
  return out;
}
function WO_off(rules, host, g) {
  // host có bị loại trừ khỏi nhóm g không (g='*': loại trừ toàn bộ)
  var r = WO_rule(rules, host);
  return r.indexOf("*") >= 0 || (g !== "*" && r.indexOf(g) >= 0);
}
function WO_eff(cfg, host) {
  // cấu hình hiệu lực cho 1 host
  var c = Object.assign({}, cfg),
    r = WO_rule(cfg.siteRules, host);
  if (r.indexOf("*") >= 0) {
    c.on = false;
    return c;
  }
  for (var i = 0; i < r.length; i++)
    if (WO_NEUTRAL[r[i]]) Object.assign(c, WO_NEUTRAL[r[i]]);
  return c;
}
function WO_ruleHosts(rules, g) {
  // danh sách host bị loại trừ khỏi nhóm g
  var o = [];
  for (var k in rules || {}) {
    var r = rules[k] || [];
    if (r.indexOf("*") >= 0 || r.indexOf(g) >= 0) o.push(k);
  }
  return o;
}

// chuyển danh sách loại trừ rời rạc của bản cũ sang siteRules
function WO_migrate(s, base) {
  var rules = Object.assign({}, base || {}),
    hit = false;
  var add = function (list, g) {
    WO_hostList(list).forEach(function (h) {
      if (!/^[a-z0-9.-]+$/.test(h)) return;
      var a = (rules[h] = (rules[h] || []).slice());
      if (a.indexOf(g) < 0 && a.indexOf("*") < 0) a.push(g);
      hit = true;
    });
  };
  add(s.exclude, "*");
  add(s.referKeep, "referer");
  add(s.fontKeep, "fonts");
  add(s.gstaticCtx, "gstatic");
  String(s.gstaticKeep || "")
    .split(/[\s,;]+/)
    .forEach(function (x) {
      x = x.replace(/[*^|]/g, "");
      if (x && x !== "gemini.gstatic.com") add(x, "gstatic");
    });
  String(s.dsExcept || "")
    .split(/[\s,;]+/)
    .filter(Boolean)
    .forEach(function (x) {
      if (x[0] !== "/") add(x, "tabs");
    });
  return { rules: WO_tidyRules(rules), changed: hit };
}

function WO_tidyRules(rules) {
  // dọn quy tắc cũ: bỏ khoá đường dẫn, gstatic cũ -> nhóm gstatic
  var r = Object.assign({}, rules);
  for (var k in r)
    if (k.indexOf("/") >= 0 || k === "gemini.gstatic.com") delete r[k];
  if (
    r["google.com"] &&
    r["google.com"].indexOf("*") < 0 &&
    r["google.com"].indexOf("fonts") >= 0 &&
    r["google.com"].indexOf("gstatic") < 0
  )
    r["google.com"] = r["google.com"].concat("gstatic");
  return r;
}
