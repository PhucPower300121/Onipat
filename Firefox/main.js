(() => {
  // chạy trong page world; nếu lỡ chạy ở isolated world thì bỏ qua
  if (typeof browser !== "undefined" && browser.runtime && browser.runtime.id)
    return;
  const de = document.documentElement;
  if (de) {
    if (de.hasAttribute("data-wo")) return;
    de.setAttribute("data-wo", "1");
  }
  let cfg = {
    on: true,
    oneTap: true,
    autoplay: "off",
    autoplayMuted: true,
    devCapture: false,
    permNotif: false,
    permGeo: false,
    permMedia: false,
    permGesture: true,
    hideCanvas: true,
    offscreen: false,
    glLow: false,
    dpr: 0,
    fps: 0,
    ytH264: true,
    webrtc: "public",
    canvasNoise: true,
    wsBatch: 0,
    textCache: true,
    opaqueHosts: "",
    passive: false,
    idleFps: 0,
    noSW: false,
    cssVarPrune: false,
    audioBuf: true,
    ytAdaptive: true,
    recycle: 0,
    bgTimers: 0,
    minTimer: false,
    muteConsole: false,
    hideDR: true,
    referer: /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname)
      ? "off"
      : "smart",
  };
  let rtcActive = false;
  // ---- Theo dõi thao tác thật của người dùng (dùng cho chặn tự phát và chặn xin quyền) ----
  const WIN = 2500;
  let lastGest = -1e9,
    armed = true,
    lastUrl = location.href;
  const fresh = (ms) => performance.now() - lastGest <= ms;
  const activeNow = () =>
    (navigator.userActivation && navigator.userActivation.isActive) ||
    fresh(WIN);
  for (const t of [
    "pointerdown",
    "mousedown",
    "touchstart",
    "keydown",
    "click",
  ])
    addEventListener(
      t,
      (e) => {
        if (e.isTrusted) {
          lastGest = performance.now();
          armed = false;
        }
      },
      true,
    );

  // ---- Chặn tự phát: lúc tải trang, và (chế độ 'all') khi đổi URL kiểu SPA hoặc hết media mà không có thao tác ----
  const apBlocked = (el) => {
    if (!cfg.on || cfg.autoplay === "off" || !armed) return false;
    if (el.srcObject) return false; // luồng trực tiếp (WebRTC, camera): không đụng
    if (cfg.autoplayMuted && (el.muted || el.volume === 0)) return false; // tuỳ chọn: bỏ qua chặn media không tiếng
    return true;
  };
  // chờ cấu hình từ content script trước khi quyết định (tránh lọt cú play() sớm); quá 1,5s thì cứ chạy theo mặc định
  let cfgReady = false,
    readyRes;
  const cfgPromise = new Promise((r) => {
    readyRes = r;
  });
  document.addEventListener(
    "__wo",
    () => {
      cfgReady = true;
      setTimeout(readyRes, 0);
    },
    { once: true },
  );
  setTimeout(() => {
    cfgReady = true;
    readyRes();
  }, 1500);
  try {
    const oPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!cfgReady) {
        const self = this,
          args = arguments;
        return cfgPromise.then(() =>
          HTMLMediaElement.prototype.play.apply(self, args),
        );
      }
      if (apBlocked(this))
        return Promise.reject(
          new DOMException(
            "play() failed because the user didn't interact with the document first.",
            "NotAllowedError",
          ),
        );
      return oPlay.apply(this, arguments);
    };
    document.addEventListener(
      "play",
      (e) => {
        const el = e.target;
        if (el instanceof HTMLMediaElement && apBlocked(el)) {
          try {
            el.pause();
          } catch (_) {}
        }
      },
      true,
    ); // thuộc tính autoplay
    // lưới an toàn: media đang phát mà không do người dùng (autoplay chuyển giao từ bản xem trước, player API của YouTube, thuộc tính autoplay...) thì tạm dừng
    const isGif = (el) => cfg.autoplayMuted && (el.muted || el.volume === 0);
    const stray = () => {
      if (!cfg.on || cfg.autoplay === "off" || !armed) return;
      for (const el of document.querySelectorAll("video,audio")) {
        if (!el.paused && !el.srcObject && !isGif(el)) {
          try {
            el.pause();
          } catch (_) {}
        }
      }
      const yp = document.getElementById("movie_player"); // YouTube: dừng qua player API để trạng thái đồng bộ
      try {
        if (
          yp &&
          yp.getPlayerState &&
          yp.getPlayerState() === 1 &&
          yp.pauseVideo
        )
          yp.pauseVideo();
      } catch (_) {}
    };
    document.addEventListener(
      "playing",
      (e) => {
        const el = e.target;
        if (el instanceof HTMLMediaElement && apBlocked(el)) {
          try {
            el.pause();
          } catch (_) {}
        }
      },
      true,
    );
    setInterval(() => {
      if (armed && cfg.autoplay !== "off" && !document.hidden) stray();
    }, 400);
    document.addEventListener(
      "ended",
      () => {
        if (cfg.autoplay === "all" && !fresh(WIN)) armed = true;
      },
      true,
    ); // nội dung tiếp theo tự phát
    // đổi URL kiểu SPA: khoá lại dù người dùng vừa bấm vào liên kết/video (phải bấm phát lần nữa); bỏ qua đổi nhỏ như #hash, t=, si=
    const norm = () => {
      try {
        const u = new URL(location.href);
        for (const k of ["t", "start", "si", "feature", "pp", "ab_channel"])
          u.searchParams.delete(k);
        u.hash = "";
        return u.href;
      } catch (_) {
        return location.href;
      }
    };
    let lastNorm = norm();
    const navHook = () => {
      lastUrl = location.href;
      const n = norm();
      if (n === lastNorm) return;
      lastNorm = n;
      if (cfg.autoplay === "all") {
        armed = true;
        stray();
      }
    };
    for (const m of ["pushState", "replaceState"]) {
      const o = History.prototype[m];
      History.prototype[m] = function () {
        const r = o.apply(this, arguments);
        try {
          navHook();
        } catch (_) {}
        return r;
      };
    }
    addEventListener("popstate", navHook);
    addEventListener("hashchange", navHook);
    document.addEventListener("yt-navigate-finish", navHook);
  } catch (_) {}

  // ---- Không làm phiền: tự từ chối xin quyền thông báo / vị trí / camera-micro (mặc định chỉ khi trang tự hỏi, không do người dùng bấm) ----
  const deny = (k) => cfg.on && cfg[k] && !(cfg.permGesture && activeNow());
  try {
    if (window.Notification && Notification.requestPermission) {
      const o = Notification.requestPermission;
      Notification.requestPermission = function (cb) {
        if (deny("permNotif")) {
          if (typeof cb === "function")
            try {
              cb("denied");
            } catch (_) {}
          return Promise.resolve("denied");
        }
        return o.apply(this, arguments);
      };
    }
    if (window.PushManager) {
      const o = PushManager.prototype.subscribe;
      PushManager.prototype.subscribe = function () {
        return deny("permNotif")
          ? Promise.reject(
              new DOMException("Permission denied", "NotAllowedError"),
            )
          : o.apply(this, arguments);
      };
    }
    if (window.Geolocation) {
      const err = {
        code: 1,
        message: "User denied Geolocation",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      };
      for (const m of ["getCurrentPosition", "watchPosition"]) {
        const o = Geolocation.prototype[m];
        Geolocation.prototype[m] = function (ok, bad) {
          if (deny("permGeo")) {
            if (typeof bad === "function")
              setTimeout(() => {
                try {
                  bad(err);
                } catch (_) {}
              }, 0);
            return 0;
          }
          return o.apply(this, arguments);
        };
      }
    }
    if (window.MediaDevices) {
      const o = MediaDevices.prototype.getUserMedia;
      MediaDevices.prototype.getUserMedia = function () {
        return deny("permMedia")
          ? Promise.reject(
              new DOMException("Permission denied", "NotAllowedError"),
            )
          : o.apply(this, arguments);
      };
    }
  } catch (_) {}

  // ---- Công cụ dev: ghi console + fetch/XHR, chạy JavaScript trong trang (chỉ bật khi mở bảng dev hoặc bật 'ghi từ lúc tải trang') ----
  const DEV = { hooked: false, live: false, con: [], net: [], id: 0 };
  const dsend = (o) => {
    try {
      document.dispatchEvent(
        new CustomEvent("__wo_dres", { detail: JSON.stringify(o) }),
      );
    } catch (_) {}
  };
  function ser(v, d) {
    d = d || 0;
    try {
      if (v === null) return "null";
      if (v === undefined) return "undefined";
      const ty = typeof v;
      if (ty === "string")
        return d
          ? JSON.stringify(v.length > 200 ? v.slice(0, 200) + "…" : v)
          : v;
      if (ty === "number" || ty === "boolean" || ty === "bigint")
        return String(v);
      if (ty === "symbol") return v.toString();
      if (ty === "function") return "ƒ " + (v.name || "") + "()";
      if (v instanceof Error)
        return String(v.stack || v.name + ": " + v.message)
          .split("\n")
          .slice(0, 5)
          .join("\n");
      if (v instanceof Element)
        return (
          "<" +
          v.tagName.toLowerCase() +
          (v.id ? "#" + v.id : "") +
          (typeof v.className === "string" && v.className.trim()
            ? "." + v.className.trim().split(/\s+/).slice(0, 3).join(".")
            : "") +
          ">"
        );
      if (v instanceof Node) return "#" + v.nodeName;
      if (d > 2) return Array.isArray(v) ? "[…]" : "{…}";
      if (Array.isArray(v))
        return (
          "[" +
          v
            .slice(0, 20)
            .map((x) => ser(x, d + 1))
            .join(", ") +
          (v.length > 20 ? ", …+" + (v.length - 20) : "") +
          "]"
        );
      const ks = Object.keys(v),
        nm =
          v.constructor && v.constructor.name && v.constructor.name !== "Object"
            ? v.constructor.name + " "
            : "";
      return (
        nm +
        "{" +
        ks
          .slice(0, 20)
          .map((k) => k + ": " + ser(v[k], d + 1))
          .join(", ") +
        (ks.length > 20 ? ", …+" + (ks.length - 20) : "") +
        "}"
      );
    } catch (_) {
      return "[object]";
    }
  }
  const fmtArgs = (a) => {
    let s = a.slice();
    const out = [];
    if (typeof s[0] === "string" && /%[sdifoOc]/.test(s[0])) {
      let i = 1;
      out.push(
        s[0].replace(/%([sdifoOc%])/g, (m, c) => {
          if (c === "%") return "%";
          if (i >= s.length) return m;
          const v = s[i++];
          return c === "c"
            ? ""
            : c === "d" || c === "i"
              ? String(parseInt(v))
              : c === "f"
                ? String(parseFloat(v))
                : ser(v, c === "s" ? 0 : 1);
        }),
      );
      s = s.slice(i);
    }
    for (const x of s) out.push(ser(x, out.length ? 1 : 0));
    return out.map((x) => (x.length > 2500 ? x.slice(0, 2500) + "…" : x));
  };
  const conPush = (e) => {
    e.t = Date.now();
    DEV.con.push(e);
    if (DEV.con.length > 600) DEV.con.shift();
    if (DEV.live) dsend({ type: "con", e });
  };
  const netPush = (r) => {
    DEV.net.push(r);
    if (DEV.net.length > 400) DEV.net.shift();
    if (DEV.live) dsend({ type: "net", r });
  };
  const netUpd = (r) => {
    if (DEV.live) dsend({ type: "net", r });
  };
  const hdrStr = (h) => {
    try {
      const o = {};
      if (h && typeof h.forEach === "function")
        h.forEach((v, k) => {
          o[k] = v;
        });
      else if (Array.isArray(h))
        h.forEach((p) => {
          o[p[0]] = p[1];
        });
      else if (h) Object.assign(o, h);
      return o;
    } catch (_) {
      return {};
    }
  };
  const bodyPrev = (b) => {
    try {
      if (b == null) return "";
      if (typeof b === "string") return b.slice(0, 3000);
      if (b instanceof URLSearchParams) return b.toString().slice(0, 3000);
      if (b instanceof FormData) return "[FormData]";
      if (b instanceof Blob) return "[Blob " + b.size + "]";
      if (b instanceof ArrayBuffer) return "[ArrayBuffer " + b.byteLength + "]";
      return "[" + Object.prototype.toString.call(b) + "]";
    } catch (_) {
      return "";
    }
  };
  function hookDev() {
    if (DEV.hooked) return;
    DEV.hooked = true;
    try {
      for (const m of ["log", "info", "warn", "error", "debug"]) {
        const o = console[m];
        console[m] = function () {
          try {
            const a = Array.prototype.slice.call(arguments);
            conPush({
              k: m,
              a: fmtArgs(a),
              s:
                m === "error" || m === "warn"
                  ? String(new Error().stack || "")
                      .split("\n")
                      .slice(2, 5)
                      .join("\n")
                  : "",
            });
          } catch (_) {}
          return o.apply(this, arguments);
        };
      }
      const oc = console.clear;
      console.clear = function () {
        DEV.con.length = 0;
        if (DEV.live) dsend({ type: "clear" });
        return oc.apply(this, arguments);
      };
      addEventListener(
        "error",
        (e) => {
          if (
            e.target &&
            e.target !== window &&
            (e.target.src || e.target.href)
          )
            conPush({
              k: "error",
              a: [
                "Failed to load <" +
                  e.target.tagName.toLowerCase() +
                  "> " +
                  (e.target.src || e.target.href),
              ],
              s: "",
            });
          else
            conPush({
              k: "error",
              a: [String(e.message || "Error")],
              s:
                (e.filename || "") +
                (e.lineno ? ":" + e.lineno + ":" + e.colno : ""),
            });
        },
        true,
      );
      addEventListener("unhandledrejection", (e) => {
        conPush({
          k: "error",
          a: ["Uncaught (in promise) " + ser(e.reason, 0)],
          s: "",
        });
      });
    } catch (_) {}
    try {
      const of = window.fetch;
      if (of)
        window.fetch = function (input, init) {
          const rec = {
            id: ++DEV.id,
            kind: "fetch",
            method: String(
              (init && init.method) || (input && input.method) || "GET",
            ).toUpperCase(),
            url: String((input && input.url) || input),
            t0: performance.now(),
            t1: 0,
            reqHeaders: hdrStr(
              (init && init.headers) || (input && input.headers),
            ),
            body: bodyPrev(init && init.body),
          };
          netPush(rec);
          let p;
          try {
            p = of.apply(this, arguments);
          } catch (err) {
            rec.error = String(err);
            netUpd(rec);
            throw err;
          }
          return p.then(
            (res) => {
              rec.status = res.status;
              rec.statusText = res.statusText;
              rec.url = res.url || rec.url;
              rec.t1 = performance.now();
              rec.resHeaders = hdrStr(res.headers);
              rec.ctype = res.headers.get("content-type") || "";
              netUpd(rec);
              const len = parseInt(res.headers.get("content-length") || "0");
              if (
                /json|text|xml|javascript|html|css/i.test(rec.ctype) &&
                !/stream/i.test(rec.ctype) &&
                len < 400000
              )
                res
                  .clone()
                  .text()
                  .then((tx) => {
                    rec.size = tx.length;
                    rec.preview = tx.slice(0, 4000);
                    netUpd(rec);
                  })
                  .catch(() => {});
              return res;
            },
            (err) => {
              rec.error = String(err);
              rec.t1 = performance.now();
              netUpd(rec);
              throw err;
            },
          );
        };
    } catch (_) {}
    try {
      const X = XMLHttpRequest.prototype,
        oo = X.open,
        os = X.send,
        oh = X.setRequestHeader;
      X.open = function (m, u) {
        this.__oni = {
          id: ++DEV.id,
          kind: "xhr",
          method: String(m || "GET").toUpperCase(),
          url: String(u),
          t0: 0,
          t1: 0,
          reqHeaders: {},
          body: "",
        };
        return oo.apply(this, arguments);
      };
      X.setRequestHeader = function (k, v) {
        try {
          if (this.__oni) this.__oni.reqHeaders[k] = v;
        } catch (_) {}
        return oh.apply(this, arguments);
      };
      X.send = function (b) {
        const r = this.__oni;
        if (r) {
          r.t0 = performance.now();
          r.body = bodyPrev(b);
          netPush(r);
          this.addEventListener("loadend", () => {
            r.t1 = performance.now();
            r.status = this.status;
            r.statusText = this.statusText;
            r.url = this.responseURL || r.url;
            const hs = {};
            (this.getAllResponseHeaders() || "")
              .trim()
              .split(/[\r\n]+/)
              .forEach((l) => {
                const i = l.indexOf(":");
                if (i > 0)
                  hs[l.slice(0, i).trim().toLowerCase()] = l
                    .slice(i + 1)
                    .trim();
              });
            r.resHeaders = hs;
            r.ctype = hs["content-type"] || "";
            if (!this.status && !this.statusText) r.error = "network error";
            try {
              if (this.responseType === "" || this.responseType === "text") {
                r.size = (this.responseText || "").length;
                r.preview = (this.responseText || "").slice(0, 4000);
              } else if (this.responseType === "json")
                r.preview = JSON.stringify(this.response).slice(0, 4000);
            } catch (_) {}
            netUpd(r);
          });
        }
        return os.apply(this, arguments);
      };
    } catch (_) {}
  }
  document.addEventListener("__wo_dreq", (e) => {
    let m;
    try {
      m = JSON.parse(e.detail);
    } catch (_) {
      return;
    }
    if (m.op === "start") {
      hookDev();
      DEV.live = true;
      dsend({ type: "sync", con: DEV.con, net: DEV.net, hooked: true });
    } else if (m.op === "stop") DEV.live = false;
    else if (m.op === "complete") {
      // gợi ý tự hoàn thành: liệt kê thuộc tính (không gọi getter, không gọi hàm)
      let items = [];
      try {
        const b = String(m.base || "");
        let o;
        if (!b) o = window;
        else {
          if (!/^[\w$.\[\]'"\s]+$/.test(b)) throw 0;
          o = new Function("$0", "$", "$$", "__c", "return eval(__c)")(
            document.querySelector("[data-onipat-sel]"),
            (q) => document.querySelector(q),
            (q) => Array.from(document.querySelectorAll(q)),
            b,
          );
        }
        if (o == null) throw 0;
        if (typeof o !== "object" && typeof o !== "function") o = Object(o);
        const seen = new Map();
        for (let i = 0; o && i < 8; i++, o = Object.getPrototypeOf(o))
          for (const n of Object.getOwnPropertyNames(o)) {
            if (seen.has(n) || !/^[A-Za-z_$][\w$]*$/.test(n)) continue;
            let ty = "p";
            try {
              const d = Object.getOwnPropertyDescriptor(o, n);
              if (d && "value" in d)
                ty =
                  typeof d.value === "function"
                    ? "f"
                    : d.value && typeof d.value === "object"
                      ? "o"
                      : "p";
            } catch (_) {}
            seen.set(n, ty);
          }
        if (!b) for (const n of ["$0", "$", "$$"]) seen.set(n, "k");
        const p = String(m.prefix || ""),
          pl = p.toLowerCase();
        items = Array.from(seen)
          .filter(([n]) => !pl || n.toLowerCase().startsWith(pl))
          .sort(
            (a, c) =>
              c[0].startsWith(p) - a[0].startsWith(p) || (a[0] < c[0] ? -1 : 1),
          )
          .slice(0, 40)
          .map(([n, ty]) => ({ n, t: ty }));
      } catch (_) {}
      dsend({ type: "compl", id: m.id, items });
    } else if (m.op === "eval") {
      hookDev();
      DEV.live = true;
      let res,
        err = null;
      try {
        const sel = document.querySelector("[data-onipat-sel]");
        const f = new Function("$0", "$", "$$", "__c", "return eval(__c)");
        res = f(
          sel,
          (q) => document.querySelector(q),
          (q) => Array.from(document.querySelectorAll(q)),
          String(m.code),
        );
        if (res && typeof res.then === "function") {
          res.then(
            (v) => dsend({ type: "evalres", id: m.id, ok: true, v: ser(v, 1) }),
            (er) =>
              dsend({ type: "evalres", id: m.id, ok: false, v: ser(er, 0) }),
          );
          return;
        }
      } catch (er) {
        err = er;
      }
      dsend({
        type: "evalres",
        id: m.id,
        ok: !err,
        v: err ? ser(err, 0) : ser(res, 1),
      });
    }
  });

  // ---- Google One Tap qua FedCM: chặn lời nhắc tự bật (không có thao tác người dùng); bấm nút đăng nhập vẫn chạy ----
  try {
    const CC = window.CredentialsContainer && CredentialsContainer.prototype;
    if (CC && CC.get) {
      const og = CC.get;
      CC.get = function (o) {
        if (
          cfg.on &&
          cfg.oneTap &&
          o &&
          o.identity &&
          !(navigator.userActivation && navigator.userActivation.isActive)
        )
          return Promise.reject(
            new DOMException("The request is not allowed", "NotAllowedError"),
          );
        return og.apply(this, arguments);
      };
    }
  } catch (_) {}
  document.addEventListener("__wo", (e) => {
    try {
      Object.assign(cfg, JSON.parse(e.detail));
    } catch (_) {}
    if (cfg.devCapture) hookDev();
  });

  // ---- Canvas ẩn: bỏ qua lệnh vẽ ----
  const st = new WeakMap(),
    off = new WeakMap();
  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (es) => {
            for (const e of es) off.set(e.target, !e.isIntersecting);
          },
          { rootMargin: "150px" },
        )
      : null;
  function hidden(c) {
    if (!c || !c.isConnected) return false;
    const n = performance.now();
    const s = st.get(c);
    if (s && n - s.t < 250) return s.h;
    let h = false;
    try {
      if (
        c.checkVisibility &&
        !c.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      )
        h = true;
      else if (c.clientWidth === 0 || c.clientHeight === 0) h = true;
      else if (cfg.offscreen && off.get(c) === true) h = true;
    } catch (_) {}
    st.set(c, { t: n, h });
    return h;
  }
  function wrap(proto, names) {
    if (!proto) return;
    for (const n of names) {
      const o = proto[n];
      if (typeof o !== "function") continue;
      proto[n] = function () {
        if (cfg.on && cfg.hideCanvas && hidden(this.canvas)) return;
        return o.apply(this, arguments);
      };
    }
  }
  wrap(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, [
    "fill",
    "stroke",
    "fillRect",
    "strokeRect",
    "fillText",
    "strokeText",
    "drawImage",
    "putImageData",
  ]);
  const GL = [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "drawRangeElements",
  ];
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype, GL);
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, GL);

  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (
      cfg.on &&
      cfg.glLow &&
      typeof type === "string" &&
      type.indexOf("webgl") === 0
    )
      attrs = Object.assign({}, attrs, {
        antialias: false,
        powerPreference: "low-power",
      });
    if (
      cfg.on &&
      type === "2d" &&
      cfg.opaqueHosts &&
      !(attrs && attrs.alpha !== undefined) &&
      cfg.opaqueHosts
        .toLowerCase()
        .split(/[\s,;]+/)
        .map((x) =>
          x
            .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
            .replace(/^\*\.?/, "")
            .replace(/[\/:?#].*$/, "")
            .replace(/^\./, ""),
        )
        .some(
          (h) =>
            h &&
            (location.hostname === h || location.hostname.endsWith("." + h)),
        )
    )
      attrs = Object.assign({}, attrs, { alpha: false });
    const ctx = gc.call(this, type, attrs);
    if (ctx && io) {
      try {
        io.observe(this);
      } catch (_) {}
    }
    return ctx;
  };

  // ---- Giới hạn devicePixelRatio (giảm pixel canvas/GPU) ----
  const rd =
    Object.getOwnPropertyDescriptor(window, "devicePixelRatio") ||
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(window),
      "devicePixelRatio",
    );
  if (rd && rd.get) {
    const g = rd.get;
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      enumerable: true,
      get() {
        const r = g.call(window);
        return cfg.on && cfg.dpr > 0 ? Math.min(r, cfg.dpr) : r;
      },
    });
  }

  // ---- Giới hạn FPS của requestAnimationFrame ----
  const raf = window.requestAnimationFrame,
    caf = window.cancelAnimationFrame;
  let seq = 1e9,
    ft = -1,
    run = true,
    last = 0;
  const live = new Map();
  const isYTh = /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname);
  let lastIn = performance.now(),
    vt = 0,
    vp = false;
  for (const ev of [
    "pointermove",
    "pointerdown",
    "keydown",
    "wheel",
    "touchstart",
  ])
    window.addEventListener(
      ev,
      () => {
        lastIn = performance.now();
      },
      { capture: true, passive: true },
    );
  const videoPlaying = () => {
    const n = performance.now();
    if (n - vt > 1000) {
      vt = n;
      vp = false;
      for (const v of document.querySelectorAll("video,audio"))
        if (!v.paused && !v.ended && v.readyState > 2) {
          vp = true;
          break;
        }
      if (
        !vp &&
        navigator.mediaSession &&
        navigator.mediaSession.playbackState === "playing"
      )
        vp = true;
    }
    return vp;
  };
  const effFps = () => {
    let f = cfg.fps;
    if (
      cfg.idleFps > 0 &&
      !isYTh &&
      (performance.now() - lastIn > 3000 || !document.hasFocus()) &&
      !videoPlaying()
    )
      f = f > 0 ? Math.min(f, cfg.idleFps) : cfg.idleFps;
    return f;
  };
  const gate = (t) => {
    if (t !== ft) {
      ft = t;
      const f = effFps();
      run = f <= 0 || t - last >= 1000 / f - 3;
      if (run) last = t;
    }
    return run;
  };
  window.requestAnimationFrame = function (cb) {
    if (!(cfg.on && effFps() > 0)) return raf.call(window, cb);
    const id = ++seq;
    const w = (t) => {
      if (gate(t)) {
        live.delete(id);
        cb(t);
      } else live.set(id, raf.call(window, w));
    };
    live.set(id, raf.call(window, w));
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    const r = live.get(id);
    if (r !== undefined) {
      caf.call(window, r);
      live.delete(id);
    } else caf.call(window, id);
  };

  // ---- YouTube: ép H.264 (chặn VP8/VP9/AV1) ----
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname)) {
    const bad = /vp0?[89]|av0?1|opus|audio\/webm/i;
    const blk = (t) =>
      cfg.on && cfg.ytH264 && typeof t === "string" && bad.test(t);
    if (window.MediaSource) {
      const o = MediaSource.isTypeSupported.bind(MediaSource);
      MediaSource.isTypeSupported = (t) => (blk(t) ? false : o(t));
    }
    const cp = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (t) {
      return blk(t) ? "" : cp.call(this, t);
    };
    if (navigator.mediaCapabilities) {
      const di = navigator.mediaCapabilities.decodingInfo.bind(
        navigator.mediaCapabilities,
      );
      navigator.mediaCapabilities.decodingInfo = (c) =>
        c && c.video && blk(c.video.contentType)
          ? Promise.resolve({
              supported: false,
              smooth: false,
              powerEfficient: false,
            })
          : di(c);
    }
  }

  // ---- Canvas fingerprint: nhiễu nhẹ khi đọc lại canvas có vẽ chữ ----
  const C2 = CanvasRenderingContext2D.prototype,
    CV = HTMLCanvasElement.prototype;
  const txt = new WeakSet();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] | 1;
  for (const n of ["fillText", "strokeText"]) {
    const o = C2[n];
    C2[n] = function () {
      try {
        txt.add(this.canvas);
      } catch (_) {}
      return o.apply(this, arguments);
    };
  }
  const oGID = C2.getImageData,
    oTD = CV.toDataURL,
    oTB = CV.toBlob;
  const need = (c) =>
    cfg.on &&
    cfg.canvasNoise &&
    c &&
    txt.has(c) &&
    c.width > 0 &&
    c.height > 0 &&
    c.width * c.height <= 250000;
  function addNoise(d) {
    const a = d.data;
    let s = seed;
    for (let i = 0; i < a.length; i += 4) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      if ((s & 63) === 0 && a[i + 3] > 0) a[i + ((s >>> 8) % 3)] ^= 1;
    }
    return d;
  }
  function copyOf(c) {
    const t = document.createElement("canvas");
    t.width = c.width;
    t.height = c.height;
    const x = gc.call(t, "2d");
    x.drawImage(c, 0, 0);
    const d = oGID.call(x, 0, 0, t.width, t.height);
    addNoise(d);
    x.putImageData(d, 0, 0);
    return t;
  }
  C2.getImageData = function () {
    const d = oGID.apply(this, arguments);
    return need(this.canvas) ? addNoise(d) : d;
  };
  CV.toDataURL = function () {
    return oTD.apply(need(this) ? copyOf(this) : this, arguments);
  };
  CV.toBlob = function () {
    return oTB.apply(need(this) ? copyOf(this) : this, arguments);
  };

  // ---- WebRTC: chặn tạo kết nối khi chọn "tắt hẳn" ----
  for (const k of [
    "RTCPeerConnection",
    "webkitRTCPeerConnection",
    "mozRTCPeerConnection",
  ]) {
    const O = window[k];
    if (!O) continue;
    window[k] = new Proxy(O, {
      construct(t, a, nt) {
        if (cfg.on && cfg.webrtc === "kill")
          throw new DOMException("WebRTC disabled", "NotSupportedError");
        rtcActive = true;
        return Reflect.construct(t, a, nt);
      },
    });
  }

  // ---- WebSocket: gộp message theo lô để giảm số lần render ----
  if (window.WebSocket) {
    const mine = new WeakSet();
    window.WebSocket = new Proxy(WebSocket, {
      construct(t, a, nt) {
        const ws = Reflect.construct(t, a, nt);
        let q = [],
          timer = 0;
        const flush = () => {
          clearTimeout(timer);
          timer = 0;
          const b = q;
          q = [];
          for (const e of b) {
            const ne = new MessageEvent("message", {
              data: e.data,
              origin: e.origin,
              lastEventId: e.lastEventId,
            });
            mine.add(ne);
            ws.dispatchEvent(ne);
          }
        };
        ws.addEventListener(
          "message",
          (e) => {
            if (mine.has(e)) return;
            if (!(cfg.on && cfg.wsBatch > 0)) {
              if (q.length) flush();
              return;
            }
            e.stopImmediatePropagation();
            q.push(e);
            if (!timer) timer = setTimeout(flush, cfg.wsBatch);
          },
          true,
        );
        ws.addEventListener("close", flush, true);
        return ws;
      },
    });
  }

  // ---- Canvas chữ (Google Docs...): cache measureText ----
  const mc = new Map();
  function patchMT(proto) {
    if (!proto || !proto.measureText) return;
    const o = proto.measureText;
    proto.measureText = function (t) {
      if (!(cfg.on && cfg.textCache) || arguments.length === 0)
        return o.apply(this, arguments);
      const k =
        this.font +
        "|" +
        this.textAlign +
        "|" +
        this.textBaseline +
        "|" +
        this.direction +
        "|" +
        (this.letterSpacing || "") +
        "|" +
        (this.wordSpacing || "") +
        "|" +
        (this.fontKerning || "") +
        "|" +
        (this.textRendering || "") +
        "|" +
        (this.fontStretch || "") +
        "|" +
        (this.fontVariantCaps || "") +
        "|" +
        t;
      let r = mc.get(k);
      if (r) return r;
      r = o.apply(this, arguments);
      if (mc.size > 6000) mc.clear();
      mc.set(k, r);
      return r;
    };
  }
  patchMT(CanvasRenderingContext2D.prototype);
  patchMT(
    window.OffscreenCanvasRenderingContext2D &&
      OffscreenCanvasRenderingContext2D.prototype,
  );
  try {
    document.fonts.addEventListener("loadingdone", () => mc.clear());
  } catch (_) {}

  // ---- document.referrer: giấu nguồn truy cập khi khác site ----
  const SLD = /^(co|com|org|net|gov|edu|ac|or|ne|go)$/;
  const site = (h) => {
    const p = h.split(".");
    if (p.length <= 2 || /^\d+\.\d+\.\d+\.\d+$/.test(h)) return h;
    const l = p.length;
    return SLD.test(p[l - 2]) && p[l - 1].length === 2
      ? p.slice(-3).join(".")
      : p.slice(-2).join(".");
  };
  const rf = Object.getOwnPropertyDescriptor(Document.prototype, "referrer");
  if (rf && rf.get) {
    Object.defineProperty(Document.prototype, "referrer", {
      configurable: true,
      enumerable: true,
      get() {
        const r = rf.get.call(this);
        if (!r || !cfg.on || cfg.referer === "off") return r;
        try {
          if (cfg.referer === "all") return "";
          return site(new URL(r).hostname) !== site(location.hostname) ? "" : r;
        } catch (_) {
          return r;
        }
      },
    });
  }

  // ---- Listener cuộn/chạm mặc định passive (giảm lag scroll) ----
  const PAS = new Set(["wheel", "mousewheel", "touchstart", "touchmove"]);
  const oAEL = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, l, o) {
    if (cfg.on && cfg.passive && PAS.has(t)) {
      if (o === undefined || typeof o === "boolean")
        o = { capture: !!o, passive: true };
      else if (o && typeof o === "object" && o.passive === undefined)
        o = Object.assign({}, o, { passive: true });
    }
    return oAEL.call(this, t, l, o);
  };

  // ---- Giả danh sách font đã cài ----
  const DEF_ALLOW =
    "Arial,Helvetica,Times New Roman,Times,Courier New,Courier,Verdana,Georgia,Tahoma,Trebuchet MS,Segoe UI,Calibri,Cambria,Consolas,Impact,Comic Sans MS,Lucida Console,Palatino Linotype,Roboto,Liberation Sans,Liberation Serif,Liberation Mono,DejaVu Sans,DejaVu Serif,DejaVu Sans Mono,Noto Sans,Noto Serif,Menlo,Monaco,SF Pro,San Francisco,Apple Color Emoji,Segoe UI Emoji,Segoe UI Symbol,Noto Color Emoji";
  cfg.fontSpoof = true;
  cfg.fontAllow = DEF_ALLOW;
  // FONT-LOGIC-START
  const GEN =
    /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|emoji|math|fangsong|inherit|initial|unset|revert|revert-layer)$/i;
  const unq = (n) =>
    n
      .trim()
      .replace(/^["']|["']$/g, "")
      .toLowerCase();
  let allow = new Set(),
    allowSrc = null;
  const getAllow = () => {
    if (allowSrc !== cfg.fontAllow) {
      allowSrc = cfg.fontAllow;
      allow = new Set(String(allowSrc).split(",").map(unq).filter(Boolean));
    }
    return allow;
  };
  const ffNames = new Set();
  let wset = new Set(),
    wsize = -1;
  const web = () => {
    try {
      const fs = document.fonts;
      if (fs.size !== wsize) {
        wsize = fs.size;
        wset = new Set();
        for (const f of fs) wset.add(unq(f.family));
      }
    } catch (_) {}
    return wset;
  };
  const okFam = (p) => {
    const n = unq(p);
    return (
      !n || GEN.test(n) || getAllow().has(n) || web().has(n) || ffNames.has(n)
    );
  };
  function cleanList(s) {
    const parts = s.split(/,(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/);
    const keep = parts.filter(okFam);
    if (keep.length === parts.length) return s;
    return keep.length ? keep.join(",") : "serif";
  }
  const cleanVal = (v) => {
    const m = /^(.*?)(\s*!important\s*)?$/is.exec(v),
      c = cleanList(m[1]);
    return c === m[1] ? v : c + (m[2] || "");
  };
  const FS =
    /^(.*?\b(?:\d*\.?\d+(?:px|pt|em|rem|%|ex|ch|vw|vh|vmin|vmax|cm|mm|in|pc|Q)|xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|larger|smaller)(?:\/\S+)?)\s+(.+)$/i;
  function cleanFont(f) {
    const m = FS.exec(f);
    if (!m) return f;
    const c = cleanList(m[2]);
    return c === m[2] ? f : m[1] + " " + c;
  }
  const fixCss = (s) =>
    s
      .replace(/(font-family\s*:\s*)([^;]+)/gi, (m, a, v) => a + cleanVal(v))
      .replace(
        /((?:^|;)\s*font\s*:\s*)([^;]+)/gi,
        (m, a, v) => a + cleanFont(v),
      );
  // FONT-LOGIC-END
  const fon = () => cfg.on && cfg.fontSpoof;
  function patchSetter(proto, prop, fn) {
    for (let p = proto; p; p = Object.getPrototypeOf(p)) {
      const d = Object.getOwnPropertyDescriptor(p, prop);
      if (d && d.set) {
        Object.defineProperty(
          p,
          prop,
          Object.assign({}, d, {
            set(v) {
              d.set.call(this, fon() && typeof v === "string" ? fn(v) : v);
            },
          }),
        );
        return;
      }
    }
  }
  const sp = Object.getPrototypeOf(document.createElement("div").style);
  patchSetter(sp, "fontFamily", cleanVal);
  patchSetter(sp, "font", cleanFont);
  patchSetter(sp, "cssText", fixCss);
  const oSP = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (n, v, pr) {
    if (fon() && typeof v === "string" && typeof n === "string") {
      const k = n.toLowerCase();
      if (k === "font-family") v = cleanVal(v);
      else if (k === "font") v = cleanFont(v);
    }
    return oSP.call(this, n, v, pr);
  };
  const oSA = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) {
    if (fon() && typeof v === "string" && String(n).toLowerCase() === "style")
      v = fixCss(v);
    return oSA.call(this, n, v);
  };
  patchSetter(CanvasRenderingContext2D.prototype, "font", cleanFont);
  if (window.OffscreenCanvasRenderingContext2D)
    patchSetter(OffscreenCanvasRenderingContext2D.prototype, "font", cleanFont);
  if (window.FontFace) {
    window.FontFace = new Proxy(FontFace, {
      construct(t, a, nt) {
        if (typeof a[0] === "string") ffNames.add(unq(a[0]));
        if (fon() && typeof a[1] === "string")
          a[1] = a[1].replace(
            /local\(\s*(["']?)([^)"']+)\1\s*\)/gi,
            (m, q, n) => (okFam(n) ? m : 'local("__wo_none__")'),
          );
        return Reflect.construct(t, a, nt);
      },
    });
  }

  // ---- Timer: kẹp interval quá dày, giãn interval khi tab ẩn ----
  const oSI = window.setInterval,
    oCI = window.clearInterval,
    oCT = window.clearTimeout;
  const ivs = new Map();
  let iseq = 2e9;
  const effD = (d) => {
    d = +d || 0;
    if (cfg.minTimer && d < 16) d = 16;
    if (
      cfg.bgTimers > 0 &&
      document.hidden &&
      d < cfg.bgTimers &&
      !(rtcActive || videoPlaying())
    )
      d = cfg.bgTimers;
    return d;
  };
  window.setInterval = function (fn, d) {
    if (
      !(cfg.on && (cfg.minTimer || cfg.bgTimers > 0)) ||
      typeof fn !== "function"
    )
      return oSI.apply(window, arguments);
    const a = Array.prototype.slice.call(arguments, 2),
      id = ++iseq;
    ivs.set(id, { fn, d, a, r: oSI.call(window, fn, effD(d), ...a) });
    return id;
  };
  const clr = (o) =>
    function (id) {
      const r = ivs.get(id);
      if (r) {
        oCI.call(window, r.r);
        ivs.delete(id);
        return;
      }
      return o.apply(window, arguments);
    };
  window.clearInterval = clr(oCI);
  window.clearTimeout = clr(oCT);
  document.addEventListener("visibilitychange", () => {
    if (!cfg.on || !(cfg.bgTimers > 0)) return;
    for (const r of ivs.values()) {
      oCI.call(window, r.r);
      r.r = oSI.call(window, r.fn, effD(r.d), ...r.a);
    }
  });

  // ---- Tái chế trang sau N lần đổi route SPA (xoá heap bị rò) ----
  let navCount = 0;
  const canRecycle = () => {
    if (videoPlaying()) return false;
    const ae = document.activeElement;
    if (
      ae &&
      (ae.isContentEditable || /^(INPUT|TEXTAREA)$/.test(ae.tagName)) &&
      (ae.value || ae.textContent)
    )
      return false;
    for (const e of document.querySelectorAll(
      'textarea,[contenteditable=""],[contenteditable="true"]',
    ))
      if ((e.value || e.textContent || "").trim()) return false;
    return true;
  };
  const oPS = History.prototype.pushState;
  History.prototype.pushState = function (s, t, u) {
    if (
      cfg.on &&
      cfg.recycle > 0 &&
      window === window.top &&
      u != null &&
      !isYTh &&
      ++navCount >= cfg.recycle &&
      canRecycle()
    ) {
      try {
        const nu = new URL(u, location.href).href;
        if (nu !== location.href) {
          location.assign(nu);
          return;
        }
      } catch (_) {}
    }
    return oPS.apply(this, arguments);
  };

  // ---- Tắt console của trang (đỡ tốn CPU/RAM khi trang log nhiều) ----
  for (const k of [
    "log",
    "info",
    "debug",
    "trace",
    "dir",
    "dirxml",
    "table",
    "group",
    "groupCollapsed",
    "groupEnd",
    "time",
    "timeEnd",
    "timeLog",
    "count",
    "countReset",
  ]) {
    const o = console[k];
    if (typeof o !== "function") continue;
    console[k] = function () {
      if (cfg.on && cfg.muteConsole) return;
      return o.apply(this, arguments);
    };
  }

  // ---- Giấu Dark Reader khỏi script của trang ----
  const gd = (proto, prop) => {
    for (let p = proto; p; p = Object.getPrototypeOf(p)) {
      const d = Object.getOwnPropertyDescriptor(p, prop);
      if (d) return d;
    }
  };
  const EP = Element.prototype,
    DP = Document.prototype;
  const oGA = EP.getAttribute,
    oHA = EP.hasAttribute,
    oGAN = EP.getAttributeNames;
  const oQSA = {
    el: EP.querySelectorAll,
    doc: DP.querySelectorAll,
    fr: DocumentFragment.prototype.querySelectorAll,
  };
  const oQS = { el: EP.querySelector, doc: DP.querySelector };
  const DRN = /^data-dark-?reader/i,
    DRS = /dark-?reader/i,
    FILT = /\b(style|meta|link|head|html)\b|:root/i;
  let drT = 0,
    drV = false;
  const drActive = () => {
    if (!(cfg.on && cfg.hideDR)) return false;
    const n = performance.now();
    if (n - drT > 300) {
      drT = n;
      const r = document.documentElement;
      drV =
        !!r &&
        (oHA.call(r, "data-darkreader-scheme") ||
          oHA.call(r, "data-darkreader-mode"));
    }
    return drV;
  };
  const isDR = (n) => {
    try {
      if (!n || n.nodeType !== 1) return false;
      const c = oGA.call(n, "class");
      if (c && c.indexOf("darkreader") > -1) return true;
      return n.tagName === "META" && oGA.call(n, "name") === "darkreader";
    } catch (_) {
      return false;
    }
  };
  const asList = (a) => {
    a.item = (i) => a[i] || null;
    return a;
  };
  EP.getAttribute = function (n) {
    if (
      typeof n === "string" &&
      (n.charCodeAt(0) | 32) === 100 &&
      DRN.test(n) &&
      drActive()
    )
      return null;
    return oGA.apply(this, arguments);
  };
  EP.hasAttribute = function (n) {
    if (
      typeof n === "string" &&
      (n.charCodeAt(0) | 32) === 100 &&
      DRN.test(n) &&
      drActive()
    )
      return false;
    return oHA.apply(this, arguments);
  };
  EP.getAttributeNames = function () {
    const r = oGAN.apply(this, arguments);
    return drActive() ? r.filter((n) => !DRN.test(n)) : r;
  };
  for (const [k, proto] of [
    ["el", EP],
    ["doc", DP],
    ["fr", DocumentFragment.prototype],
  ]) {
    const qa = oQSA[k];
    proto.querySelectorAll = function (s) {
      if (typeof s === "string" && drActive()) {
        if (DRS.test(s))
          return oQSA.fr.call(document.createDocumentFragment(), "x");
        const r = qa.apply(this, arguments);
        if (r.length && FILT.test(s)) {
          const a = Array.prototype.filter.call(r, (n) => !isDR(n));
          if (a.length !== r.length) return asList(a);
        }
        return r;
      }
      return qa.apply(this, arguments);
    };
    if (oQS[k]) {
      const q1 = oQS[k];
      proto.querySelector = function (s) {
        if (typeof s === "string" && drActive()) {
          if (DRS.test(s)) return null;
          const r = q1.apply(this, arguments);
          if (r && FILT.test(s) && isDR(r)) {
            for (const n of qa.apply(this, arguments)) if (!isDR(n)) return n;
            return null;
          }
          return r;
        }
        return q1.apply(this, arguments);
      };
    }
  }
  const oGET = DP.getElementsByTagName;
  DP.getElementsByTagName = function (t) {
    const r = oGET.apply(this, arguments);
    return typeof t === "string" && /^(style|meta|link)$/i.test(t) && drActive()
      ? asList(Array.prototype.filter.call(r, (n) => !isDR(n)))
      : r;
  };
  const ssd = gd(DP, "styleSheets");
  if (ssd && ssd.get)
    Object.defineProperty(
      DP,
      "styleSheets",
      Object.assign({}, ssd, {
        get() {
          const l = ssd.get.call(this);
          return drActive()
            ? asList(
                Array.prototype.filter.call(
                  l,
                  (s) => !(s.ownerNode && isDR(s.ownerNode)),
                ),
              )
            : l;
        },
      }),
    );
  const dsd = gd(HTMLElement.prototype, "dataset");
  if (dsd && dsd.get)
    Object.defineProperty(
      HTMLElement.prototype,
      "dataset",
      Object.assign({}, dsd, {
        get() {
          const d = dsd.get.call(this);
          if (this !== document.documentElement || !drActive()) return d;
          const bad = (k) => typeof k === "string" && /^darkreader/i.test(k);
          return new Proxy(d, {
            get: (t, k) => (bad(k) ? undefined : Reflect.get(t, k)),
            has: (t, k) => (bad(k) ? false : Reflect.has(t, k)),
            ownKeys: (t) => Reflect.ownKeys(t).filter((k) => !bad(k)),
            getOwnPropertyDescriptor: (t, k) =>
              bad(k) ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
          });
        },
      }),
    );
  const oGPV = CSSStyleDeclaration.prototype.getPropertyValue;
  CSSStyleDeclaration.prototype.getPropertyValue = function (n) {
    if (
      typeof n === "string" &&
      n.charCodeAt(0) === 45 &&
      /^--dark-?reader/i.test(n) &&
      drActive()
    )
      return "";
    return oGPV.apply(this, arguments);
  };
  const keepRec = (r) => {
    if (r.type === "attributes")
      return !(r.attributeName && DRN.test(r.attributeName));
    if (r.type === "childList") {
      const t = r.target;
      if (
        t === document.head ||
        t === document.documentElement ||
        t === document.body
      ) {
        const ch = Array.prototype.concat.call(
          [],
          Array.from(r.addedNodes),
          Array.from(r.removedNodes),
        );
        if (ch.length && ch.every(isDR)) return false;
      }
    }
    return true;
  };
  window.MutationObserver = new Proxy(MutationObserver, {
    construct(t, a, nt) {
      const cb = a[0];
      if (typeof cb === "function")
        a[0] = function (recs, obs) {
          if (drActive()) {
            recs = recs.filter(keepRec);
            if (!recs.length) return;
          }
          return cb.call(this, recs, obs);
        };
      return Reflect.construct(t, a, nt);
    },
  });

  // ---- Âm thanh: bộ đệm lớn hơn để chịu được lúc CPU bận ----
  for (const k of ["AudioContext", "webkitAudioContext"]) {
    const O = window[k];
    if (!O) continue;
    window[k] = new Proxy(O, {
      construct(t, a, nt) {
        if (cfg.on && cfg.audioBuf) {
          const o = Object.assign({}, a[0]);
          if (o.latencyHint === undefined) o.latencyHint = "playback";
          a[0] = o;
        }
        return Reflect.construct(t, a, nt);
      },
    });
  }
  if (
    window.BaseAudioContext &&
    BaseAudioContext.prototype.createScriptProcessor
  ) {
    const csp = BaseAudioContext.prototype.createScriptProcessor;
    BaseAudioContext.prototype.createScriptProcessor = function (bs) {
      const a = Array.prototype.slice.call(arguments);
      if (cfg.on && cfg.audioBuf && bs > 0 && bs < 8192) a[0] = 8192;
      return csp.apply(this, a);
    };
  }

  // ---- YouTube: tự hạ chất lượng khi rớt khung hình liên tục ----
  if (isYTh) {
    const RANK = [
      "highres",
      "hd2880",
      "hd2160",
      "hd1440",
      "hd1080",
      "hd720",
      "large",
      "medium",
      "small",
      "tiny",
    ];
    let pd = 0,
      pt = 0,
      bad = 0,
      cool = 0;
    setInterval(() => {
      try {
        if (!(cfg.on && cfg.ytAdaptive) || document.hidden) return;
        const v = document.querySelector("video.html5-main-video"),
          p = document.getElementById("movie_player");
        if (
          !v ||
          !p ||
          v.paused ||
          !v.getVideoPlaybackQuality ||
          !p.getAvailableQualityLevels
        )
          return;
        const q = v.getVideoPlaybackQuality();
        const dd = q.droppedVideoFrames - pd,
          dt = q.totalVideoFrames - pt;
        pd = q.droppedVideoFrames;
        pt = q.totalVideoFrames;
        if (dt < 30) {
          bad = 0;
          return;
        }
        bad = dd / dt > 0.15 ? bad + 1 : 0;
        if (bad < 3 || Date.now() < cool) return;
        bad = 0;
        cool = Date.now() + 30000;
        const cur = p.getPlaybackQuality(),
          ci = RANK.indexOf(cur);
        if (ci < 0 || ci >= RANK.indexOf("large")) return; // không hạ dưới 480p
        const lv = p.getAvailableQualityLevels();
        const next = RANK.slice(ci + 1).find((x) => lv.indexOf(x) > -1);
        if (next) p.setPlaybackQualityRange(next, next);
      } catch (_) {}
    }, 2000);
  }

  // ---- Chặn đăng ký Service Worker (đỡ RAM/CPU nền) ----
  if (
    window.ServiceWorkerContainer &&
    ServiceWorkerContainer.prototype.register
  ) {
    const oR = ServiceWorkerContainer.prototype.register;
    ServiceWorkerContainer.prototype.register = function () {
      if (cfg.on && cfg.noSW)
        return Promise.reject(
          new DOMException(
            "Service worker registration is disabled",
            "SecurityError",
          ),
        );
      return oR.apply(this, arguments);
    };
  }

  // ---- Xoá biến CSS (custom property) khai báo nhưng không nơi nào dùng; hoàn lại ngay khi có thứ cần tới ----
  const VAR_RE = /var\(\s*(--[\w-]+)/g;
  const vGrave = new Map();
  let hasShadow = false,
    vDone = false;
  const oGPV3 = CSSStyleDeclaration.prototype.getPropertyValue,
    oSP3 = CSSStyleDeclaration.prototype.setProperty;
  function vRestore(n) {
    const a = vGrave.get(n);
    if (!a) return;
    vGrave.delete(n);
    for (const d of a) {
      try {
        oSP3.call(d.s, n, d.v, d.p);
      } catch (_) {}
    }
  }
  function vRestoreAll() {
    for (const n of Array.from(vGrave.keys())) vRestore(n);
  }
  function vCheck(t) {
    if (!vGrave.size || typeof t !== "string" || t.indexOf("var(") < 0) return;
    VAR_RE.lastIndex = 0;
    let m;
    while ((m = VAR_RE.exec(t))) if (vGrave.has(m[1])) vRestore(m[1]);
  }
  CSSStyleDeclaration.prototype.getPropertyValue = function (n) {
    // JS đọc biến -> hoàn lại trước khi trả
    if (vGrave.size && typeof n === "string" && vGrave.has(n)) vRestore(n);
    return oGPV3.apply(this, arguments);
  };
  const oSP4 = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (n, v) {
    if (vGrave.size && typeof v === "string") vCheck(v);
    return oSP4.apply(this, arguments);
  };
  for (const [P, k] of [
    [CSSStyleSheet.prototype, "insertRule"],
    [window.CSSGroupingRule && CSSGroupingRule.prototype, "insertRule"],
    [CSSStyleSheet.prototype, "replaceSync"],
    [CSSStyleSheet.prototype, "replace"],
  ]) {
    if (!P || !P[k]) continue;
    const o = P[k];
    P[k] = function (t) {
      if (vGrave.size) vCheck(t);
      return o.apply(this, arguments);
    };
  }
  const oAS = Element.prototype.attachShadow; // shadow DOM có thể dùng biến mà ta không quét được
  Element.prototype.attachShadow = function () {
    hasShadow = true;
    vRestoreAll();
    return oAS.apply(this, arguments);
  };
  const adsd = gd(DP, "adoptedStyleSheets");
  if (adsd && adsd.set)
    Object.defineProperty(
      DP,
      "adoptedStyleSheets",
      Object.assign({}, adsd, {
        set(v) {
          hasShadow = true;
          vRestoreAll();
          adsd.set.call(this, v);
        },
      }),
    );
  function vWatch() {
    new MutationObserver((ms) => {
      if (!vGrave.size) return;
      for (const m of ms) {
        if (m.type === "attributes") {
          vCheck(m.target.getAttribute("style"));
          continue;
        }
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.tagName === "LINK") {
            if (/stylesheet/i.test(n.rel || "")) vRestoreAll();
            continue;
          }
          if (n.tagName === "STYLE") {
            vCheck(n.textContent);
            continue;
          }
          vCheck(n.getAttribute("style"));
          for (const e of n.querySelectorAll('[style*="var("]'))
            vCheck(e.getAttribute("style"));
          for (const e of n.querySelectorAll("style,link[rel~=stylesheet]")) {
            if (e.tagName === "LINK") vRestoreAll();
            else vCheck(e.textContent);
          }
        }
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["style"],
    });
  }
  function scanAll(extra, handled) {
    const refs = new Set(extra || []),
      decls = [],
      unread = [];
    let total = 0,
      abort = false;
    const scan = (t) => {
      VAR_RE.lastIndex = 0;
      let m;
      while ((m = VAR_RE.exec(t))) refs.add(m[1]);
    };
    const walk = (rules) => {
      for (const r of rules) {
        if (abort) return;
        if (++total > 60000) {
          abort = true;
          return;
        }
        if (r.type === 3 && r.styleSheet) {
          try {
            walk(r.styleSheet.cssRules);
          } catch (_) {
            abort = true;
          }
          continue;
        } // @import
        if (r.style) {
          const st = r.style;
          scan(st.cssText);
          for (let i = 0; i < st.length; i++) {
            const p = st[i];
            if (/^--[\w-]+$/.test(p) && !/^--dark-?reader/i.test(p))
              decls.push([st, p]);
          }
          if (r.cssRules && r.cssRules.length) walk(r.cssRules);
        } else if (r.cssRules) walk(r.cssRules);
        else {
          if (r.name && /^--/.test(r.name)) refs.add(r.name);
          scan(r.cssText);
        }
      }
    };
    for (const sh of Array.from(document.styleSheets)) {
      const n = sh.ownerNode;
      if (
        n &&
        /darkreader/.test((n.getAttribute && n.getAttribute("class")) || "")
      )
        continue;
      let rules;
      try {
        rules = sh.cssRules;
      } catch (_) {
        // cross-origin: nhờ ext tải về quét tên biến
        if (!sh.href) {
          abort = true;
          break;
        }
        if (handled) {
          if (!handled.has(sh.href)) {
            abort = true;
            break;
          }
        } else unread.push(sh.href);
        continue;
      }
      walk(rules);
      if (abort) break;
    }
    if (!abort) {
      for (const e of document.querySelectorAll('[style*="var("]'))
        scan(e.getAttribute("style"));
      for (const t of document.querySelectorAll("template")) scan(t.innerHTML);
      for (const s of document.scripts)
        if (!s.src && s.textContent.length < 500000) scan(s.textContent);
    }
    return { refs, decls, unread, abort };
  }
  function vAsk(hrefs) {
    return new Promise((res) => {
      const h = (e) => {
        clearTimeout(t);
        document.removeEventListener("__wo_vres", h);
        try {
          res(JSON.parse(e.detail));
        } catch (_) {
          res({ ok: false });
        }
      };
      const t = setTimeout(() => {
        document.removeEventListener("__wo_vres", h);
        res({ ok: false });
      }, 8000);
      document.addEventListener("__wo_vres", h);
      document.dispatchEvent(
        new CustomEvent("__wo_vreq", {
          detail: JSON.stringify(hrefs.slice(0, 30)),
        }),
      );
    });
  }
  async function vPrune() {
    if (vDone || hasShadow || !(cfg.on && cfg.cssVarPrune)) return;
    vDone = true;
    if (document.adoptedStyleSheets && document.adoptedStyleSheets.length)
      return;
    let r = scanAll();
    if (r.abort) return;
    if (r.unread.length) {
      const res = await vAsk(r.unread);
      if (!res.ok || hasShadow) return;
      r = scanAll(res.refs, new Set(r.unread)); // quét lại vì DOM có thể đã đổi trong lúc chờ
      if (r.abort) return;
    }
    vWatch();
    for (const [st, p] of r.decls) {
      if (r.refs.has(p)) continue;
      const v = oGPV3.call(st, p),
        pr = st.getPropertyPriority(p);
      st.removeProperty(p);
      let a = vGrave.get(p);
      if (!a) vGrave.set(p, (a = []));
      a.push({ s: st, v, p: pr });
    }
  }
  const vStart = () => setTimeout(vPrune, 4000);
  if (document.readyState === "complete") vStart();
  else window.addEventListener("load", vStart, { once: true });

  // ---- Onipat: bắt model GLB trên Meshy / link GLB trên Tripo3D (hai trang này chặn tải) ----
  if (/(^|\.)(meshy\.ai|tripo3d\.ai)$/.test(location.hostname)) {
    const isGLB = (b) => {
      try {
        if (!b || b.byteLength < 12) return false;
        const t = new Uint8Array(b, 0, 4);
        return t[0] === 103 && t[1] === 108 && t[2] === 84 && t[3] === 70;
      } catch (_) {
        return false;
      }
    };
    const toAB = (d) =>
      d instanceof ArrayBuffer
        ? d
        : ArrayBuffer.isView(d) && d.buffer instanceof ArrayBuffer
          ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)
          : null;
    const post = (m, tr) => {
      try {
        window.postMessage(
          Object.assign({ source: "onipat-main" }, m),
          location.origin,
          tr || [],
        );
      } catch (_) {}
    };
    const emitGlb = (ab, url) => {
      const c = ab.slice(0);
      post({ type: "glb", data: c, url }, [c]);
    };
    const absU = (u) => {
      try {
        return new URL(String(u), location.href);
      } catch (_) {
        return null;
      }
    };
    const TRIPO = (u) => {
      const x = absU(u),
        f = x ? x.pathname.split("/").pop() || "" : "";
      return (
        !!x &&
        x.hostname === "tripo-data.rg1.data.tripo3d.com" &&
        /\.glb/i.test(x.pathname) &&
        f.indexOf("tripo_pbr_model_") > -1 &&
        /_meshopt\.glb$/i.test(f)
      );
    };
    const MESHY_BIN = (u) => {
      const x = absU(u);
      return !!x && /(^|\/)model\.meshy$/i.test(x.pathname);
    };
    const urlOf = (x) =>
      typeof x === "string"
        ? x
        : x instanceof URL
          ? x.href
          : typeof Request !== "undefined" && x instanceof Request
            ? x.url
            : "";
    const seenW = new WeakSet();
    const scanMsg = (d) => {
      if (!d || typeof d !== "object") return;
      for (const k of Object.keys(d)) {
        const ab = toAB(d[k]);
        if (ab && isGLB(ab)) {
          emitGlb(ab, location.href);
          return;
        }
      }
    };
    const OW = window.Worker;
    window.Worker = new Proxy(OW, {
      construct(t, a, nt) {
        const w = Reflect.construct(t, a, nt);
        if (!seenW.has(w)) {
          seenW.add(w);
          w.addEventListener("message", (e) => {
            try {
              scanMsg(e.data);
            } catch (_) {}
          });
        }
        return w;
      },
    });
    const oF = window.fetch;
    window.fetch = function (x) {
      const u = urlOf(x),
        r = oF.apply(this, arguments);
      try {
        if (TRIPO(u)) post({ type: "glb-url", url: absU(u).href });
        if (MESHY_BIN(u))
          r.then((res) =>
            res
              .clone()
              .arrayBuffer()
              .then((ab) => {
                if (isGLB(ab)) emitGlb(ab, res.url);
              }),
          ).catch(() => {});
      } catch (_) {}
      return r;
    };
    const oXO = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) {
      try {
        if (TRIPO(u)) post({ type: "glb-url", url: absU(u).href });
        if (MESHY_BIN(u))
          this.addEventListener("load", () => {
            const r = this.response;
            if (r instanceof ArrayBuffer) {
              if (isGLB(r)) emitGlb(r, this.responseURL);
            } else if (r instanceof Blob)
              r.arrayBuffer()
                .then((b) => {
                  if (isGLB(b)) emitGlb(b, this.responseURL);
                })
                .catch(() => {});
          });
      } catch (_) {}
      return oXO.apply(this, arguments);
    };
  }
  // ---- Onipat: model 3D từ trang dùng three.js / Babylon.js -> GLB ----
  {
    const scenes = new Set();
    let noted = false;
    const post = (m) => {
      try {
        window.postMessage(
          Object.assign({ source: "onipat-main" }, m),
          location.origin,
        );
      } catch (_) {}
    };
    const note = () => {
      if (!noted) {
        noted = true;
        post({ type: "m3d" });
      }
    };
    try {
      // three.js tự báo scene qua __THREE_DEVTOOLS__
      const dev =
        window.__THREE_DEVTOOLS__ ||
        (window.__THREE_DEVTOOLS__ = new EventTarget());
      dev.addEventListener("observe", (e) => {
        const o = e.detail;
        if (o && o.isScene) {
          scenes.add(o);
          note();
        }
      });
    } catch (_) {}
    const babScenes = () => {
      try {
        const B = window.BABYLON,
          E =
            (B.EngineStore && B.EngineStore.Instances) ||
            (B.Engine && B.Engine.Instances) ||
            [];
        return E.reduce((a, e) => a.concat(e.scenes || []), []);
      } catch (_) {
        return [];
      }
    };
    let tries = 0;
    const iv = setInterval(() => {
      if (++tries > 40 || noted) return clearInterval(iv);
      if (
        window.BABYLON &&
        babScenes().some((s) => s.meshes && s.meshes.length)
      )
        note();
    }, 2000);

    const idMap = new WeakMap();
    let idN = 0;
    const idOf = (o) => {
      let k = idMap.get(o);
      if (!k) idMap.set(o, (k = ++idN));
      return k;
    };
    const toPng = async (src) => {
      try {
        const c = document.createElement("canvas"),
          cx = c.getContext("2d");
        if (
          src &&
          src.data &&
          src.width &&
          src.height &&
          /^(Uint8Array|Uint8ClampedArray)$/.test(src.data.constructor.name) &&
          src.data.length >= src.width * src.height * 4
        ) {
          c.width = src.width;
          c.height = src.height;
          cx.putImageData(
            new ImageData(
              new Uint8ClampedArray(
                src.data.slice(0, src.width * src.height * 4),
              ),
              src.width,
              src.height,
            ),
            0,
            0,
          );
        } else {
          let w = src.naturalWidth || src.videoWidth || src.width,
            h = src.naturalHeight || src.videoHeight || src.height;
          if (!w || !h) return null;
          const k = Math.min(1, 4096 / Math.max(w, h));
          c.width = Math.round(w * k);
          c.height = Math.round(h * k);
          cx.drawImage(src, 0, 0, c.width, c.height);
        }
        const b = await new Promise((r) => c.toBlob(r, "image/png"));
        if (!b) return null;
        return {
          bytes: new Uint8Array(await b.arrayBuffer()),
          mime: "image/png",
        };
      } catch (_) {
        return null;
      }
    };
    const readAttr = (a, size) => {
      const n = a.count,
        out = new Float32Array(n * size),
        il = a.isInterleavedBufferAttribute;
      const arr = il ? a.data.array : a.array,
        stride = il ? a.data.stride : a.itemSize,
        off = il ? a.offset : 0;
      let div = 1;
      if (a.normalized) {
        const C = arr.constructor.name;
        div =
          C === "Int16Array"
            ? 32767
            : C === "Uint16Array"
              ? 65535
              : C === "Int8Array"
                ? 127
                : C === "Uint8Array"
                  ? 255
                  : 1;
      }
      const is = Math.min(size, a.itemSize);
      for (let i = 0; i < n; i++)
        for (let k = 0; k < is; k++)
          out[i * size + k] = arr[i * stride + off + k] / div;
      return out;
    };
    const mul = (a, b) => {
      const r = new Float32Array(16);
      for (let c = 0; c < 4; c++)
        for (let q = 0; q < 4; q++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += a[k * 4 + q] * b[c * 4 + k];
          r[c * 4 + q] = s;
        }
      return r;
    };

    // --- three.js ---
    const thTex = (t) =>
      t && t.image
        ? {
            key: idOf(t.image),
            flipY: t.flipY !== false,
            load: () => toPng(t.image),
          }
        : null;
    const thMat = new WeakMap();
    const thDesc = (m) => {
      if (!m) return null;
      let d = thMat.get(m);
      if (d) return d;
      const c = m.color;
      d = {
        name: m.name || "",
        color: [
          c ? c.r : 0.8,
          c ? c.g : 0.8,
          c ? c.b : 0.8,
          typeof m.opacity === "number" ? m.opacity : 1,
        ],
        double: m.side === 2,
        blend: !!m.transparent && m.opacity < 1,
        metal: typeof m.metalness === "number" ? m.metalness : 0,
        rough: typeof m.roughness === "number" ? m.roughness : 1,
        tex: {
          b: thTex(m.map),
          n: thTex(m.normalMap),
          e: thTex(m.emissiveMap),
          ao: thTex(m.aoMap),
        },
      };
      thMat.set(m, d);
      return d;
    };
    const fromThree = (sc) => {
      const items = [];
      try {
        sc.updateMatrixWorld(true);
      } catch (_) {}
      sc.traverseVisible((o) => {
        if (
          !o.isMesh ||
          !o.geometry ||
          !o.geometry.attributes ||
          !o.geometry.attributes.position
        )
          return;
        const g = o.geometry,
          pa = g.attributes.position,
          nv = pa.count,
          idx = g.index ? g.index.array : null;
        const mats = Array.isArray(o.material) ? o.material : [o.material],
          ranges = [];
        if (Array.isArray(o.material) && g.groups && g.groups.length)
          for (const gr of g.groups)
            ranges.push([gr.start, gr.count, mats[gr.materialIndex]]);
        else ranges.push([0, idx ? idx.length : nv, mats[0]]);
        const prims = ranges.map(([s, c, m]) => {
          const tot = idx ? idx.length : nv;
          c = Math.min(c === Infinity ? tot : c, tot - s);
          c -= c % 3;
          const ix = new Uint32Array(Math.max(0, c));
          for (let i = 0; i < ix.length; i++) ix[i] = idx ? idx[s + i] : s + i;
          return { idx: ix, mat: thDesc(m) };
        });
        const mt = [o.matrixWorld.elements];
        if (
          o.isInstancedMesh &&
          o.instanceMatrix &&
          o.count > 1 &&
          o.count * nv <= 3e6
        ) {
          mt.length = 0;
          for (let i = 0; i < o.count; i++)
            mt.push(
              mul(
                o.matrixWorld.elements,
                o.instanceMatrix.array.subarray(i * 16, i * 16 + 16),
              ),
            );
        }
        const bm = mats.find((m) => m && m.map);
        items.push({
          pos: readAttr(pa, 3),
          nor: g.attributes.normal ? readAttr(g.attributes.normal, 3) : null,
          uv: g.attributes.uv ? readAttr(g.attributes.uv, 2) : null,
          flipV: bm ? bm.map.flipY !== false : true,
          lh: false,
          mtxs: mt,
          prims,
        });
      });
      return items;
    };

    // --- Babylon.js ---
    const bbTex = (t) =>
      t
        ? {
            key: t.url || "b" + (t.uniqueId || idOf(t)),
            flipY: t.invertY !== false,
            load: async () => {
              try {
                if (!t.url) return null;
                const b = await (await fetch(t.url)).blob();
                if (b.type === "image/png" || b.type === "image/jpeg")
                  return {
                    bytes: new Uint8Array(await b.arrayBuffer()),
                    mime: b.type,
                  };
                return await toPng(await createImageBitmap(b));
              } catch (_) {
                return null;
              }
            },
          }
        : null;
    const bbMat = new WeakMap();
    const bbDesc = (m) => {
      if (!m) return null;
      let d = bbMat.get(m);
      if (d) return d;
      const c = m.albedoColor || m.diffuseColor;
      d = {
        name: m.name || "",
        color: [
          c ? c.r : 0.8,
          c ? c.g : 0.8,
          c ? c.b : 0.8,
          typeof m.alpha === "number" ? m.alpha : 1,
        ],
        double: true,
        blend: typeof m.alpha === "number" && m.alpha < 1,
        metal: typeof m.metallic === "number" ? m.metallic : 0,
        rough: typeof m.roughness === "number" ? m.roughness : 1,
        tex: {
          b: bbTex(m.albedoTexture || m.diffuseTexture || m.baseTexture),
          n: bbTex(m.bumpTexture),
          e: bbTex(m.emissiveTexture),
          ao: bbTex(m.ambientTexture),
        },
      };
      bbMat.set(m, d);
      return d;
    };
    const fromBabylon = (sc) => {
      const items = [],
        K = window.BABYLON.VertexBuffer,
        lh = !sc.useRightHandedSystem;
      for (const m of sc.meshes) {
        try {
          if (
            !m.getTotalVertices ||
            !m.getTotalVertices() ||
            m.isVisible === false ||
            (m.isEnabled && !m.isEnabled()) ||
            m.infiniteDistance
          )
            continue;
          const pos = m.getVerticesData(K.PositionKind);
          if (!pos) continue;
          const nor = m.getVerticesData(K.NormalKind),
            uv = m.getVerticesData(K.UVKind),
            idx = m.getIndices(),
            nv = pos.length / 3;
          const subs = m.subMeshes && m.subMeshes.length ? m.subMeshes : null,
            mm = m.material,
            ranges = [];
          if (subs)
            for (const s of subs)
              ranges.push([
                s.indexStart,
                s.indexCount,
                mm && mm.subMaterials ? mm.subMaterials[s.materialIndex] : mm,
              ]);
          else
            ranges.push([
              0,
              idx ? idx.length : nv,
              mm && mm.subMaterials ? mm.subMaterials[0] : mm,
            ]);
          const prims = ranges.map(([s, c, mt]) => {
            const tot = idx ? idx.length : nv;
            c = Math.min(c, tot - s);
            c -= c % 3;
            const ix = new Uint32Array(Math.max(0, c));
            for (let i = 0; i < ix.length; i++)
              ix[i] = idx ? idx[s + i] : s + i;
            return { idx: ix, mat: bbDesc(mt) };
          });
          m.computeWorldMatrix(true);
          const d0 = prims.find((p) => p.mat && p.mat.tex.b);
          items.push({
            pos: Float32Array.from(pos),
            nor: nor ? Float32Array.from(nor) : null,
            uv: uv ? Float32Array.from(uv) : null,
            flipV: d0 ? d0.mat.tex.b.flipY : true,
            lh,
            mtxs: [Float32Array.from(m.getWorldMatrix().m)],
            prims,
          });
        } catch (_) {}
      }
      return items;
    };

    // --- dựng GLB ---
    const build = async (items) => {
      const chunks = [],
        views = [],
        accs = [],
        prims = [],
        mats = [],
        imgs = [],
        texs = [],
        matIdx = new Map(),
        texIdx = new Map();
      let off = 0;
      const addView = (u8, target) => {
        const pad = (4 - (u8.length % 4)) % 4;
        views.push(
          Object.assign(
            { buffer: 0, byteOffset: off, byteLength: u8.length },
            target ? { target } : {},
          ),
        );
        chunks.push(u8);
        if (pad) chunks.push(new Uint8Array(pad));
        off += u8.length + pad;
        return views.length - 1;
      };
      const addAcc = (ta, target, comp, count, type, extra) => {
        accs.push(
          Object.assign(
            {
              bufferView: addView(
                new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength),
                target,
              ),
              componentType: comp,
              count,
              type,
            },
            extra || {},
          ),
        );
        return accs.length - 1;
      };
      const getTex = async (t) => {
        if (!t) return -1;
        if (texIdx.has(t.key)) return texIdx.get(t.key);
        const r = await t.load();
        let i = -1;
        if (r) {
          imgs.push({ bufferView: addView(r.bytes), mimeType: r.mime });
          texs.push({ sampler: 0, source: imgs.length - 1 });
          i = texs.length - 1;
        }
        texIdx.set(t.key, i);
        return i;
      };
      const getMat = async (d) => {
        if (!d) return -1;
        if (matIdx.has(d)) return matIdx.get(d);
        const bi = await getTex(d.tex.b),
          ni = await getTex(d.tex.n),
          ei = await getTex(d.tex.e),
          ai = await getTex(d.tex.ao);
        const m = {
          name: d.name || "mat" + mats.length,
          doubleSided: d.double,
          pbrMetallicRoughness: {
            metallicFactor: d.metal,
            roughnessFactor: d.rough,
            baseColorFactor: bi >= 0 ? [1, 1, 1, d.color[3]] : d.color,
          },
        };
        if (bi >= 0) m.pbrMetallicRoughness.baseColorTexture = { index: bi };
        if (ni >= 0) m.normalTexture = { index: ni };
        if (ei >= 0) {
          m.emissiveTexture = { index: ei };
          m.emissiveFactor = [1, 1, 1];
        }
        if (ai >= 0) m.occlusionTexture = { index: ai };
        if (d.blend) m.alphaMode = "BLEND";
        mats.push(m);
        matIdx.set(d, mats.length - 1);
        return mats.length - 1;
      };
      let defMat = -1;
      for (const it of items) {
        const nv = Math.floor(it.pos.length / 3);
        if (!nv) continue;
        const mids = [];
        for (const p of it.prims) mids.push(await getMat(p.mat));
        let uv2 = null;
        if (it.uv && it.uv.length >= nv * 2) {
          uv2 = new Float32Array(nv * 2);
          for (let i = 0; i < nv; i++) {
            uv2[i * 2] = it.uv[i * 2];
            uv2[i * 2 + 1] = it.flipV ? 1 - it.uv[i * 2 + 1] : it.uv[i * 2 + 1];
          }
        }
        for (const W of it.mtxs) {
          const pos = new Float32Array(nv * 3),
            mn = [1e30, 1e30, 1e30],
            mx = [-1e30, -1e30, -1e30];
          for (let i = 0; i < nv; i++) {
            const x = it.pos[i * 3],
              y = it.pos[i * 3 + 1],
              z = it.pos[i * 3 + 2];
            for (let r = 0; r < 3; r++) {
              let v = W[r] * x + W[4 + r] * y + W[8 + r] * z + W[12 + r];
              if (r === 2 && it.lh) v = -v;
              pos[i * 3 + r] = v;
              if (v < mn[r]) mn[r] = v;
              if (v > mx[r]) mx[r] = v;
            }
          }
          const attrs = {
            POSITION: addAcc(pos, 34962, 5126, nv, "VEC3", {
              min: mn,
              max: mx,
            }),
          };
          if (it.nor && it.nor.length >= nv * 3) {
            const n3 = new Float32Array(nv * 3);
            for (let i = 0; i < nv; i++) {
              const x = it.nor[i * 3],
                y = it.nor[i * 3 + 1],
                z = it.nor[i * 3 + 2];
              const a = [0, 0, 0];
              let l = 0;
              for (let r = 0; r < 3; r++) {
                a[r] = W[r] * x + W[4 + r] * y + W[8 + r] * z;
                l += a[r] * a[r];
              }
              l = Math.sqrt(l) || 1;
              for (let r = 0; r < 3; r++) n3[i * 3 + r] = a[r] / l;
              if (it.lh) n3[i * 3 + 2] = -n3[i * 3 + 2];
            }
            attrs.NORMAL = addAcc(n3, 34962, 5126, nv, "VEC3");
          }
          if (uv2) attrs.TEXCOORD_0 = addAcc(uv2, 34962, 5126, nv, "VEC2");
          const flip =
            it.lh !==
            W[0] * (W[5] * W[10] - W[6] * W[9]) -
              W[4] * (W[1] * W[10] - W[2] * W[9]) +
              W[8] * (W[1] * W[6] - W[2] * W[5]) <
              0;
          for (let k = 0; k < it.prims.length; k++) {
            const src = it.prims[k].idx;
            if (!src.length) continue;
            let ix = src;
            if (flip) {
              ix = new Uint32Array(src.length);
              for (let i = 0; i + 2 < src.length; i += 3) {
                ix[i] = src[i];
                ix[i + 1] = src[i + 2];
                ix[i + 2] = src[i + 1];
              }
            }
            let mi = mids[k];
            if (mi < 0) {
              if (defMat < 0) {
                mats.push({
                  name: "default",
                  doubleSided: true,
                  pbrMetallicRoughness: {
                    baseColorFactor: [0.8, 0.8, 0.8, 1],
                    metallicFactor: 0,
                    roughnessFactor: 1,
                  },
                });
                defMat = mats.length - 1;
              }
              mi = defMat;
            }
            prims.push({
              attributes: attrs,
              indices: addAcc(ix, 34963, 5125, ix.length, "SCALAR"),
              material: mi,
              mode: 4,
            });
          }
        }
      }
      if (!prims.length) return null;
      const json = {
        asset: { version: "2.0", generator: "Onipat" },
        scene: 0,
        scenes: [{ nodes: [0] }],
        nodes: [{ mesh: 0 }],
        meshes: [{ primitives: prims }],
        materials: mats,
        samplers: [
          { magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 },
        ],
        buffers: [{ byteLength: off }],
        bufferViews: views,
        accessors: accs,
      };
      if (imgs.length) {
        json.images = imgs;
        json.textures = texs;
      }
      const bin = new Uint8Array(off);
      let p = 0;
      for (const c of chunks) {
        bin.set(c, p);
        p += c.length;
      }
      let jb = new TextEncoder().encode(JSON.stringify(json));
      const jp = (4 - (jb.length % 4)) % 4;
      if (jp) {
        const t = new Uint8Array(jb.length + jp).fill(32);
        t.set(jb);
        jb = t;
      }
      const total = 12 + 8 + jb.length + 8 + bin.length,
        out = new Uint8Array(total),
        dv = new DataView(out.buffer);
      dv.setUint32(0, 0x46546c67, true);
      dv.setUint32(4, 2, true);
      dv.setUint32(8, total, true);
      dv.setUint32(12, jb.length, true);
      dv.setUint32(16, 0x4e4f534a, true);
      out.set(jb, 20);
      const o2 = 20 + jb.length;
      dv.setUint32(o2, bin.length, true);
      dv.setUint32(o2 + 4, 0x004e4942, true);
      out.set(bin, o2 + 8);
      return new Blob([out], { type: "model/gltf-binary" });
    };
    const count3 = (s) => {
      let n = 0;
      try {
        s.traverseVisible((o) => {
          if (o.isMesh) n++;
        });
      } catch (_) {}
      return n;
    };
    addEventListener("message", async (e) => {
      const d = e.data;
      if (
        e.source !== window ||
        e.origin !== location.origin ||
        !d ||
        d.source !== "onipat-content" ||
        d.type !== "m3d-build"
      )
        return;
      post({ type: "m3d-status", code: "busy" });
      try {
        let items = [],
          best = 0;
        for (const s of scenes) {
          const n = count3(s);
          if (n > best) {
            best = n;
            items = null;
            items = s;
          }
        }
        if (best) items = fromThree(items);
        else {
          let bs = null;
          for (const s of babScenes()) {
            const n = (s.meshes || []).length;
            if (n > best) {
              best = n;
              bs = s;
            }
          }
          items = bs ? fromBabylon(bs) : [];
        }
        const b = items.length ? await build(items) : null;
        if (!b) return post({ type: "m3d-status", code: "empty" });
        const nm =
          (document.title || "model")
            .replace(/[\\/:*?"<>|]+/g, "_")
            .trim()
            .slice(0, 80) || "model";
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = nm + ".glb";
        document.documentElement.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        post({ type: "m3d-status", code: "done" });
      } catch (_) {
        post({ type: "m3d-status", code: "empty" });
      }
    });
  }
})();
