// Onipat: thanh công cụ hiện khi rê chuột lên ảnh/video/âm thanh/model 3D + trả kết quả quét cho trình quét
(() => {
  "use strict";
  const api = browser;
  const T = (k, ...a) => WO_T(k, ...a) || k;
  let cfg = Object.assign({}, WO_DEFAULTS);
  const host = location.hostname;
  const load = () =>
    api.storage.local.get(null).then((s) => {
      cfg = WO_eff(Object.assign({}, WO_DEFAULTS, s), host);
    });
  load();
  api.storage.onChanged.addListener(load);
  const on = () => cfg.on && cfg.mediaBar;
  const abs = (u) => {
    try {
      return u ? new URL(u, location.href).href : "";
    } catch (_) {
      return "";
    }
  };
  const IMG_RE = /\.(jpe?g|png|webp|gif|avif|bmp|svg)(\?|#|$)/i;
  const VID_RE = /\.(mp4|webm|m3u8|mov|m4v|mkv)(\?|#|$)/i;
  const AUD_RE = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)(\?|#|$)/i;
  const MOD_RE = /\.(glb|gltf|usdz|fbx|obj|stl|babylon|ply|dae|vrm)(\?|#|$)/i;
  let m3d = false,
    nmT = 0,
    nmU = "",
    m3dTm = 0; // m3d: trang có scene three.js/Babylon.js
  const netModel = () => {
    const n = Date.now();
    if (n - nmT < 1500) return nmU;
    nmT = n;
    nmU = "";
    try {
      for (const e of performance.getEntriesByType("resource"))
        if (MOD_RE.test(e.name)) nmU = e.name;
    } catch (_) {}
    return nmU;
  };
  function m3dBuild() {
    say(T("m3dBusy"), 0);
    clearTimeout(m3dTm);
    m3dTm = setTimeout(() => say(T("m3dEmpty"), 5000), 5000);
    window.postMessage(
      { source: "onipat-content", type: "m3d-build" },
      location.origin,
    );
  }

  // ---- model 3D bắt được từ trang (Meshy/Tripo) ----
  let glbBlob = null,
    glbUrl = "";
  addEventListener("message", (e) => {
    if (e.source !== window || e.origin !== location.origin) return;
    const d = e.data;
    if (!d || d.source !== "onipat-main") return;
    if (d.type === "glb" && d.data && d.data.byteLength)
      glbBlob = new Blob([d.data], { type: "model/gltf-binary" });
    else if (d.type === "glb-url" && typeof d.url === "string") glbUrl = d.url;
    else if (d.type === "m3d") m3d = true;
    else if (d.type === "m3d-status") {
      clearTimeout(m3dTm);
      say(
        T(
          d.code === "busy"
            ? "m3dBusy"
            : d.code === "done"
              ? "m3dDone"
              : "m3dEmpty",
        ),
        d.code === "busy" ? 0 : 4000,
      );
    }
  });

  // ---- tìm liên kết gốc ----
  function imgUrl(el) {
    const c = [];
    const link = el.closest && el.closest("a[href]");
    if (link && IMG_RE.test(link.getAttribute("href") || "")) c.push(link.href);
    let ss = el.getAttribute("srcset");
    const p = el.parentElement;
    if (!ss && p && p.tagName === "PICTURE")
      ss = Array.from(p.querySelectorAll("source[srcset]"))
        .map((s) => s.getAttribute("srcset"))
        .join(", ");
    if (ss) {
      let best = "",
        bw = -1;
      for (const part of ss.split(/,\s+/)) {
        const [u, d] = part.trim().split(/\s+/);
        const w = d ? parseFloat(d) * (d.endsWith("x") ? 1000 : 1) : 0;
        if (u && w >= bw) {
          bw = w;
          best = u;
        }
      }
      if (best) c.push(best);
    }
    for (const a of [
      "data-original",
      "data-full",
      "data-large",
      "data-hires",
      "data-src",
      "data-lazy-src",
    ]) {
      const v = el.getAttribute(a);
      if (v) c.push(v);
    }
    c.push(el.currentSrc || el.src);
    for (const u of c) {
      const a = abs(u);
      if (a) return a;
    }
    return "";
  }
  function videoUrl(v) {
    let u = v.currentSrc || v.src || "";
    if (!u) {
      const s = v.querySelector("source[src]");
      if (s) u = s.src;
    }
    if (!u || u.indexOf("blob:") === 0) {
      // MSE/blob: đoán từ request đã thấy
      const ents = performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => VID_RE.test(n));
      u = ents.length ? ents[ents.length - 1] : "";
    }
    return u && u.indexOf("blob:") !== 0 ? abs(u) : "";
  }
  function audioUrl(a) {
    let u = a.currentSrc || a.src || "";
    if (!u) {
      const s = a.querySelector("source[src]");
      if (s) u = s.src;
    }
    return u && u.indexOf("blob:") !== 0 ? abs(u) : "";
  }
  function bgUrl(el) {
    const bg = getComputedStyle(el).backgroundImage;
    if (!bg || bg === "none") return "";
    const m = /url\(\s*["']?(.*?)["']?\s*\)/.exec(bg);
    return m && m[1] ? abs(m[1]) : "";
  }

  // ---- giao diện (shadow DOM đóng, không dùng innerHTML) ----
  const NS = "http://www.w3.org/2000/svg";
  const PATH = {
    dl: "M12 4v10m0 0l-4-4m4 4l4-4M5 19h14",
    link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
    light:
      "M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z",
    end: "M5 5l9 7-9 7zM18 5v14",
    pip: "M3 5h18v14H3zM12 12h7v5h-7z",
    vol: "M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13",
    loop: "M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3",
    x: "M6 6l12 12M18 6L6 18",
    reset: "M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8M3 3v5h5",
    shot: "M4 7h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 100-8 4 4 0 000 8z",
    zoom: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5M11 8v6M8 11h6",
  };
  const CSS =
    ".bar{position:fixed;display:flex;gap:2px;padding:4px;border-radius:10px;background:rgba(22,24,29,.93);box-shadow:0 2px 10px rgba(0,0,0,.45);pointer-events:auto;user-select:none}" +
    "[hidden]{display:none!important}" +
    "button{all:unset;display:flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 4px;border-radius:7px;color:#fff;cursor:pointer;font:600 12px system-ui,sans-serif;box-sizing:border-box}" +
    "button:hover,button.on{background:#ff9f1c;color:#1b1206}" +
    'button.pri{background:#ffa726;color:#1b1206}button.pri:hover{background:#ffcf7a;color:#1b1206}select{all:revert;width:100%;margin:0 0 6px;padding:5px 6px;border-radius:6px;background:#2a2e37;color:#fff;border:1px solid #444;font:12px system-ui,sans-serif}button[data-k=x]:hover,button[data-k=x].act{background:#e53935;color:#fff}.opt input[type=checkbox]{appearance:none;-moz-appearance:none;flex:none;width:30px;height:16px;margin:0;border-radius:8px;background:#4a4f5a;position:relative;cursor:pointer;transition:background .15s}.opt input[type=checkbox]::after{content:\"\";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .15s}.opt input[type=checkbox]:checked{background:#ff9f1c}.opt input[type=checkbox]:checked::after{transform:translateX(14px)}button.act{background:#ff9f1c;color:#1b1206}button.pri.act{background:#ffcf7a}' +
    ".toast{position:fixed;right:12px;bottom:12px;max-width:340px;padding:8px 12px;border-radius:8px;background:rgba(22,24,29,.96);color:#fff;font:13px system-ui,sans-serif;pointer-events:none}" +
    ".menu{position:fixed;min-width:220px;max-width:320px;max-height:min(70vh,440px);overflow:auto;padding:6px;border-radius:10px;background:rgba(22,24,29,.97);box-shadow:0 4px 16px rgba(0,0,0,.55);color:#fff;font:12px system-ui,sans-serif;pointer-events:auto;user-select:none}" +
    ".tabs{display:flex;gap:2px;margin-bottom:6px}.tabs button{flex:1;padding:0 8px}" +
    "button.row{width:100%;height:auto;min-height:28px;padding:5px 8px;justify-content:space-between;gap:12px;font-weight:500}" +
    "button.row b{font-weight:700}.sm{opacity:.7;font-size:11px;white-space:nowrap}button.row:hover .sm{opacity:.85}" +
    ".msg{padding:8px;opacity:.75;line-height:1.4}.opt{display:flex;align-items:center;gap:6px;padding:2px 6px 8px;cursor:pointer}" +
    ".grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}.grid button{min-width:0}" +
    ".vrow{display:flex;align-items:center;gap:8px;padding:4px 6px}.vrow input{width:150px;accent-color:#ff9f1c;margin:0}.vrow span{min-width:44px;text-align:right;font-weight:600}" +
    "button[data-k=dl]{position:relative}.ring{position:absolute;left:3px;top:3px;width:22px;height:22px;pointer-events:none;transform:rotate(-90deg)}.ring circle{fill:none;stroke:#111;stroke-width:3;stroke-linecap:round;stroke-dasharray:81.7;transition:stroke-dashoffset .25s}.ring.spin{animation:sp 1s linear infinite}.ring.spin circle{stroke-dashoffset:60}@keyframes sp{to{transform:rotate(270deg)}}" +
    ".vrow button:not(:hover){background:#3a3f4a}.vrow button{flex:none}" +
    ".dim div{position:fixed;background:rgba(0,0,0,.9);pointer-events:auto}";
  let UI = null;
  function ui() {
    if (UI) return UI;
    const h = document.createElement("div");
    h.style.cssText =
      "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647";
    const r = h.attachShadow({ mode: "closed" });
    const st = document.createElement("style");
    st.textContent = CSS;
    r.appendChild(st);
    const mk = (cls, tag) => {
      const e = document.createElement(tag || "div");
      e.className = cls;
      e.hidden = true;
      r.appendChild(e);
      return e;
    };
    const bar = mk("bar"),
      menu = mk("menu"),
      toast = mk("toast"),
      dim = mk("dim");
    for (const ev of [
      "click",
      "mousedown",
      "mouseup",
      "pointerdown",
      "pointerup",
      "keydown",
      "keyup",
      "contextmenu",
    ])
      menu.addEventListener(ev, (e) => e.stopPropagation());
    const panels = [0, 1, 2, 3].map(() => {
      const d = document.createElement("div");
      d.addEventListener("click", () => lights(false));
      dim.appendChild(d);
      return d;
    });
    document.documentElement.appendChild(h);
    UI = { h, bar, menu, toast, dim, panels };
    return UI;
  }
  const icon = (n) => {
    const s = document.createElementNS(NS, "svg");
    for (const [k, v] of [
      ["viewBox", "0 0 24 24"],
      ["width", "18"],
      ["height", "18"],
      ["fill", "none"],
      ["stroke", "currentColor"],
      ["stroke-width", "2"],
      ["stroke-linecap", "round"],
      ["stroke-linejoin", "round"],
    ])
      s.setAttribute(k, v);
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", PATH[n]);
    s.appendChild(p);
    return s;
  };
  const el$ = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  let toastT = 0;
  function say(t, ms) {
    const u = ui();
    u.toast.textContent = t;
    u.toast.hidden = false;
    clearTimeout(toastT);
    if (ms !== 0)
      toastT = setTimeout(() => {
        u.toast.hidden = true;
      }, ms || 2500);
  }

  // ---- giao tiếp với sniff.js (MAIN world) ----
  const post = (type, o) =>
    window.postMessage(Object.assign({ source: "onipat-ctl", type }, o), "*");
  const embedSite =
    window === window.top
      ? ""
      : /(^|\.)youtube(-nocookie)?\.com$/.test(host) &&
          /^\/embed\//.test(location.pathname)
        ? "yt"
        : /(^|\.)ok\.ru$/.test(host) &&
            /^\/videoembed\//.test(location.pathname)
          ? "ok"
          : "";
  const embedId =
    embedSite === "yt"
      ? (/\/embed\/([\w-]{11})/.exec(location.pathname) || [])[1] || ""
      : embedSite === "ok"
        ? (/\/videoembed\/(\d+)/.exec(location.pathname) || [])[1] || ""
        : "";
  function okOptions() {
    // ok.ru: dữ liệu video nằm trong data-options của khối OKVideo
    const d = document.querySelector('[data-module="OKVideo"][data-options]');
    if (!d) return null;
    try {
      const o = JSON.parse(d.getAttribute("data-options"));
      let md = o.flashvars && o.flashvars.metadata;
      if (typeof md === "string") md = JSON.parse(md);
      return md || null;
    } catch (_) {
      return null;
    }
  }
  function pageLink() {
    // link trang chứa nguồn: embed YouTube/ok.ru -> trang xem thật
    try {
      if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
        const m = /^\/embed\/([\w-]{11})/.exec(location.pathname);
        if (m) return "https://www.youtube.com/watch?v=" + m[1];
      }
      if (/(^|\.)ok\.ru$/.test(host)) {
        const m = /^\/videoembed\/(\d+)/.exec(location.pathname);
        if (m) return "https://ok.ru/video/" + m[1];
      }
    } catch (_) {}
    return location.href;
  }
  async function reportEmbed(playing) {
    // iframe YouTube: báo cho background để trang quét thấy được
    if (!embedId) return;
    let title = "",
      thumb = "";
    if (playing) {
      if (embedSite === "ok") {
        const md = okOptions(),
          mv = (md && md.movie) || {};
        title = mv.title || document.title;
        thumb = mv.poster || mv.thumbnail || "";
      } else {
        const i = await askMain();
        title = (i && i.title) || "";
      }
    }
    api.runtime
      .sendMessage({
        type: "ytFrame",
        id: embedId,
        site: embedSite,
        playing,
        title,
        thumb,
      })
      .catch(() => {});
  }
  let virt = null;
  const virtOffIds = new Set(); // audio không nằm trong DOM (new Audio()) -> thanh gắn góc phải dưới
  addEventListener("message", (e) => {
    const d = e.data;
    if (e.source !== window || !d || d.source !== "onipat-main") return;
    if (d.type === "play") {
      reportEmbed(true);
      if (d.kind === "audio" && !d.visible && on()) {
        if (virt && virt.id === d.id)
          Object.assign(virt, {
            rate: d.rate || 1,
            vol: d.vol == null ? 1 : d.vol,
          });
        else
          virt = {
            virtual: true,
            kind: "audio",
            id: d.id,
            el: null,
            rate: d.rate || 1,
            vol: d.vol == null ? 1 : d.vol,
          };
        if (!cur.el && !(UI && !UI.bar.hidden && curM === virt)) showVirtual();
      }
    } else if (d.type === "pause") reportEmbed(false);
    else if (d.type === "end") {
      reportEmbed(false);
      if (virt && virt.id === d.id) {
        virt = null;
        if (!cur.el && UI) {
          UI.bar.hidden = true;
          closeMenu();
        }
      }
    } else if (d.type === "boostFail") say(T("boostFail"), 5000);
  });
  function askMain(track) {
    return new Promise((res) => {
      const rid = Math.random().toString(36).slice(2);
      const f = (e) => {
        const d = e.data;
        if (
          e.source === window &&
          d &&
          d.source === "onipat-main" &&
          d.type === "info" &&
          d.rid === rid
        ) {
          removeEventListener("message", f);
          clearTimeout(t);
          res(d.info);
        }
      };
      const t = setTimeout(() => {
        removeEventListener("message", f);
        res(null);
      }, 8000);
      addEventListener("message", f);
      post("getinfo", { rid, track: track || "" });
    });
  }
  async function getFormats(m) {
    const page = await askMain(m.trackUrl);
    const tracks =
      m.el && m.el.querySelectorAll
        ? Array.from(m.el.querySelectorAll("track[src]")).map((t) => ({
            url: abs(t.getAttribute("src")),
            lang: t.srclang || "",
            name: t.label || t.srclang || "",
          }))
        : [];
    const elSrc =
      m.elSrc != null
        ? m.elSrc
        : m.el
          ? m.kind === "audio"
            ? audioUrl(m.el)
            : videoUrl(m.el)
          : "";
    const r = await api.runtime.sendMessage({
      type: "formats",
      page: page || {},
      tracks,
      elSrc,
      kind: m.kind,
      pageUrl: location.href,
    });
    if (!r.title) r.title = (page && page.title) || "";
    return r;
  }

  // ---- hành động ----
  const jobStore = new Map(); // id job -> store của media đã bấm tải
  function ring(s, v) {
    s.ring = v;
    if (curM && stOf(curM) === s) paintRing(v);
  }
  function paintRing(v) {
    // v: null/undefined = ẩn, 'spin' = đang ghép/lưu, số 0..1 = tiến độ
    if (!UI) return;
    const b = UI.bar.querySelector('button[data-k="dl"]');
    if (!b) return;
    let s = b.querySelector(".ring");
    if (v == null) {
      if (s) s.remove();
      return;
    }
    if (!s) {
      s = document.createElementNS(NS, "svg");
      s.setAttribute("class", "ring");
      s.setAttribute("viewBox", "0 0 30 30");
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", 15);
      c.setAttribute("cy", 15);
      c.setAttribute("r", 13);
      s.appendChild(c);
      b.appendChild(s);
    }
    const c = s.firstChild;
    if (v === "spin") s.setAttribute("class", "ring spin");
    else {
      s.setAttribute("class", "ring");
      c.style.strokeDashoffset = String(
        81.7 * (1 - Math.max(0.02, Math.min(1, v))),
      );
    }
  }
  const fmt = (b) =>
    b > 1048576
      ? (b / 1048576).toFixed(1) + " MB"
      : Math.round(b / 1024) + " KB";
  api.runtime.onMessage.addListener((m) => {
    if (!m || m.type !== "dlProgress" || !jobStore.has(m.id) || !UI) return;
    const s = jobStore.get(m.id),
      fin = () => jobStore.delete(m.id);
    if (m.state === "done") {
      say(T("dlDone", m.name));
      ring(s, 1);
      setTimeout(() => ring(s, null), 1200);
      fin();
    } else if (m.state === "error") {
      say(T("dlError", m.error), 6000);
      ring(s, null);
      fin();
    } else if (m.state === "canceled") {
      say(T("dlCanceled"));
      ring(s, null);
      fin();
    } else if (m.state === "muxing") {
      say(T("dlMuxing"), 0);
      ring(s, "spin");
    } else if (m.state === "saving") {
      say(T("dlSaving"), 0);
      ring(s, "spin");
    } else {
      if (m.size) ring(s, m.done / m.size);
      else ring(s, "spin");
      say(
        (m.size
          ? Math.min(99, Math.floor((m.done / m.size) * 100)) + "%"
          : fmt(m.done)) +
          (m.speed > 0 ? " · " + fmt(m.speed) + "/s" : "") +
          " · " +
          (m.name || ""),
        0,
      );
    }
  });
  function saveLocal(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.documentElement.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function download(url, kind, m) {
    try {
      if (kind === "model" && !url) {
        if (glbBlob)
          return saveLocal(
            glbBlob,
            (document.title || "model")
              .replace(/[\\/:*?"<>|]+/g, "_")
              .slice(0, 80) + ".glb",
          );
        url = glbUrl;
        if (!url) {
          const nu = netModel();
          if (nu && !(m3d && /\.(gltf|obj)(\?|#|$)/i.test(nu))) url = nu;
        }
        if (!url && m3d) return m3dBuild();
      }
      if (!url) return say(T("noSourceLink"), 3500);
      if (url.indexOf("data:") === 0 || url.indexOf("blob:") === 0) {
        const b = await (await fetch(url)).blob();
        return saveLocal(
          b,
          "onipat-" +
            Date.now() +
            "." +
            (b.type.split("/")[1] || "bin").split(";")[0],
        );
      }
      say(T("starting"), 0);
      const r = await api.runtime.sendMessage({
        type: "dl",
        url,
        referer: location.href,
        kind,
      });
      if (r && r.id && m) jobStore.set(r.id, stOf(m));
    } catch (e) {
      say(T("errorGeneric", (e && e.message) || e), 4000);
    }
  }
  async function startDl(m, it, title) {
    closeMenu();
    say(T("starting"), 0);
    ring(stOf(m), "spin");
    try {
      const r = await api.runtime.sendMessage({
        type: "dl2",
        item: it,
        title: title || document.title,
        referer: location.href,
      });
      if (r && r.id) jobStore.set(r.id, stOf(m));
    } catch (e) {
      say(T("errorGeneric", (e && e.message) || e), 4000);
      ring(stOf(m), null);
    }
  }
  function copy(t) {
    const ok = () => say(T("linkCopied"));
    if (!t) return say(T("noLinkToCopy"), 3000);
    const fb = () => {
      const x = document.createElement("textarea");
      x.value = t;
      x.style.cssText = "position:fixed;opacity:0";
      document.documentElement.appendChild(x);
      x.select();
      try {
        document.execCommand("copy");
        ok();
      } catch (_) {
        say(T("copyFailed"), 3000);
      }
      x.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(t).then(ok, fb);
    else fb();
  }
  let lightEl = null,
    litOn = false;
  function lights(v) {
    const u = ui();
    litOn = v === undefined ? !litOn : v;
    u.dim.hidden = !litOn;
    if (litOn) placeDim();
    for (const b of u.bar.querySelectorAll('button[data-k="light"]'))
      b.classList.toggle("on", litOn);
  }
  function placeDim() {
    if (!litOn || !lightEl || !UI) return;
    const r = lightEl.getBoundingClientRect(),
      W = innerWidth,
      H = innerHeight,
      p = UI.panels;
    const set = (el, l, t, w, h) => {
      el.style.cssText =
        "left:" +
        l +
        "px;top:" +
        t +
        "px;width:" +
        Math.max(0, w) +
        "px;height:" +
        Math.max(0, h) +
        "px";
    };
    set(p[0], 0, 0, W, r.top);
    set(p[1], 0, r.bottom, W, H - r.bottom);
    set(p[2], 0, r.top, r.left, r.height);
    set(p[3], r.right, r.top, W - r.right, r.height);
  }

  // ---- menu thả xuống ----
  let menuBtn = null;
  function closeMenu() {
    if (UI) UI.menu.hidden = true;
    if (menuBtn) menuBtn.classList.remove("act");
    menuBtn = null;
  }
  function placeMenu() {
    if (!UI || UI.menu.hidden || !menuBtn) return;
    const b = menuBtn.getBoundingClientRect(),
      mw = UI.menu.offsetWidth,
      mh = UI.menu.offsetHeight;
    let top = b.bottom + 6;
    if (top + mh > innerHeight - 4) top = Math.max(4, b.top - mh - 6);
    UI.menu.style.left =
      Math.max(4, Math.min(b.left, innerWidth - mw - 4)) + "px";
    UI.menu.style.top = top + "px";
  }
  function openMenu(btn, fill) {
    const u = ui();
    if (menuBtn === btn && !u.menu.hidden) return closeMenu();
    if (menuBtn) menuBtn.classList.remove("act");
    menuBtn = btn;
    btn.classList.add("act");
    u.menu.textContent = "";
    fill(u.menu);
    u.menu.hidden = false;
    placeMenu();
  }
  addEventListener(
    "mousedown",
    (e) => {
      if (UI && !UI.menu.hidden && !e.composedPath().includes(UI.h))
        closeMenu();
    },
    true,
  );
  addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") closeMenu();
    },
    true,
  );

  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
  const stores = new WeakMap(),
    vstore = new Map();
  const stOf = (m) => {
    if (m.el) {
      let s = stores.get(m.el);
      if (!s) stores.set(m.el, (s = {}));
      return s;
    }
    let s = vstore.get(m.id);
    if (!s) vstore.set(m.id, (s = {}));
    return s;
  };
  const attrOf = (el) => {
    let a = el.getAttribute("data-onipat");
    if (!a) {
      a = String(Math.floor(Math.random() * 9e7 + 1e7));
      el.setAttribute("data-onipat", a);
    }
    return a;
  };
  const getRate = (m) =>
    m.el ? m.el.playbackRate || 1 : stOf(m).rate || m.rate || 1;
  function setRate(m, v) {
    if (m.el) m.el.playbackRate = v;
    else {
      stOf(m).rate = v;
      post("rate", { id: m.id, v });
    }
  }
  function setPitch(m, v) {
    if (m.el) {
      m.el.preservesPitch = v;
      if ("mozPreservesPitch" in m.el) m.el.mozPreservesPitch = v;
    } else post("pitch", { id: m.id, v });
  }
  const getVol = (m) => {
    const s = stOf(m);
    return s.v != null
      ? s.v
      : m.el
        ? Math.round((m.el.muted ? 0 : m.el.volume) * 100)
        : Math.round((m.vol == null ? 1 : m.vol) * 100);
  };
  function setVol(m, v) {
    const s = stOf(m);
    s.v = v;
    if (m.el && v <= 100 && !s.boosted) {
      m.el.volume = v / 100;
      if (v > 0) m.el.muted = false;
      return;
    }
    if (v > 100) s.boosted = true;
    post("vol", { id: m.id || "", attr: m.el ? attrOf(m.el) : "", v: v / 100 });
  }
  function fillSpeed(menu, m, btn) {
    const MIN = 0.1,
      MAX = 16,
      K = Math.log(MAX / MIN);
    const toSp = (p) => {
      let v = MIN * Math.exp(K * p);
      if (Math.abs(v - 1) < 0.04) v = 1;
      return Math.max(MIN, Math.round(v * 20) / 20);
    };
    const toP = (v) => Math.log(Math.max(MIN, Math.min(MAX, v)) / MIN) / K;
    const f = (v) => Math.round(v * 100) / 100 + "×";
    const row = el$("div", "vrow"),
      rg = el$("input"),
      val = el$("span", "sv", f(getRate(m))),
      rs = el$("button");
    rs.appendChild(icon("reset"));
    rg.type = "range";
    rg.min = 0;
    rg.max = 1000;
    rg.value = Math.round(toP(getRate(m)) * 1000);
    const apply = (v) => {
      setRate(m, v);
      btn.textContent = f(v);
      val.textContent = f(v);
    };
    rg.addEventListener("input", () => apply(toSp(rg.value / 1000)));
    rs.title = T("speedReset");
    rs.addEventListener("click", (e) => {
      e.preventDefault();
      rg.value = Math.round(toP(1) * 1000);
      apply(1);
    });
    row.append(rg, val, rs);
    menu.appendChild(row);
    const s = stOf(m),
      opt = el$("label", "opt"),
      cb = el$("input");
    cb.type = "checkbox";
    cb.checked =
      s.pitch != null ? s.pitch : m.el ? m.el.preservesPitch !== false : true;
    opt.append(cb, document.createTextNode(T("keepPitch")));
    cb.addEventListener("change", () => {
      s.pitch = cb.checked;
      setPitch(m, cb.checked);
    });
    menu.appendChild(opt);
  }
  function fillVol(menu, m) {
    const s = stOf(m),
      row = el$("div", "vrow"),
      rg = el$("input"),
      val = el$("span");
    const opt = el$("label", "opt"),
      cb = el$("input");
    cb.type = "checkbox";
    cb.checked = !!s.boostOn;
    opt.append(cb, document.createTextNode(T("boostMax")));
    rg.type = "range";
    rg.min = 0;
    rg.step = 1;
    rg.max = cb.checked ? 200 : 100;
    const v0 = getVol(m);
    rg.value = Math.min(+rg.max, v0);
    val.textContent = rg.value + "%";
    rg.addEventListener("input", () => {
      val.textContent = rg.value + "%";
      setVol(m, +rg.value);
    });
    cb.addEventListener("change", () => {
      s.boostOn = cb.checked;
      const cv = +rg.value;
      rg.max = cb.checked ? 200 : 100;
      if (!cb.checked && cv > 100) {
        rg.value = 100;
        val.textContent = "100%";
        setVol(m, 100);
      }
    });
    row.append(rg, val);
    menu.append(row, opt);
  }
  function fillDl(menu, m) {
    let tab = m.kind === "audio" ? "audio" : "video",
      withAudio = true,
      data = null;
    const tabs = el$("div", "tabs"),
      opt = el$("label", "opt"),
      cb = el$("input"),
      list = el$("div");
    cb.type = "checkbox";
    cb.checked = true;
    opt.append(cb, document.createTextNode(T("withAudio")));
    cb.addEventListener("change", () => {
      withAudio = cb.checked;
      render();
    });
    const tb = {};
    for (const [k, n] of [
      ["video", T("dlTabVideo")],
      ["audio", T("dlTabAudio")],
      ["subs", T("dlTabSubs")],
    ]) {
      const b = el$("button", "", n);
      tb[k] = b;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        tab = k;
        render();
      });
      tabs.appendChild(b);
    }
    function render() {
      for (const k in tb) tb[k].classList.toggle("on", k === tab);
      opt.hidden = tab !== "video";
      list.textContent = "";
      if (!data) {
        list.appendChild(el$("div", "msg", T("findingStreams")));
        return placeMenu();
      }
      const items =
        tab === "video" ? (withAudio ? data.video : data.vonly) : data[tab];
      if (data.err && tab !== "subs")
        list.appendChild(el$("div", "msg", data.err));
      if (!items.length)
        list.appendChild(
          el$("div", "msg", tab === "subs" ? T("noSubs") : T("noStreamsMenu")),
        );
      for (const it of items) {
        const b = el$("button", "row");
        b.append(el$("b", "", it.label), el$("span", "sm", it.note || ""));
        b.addEventListener("click", (e) => {
          e.preventDefault();
          startDl(m, it, data.title);
        });
        list.appendChild(b);
      }
      placeMenu();
    }
    menu.append(tabs, opt, list);
    render();
    getFormats(m).then(
      (d) => {
        data = d;
        render();
      },
      () => {
        data = { video: [], vonly: [], audio: [], subs: [] };
        render();
      },
    );
  }

  // ---- thanh công cụ ----
  let cur = { el: null, kind: "" },
    curM = null,
    snooze = null,
    mx = 0,
    my = 0,
    ticking = false,
    hideT = 0;
  function build(m) {
    const u = ui(),
      el = m.el,
      k = m.kind;
    u.bar.textContent = "";
    closeMenu();
    curM = m;
    setTimeout(() => paintRing(stOf(m).ring), 0);
    const add = (key, title, fn, label, cls) => {
      const b = document.createElement("button");
      b.title = title;
      b.dataset.k = key;
      if (cls) b.className = cls;
      if (label) b.textContent = label;
      else b.appendChild(icon(key));
      b.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn(b);
      });
      u.bar.appendChild(b);
      return b;
    };
    const urlOf = () =>
      k === "image"
        ? m.url || imgUrl(el)
        : k === "video"
          ? videoUrl(el)
          : k === "audio"
            ? el
              ? audioUrl(el)
              : ""
            : k === "model"
              ? el.tagName === "MODEL-VIEWER"
                ? abs(el.getAttribute("src"))
                : ""
              : "";
    if (k === "video" || k === "audio")
      add(
        "dl",
        T("barDownload"),
        (b) => openMenu(b, (menu) => fillDl(menu, m)),
        null,
        "pri",
      );
    else
      add("dl", T("barDownload"), () => download(urlOf(), k, m), null, "pri");
    if (k === "image" && cfg.zoomBtn !== false)
      add("zoom", T("barZoom"), () => {
        const u0 = urlOf();
        if (!u0) return say(T("noSourceLink"), 3500);
        api.runtime.sendMessage({
          type: "openViewer",
          url: u0,
          referer: location.href,
          title: (el && el.alt) || document.title,
        });
      });
    if (k === "video" || k === "audio") {
      add(
        "speed",
        T("barSpeed"),
        (b) => openMenu(b, (menu) => fillSpeed(menu, m, b)),
        getRate(m) + "×",
      );
      add("vol", T("barVolume"), (b) =>
        openMenu(b, (menu) => fillVol(menu, m)),
      );
      const lb = add("loop", T("barLoop"), (b) => {
        const s = stOf(m),
          v = m.el ? !(s.loop != null ? s.loop : m.el.loop) : !s.loop;
        s.loop = v;
        post("loop", { id: m.id || "", attr: m.el ? attrOf(m.el) : "", v });
        b.classList.toggle("on", v);
      });
      if (
        m.el ? (stOf(m).loop != null ? stOf(m).loop : m.el.loop) : stOf(m).loop
      )
        lb.classList.add("on");
    }
    if (k === "video") {
      add("light", T("barLights"), () => {
        lightEl = el;
        lights();
      });
      add("end", T("barEnd"), () => {
        if (isFinite(el.duration))
          el.currentTime = Math.max(0, el.duration - 0.2);
        else say(T("noEnd"), 2500);
      });
      add("shot", T("barShot"), () => {
        try {
          const w = el.videoWidth,
            h = el.videoHeight;
          if (!w || !h) return say(T("noFrame"), 2500);
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d").drawImage(el, 0, 0, w, h);
          const t = Math.floor(el.currentTime || 0),
            nm =
              (document.title || "video")
                .replace(/ - YouTube( Music)?$/, "")
                .replace(/[\\/:*?"<>|]+/g, "_")
                .slice(0, 80) +
              " " +
              String(Math.floor(t / 60)).padStart(2, "0") +
              "-" +
              String(t % 60).padStart(2, "0") +
              ".png";
          c.toBlob((b) => {
            if (!b) return say(T("shotBlocked"), 4000);
            saveLocal(b, nm);
            say(T("shotDone"));
          }, "image/png");
        } catch (e) {
          say(T("shotBlockedDrm"), 4000);
        }
      });
      add("pip", T("barPip"), () => {
        if (el.requestPictureInPicture)
          el.requestPictureInPicture().catch(() => say(T("pipFail"), 3000));
        else say(T("pipUnsupported"), 4500);
      });
    }
    const copySource = () => {
      const x =
        k === "model" && !el.getAttribute("src") ? glbUrl || "" : urlOf();
      if (x || (k !== "video" && k !== "audio")) return copy(x);
      getFormats(m).then(
        (f) => {
          const b =
            (f.audio[0] && k === "audio"
              ? f.audio[0]
              : f.video[0] || f.audio[0]) || {};
          copy(b.url);
        },
        () => copy(""),
      );
    };
    add("link", T("barCopyLink"), (b) =>
      openMenu(b, (menu) => {
        const r1 = el$("button", "row"),
          r2 = el$("button", "row");
        r1.append(
          el$("b", "", T("linkSource")),
          el$("span", "sm", T("linkSourceNote")),
        );
        r2.append(
          el$("b", "", T("linkPage")),
          el$("span", "sm", T("linkPageNote")),
        );
        r1.addEventListener("click", (e) => {
          e.preventDefault();
          closeMenu();
          copySource();
        });
        r2.addEventListener("click", (e) => {
          e.preventDefault();
          closeMenu();
          copy(pageLink());
        });
        menu.append(r1, r2);
      }),
    );
    add("x", T("barHide"), () => {
      closeMenu();
      if (m.virtual) virtOffIds.add(m.id);
      else snooze = m.el;
      cur = { el: null, kind: "" };
      curM = null;
      u.bar.hidden = true;
    });
  }
  function place(el) {
    const u = ui(),
      r = el.getBoundingClientRect();
    const w = u.bar.offsetWidth || 120,
      h = u.bar.offsetHeight || 36;
    const right = Math.min(r.right, innerWidth),
      top = Math.max(r.top, 0);
    u.bar.style.right = u.bar.style.bottom = "auto";
    u.bar.style.left =
      Math.max(0, Math.min(right - w - 8, innerWidth - w)) + "px";
    u.bar.style.top = Math.max(0, Math.min(top + 8, innerHeight - h)) + "px";
  }
  function show(m) {
    cur = { el: m.el, kind: m.kind };
    build(m);
    const u = ui();
    u.bar.hidden = false;
    place(m.el);
  }
  function showVirtual() {
    if (!virt || virtOffIds.has(virt.id) || !on()) return;
    build(virt);
    const u = ui();
    u.bar.hidden = false;
    u.bar.style.left = u.bar.style.top = "auto";
    u.bar.style.right = "16px";
    u.bar.style.bottom =
      host === "music.youtube.com"
        ? "88px"
        : /(^|\.)soundcloud\.com$/.test(host)
          ? "68px"
          : "16px";
  }
  function hide() {
    hideT = 0;
    cur = { el: null, kind: "" };
    curM = null;
    closeMenu();
    if (virt && !virtOffIds.has(virt.id) && on()) showVirtual();
    else if (UI) UI.bar.hidden = true;
  }

  function stackAt(x, y) {
    const out = [];
    const walk = (root, d) => {
      for (const el of root.elementsFromPoint(x, y)) {
        if (el.shadowRoot && d < 3) walk(el.shadowRoot, d + 1);
        out.push(el);
      }
    };
    walk(document, 0);
    return out;
  }
  function findMedia(stack) {
    const mn = cfg.mediaMinSize || 120;
    const big = (r) =>
      r.width >= mn * 0.5 &&
      r.height >= mn * 0.5 &&
      Math.max(r.width, r.height) >= mn;
    let bgEl = null,
      n = 0;
    for (const el of stack) {
      const t = el.tagName;
      if (t === "IMG") {
        if (big(el.getBoundingClientRect())) return { el, kind: "image" };
      } else if (t === "VIDEO") {
        const r = el.getBoundingClientRect();
        if (r.width >= 80 && r.height >= 60)
          return { el, kind: host === "music.youtube.com" ? "audio" : "video" };
      } else if (t === "AUDIO") return { el, kind: "audio" };
      else if (t === "MODEL-VIEWER") {
        if (el.getAttribute("src")) return { el, kind: "model" };
      } else if (t === "CANVAS" && (glbBlob || glbUrl || m3d || netModel())) {
        const r = el.getBoundingClientRect();
        if (r.width >= 200 && r.height >= 200) return { el, kind: "model" };
      } else if (!bgEl && n++ < 12 && t !== "HTML" && t !== "BODY") {
        const r = el.getBoundingClientRect();
        if (big(r) && bgUrl(el)) bgEl = el;
      }
    }
    return bgEl ? { el: bgEl, kind: "image", url: bgUrl(bgEl) } : null;
  }
  function probe() {
    ticking = false;
    if (!on()) {
      virt = null;
      if (cur.el || (UI && !UI.bar.hidden)) hide();
      return;
    }
    const stack = stackAt(mx, my);
    if (UI && stack.includes(UI.h)) {
      clearTimeout(hideT);
      hideT = 0;
      return;
    }
    const m = findMedia(stack);
    if (m && m.el === snooze) {
      clearTimeout(hideT);
      hideT = 0;
      return;
    }
    snooze = null;
    if (m) {
      clearTimeout(hideT);
      hideT = 0;
      if (cur.el !== m.el) show(m);
      else place(m.el);
    } else if (cur.el && !hideT) hideT = setTimeout(hide, 350);
  }
  addEventListener(
    "mousemove",
    (e) => {
      if (!on()) return;
      mx = e.clientX;
      my = e.clientY;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(probe);
      }
    },
    { passive: true, capture: true },
  );
  const reflow = () => {
    if (cur.el) place(cur.el);
    placeDim();
    placeMenu();
  };
  addEventListener("scroll", reflow, { passive: true, capture: true });
  addEventListener("resize", reflow, { passive: true });

  // ---- YouTube nonstop ----
  if (/(^|\.)youtube\.com$/.test(host)) {
    // Không dựa vào chữ (YouTube hiển thị theo mọi ngôn ngữ): nhận diện hộp thoại theo thẻ + việc nó tự hiện lúc người dùng không thao tác
    let lastIn = Date.now(),
      dlg = null,
      dlgAt = 0;
    for (const ev of [
      "mousedown",
      "keydown",
      "touchstart",
      "wheel",
      "mousemove",
    ])
      addEventListener(
        ev,
        (e) => {
          if (e.isTrusted) lastIn = Date.now();
        },
        { capture: true, passive: true },
      );
    const ns = () => cfg.on && cfg.ytNonstop;
    let nsOn = null,
      playing = false;
    const shown = (d) => {
      // hộp thoại phải đang hiển thị thật (YouTube Music luôn giữ sẵn phần tử ẩn trong DOM)
      if (!d.getClientRects().length || d.closest('[aria-hidden="true"]'))
        return false;
      const s = getComputedStyle(d);
      return (
        s.visibility !== "hidden" && s.display !== "none" && s.opacity !== "0"
      );
    };
    const nsTick = () => {
      const on_ = ns();
      if (on_ !== nsOn) {
        nsOn = on_;
        post("nonstop", { v: on_ });
      }
      if (!on_) return;
      const v = document.querySelector("video");
      const d = Array.from(
        document.querySelectorAll(
          "ytmusic-you-there-renderer, yt-confirm-dialog-renderer",
        ),
      ).find(shown);
      if (!d) {
        dlg = null;
        if (v) playing = !v.paused;
        return;
      } // ghi nhớ video có đang phát không: người dùng tự pause thì không bị phát lại
      if (d !== dlg) {
        dlg = d;
        dlgAt = Date.now();
      }
      const you = d.matches("ytmusic-you-there-renderer");
      // hộp thoại do người dùng mở (có thao tác ngay trước đó, vd xác nhận xoá) thì bỏ qua
      if (!you && dlgAt - lastIn < 120000) return;
      const b = d.querySelector(
        "#confirm-button button, #confirm-button, #button button, yt-button-renderer button",
      );
      if (b) {
        b.click();
        if (playing && v)
          setTimeout(() => {
            if (v.paused) v.play().catch(() => {});
          }, 500);
      }
    };
    setInterval(nsTick, 4000);
  }

  // ---- quét trang cho trình quét ----
  async function scanPage() {
    const out = [],
      seen = new Set();
    const add = (kind, url, x) => {
      url = abs(url);
      if (
        !url ||
        seen.has(kind + url) ||
        (url.indexOf("data:") === 0 && url.length > 500000)
      )
        return;
      seen.add(kind + url);
      out.push(Object.assign({ kind, url }, x));
    };
    for (const img of document.images) {
      const u = imgUrl(img);
      if (u) add("image", u, { w: img.naturalWidth, h: img.naturalHeight });
    }
    let n = 0;
    for (const el of document.querySelectorAll("*")) {
      if (++n > 6000) break;
      const u = bgUrl(el);
      if (u) add("image", u);
    }
    for (const a of document.querySelectorAll("a[href]")) {
      const h = a.href;
      if (IMG_RE.test(h)) add("image", h);
      else if (VID_RE.test(h)) add("video", h);
      else if (AUD_RE.test(h)) add("audio", h);
      else if (MOD_RE.test(h)) add("model", h);
    }
    for (const v of document.querySelectorAll("video")) {
      const u = videoUrl(v);
      if (u)
        add("video", u, {
          thumb: v.poster ? abs(v.poster) : "",
          w: v.videoWidth,
          h: v.videoHeight,
        });
    }
    for (const s of document.querySelectorAll("video source[src]"))
      add("video", s.src);
    for (const s of document.querySelectorAll("audio source[src]"))
      add("audio", s.src);
    for (const a of document.querySelectorAll("audio")) {
      const u = audioUrl(a);
      if (u) add("audio", u);
    }
    for (const m of document.querySelectorAll("model-viewer[src]"))
      add("model", m.getAttribute("src"));
    for (const e of performance.getEntriesByType("resource")) {
      const nm = e.name;
      if (VID_RE.test(nm)) add("video", nm);
      else if (AUD_RE.test(nm)) add("audio", nm);
      else if (MOD_RE.test(nm)) add("model", nm);
    }
    const isMusic = host === "music.youtube.com";
    let ytItem = null;
    const yid = (/[?&]v=([\w-]{11})/.exec(location.search) ||
      /\/(?:shorts|live)\/([\w-]{11})/.exec(location.pathname) ||
      [])[1];
    if (/(^|\.)youtube\.com$/.test(host) && yid) {
      // YouTube / YouTube Music: player đã phát -> lấy id, thumb, tên
      const v = document.querySelector("video");
      if (v && (!v.paused || v.currentTime > 0)) {
        const info = await askMain();
        ytItem = {
          kind: isMusic ? "audio" : "video",
          url:
            (isMusic
              ? "https://music.youtube.com/watch?v="
              : "https://www.youtube.com/watch?v=") + yid,
          title:
            (info && info.title) ||
            document.title.replace(/ - YouTube( Music)?$/, ""),
          thumb: "https://i.ytimg.com/vi/" + yid + "/hqdefault.jpg",
          yt: true,
          frameId: 0,
        };
        out.unshift(ytItem);
      }
    }
    let scAny = false;
    if (/(^|\.)soundcloud\.com$/.test(host)) {
      // SoundCloud: bài đang phát + bài của trang hiện tại
      const art = (el) => {
        if (!el) return "";
        const m = /url\(["']?([^"')]+)/.exec(
          getComputedStyle(el).backgroundImage || "",
        );
        return m ? m[1].replace(/-t\d+x\d+\./, "-t500x500.") : "";
      };
      const badge = document.querySelector(".playbackSoundBadge__titleLink");
      const playing =
        !!virt ||
        Array.from(document.querySelectorAll("audio")).some(
          (a) => !a.paused || a.currentTime > 0,
        );
      const seenT = new Set();
      if (badge && playing) {
        const u = badge.href.split("?")[0],
          by = document.querySelector(".playbackSoundBadge__lightLink");
        seenT.add(u);
        scAny = true;
        out.unshift({
          kind: "audio",
          url: u,
          title:
            (by ? by.textContent.trim() + " - " : "") +
              (badge.getAttribute("title") || badge.textContent || "").trim() ||
            document.title,
          thumb: art(
            document.querySelector(
              ".playbackSoundBadge__avatar .sc-artwork, .playbackSoundBadge__avatar span",
            ),
          ),
          sc: true,
          frameId: 0,
        });
      }
      if (location.pathname.split("/").filter(Boolean).length >= 2) {
        const u = (location.origin + location.pathname).split("?")[0];
        if (!seenT.has(u)) {
          const og = document.querySelector('meta[property="og:image"]');
          scAny = true;
          out.push({
            kind: "audio",
            url: u,
            title: document.title.replace(
              / \| Free Listening on SoundCloud$/,
              "",
            ),
            thumb:
              art(
                document.querySelector(".listenArtworkWrapper .sc-artwork"),
              ) || (og ? og.content : ""),
            sc: true,
            frameId: 0,
          });
        }
      }
    }
    if (/(^|\.)ok\.ru$/.test(host)) {
      // ok.ru: video lấy từ data-options
      const md = okOptions();
      if (md) {
        const mv = md.movie || {},
          id =
            mv.id ||
            (/\/(?:video|videoembed)\/(\d+)/.exec(location.pathname) ||
              [])[1] ||
            "";
        scAny = true;
        out.unshift({
          kind: "video",
          url: id ? "https://ok.ru/video/" + id : location.href,
          title: mv.title || document.title,
          thumb: mv.poster || mv.thumbnail || "",
          ok: true,
          frameId: 0,
        });
      }
    }
    if (!ytItem && !scAny) {
      // nơi thanh media có thể hiện: video/audio không có link trực tiếp
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        return r.width >= 80 && r.height >= 60;
      };
      for (const v of document.querySelectorAll("video"))
        if (vis(v) && !videoUrl(v)) {
          out.push({
            kind: isMusic ? "audio" : "video",
            url: "",
            viaBar: true,
            title: document.title,
          });
          break;
        }
      for (const a of document.querySelectorAll("audio"))
        if (!audioUrl(a)) {
          out.push({
            kind: "audio",
            url: "",
            viaBar: true,
            title: document.title,
          });
          break;
        }
      if (virt && !out.some((x) => x.viaBar && x.kind === "audio"))
        out.push({
          kind: "audio",
          url: "",
          viaBar: true,
          title: document.title,
        });
    }
    if (glbUrl) add("model", glbUrl);
    if (glbBlob)
      out.push({ kind: "model", url: "", local: true, title: T("glbCaught") });
    else if (m3d)
      out.push({ kind: "model", url: "", local: true, title: T("m3dScene") });
    return {
      pageUrl: location.href,
      title: document.title,
      items: out.slice(0, 1500),
    };
  }
  function pickMedia(kind) {
    // phần tử media chính của frame này (ưu tiên đang phát)
    const vis = (e) => {
      const r = e.getBoundingClientRect();
      return r.width >= 80 && r.height >= 60;
    };
    let els = Array.from(document.querySelectorAll("video,audio")).filter(
      (e) => e.tagName === "AUDIO" || vis(e),
    );
    if (kind === "audio" && els.some((e) => e.tagName === "AUDIO"))
      els = els.filter((e) => e.tagName === "AUDIO");
    els.sort((a, b) => a.paused - b.paused || b.currentTime - a.currentTime);
    return els[0] || null;
  }
  api.runtime.onMessage.addListener((m) => {
    if (!m) return;
    if (m.type === "formats") {
      // trang quét xin danh sách định dạng (mọi frame)
      const el = pickMedia(m.kind);
      const mm = el
        ? { el, kind: m.kind }
        : virt
          ? Object.assign({}, virt, { kind: "audio" })
          : { el: null, kind: m.kind };
      if (m.src) mm.elSrc = m.src;
      if (m.track) mm.trackUrl = m.track;
      return getFormats(mm).then((r) =>
        Object.assign(r, { hasEl: !!(el || virt) }),
      );
    }
    if (m.type === "toast") {
      say(String(m.text || ""), 3000);
      return;
    }
    if (window !== window.top) return;
    if (m.type === "scan") return scanPage();
    if (m.type === "saveGlb") {
      if (glbBlob)
        saveLocal(
          glbBlob,
          (document.title || "model")
            .replace(/[\\/:*?"<>|]+/g, "_")
            .slice(0, 80) + ".glb",
        );
      else if (m3d) m3dBuild();
      return Promise.resolve({ ok: !!(glbBlob || m3d) });
    }
  });
})();
