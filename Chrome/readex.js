// Onipat: trích nội dung bài viết cho chế độ đọc (trả về cây node đã lọc, không có HTML thô)
(() => {
  "use strict";
  const api = browser;
  const on =
    typeof WO_onMessage === "function"
      ? WO_onMessage
      : (fn) => api.runtime.onMessage.addListener(fn);
  const DROP =
    /^(script|style|noscript|nav|aside|footer|iframe|button|input|select|textarea|svg|canvas|video|audio|object|embed|dialog|template|link|meta|label|menu|map|area)$/;
  const KEEP =
    /^(p|h1|h2|h3|h4|h5|h6|blockquote|pre|code|ul|ol|li|br|hr|strong|b|em|i|u|s|sub|sup|a|img|figure|figcaption|table|thead|tbody|tfoot|tr|td|th|caption|dl|dt|dd|mark|small|q|cite|abbr)$/;
  const INLINE =
    /^(a|strong|b|em|i|u|s|sub|sup|mark|small|q|cite|abbr|code|br)$/;
  const BLOCKBOX =
    /^(div|section|article|main|center|font|td|th|body|form|header|span)$/;
  const JUNK = new Set([
    "comment",
    "comments",
    "share",
    "sharing",
    "social",
    "related",
    "recommended",
    "promo",
    "advert",
    "advertisement",
    "ad",
    "ads",
    "sponsor",
    "sponsored",
    "newsletter",
    "subscribe",
    "sidebar",
    "breadcrumb",
    "breadcrumbs",
    "cookie",
    "cookies",
    "popup",
    "modal",
    "toolbar",
    "widget",
    "login",
    "signup",
    "navbar",
    "taboola",
    "outbrain",
  ]);
  const tokens = (el) =>
    ((el.getAttribute("class") || "") + " " + (el.id || ""))
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const abs = (u) => {
    try {
      const a = new URL(u, location.href);
      return /^https?:$/.test(a.protocol) ? a.href : "";
    } catch (_) {
      return "";
    }
  };
  const txt = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();
  const linkLen = (el) => {
    let n = 0;
    for (const a of el.querySelectorAll("a")) n += txt(a).length;
    return n;
  };
  const hidden = (el) => {
    try {
      if (el.checkVisibility) return !el.checkVisibility();
      const s = getComputedStyle(el);
      return s.display === "none" || s.visibility === "hidden";
    } catch (_) {
      return false;
    }
  };
  const LIMIT = 80000;
  let rootLen = 0,
    nodes = 0;

  // chấm điểm: đoạn <p> và cả text nằm trực tiếp trong div/td/li (trang dùng <br> thay <p>)
  const inJunk = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement)
      if (
        tokens(a).some((x) => JUNK.has(x)) ||
        /^(nav|aside|footer)$/i.test(a.tagName)
      )
        return true;
    return false;
  };
  function pickRoot() {
    const leaves = []; // [phần tử chứa chữ, điểm]
    for (const p of document.body.querySelectorAll("p")) {
      const t = txt(p);
      if (t.length >= 25 && !inJunk(p))
        leaves.push([
          p,
          Math.min(t.length, 300) + t.split(/[,、，。]/).length * 3,
        ]);
    }
    for (const d of document.body.querySelectorAll(
      "div,td,li,section,article,main,dd,center",
    )) {
      let n = 0;
      for (const c of d.childNodes)
        if (c.nodeType === 3) n += c.nodeValue.trim().length;
      if (n >= 25 && !inJunk(d)) leaves.push([d, Math.min(n, 300)]);
    }
    if (!leaves.length)
      return (
        document.querySelector('article, main, [role="main"]') || document.body
      );
    const mass = new Map(),
      sc = new Map();
    let total = 0;
    for (const [el, v] of leaves) {
      total += v;
      let l = 0;
      for (
        let a = el;
        a && a !== document.body && a !== document.documentElement;
        a = a.parentElement, l++
      ) {
        mass.set(a, (mass.get(a) || 0) + v);
        if (l)
          sc.set(
            a,
            (sc.get(a) || 0) + (l === 1 ? v : l === 2 ? v / 2 : v / (l * 3)),
          );
      }
    }
    let best = null,
      bs = 0;
    for (const [el, v] of sc) {
      const tl = txt(el).length || 1,
        s =
          v *
          (1 - Math.min(0.9, linkLen(el) / tl)) *
          (tokens(el).some((x) =>
            /^(article|post|entry|content|story|main|body|text|detail)$/.test(
              x,
            ),
          )
            ? 1.3
            : 1);
      if (s > bs) {
        bs = s;
        best = el;
      }
    }
    if (!best) return document.body;
    // bài có thể gồm nhiều khối anh em (nhiều truyện, nhiều mục): lấy phần tử nhỏ nhất chứa >= 70% lượng chữ của cả trang
    let cur = best;
    while (
      cur.parentElement &&
      cur.parentElement !== document.body &&
      (mass.get(cur) || 0) < total * 0.7
    )
      cur = cur.parentElement;
    const art = document.querySelector(
      'article, [itemprop="articleBody"], [role="main"], main',
    );
    if (
      art &&
      art !== cur &&
      txt(art).length > 400 &&
      cur.contains(art) === false &&
      art.contains(cur)
    )
      cur = art;
    return cur;
  }
  const bigSrc = (s) => {
    // chọn ảnh lớn nhất trong srcset
    let best = "",
      bw = -1;
    for (const part of String(s || "").split(",")) {
      const m = part.trim().split(/\s+/);
      if (!m[0]) continue;
      const w = parseFloat(m[1]) || 1;
      if (w > bw) {
        bw = w;
        best = m[0];
      }
    }
    return best;
  };
  const PH = /(^data:|blank|spacer|placeholder|1x1|pixel|transparent|loading)/i;
  function imgUrl(im) {
    const pic = im.closest("picture"),
      c = [];
    for (const a of [
      "data-original",
      "data-src",
      "data-lazy-src",
      "data-lazy",
      "data-url",
      "data-full",
      "data-large",
    ])
      c.push(im.getAttribute(a));
    c.push(
      bigSrc(im.getAttribute("data-srcset")),
      bigSrc(im.getAttribute("srcset")),
    );
    if (pic)
      for (const s of pic.querySelectorAll("source"))
        c.push(bigSrc(s.getAttribute("srcset")));
    c.push(im.currentSrc, im.getAttribute("src"));
    for (const x of c) {
      if (!x || (PH.test(x.slice(0, 40)) && /^data:/i.test(x))) continue;
      const u = abs(x);
      if (
        u &&
        !(PH.test(u.split("/").pop()) && /1x1|pixel|spacer|blank/i.test(u))
      )
        return u;
    }
    return "";
  }
  const flushRun = (run, out) => {
    // gom chữ/inline rời rạc thành đoạn <p>
    if (!run.length) return;
    const has = run.some((n) =>
      typeof n === "string" ? n.trim() : Array.isArray(n) && n[0] !== "br",
    );
    if (has) out.push(["p", {}, run.slice()]);
    run.length = 0;
  };
  function paras(kids) {
    if (!kids.some((k) => typeof k === "string")) return kids;
    const out = [],
      run = [];
    for (const k of kids) {
      if (typeof k === "string" || (Array.isArray(k) && INLINE.test(k[0])))
        run.push(k);
      else {
        flushRun(run, out);
        out.push(k);
      }
    }
    flushRun(run, out);
    return out;
  }
  const protectedEl = (n) => {
    const l = txt(n).length;
    return l > 800 && l > rootLen * 0.5;
  };
  function walk(el, out) {
    for (const n of el.childNodes) {
      if (nodes > LIMIT) return;
      if (n.nodeType === 3) {
        const t = n.nodeValue;
        if (t && t.trim()) out.push(t);
        continue;
      }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName.toLowerCase();
      if (
        DROP.test(tag) ||
        n.hidden ||
        n.getAttribute("aria-hidden") === "true"
      )
        continue;
      if (hidden(n)) continue;
      if (tokens(n).some((x) => JUNK.has(x)) && !protectedEl(n)) continue;
      nodes++;
      if (tag === "img" || tag === "picture") {
        const im = tag === "img" ? n : n.querySelector("img");
        if (!im) continue;
        const u = imgUrl(im);
        if (
          !u ||
          (im.complete && im.naturalWidth && im.naturalWidth < 50) ||
          (im.width && im.width <= 2)
        )
          continue;
        out.push(["img", { src: u, alt: im.alt || "" }, []]);
        continue;
      }
      const hasImg = !!n.querySelector("img");
      if (!hasImg && /^(ul|ol|div|section|table)$/.test(tag)) {
        const tl = txt(n).length;
        if (tl && tl < 1500 && linkLen(n) / tl > 0.8) continue;
      } // khối toàn liên kết (menu, bài liên quan)
      if (tag === "header" && txt(n).length < 200) continue;
      if (tag === "form" && txt(n).length < 600) continue;
      const kids = [];
      walk(n, kids);
      if (!KEEP.test(tag)) {
        out.push(
          ...(BLOCKBOX.test(tag) && tag !== "span" ? paras(kids) : kids),
        );
        continue;
      }
      if (!kids.length && !/^(br|hr)$/.test(tag)) continue;
      const at = {};
      if (tag === "a") {
        const h = abs(n.getAttribute("href"));
        if (h) at.href = h;
      }
      if (tag === "td" || tag === "th") {
        if (n.colSpan > 1) at.colspan = n.colSpan;
        if (n.rowSpan > 1) at.rowspan = n.rowSpan;
      }
      out.push([
        tag,
        at,
        /^(td|th|li|dd|blockquote)$/.test(tag) ? paras(kids) : kids,
      ]);
    }
  }
  const meta = (n) => {
    const m = document.querySelector(
      'meta[property="' + n + '"],meta[name="' + n + '"]',
    );
    return m ? (m.content || "").trim() : "";
  };
  on((m) => {
    if (!m || m.type !== "readerExtract") return;
    if (window !== window.top) return;
    try {
      const root = pickRoot();
      rootLen = txt(root).length;
      nodes = 0;
      let out = [];
      walk(root, out);
      out = paras(out);
      const h1 = root.querySelector("h1") || document.querySelector("h1");
      const title = (h1 && txt(h1)) || meta("og:title") || document.title || "";
      const hi = out.findIndex(
        (n, i) => i < 4 && Array.isArray(n) && n[0] === "h1",
      );
      if (hi >= 0) out.splice(hi, 1);
      if (rootLen < 150 || !out.length) return Promise.resolve({ ok: false });
      const tm = document.querySelector("time[datetime]");
      return Promise.resolve({
        ok: true,
        title,
        byline: meta("author") || meta("article:author"),
        site: meta("og:site_name") || location.hostname,
        date:
          meta("article:published_time") ||
          (tm && tm.getAttribute("datetime")) ||
          "",
        url: location.href,
        lang: document.documentElement.lang || "",
        dir: document.dir || "",
        content: out,
      });
    } catch (_) {
      return Promise.resolve({ ok: false });
    }
  });
})();
