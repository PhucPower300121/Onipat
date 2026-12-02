const api = browser;
const $ = (id) => document.getElementById(id);
const t = (k, f, ...a) => WO_T(k, ...a) || f;
const KINDS = [
  ["image", "tabImage", "Ảnh"],
  ["video", "tabVideo", "Video"],
  ["audio", "tabAudio", "Âm thanh"],
  ["model", "tabModel", "3D"],
];
const ICON = { video: "▶", audio: "♪", model: "◇", image: "▣" };
let tabId = 0,
  pageUrl = "",
  kind = "image",
  items = [];
const cards = new Map(); // job id -> {bar,btn}

$("title").textContent = t("pageTitle", "Media trên trang");
$("all").textContent = t("downloadAllButton", "Tải tất cả");
$("all").className = "pri";
$("refresh").textContent = t("refreshButton", "Quét lại");

function renderTabs() {
  const box = $("tabs");
  box.textContent = "";
  for (const [k, key, def] of KINDS) {
    const b = document.createElement("button");
    b.textContent =
      t(key, def) + " (" + items.filter((i) => i.kind === k).length + ")";
    b.className = k === kind ? "on" : "";
    b.addEventListener("click", () => {
      kind = k;
      render();
    });
    box.appendChild(b);
  }
}
function thumbFor(it, box) {
  if (it.kind === "image" || it.thumb) {
    const img = document.createElement("img");
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.src = it.kind === "image" ? it.url : it.thumb;
    let tried = false;
    img.addEventListener("error", async () => {
      // hotlink bị chặn: nhờ background tải kèm Referer rồi trả dạng data URL
      if (tried) {
        box.textContent = ICON.image;
        return;
      }
      tried = true;
      try {
        const r = await api.runtime.sendMessage({
          type: "proxyFetch",
          url: img.src,
          referer: pageUrl,
        });
        if (r && r.success) img.src = r.data;
        else box.textContent = ICON.image;
      } catch (_) {
        box.textContent = ICON.image;
      }
    });
    box.appendChild(img);
  } else box.textContent = ICON[it.kind] || "?";
}
async function startDl(it, card) {
  if (it.local) {
    await api.tabs.sendMessage(tabId, { type: "saveGlb" }, { frameId: 0 });
    return;
  }
  const r = await api.runtime.sendMessage({
    type: "dl",
    url: it.url,
    referer: pageUrl,
    kind: it.kind,
  });
  if (r && r.id) cards.set(r.id, card);
}
const svc = (k, o, fr) =>
  api.tabs.sendMessage(tabId, Object.assign({ type: k }, o), {
    frameId: fr || 0,
  });
