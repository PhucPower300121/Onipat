// Onipat (MAIN world): lấy danh sách luồng/phụ đề từ trang + điều khiển âm lượng/tốc độ (kể cả boost >100%)
(() => {
  "use strict";
  if (window.__onipatSniff) return;
  try {
    Object.defineProperty(window, "__onipatSniff", { value: 1 });
  } catch (_) {}
  const out = (type, o) => {
    try {
      window.postMessage(
        Object.assign({ source: "onipat-main", type }, o),
        "*",
      );
    } catch (_) {}
  };
  const abs = (u) => {
    try {
      return u ? new URL(u, location.href).href : "";
    } catch (_) {
      return "";
    }
  };
  const first = (...a) => {
    for (const x of a) if (x && typeof x === "string") return x;
    return "";
  };
  const BQ = {
    6: 240,
    16: 360,
    32: 480,
    64: 720,
    74: 720,
    80: 1080,
    112: 1080,
    116: 1080,
    120: 2160,
    125: 2160,
    127: 4320,
  };
  const S = { streams: null, subs: null, title: "", page: "", err: "" };

  // ---- đọc JSON do trang tải về ----
  function walk(o, d, a) {
    if (!o || typeof o !== "object" || d > 8 || a.n++ > 30000) return;
    if (Array.isArray(o)) {
      for (const x of o) walk(x, d + 1, a);
      return;
    }
    const D = o.dash;
    if (D && (Array.isArray(D.video) || Array.isArray(D.audio))) {
      // bilibili.com
      for (const v of D.video || []) {
        const u = first(
          v.baseUrl,
          v.base_url,
          v.backupUrl && v.backupUrl[0],
          v.backup_url && v.backup_url[0],
        );
        if (u)
          a.st.push({
            k: "v",
            url: abs(u),
            h: +v.height || BQ[v.id] || 0,
            bw: +v.bandwidth || 0,
            mime: v.mimeType || v.mime_type || "video/mp4",
            codec: v.codecs || "",
          });
      }
      for (const v of D.audio || []) {
        const u = first(
          v.baseUrl,
          v.base_url,
          v.backupUrl && v.backupUrl[0],
          v.backup_url && v.backup_url[0],
        );
        if (u)
          a.st.push({
            k: "a",
            url: abs(u),
            bw: +v.bandwidth || 0,
            mime: v.mimeType || v.mime_type || "audio/mp4",
            codec: v.codecs || "",
          });
      }
    }
    if (
      Array.isArray(o.durl) &&
      o.durl.length === 1 &&
      o.durl[0] &&
      o.durl[0].url
    )
      // bilibili.com dạng liền (có tiếng)
      a.st.push({
        k: "m",
        url: abs(o.durl[0].url),
        h: BQ[o.quality] || 0,
        size: +o.durl[0].size || 0,
        mime: /\.flv/.test(o.durl[0].url) ? "video/x-flv" : "video/mp4",
      });
    if (Array.isArray(o.video) && o.video[0] && o.video[0].video_resource) {
      // bilibili.tv
      for (const v of o.video) {
        const r = v.video_resource || {},
          u = first(r.url, r.backup_url && r.backup_url[0]);
        if (u)
          a.st.push({
            k: "v",
            url: abs(u),
            h: +r.height || BQ[v.stream_info && v.stream_info.quality] || 0,
            bw: +r.bandwidth || 0,
            size: +r.size || 0,
            mime: r.mime_type || "video/mp4",
            codec: r.codecs || "",
          });
      }
      for (const v of o.audio_resource || []) {
        const u = first(v.url, v.backup_url && v.backup_url[0]);
        if (u)
          a.st.push({
            k: "a",
            url: abs(u),
            bw: +v.bandwidth || 0,
            size: +v.size || 0,
            mime: v.mime_type || "audio/mp4",
            codec: v.codecs || "",
          });
      }
    }
    if (o.streamingData) {
      // YouTube
      const sd = o.streamingData;
      const one = (f, mux) => {
        if (!f || !f.url) return;
        const m = f.mimeType || "",
          au = /^audio/.test(m);
        a.st.push({
          k: au ? "a" : mux ? "m" : "v",
          url: f.url,
          h: +f.height || 0,
          bw: +f.bitrate || 0,
          size: +f.contentLength || 0,
          mime: m.split(";")[0],
          codec: (/codecs="([^"]+)"/.exec(m) || [])[1] || "",
        });
      };
      for (const f of sd.formats || []) one(f, true);
      for (const f of sd.adaptiveFormats || []) one(f, false);
      if (o.videoDetails && o.videoDetails.title)
        a.title = o.videoDetails.title;
      const ct =
        o.captions &&
        o.captions.playerCaptionsTracklistRenderer &&
        o.captions.playerCaptionsTracklistRenderer.captionTracks;
      for (const c of ct || [])
        if (c.baseUrl)
          a.subs.push({
            url: c.baseUrl + (/[?&]fmt=/.test(c.baseUrl) ? "" : "&fmt=vtt"),
            lang: c.languageCode || "",
            name:
              (c.name &&
                (c.name.simpleText ||
                  (c.name.runs && c.name.runs[0] && c.name.runs[0].text))) ||
              c.languageCode ||
              "",
          });
    }
    if (
      Array.isArray(o.bitrateInfo) &&
      /\/video\/\d+/.test(location.pathname)
    ) {
      // TikTok (trang 1 video)
      for (const b of o.bitrateInfo) {
        const p = b.PlayAddr || {},
          u = p.UrlList && p.UrlList[0];
        if (u)
          a.st.push({
            k: "m",
            url: u,
            h: +p.Height || +(/(\d{3,4})/.exec(b.GearName || "") || [])[1] || 0,
            bw: +b.Bitrate || 0,
            size: +p.DataSize || 0,
            mime: "video/mp4",
          });
      }
    }
    const su =
      (o.srt && o.srt.url) ||
      o.subtitle_url ||
      ((o.lang_key || o.lang || o.lan) &&
      typeof o.url === "string" &&
      /(subtitle|\.srt|\.vtt|\.json)/i.test(o.url)
        ? o.url
        : "");
    if (su && typeof su === "string")
      a.subs.push({
        url: abs(su),
        lang: o.lan || o.lang_key || o.lang || "",
        name: o.lan_doc || o.lang_doc || o.lang || o.lan || o.lang_key || "",
      });
    for (const k in o) {
      const v = o[k];
      if (v && typeof v === "object") walk(v, d + 1, a);
    }
  }
  function feed(obj) {
    if (!obj) return;
    const a = { n: 0, st: [], subs: [], title: "" };
    try {
      walk(obj, 0, a);
    } catch (_) {}
    if (a.st.length) S.streams = a.st.slice(0, 200);
    if (a.subs.length) S.subs = a.subs.slice(0, 80);
    if (a.title) S.title = a.title;
    if (a.st.length || a.subs.length) S.page = location.href;
  }
  const feedText = (t) => {
    if (t && t.length < 8e6 && /^\s*[{[]/.test(t)) {
      try {
        feed(JSON.parse(t));
      } catch (_) {}
    }
  };
  const WATCH =
    /playurl|\/player\/(wbi\/)?v2|\/youtubei\/v1\/player|subtitle|get_video_info/i;
  const of = window.fetch;
  if (of)
    window.fetch = function (x) {
      const p = of.apply(this, arguments);
      try {
        const u = typeof x === "string" ? x : (x && x.url) || String(x || "");
        if (WATCH.test(u))
          p.then((r) =>
            r
              .clone()
              .text()
              .then(feedText)
              .catch(() => {}),
          ).catch(() => {});
      } catch (_) {}
      return p;
    };
  const xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    try {
      if (WATCH.test(String(u)))
        this.addEventListener("load", () => {
          try {
            feedText(
              this.responseType === "" || this.responseType === "text"
                ? this.responseText
                : this.responseType === "json"
                  ? JSON.stringify(this.response)
                  : "",
            );
          } catch (_) {}
        });
    } catch (_) {}
    return xo.apply(this, arguments);
  };

  // ---- quét dữ liệu nhúng sẵn trong trang (gọi khi cần) ----
  async function getJ(u) {
    const r = await fetch(u, { credentials: "include" });
    const t = await r.text();
    feedText(t);
    try {
      return JSON.parse(t);
    } catch (_) {
      return null;
    }
  }
  async function biliScan() {
    // tự gọi API playurl/phụ đề cho video hiện tại
    const h = location.hostname,
      p = location.pathname;
    if (S.streams && S.page === location.href) return;
    if (/bilibili\.com$/.test(h)) {
      const bv = (/\/video\/(BV\w+)/.exec(p) || [])[1],
        ep = (/\/play\/ep(\d+)/.exec(p) || [])[1];
      const q = "&qn=127&fnval=4048&fnver=0&fourk=1";
      if (bv) {
        const pn = Math.max(
          1,
          +(/[?&]p=(\d+)/.exec(location.search) || [])[1] || 1,
        );
        const v = await getJ(
          "https://api.bilibili.com/x/web-interface/view?bvid=" + bv,
        );
        const pg = v && v.data && v.data.pages,
          cid =
            (pg && pg[pn - 1] && pg[pn - 1].cid) || (v && v.data && v.data.cid);
        if (!cid) return;
        S.title = (v.data.title || "") + (pg && pg.length > 1 ? " P" + pn : "");
        await getJ(
          "https://api.bilibili.com/x/player/playurl?bvid=" +
            bv +
            "&cid=" +
            cid +
            q,
        );
        await getJ(
          "https://api.bilibili.com/x/player/v2?bvid=" + bv + "&cid=" + cid,
        ).catch(() => {});
      } else if (ep)
        await getJ(
          "https://api.bilibili.com/pgc/player/web/playurl?ep_id=" + ep + q,
        );
    } else if (/bilibili\.tv$/.test(h)) {
      const aid = (/\/video\/(\d+)/.exec(p) || [])[1],
        ep = (/\/play\/\d+\/(\d+)/.exec(p) || [])[1];
      const base = "s_locale=en_US&platform=web&",
        id = aid ? "aid=" + aid : ep ? "ep_id=" + ep : "";
      if (!id) return;
      await getJ(
        "https://api.bilibili.tv/intl/gateway/web/playurl?" +
          base +
          id +
          "&qn=120&type=0&device=wap&tf=0&spm_id=bstar-web.ugc-video-detail.0.0&from_spm_id=",
      );
      await getJ(
        "https://api.bilibili.tv/intl/gateway/web/v2/subtitle?" +
          base +
          (aid ? "aid=" + aid : "episode_id=" + ep),
      ).catch(() => {});
    }
  }
  const scCache = new Map();
  async function scLoad(turl, cid) {
    const rj = async (u) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    };
    const j = await rj(
      "https://api-v2.soundcloud.com/resolve?url=" +
        encodeURIComponent(turl) +
        "&client_id=" +
        cid,
    );
    if (!j || !j.media) return null;
    const auth = j.track_authorization
        ? "&track_authorization=" + encodeURIComponent(j.track_authorization)
        : "",
      st = [];
    for (const tr of j.media.transcodings || []) {
      if (tr.snipped || /preview/.test(tr.preset || "")) continue;
      try {
        const r = await rj(
          tr.url +
            (tr.url.indexOf("?") < 0 ? "?" : "&") +
            "client_id=" +
            cid +
            auth,
        );
        if (!r.url) continue;
        const prog = tr.format && tr.format.protocol === "progressive",
          pre = tr.preset || "";
        const nm = /^mp3/.test(pre)
          ? "MP3"
          : /^aac/.test(pre)
            ? "AAC"
            : /^opus/.test(pre)
              ? "Opus"
              : "Audio";
        const kb =
          +(/_(\d+)k/.exec(pre) || [])[1] ||
          (/^mp3/.test(pre) ? 128 : /^opus/.test(pre) ? 64 : 0);
        st.push({
          k: prog ? "a" : "hls",
          url: r.url,
          bw: kb * 1000,
          mime: prog
            ? ((tr.format && tr.format.mime_type) || "audio/mpeg").split(";")[0]
            : "application/vnd.apple.mpegurl",
          lab: nm + (kb ? " " + kb + " kbps" : "") + (prog ? "" : " (HLS)"),
        });
      } catch (_) {}
    }
    return {
      title:
        (j.user && j.user.username ? j.user.username + " - " : "") +
        (j.title || ""),
      streams: st,
    };
  }
  async function scScan(trackUrl) {
    let cid = "";
    for (const e of performance.getEntriesByType("resource")) {
      const m = /[?&]client_id=([\w-]+)/.exec(e.name);
      if (m) cid = m[1];
    }
    if (!cid) {
      S.err = "SoundCloud: chưa thấy client_id, hãy phát bài hát vài giây";
      return;
    }
    let turl = trackUrl;
    if (!turl) {
      const a = document.querySelector(".playbackSoundBadge__titleLink");
      if (a) turl = a.href;
    }
    if (!turl && location.pathname.split("/").filter(Boolean).length >= 2)
      turl = location.origin + location.pathname;
    if (!turl) return;
    turl = turl.split("?")[0].split("#")[0];
    let c = scCache.get(turl);
    if (!c || Date.now() - c.t > 240000) {
      try {
        c = { t: Date.now(), v: await scLoad(turl, cid) };
      } catch (e) {
        S.err = "SoundCloud: " + ((e && e.message) || e);
        return;
      }
      scCache.set(turl, c);
    }
    if (c.v && c.v.streams.length) {
      S.streams = c.v.streams;
      S.title = c.v.title;
      S.page = location.href;
      S.err = "";
    }
  }
  function okScan() {
    // ok.ru: danh sách chất lượng nằm trong data-options
    const d = document.querySelector('[data-module="OKVideo"][data-options]');
    if (!d) return;
    let md;
    try {
      const o = JSON.parse(d.getAttribute("data-options"));
      md = o.flashvars && o.flashvars.metadata;
      if (typeof md === "string") md = JSON.parse(md);
    } catch (_) {
      return;
    }
    if (!md) return;
    const Hh = {
        mobile: 144,
        lowest: 240,
        low: 360,
        sd: 480,
        hd: 720,
        full: 1080,
        quad: 1440,
        ultra: 2160,
      },
      st = [];
    for (const v of md.videos || [])
      if (v && v.url)
        st.push({
          k: "m",
          url: abs(v.url),
          h: Hh[v.name] || 0,
          mime: "video/mp4",
        });
    if (md.hlsManifestUrl)
      st.push({ k: "hls", url: abs(md.hlsManifestUrl), h: 0, mime: "" });
    if (st.length) {
      S.streams = st;
      S.page = location.href;
    }
    if (md.movie && md.movie.title) S.title = md.movie.title;
  }
  async function scanNow(track) {
    const h = location.hostname;
    try {
      if (/youtube\.com$/.test(h)) {
        const pl = document.getElementById("movie_player");
        const pr =
          (pl && pl.getPlayerResponse && pl.getPlayerResponse()) ||
          window.ytInitialPlayerResponse;
        const vid = (/[?&]v=([\w-]{11})/.exec(location.search) ||
          /\/(?:shorts|embed|live)\/([\w-]{11})/.exec(location.pathname) ||
          [])[1];
        if (pr && (!vid || !pr.videoDetails || pr.videoDetails.videoId === vid))
          feed(pr);
      } else if (/bilibili\.(com|tv)$/.test(h)) {
        if (!S.streams && window.__playinfo__) feed(window.__playinfo__);
        await biliScan();
      } else if (/tiktok\.com$/.test(h)) {
        const t =
          document.getElementById("__UNIVERSAL_DATA_FOR_REHYDRATION__") ||
          document.getElementById("SIGI_STATE");
        if (t) feedText(t.textContent);
      } else if (/(facebook|fb)\.com$/.test(h)) fbScan();
      else if (/(^|\.)soundcloud\.com$/.test(h)) await scScan(track);
      else if (/(^|\.)ok\.ru$/.test(h)) okScan();
    } catch (_) {}
  }
  function fbScan() {
    const vid = (/[?&]v=(\d+)/.exec(location.search) ||
      /\/(?:reel|videos|watch)\/(\d+)/.exec(location.pathname) ||
      [])[1];
    if (!vid) return;
    const re =
        /"(browser_native_hd_url|browser_native_sd_url|playable_url_quality_hd|playable_url)":"(https:[^"]+)"/g,
      st = [],
      seen = new Set();
    for (const s of document.scripts) {
      const t = s.textContent;
      if (
        !t ||
        t.length > 6e6 ||
        t.indexOf(vid) < 0 ||
        t.indexOf("playable_url") < 0
      )
        continue;
      const i = t.indexOf(vid),
        seg = t.slice(Math.max(0, i - 30000), i + 30000);
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(seg))) {
        let u = "";
        try {
          u = JSON.parse('"' + m[2] + '"');
        } catch (_) {
          continue;
        }
        if (seen.has(u)) continue;
        seen.add(u);
        st.push({
          k: "m",
          url: u,
          h: 0,
          lab: /hd/.test(m[1]) ? "HD" : "SD",
          bw: /hd/.test(m[1]) ? 2 : 1,
          mime: "video/mp4",
        });
      }
    }
    if (st.length) S.streams = st;
  }
  function getInfo() {
    let st = (S.streams || []).slice();
    const mt = document.querySelector(
      'meta[property="og:video:secure_url"],meta[property="og:video:url"],meta[property="og:video"]',
    );
    if (mt && /\.(mp4|webm|m3u8)(\?|#|$)/i.test(mt.content || ""))
      st.push({ k: "m", url: abs(mt.content), h: 0, mime: "" });
    let title = S.title || document.title || "";
    if (location.hostname === "music.youtube.com") {
      // YouTube Music: tên bài - ca sĩ lấy từ thanh player
      const pb = document.querySelector("ytmusic-player-bar"),
        n = pb && pb.querySelector(".title"),
        by = pb && pb.querySelector(".byline");
      if (n && n.textContent.trim())
        title =
          (by ? by.textContent.split("•")[0].trim() + " - " : "") +
          n.textContent.trim();
    }
    return { title, streams: st, subs: (S.subs || []).slice(), err: S.err };
  }

  // ---- theo dõi phần tử media (kể cả new Audio() không nằm trong DOM) ----
  const reg = new Map(),
    noted = new WeakMap();
  let seq = 0;
  const idOf = (el) => {
    if (el.__oid) return el.__oid;
    const i = "m" + ++seq;
    try {
      Object.defineProperty(el, "__oid", { value: i });
    } catch (_) {}
    reg.set(i, new WeakRef(el));
    el.addEventListener("ended", () => out("end", { id: i }));
    return i;
  };
  function note(el) {
    const n = Date.now();
    if (n - (noted.get(el) || 0) < 400) return;
    noted.set(el, n);
    const r = el.isConnected ? el.getBoundingClientRect() : null;
    const vis = !!(
      r &&
      r.width > 40 &&
      r.height > 20 &&
      getComputedStyle(el).visibility !== "hidden"
    );
    out("play", {
      id: idOf(el),
      kind:
        el.tagName === "VIDEO" && location.hostname !== "music.youtube.com"
          ? "video"
          : "audio",
      visible: vis,
      rate: el.playbackRate,
      vol: el.muted ? 0 : el.volume,
    });
  }
  const op = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      note(this);
    } catch (_) {}
    return op.apply(this, arguments);
  };
  addEventListener(
    "pause",
    (e) => {
      const t = e.target;
      if (t && t.__oid && !t.ended) out("pause", { id: t.__oid });
    },
    true,
  );
  addEventListener(
    "play",
    (e) => {
      const t = e.target;
      if (t && (t.tagName === "AUDIO" || t.tagName === "VIDEO")) {
        try {
          note(t);
        } catch (_) {}
      }
    },
    true,
  );

  // ---- boost âm lượng tới 200% bằng WebAudio ----
  const G = new WeakMap();
  function setVol(el, v) {
    el.volume = Math.max(0, Math.min(1, v));
    if (v > 0) el.muted = false;
    let g = G.get(el);
    if (!g) {
      if (v <= 1) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC(),
        src = ctx.createMediaElementSource(el),
        gain = ctx.createGain(),
        an = ctx.createAnalyser(),
        comp = ctx.createDynamicsCompressor();
      comp.knee.value = 0;
      comp.attack.value = 0.002;
      comp.release.value = 0.15; // bộ giới hạn: tăng to mà không vỡ tiếng
      src.connect(gain);
      gain.connect(comp);
      comp.connect(ctx.destination);
      comp.connect(an);
      g = { ctx, gain, an, comp };
      G.set(el, g);
      el.addEventListener("play", () => ctx.resume().catch(() => {}));
      setTimeout(() => {
        // nguồn chéo gốc không CORS -> im lặng
        if (el.paused || el.muted || el.volume === 0 || g.gain.gain.value <= 1)
          return;
        const b = new Uint8Array(g.an.fftSize);
        g.an.getByteTimeDomainData(b);
        if (!b.some((x) => x !== 128)) out("boostFail");
      }, 1500);
    }
    g.gain.gain.value = v > 1 ? 1 + (v - 1) * 7 : 1; // 200% = gain x8 (~+18dB) qua bộ giới hạn
    g.comp.threshold.value = v > 1 ? -24 : 0;
    g.comp.ratio.value = v > 1 ? 12 : 1;
    g.comp.knee.value = v > 1 ? 8 : 0;
    if (g.ctx.state === "suspended") g.ctx.resume().catch(() => {});
  }
  const LP = new WeakMap();
  function setLoop(el, on) {
    el.loop = on;
    let l = LP.get(el);
    if (!l) {
      l = { on: false, t: 0 };
      LP.set(el, l);
    }
    l.on = on;
    clearInterval(l.t);
    l.t = 0;
    if (on)
      l.t = setInterval(() => {
        // quay lại đầu trước khi 'ended' để trình phát của trang không chuyển bài
        if (!l.on || el.paused || !isFinite(el.duration) || el.duration < 1)
          return;
        if (
          el.duration - el.currentTime <
          0.45 * Math.max(1, el.playbackRate) + 0.1
        ) {
          try {
            el.currentTime = 0;
          } catch (_) {}
        }
      }, 120);
  }
  // capture ở window: chạy trước trình phát của trang (YouTube playlist), nuốt 'ended' và quay lại đầu khi đang bật lặp
  addEventListener(
    "ended",
    (e) => {
      const el = e.target,
        l = LP.get(el);
      if (!l || !l.on) return;
      e.stopImmediatePropagation();
      try {
        el.currentTime = 0;
        el.play().catch(() => {});
      } catch (_) {}
    },
    true,
  );
  addEventListener(
    "timeupdate",
    (e) => {
      const el = e.target,
        l = LP.get(el);
      if (!l || !l.on || el.paused || !isFinite(el.duration) || el.duration < 1)
        return;
      if (
        el.duration - el.currentTime <
        0.5 * Math.max(1, el.playbackRate) + 0.1
      ) {
        try {
          el.currentTime = 0;
        } catch (_) {}
      }
    },
    true,
  );
  let nsT = 0;
  function nonstop(on) {
    // YouTube: giả lập có thao tác để không hiện "Tiếp tục xem?"
    clearInterval(nsT);
    nsT = 0;
    if (on)
      nsT = setInterval(() => {
        try {
          window._lact = Date.now();
        } catch (_) {}
      }, 20000);
  }
  function deepFind(root, sel) {
    const x = root.querySelector(sel);
    if (x) return x;
    for (const h of root.querySelectorAll("*"))
      if (h.shadowRoot) {
        const y = deepFind(h.shadowRoot, sel);
        if (y) return y;
      }
    return null;
  }
  addEventListener("message", (e) => {
    const d = e.data;
    if (e.source !== window || !d || d.source !== "onipat-ctl") return;
    if (d.type === "getinfo") {
      scanNow(d.track).then(() => out("info", { rid: d.rid, info: getInfo() }));
      return;
    }
    if (d.type === "nonstop") {
      nonstop(!!d.v);
      return;
    }
    const r = d.id && reg.get(d.id);
    const el =
      (r && r.deref()) ||
      (d.attr && /^\d+$/.test(d.attr)
        ? deepFind(document, '[data-onipat="' + d.attr + '"]')
        : null);
    if (!el) return;
    if (d.type === "rate") el.playbackRate = +d.v || 1;
    else if (d.type === "pitch") {
      el.preservesPitch = !!d.v;
      if ("mozPreservesPitch" in el) el.mozPreservesPitch = !!d.v;
    } else if (d.type === "vol") setVol(el, +d.v || 0);
    else if (d.type === "loop") setLoop(el, !!d.v);
  });
})();
