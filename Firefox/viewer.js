// Onipat: trình xem ảnh (popup) — phóng/thu bằng chuột + bàn phím, kéo di chuyển, xoay/lật, tải ảnh, thông tin ảnh
const api = browser;
const $ = (id) => document.getElementById(id);
const t = (k, f, ...a) => WO_T(k, ...a) || f;
const P = new URLSearchParams(location.search);
const url = P.get("u") || "",
  ref = P.get("r") || "",
  ttl = P.get("t") || "";
const img = $("img"),
  stage = $("stage");
let nw = 0,
  nh = 0,
  sc = 1,
  tx = 0,
  ty = 0,
  rot = 0,
  fx = 1,
  fy = 1,
  fitSc = 1,
  STEP = 1.25,
  START = "fit";

const NS = "http://www.w3.org/2000/svg";
const PATH = {
  zin: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5M11 8v6M8 11h6",
  zout: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5M8 11h6",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  rr: "M21 12a9 9 0 11-3-6.7M21 4v5h-5",
  rl: "M3 12a9 9 0 103-6.7M3 4v5h5",
  fh: "M12 3v18M8 7l-5 5 5 5zM16 7l5 5-5 5z",
  fv: "M3 12h18M7 8l5-5 5 5zM7 16l5 5 5-5z",
  cp: "M8 8h12v12H8zM4 16V4h12",
  tab: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5",
  dl: "M12 4v10m0 0l-4-4m4 4l4-4M5 19h14",
  ok: "M5 12l5 5 9-9",
};
function icon(n) {
  const s = document.createElementNS(NS, "svg");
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
  p.setAttribute("d", PATH[n]);
  s.appendChild(p);
  return s;
}
function setBtn(id, ic, title, label) {
  const b = $(id);
  b.textContent = "";
  b.appendChild(icon(ic));
  if (label) b.appendChild(document.createTextNode(label));
  b.title = title || label || "";
}
setBtn("zin", "zin", t("vwZoomIn", "Phóng to (+)"));
setBtn("zout", "zout", t("vwZoomOut", "Thu nhỏ (−)"));
setBtn("fit", "fit", t("vwFit", "Vừa khung") + " (0)", t("vwFit", "Vừa khung"));
$("one").title = t("vwActual", "Kích thước thật (1)");
setBtn("rl", "rl", t("vwRotL", "Xoay trái") + " (Shift+R)");
setBtn("rr", "rr", t("vwRotR", "Xoay phải") + " (R)");
setBtn("fh", "fh", t("vwFlipH", "Lật ngang") + " (H)");
setBtn("fv", "fv", t("vwFlipV", "Lật dọc") + " (V)");
setBtn("cp", "cp", t("copyLink", "Sao chép"));
setBtn("tab", "tab", t("vwOpenTab", "Mở trong tab mới"));
setBtn("dl", "dl", t("downloadOne", "Tải") + " (S)", t("downloadOne", "Tải"));
$("title").textContent =
  ttl || url.replace(/^https?:\/\//, "").slice(0, 120) || "Onipat";
document.title = ttl || "Onipat";
$("src").textContent =
  t("vwSource", "Nguồn") + ": " + (/^data:/i.test(url) ? "data URL" : url);
$("src").title = url;

const dims = () => (rot % 180 ? [nh, nw] : [nw, nh]);
function place() {
  const [w, h] = dims();
  const X = tx + (w * sc) / 2 - nw / 2,
    Y = ty + (h * sc) / 2 - nh / 2;
  img.style.transform =
    "translate(" +
    X +
    "px," +
    Y +
    "px) rotate(" +
    rot +
    "deg) scale(" +
    fx * sc +
    "," +
    fy * sc +
    ")";
  $("pct").textContent = Math.round(sc * 100) + "%";
}
function clampPan() {
  const [w, h] = dims(),
    W = stage.clientWidth,
    H = stage.clientHeight,
    iw = w * sc,
    ih = h * sc,
    m = 40;
  tx = iw <= W ? (W - iw) / 2 : Math.min(m, Math.max(W - iw - m, tx));
  ty = ih <= H ? (H - ih) / 2 : Math.min(m, Math.max(H - ih - m, ty));
}
function fit() {
  const [w, h] = dims();
  if (!w) return;
  fitSc = Math.min(stage.clientWidth / w, stage.clientHeight / h, 1);
  sc = fitSc;
  tx = ty = 0;
  clampPan();
  place();
}
function zoomAt(f, cx, cy) {
  if (!nw) return;
  const ns = Math.min(32, Math.max(0.02, sc * f));
  if (ns === sc) return;
  const k = ns / sc;
  tx = cx - (cx - tx) * k;
  ty = cy - (cy - ty) * k;
  sc = ns;
  clampPan();
  place();
}
const zoomC = (f) => zoomAt(f, stage.clientWidth / 2, stage.clientHeight / 2);
const actual = () => zoomC(1 / sc);
const turn = (d) => {
  rot = (rot + d + 360) % 360;
  fit();
};
const flip = (ax) => {
  if (ax === "h") fx = -fx;
  else fy = -fy;
  place();
};

stage.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomAt(
      Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)),
      e.clientX - r.left,
      e.clientY - r.top,
    );
  },
  { passive: false },
);
let drag = null;
stage.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, tx, ty };
  stage.setPointerCapture(e.pointerId);
  stage.classList.add("drag");
});
stage.addEventListener("pointermove", (e) => {
  if (!drag) return;
  tx = drag.tx + e.clientX - drag.x;
  ty = drag.ty + e.clientY - drag.y;
  clampPan();
  place();
});
const end = () => {
  drag = null;
  stage.classList.remove("drag");
};
stage.addEventListener("pointerup", end);
stage.addEventListener("pointercancel", end);
stage.addEventListener("dblclick", (e) => {
  const r = stage.getBoundingClientRect();
  if (Math.abs(sc - 1) < 0.01) fit();
  else zoomAt(1 / sc, e.clientX - r.left, e.clientY - r.top);
});
addEventListener("resize", () => {
  if (Math.abs(sc - fitSc) < 1e-6) fit();
  else {
    clampPan();
    place();
  }
});
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key,
    st = 60;
  let used = true;
  if (k === "+" || k === "=") zoomC(STEP);
  else if (k === "-" || k === "_") zoomC(1 / STEP);
  else if (k === "0" || k === "f" || k === "F") fit();
  else if (k === "1") actual();
  else if (k === "r" || k === "R") turn(e.shiftKey ? -90 : 90);
  else if (k === "h" || k === "H") flip("h");
  else if (k === "v" || k === "V") flip("v");
  else if (k === "s" || k === "S") download();
  else if (k === "ArrowLeft") {
    tx += st;
    clampPan();
    place();
  } else if (k === "ArrowRight") {
    tx -= st;
    clampPan();
    place();
  } else if (k === "ArrowUp") {
    ty += st;
    clampPan();
    place();
  } else if (k === "ArrowDown") {
    ty -= st;
    clampPan();
    place();
  } else if (k === "Escape") window.close();
  else used = false;
  if (used) e.preventDefault();
});
$("zin").addEventListener("click", () => zoomC(STEP));
$("zout").addEventListener("click", () => zoomC(1 / STEP));
$("fit").addEventListener("click", fit);
$("one").addEventListener("click", actual);
$("rl").addEventListener("click", () => turn(-90));
$("rr").addEventListener("click", () => turn(90));
$("fh").addEventListener("click", () => flip("h"));
$("fv").addEventListener("click", () => flip("v"));
$("tab").addEventListener("click", () => {
  if (url) api.tabs.create({ url });
});
$("cp").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(url);
    setBtn("cp", "ok", t("vwCopied", "Đã sao chép"));
    setTimeout(() => setBtn("cp", "cp", t("copyLink", "Sao chép")), 1200);
  } catch (_) {}
});
async function download() {
  if (!url) return;
  if (/^(data|blob):/i.test(url)) {
    const a = document.createElement("a");
    a.href = url;
    a.download = "onipat-" + Date.now();
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  try {
    await api.runtime.sendMessage({
      type: "dl",
      url,
      referer: ref,
      kind: "image",
    });
    setBtn("dl", "ok", "", t("downloadOne", "Tải"));
    setTimeout(
      () =>
        setBtn(
          "dl",
          "dl",
          t("downloadOne", "Tải") + " (S)",
          t("downloadOne", "Tải"),
        ),
      1500,
    );
  } catch (_) {}
}
$("dl").addEventListener("click", download);

// ---- tải ảnh thành blob: lấy dung lượng/định dạng, phân tích màu; chặn hotlink thì nhờ background kèm Referer ----
async function getBlob() {
  try {
    const r = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "force-cache",
    });
    if (r.ok) return await r.blob();
  } catch (_) {}
  const r = await api.runtime.sendMessage({
    type: "proxyFetch",
    url,
    referer: ref,
  });
  if (r && r.success) return await (await fetch(r.data)).blob();
  throw new Error("load");
}
const fmtSize = (b) =>
  b > 1048576
    ? (b / 1048576).toFixed(2) + " MB"
    : Math.max(1, Math.round(b / 1024)) + " KB";
