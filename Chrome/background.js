importScripts("compat.js", "defaults.js", "i18n.js", "clean.js", "mux.js");
const api = browser;
const T = (k, ...a) => WO_T(k, ...a) || k;
api.action.onClicked.addListener(() => api.runtime.openOptionsPage());
let cfg = Object.assign({}, WO_DEFAULTS);
const RTC = {
  public: "default_public_interface_only",
  proxy: "disable_non_proxied_udp",
  kill: "disable_non_proxied_udp",
};
async function rtc() {
  const v = cfg.on && RTC[cfg.webrtc];
  try {
    if (v) await api.privacy.network.webRTCIPHandlingPolicy.set({ value: v });
    else await api.privacy.network.webRTCIPHandlingPolicy.clear({});
  } catch (_) {}
}
const migrate = async (s) => {
  // gộp các danh sách loại trừ rời rạc của bản cũ vào siteRules
  if (s.rulesV >= 4) return false;
  const m = WO_migrate(
    s,
    Object.assign({}, WO_DEFAULTS.siteRules, s.siteRules),
  );
  await api.storage.local.set({ siteRules: m.rules, rulesV: 4 });
  await api.storage.local.remove([
    "exclude",
    "referKeep",
    "fontKeep",
    "gstaticCtx",
    "gstaticKeep",
    "dsExcept",
    "dsOnly",
    "dsOnlyList",
    "unOnly",
  ]);
  return true;
};
const iconSet = (k) => {
  const p = {};
  for (const n of [16, 32, 48, 128]) p[n] = "icons-onipat/" + k + n + ".png";
  return p;
};
const applyIcon = () => {
  try {
    const a = api.action || api.browserAction,
      k =
        { mono: "mono", inverse: "inverse", legacy: "legacy" }[cfg.iconStyle] ||
        "icon";
    const r = a.setIcon({ path: iconSet(k) });
    if (r && r.catch) r.catch(() => {});
  } catch (_) {}
};
const load = () =>
  api.storage.local.get(null).then(async (s) => {
    if (await migrate(s)) s = await api.storage.local.get(null);
    cfg = Object.assign({}, WO_DEFAULTS, s);
    applyIcon();
    try {
      const u = api.contextMenus.update("onipat-reader", {
        visible: cfg.readerMenu !== false,
      });
      if (u && u.catch) u.catch(() => {});
      const u2 = api.contextMenus.update("onipat-dev", {
        visible: !!cfg.devMenu,
      });
      if (u2 && u2.catch) u2.catch(() => {});
    } catch (_) {}
    rtc();
    dsMenuVis();
    syncRules();
  });
let ready = load();
api.storage.onChanged.addListener((c) => {
  ready = load();
  if (c && c.lang) ready.then(buildMenus);
});

const hostOf = (u) => {
  try {
    return new URL(u).hostname;
  } catch (_) {
    return "";
  }
};
const excluded = (u, g) => WO_off(cfg.siteRules, hostOf(u), g || "*");
// Web hiển thị tài liệu cần font: luôn được tải font (cả blockFonts lẫn fonts.gstatic.com)
const isYT = (u) => /(^|\.)youtube(-nocookie)?\.com$/.test(hostOf(u));

// ---- Chặn/redirect bằng declarativeNetRequest (Chrome MV3 không còn webRequest blocking) ----
const RT_ALL = [
  "main_frame",
  "sub_frame",
  "stylesheet",
  "script",
  "image",
  "font",
  "object",
  "xmlhttprequest",
  "ping",
  "media",
  "websocket",
  "other",
];
const DT = ["script", "image", "sub_frame", "xmlhttprequest", "ping", "other"];
const DEST = {
  script: "/stub.js",
  image: "/1x1.gif",
  sub_frame: "/blank.html",
};
const okHost = (h) => /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(h);
const hosts = (s) => WO_hostList(s).filter(okHost);
const clean = (a) => Array.from(new Set(a));
// script/ảnh/iframe -> redirect sang tài nguyên rỗng; loại khác -> chặn
function addBlock(out, o) {
  const ex = clean(
    hosts(WO_ruleHosts(cfg.siteRules, o.g || "block").join(" ")).concat(
      o.yt ? [] : ["youtube.com", "youtube-nocookie.com"],
      o.initEx || [],
    ),
  );
  const base = {};
  if (o.domains) base.requestDomains = o.domains;
  if (ex.length) base.excludedInitiatorDomains = ex;
  if (o.exReq && o.exReq.length) base.excludedRequestDomains = o.exReq;
  const types = o.types || DT,
    rest = types.filter((t) => !DEST[t]);
  for (const u of o.urls && o.urls.length ? o.urls : [null]) {
    const c = Object.assign({}, base);
    if (u) c.urlFilter = u;
    for (const t of types)
      if (DEST[t])
        out.push({
          priority: 1,
          action: { type: "redirect", redirect: { extensionPath: DEST[t] } },
          condition: Object.assign({ resourceTypes: [t] }, c),
        });
    if (rest.length)
      out.push({
        priority: 1,
        action: { type: "block" },
        condition: Object.assign({ resourceTypes: rest }, c),
      });
  }
}
function buildRules() {
  const R = [];
  if (!cfg.on) return R;
  const X = (g) => clean(hosts(WO_ruleHosts(cfg.siteRules, g).join(" ")));
  if (cfg.stubTrackers)
    addBlock(R, {
      urls: [
        "||www.google-analytics.com/analytics.js",
        "||www.google-analytics.com/ga.js",
        "||ssl.google-analytics.com/ga.js",
        "||www.googletagmanager.com/gtag/js",
        "||connect.facebook.net/*/fbevents.js",
        "||static.hotjar.com/",
        "||script.hotjar.com/",
        "||www.clarity.ms/tag/",
        "||snap.licdn.com/li.lms-analytics/",
        "||static.ads-twitter.com/uwt.js",
        "||analytics.tiktok.com/i18n/pixel/",
        "||cdn.segment.com/analytics.js/",
        "||js.hs-scripts.com/",
        "||js.hs-analytics.net/",
        "||cdn.mxpnl.com/libs/",
      ],
    });
  if (cfg.stubGTM) addBlock(R, { urls: ["||www.googletagmanager.com/gtm.js"] });
  if (cfg.blockAds) {
    addBlock(R, {
      domains: [
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "2mdn.net",
        "adservice.google.com",
        "adnxs.com",
        "adsrvr.org",
        "criteo.com",
        "criteo.net",
        "taboola.com",
        "outbrain.com",
        "rubiconproject.com",
        "pubmatic.com",
        "openx.net",
        "casalemedia.com",
        "amazon-adsystem.com",
        "moatads.com",
        "adform.net",
        "smartadserver.com",
        "33across.com",
        "bidswitch.net",
        "sharethrough.com",
        "teads.tv",
        "media.net",
        "yieldmo.com",
        "indexww.com",
        "contextweb.com",
        "advertising.com",
        "serving-sys.com",
        "adroll.com",
        "revcontent.com",
        "mgid.com",
        "zedo.com",
        "adsafeprotected.com",
        "doubleverify.com",
        "popads.net",
        "propellerads.com",
        "exoclick.com",
        "adcolony.com",
        "inmobi.com",
        "smaato.net",
        "qc.coccoc.com",
      ],
    });
    addBlock(R, { urls: ["||www.google.com/adsense/"] });
  }
  if (cfg.blockTrackers) {
    addBlock(R, {
      domains: [
        "scorecardresearch.com",
        "quantserve.com",
        "demdex.net",
        "krxd.net",
        "bluekai.com",
        "everesttech.net",
        "agkn.com",
        "rlcdn.com",
        "tapad.com",
        "bounceexchange.com",
        "nr-data.net",
        "fullstory.com",
        "mouseflow.com",
        "crazyegg.com",
        "luckyorange.com",
        "heapanalytics.com",
        "mathtag.com",
        "chartbeat.net",
        "permutive.com",
        "id5-sync.com",
        "liadm.com",
        "adsymptotic.com",
      ],
    });
    addBlock(R, { urls: ["||coccoc.com/log"] });
  }
  if (cfg.blockAntiAB) {
    addBlock(R, {
      domains: [
        "adblockanalytics.com",
        "pagefair.com",
        "pagefair.net",
        "getadmiral.com",
        "adrecover.com",
        "fundingchoicesmessages.google.com",
        "btloader.com",
        "detectadblock.com",
      ],
    });
    addBlock(R, { urls: ["fuckadblock", "blockadblock", "adblock-detect"] });
  }
  if (cfg.blockOneTap)
    addBlock(R, {
      urls: ["||accounts.google.com/gsi/iframe/select"],
      types: ["sub_frame"],
      yt: true,
    });
  if (cfg.blockGoogleExtras)
    addBlock(R, {
      urls: [
        "||ogs.google.com/",
        "||accounts.google.com/RotateCookiesPage",
        "||accounts.google.com/gsi/",
        "||www.gstatic.com/og/",
        "||www.gstatic.com/feedback/",
        "||feedback.googleusercontent.com/",
        "||play.google.com/log",
        "||www.google.com/gen_204",
        "||csi.gstatic.com/",
      ],
    });
  // gstatic: chặn trừ web trong danh sách cho phép (kể cả YouTube)
  if (cfg.blockGstatic) {
    addBlock(R, {
      domains: ["gstatic.com"],
      types: DT.concat(["stylesheet", "font"]),
      yt: true,
      initEx: X("gstatic"),
      g: "gstatic",
    });
    const fk = X("fonts"); // web được loại trừ khỏi Font: font gstatic của chúng cũng cho qua
    if (fk.length)
      R.push({
        priority: 3,
        action: { type: "allow" },
        condition: {
          requestDomains: ["fonts.gstatic.com"],
          initiatorDomains: fk,
          resourceTypes: RT_ALL,
        },
      });
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: {
        requestDomains: ["gstatic.com"],
        urlFilter: "gstatic.com/recaptcha/",
        resourceTypes: RT_ALL,
      },
    }); // luôn cho qua: reCAPTCHA, Gemini
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: {
        requestDomains: ["gemini.gstatic.com"],
        resourceTypes: RT_ALL,
      },
    });
  }
  // font web
  if (cfg.blockFonts) {
    const fk = X("fonts"),
      c = { resourceTypes: ["font"] };
    if (fk.length) {
      c.excludedInitiatorDomains = fk;
      c.excludedRequestDomains = fk;
    }
    R.push({ priority: 1, action: { type: "block" }, condition: c });
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: {
        resourceTypes: ["font"],
        regexFilter:
          "icon|symbol|material|awesome|glyph|dashicons|fontello|feather|/fa-",
        isUrlFilterCaseSensitive: false,
      },
    });
  }
  // embed YouTube chưa phát -> trang facade
  if (cfg.ytFacade) {
    const c = {
      resourceTypes: ["sub_frame"],
      excludedInitiatorDomains: clean(
        X("yt").concat(["youtube.com", "youtube-nocookie.com"]),
      ),
    };
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: Object.assign(
        {
          regexFilter:
            "^https?://[^/]+/embed/(?:videoseries|live_stream)(?:[/?#]|$)",
        },
        c,
      ),
    });
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: Object.assign(
        {
          regexFilter:
            "^https?://(?:www\\.)?youtube(?:-nocookie)?\\.com/embed/.*[?&](?:woplay|autoplay)=1(?:&|$)",
        },
        c,
      ),
    });
    R.push({
      priority: 2,
      action: {
        type: "redirect",
        redirect: {
          regexSubstitution:
            "chrome-extension://" + api.runtime.id + "/facade.html?u=\\1",
        },
      },
      condition: Object.assign(
        {
          regexFilter:
            "^(https?://(?:www\\.)?youtube(?:-nocookie)?\\.com/embed/[\\w-]{11}(?:[/?#].*)?)$",
        },
        c,
      ),
    });
  }
  // Tìm kiếm cổ điển: Google thêm udm=14 (giữ nguyên nếu đã có udm/tbm), Bing thêm -ai vào q
  if (cfg.classicSearch) {
    const gh =
        "^https?://(?:www\\.)?google\\.[a-z]{2,3}(?:\\.[a-z]{2})?/search\\?",
      gc = { resourceTypes: ["main_frame"] };
    if (X("links").length) gc.excludedRequestDomains = X("links");
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: Object.assign(
        { regexFilter: gh + "(?:.*&)?(?:udm|tbm)=" },
        gc,
      ),
    });
    R.push({
      priority: 2,
      action: {
        type: "redirect",
        redirect: {
          transform: {
            queryTransform: {
              addOrReplaceParams: [{ key: "udm", value: "14" }],
            },
          },
        },
      },
      condition: Object.assign({ regexFilter: gh + "(?:.*&)?q=" }, gc),
    });
    const bp = "https?://(?:www\\.|cn\\.)?bing\\.com/search\\?(?:[^#]*&)?q=";
    R.push({
      priority: 3,
      action: { type: "allow" },
      condition: Object.assign(
        { regexFilter: "^" + bp + "[^&#]*-ai(?:[&#]|$)" },
        gc,
      ),
    });
    R.push({
      priority: 2,
      action: {
        type: "redirect",
        redirect: { regexSubstitution: "\\1\\2%20-ai\\3" },
      },
      condition: Object.assign(
        { regexFilter: "^(" + bp + ")([^&#]+)([&#].*)?$" },
        gc,
      ),
    });
  }
  // Chặn Referer (chỉ request của tab; request của chính ext xử lý riêng ở setDl)
  if (cfg.referer && cfg.referer !== "off") {
    const ex = X("referer"),
      rk = ex,
      c = {
        resourceTypes: cfg.referer === "all" ? RT_ALL : ["main_frame"],
        excludedTabIds: [-1],
      };
    if (cfg.referer !== "all") c.domainType = "thirdParty"; // smart: subresource đã được Chrome rút gọn về origin sẵn
    if (rk.length) c.excludedRequestDomains = rk;
    if (ex.length) c.excludedInitiatorDomains = ex;
    R.push({
      priority: 1,
      action: {
        type: "modifyHeaders",
        requestHeaders: [{ header: "referer", operation: "remove" }],
      },
      condition: c,
    });
  }
  return R;
}
let syncQ = Promise.resolve();
async function doSync() {
  const D = api.declarativeNetRequest,
    old = (await D.getSessionRules()).map((r) => r.id).filter((i) => i >= 100),
    rules = buildRules();
  let id = 100;
  for (const r of rules) r.id = id++;
  try {
    await D.updateSessionRules({ removeRuleIds: old, addRules: rules });
  } catch (_) {
    // một rule lỗi không làm hỏng cả bộ
    await D.updateSessionRules({ removeRuleIds: old }).catch(() => {});
    for (const r of rules) {
      try {
        await D.updateSessionRules({ addRules: [r] });
      } catch (e) {
        console.warn("rule bỏ qua", e && e.message);
      }
    }
  }
}
const syncRules = () => (syncQ = syncQ.then(doSync).catch(() => {}));