function openFormats(it, card) {
  // popup chọn định dạng, y như menu tải của thanh media
  const old = document.querySelector(".ov");
  if (old) old.remove();
  const ov = document.createElement("div");
  ov.className = "ov";
  const pn = document.createElement("div");
  pn.className = "panel";
  const hd = document.createElement("div");
  hd.className = "ph";
  const ti = document.createElement("span");
  ti.textContent = it.title || it.url || "Media";
  const cl = document.createElement("button");
  cl.textContent = "✕";
  cl.addEventListener("click", () => ov.remove());
  hd.append(ti, cl);
  const tabs = document.createElement("div");
  tabs.className = "ptabs";
  const opt = document.createElement("label");
  opt.className = "opt";
  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = true;
  opt.append(cb, document.createTextNode(t("withAudio", "Kèm âm thanh")));
  const list = document.createElement("div");
  list.className = "plist";
  let tab = it.kind === "audio" ? "audio" : "video",
    withAudio = true,
    data = null,
    lang = "";
  const tb = {};
  for (const [k, n] of [
    ["video", t("dlTabVideo", "Video")],
    ["audio", t("dlTabAudio", "Âm thanh")],
    ["subs", t("dlTabSubs", "Phụ đề")],
  ]) {
    const b = document.createElement("button");
    b.textContent = n;
    tb[k] = b;
    b.addEventListener("click", () => {
      tab = k;
      render();
    });
    tabs.appendChild(b);
  }
  cb.addEventListener("change", () => {
    withAudio = cb.checked;
    render();
  });
  const row = (a, b, fn) => {
    const r = document.createElement("button");
    r.className = "prow";
    const x = document.createElement("b");
    x.textContent = a;
    const y = document.createElement("span");
    y.textContent = b || "";
    r.append(x, y);
    r.addEventListener("click", fn);
    list.appendChild(r);
  };
  function render() {
    for (const k in tb) tb[k].className = k === tab ? "on" : "";
    opt.hidden = tab !== "video";
    list.textContent = "";
    if (!data) {
      const d = document.createElement("div");
      d.className = "empty";
      d.textContent = t("findingStreams", "Đang tìm luồng...");
      list.appendChild(d);
      return;
    }
    const items =
      tab === "video" ? (withAudio ? data.video : data.vonly) : data[tab];
    if (data.err && tab !== "subs") {
      const d = document.createElement("div");
      d.className = "empty";
      d.textContent = data.err;
      list.appendChild(d);
    }
    for (const f of items)
      row(f.label, f.note, async () => {
        ov.remove();
        const r = await api.runtime.sendMessage({
          type: "dl2",
          item: f,
          title: data.title || it.title || "",
          referer: pageUrl,
        });
        if (r && r.id) cards.set(r.id, card);
      });
    if (!list.firstChild) {
      const d = document.createElement("div");
      d.className = "empty";
      d.textContent =
        tab === "subs"
          ? t("noSubs", "Không tìm thấy phụ đề")
          : t(
              "noStreamsScan",
              "Chưa bắt được luồng. Hãy phát vài giây rồi thử lại",
            );
      list.appendChild(d);
    }
  }
  pn.append(hd, tabs, opt, list);
  ov.appendChild(pn);
  document.body.appendChild(ov);
  ov.addEventListener("click", (e) => {
    if (e.target === ov) ov.remove();
  });
  render();
  svc(
    "formats",
    {
      kind: it.kind,
      src:
        it.url && !it.yt && !it.sc && !it.ok && /^https?:/i.test(it.url)
          ? it.url
          : "",
      track: it.sc ? it.url : "",
    },
    it.frameId,
  ).then(
    (d) => {
      data = d || { video: [], vonly: [], audio: [], subs: [] };
      render();
    },
    () => {
      data = { video: [], vonly: [], audio: [], subs: [] };
      render();
    },
  );
}

// ---- bộ lọc ảnh: kích cỡ tối thiểu, màu chủ đạo (16 màu), nguồn ----
const PAL = [
  ["black", 0, 0, 0],
  ["dgray", 64, 64, 64],
  ["gray", 128, 128, 128],
  ["lgray", 192, 192, 192],
  ["white", 255, 255, 255],
  ["red", 220, 40, 40],
  ["orange", 255, 140, 0],
  ["yellow", 245, 220, 30],
  ["lime", 130, 220, 40],
  ["green", 30, 140, 50],
  ["teal", 0, 128, 128],
  ["cyan", 40, 210, 230],
  ["blue", 40, 80, 220],
  ["purple", 130, 50, 170],
  ["pink", 245, 130, 180],
  ["brown", 120, 70, 30],
];
let fMin = 0,
  fCol = "",
  fSrc = "",
  rtok = 0,
  shown = [];
const originOf = (u) => {
  try {
    return new URL(u).origin;
  } catch (_) {
    return "";
  }
};
const sameOrigin = (it) =>
  /^data:/i.test(it.url || "") ||
  (!!originOf(it.url) && originOf(it.url) === originOf(pageUrl));
