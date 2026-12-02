(() => {
  const api = browser;
  let cfg = Object.assign({}, WO_DEFAULTS);
  const host = location.hostname;
  const active = () => cfg.on;

  // fallback nếu manifest không hỗ trợ world: MAIN
  const de = document.documentElement;
  if (de && !de.hasAttribute("data-wo")) {
    const s = document.createElement("script");
    s.src = api.runtime.getURL("main.js");
    s.onload = () => s.remove();
    de.appendChild(s);
  }

  const send = () =>
    document.dispatchEvent(
      new CustomEvent("__wo", {
        detail: JSON.stringify({
          on: active(),
          oneTap: active() && cfg.blockOneTap,
          autoplay: cfg.autoplay,
          autoplayMuted: cfg.autoplayMuted,
          devCapture: cfg.devCapture,
          permNotif: cfg.permNotif,
          permGeo: cfg.permGeo,
          permMedia: cfg.permMedia,
          permGesture: cfg.permGesture,
          aak: active() && cfg.blockAntiAB,
          hideCanvas: cfg.hideCanvas,
          offscreen: cfg.offscreen,
          glLow: cfg.glLow,
          dpr: cfg.dpr,
          fps: cfg.fps,
          ytH264: cfg.ytH264,
          webrtc: cfg.webrtc,
          canvasNoise: cfg.canvasNoise,
          wsBatch: cfg.wsBatch,
          referer: cfg.referer,
          textCache: cfg.textCache,
          passive: cfg.passive,
          idleFps: cfg.idleFps,
          noSW: cfg.noSW,
          cssVarPrune: cfg.cssVarPrune,
          audioBuf: cfg.audioBuf,
          ytAdaptive: cfg.ytAdaptive,
          recycle: cfg.recycle,
          bgTimers: cfg.bgTimers,
          minTimer: cfg.minTimer,
          muteConsole: cfg.muteConsole,
          hideDR: cfg.hideDR,
          fontSpoof: cfg.fontSpoof,
          fontAllow: cfg.fontAllow,
          opaqueHosts: cfg.opaqueHosts,
        }),
      }),
    );

  // ---- Ảnh ----
  const seen = new WeakSet();
  function pick(ss, t) {
    const c = ss
      .trim()
      .split(/,\s+/)
      .map((s) => s.trim().split(/\s+/))
      .filter((a) => a[0])
      .map(([u, d]) => {
        let w = t;
        if (d) {
          const v = parseFloat(d);
          w = d.endsWith("x") ? v * t : v;
        }
        return { u, w };
      })
      .sort((a, b) => a.w - b.w);
    if (!c.length) return null;
    return (c.find((x) => x.w >= t) || c[c.length - 1]).u;
  }
  function proc(img) {
    if (seen.has(img)) return;
    seen.add(img);
    if (cfg.lazy) {
      if (!img.hasAttribute("loading")) img.loading = "lazy";
      img.decoding = "async";
    }
    if (cfg.imgWidth > 0) {
      const ss = img.getAttribute("srcset");
      if (ss) {
        const u = pick(ss, cfg.imgWidth);
        img.removeAttribute("srcset");
        img.removeAttribute("sizes");
        if (u && img.getAttribute("src") !== u) img.src = u;
      }
      const p = img.parentElement;
      if (p && p.tagName === "PICTURE")
        for (const s of p.querySelectorAll("source[srcset]")) {
          const u = pick(s.getAttribute("srcset"), cfg.imgWidth);
          if (u) s.setAttribute("srcset", u);
        }
    }
  }
  // video nền (muted + loop/autoplay): tạm dừng khi ra khỏi khung nhìn
  const paused = new WeakSet(),
    vseen = new WeakSet();
  const vio = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        const v = e.target;
        if (!e.isIntersecting) {
          if (!v.paused) {
            v.pause();
            paused.add(v);
          }
        } else if (paused.has(v)) {
          paused.delete(v);
          v.play().catch(() => {});
        }
      }
    },
    { rootMargin: "100px" },
  );
  function procVideo(v) {
    if (vseen.has(v)) return;
    vseen.add(v);
    if (cfg.pauseVideo && (v.muted || v.defaultMuted) && (v.loop || v.autoplay))
      vio.observe(v);
  }
  // ---- Không xử lý phần tử không hiển thị: hoãn tải ảnh/iframe/video khi đang không có box (display:none...) tới khi hiện ra ----
  const held = new WeakMap(),
    pend = new Set();
  let pt = 0;
  const hio = new IntersectionObserver(
    (es) => {
      for (const e of es) if (e.isIntersecting) release(e.target);
    },
    { rootMargin: "200px" },
  );
  function queueHid(n) {
    if (n.tagName === "IFRAME" && !cfg.skipHiddenFrames) return;
    pend.add(n);
    if (!pt) pt = setTimeout(flushHid, 80);
  }
  function flushHid() {
    pt = 0;
    const hide = [];
    for (const n of pend)
      if (n.isConnected && !held.has(n) && n.getClientRects().length === 0)
        hide.push(n); // đọc hết trước, ghi sau
    pend.clear();
    if (!active() || !cfg.skipHidden) return;
    for (const n of hide) hold(n);
  }
  function hold(n) {
    const t = n.tagName,
      rec = {};
    if (t === "IMG") {
      if (n.complete && n.naturalWidth > 0) return;
      rec.src = n.getAttribute("src");
      rec.srcset = n.getAttribute("srcset");
      rec.sizes = n.getAttribute("sizes");
      const p = n.parentElement,
        inPic = p && p.tagName === "PICTURE";
      if (rec.src == null && rec.srcset == null && !inPic) return;
      if (inPic) {
        rec.srcs = [];
        for (const s of p.querySelectorAll("source[srcset]")) {
          rec.srcs.push([s, s.getAttribute("srcset")]);
          s.removeAttribute("srcset");
        }
      }
      n.removeAttribute("srcset");
      n.removeAttribute("src");
    } else if (t === "IFRAME") {
      rec.src = n.getAttribute("src");
      if (
        !rec.src ||
        n.hasAttribute("srcdoc") ||
        /^(about:|javascript:|data:)/i.test(rec.src)
      )
        return;
      n.setAttribute("src", "about:blank");
    } else if (t === "VIDEO") {
      if (!n.paused || n.preload === "none") return;
      rec.pre = n.getAttribute("preload");
      n.preload = "none";
    } else return;
    held.set(n, rec);
    hio.observe(n);
  }
  function release(n) {
    const rec = held.get(n);
    if (!rec) return;
    held.delete(n);
    hio.unobserve(n);
    const t = n.tagName;
    if (t === "IMG") {
      if (rec.sizes != null && !n.hasAttribute("sizes"))
        n.setAttribute("sizes", rec.sizes);
      if (rec.srcs)
        for (const [s, v] of rec.srcs)
          if (!s.hasAttribute("srcset")) s.setAttribute("srcset", v);
      if (rec.srcset != null && !n.hasAttribute("srcset"))
        n.setAttribute("srcset", rec.srcset);
      if (rec.src != null && !n.hasAttribute("src"))
        n.setAttribute("src", rec.src);
    } else if (t === "IFRAME") {
      if (n.getAttribute("src") === "about:blank")
        n.setAttribute("src", rec.src);
    } else if (t === "VIDEO") {
      if (rec.pre == null) n.removeAttribute("preload");
      else n.setAttribute("preload", rec.pre);
    }
  }
  const procAny = (n) => {
    const t = n.tagName;
    if (cfg.skipHidden) queueHid(n);
    if (t === "VIDEO") procVideo(n);
    else if (t === "IFRAME") {
      if (cfg.lazy && !n.hasAttribute("loading")) n.loading = "lazy";
    } else proc(n);
  };
  let mo = null;
  function startObs() {
    if (mo) return;
    document.querySelectorAll("img,video,iframe").forEach(procAny);
    mo = new MutationObserver((ms) => {
      if (!active()) return;
      for (const m of ms)
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (
            n.tagName === "IMG" ||
            n.tagName === "VIDEO" ||
            n.tagName === "IFRAME"
          )
            procAny(n);
          else if (n.querySelectorAll)
            n.querySelectorAll("img,video,iframe").forEach(procAny);
        }
    });
    mo.observe(document, { childList: true, subtree: true });
  }

  // ---- YouTube: tự reset phụ đề khi DOM phụ đề phình to (giống tắt/bật lại) ----
  const isYT = /(^|\.)youtube(-nocookie)?\.com$/.test(host);
  let capLast = Date.now();
  function capTick() {
    if (!active() || !cfg.ytCapFix || document.hidden) return;
    const c = document.querySelector(".ytp-caption-window-container");
    if (!c) return;
    const btn = document.querySelector(".ytp-subtitles-button");
    if (!btn || btn.getAttribute("aria-pressed") !== "true") return;
    const v = document.querySelector("video");
    if (!v || v.paused || v.seeking) return;
    const now = Date.now();
    if (now - capLast < 30000) return;
    const heavy = c.getElementsByTagName("*").length > (cfg.ytCapNodes || 150);
    const periodic =
      cfg.ytCapEvery > 0 && now - capLast > cfg.ytCapEvery * 60000;
    if (!heavy && !periodic) return;
    capLast = now;
    btn.click();
    setTimeout(() => btn.click(), 150);
  }
  if (isYT) setInterval(capTick, 2000);

  // ---- CSS: tắt animation + content-visibility cho web chat ----
  let style = null;
  const chatHost = /(^|\.)(chatgpt\.com|chat\.openai\.com|claude\.ai)$/.test(
    host,
  );
  function css() {
    let t = "";
    if (active() && cfg.ytNoAmbient && isYT)
      t +=
        "#cinematics,#cinematics-container,ytd-cinematic-container-renderer{display:none!important}";
    if (active() && cfg.ytCapFix && isYT)
      t +=
        ".ytp-caption-window-container *{transition:none!important;animation:none!important;will-change:auto!important}";
    if (active() && cfg.noAnim)
      t +=
        "*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}";
    if (active() && cfg.blockOneTap)
      t +=
        '#credential_picker_container,#credential_picker_iframe,iframe[src*="accounts.google.com/gsi/iframe/select"]{display:none!important}';
    if (active() && cfg.lightFx)
      t +=
        "*,*::before,*::after{will-change:auto!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}";
    if (active() && cfg.cvAuto)
      t +=
        'article,[role="article"],[role="listitem"]{content-visibility:auto;contain-intrinsic-size:auto 400px}';
    if (active() && cfg.chatOpt && chatHost)
      t +=
        '[data-testid^="conversation-turn"],[data-test-render-count]{content-visibility:auto;contain-intrinsic-size:auto 300px}';
    if (t) {
      if (!style) {
        style = document.createElement("style");
        (document.head || document.documentElement).appendChild(style);
      }
      style.textContent = t;
    } else if (style) {
      style.remove();
      style = null;
    }
  }

  // ---- Facebook & họ hàng: viết lại href l.php ngay khi bị đổi (hover/copy/mở tab mới đều sạch) ----
  const FBH =
    /(^|\.)(facebook\.com|messenger\.com|instagram\.com|threads\.(com|net))$/;
  let fbMo = null;
  function fixA(a) {
    try {
      const h = a.href;
      if (
        typeof h !== "string" ||
        !(
          h.indexOf("/l.php") > -1 ||
          h.indexOf("/flx/warn") > -1 ||
          h.indexOf("l.instagram.com") > -1 ||
          h.indexOf("l.threads.") > -1
        )
      )
        return;
      const t = WO_unwrap(h, false);
      if (t && t !== h) a.href = cfg.cleanUrl ? WO_clean(t, cfg.cleanExtra) : t;
    } catch (_) {}
  }
  function fbLinks() {
    if (fbMo || !FBH.test(host) || !active() || !cfg.skipRedirect) return;
    fbMo = new MutationObserver((ms) => {
      if (!active() || !cfg.skipRedirect) return;
      for (const m of ms) if (m.target.tagName === "A") fixA(m.target);
    });
    fbMo.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["href"],
    });
    for (const ev of ["mousedown", "click", "auxclick", "contextmenu"])
      addEventListener(
        ev,
        (e) => {
          const a = e.target && e.target.closest && e.target.closest("a[href]");
          if (a) fixA(a);
        },
        true,
      );
  }

  // ---- Trang trung gian không có URL đích trong query (vd coccoc.com/composer/goto?url=<token mã hoá>) ----
  const INTER =
    /\/(goto|go|redirect|redir|out|away|exit|outgoing|link|linkout|jump|leaving|external|safelink|interstitial|continue|warn)(\/|$|\.)/i;
  let accelOn = false;
  function accel() {
    if (
      accelOn ||
      !active() ||
      !cfg.skipInterstitial ||
      window !== window.top ||
      !INTER.test(location.pathname)
    )
      return;
    accelOn = true;
    const abs = (x) => {
      try {
        const u = new URL(x, location.href);
        return /^https?:$/.test(u.protocol) ? u.href : null;
      } catch (_) {
        return null;
      }
    };
    const find = () => {
      const mr = document.querySelector('meta[http-equiv="refresh" i]');
      if (mr) {
        const x = /url\s*=\s*['"]?([^'"\s]+)/i.exec(
          mr.getAttribute("content") || "",
        );
        if (x) return abs(x[1]);
      }
      for (const s of document.scripts) {
        if (s.src) continue;
        const t = s.textContent;
        if (!t || t.length > 20000) continue;
        const r =
          /(?:location(?:\.href)?|location\.(?:replace|assign)\s*\()\s*=?\s*\(?\s*["'](https?:\/\/[^"']+)["']/i.exec(
            t,
          );
        if (r) return abs(r[1]);
      }
      if (document.body && (document.body.innerText || "").length < 800) {
        const ext = new Set();
        for (const a of document.querySelectorAll('a[href^="http"]')) {
          try {
            if (new URL(a.href).hostname !== host) ext.add(a.href);
          } catch (_) {}
        }
        if (ext.size === 1) return abs([...ext][0]);
      }
      return null;
    };
    let n = 0;
    const tick = () => {
      if (!active() || !cfg.skipInterstitial) return;
      const t = find();
      if (t && t !== location.href) {
        location.replace(cfg.cleanUrl ? WO_clean(t, cfg.cleanExtra) : t);
        return;
      }
      if (++n < 16) setTimeout(tick, 300);
    };
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", tick);
    else tick();
  }

  // ---- Dọn dẹp mã trang: bỏ thẻ thừa (không đụng comment/noscript vì framework dùng) ----
  const T_REL = new Set([
    "dns-prefetch",
    "preconnect",
    "prefetch",
    "prerender",
    "manifest",
    "apple-touch-icon",
    "apple-touch-icon-precomposed",
    "search",
    "alternate",
    "shortlink",
    "amphtml",
  ]);
  const T_META = /^(og:|twitter:|fb:|article:|al:)/i;
  function tidyNode(n) {
    const t = n.tagName;
    if (t === "LINK") {
      const r = (n.getAttribute("rel") || "").toLowerCase().split(/\s+/);
      if (
        r.includes("stylesheet") ||
        r.includes("icon") ||
        r.includes("preload") ||
        r.includes("modulepreload")
      )
        return;
      if (r.some((x) => T_REL.has(x))) n.remove();
    } else if (t === "META") {
      if (
        T_META.test(n.getAttribute("property") || n.getAttribute("name") || "")
      )
        n.remove();
    } else if (t === "SCRIPT") {
      if (
        (n.getAttribute("type") || "").toLowerCase() === "application/ld+json"
      )
        n.remove();
    }
  }
  function clearScripts() {
    const go = () => {
      for (const s of document.scripts) {
        if (s.src) continue;
        const ty = (s.getAttribute("type") || "").toLowerCase();
        if (
          ty &&
          !/^(text\/javascript|application\/javascript|module)$/.test(ty)
        )
          continue;
        if (s.textContent.length >= 2048) s.textContent = ""; // script đã chạy xong, giải phóng chuỗi mã
      }
    };
    if (document.readyState === "complete") go();
    else addEventListener("load", () => setTimeout(go, 1000), { once: true });
  }
  let tidyMo = null;
  function tidy() {
    if (tidyMo || !active() || !cfg.tidy) return;
    tidyMo = new MutationObserver((ms) => {
      for (const m of ms)
        for (const n of m.addedNodes)
          if (
            n.nodeType === 1 &&
            (n.tagName === "LINK" || n.tagName === "META")
          )
            tidyNode(n);
    });
    tidyMo.observe(document, { childList: true, subtree: true });
    const done = () => {
      document
        .querySelectorAll(
          'link[rel],meta[property],meta[name],script[type="application/ld+json"]',
        )
        .forEach(tidyNode);
      tidyMo.disconnect();
      if (cfg.tidyScripts) clearScripts();
    };
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", done, { once: true });
    else done();
  }

  // ---- Dọn CSS không dùng khỏi bộ nhớ (thử nghiệm) ----
  // Xoá rule không khớp phần tử nào sau khi trang tải xong; phần tử mới xuất hiện / đổi class/id thì hoàn lại rule đúng thứ tự trước khi vẽ.
  const PS_EL =
    /::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b/gi;
  const PS_DYN =
    /:(?:hover|focus-visible|focus-within|focus|active|visited|any-link|link|target-within|target|checked|indeterminate|disabled|enabled|read-only|read-write|required|optional|valid|invalid|in-range|out-of-range|placeholder-shown|default|fullscreen|modal|open|popover-open|playing|paused|autofill|user-invalid|user-valid|defined|lang|dir|-moz-[\w-]+|-webkit-[\w-]+)\b(?:\([^)]*\))?/gi;
  const GRAVE = new Map(),
    META = new WeakMap(),
    dirty = new Set();
  let pruneOn = false,
    dirtyAll = false;
  function baseSel(sel) {
    if (/\\|:host|::slotted|::part|\[/.test(sel)) return null; // selector động/đặc biệt: giữ
    return sel.replace(PS_EL, "").replace(PS_DYN, "");
  }
  function selToks(b) {
    const ids = b.match(/[#.][\w-]+/g);
    return ids || (b.match(/[a-z][\w-]*/gi) || []).map((t) => t.toLowerCase());
  }
  function* pruneGroup(parent) {
    const rules = parent.cssRules,
      alive = new Uint8Array(rules.length).fill(1);
    META.set(parent, alive);
    let work = 0;
    for (let i = rules.length - 1; i >= 0; i--) {
      const r = rules[i];
      if (r.selectorText !== undefined) {
        if (r.cssRules && r.cssRules.length) continue; // CSS nesting: giữ
        const b = baseSel(r.selectorText);
        if (b == null) continue;
        const tk = selToks(b);
        if (!tk.length) continue;
        let used = true;
        try {
          used = !!document.querySelector(b);
        } catch (_) {}
        if (!used) {
          const rec = { parent, i, text: r.cssText, b };
          for (const t of tk) {
            let s = GRAVE.get(t);
            if (!s) GRAVE.set(t, (s = new Set()));
            s.add(rec);
          }
          alive[i] = 0;
          parent.deleteRule(i);
        }
      } else if (window.CSSGroupingRule && r instanceof CSSGroupingRule)
        yield* pruneGroup(r);
      if (++work % 40 === 0) yield;
    }
  }
  function* pruneAll() {
    for (const sh of Array.from(document.styleSheets)) {
      try {
        const n = sh.ownerNode;
        if (!n || sh.disabled || /print/.test(sh.media.mediaText || ""))
          continue;
        if (/darkreader/.test(n.getAttribute("class") || "")) continue;
        if (
          n.tagName === "STYLE" &&
          (!(n.textContent || "").trim() ||
            n.hasAttribute("data-styled") ||
            n.hasAttribute("data-emotion") ||
            n.hasAttribute("data-jss") ||
            n.hasAttribute("data-n-href"))
        )
          continue; // CSS-in-JS
        void sh.cssRules.length;
      } catch (_) {
        continue;
      }
      yield* pruneGroup(sh);
    }
  }
  function restoreRule(rec) {
    const alive = META.get(rec.parent);
    if (!alive || alive[rec.i]) return;
    let pos = 0;
    for (let k = 0; k < rec.i; k++) pos += alive[k];
    try {
      rec.parent.insertRule(rec.text, pos);
    } catch (_) {}
    alive[rec.i] = 1;
    for (const t of selToks(rec.b)) {
      const s = GRAVE.get(t);
      if (s) {
        s.delete(rec);
        if (!s.size) GRAVE.delete(t);
      }
    }
  }
  const tokOf = (el) => {
    dirty.add(el.tagName.toLowerCase());
    if (el.id) dirty.add("#" + el.id);
    for (const c of el.classList) dirty.add("." + c);
  };
  function checkGrave() {
    if (!GRAVE.size) {
      dirty.clear();
      dirtyAll = false;
      return;
    }
    const cand = new Set();
    if (dirtyAll) {
      for (const s of GRAVE.values()) for (const r of s) cand.add(r);
    } else
      for (const t of dirty) {
        const s = GRAVE.get(t);
        if (s) for (const r of s) cand.add(r);
      }
    dirty.clear();
    dirtyAll = false;
    for (const r of cand) {
      try {
        if (document.querySelector(r.b)) restoreRule(r);
      } catch (_) {
        restoreRule(r);
      }
    }
  }
  function cssPrune() {
    if (pruneOn || !active() || !cfg.cssPrune) return;
    pruneOn = true;
    const go = () => {
      new MutationObserver((ms) => {
        for (const m of ms) {
          if (m.type === "attributes") {
            if (m.target.nodeType === 1) tokOf(m.target);
            continue;
          }
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            tokOf(n);
            const c = n.getElementsByTagName("*");
            if (c.length > 300) dirtyAll = true;
            else for (const d of c) tokOf(d);
          }
        }
        checkGrave();
      }).observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "id"],
      });
      const g = pruneAll();
      const step = () => {
        const t0 = performance.now();
        let r;
        do {
          r = g.next();
        } while (!r.done && performance.now() - t0 < 8);
        if (!r.done) setTimeout(step, 30);
      };
      step();
    };
    const start = () => setTimeout(go, 3000);
    if (document.readyState === "complete") start();
    else addEventListener("load", start, { once: true });
  }

  // ---- Super reload: tải lại -> chuyển tab sang trang nhỏ của ext (vẫn được chọn), đợi vài giây rồi mới tải lại đúng URL ----
  const SR = "__wo_sr_meta",
    SRR = "__wo_sr_restore",
    srT0 = Date.now();
  const navType = (performance.getEntriesByType("navigation")[0] || {}).type;
  let prevSR = null,
    srDone = false,
    srTm = 0;
  try {
    prevSR = JSON.parse(sessionStorage.getItem(SR) || "null");
  } catch (_) {}
  function srSave() {
    try {
      sessionStorage.setItem(
        SR,
        JSON.stringify({
          u: location.href,
          t0: srT0,
          x: scrollX,
          y: scrollY,
          t: document.title,
        }),
      );
    } catch (_) {}
  }
  function restoreScroll(x, y) {
    let n = 0,
      stop = false;
    for (const ev of ["wheel", "touchstart", "keydown", "mousedown"])
      addEventListener(
        ev,
        () => {
          stop = true;
        },
        { once: true, passive: true, capture: true },
      );
    const tick = () => {
      if (stop) return;
      scrollTo(x, y);
      if (++n < 12) setTimeout(tick, 250);
    };
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", tick, { once: true });
    else tick();
  }
  function superReload() {
    if (
      srDone ||
      window !== window.top ||
      !/^https?:$/.test(location.protocol) ||
      !active() ||
      !cfg.superReload
    )
      return;
    srDone = true;
    if (
      navType === "reload" &&
      prevSR &&
      prevSR.u === location.href &&
      Date.now() - prevSR.t0 > 8000
    ) {
      try {
        sessionStorage.setItem(
          SRR,
          JSON.stringify({
            u: location.href,
            x: prevSR.x,
            y: prevSR.y,
            e: Date.now() + 90000,
          }),
        );
      } catch (_) {}
      window.stop();
      const d = Math.min(30, Math.max(1, +cfg.superReloadDelay || 3));
      location.replace(
        api.runtime.getURL("reload.html") +
          "?d=" +
          d +
          "&t=" +
          encodeURIComponent(String(prevSR.t || "").slice(0, 120)) +
          "&u=" +
          encodeURIComponent(location.href),
      );
      return;
    }
    srSave();
    addEventListener(
      "scroll",
      () => {
        clearTimeout(srTm);
        srTm = setTimeout(srSave, 400);
      },
      { passive: true },
    );
    addEventListener("pagehide", srSave);
    try {
      const r = JSON.parse(sessionStorage.getItem(SRR) || "null");
      if (r && r.u === location.href && r.e > Date.now()) {
        sessionStorage.removeItem(SRR);
        restoreScroll(r.x, r.y);
      }
    } catch (_) {}
  }

  // ---- Cầu nối quét CSS cross-origin cho tính năng xoá biến CSS ----
  document.addEventListener("__wo_vreq", (e) => {
    let hrefs;
    try {
      hrefs = JSON.parse(e.detail);
    } catch (_) {
      return;
    }
    const known = new Set(
      Array.from(document.styleSheets)
        .map((s) => s.href)
        .filter(Boolean),
    );
    hrefs = (Array.isArray(hrefs) ? hrefs : []).filter((h) => known.has(h));
    const reply = (r) =>
      document.dispatchEvent(
        new CustomEvent("__wo_vres", { detail: JSON.stringify(r) }),
      );
    if (!hrefs.length) return reply({ ok: false });
    api.runtime.sendMessage({ type: "vscan", hrefs }).then(
      (r) => reply(r || { ok: false }),
      () => reply({ ok: false }),
    );
  });

  // ---- Công cụ tìm kiếm (Google/Bing): liên kết ra ngoài công cụ luôn mở tab mới ----
  const isSE = (h) =>
    /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(h) ||
    /^(www\.|cn\.)?bing\.com$/.test(h);
  if (window === window.top && isSE(host))
    document.addEventListener(
      "click",
      (e) => {
        if (
          !cfg.searchNewTab ||
          !active() ||
          !/(^|\/)search$/.test(location.pathname)
        )
          return;
        const a = e.target && e.target.closest && e.target.closest("a[href]");
        if (!a || a.target === "_blank") return;
        let u;
        try {
          u = new URL(a.href, location.href);
        } catch (_) {
          return;
        }
        if (
          !/^https?:$/.test(u.protocol) ||
          u.href.split("#")[0] === location.href.split("#")[0]
        )
          return;
        if (isSE(u.hostname) && /(^|\/)search$/.test(u.pathname)) return; // cùng công cụ tìm kiếm: giữ nguyên tab
        a.target = "_blank";
        a.rel = ((a.rel || "") + " noopener").trim();
      },
      true,
    );

  function apply() {
    send();
    css();
    fbLinks();
    accel();
    tidy();
    cssPrune();
    superReload();
    if (
      active() &&
      (cfg.lazy || cfg.imgWidth > 0 || cfg.pauseVideo || cfg.skipHidden)
    )
      startObs();
  }
  const load = () =>
    api.storage.local.get(null).then((s) => {
      cfg = WO_eff(Object.assign({}, WO_DEFAULTS, s), host);
      apply();
    });
  load();
  api.storage.onChanged.addListener(load);
})();