function dpiOf(u8) {
  // đọc mật độ điểm ảnh từ JFIF (JPEG) hoặc pHYs (PNG)
  try {
    if (
      u8[0] === 0xff &&
      u8[1] === 0xd8 &&
      u8[2] === 0xff &&
      u8[3] === 0xe0 &&
      u8[6] === 0x4a
    ) {
      const unit = u8[13],
        x = (u8[14] << 8) | u8[15];
      return unit === 1 ? x : unit === 2 ? Math.round(x * 2.54) : 0;
    }
    if (u8[0] === 0x89 && u8[1] === 0x50) {
      let p = 8;
      while (p + 12 < u8.length && p < 4096) {
        const len =
            ((u8[p] << 24) |
              (u8[p + 1] << 16) |
              (u8[p + 2] << 8) |
              u8[p + 3]) >>>
            0,
          ty = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
        if (ty === "pHYs") {
          const ppm =
            ((u8[p + 8] << 24) |
              (u8[p + 9] << 16) |
              (u8[p + 10] << 8) |
              u8[p + 11]) >>>
            0;
          return u8[p + 16] === 1 ? Math.round(ppm * 0.0254) : 0;
        }
        if (ty === "IDAT") break;
        p += 12 + len;
      }
    }
  } catch (_) {}
  return 0;
}
function colorMode(im) {
  // RGB / thang xám, có hay không kênh trong suốt
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, 64, 64);
    const d = x.getImageData(0, 0, 64, 64).data;
    let gray = true,
      alpha = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 250) alpha = true;
      if (Math.abs(d[i] - d[i + 1]) > 6 || Math.abs(d[i + 1] - d[i + 2]) > 6)
        gray = false;
    }
    return (
      (gray ? t("vwGray", "Thang xám") : "RGB") +
      (alpha ? " + " + t("vwAlpha", "trong suốt") : "")
    );
  } catch (_) {
    return "";
  }
}
async function start() {
  try {
    const v = Object.assign({}, WO_DEFAULTS, await api.storage.local.get(null));
    STEP = Number(v.viewerStep) || 1.25;
    START = v.viewerStart;
    if (v.viewerBg === "black") stage.style.background = "#000";
    else if (v.viewerBg === "checker") stage.classList.add("checker");
    if (v.viewerStatus === false) $("status").style.display = "none";
  } catch (_) {}
  if (!url) {
    $("msg").textContent = t("vwErr", "Không tải được ảnh");
    return;
  }
  $("msg").textContent = t("loadingText", "Đang tải...");
  let blob;
  try {
    blob = /^(data|blob):/i.test(url)
      ? await (await fetch(url)).blob()
      : await getBlob();
  } catch (_) {
    $("msg").textContent = t("vwErr", "Không tải được ảnh");
    return;
  }
  const dpi = dpiOf(new Uint8Array(await blob.slice(0, 4200).arrayBuffer()));
  img.onload = () => {
    nw = img.naturalWidth;
    nh = img.naturalHeight;
    img.width = nw;
    img.height = nh;
    img.style.display = "block";
    $("msg").textContent = "";
    fit();
    if (START === "actual") {
      sc = 1;
      const [w, h] = dims();
      tx = (stage.clientWidth - w) / 2;
      ty = (stage.clientHeight - h) / 2;
      clampPan();
      place();
    }
    const mp = (nw * nh) / 1e6,
      type = (blob.type.split("/")[1] || "")
        .replace("svg+xml", "svg")
        .replace("jpeg", "jpg")
        .toUpperCase();
    const parts = [
      nw + " × " + nh + " px",
      mp >= 0.1 ? mp.toFixed(mp >= 10 ? 1 : 2) + " MP" : "",
      dpi ? dpi + " DPI" : "",
      colorMode(img),
      [type, fmtSize(blob.size)].filter(Boolean).join(" · "),
    ];
    $("meta").textContent = parts.filter(Boolean).join("  |  ");
  };
  img.onerror = () => {
    $("msg").textContent = t("vwErr", "Không tải được ảnh");
  };
  img.src = URL.createObjectURL(blob);
}
start();