const loadImg = (src) =>
  new Promise((res) => {
    const i = new Image();
    i.referrerPolicy = "no-referrer";
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
const viaBg = async (url) => {
  try {
    const r = await api.runtime.sendMessage({
      type: "proxyFetch",
      url,
      referer: pageUrl,
    });
    return r && r.success ? await loadImg(r.data) : null;
  } catch (_) {
    return null;
  }
};
function colorOf(img) {
  // ném lỗi nếu canvas bị tainted (ảnh khác nguồn không có CORS)
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, 32, 32);
  const d = x.getImageData(0, 0, 32, 32).data,
    cnt = new Array(PAL.length).fill(0);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    let b = 0,
      bd = 1e9;
    for (let k = 0; k < PAL.length; k++) {
      const p = PAL[k],
        dr = d[i] - p[1],
        dg = d[i + 1] - p[2],
        db = d[i + 2] - p[3],
        s = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (s < bd) {
        bd = s;
        b = k;
      }
    }
    cnt[b]++;
  }
  let m = 0;
  for (let k = 1; k < cnt.length; k++) if (cnt[k] > cnt[m]) m = k;
  return cnt[m] ? PAL[m][0] : "none";
}
async function probe(it, needCol) {
  if (it._ok === false || (it._ok && (!needCol || it._col))) return;
  let viaB = false,
    img = await loadImg(it.url);
  if (!img) {
    img = await viaBg(it.url);
    viaB = true;
  }
  if (!img) {
    it._ok = false;
    return;
  }
  it._w = img.naturalWidth || img.width || 0;
  it._h = img.naturalHeight || img.height || 0;
  it._ok = true;
  if (!needCol || it._col) return;
  try {
    it._col = colorOf(img);
  } catch (_) {
    const i2 = viaB ? null : await viaBg(it.url);
    try {
      it._col = i2 ? colorOf(i2) : "none";
    } catch (_) {
      it._col = "none";
    }
  }
}
async function runProbe(list, needCol, tok) {
  let i = 0,
    n = 0;
  const worker = async () => {
    while (i < list.length && tok === rtok) {
      await probe(list[i++], needCol);
      $("fcnt").textContent = t(
        "filterAnalyzing",
        "Đang phân tích ảnh $1/$2...",
        ++n,
        list.length,
      );
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}
async function applyFilters(list, tok) {
  let out = list;
  if (fSrc) out = out.filter((it) => (fSrc === "same") === sameOrigin(it));
  if (fMin > 0 || fCol) {
    const needCol = !!fCol;
    const need = out.filter(
      (it) => it._ok !== false && !(it._ok && (!needCol || it._col)),
    );
    if (need.length) await runProbe(need, needCol, tok);
    if (tok !== rtok) return out;
    out = out.filter(
      (it) =>
        (!(fMin > 0) ||
          !it._ok ||
          !(Math.max(it._w, it._h) > 0) ||
          Math.max(it._w, it._h) >= fMin) &&
        (!needCol || it._col === fCol),
    );
  }
  $("fcnt").textContent =
    out.length !== list.length
      ? t("filterCount", "$1 / $2 ảnh", out.length, list.length)
      : "";
  return out;
}
(function initFilters() {
  const mn = $("fmin");
  mn.placeholder = t("filterMinSize", "Kích cỡ tối thiểu (px)");
  mn.title = t(
    "filterMinHint",
    "Loại ảnh có cạnh lớn nhất nhỏ hơn giá trị này (giúp bỏ icon)",
  );
  const add = (sel, v, text) => {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = text;
    sel.appendChild(o);
    return o;
  };
  // danh sách màu tự dựng (không dùng <select>) để giữ nền riêng của từng màu khi rê chuột
  const cb = $("fcolb"),
    cp = $("fcolp");
  const ink = (r, g, b) =>
    (r * 299 + g * 587 + b * 114) / 1000 > 140 ? "#000" : "#fff";
  const pick = (id, label, rgb) => {
    fCol = id;
    cb.textContent = label;
    cb.style.backgroundColor = rgb ? "rgb(" + rgb.join(",") + ")" : "";
    cb.style.color = rgb ? ink(...rgb) : "";
    cp.hidden = true;
    render();
  };
  const item = (id, label, rgb) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "copt" + (rgb ? "" : " all");
    b.textContent = label;
    if (rgb) {
      b.style.backgroundColor = "rgb(" + rgb.join(",") + ")";
      b.style.color = ink(...rgb);
    }
    b.addEventListener("click", () => pick(id, label, rgb));
    cp.appendChild(b);
  };
  const allLabel = t("filterAllColors", "Tất cả màu");
  cb.textContent = allLabel;
  item("", allLabel, null);
  for (const [id, r, g, b] of PAL) item(id, t("col_" + id, id), [r, g, b]);
  cb.addEventListener("click", (e) => {
    e.stopPropagation();
    cp.hidden = !cp.hidden;
  });
  document.addEventListener("click", (e) => {
    if (!cp.contains(e.target)) cp.hidden = true;
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") cp.hidden = true;
  });
  const ss = $("fsrc");
  add(ss, "", t("filterSrcAll", "Tất cả nguồn"));
  add(ss, "same", t("filterSrcSame", "Chỉ cùng nguồn với trang"));
  add(ss, "diff", t("filterSrcDiff", "Chỉ khác nguồn với trang"));
  let tm = 0;
  mn.addEventListener("input", () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      fMin = Math.max(0, parseInt(mn.value, 10) || 0);
      render();
    }, 300);
  });
  ss.addEventListener("change", () => {
    fSrc = ss.value;
    render();
  });
})();
async function render() {
  const tok = ++rtok;
  renderTabs();
  $("filters").hidden = kind !== "image";
  let cur = items.filter((i) => i.kind === kind);
  if (kind === "image") {
    cur = await applyFilters(cur, tok);
    if (tok !== rtok) return;
  } else $("fcnt").textContent = "";
  shown = cur;
  const list = $("list");
  list.textContent = "";
  $("all").disabled = !cur.length;
  if (!cur.length) {
    const d = document.createElement("div");
    d.className = "empty";
    d.textContent = t("noImages", "Không tìm thấy media trên trang.");
    list.appendChild(d);
    return;
  }
  for (const it of cur) {
    const card = document.createElement("div");
    card.className = "card";
    const th = document.createElement("div");
    th.className = "thumb";
    thumbFor(it, th);
    th.style.cursor = it.url ? "pointer" : "default";
    th.addEventListener("click", () => {
      if (it.url) api.tabs.create({ url: it.url });
    });
    const s = document.createElement("div");
    s.className = "s src";
    s.className = "src";
    s.textContent = it.title || it.url;
    s.title = it.url;
    const bar = document.createElement("div");
    bar.className = "bar";
    const fill = document.createElement("i");
    bar.appendChild(fill);
    const row = document.createElement("div");
    row.className = "row";
    const dl = document.createElement("button");
    dl.textContent = t("downloadOne", "Tải");
    const vw = document.createElement("button");
    {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      for (const [k, v] of [
        ["viewBox", "0 0 24 24"],
        ["width", "14"],
        ["height", "14"],
        ["fill", "none"],
        ["stroke", "currentColor"],
        ["stroke-width", "2"],
        ["stroke-linecap", "round"],
        ["stroke-linejoin", "round"],
      ])
        s.setAttribute(k, v);
      const pa = document.createElementNS("http://www.w3.org/2000/svg", "path");
      pa.setAttribute(
        "d",
        "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5M11 8v6M8 11h6",
      );
      s.appendChild(pa);
      vw.appendChild(s);
    }
    vw.title = t("vwView", "Xem ảnh");
    vw.addEventListener("click", () =>
      api.runtime.sendMessage({
        type: "openViewer",
        url: it.url,
        referer: pageUrl,
        title: it.title || "",
      }),
    );
    const cp = document.createElement("button");
    cp.textContent = t("copyLink", "Sao chép");
    card._fill = fill;
    card._dl = dl;
    dl.addEventListener("click", () =>
      it.kind === "video" || it.kind === "audio"
        ? openFormats(it, card)
        : startDl(it, card),
    );
    cp.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(it.url);
        cp.textContent = "✓";
        setTimeout(() => (cp.textContent = t("copyLink", "Sao chép")), 1200);
      } catch (_) {}
    });
    if (it.local || !it.url) cp.disabled = true;
    row.append(
      ...(it.kind === "image" && it.url && !it.local ? [vw] : []),
      dl,
      cp,
    );
    card.append(th, s, bar, row);
    list.appendChild(card);
    it._card = card;
  }
}
async function scan() {
  $("status").textContent = t("loadingText", "Đang quét...");
  try {
    const r = await api.tabs.sendMessage(
      tabId,
      { type: "scan" },
      { frameId: 0 },
    );
    pageUrl = r.pageUrl;
    items = r.items || [];
    try {
      // iframe YouTube đang/đã phát
      const fr =
        (await api.runtime.sendMessage({ type: "ytFrames", tabId })) || {};
      for (const [fid, f] of Object.entries(fr)) {
        if (
          +fid === 0 ||
          !f.id ||
          items.some((i) => i.ytId === f.id || (i.url || "").includes(f.id))
        )
          continue;
        if (f.site === "ok")
          items.unshift({
            kind: "video",
            url: "https://ok.ru/video/" + f.id,
            title: f.title || "ok.ru " + f.id,
            thumb: f.thumb || "",
            ok: true,
            ytId: f.id,
            frameId: +fid,
          });
        else
          items.unshift({
            kind: "video",
            url: "https://www.youtube.com/watch?v=" + f.id,
            title: f.title || "YouTube " + f.id,
            thumb: "https://i.ytimg.com/vi/" + f.id + "/hqdefault.jpg",
            yt: true,
            ytId: f.id,
            frameId: +fid,
          });
      }
    } catch (_) {}
    $("status").textContent = (r.title || "") + " — " + items.length;
    if (!items.some((i) => i.kind === kind))
      kind = (KINDS.find(([k]) => items.some((i) => i.kind === k)) ||
        KINDS[0])[0];
  } catch (e) {
    items = [];
    $("status").textContent =
      t("scanError", "Lỗi khi quét") +
      ": " +
      t("scanBlocked", "trang này không cho phép quét");
  }
  render();
}
api.runtime.onMessage.addListener((m) => {
  if (!m || m.type !== "dlProgress") return;
  const c = cards.get(m.id);
  if (!c) return;
  if (m.state === "done") {
    c._fill.style.width = "100%";
    c._dl.textContent = "✓";
  } else if (m.state === "error") {
    c._dl.textContent = "✗";
    c._dl.title = m.error || "";
  } else if (m.state === "canceled") {
    c._dl.textContent = "⊘";
    c._dl.title = t("dlCanceled", "Đã huỷ");
    c._fill.style.width = "0";
  } else if (m.size)
    c._fill.style.width = Math.min(100, (m.done / m.size) * 100) + "%";
});
$("refresh").addEventListener("click", scan);
$("all").addEventListener("click", async () => {
  const cur = shown.filter((i) => !i.local && i.url && !i.yt && !i.sc && !i.ok);
  $("all").disabled = true;
  let n = 0;
  for (const it of cur) {
    await startDl(it, it._card);
    $("status").textContent = ++n + "/" + cur.length;
    await new Promise((r) => setTimeout(r, 150));
  }
});
(async () => {
  const p = new URLSearchParams(location.search);
  tabId = parseInt(p.get("tabId"), 10);
  if (!tabId) {
    const [a] = await api.tabs.query({ active: true, currentWindow: true });
    tabId = a && a.id;
  }
  if (!tabId) {
    $("status").textContent = t("emptyTab", "Không tìm thấy tab hiện tại.");
    return;
  }
  scan();
})();