// ---- GenDownload API (https://gendownload.com/api-docs): POST /api/extract {url} -> {title, formats:[{label,type,ext,filesize,url}]} ----
const gdCache = new Map();
function gdItems(d) {
  const video = [],
    audio = [];
  for (const f of Array.isArray(d.formats) ? d.formats : []) {
    if (!f || !/^https?:\/\//i.test(f.url || "")) continue;
    const isA =
      String(f.type || "").toLowerCase() === "audio" ||
      /^(m4a|mp3|opus|weba|aac|ogg|wav|flac)$/i.test(f.ext || "");
    const ext =
      String(f.ext || (isA ? "m4a" : "mp4"))
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 5) || (isA ? "m4a" : "mp4");
    const it = {
      label: String(
        f.label || f.quality || (isA ? T("dlTabAudio") : T("dlTabVideo")),
      ).slice(0, 40),
      url: f.url,
      ext,
      kind: isA ? "audio" : "muxed",
      gd: true,
      note: "GenDownload",
    };
    (isA ? audio : video).push(it);
  }
  video.sort((a, b) => (parseInt(b.label) || 0) - (parseInt(a.label) || 0));
  return { title: String(d.title || ""), video, audio };
}
async function gdExtract(pageUrl) {
  const vid = ytId(pageUrl);
  if (vid)
    pageUrl = "https://www.youtube.com/watch?v=" + vid; // playlist/radio: chỉ gửi đúng 1 video
  else {
    try {
      const u = new URL(pageUrl);
      u.hash = "";
      pageUrl = u.href;
    } catch (_) {}
  }
  const c = gdCache.get(pageUrl);
  if (c && Date.now() - c.t < (c.err ? 10000 : 600000)) {
    if (c.err) throw new Error(c.err);
    return c.v;
  }
  try {
    const r = await fetch("https://gendownload.com/api/extract", {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: pageUrl }),
    });
    const raw = await r.text();
    let d = null;
    try {
      d = JSON.parse(raw);
    } catch (_) {}
    if (!d || typeof d !== "object") throw new Error(T("errNotJson", r.status));
    if (!r.ok || d.error || d.success === false)
      throw new Error(
        String(d.error || d.message || "HTTP " + r.status).slice(0, 160),
      );
    const v = gdItems(d);
    if (!v.video.length && !v.audio.length)
      throw new Error(T("errApiNoFormat"));
    gdCache.set(pageUrl, { t: Date.now(), v });
    return v;
  } catch (e) {
    gdCache.set(pageUrl, { t: Date.now(), err: String((e && e.message) || e) });
    throw e;
  } // nhớ lỗi 10 giây để mở menu liên tục không gọi dồn
}

// ---- Helpers site/list ----
const SLD = /^(co|com|org|net|gov|edu|ac|or|ne|go)$/;
function site(h) {
  const p = h.split(".");
  if (p.length <= 2 || /^\d+\.\d+\.\d+\.\d+$/.test(h)) return h;
  const l = p.length;
  return SLD.test(p[l - 2]) && p[l - 1].length === 2
    ? p.slice(-3).join(".")
    : p.slice(-2).join(".");
}
const inList = (u, list) => WO_hostIn(hostOf(u), list);

// ---- Bỏ qua trang redirect trung gian + xoá tham số theo dõi (webNavigation + tabs.update) ----
api.webNavigation.onBeforeNavigate.addListener(async (d) => {
  if (d.frameId !== 0 || !/^https?:/i.test(d.url)) return;
  await ready;
  if (!cfg.on || excluded(d.url, "links")) return;
  let u = d.url;
  if (cfg.skipRedirect) {
    const t = WO_unwrap(u, cfg.skipRedirectGeneric);
    if (t) u = t;
  }
  if (cfg.cleanUrl) u = WO_clean(u, cfg.cleanExtra);
  if (u !== d.url) api.tabs.update(d.tabId, { url: u }).catch(() => {});
});

// ---- Header riêng cho trình tải của Onipat (Referer/Origin/User-Agent) qua DNR rule cho request không thuộc tab ----
const YT_UA =
  "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip";
let dlKey = "";
async function setDl(ref, ua) {
  const key = (ref || "") + "|" + (ua ? 1 : 0);
  if (key === dlKey) return;
  dlKey = key;
  const h = {};
  if (ref) {
    h.referer = ref;
    try {
      h.origin = new URL(ref).origin;
    } catch (_) {}
  }
  if (ua) {
    h["user-agent"] = YT_UA;
    h.origin = "https://www.youtube.com";
  }
  const rh = Object.entries(h).map(([header, value]) => ({
    header,
    operation: "set",
    value,
  }));
  const add = rh.length
    ? [
        {
          id: 1,
          priority: 10,
          action: { type: "modifyHeaders", requestHeaders: rh },
          condition: {
            tabIds: [-1],
            resourceTypes: ["xmlhttprequest", "other", "media"],
          },
        },
      ]
    : [];
  try {
    await api.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [1],
      addRules: add,
    });
  } catch (_) {}
}
const _fetch = self.fetch.bind(self);
self.fetch = async function (u, o) {
  // header X-Onipat-Referer / X-Onipat-UA -> DNR rule
  const h = o && o.headers;
  if (
    h &&
    typeof h === "object" &&
    !(h instanceof Headers) &&
    ("X-Onipat-Referer" in h || "X-Onipat-UA" in h)
  ) {
    const n = Object.assign({}, h),
      ref = n["X-Onipat-Referer"],
      ua = n["X-Onipat-UA"];
    delete n["X-Onipat-Referer"];
    delete n["X-Onipat-UA"];
    await setDl(ref, !!ua);
    o = Object.assign({}, o, { headers: n });
  }
  return _fetch(u, o);
};

// ---- Offscreen document: Blob URL cho trình tải + clipboard ----
const bc = new BroadcastChannel("onipat"),
  bcWait = new Map();
let bcSeq = 0,
  offP = null;
bc.onmessage = (e) => {
  const m = e.data;
  if (m && m.re && bcWait.has(m.re)) {
    bcWait.get(m.re)(m);
    bcWait.delete(m.re);
  }
};
async function offDoc() {
  if (!offP)
    offP = (async () => {
      const c = await api.runtime.getContexts({
        contextTypes: ["OFFSCREEN_DOCUMENT"],
      });
      if (!c.length)
        await api.offscreen.createDocument({
          url: "offscreen.html",
          reasons: ["BLOBS", "CLIPBOARD"],
          justification:
            "Tạo Blob URL để lưu file đã ghép và sao chép vào clipboard",
        });
    })().catch((e) => {
      offP = null;
      throw e;
    });
  return offP;
}
async function offCall(msg) {
  await offDoc();
  return new Promise((res, rej) => {
    const id = ++bcSeq,
      t = setTimeout(() => {
        bcWait.delete(id);
        offP = null;
        rej(new Error("offscreen timeout"));
      }, 30000);
    bcWait.set(id, (m) => {
      clearTimeout(t);
      res(m);
    });
    bc.postMessage(Object.assign({ id }, msg));
  });
}

// ---- Quét tên biến CSS trong stylesheet cross-origin (cho tính năng xoá biến CSS không dùng) ----
async function vscan(hrefs) {
  const refs = new Set(),
    seen = new Set();
  let ok = true;
  const get = async (u, depth) => {
    if (seen.has(u) || seen.size > 40) return;
    seen.add(u);
    let t;
    try {
      const r = await fetch(u, { credentials: "omit", cache: "force-cache" });
      if (!r.ok) {
        ok = false;
        return;
      }
      t = await r.text();
    } catch (_) {
      ok = false;
      return;
    }
    if (t.length > 3e6) {
      ok = false;
      return;
    }
    for (const m of t.matchAll(/var\(\s*(--[\w-]+)/g)) refs.add(m[1]);
    for (const m of t.matchAll(/@property\s+(--[\w-]+)/g)) refs.add(m[1]);
    if (depth < 2)
      for (const m of t.matchAll(
        /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi,
      )) {
        let n;
        try {
          n = new URL(m[1], u).href;
        } catch (_) {
          continue;
        }
        await get(n, depth + 1);
      }
  };
  await Promise.all(hrefs.slice(0, 30).map((u) => get(u, 0)));
  if (seen.size > 40) ok = false;
  return { ok, refs: Array.from(refs) };
}
WO_onMessage((m) =>
  m && m.type === "vscan" && Array.isArray(m.hrefs)
    ? vscan(m.hrefs)
    : undefined,
);

// ===== Onipat: bộ tải (file thường -> trình tải của trình duyệt; ghép video+audio, HLS, trích audio -> tự tải rồi ghép) =====
const jobs = new Map();
let jobSeq = 0,
  kaTimer = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const keepAlive = (on) => {
  if (on && !kaTimer)
    kaTimer = setInterval(() => api.runtime.getPlatformInfo(), 20000);
  else if (!on && kaTimer) {
    clearInterval(kaTimer);
    kaTimer = 0;
    setDl("", false);
  }
};
const MIME_EXT = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/webm": "weba",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/flac": "flac",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/bmp": "bmp",
  "model/gltf-binary": "glb",
  "model/gltf+json": "gltf",
};
const safeName = (n) =>
  String(n || "")
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 150) || "file";
const nameFromDisp = (h) => {
  const m =
    /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(h) ||
    /filename\s*=\s*"?([^";]+)"?/i.exec(h);
  if (!m) return "";
  try {
    return decodeURIComponent(m[1]);
  } catch (_) {
    return m[1];
  }
};
const snap = (j) => ({
  type: "dlProgress",
  id: j.id,
  state: j.state,
  name: j.name,
  done: j.done,
  size: j.size,
  speed: j.speed,
  error: j.error,
});
function emit(j, force) {
  const n = Date.now();
  if (!force && n - j.lastTick < 300) return;
  const dt = Math.max(0.05, (n - j.lastTick) / 1000),
    sp = (j.done - j.lastDone) / dt;
  j.speed = j.speed ? j.speed * 0.6 + sp * 0.4 : sp;
  j.lastTick = n;
  j.lastDone = j.done;
  const m = snap(j);
  api.runtime.sendMessage(m).catch(() => {});
  if (j.tabId >= 0) api.tabs.sendMessage(j.tabId, m).catch(() => {});
}
async function probe(j, url) {
  // dò nhẹ: loại nội dung, tên file, URL sau chuyển hướng. Lỗi dò không chặn việc tải
  url = url || j.url;
  try {
    const r = await fetch(url, {
      headers: Object.assign({ Range: "bytes=0-0" }, j.h),
      credentials: "include",
      cache: "no-store",
      signal: j.ac.signal,
    });
    try {
      r.body && r.body.cancel();
    } catch (_) {}
    return {
      type: (r.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase(),
      disp: r.headers.get("content-disposition") || "",
      url: r.url || url,
    };
  } catch (e) {
    if (j.cancel) throw e;
    return { type: "", disp: "", url };
  }
}
async function readInto(r, j) {
  // đọc stream, cập nhật tiến độ, trả về Blob và số byte
  const rd = r.body.getReader(),
    bufs = [];
  let got = 0;
  try {
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      bufs.push(value);
      got += value.length;
      j.done += value.length;
      emit(j);
    }
  } catch (e) {
    j.done -= got;
    throw e;
  }
  return { blob: new Blob(bufs), got };
}
async function saveBlob(j, blob) {
  j.state = "saving";
  emit(j, true);
  const burl = (await offCall({ op: "blob", blob })).url;
  const folder = (cfg.dlFolder || "")
    .replace(/[:*?"<>|\\]/g, "")
    .replace(/\.\.+/g, "")
    .replace(/^\/+|\/+$/g, "");
  try {
    const did = await api.downloads.download({
      url: burl,
      filename: (folder ? folder + "/" : "") + j.name,
      saveAs: !!cfg.dlSaveAs,
      conflictAction: "uniquify",
    });
    await new Promise((res, rej) => {
      const f = (d) => {
        if (d.id !== did || !d.state || d.state.current === "in_progress")
          return;
        api.downloads.onChanged.removeListener(f);
        if (d.state.current === "interrupted")
          rej(new Error((d.error && d.error.current) || T("errInterrupted")));
        else res();
      };
      api.downloads.onChanged.addListener(f);
    });
  } finally {
    offCall({ op: "revoke", url: burl }).catch(() => {});
  }
}
const hlsAttrs = (l) => {
  const o = {};
  l.replace(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g, (_, k, v) => {
    o[k] = v.replace(/^"|"$/g, "");
    return "";
  });
  return o;
};
function parseMedia(txt, base) {
  // playlist media -> { ents:[{url,key,seq,dur}], map }
  const ln = txt.split(/\r?\n/);
  let seq = +(/#EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(txt) || [])[1] || 0,
    key = null,
    map = null,
    dur = 0;
  const ents = [];
  for (const l of ln) {
    if (l.indexOf("#EXT-X-KEY:") === 0) {
      const a = hlsAttrs(l);
      if (a.METHOD === "NONE") key = null;
      else if (
        a.METHOD === "AES-128" &&
        (!a.KEYFORMAT || a.KEYFORMAT === "identity")
      )
        key = { uri: new URL(a.URI, base).href, iv: a.IV || "" };
      else
        throw Object.assign(
          new Error(
            T(
              "errHlsDrm",
              (a.METHOD || "?") + (a.KEYFORMAT ? " / " + a.KEYFORMAT : ""),
            ),
          ),
          { fatal: true, drm: true },
        );
    } else if (l.indexOf("#EXT-X-MAP:") === 0)
      map = { url: new URL(hlsAttrs(l).URI, base).href, key, seq: -1 };
    else if (l.indexOf("#EXTINF:") === 0) dur = parseFloat(l.slice(8)) || 0;
    else if (l && l[0] !== "#") {
      ents.push({ url: new URL(l, base).href, key, seq: seq++, dur });
      dur = 0;
    }
  }
  return { ents, map };
}
async function hlsDecrypt(blob, e, kc, hdr, signal) {
  // AES-128 (khoá công khai trong playlist, như trình phát vẫn làm)
  if (!e.key) return blob;
  const iv = new Uint8Array(16);
  if (e.key.iv) {
    const h = e.key.iv.replace(/^0x/i, "").padStart(32, "0");
    for (let i = 0; i < 16; i++) iv[i] = parseInt(h.substr(i * 2, 2), 16);
  } else if (e.seq >= 0) new DataView(iv.buffer).setUint32(12, e.seq >>> 0);
  if (!kc.has(e.key.uri))
    kc.set(
      e.key.uri,
      (async () => {
        const r = await fetch(e.key.uri, {
          headers: hdr,
          credentials: "include",
          signal,
        });
        if (!r.ok)
          throw Object.assign(new Error(T("errKeyFetch", r.status)), {
            fatal: true,
          });
        const kb = await r.arrayBuffer();
        if (kb.byteLength !== 16)
          throw Object.assign(new Error(T("errKeyBad")), { fatal: true });
        return crypto.subtle.importKey("raw", kb, "AES-CBC", false, [
          "decrypt",
        ]);
      })(),
    );
  return new Blob([
    await crypto.subtle.decrypt(
      { name: "AES-CBC", iv },
      await kc.get(e.key.uri),
      await blob.arrayBuffer(),
    ),
  ]);
}
async function hlsPlan(j, url) {
  // lấy playlist (master -> biến thể cao nhất), phân tích danh sách đoạn
  const get = async (u) => {
    const r = await fetch(u, {
      headers: j.h,
      credentials: "include",
      signal: j.ac.signal,
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.text();
  };
  let base = url,
    txt = await get(base);
  if (/#EXT-X-STREAM-INF/.test(txt)) {
    const ln = txt.split(/\r?\n/);
    let best = "",
      bw = -1;
    for (let i = 0; i < ln.length; i++) {
      const m = /#EXT-X-STREAM-INF:.*BANDWIDTH=(\d+)/.exec(ln[i]);
      if (m && +m[1] > bw) {
        const u = ln.slice(i + 1).find((l) => l && l[0] !== "#");
        if (u) {
          bw = +m[1];
          best = u;
        }
      }
    }
    if (!best)
      throw Object.assign(new Error(T("errM3u8NoVideo")), { fatal: true });
    base = new URL(best, base).href;
    txt = await get(base);
  }
  const { ents, map } = parseMedia(txt, base);
  if (!ents.length)
    throw Object.assign(new Error(T("errM3u8Empty")), { fatal: true });
  return {
    base,
    ents,
    map,
    all: (map ? [map] : []).concat(ents),
    isTs: !map,
    kc: new Map(),
  };
}
async function hlsRun(j, plan) {
  // tải + giải mã mọi đoạn, nối theo thứ tự
  const parts = new Array(plan.all.length);
  let next = 0;
  const worker = async () => {
    for (;;) {
      const i = next++;
      if (i >= plan.all.length || j.cancel) return;
      for (let t = 0; ; t++) {
        try {
          const r = await fetch(plan.all[i].url, {
            headers: j.h,
            credentials: "include",
            signal: j.ac.signal,
          });
          if (!r.ok) throw new Error("HTTP " + r.status);
          parts[i] = await hlsDecrypt(
            await r.blob(),
            plan.all[i],
            plan.kc,
            j.h,
            j.ac.signal,
          );
          j.done++;
          emit(j);
          break;
        } catch (e) {
          if (j.cancel || (e && e.fatal) || t >= 3) throw e;
          await sleep(600 * (t + 1));
        }
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  if (j.cancel) throw new Error("canceled");
  return { blob: new Blob(parts), isTs: plan.isTs };
}
async function toFmp4(r) {
  // kết quả HLS -> { v, a } đều là fMP4 (TS được demux)
  if (r.isTs) {
    const f = await tsToFmp4(r.blob);
    return { v: f.v, a: f.a };
  }
  return { v: r.blob, a: null, raw: true };
}
async function runHls(j, p) {
  // 1 luồng HLS (hình / tiếng / cả hai) -> mp4 hoặc m4a
  const plan = await hlsPlan(j, p ? p.url : j.url);
  j.size = plan.all.length;
  j.done = 0;
  j.state = "downloading";
  emit(j, true);
  const r = await hlsRun(j, plan),
    base = j.name.replace(/\.(m3u8|mp4|ts|m4a|aac|mp3)$/i, "");
  j.state = "muxing";
  emit(j, true);
  try {
    let fm = null;
    if (r.isTs) {
      const f = await tsToFmp4(r.blob);
      fm = await flatMp4([f.v, f.a].filter(Boolean));
    } else fm = await flatMp4([r.blob]);
    j.name = base + (fm.onipatAudioOnly ? ".m4a" : ".mp4");
    await saveBlob(j, fm);
    return;
  } catch (_) {}
  const se = (
    (/\.(mp3|aac|m4a|opus|ogg|mp4|ts)$/i.exec(
      plan.all[plan.all.length - 1].url.split("?")[0],
    ) || [])[1] || ""
  ).toLowerCase(); // không chuyển được: lưu thô
  j.name =
    base +
    (j.audioOnly
      ? /^(mp3|aac|m4a|opus|ogg)$/.test(se)
        ? "." + se
        : plan.map
          ? ".m4a"
          : ".aac"
      : plan.map
        ? ".mp4"
        : ".ts");
  await saveBlob(j, r.blob);
}
async function fetchBlob(j, url) {
  // 1 kết nối về Blob (dùng cho ghép video+audio và trích audio)
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(url, {
        headers: j.h,
        credentials: "include",
        cache: "no-store",
        signal: j.ac.signal,
      });
      if (!r.ok)
        throw Object.assign(new Error("HTTP " + r.status), { st: r.status });
      j.size += +r.headers.get("content-length") || 0;
      const x = await readInto(r, j);
      return new Blob([x.blob], {
        type:
          (r.headers.get("content-type") || "").split(";")[0].trim() ||
          "application/octet-stream",
      });
    } catch (e) {
      if (j.cancel || t >= 2 || (e.st && e.st < 500 && e.st !== 429)) throw e;
      await sleep(600 * (t + 1));
    }
  }
}
async function runBrowser(j, p) {
  // file thường: giao cho trình tải của trình duyệt, theo dõi tiến độ
  j.bd = true;
  const folder = (cfg.dlFolder || "")
    .replace(/[:*?\"<>|\\]/g, "")
    .replace(/\.\.+/g, "")
    .replace(/^\/+|\/+$/g, "");
  let name = j.name || nameFromDisp(p.disp);
  if (!name) {
    try {
      name = decodeURIComponent(new URL(p.url).pathname.split("/").pop() || "");
    } catch (_) {}
  }
  name = safeName(name || "file");
  if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
    const e = MIME_EXT[p.type];
    if (e) name += "." + e;
    else name = "";
  } // vẫn không biết đuôi: để Firefox tự đặt tên
  if (name) j.name = name;
  const opts = {
    url: j.url,
    saveAs: !!cfg.dlSaveAs,
    conflictAction: "uniquify",
  };
  if (name) opts.filename = (folder ? folder + "/" : "") + name;
  await setDl(j.h && j.h["X-Onipat-Referer"], !!(j.h && j.h["X-Onipat-UA"]));
  const hs = Object.entries(j.h || {})
    .filter(([k]) => !/^x-onipat-/i.test(k))
    .map(([k, v]) => ({ name: k, value: v }));
  if (hs.length) opts.headers = hs;
  j.state = "downloading";
  emit(j, true);
  let did;
  try {
    did = await api.downloads.download(opts);
  } catch (e) {
    if (!opts.headers) throw e;
    delete opts.headers;
    did = await api.downloads.download(opts);
  }
  for (;;) {
    await sleep(500);
    if (j.cancel) {
      try {
        await api.downloads.cancel(did);
      } catch (_) {}
      throw new Error("canceled");
    }
    const [d] = await api.downloads.search({ id: did });
    if (!d) throw new Error("canceled");
    j.done = d.bytesReceived || 0;
    j.size = d.totalBytes > 0 ? d.totalBytes : 0;
    if (d.filename) j.name = d.filename.split(/[\\/]/).pop();
    emit(j);
    if (d.state === "complete") return;
    if (d.state === "interrupted")
      throw new Error(d.error || T("errInterrupted"));
  }
}
async function runMux(j) {
  // video + audio tách rời (DASH hoặc HLS) -> ghép thành 1 file mp4
  let bv, ba;
  if (j.hls) {
    const [pv, pa] = await Promise.all([hlsPlan(j, j.url), hlsPlan(j, j.urlA)]);
    j.size = pv.all.length + pa.all.length;
    j.state = "downloading";
    emit(j, true);
    const [rv, ra] = await Promise.all([hlsRun(j, pv), hlsRun(j, pa)]);
    j.state = "muxing";
    emit(j, true);
    try {
      const fv = await toFmp4(rv),
        fa = await toFmp4(ra);
      bv = fv.v || rv.blob;
      ba = fa.a || fa.v || ra.blob;
    } catch (_) {
      bv = rv.blob;
      ba = ra.blob;
    }
  } else {
    j.size = 0;
    j.state = "downloading";
    emit(j, true);
    [bv, ba] = await Promise.all([fetchBlob(j, j.url), fetchBlob(j, j.urlA)]);
  }
  if (j.cancel) throw new Error("canceled");
  j.state = "muxing";
  emit(j, true);
  let out = null;
  try {
    out = await flatMp4([bv, ba]);
  } catch (_) {
    out = null;
  }
  if (!out) {
    try {
      out = await muxFmp4(bv, ba);
    } catch (_) {
      out = null;
    }
  }
  const base = j.name.replace(/\.[a-z0-9]{2,4}$/i, "");
  j.state = "saving";
  emit(j, true);
  if (out) {
    j.name = base + ".mp4";
    await saveBlob(j, out);
  } else {
    j.name = base + ".video.mp4";
    await saveBlob(j, bv);
    j.name = base + ".audio.m4a";
    await saveBlob(j, ba);
  } // không ghép được: lưu 2 file riêng
}
async function extractAudio(blob, isTs) {
  // trích audio (không mã hoá lại) từ video đã tải
  const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  if (isTs || head[0] === 0x47) {
    const f = await tsToFmp4(blob);
    if (!f.a)
      throw Object.assign(new Error(T("errNoAudioTrack")), { fatal: true });
    return flatMp4([f.a]);
  }
  if (String.fromCharCode(head[4], head[5], head[6], head[7]) === "ftyp") {
    const hasMoof = await (async () => {
      for (let p = 0; p + 8 <= blob.size; ) {
        const h = new DataView(await blob.slice(p, p + 8).arrayBuffer()),
          sz = h.getUint32(0);
        if (
          String.fromCharCode(
            h.getUint8(4),
            h.getUint8(5),
            h.getUint8(6),
            h.getUint8(7),
          ) === "moof"
        )
          return true;
        if (sz < 8) break;
        p += sz;
      }
      return false;
    })();
    return hasMoof ? flatMp4([{ blob, only: "soun" }]) : extractAudioMp4(blob);
  }
  throw Object.assign(new Error(T("errNoExtract")), { fatal: true });
}
async function runExtract(j) {
  let blob,
    isTs = false;
  if (j.hls) {
    const plan = await hlsPlan(j, j.url);
    j.size = plan.all.length;
    j.state = "downloading";
    emit(j, true);
    const r = await hlsRun(j, plan);
    blob = r.blob;
    isTs = r.isTs;
  } else {
    j.size = 0;
    j.state = "downloading";
    emit(j, true);
    blob = await fetchBlob(j, j.url);
  }
  if (j.cancel) throw new Error("canceled");
  j.state = "muxing";
  emit(j, true);
  const out = await extractAudio(blob, isTs);
  j.name = j.name.replace(/\.[a-z0-9]{2,4}$/i, "") + ".m4a";
  await saveBlob(j, out);
}
const srtT = (s) => {
  const ms = Math.max(0, Math.round(s * 1000)),
    p = (n, l) => String(n).padStart(l || 2, "0");
  return (
    p(Math.floor(ms / 3600000)) +
    ":" +
    p(Math.floor(ms / 60000) % 60) +
    ":" +
    p(Math.floor(ms / 1000) % 60) +
    "," +
    p(ms % 1000, 3)
  );
};
function subConvert(t, url) {
  t = String(t || "").replace(/^\uFEFF/, "");
  if (/^\s*[{[]/.test(t)) {
    try {
      const o = JSON.parse(t),
        rows = [];
      if (Array.isArray(o.events))
        for (const e of o.events) {
          const x = (e.segs || [])
            .map((s) => s.utf8)
            .join("")
            .trim();
          if (x)
            rows.push([
              e.tStartMs / 1000,
              (e.tStartMs + (e.dDurationMs || 2000)) / 1000,
              x,
            ]);
        }
      else
        for (const e of Array.isArray(o) ? o : o.body || o.data || []) {
          const x = String(e.content || e.text || "").trim();
          if (x) rows.push([+e.from || +e.start || 0, +e.to || +e.end || 0, x]);
        }
      if (rows.length)
        return {
          text: rows
            .map(
              (r, i) =>
                i +
                1 +
                "\n" +
                srtT(r[0]) +
                " --> " +
                srtT(r[1]) +
                "\n" +
                r[2] +
                "\n",
            )
            .join("\n"),
          ext: "srt",
        };
    } catch (_) {}
  }
  if (/^WEBVTT/.test(t)) return { text: t, ext: "vtt" };
  return {
    text: t,
    ext: (/\.(srt|vtt|ass|ssa|xml)(\?|#|$)/i.exec(url) || [])[1] || "srt",
  };
}
async function runSub(j) {
  const r = await fetch(j.url, {
    headers: j.h,
    credentials: "include",
    signal: j.ac.signal,
  });
  if (!r.ok)
    throw Object.assign(new Error("HTTP " + r.status), { fatal: true });
  const c = subConvert(await r.text(), j.url);
  if (!c.text.trim())
    throw Object.assign(new Error(T("errSubEmpty")), { fatal: true });
  j.name = j.name.replace(/\.[a-z0-9]{2,4}$/i, "") + "." + c.ext;
  j.size = c.text.length;
  j.done = c.text.length;
  await saveBlob(j, new Blob([c.text], { type: "text/plain;charset=utf-8" }));
}
async function runJob(j) {
  if (j.sub) return runSub(j);
  if (j.extract) return runExtract(j);
  if (j.urlA) return runMux(j);
  if (j.hls) {
    j.name = j.name || "video";
    return runHls(j, null);
  }
  const p = await probe(j, j.url);
  if (
    /mpegurl/i.test(p.type) ||
    /\.m3u8(\?|#|$)/i.test(j.url) ||
    /\.m3u8(\?|#|$)/i.test(p.url)
  ) {
    j.name =
      j.name ||
      safeName(
        nameFromDisp(p.disp) ||
          (() => {
            try {
              return decodeURIComponent(
                new URL(p.url).pathname.split("/").pop() || "",
              );
            } catch (_) {
              return "";
            }
          })() ||
          "video",
      );
    return runHls(j, p);
  }
  return runBrowser(j, p);
}
const isCancel = (e) =>
  /USER_CANCELED|canceled by the user|^canceled$/i.test(
    String((e && e.message) || e),
  );
function newJob(m, tabId) {
  const j = {
    id: ++jobSeq,
    url: m.url,
    urlA: m.urlA || "",
    hls: !!m.hls,
    extract: !!m.extract,
    sub: !!m.sub,
    audioOnly: !!m.audioOnly,
    name: m.name || "",
    tabId: tabId == null ? -1 : tabId,
    state: "probing",
    done: 0,
    size: 0,
    speed: 0,
    lastTick: Date.now(),
    lastDone: 0,
    cancel: false,
    ac: new AbortController(),
    h: Object.assign(
      m.referer ? { "X-Onipat-Referer": m.referer } : {},
      m.ua ? { "X-Onipat-UA": "1" } : {},
    ),
  };
  jobs.set(j.id, j);
  keepAlive(true);
  emit(j, true);
  runJob(j)
    .then(
      () => {
        j.state = "done";
      },
      async (e) => {
        if (j.cancel || isCancel(e)) {
          j.state = "canceled";
          return;
        }
        if (
          (e && e.fatal) ||
          j.urlA ||
          j.sub ||
          j.hls ||
          j.extract ||
          j.bd ||
          /googlevideo\.com/.test(j.url)
        ) {
          j.state = "error";
          j.error = String((e && e.message) || e);
          return;
        }
        try {
          await api.downloads.download({
            url: j.url,
            filename: safeName(j.name || "file"),
            conflictAction: "uniquify",
          });
          j.state = "done";
        } catch (_) {
          // dự phòng: Firefox tự tải
          j.state = "error";
          j.error = String((e && e.message) || e);
        }
      },
    )
    .finally(() => {
      emit(j, true);
      if (
        ![...jobs.values()].some(
          (x) =>
            x.state === "probing" ||
            x.state === "downloading" ||
            x.state === "muxing" ||
            x.state === "saving",
        )
      )
        keepAlive(false);
      setTimeout(() => jobs.delete(j.id), 60000);
    });
  return j;
}
async function proxyFetch(url, referer) {
  const r = await fetch(url, {
    headers: referer ? { "X-Onipat-Referer": referer } : {},
    credentials: "include",
  });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const b = await r.blob();
  if (b.size > 8 * 1048576) throw new Error(T("errTooBig"));
  return new Promise((res, rej) => {
    const f = new FileReader();
    f.onloadend = () => res(f.result);
    f.onerror = rej;
    f.readAsDataURL(b);
  });
}
WO_onMessage((m, sender) => {
  if (!m) return;
  if (m.type === "dl" && m.url)
    return Promise.resolve({ id: newJob(m, sender.tab && sender.tab.id).id });
  if (m.type === "formats")
    return buildFormats(m, sender.tab && sender.tab.id).catch((e) => ({
      title: "",
      video: [],
      vonly: [],
      audio: [],
      subs: [],
      err: String((e && e.message) || e),
    }));
  if (m.type === "dl2" && m.item && m.item.url) {
    const it = m.item,
      t = safeName(m.title || "video").slice(0, 100);
    const name =
      it.kind === "sub"
        ? t + (it.label ? " [" + it.label + "]" : "") + ".srt"
        : t + (it.label ? " [" + it.label + "]" : "") + "." + (it.ext || "mp4");
    return Promise.resolve({
      id: newJob(
        {
          url: it.url,
          urlA: it.urlA,
          hls: !!it.hls,
          extract: !!it.extract,
          ua: !!it.ua,
          sub: it.kind === "sub",
          audioOnly: !!it.audioOnly,
          name:
            it.kind === "hls" || it.hls
              ? t + (it.label ? " [" + it.label + "]" : "")
              : name,
          referer: it.gd ? "" : m.referer,
        },
        sender.tab && sender.tab.id,
      ).id,
    });
  }
  if (m.type === "dlCancel") {
    const j = jobs.get(m.id);
    if (j) {
      j.cancel = true;
      j.ac.abort();
    }
    return Promise.resolve({ ok: true });
  }
  if (m.type === "openViewer") {
    openViewerWin(m.url, m.referer, m.title);
    return Promise.resolve({ ok: true });
  }
  if (m.type === "i18nDict") return Promise.resolve(WO_I18N.dictFor(m.lang));
  if (m.type === "proxyFetch")
    return proxyFetch(m.url, m.referer).then(
      (data) => ({ success: true, data }),
      (e) => ({ success: false, error: String(e.message || e) }),
    );
});

// ===== Onipat: bắt luồng media theo tab + dựng danh sách chất lượng =====
let snQ = Promise.resolve(); // lưu trong storage.session vì background là event page
const snOp = (fn) => {
  const p = snQ.then(async () => {
    const r = await api.storage.session.get("sn"),
      o = r.sn || {},
      res = fn(o);
    await api.storage.session.set({ sn: o });
    return res;
  });
  snQ = p.catch(() => {});
  return p;
};
const ITAG = {
  18: ["m", 360],
  22: ["m", 720],
  37: ["m", 1080],
  59: ["m", 480],
  133: ["v", 240],
  134: ["v", 360],
  135: ["v", 480],
  136: ["v", 720],
  137: ["v", 1080],
  160: ["v", 144],
  264: ["v", 1440],
  266: ["v", 2160],
  298: ["v", 720],
  299: ["v", 1080],
  242: ["v", 240],
  243: ["v", 360],
  244: ["v", 480],
  247: ["v", 720],
  248: ["v", 1080],
  271: ["v", 1440],
  313: ["v", 2160],
  139: ["a", 0, 48],
  140: ["a", 0, 128],
  141: ["a", 0, 256],
  249: ["a", 0, 50],
  250: ["a", 0, 70],
  251: ["a", 0, 160],
};
const BILI = {
  16: 360,
  32: 480,
  64: 720,
  80: 1080,
  112: 1080,
  116: 1080,
  120: 2160,
  125: 2160,
  127: 4320,
};
function classify(u, ct, total) {
  let url;
  try {
    url = new URL(u);
  } catch (_) {
    return null;
  }
  const host = url.hostname,
    q = url.searchParams,
    path = url.pathname;
  const e = {
    url: u,
    k: "",
    h: 0,
    bw: 0,
    size: total || 0,
    mime: ct || "",
    codec: "",
    grp: "",
    key: "",
  };
  if (/\.googlevideo\.com$/.test(host) && /videoplayback/.test(path)) {
    if ((/ump|octet/.test(ct) && !/[?&]itag=/.test(u)) || /[?&]sabr=1/.test(u))
      return null; // SABR (protobuf) không tải trực tiếp được
    e.url = u
      .replace(/&(range|rn|rbuf)=[^&]*/g, "")
      .replace(/\?(range|rn|rbuf)=[^&]*&?/g, "?");
    e.mime = q.get("mime") || ct;
    e.size = +q.get("clen") || total || 0;
    e.grp = q.get("id") || "";
    const t = ITAG[q.get("itag")];
    if (t) {
      e.k = t[0];
      e.h = t[1];
      e.bw = (t[2] || 0) * 1000;
    } else e.k = /^audio/.test(e.mime) ? "a" : "v";
    e.key = e.grp + ":" + q.get("itag");
    return e;
  }
  if (
    /(fbcdn\.net|facebook\.com|fbsbx\.com)$/.test(host) &&
    /\.(mp4|m4s)$/.test(path)
  ) {
    e.url = u
      .replace(/&(bytestart|byteend)=[^&]*/g, "")
      .replace(/\?(bytestart|byteend)=[^&]*&?/g, "?");
    let tag = "";
    try {
      let b = decodeURIComponent(q.get("efg") || "")
        .replace(/-/g, "+")
        .replace(/_/g, "/");
      b += "=".repeat((4 - (b.length % 4)) % 4);
      tag = atob(b);
    } catch (_) {}
    e.k = /audio/i.test(tag) ? "a" : /dash/i.test(tag) ? "v" : "m";
    e.h = +(/(\d{3,4})p/.exec(tag) || [])[1] || 0;
    e.key = host + path + "|" + (q.get("efg") || "");
    return e;
  }
  const ext = ((/\.([a-z0-9]{2,4})$/i.exec(path) || [])[1] || "").toLowerCase();
  if (ext === "m4s") {
    // bilibili.com: tên file kết thúc bằng -<id>.m4s
    const bm = /-(\d{5,6})\.m4s$/.exec(path);
    if (!bm) return null;
    const id = +bm[1];
    if (id >= 30200 && id < 30300) {
      e.k = "a";
      e.mime = "audio/mp4";
      e.bw = id >= 30280 ? 192000 : id === 30232 ? 132000 : 64000;
    } else {
      e.k = "v";
      e.mime = "video/mp4";
      e.h = BILI[id - 30000] || 0;
    }
    e.key = host + path;
    return e;
  }
  if (/mpegurl/i.test(ct) || ext === "m3u8") e.k = "hls";
  else if (ext === "vtt" || ext === "srt" || /text\/vtt/.test(ct)) e.k = "s";
  else if (
    /^audio\//.test(ct) ||
    /^(mp3|m4a|aac|ogg|oga|opus|wav|flac)$/.test(ext)
  )
    e.k = "a";
  else if (/^video\//.test(ct) || /^(mp4|m4v|webm|mov|flv|mkv)$/.test(ext))
    e.k = "m";
  else return null;
  e.key = host + path;
  return e;
}
api.webRequest.onHeadersReceived.addListener(
  (d) => {
    if (d.tabId < 0 || d.statusCode >= 400 || !cfg.on || !cfg.mediaBar) return;
    let ct = "",
      cl = 0,
      tot = 0;
    for (const h of d.responseHeaders || []) {
      const n = h.name.toLowerCase();
      if (n === "content-type")
        ct = (h.value || "").split(";")[0].trim().toLowerCase();
      else if (n === "content-length") cl = +h.value || 0;
      else if (n === "content-range")
        tot = +(/\/(\d+)/.exec(h.value) || [])[1] || 0;
    }
    if (
      /^(image|font)\//.test(ct) ||
      /^(text\/(html|css|javascript)|application\/(json|javascript))/.test(ct)
    )
      return;
    if (excluded(d.documentUrl || d.originUrl || "", "media")) return;
    const e = classify(d.url, ct, tot || (d.statusCode === 200 ? cl : 0));
    if (!e) return;
    const small = e.size ? e.size : cl && !/googlevideo/.test(d.url) ? cl : 0;
    if (e.k !== "hls" && e.k !== "s" && small && small < 150 * 1024) return; // bỏ các mảnh nhỏ
    e.ts = Date.now();
    snOp((o) => {
      const arr = o[d.tabId] || (o[d.tabId] = []),
        i = arr.findIndex((x) => x.key === e.key);
      if (i >= 0) arr.splice(i, 1);
      arr.push(e);
      while (arr.length > 80) arr.shift();
    }).catch(() => {});
  },
  {
    urls: ["<all_urls>"],
    types: ["media", "xmlhttprequest", "other", "object"],
  },
  ["responseHeaders"],
);
api.webRequest.onBeforeRequest.addListener(
  (d) => {
    if (d.tabId >= 0)
      snOp((o) => {
        delete o[d.tabId];
      }).catch(() => {});
  },
  { urls: ["<all_urls>"], types: ["main_frame"] },
);
let yfQ = Promise.resolve();
const yfOp = (fn) => {
  const p = yfQ.then(async () => {
    const r = await api.storage.session.get("yf"),
      o = r.yf || {},
      res = fn(o);
    await api.storage.session.set({ yf: o });
    return res;
  });
  yfQ = p.catch(() => {});
  return p;
};
api.tabs.onRemoved.addListener((id) => {
  snOp((o) => {
    delete o[id];
  }).catch(() => {});
  yfOp((o) => {
    delete o[id];
  }).catch(() => {});
});
api.webRequest.onBeforeRequest.addListener(
  (d) => {
    if (d.tabId >= 0)
      yfOp((o) => {
        delete o[d.tabId];
      }).catch(() => {});
  },
  { urls: ["<all_urls>"], types: ["main_frame"] },
);
WO_onMessage((m, sender) => {
  if (!m) return;
  if (m.type === "ytFrame" && sender.tab && m.id) {
    yfOp((o) => {
      const t = o[sender.tab.id] || (o[sender.tab.id] = {}),
        old = t[sender.frameId] || {};
      t[sender.frameId] = {
        id: m.id,
        site: m.site || old.site || "yt",
        playing: !!m.playing,
        title: m.title || old.title || "",
        thumb: m.thumb || old.thumb || "",
        t: Date.now(),
      };
    }).catch(() => {});
    return;
  }
  if (m.type === "ytFrames")
    return yfOp((o) => o[m.tabId] || {}).catch(() => ({}));
});

const ytId = (u) => {
  try {
    const x = new URL(u);
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(x.hostname)) return "";
    return (
      x.searchParams.get("v") ||
      (/\/(?:shorts|embed|live)\/([\w-]{11})/.exec(x.pathname) || [])[1] ||
      ""
    );
  } catch (_) {
    return "";
  }
};
const fmtSz = (b) =>
  !b
    ? ""
    : b > 1048576
      ? (b / 1048576).toFixed(b > 1e8 ? 0 : 1) + " MB"
      : Math.round(b / 1024) + " KB";
function extOf(x) {
  const m = (x.mime || "").toLowerCase(),
    u = x.url.split(/[?#]/)[0],
    e = ((/\.([a-z0-9]{2,4})$/i.exec(u) || [])[1] || "").toLowerCase();
  if (x.k === "a") {
    if (/webm|opus/.test(m)) return "weba";
    if (/mpeg|mp3/.test(m)) return "mp3";
    if (/mp4|aac/.test(m)) return "m4a";
    return e && e !== "m4s" && e !== "mp4" ? e : "m4a";
  }
  if (/webm/.test(m)) return "webm";
  if (/mp4/.test(m)) return "mp4";
  if (/flv/.test(m)) return "flv";
  return e && e !== "m4s" ? e : "mp4";
}
const isMp4 = (x) => /^(mp4|m4a)$/.test(extOf(x));
const codecName = (c) =>
  /^avc/.test(c)
    ? "H.264"
    : /^(hev|hvc)/.test(c)
      ? "HEVC"
      : /^av0?1/.test(c)
        ? "AV1"
        : /vp0?9/.test(c)
          ? "VP9"
          : "";
const hlsCache = new Map();
async function hlsInfo(url, ref) {
  // phân loại playlist HLS: chỉ hình / chỉ tiếng / cả hai (đọc nội dung, không đoán theo tên)
  const c = hlsCache.get(url);
  if (c && Date.now() - c.t < 600000) return c.v;
  let v = null;
  try {
    v = await hlsInfo0(url, ref);
  } catch (_) {
    v = null;
  }
  hlsCache.set(url, { t: Date.now(), v });
  return v;
}
async function hlsInfo0(url, ref) {
  const hdr = ref ? { "X-Onipat-Referer": ref } : {};
  const get = async (u, o) => {
    const r = await fetch(
      u,
      Object.assign(
        {
          headers: Object.assign(
            {},
            hdr,
            o && o.range ? { Range: o.range } : {},
          ),
          credentials: "include",
          cache: "no-store",
        },
        {},
      ),
    );
    if (!r.ok && r.status !== 206) throw new Error("HTTP " + r.status);
    return r;
  };
  const txt = await (await get(url)).text();
  if (!/^\s*#EXTM3U/.test(txt)) return null;
  if (/#EXT-X-STREAM-INF/.test(txt)) {
    // master: có sẵn CODECS/RESOLUTION/nhóm audio
    const ln = txt.split(/\r?\n/),
      items = [],
      groups = {};
    for (const l of ln)
      if (l.indexOf("#EXT-X-MEDIA:") === 0) {
        const a = hlsAttrs(l);
        if (a.TYPE === "AUDIO" && a.URI)
          (groups[a["GROUP-ID"]] || (groups[a["GROUP-ID"]] = [])).push(a);
      }
    for (let i = 0; i < ln.length; i++) {
      if (ln[i].indexOf("#EXT-X-STREAM-INF:") !== 0) continue;
      const a = hlsAttrs(ln[i]),
        u = ln.slice(i + 1).find((l) => l && l[0] !== "#");
      if (!u) continue;
      const cd = a.CODECS || "",
        hasA = /mp4a|ac-3|ec-3|opus|flac|mp3/i.test(cd),
        hasV = /avc|hvc|hev|av01|vp0?[89]/i.test(cd) || !!a.RESOLUTION;
      const role = cd
        ? hasV && hasA
          ? "m"
          : hasV
            ? "v"
            : "a"
        : a.AUDIO && groups[a.AUDIO]
          ? "v"
          : "m";
      items.push({
        role,
        url: new URL(u, url).href,
        h: +(a.RESOLUTION || "").split("x")[1] || 0,
        bw: +a.BANDWIDTH || 0,
        codec: cd,
      });
    }
    const seen = new Set();
    for (const g of Object.values(groups))
      for (const a of g) {
        const u = new URL(a.URI, url).href;
        if (seen.has(u)) continue;
        seen.add(u);
        items.push({
          role: "a",
          url: u,
          lang: a.LANGUAGE || "",
          name: a.NAME || "",
          def: a.DEFAULT === "YES",
          bw: 0,
        });
      }
    return { items };
  }
  let pm;
  try {
    pm = parseMedia(txt, url);
  } catch (e) {
    return e && e.drm ? { items: [], drm: e.message } : null;
  }
  const first = pm.map || pm.ents[0];
  if (!first) return null;
  const kc = new Map();
  let bytes;
  if (first.key && !first.key.iv && first.seq < 0) return null;
  const r = await get(
    first.url,
    first.key ? null : { range: "bytes=0-1048575" },
  );
  let blob = await r.blob();
  if (first.key) blob = await hlsDecrypt(blob, first, kc, hdr);
  bytes = new Uint8Array(await blob.arrayBuffer());
  let hasV = false,
    hasA = false,
    h = 0,
    ts = false;
  if (bytes[0] === 0x47) {
    // MPEG-TS: đọc PMT / SPS
    const d = await tsDemux(new Blob([bytes]));
    ts = true;
    hasV = !!d.v || d.types.some((t) => t === 0x1b || t === 0x24 || t === 0x02);
    hasA =
      !!d.a ||
      d.types.some(
        (t) =>
          t === 0x0f ||
          t === 0x03 ||
          t === 0x04 ||
          t === 0x81 ||
          t === 0x87 ||
          t === 0x11,
      );
    if (d.v) h = d.v.h;
  } else {
    // fMP4: đọc hdlr trong init (+ kích thước avc1)
    for (let i = 4; i + 12 < bytes.length; i++) {
      if (
        bytes[i] === 0x68 &&
        bytes[i + 1] === 0x64 &&
        bytes[i + 2] === 0x6c &&
        bytes[i + 3] === 0x72
      ) {
        const t = String.fromCharCode(
          bytes[i + 12],
          bytes[i + 13],
          bytes[i + 14],
          bytes[i + 15],
        );
        if (t === "vide") hasV = true;
        else if (t === "soun") hasA = true;
      } else if (
        !h &&
        bytes[i] === 0x61 &&
        bytes[i + 1] === 0x76 &&
        bytes[i + 2] === 0x63 &&
        bytes[i + 3] === 0x31
      )
        h = (bytes[i + 30] << 8) | bytes[i + 31];
    }
  }
  const role = hasV && hasA ? "m" : hasV ? "v" : hasA ? "a" : null;
  if (!role) return null;
  const seg = pm.ents[0],
    bw =
      seg && seg.dur && !pm.map ? Math.round((bytes.length * 8) / seg.dur) : 0;
  return {
    items: [
      {
        role,
        url,
        h,
        bw: pm.map
          ? 0
          : bw && first.key == null && blob.size >= 1048576
            ? 0
            : bw,
        codec: "",
      },
    ],
  };
}
async function expandHls(pool, ref) {
  // thay các m3u8 bằng danh sách luồng đã phân loại (v/a/m)
  const hl = pool.filter((x) => x.k === "hls"),
    out = pool.filter((x) => x.k !== "hls"),
    seen = new Set();
  const res = await Promise.all(
    hl.slice(0, 8).map((x) => hlsInfo(x.url, ref).then((v) => ({ x, v }))),
  );
  for (const { x, v } of res) {
    if (!v || !v.items) {
      out.push(x);
      continue;
    }
    for (const it of v.items) {
      if (seen.has(it.url)) continue;
      seen.add(it.url);
      out.push({
        k: it.role,
        url: it.url,
        h: it.h || 0,
        bw: it.bw || 0,
        hls: true,
        mime: it.role === "a" ? "audio/mp4" : "video/mp4",
        codec: it.codec || "",
        lang: it.lang || "",
        def: !!it.def,
        lab:
          it.role === "a"
            ? [
                it.name || it.lang || "",
                it.bw ? Math.round(it.bw / 1000) + " kbps" : "",
              ]
                .filter(Boolean)
                .join(" · ")
            : "",
      });
    }
  }
  return out;
}
async function buildFormats(m, tabId) {
  let pg = m.page || {};
  let pool = [];
  const vid = ytId(m.pageUrl);
  await ready;
  let gdErr = "";
  const gdP = vid
    ? gdExtract(m.pageUrl).then(
        (v) => ({ v }),
        (e) => ({ e: String((e && e.message) || e) }),
      )
    : null; // YouTube: gọi API ngay, song song với việc quét luồng
  let sn =
    (await snOp((o) => (o[tabId] || []).slice()).catch(() => null)) || [];
  const lim = Date.now() - 30 * 60000;
  sn = sn.filter((x) => x.ts > lim);
  const g = sn.length
    ? sn
        .slice()
        .reverse()
        .find((x) => x.grp)
    : null; // YouTube SPA: chỉ lấy video mới nhất
  if (g) sn = sn.filter((x) => !x.grp || x.grp === g.grp);
  if (
    (pg.streams || []).some((x) => x.lab) &&
    /(^|\.)soundcloud\.com$/.test(
      (() => {
        try {
          return new URL(m.pageUrl).hostname;
        } catch (_) {
          return "";
        }
      })(),
    )
  )
    sn = sn.filter((x) => x.k === "s");
  const ok = (x) =>
    x &&
    x.url &&
    /^https?:/i.test(x.url) &&
    !(vid && /googlevideo\.com/.test(x.url)); // YouTube: link googlevideo bắt được không tải trực tiếp được (PO token); khi đó GenDownload tự được hỏi
  for (const x of sn.slice().reverse()) if (ok(x) && x.k !== "s") pool.push(x); // luồng đã bắt (đang phát) ưu tiên trước
  for (const x of pg.streams || []) if (ok(x)) pool.push(x);
  if (m.elSrc && /^https?:/i.test(m.elSrc))
    pool.push(
      classify(m.elSrc, "", 0) || {
        url: m.elSrc,
        k: m.kind === "audio" ? "a" : "m",
        h: 0,
        bw: 0,
        size: 0,
        mime: "",
        codec: "",
      },
    );
  pool = await expandHls(pool, m.pageUrl);
  if (pool.some((x) => x.hls))
    pool = pool.filter(
      (x) => !(x.k === "m" && !x.hls && x.size > 0 && x.size < 3145728),
    ); // bỏ file nhỏ (preview/quảng cáo) khi đã có HLS
  const pick = (arr, keyf) => {
    // mỗi nhóm giữ 1 luồng, ưu tiên H.264
    const mp = new Map();
    for (const x of arr) {
      const k = keyf(x),
        c = mp.get(k);
      if (!c || (!/^avc/.test(c.codec || "") && /^avc/.test(x.codec || "")))
        mp.set(k, x);
    }
    return [...mp.values()];
  };
  const M = pick(
      pool.filter((x) => x.k === "m"),
      (x) => (x.lab || x.h) + "",
    ),
    V = pick(
      pool.filter((x) => x.k === "v"),
      (x) => (x.h ? x.h + "" : x.url),
    ),
    Aall = pool.filter((x) => x.k === "a"),
    H = pool.filter((x) => x.k === "hls");
  const A = pick(Aall, (x) =>
    x.hls ? x.url : Math.round((x.bw || 0) / 8000) + extOf(x),
  ).sort(
    (a, b) => (b.def ? 1 : 0) - (a.def ? 1 : 0) || (b.bw || 0) - (a.bw || 0),
  );
  const bestA = A.find(isMp4);
  const hs = (a, b) => (b.h || 0) - (a.h || 0);
  const lab = (x) => x.lab || (x.h ? x.h + "p" : T("fmtOriginal"));
  const video = [],
    vonly = [];
  for (const x of M.sort(hs))
    video.push({
      label: lab(x),
      url: x.url,
      ext: extOf(x),
      size: x.size,
      kind: "muxed",
      hls: !!x.hls,
      ua: x.ua,
      note: [codecName(x.codec), fmtSz(x.size)].filter(Boolean).join(" · "),
    });
  for (const x of V.sort(hs)) {
    const cn = codecName(x.codec);
    vonly.push({
      label: lab(x),
      url: x.url,
      ext: extOf(x),
      size: x.size,
      kind: "video",
      hls: !!x.hls,
      ua: x.ua,
      note: [cn, T("fmtNoAudio"), fmtSz(x.size)].filter(Boolean).join(" · "),
    });
    if (bestA && isMp4(x) && !M.some((y) => y.h && y.h === x.h))
      video.push({
        label: lab(x),
        url: x.url,
        urlA: bestA.url,
        hls: !!(x.hls || bestA.hls),
        ext: "mp4",
        size: (x.size || 0) + (bestA.size || 0),
        kind: "mux",
        ua: x.ua,
        note: [cn, T("fmtMerge"), fmtSz((x.size || 0) + (bestA.size || 0))]
          .filter(Boolean)
          .join(" · "),
      });
  }
  video.sort((a, b) => (parseInt(b.label) || 0) - (parseInt(a.label) || 0));
  for (const x of H) {
    const it = {
      label: x.lab || "HLS",
      url: x.url,
      ext: m.kind === "audio" ? "m4a" : "mp4",
      kind: "hls",
      note: T("fmtM3u8"),
    };
    (m.kind === "audio" ? [] : video).push(it);
  }
  const audio = A.map((x) => ({
    label:
      x.lab || (x.bw ? Math.round(x.bw / 1000) + " kbps" : T("dlTabAudio")),
    url: x.url,
    ext: extOf(x),
    size: x.size,
    kind: "audio",
    hls: !!x.hls,
    ua: x.ua,
    note: [x.hls ? "HLS" : extOf(x), fmtSz(x.size)].filter(Boolean).join(" · "),
  }));
  if (m.kind === "audio")
    for (const x of H)
      audio.push({
        label: x.lab || "HLS",
        url: x.url,
        ext: "m4a",
        kind: "hls",
        audioOnly: true,
        note: T("fmtM3u8"),
      });
  const ex = M.filter(
    (x) => !(m.kind === "audio" && x.mime && /^audio/.test(x.mime)),
  ).sort(
    (a, b) =>
      (a.h || 1e9) - (b.h || 1e9) || (a.size || 1e12) - (b.size || 1e12),
  )[0];
  if (ex)
    audio.push({
      label: T("fmtAudioFromVideo"),
      url: ex.url,
      ext: "m4a",
      kind: "audio",
      extract: true,
      hls: !!ex.hls,
      ua: ex.ua,
      note: T("fmtExtractFrom", lab(ex)) + " · m4a",
    }); // tab Âm thanh chứa cả audio của video
  const subs = [],
    seen = new Set();
  for (const s of [].concat(
    pg.subs || [],
    m.tracks || [],
    sn.filter((x) => x.k === "s"),
  )) {
    if (!s || !s.url || seen.has(s.url) || !/^https?:/i.test(s.url)) continue;
    seen.add(s.url);
    subs.push({
      label: s.name || s.lang || T("dlTabSubs"),
      url: s.url,
      ext: "srt",
      kind: "sub",
      note: s.lang || "",
    });
  }
  let gdTitle = "",
    gr = gdP ? await gdP : null;
  if (!gr && !video.length && !vonly.length && !audio.length)
    // không tìm thấy luồng nào: tự hỏi GenDownload (tính năng cốt lõi, luôn bật)
    gr = await gdExtract(m.pageUrl).then(
      (v) => ({ v }),
      (e) => ({ e: String((e && e.message) || e) }),
    );
  if (gr) {
    if (gr.v) {
      video.unshift(...gr.v.video);
      audio.unshift(...gr.v.audio);
      gdTitle = gr.v.title;
    } else gdErr = gr.e;
  }
  return {
    title: pg.title || gdTitle || "",
    video,
    vonly,
    audio,
    subs,
    err: gdErr ? "GenDownload: " + gdErr : "",
  };
}

// ---- trình quét media: phím tắt, menu chuột phải ----
function openScanner(tabId) {
  api.windows.create({
    url: api.runtime.getURL("scanner.html") + "?tabId=" + tabId,
    type: "popup",
    width: 480,
    height: 700,
  });
}
api.commands.onCommand.addListener(async (c) => {
  if (c !== "open-scanner") return;
  const [t] = await api.tabs.query({ active: true, currentWindow: true });
  if (t) openScanner(t.id);
});

function openViewerWin(url, referer, title) {
  // popup xem ảnh (phóng/thu, tải)
  const q =
    "?u=" +
    encodeURIComponent(url || "") +
    "&r=" +
    encodeURIComponent(referer || "") +
    "&t=" +
    encodeURIComponent(String(title || "").slice(0, 200));
  api.windows.create({
    url: api.runtime.getURL("viewer.html") + q,
    type: "popup",
    width: 960,
    height: 720,
  });
}
function openReader(tabId) {
  api.windows.create({
    url: api.runtime.getURL("reader.html") + "?tabId=" + tabId,
    type: "popup",
    width: 820,
    height: 760,
  });
}
const EX_GROUPS = ["*"].concat(WO_GROUPS);
const exName = (g) => (g === "*" ? T("menuExAll") : T("grp_" + g));
function exMenus(ctx, extra) {
  // menu "Loại trừ web này" cho tab (Firefox) / biểu tượng extension (Chrome)
  api.contextMenus.create(
    Object.assign(
      { id: "onipat-ex", title: T("menuExclude"), contexts: ctx },
      extra || {},
    ),
  );
  for (const g of EX_GROUPS)
    api.contextMenus.create({
      id: "onipat-ex:" + g,
      parentId: "onipat-ex",
      title: exName(g),
      contexts: ctx,
    });
}
async function toggleEx(tab, g) {
  await ready;
  const h = hostOf(tab && tab.url);
  if (!h || !/^https?:/.test(tab.url)) return;
  const r = Object.assign({}, cfg.siteRules);
  const key =
    Object.keys(r)
      .filter((k) => h === k || h.endsWith("." + k))
      .sort((a, b) => b.length - a.length)[0] || h;
  let cur = (r[key] || []).slice(),
    added;
  if (g === "*") {
    added = cur.indexOf("*") < 0;
    cur = added ? ["*"] : [];
  } else if (cur.indexOf("*") >= 0) {
    cur = WO_GROUPS.filter((x) => x !== g);
    added = false;
  } else if (cur.indexOf(g) >= 0) {
    cur = cur.filter((x) => x !== g);
    added = false;
  } else {
    cur.push(g);
    added = true;
  }
  if (cur.length) r[key] = cur;
  else delete r[key];
  await api.storage.local.set({ siteRules: r });
  toastTab(tab, T(added ? "toastExAdd" : "toastExDel", key, exName(g)));
}
const toggleDev = (tabId) => {
  try {
    const r = api.tabs.sendMessage(tabId, { type: "devToggle" });
    if (r && r.catch) r.catch(() => {});
  } catch (_) {}
};
api.commands.onCommand.addListener(async (c) => {
  if (c !== "open-reader" && c !== "toggle-devtool") return;
  const [t] = await api.tabs.query({ active: true, currentWindow: true });
  if (!t) return;
  if (c === "open-reader") openReader(t.id);
  else toggleDev(t.id);
});
function buildMenus() {
  api.contextMenus.removeAll().then(() => {
    // cố định ở mọi nơi bấm chuột phải (trang, liên kết, ảnh, video/âm thanh, ô nhập, vùng chọn, khung)
    api.contextMenus.create({
      id: "onipat-reader",
      title: T("menuReader"),
      contexts: ["all"],
      visible: cfg.readerMenu !== false,
    });
    api.contextMenus.create({
      id: "onipat-scan",
      title: T("menuScan"),
      contexts: ["all"],
    });
    api.contextMenus.create({
      id: "onipat-dev",
      title: T("menuDev"),
      contexts: ["all"],
      visible: !!cfg.devMenu,
    });
    // động: chỉ hiện khi bấm đúng đối tượng
    api.contextMenus.create({
      id: "onipat-view",
      title: T("vwView"),
      contexts: ["image"],
    });
    api.contextMenus.create({
      id: "onipat-copyclean",
      title: T("menuCopyClean"),
      contexts: ["link"],
    });
    // menu tab (Chrome không có context 'tab'): đặt trong menu chuột phải của biểu tượng extension
    api.contextMenus.create({
      id: "onipat-tabmenu",
      title: "Onipat",
      contexts: ["action"],
      visible: !!cfg.dsMenuTab,
    });
    const sub = { parentId: "onipat-tabmenu", contexts: ["action"] };
    for (const id in DS_MENU)
      api.contextMenus.create(
        Object.assign({ id, title: T(DS_MENU[id]) }, sub),
      );
    api.contextMenus.create(
      Object.assign({ id: "onipat-keep", title: T("menuKeep") }, sub),
    );
    for (const id in DS_KEEP)
      api.contextMenus.create({
        id,
        parentId: "onipat-keep",
        title: T(DS_KEEP[id]),
        contexts: ["action"],
      });
    api.contextMenus.create(
      Object.assign({ id: "onipat-sep", type: "separator" }, sub),
    );
    api.contextMenus.create(
      Object.assign({ id: "onipat-copytab", title: T("menuCopyTab") }, sub),
    );
    exMenus(["action"]);
  });
}
api.runtime.onInstalled.addListener(buildMenus);
api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "onipat-scan" && tab) openScanner(tab.id);
  else if (DS_MENU[info.menuItemId] && tab) dsManual(info.menuItemId, tab);
  else if (DS_KEEP[info.menuItemId] && tab) dsKeepMenu(info.menuItemId, tab);
  else if (info.menuItemId === "onipat-reader" && tab) openReader(tab.id);
  else if (info.menuItemId === "onipat-dev" && tab) toggleDev(tab.id);
  else if (info.menuItemId === "onipat-view" && info.srcUrl)
    openViewerWin(
      info.srcUrl,
      info.frameUrl || info.pageUrl || (tab && tab.url) || "",
      "",
    );
  else if (String(info.menuItemId).startsWith("onipat-ex:") && tab)
    toggleEx(tab, String(info.menuItemId).slice(10));
  else if (info.menuItemId === "onipat-copyclean" && info.linkUrl)
    copyClean(info, tab);
  else if (info.menuItemId === "onipat-copytab" && tab && tab.url)
    clip(tab.url).then((ok) =>
      toastTab(tab, ok ? T("toastTabCopied") : T("copyFailed")),
    );
});

// ---- Discard tab nền để giải phóng RAM ----
const DS_MENU = {
  "onipat-ds-this": "menuDsThis",
  "onipat-ds-others": "menuDsOthers",
  "onipat-ds-right": "menuDsRight",
  "onipat-ds-left": "menuDsLeft",
  "onipat-ds-owins": "menuDsOwins",
};
const DS_KEEP = {
  "onipat-keep-session": "menuKeepSession",
  "onipat-keep-domain": "menuKeepDomain",
  "onipat-keep-allow": "menuKeepAllow",
};
function dsMenuVis() {
  for (const id of ["onipat-tabmenu"]) {
    try {
      api.contextMenus.update(id, { visible: !!cfg.dsMenuTab }).catch(() => {});
    } catch (_) {}
  }
}
const toastTab = (tab, text, frameId) =>
  tab &&
  api.tabs
    .sendMessage(tab.id, { type: "toast", text }, { frameId: frameId || 0 })
    .catch(() => {});
const dsKeepGet = async () => {
  try {
    return (await api.storage.session.get("dsKeep")).dsKeep || [];
  } catch (_) {
    return [];
  }
};
const dsKeepPut = (a) => api.storage.session.set({ dsKeep: a }).catch(() => {});
const dsKept = async (id) => (await dsKeepGet()).indexOf(id) >= 0;
api.tabs.onRemoved.addListener(async (id) => {
  const a = await dsKeepGet();
  if (a.indexOf(id) >= 0) dsKeepPut(a.filter((x) => x !== id));
});
async function dsKeepMenu(id, tab) {
  await ready;
  const a = await dsKeepGet();
  if (id === "onipat-keep-session") {
    if (a.indexOf(tab.id) < 0) a.push(tab.id);
    await dsKeepPut(a);
    toastTab(tab, T("toastKeepSession"));
  } else if (id === "onipat-keep-allow") {
    await dsKeepPut(a.filter((x) => x !== tab.id));
    toastTab(tab, T("toastKeepAllow"));
  } else {
    const h = hostOf(tab.url);
    if (!h) return;
    if (!WO_off(cfg.siteRules, h, "tabs")) {
      const r = Object.assign({}, cfg.siteRules);
      r[h] = (r[h] || []).concat("tabs");
      await api.storage.local.set({ siteRules: r });
    }
    toastTab(tab, T("toastKeepDomain", h));
  }
}
async function clip(text) {
  // sao chép qua offscreen document
  try {
    return !!(await offCall({ op: "copy", text })).ok;
  } catch (_) {
    return false;
  }
}
async function copyClean(info, tab) {
  // liên kết đích: gỡ trang chuyển hướng trung gian rồi xoá tham số theo dõi
  await ready;
  let u = info.linkUrl;
  for (let i = 0; i < 3; i++) {
    const t = WO_unwrap(u, true);
    if (!t) break;
    u = t;
  }
  u = WO_clean(u, cfg.cleanExtra);
  const ok = await clip(u);
  toastTab(tab, ok ? T("toastCopyClean") : T("copyFailed"), info.frameId);
}
async function dsKill(t) {
  // đổi tiêu đề thành "ZZZ ..." rồi discard; discard hụt thì trả tiêu đề cũ
  const tell = (m) =>
    api.tabs.sendMessage(t.id, Object.assign({ type: "dsTitle" }, m), {
      frameId: 0,
    });
  if (cfg.dsZzz) {
    try {
      await tell({});
      await sleep(150);
    } catch (_) {}
  }
  let done = false;
  try {
    await api.tabs.discard(t.id);
    done = !!(await api.tabs.get(t.id)).discarded;
  } catch (_) {}
  if (!done && cfg.dsZzz) tell({ undo: true }).catch(() => {});
}
function dsMatch(url, list) {
  // domain (gồm subdomain) hoặc regex dạng /mẫu/ so với URL
  const items = String(list || "")
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (!items.length) return false;
  const h = hostOf(url);
  for (const x of items) {
    if (x.length > 2 && x[0] === "/" && x[x.length - 1] === "/") {
      try {
        if (new RegExp(x.slice(1, -1), "i").test(url)) return true;
      } catch (_) {}
    } else if (WO_hostIn(h, x)) return true;
  }
  return false;
}
async function dsGuard(t) {
  // hỏi content script: media tạm dừng / form chưa gửi / có quyền thông báo
  if (!(cfg.dsKeepPaused || cfg.dsKeepForm || cfg.dsKeepNotif)) return false;
  try {
    const r = await api.tabs.sendMessage(
      t.id,
      { type: "dsGuard" },
      { frameId: 0 },
    );
    return (
      !!r &&
      !!(
        (cfg.dsKeepPaused && r.paused) ||
        (cfg.dsKeepForm && r.dirty) ||
        (cfg.dsKeepNotif && r.notif)
      )
    );
  } catch (_) {
    return false;
  }
}
const dsOk = (t) => /^https?:/.test(t.url) && !excluded(t.url, "tabs");
async function dsBatch(list, guard) {
  // discard theo lô, mỗi lô tối đa dsJobs tác vụ đồng thời
  const n = Math.max(1, Math.min(50, cfg.dsJobs | 0 || 10));
  for (let i = 0; i < list.length; i += n)
    await Promise.all(
      list.slice(i, i + n).map(async (t) => {
        if ((await dsKept(t.id)) || (guard && (await dsGuard(t)))) return;
        await dsKill(t);
      }),
    );
}
async function dsManual(id, tab) {
  const all = await api.tabs.query({ discarded: false });
  const same = (t) => t.windowId === tab.windowId && t.id !== tab.id;
  if (id === "onipat-ds-this") {
    if (tab.active) {
      const o = all.find(same);
      if (!o) return;
      await api.tabs.update(o.id, { active: true });
    }
    await dsKill(tab);
    return;
  }
  const pick =
    id === "onipat-ds-others"
      ? same
      : id === "onipat-ds-right"
        ? (t) => same(t) && t.index > tab.index
        : id === "onipat-ds-left"
          ? (t) => same(t) && t.index < tab.index
          : (t) => t.windowId !== tab.windowId;
  await dsBatch(
    all.filter(
      (t) =>
        pick(t) &&
        !t.active &&
        /^https?:/.test(t.url) &&
        (cfg.dsPinned || !t.pinned) &&
        !(cfg.dsKeepAudible && t.audible),
    ),
    false,
  );
}
api.alarms.create("wo-discard", { periodInMinutes: 1 });
api.alarms.onAlarm.addListener(async () => {
  await ready;
  if (!cfg.on) return;
  let mins = cfg.discardMin;
  if (
    cfg.mediaDiscardMin > 0 &&
    (await api.tabs.query({ audible: true })).length
  )
    mins = mins > 0 ? Math.min(mins, cfg.mediaDiscardMin) : cfg.mediaDiscardMin;
  if (!mins) return;
  if (cfg.dsKeepOffline && !navigator.onLine) return;
  if (cfg.dsIdleOnly) {
    try {
      if (
        (await api.idle.queryState(Math.max(15, (cfg.dsIdleMin || 5) * 60))) ===
        "active"
      )
        return;
    } catch (_) {}
  }
  const lim = Date.now() - mins * 60000,
    q = { active: false, discarded: false };
  if (!cfg.dsPinned) q.pinned = false;
  if (cfg.dsKeepAudible) q.audible = false;
  const ts = await api.tabs.query(q);
  if (cfg.dsMinTabs > 0 && ts.length <= cfg.dsMinTabs) return;
  const max = cfg.dsMaxCheck > 0 ? cfg.dsMaxCheck : 1e9;
  const list = ts
    .filter((t) => t.lastAccessed < lim && dsOk(t))
    .sort((a, b) => a.lastAccessed - b.lastAccessed)
    .slice(0, max);
  await dsBatch(list, true);
});
api.runtime.onStartup.addListener(async () => {
  // discard hàng loạt khi mở trình duyệt
  await ready;
  if (!cfg.on || !(cfg.dsStartup || cfg.dsStartupPinned)) return;
  await sleep(4000);
  const ts = await api.tabs.query({ active: false, discarded: false });
  await dsBatch(
    ts.filter(
      (t) =>
        /^https?:/.test(t.url) &&
        !excluded(t.url, "tabs") &&
        (t.pinned ? cfg.dsStartupPinned : cfg.dsStartup),
    ),
    false,
  );
});
api.tabs.onActivated.addListener(async (i) => {
  // discard ngay các hostname chỉ định khi tab không còn hoạt động
  await ready;
  if (!cfg.on || !cfg.dsNow || !i.previousTabId) return;
  try {
    const t = await api.tabs.get(i.previousTabId);
    if (
      !t ||
      t.active ||
      t.discarded ||
      !/^https?:/.test(t.url) ||
      excluded(t.url, "tabs") ||
      !dsMatch(t.url, cfg.dsNow)
    )
      return;
    if ((t.pinned && !cfg.dsPinned) || (cfg.dsKeepAudible && t.audible)) return;
    if ((await dsKept(t.id)) || (await dsGuard(t))) return;
    await dsKill(t);
  } catch (_) {}
});
