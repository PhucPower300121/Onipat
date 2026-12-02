// Onipat: công cụ nhà phát triển bản nhẹ — kiểm tra phần tử, màu, font, đường kẻ căn chỉnh bố cục
(() => {
  "use strict";
  if (window !== window.top) return;
  const api = browser;
  const on =
    typeof WO_onMessage === "function"
      ? WO_onMessage
      : (fn) => api.runtime.onMessage.addListener(fn);
  let ui = null;
  on((m) => {
    if (m && m.type === "devToggle") {
      ui ? close() : open();
      return Promise.resolve({ ok: true });
    }
  });

  // ---------- chuỗi giao diện ----------
  const L = {
    vi: {
      title: "Công cụ dev",
      pick: "Chọn phần tử",
      picking: "Đang chọn… (Esc để dừng)",
      tEls: "Phần tử",
      tStyle: "Style",
      tCss: "CSS",
      tColor: "Màu",
      tFont: "Font",
      tLayout: "Bố cục",
      tAudit: "Kiểm tra",
      tTools: "Công cụ",
      none: 'Chưa chọn phần tử nào. Bấm "Chọn phần tử" rồi bấm vào một phần tử trên trang, hoặc chọn trong cây bên dưới.',
      parent: "Cha",
      child: "Con",
      prev: "Trước",
      next: "Sau",
      size: "Kích thước",
      pos: "Vị trí",
      box: "Hộp (margin / border / padding)",
      attrs: "Thuộc tính",
      a11y: "Truy cập",
      contrast: "Độ tương phản",
      cpSel: "Sao chép selector",
      cpHtml: "Sao chép HTML",
      hide: "Ẩn",
      del: "Xoá",
      scroll: "Cuộn tới",
      tree: "Cây DOM",
      details: "Chi tiết",
      editHtml: "Sửa HTML của phần tử",
      applyHtml: "Áp dụng HTML",
      addAttr: '+ thuộc tính="giá trị"',
      rules: "Quy tắc",
      computed: "Tính toán",
      filter: "Lọc…",
      elStyle: "element.style",
      myRules: "Quy tắc của bạn",
      matched: "Quy tắc khớp",
      newRule: "Thêm quy tắc mới",
      ruleSel: "selector, vd: test hoặc .btn:hover",
      addRule: "Thêm",
      addProp: "+ thuộc tính: giá trị",
      blocked: "stylesheet khác nguồn không đọc được",
      badSel: "Selector không hợp lệ",
      cssTitle: "CSS tuỳ chỉnh (áp dụng ngay lên trang)",
      cssHint: "Viết CSS bất kỳ, ví dụ:  test { color: red; }",
      clear: "Xoá hết",
      copyAll: "Sao chép",
      copied: "Đã sao chép",
      text: "Chữ",
      bg: "Nền",
      border: "Viền",
      eye: "Lấy màu trên màn hình",
      scanC: "Quét bảng màu trang",
      palette: "Bảng màu của trang",
      scanF: "Quét font của trang",
      usedFont: "Font thực tế",
      stack: "Danh sách font",
      webFonts: "Web font đã khai báo",
      chars: "ký tự",
      loaded: "đã tải",
      notLoaded: "chưa tải",
      gEdges: "Kéo dài các cạnh (nét đứt)",
      gCenter: "Đường tâm",
      gBox: "Khung nội dung và padding",
      gDist: "Khoảng cách tới phần tử đang trỏ",
      gOutline: "Viền nét đứt mọi phần tử",
      gGrid: "Chia ô trong phần tử",
      cols: "Cột",
      rows: "Hàng",
      side: "Đổi bên",
      close: "Đóng",
      fmt: "Định dạng màu",
      default: "mặc định",
      pass: "Đạt",
      fail: "Không đạt",
      largeText: "chữ lớn",
      normalText: "chữ thường",
      role: "Vai trò",
      name: "Tên",
      focus: "Focus được",
      yes: "có",
      no: "không",
      fam: "Họ font",
      weight: "Độ đậm",
      fsize: "Cỡ",
      lh: "Dòng",
      ls: "Giãn chữ",
      runAudit: "Chạy kiểm tra",
      meta: "Thông tin trang",
      headings: "Cấu trúc tiêu đề",
      noH1: "Không có h1",
      multiH1: "Có nhiều h1",
      skipH: "Nhảy cấp tiêu đề",
      imgNoAlt: "Ảnh thiếu alt",
      linkEmpty: "Liên kết không có chữ/nhãn",
      btnEmpty: "Nút không có tên",
      inputNoLabel: "Ô nhập không có nhãn",
      dupId: "ID bị trùng",
      ok: "Không phát hiện lỗi",
      ruler: "Thước đo (kéo trên trang)",
      edit: "Sửa chữ trực tiếp trên trang",
      noCss: "Tắt CSS của trang",
      images: "Ảnh trên trang",
      storage: "Lưu trữ của trang",
      open: "Mở",
      delKey: "Xoá",
      clearAll: "Xoá hết",
      cookies: "Cookie (chỉ xem)",
      natural: "gốc",
      shown: "hiển thị",
      rulerHint: "Kéo chuột trên trang để đo",
    },
    en: {
      title: "Dev tools",
      pick: "Pick element",
      picking: "Picking… (Esc to stop)",
      tEls: "Elements",
      tStyle: "Style",
      tCss: "CSS",
      tColor: "Colors",
      tFont: "Fonts",
      tLayout: "Layout",
      tAudit: "Audit",
      tTools: "Tools",
      none: 'No element selected. Press "Pick element" and click an element on the page, or choose one in the tree below.',
      parent: "Parent",
      child: "Child",
      prev: "Prev",
      next: "Next",
      size: "Size",
      pos: "Position",
      box: "Box (margin / border / padding)",
      attrs: "Attributes",
      a11y: "Accessibility",
      contrast: "Contrast",
      cpSel: "Copy selector",
      cpHtml: "Copy HTML",
      hide: "Hide",
      del: "Delete",
      scroll: "Scroll to",
      tree: "DOM tree",
      details: "Details",
      editHtml: "Edit element HTML",
      applyHtml: "Apply HTML",
      addAttr: '+ attribute="value"',
      rules: "Rules",
      computed: "Computed",
      filter: "Filter…",
      elStyle: "element.style",
      myRules: "Your rules",
      matched: "Matched rules",
      newRule: "Add new rule",
      ruleSel: "selector, e.g. test or .btn:hover",
      addRule: "Add",
      addProp: "+ property: value",
      blocked: "cross-origin stylesheets cannot be read",
      badSel: "Invalid selector",
      cssTitle: "Custom CSS (applied to the page instantly)",
      cssHint: "Write any CSS, e.g.  test { color: red; }",
      clear: "Clear",
      copyAll: "Copy",
      copied: "Copied",
      text: "Text",
      bg: "Background",
      border: "Border",
      eye: "Pick color from screen",
      scanC: "Scan page palette",
      palette: "Page palette",
      scanF: "Scan page fonts",
      usedFont: "Font in use",
      stack: "Font stack",
      webFonts: "Declared web fonts",
      chars: "chars",
      loaded: "loaded",
      notLoaded: "not loaded",
      gEdges: "Extend edges (dashed)",
      gCenter: "Center lines",
      gBox: "Content and padding boxes",
      gDist: "Distance to hovered element",
      gOutline: "Dashed outline on all elements",
      gGrid: "Split element into cells",
      cols: "Cols",
      rows: "Rows",
      side: "Switch side",
      close: "Close",
      fmt: "Color format",
      default: "default",
      pass: "Pass",
      fail: "Fail",
      largeText: "large text",
      normalText: "normal text",
      role: "Role",
      name: "Name",
      focus: "Focusable",
      yes: "yes",
      no: "no",
      fam: "Family",
      weight: "Weight",
      fsize: "Size",
      lh: "Line",
      ls: "Spacing",
      runAudit: "Run audit",
      meta: "Page info",
      headings: "Heading outline",
      noH1: "No h1",
      multiH1: "Multiple h1",
      skipH: "Skipped heading level",
      imgNoAlt: "Images without alt",
      linkEmpty: "Links without text/label",
      btnEmpty: "Buttons without a name",
      inputNoLabel: "Inputs without a label",
      dupId: "Duplicate IDs",
      ok: "No issues found",
      ruler: "Ruler (drag on page)",
      edit: "Edit page text in place",
      noCss: "Disable page CSS",
      images: "Images on page",
      storage: "Page storage",
      open: "Open",
      delKey: "Delete",
      clearAll: "Clear all",
      cookies: "Cookies (read-only)",
      natural: "natural",
      shown: "shown",
      rulerHint: "Drag on the page to measure",
    },
    ja: {
      title: "開発ツール",
      pick: "要素を選択",
      picking: "選択中…（Esc で終了）",
      tEls: "要素",
      tStyle: "スタイル",
      tCss: "CSS",
      tColor: "色",
      tFont: "フォント",
      tLayout: "レイアウト",
      tAudit: "検査",
      tTools: "ツール",
      copied: "コピーしました",
      close: "閉じる",
      side: "左右切替",
      pick2: "",
    },
  };

  Object.assign(L.vi, {
    tCon: "Console",
    tNet: "Mạng",
    conAll: "Tất cả",
    conErr: "Lỗi",
    conWarn: "Cảnh báo",
    conInfo: "Thông tin",
    conLog: "Log",
    conClear: "Xoá",
    conFilter: "Lọc console…",
    conPrompt: "Nhập lệnh JavaScript…",
    conTip:
      "$0 = phần tử đang chọn · $ = querySelector · $$ = querySelectorAll · Tab để hoàn thành",
    conEmpty:
      'Chưa có log nào. Log được ghi từ lúc mở bảng này (bật "Ghi từ lúc tải trang" trong cài đặt để có log sớm hơn).',
    netAll: "Tất cả",
    netDoc: "Trang",
    netFetch: "Fetch/XHR",
    netJs: "JS",
    netCss: "CSS",
    netImg: "Ảnh",
    netFont: "Font",
    netMedia: "Media",
    netOther: "Khác",
    netErrOnly: "Chỉ lỗi",
    netClear: "Xoá",
    netFilter: "Lọc URL…",
    netCount: "request",
    netTransfer: "đã tải",
    netEmpty: "Chưa có request nào.",
    nName: "Tên",
    nStatus: "TT",
    nType: "Loại",
    nSize: "Kích cỡ",
    nTime: "Thời gian",
    nUrl: "URL",
    nMethod: "Phương thức",
    nProto: "Giao thức",
    nInit: "Nguồn",
    nTransfer: "Tải về",
    nEncoded: "Nén",
    nDecoded: "Giải nén",
    timing: "Thời gian chi tiết",
    reqH: "Header yêu cầu",
    resH: "Header phản hồi",
    reqBody: "Nội dung gửi",
    preview: "Nội dung phản hồi",
    cpUrl: "Sao chép URL",
    cpCurl: "Sao chép cURL",
    openUrl: "Mở",
    noDetail: "Header/nội dung chỉ có với fetch/XHR gọi sau khi mở bảng này.",
    cache: "cache",
    pending: "đang chờ",
    failed: "lỗi mạng",
    tRedirect: "Chuyển hướng",
    tDns: "DNS",
    tConnect: "Kết nối",
    tSsl: "SSL",
    tWait: "Chờ phản hồi",
    tDownload: "Tải xuống",
  });
  Object.assign(L.en, {
    tCon: "Console",
    tNet: "Network",
    conAll: "All",
    conErr: "Errors",
    conWarn: "Warnings",
    conInfo: "Info",
    conLog: "Log",
    conClear: "Clear",
    conFilter: "Filter console…",
    conPrompt: "Type JavaScript…",
    conTip:
      "$0 = selected element · $ = querySelector · $$ = querySelectorAll · Tab to complete",
    conEmpty:
      'No logs yet. Logs are recorded from the moment this panel opens (enable "Record from page load" in settings for earlier logs).',
    netAll: "All",
    netDoc: "Doc",
    netFetch: "Fetch/XHR",
    netJs: "JS",
    netCss: "CSS",
    netImg: "Img",
    netFont: "Font",
    netMedia: "Media",
    netOther: "Other",
    netErrOnly: "Errors only",
    netClear: "Clear",
    netFilter: "Filter URL…",
    netCount: "requests",
    netTransfer: "transferred",
    netEmpty: "No requests yet.",
    nName: "Name",
    nStatus: "St",
    nType: "Type",
    nSize: "Size",
    nTime: "Time",
    nUrl: "URL",
    nMethod: "Method",
    nProto: "Protocol",
    nInit: "Initiator",
    nTransfer: "Transferred",
    nEncoded: "Encoded",
    nDecoded: "Decoded",
    timing: "Timing",
    reqH: "Request headers",
    resH: "Response headers",
    reqBody: "Request body",
    preview: "Response preview",
    cpUrl: "Copy URL",
    cpCurl: "Copy cURL",
    openUrl: "Open",
    noDetail:
      "Headers and bodies are only available for fetch/XHR made after this panel was opened.",
    cache: "cache",
    pending: "pending",
    failed: "network error",
    tRedirect: "Redirect",
    tDns: "DNS",
    tConnect: "Connect",
    tSsl: "SSL",
    tWait: "Waiting",
    tDownload: "Download",
  });

  // ---------- tiện ích ----------
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const px = (v) => parseFloat(v) || 0;
  const parseColor = (s) => {
    // 'rgb(r,g,b)' | 'rgba(r,g,b,a)' | 'color(srgb ...)' -> {r,g,b,a}
    const m =
      /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i.exec(
        s || "",
      );
    if (m) {
      let a =
        m[4] == null
          ? 1
          : /%$/.test(m[4])
            ? parseFloat(m[4]) / 100
            : parseFloat(m[4]);
      return { r: +m[1], g: +m[2], b: +m[3], a };
    }
    const c =
      /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/i.exec(
        s || "",
      );
    if (c)
      return {
        r: Math.round(c[1] * 255),
        g: Math.round(c[2] * 255),
        b: Math.round(c[3] * 255),
        a: c[4] == null ? 1 : +c[4],
      };
    return null;
  };
  const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0");
  const toHsl = ({ r, g, b }) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    let h = 0,
      s = 0;
    const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h =
        mx === r
          ? (g - b) / d + (g < b ? 6 : 0)
          : mx === g
            ? (b - r) / d + 2
            : (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  };
  const fmtColor = (c, f) => {
    if (!c) return "";
    if (f === "rgb")
      return c.a < 1
        ? `rgba(${c.r}, ${c.g}, ${c.b}, ${+c.a.toFixed(2)})`
        : `rgb(${c.r}, ${c.g}, ${c.b})`;
    if (f === "hsl") {
      const [h, s, l] = toHsl(c);
      return c.a < 1
        ? `hsla(${h}, ${s}%, ${l}%, ${+c.a.toFixed(2)})`
        : `hsl(${h}, ${s}%, ${l}%)`;
    }
    return (
      "#" + hex2(c.r) + hex2(c.g) + hex2(c.b) + (c.a < 1 ? hex2(c.a * 255) : "")
    );
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const over = (top, bot) => {
    const a = top.a + bot.a * (1 - top.a);
    if (!a) return { r: 255, g: 255, b: 255, a: 0 };
    const k = (c) => (top[c] * top.a + bot[c] * bot.a * (1 - top.a)) / a;
    return { r: k("r"), g: k("g"), b: k("b"), a };
  };
  function effBg(el) {
    // nền thực tế: gộp các lớp nền từ phần tử lên tổ tiên
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const c = parseColor(getComputedStyle(e).backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 0.99) break;
      }
    }
    let res = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) res = over(layers[i], res);
    return res;
  }
  const cssPath = (el) => {
    if (!(el instanceof Element)) return "";
    const parts = [];
    for (
      let e = el;
      e && e.nodeType === 1 && e !== document.documentElement;
      e = e.parentElement
    ) {
      let s = e.tagName.toLowerCase();
      if (
        e.id &&
        /^[A-Za-z][\w-]*$/.test(e.id) &&
        document.querySelectorAll("#" + e.id).length === 1
      ) {
        parts.unshift("#" + e.id);
        break;
      }
      const cls = Array.from(e.classList)
        .filter((c) => /^[A-Za-z_][\w-]*$/.test(c))
        .slice(0, 2);
      if (cls.length) s += "." + cls.join(".");
      const p = e.parentElement;
      if (
        p &&
        Array.from(p.children).filter((x) => x.tagName === e.tagName).length > 1
      )
        s +=
          ":nth-of-type(" +
          (Array.from(p.children)
            .filter((x) => x.tagName === e.tagName)
            .indexOf(e) +
            1) +
          ")";
      parts.unshift(s);
    }
    return parts.join(" > ");
  };
  const label = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const c = Array.from(el.classList).slice(0, 2);
    if (c.length) s += "." + c.join(".");
    return s;
  };
  let cvs = null;
  const famList = (st) =>
    String(st || "")
      .split(",")
      .map((x) => x.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  const GENERIC =
    /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|emoji|math|fangsong|-apple-system|blinkmacsystemfont)$/i;
  function hasFont(f) {
    // font có sẵn (cài trong máy hoặc web font đã tải) — so độ rộng chữ với 2 font nền
    try {
      cvs = cvs || document.createElement("canvas").getContext("2d");
      const T = "mmmmmmmmmmlli wWi0O@é日",
        w = (base) => {
          cvs.font = `72px ${base}`;
          return cvs.measureText(T).width;
        };
      for (const b of ["monospace", "serif", "sans-serif"]) {
        cvs.font = `72px "${f}", ${b}`;
        if (Math.abs(cvs.measureText(T).width - w(b)) > 0.01) return true;
      }
    } catch (_) {}
    return false;
  }
  function usedFont(stack) {
    const fams = famList(stack);
    for (const f of fams) {
      if (GENERIC.test(f)) return f + " (" + t("default") + ")";
      if (hasFont(f)) return f;
    }
    return fams[fams.length - 1] || "";
  }
  let LANG = "vi";
  const t = (k) => (L[LANG] && L[LANG][k]) || L.en[k] || L.vi[k] || k;

  // ---------- dựng giao diện ----------
  const h = (tag, p, ...kids) => {
    const e = document.createElement(tag);
    if (p)
      for (const k in p) {
        if (k === "class") e.className = p[k];
        else if (k === "text") e.textContent = p[k];
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), p[k]);
        else if (p[k] != null) e.setAttribute(k, p[k]);
      }
    for (const c of kids) if (c != null) e.append(c);
    return e;
  };
  const STYLE = `
:host{all:initial}*{box-sizing:border-box}
.ov{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.bx{position:fixed;border-style:solid;border-color:transparent;pointer-events:none}
.ln{position:fixed;pointer-events:none}
.tag{position:fixed;padding:2px 6px;border-radius:4px;font:11px/1.3 ui-monospace,Consolas,monospace;color:#fff;background:#1a1d24;white-space:nowrap;pointer-events:none}
.pn{position:fixed;top:12px;width:440px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);display:flex;flex-direction:column;border:1px solid var(--bd);border-radius:12px;background:var(--bg);color:var(--fg);font:12px/1.45 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.45);pointer-events:auto;overflow:hidden}
.pn.r{right:12px}.pn.l{left:12px}
.pn{--bg:#16181d;--bg2:#1b1e25;--fg:#e6e6e6;--mut:#8b92a0;--bd:#2a2e37;--inp:#2a2e37;--ac:#ff9f1c;--tg:#c586c0;--at:#ffb86c;--vl:#8ab4f8;--sl:#7ee787}
.pn.light{--bg:#fff;--bg2:#f3f4f6;--fg:#1d2026;--mut:#5b6370;--bd:#dde0e6;--inp:#eef0f3;--tg:#9c27b0;--at:#b45f00;--vl:#1a5fd0;--sl:#1b7f3a}
header{flex:none;display:flex;align-items:center;gap:6px;padding:8px 10px;background:var(--bg2);border-bottom:1px solid var(--bd)}
header b{flex:1;color:var(--ac);font-size:13px}
button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:26px;padding:0 9px;border:0;border-radius:6px;background:var(--inp);color:var(--fg);font:inherit;cursor:pointer;white-space:nowrap}
button:hover{filter:brightness(1.15)}button.pri{background:var(--ac);color:#1b1206;font-weight:600}button.on{outline:2px solid var(--ac)}
button svg{flex:none}
.tabs{flex:none;display:flex;flex-wrap:wrap;gap:3px;padding:6px 8px;background:var(--bg2);border-bottom:1px solid var(--bd)}
.tabs button{flex:none;min-height:24px;border-radius:6px;background:none;color:var(--mut)}.tabs button:hover{background:var(--inp)}.tabs button.on{outline:0;background:var(--ac);color:#1b1206;font-weight:600}
.seg{display:inline-flex;gap:2px;padding:2px;border-radius:8px;background:var(--inp)}.seg button{min-height:22px;background:none}.seg button.on{outline:0;background:var(--bg);color:var(--ac);font-weight:600}
.body{flex:1;min-height:0;overflow:auto;padding:10px;scrollbar-width:thin;scrollbar-color:#ff9f1c transparent}
.row{display:flex;align-items:center;gap:6px;margin:6px 0}.row.w{flex-wrap:wrap}
h4{margin:14px 0 6px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mut)}
.kv{display:grid;grid-template-columns:104px 1fr;gap:3px 8px}.kv span:nth-child(odd){color:var(--mut)}.kv span:nth-child(even){word-break:break-word;cursor:pointer}.kv span:nth-child(even):hover{color:var(--ac)}
.tree{max-height:250px;overflow:auto;resize:vertical;padding:4px 0;border:1px solid var(--bd);border-radius:8px;background:var(--bg2);font:11.5px/1.6 ui-monospace,Consolas,monospace;scrollbar-width:thin;scrollbar-color:#ff9f1c transparent}
.tr{display:flex;align-items:center;gap:4px;padding-right:8px;white-space:nowrap;cursor:pointer}.tr:hover{background:var(--inp)}.tr.on{background:var(--ac);color:#1b1206}.tr.on .tg,.tr.on .at,.tr.on .vl,.tr.on .mut{color:#1b1206}
.cr{flex:none;width:12px;height:12px;position:relative}.cr.o::before,.cr.c::before{content:"";position:absolute;left:3px;top:3px;border:4px solid transparent;border-left-color:var(--mut)}.cr.o::before{top:5px;left:1px;border-left-color:transparent;border-top-color:var(--mut)}
.tg{color:var(--tg)}.at{color:var(--at)}.vl{color:var(--vl)}.sl{color:var(--sl)}
.code{padding:6px 8px;border-radius:6px;background:var(--bg2);border:1px solid var(--bd);font:11px/1.5 ui-monospace,Consolas,monospace;word-break:break-all;cursor:pointer}.code:hover{border-color:var(--ac)}
.rule{margin:8px 0;border:1px solid var(--bd);border-radius:8px;background:var(--bg2);font:11.5px/1.55 ui-monospace,Consolas,monospace}
.rh{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;border-bottom:1px solid var(--bd)}.rh .mut{font:10.5px system-ui;white-space:nowrap}
.dl{padding:4px 8px 6px}.d{display:flex;align-items:baseline;gap:6px;padding-left:2px}.d input[type=checkbox]{margin:0;flex:none;align-self:center}
.d .n{color:var(--at)}.d .v{color:var(--vl);cursor:text;word-break:break-all}.d .v:hover{background:var(--inp)}.d.off .n,.d.off .v{text-decoration:line-through;opacity:.5}
.ed{flex:1;min-width:0;padding:1px 4px;border:1px solid var(--ac);border-radius:4px;background:var(--bg);color:var(--fg);font:inherit}
.add{width:100%;margin-top:4px;padding:3px 6px;border:1px dashed var(--bd);border-radius:5px;background:none;color:var(--fg);font:11px ui-monospace,Consolas,monospace}.add:focus{outline:0;border-color:var(--ac)}
.crumb{display:flex;flex-wrap:wrap;gap:2px;font:11px ui-monospace,Consolas,monospace}
.sw{display:inline-block;width:22px;height:22px;border-radius:5px;border:1px solid var(--bd);background-image:linear-gradient(45deg,#8883 25%,transparent 25%,transparent 75%,#8883 75%),linear-gradient(45deg,#8883 25%,transparent 25%,transparent 75%,#8883 75%);background-size:8px 8px;background-position:0 0,4px 4px;vertical-align:middle}
.sw i{display:block;width:100%;height:100%;border-radius:4px}
.cl{display:flex;align-items:center;gap:8px;margin:5px 0}.cl code{cursor:pointer}.cl code:hover{color:var(--ac)}
.pal{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.pal div{cursor:pointer;text-align:center;font-size:10px;color:var(--mut)}.pal .sw{display:block;width:100%;height:34px}
code,pre,textarea,input[type=number]{font:11px ui-monospace,Consolas,monospace}
textarea{width:100%;min-height:90px;padding:6px;border:1px solid var(--bd);border-radius:6px;background:var(--inp);color:var(--fg);resize:vertical;tab-size:2}
textarea.big{min-height:230px}
input[type=text],input[type=search]{padding:4px 7px;border:1px solid var(--bd);border-radius:6px;background:var(--inp);color:var(--fg);font:inherit}input.f{width:100%}
input[type=number]{width:54px;padding:3px 5px;border:1px solid var(--bd);border-radius:5px;background:var(--inp);color:var(--fg)}
label.sw2{display:flex;align-items:center;gap:8px;margin:5px 0;cursor:pointer}
select{padding:3px 6px;border:1px solid var(--bd);border-radius:5px;background:var(--inp);color:var(--fg);font:inherit}
.mb{display:flex;align-items:center;justify-content:center;padding:6px;border:1px dashed #f6b26b;border-radius:6px;text-align:center;font:10px ui-monospace,monospace}
.mb div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px;border:1px dashed;border-radius:5px}
.ok{color:#6fdc8c}.bad{color:#ff7a7a}.mut{color:var(--mut)}
table{width:100%;border-collapse:collapse}td{padding:3px 4px;border-bottom:1px solid var(--bd);vertical-align:top;cursor:pointer}td:last-child{text-align:right;color:var(--mut);white-space:nowrap}
.cp{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid var(--bd);cursor:pointer}.cp:hover{color:var(--ac)}.cp img{width:34px;height:34px;object-fit:cover;border-radius:4px;background:var(--inp)}.cp span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.grp{margin:6px 0;border:1px solid var(--bd);border-radius:8px;overflow:hidden}.grp>summary{padding:5px 8px;background:var(--bg2);cursor:pointer;font-weight:600}.grp .kv{padding:6px 8px}
.conl{height:300px;overflow:auto;border:1px solid var(--bd);border-radius:8px;background:var(--bg2);font:11.5px/1.5 ui-monospace,Consolas,monospace;scrollbar-width:thin;scrollbar-color:#ff9f1c transparent}.cr2{display:flex;gap:8px;padding:3px 8px;border-bottom:1px solid var(--bd);white-space:pre-wrap;word-break:break-word}.cr2.error,.cr2.err{background:rgba(255,80,80,.12);color:#ff8a8a}.cr2.warn{background:rgba(255,200,60,.12);color:#ffcf5c}.cr2.in,.cr2.debug{color:var(--mut)}.cr2.out{color:var(--vl)}.ct{flex:none;color:var(--mut)}.cm{flex:1;min-width:0}.cs{color:var(--mut);font-size:10.5px;margin-left:4px}
textarea.coninp{min-height:34px;height:34px;margin-top:6px;resize:vertical}
.nh,.nr{display:grid;grid-template-columns:minmax(0,1fr) 34px 44px 62px 58px 70px;gap:6px;align-items:center;padding:3px 8px;font:11px ui-monospace,Consolas,monospace}.nh{color:var(--mut);border-bottom:1px solid var(--bd)}.nr{border-bottom:1px solid var(--bd);cursor:pointer}.nr:hover{background:var(--inp)}.nr.on{background:var(--ac);color:#1b1206}.nr.on span{color:#1b1206!important}.nr .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wf{position:relative;height:8px;border-radius:3px;background:var(--inp)}.wf i{position:absolute;top:0;bottom:0;border-radius:3px;background:var(--ac)}
.nlist{max-height:300px;overflow:auto;border:1px solid var(--bd);border-radius:8px;background:var(--bg2);scrollbar-width:thin;scrollbar-color:#ff9f1c transparent}pre.pv{margin:0;max-height:220px;overflow:auto;padding:6px 8px;border:1px solid var(--bd);border-radius:6px;background:var(--bg2);white-space:pre-wrap;word-break:break-all;font:11px/1.5 ui-monospace,Consolas,monospace}
.acw{position:relative}.ac{position:absolute;left:0;right:0;bottom:100%;margin-bottom:4px;max-height:190px;overflow:auto;border:1px solid var(--bd);border-radius:8px;background:var(--bg2);box-shadow:0 6px 24px rgba(0,0,0,.4);z-index:5;scrollbar-width:thin;scrollbar-color:#ff9f1c transparent}.ai{display:flex;justify-content:space-between;gap:10px;padding:3px 9px;font:11.5px ui-monospace,Consolas,monospace;cursor:pointer}.ai:hover{background:var(--inp)}.ai.on{background:var(--ac);color:#1b1206}.ai b{font-weight:700}.ai i{font-style:normal;color:var(--mut)}.ai.on i{color:#1b1206}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);padding:6px 12px;border-radius:8px;background:#1b1e25;color:#fff;font:12px system-ui;pointer-events:none}
`;
  const ICON = {
    pick: "M4 4l7 17 2.5-7.5L21 11zM13.5 13.5L20 20",
    close: "M6 6l12 12M18 6L6 18",
    side: "M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4",
    eye: "M2 22l1-4 9-9 3 3-9 9zM14 6l4-4 4 4-4 4z",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    plus: "M12 5v14M5 12h14",
  };
  const svg = (n) => {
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
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", ICON[n]);
    s.appendChild(p);
    return s;
  };

  // CSS tuỳ chỉnh: tồn tại suốt vòng đời trang, đóng bảng không làm mất
  let cssEl = null,
    pageCssOff = false;
  const getCssEl = () => {
    if (!cssEl || !cssEl.isConnected) {
      cssEl = document.createElement("style");
      cssEl.id = "onipat-devtool-css";
      (document.head || document.documentElement).appendChild(cssEl);
    }
    return cssEl;
  };
  const customText = () => {
    try {
      return cssEl && cssEl.sheet
        ? Array.from(cssEl.sheet.cssRules)
            .map((r) => r.cssText)
            .join("\n")
        : "";
    } catch (_) {
      return cssEl ? cssEl.textContent : "";
    }
  };

  async function open() {
    let cfg = Object.assign(
      {},
      typeof WO_DEFAULTS !== "undefined" ? WO_DEFAULTS : {},
    );
    try {
      Object.assign(cfg, await api.storage.local.get(null));
    } catch (_) {}
    LANG = /^(vi|en|ja)$/.test(cfg.lang)
      ? cfg.lang
      : /^vi/i.test(navigator.language)
        ? "vi"
        : /^ja/i.test(navigator.language)
          ? "ja"
          : "en";
    const host = document.createElement("div");
    host.id = "onipat-devtool";
    host.style.cssText =
      "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none";
    const root = host.attachShadow({ mode: "open" });
    root.appendChild(h("style", { text: STYLE }));
    const ov = h("div", { class: "ov" }),
      pn = h("div", {
        class:
          "pn " +
          (cfg.devPanel === "left" ? "l" : "r") +
          (cfg.theme === "light" ? " light" : ""),
      });
    root.append(ov, pn);
    document.documentElement.appendChild(host);
    ui = {
      host,
      root,
      ov,
      pn,
      cfg,
      sel: null,
      hov: null,
      picking: false,
      ruler: null,
      rulerOn: false,
      tab: "els",
      sub: "rules",
      open: new Set([document.documentElement, document.body]),
      disabled: new WeakMap(),
      g: {
        edges: true,
        center: !!cfg.devCenter,
        box: false,
        dist: true,
        outline: false,
        cols: 1,
        rows: 1,
      },
      raf: 0,
      orig: new Map(),
      outlineEl: null,
      palette: null,
      fonts: null,
      audit: null,
      treeScroll: 0,
      bodyScroll: 0,
      cfilter: "",
      con: [],
      recs: new Map(),
      conF: "all",
      conQ: "",
      conList: null,
      hist: [],
      hi: 0,
      evalId: 0,
      netFrom: 0,
      netType: "all",
      netQ: "",
      netErr: false,
      netSel: null,
      netList: null,
      netDet: null,
      netSum: null,
      evalWait: new Map(),
      acId: 0,
      acItems: [],
      acSel: -1,
      acCtx: null,
      acBox: null,
    };
    ui.onres = onRes;
    document.addEventListener("__wo_dres", ui.onres);
    devReq({ op: "start" });
    try {
      ui.po = new PerformanceObserver(() => {
        if (ui && ui.tab === "net") schedNet();
      });
      ui.po.observe({ type: "resource", buffered: false });
    } catch (_) {}
    ui.handlers = {
      mousemove: onMove,
      click: onBlock,
      mousedown: onDown,
      mouseup: onUp,
      pointerdown: onBlock,
      pointerup: onBlock,
      keydown: onKey,
    };
    for (const e in ui.handlers)
      window.addEventListener(e, ui.handlers[e], true);
    ui.tick = () => {
      if (ui) {
        render();
        ui.raf = requestAnimationFrame(ui.tick);
      }
    };
    ui.raf = requestAnimationFrame(ui.tick);
    build();
  }
  function close() {
    if (!ui) return;
    cancelAnimationFrame(ui.raf);
    for (const e in ui.handlers)
      window.removeEventListener(e, ui.handlers[e], true);
    if (ui.outlineEl) ui.outlineEl.remove();
    if (document.designMode === "on") document.designMode = "off";
    devReq({ op: "stop" });
    document.removeEventListener("__wo_dres", ui.onres);
    try {
      ui.po && ui.po.disconnect();
    } catch (_) {}
    document
      .querySelectorAll("[data-onipat-sel]")
      .forEach((x) => x.removeAttribute("data-onipat-sel"));
    ui.host.remove();
    ui = null;
  }
  const inPanel = (e) => {
    const p = e.composedPath ? e.composedPath() : [];
    return p.includes(ui.host);
  };
  const blocking = () => ui && (ui.picking || ui.rulerOn);
  function onMove(e) {
    if (!ui || inPanel(e)) {
      if (ui && ui.picking && !ui.treeHover) ui.hov = null;
      return;
    }
    if (ui.rulerOn && ui.ruler && ui.ruler.drag) {
      ui.ruler.x1 = e.clientX;
      ui.ruler.y1 = e.clientY;
      return;
    }
    if (!ui.picking) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    ui.hov = el && el !== ui.host ? el : null;
  }
  function onDown(e) {
    if (!ui || !blocking() || inPanel(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (ui.rulerOn)
      ui.ruler = {
        x0: e.clientX,
        y0: e.clientY,
        x1: e.clientX,
        y1: e.clientY,
        drag: true,
      };
  }
  function onUp(e) {
    if (!ui || !blocking() || inPanel(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (ui.ruler) ui.ruler.drag = false;
  }
  function onBlock(e) {
    if (!ui || !blocking() || inPanel(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === "click" && ui.picking) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el !== ui.host) {
        ui.sel = el;
        ui.picking = false;
        ui.hov = null;
        build();
      }
    }
  }
  function onKey(e) {
    if (ui && e.key === "Escape") {
      if (ui.picking) {
        ui.picking = false;
        ui.hov = null;
        build();
        e.stopPropagation();
      } else if (ui.rulerOn) {
        ui.rulerOn = false;
        ui.ruler = null;
        build();
        e.stopPropagation();
      }
    }
  }
  function toast(msg) {
    const x = h("div", { class: "toast", text: msg });
    ui.root.appendChild(x);
    setTimeout(() => x.remove(), 1200);
  }
  async function copy(txt) {
    try {
      await navigator.clipboard.writeText(txt);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch (_) {}
      ta.remove();
    }
    toast(
      t("copied") + ": " + (txt.length > 40 ? txt.slice(0, 40) + "…" : txt),
    );
  }

  // ---------- vẽ lớp phủ ----------
  const box = (x, y, w, hh, st) => {
    const d = h("div", { class: "bx" });
    d.style.cssText =
      `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, hh)}px;` +
      st;
    ui.ov.appendChild(d);
    return d;
  };
  const line = (x, y, w, hh, st) => {
    const d = h("div", { class: "ln" });
    d.style.cssText =
      `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;` + st;
    ui.ov.appendChild(d);
  };
  const tagAt = (x, y, txt, bg) => {
    const d = h("div", { class: "tag", text: txt });
    d.style.cssText =
      `left:${clamp(x, 2, innerWidth - 80)}px;top:${clamp(y, 2, innerHeight - 22)}px;` +
      (bg ? "background:" + bg : "");
    ui.ov.appendChild(d);
  };
  function metrics(el) {
    const r = el.getBoundingClientRect(),
      cs = getComputedStyle(el),
      g = (p) => px(cs.getPropertyValue(p));
    return {
      r,
      m: [
        g("margin-top"),
        g("margin-right"),
        g("margin-bottom"),
        g("margin-left"),
      ],
      b: [
        g("border-top-width"),
        g("border-right-width"),
        g("border-bottom-width"),
        g("border-left-width"),
      ],
      p: [
        g("padding-top"),
        g("padding-right"),
        g("padding-bottom"),
        g("padding-left"),
      ],
    };
  }
  function drawBoxModel(el, name) {
    const { r, m, b, p } = metrics(el);
    box(
      r.left - m[3],
      r.top - m[0],
      r.width + m[1] + m[3],
      r.height + m[0] + m[2],
      `border-width:${m[0]}px ${m[1]}px ${m[2]}px ${m[3]}px;border-color:rgba(246,178,107,.55)`,
    );
    box(
      r.left,
      r.top,
      r.width,
      r.height,
      `border-width:${b[0]}px ${b[1]}px ${b[2]}px ${b[3]}px;border-color:rgba(255,229,153,.7)`,
    );
    box(
      r.left + b[3],
      r.top + b[0],
      r.width - b[1] - b[3],
      r.height - b[0] - b[2],
      `border-width:${p[0]}px ${p[1]}px ${p[2]}px ${p[3]}px;border-color:rgba(147,196,125,.6)`,
    );
    box(
      r.left + b[3] + p[3],
      r.top + b[0] + p[0],
      r.width - b[1] - b[3] - p[1] - p[3],
      r.height - b[0] - b[2] - p[0] - p[2],
      "background:rgba(111,168,220,.45)",
    );
    tagAt(
      r.left,
      r.top - 22 < 2 ? r.bottom + 4 : r.top - 22,
      `${label(el)}  ${Math.round(r.width * 100) / 100} × ${Math.round(r.height * 100) / 100}`,
      name === "sel" ? "#c2185b" : null,
    );
  }
  const DASH = (c) => `border-top:1px dashed ${c}`,
    DASHV = (c) => `border-left:1px dashed ${c}`;
  function drawGuides(el) {
    const r = el.getBoundingClientRect(),
      g = ui.g,
      W = innerWidth,
      H = innerHeight,
      c = "#ff3d81",
      c2 = "#00bcd4";
    if (g.edges) {
      for (const y of [r.top, r.bottom]) {
        line(0, y, W, 0, DASH(c));
        tagAt(2, y + 2, Math.round(y + scrollY), c);
      }
      for (const x of [r.left, r.right]) {
        line(x, 0, 0, H, DASHV(c));
        tagAt(x + 3, 2, Math.round(x + scrollX), c);
      }
    }
    if (g.center) {
      const cy = r.top + r.height / 2,
        cx = r.left + r.width / 2;
      line(0, cy, W, 0, DASH(c2));
      line(cx, 0, 0, H, DASHV(c2));
    }
    if (g.box) {
      const { b, p } = metrics(el),
        x0 = r.left + b[3],
        y0 = r.top + b[0],
        w0 = r.width - b[1] - b[3],
        h0 = r.height - b[0] - b[2];
      box(x0, y0, w0, h0, "border:1px dashed #ffb74d");
      box(
        x0 + p[3],
        y0 + p[0],
        w0 - p[1] - p[3],
        h0 - p[0] - p[2],
        "border:1px dashed #66bb6a",
      );
    }
    const cols = clamp(g.cols | 0, 1, 24),
      rows = clamp(g.rows | 0, 1, 24);
    for (let i = 1; i < cols; i++)
      line(r.left + (r.width * i) / cols, r.top, 0, r.height, DASHV(c2));
    for (let i = 1; i < rows; i++)
      line(r.left, r.top + (r.height * i) / rows, r.width, 0, DASH(c2));
  }
  function drawDist(a, b) {
    const A = a.getBoundingClientRect(),
      B = b.getBoundingClientRect(),
      c = "#ffb300";
    const ox = Math.max(A.left, B.left) < Math.min(A.right, B.right),
      oy = Math.max(A.top, B.top) < Math.min(A.bottom, B.bottom);
    const hl = (x1, x2, y) => {
      line(
        Math.min(x1, x2),
        y,
        Math.abs(x2 - x1),
        0,
        `border-top:1px solid ${c}`,
      );
      tagAt(
        (x1 + x2) / 2 - 12,
        y - 10,
        Math.round(Math.abs(x2 - x1)) + "px",
        "#e65100",
      );
    };
    const vl = (y1, y2, x) => {
      line(
        x,
        Math.min(y1, y2),
        0,
        Math.abs(y2 - y1),
        `border-left:1px solid ${c}`,
      );
      tagAt(
        x + 4,
        (y1 + y2) / 2 - 8,
        Math.round(Math.abs(y2 - y1)) + "px",
        "#e65100",
      );
    };
    const my = (Math.max(A.top, B.top) + Math.min(A.bottom, B.bottom)) / 2,
      mx = (Math.max(A.left, B.left) + Math.min(A.right, B.right)) / 2;
    if (B.left >= A.right)
      hl(A.right, B.left, oy ? my : (A.top + A.bottom) / 2);
    else if (A.left >= B.right)
      hl(B.right, A.left, oy ? my : (A.top + A.bottom) / 2);
    if (B.top >= A.bottom)
      vl(A.bottom, B.top, ox ? mx : (A.left + A.right) / 2);
    else if (A.top >= B.bottom)
      vl(B.bottom, A.top, ox ? mx : (A.left + A.right) / 2);
    if (ox && oy) {
      vl(Math.min(A.top, B.top), Math.max(A.top, B.top), mx);
      vl(Math.min(A.bottom, B.bottom), Math.max(A.bottom, B.bottom), mx + 24);
      hl(Math.min(A.left, B.left), Math.max(A.left, B.left), my);
      hl(Math.min(A.right, B.right), Math.max(A.right, B.right), my + 24);
    }
  }
  let lastSig = "";
  function render() {
    const parts = [];
    for (const e of [ui.sel, ui.hov]) {
      if (e && e.isConnected) {
        const r = e.getBoundingClientRect();
        parts.push(r.left, r.top, r.width, r.height);
      }
    }
    const R = ui.ruler;
    const sig =
      parts.join() +
      "|" +
      JSON.stringify(ui.g) +
      innerWidth +
      "x" +
      innerHeight +
      (ui.sel ? ui.sel.isConnected : "") +
      (R ? [R.x0, R.y0, R.x1, R.y1].join() : "");
    if (sig === lastSig) return;
    lastSig = sig;
    ui.ov.textContent = "";
    if (ui.hov && ui.hov.isConnected && ui.hov !== ui.sel)
      drawBoxModel(ui.hov, "hov");
    if (ui.sel && ui.sel.isConnected) {
      drawBoxModel(ui.sel, "sel");
      drawGuides(ui.sel);
      if (ui.g.dist && ui.hov && ui.hov !== ui.sel && ui.hov.isConnected)
        drawDist(ui.sel, ui.hov);
    }
    if (R) {
      const x = Math.min(R.x0, R.x1),
        y = Math.min(R.y0, R.y1),
        w = Math.abs(R.x1 - R.x0),
        hh = Math.abs(R.y1 - R.y0);
      box(
        x,
        y,
        w,
        hh,
        "border:1px dashed #00e5ff;background:rgba(0,229,255,.12)",
      );
      tagAt(x, y + hh + 4, `${Math.round(w)} × ${Math.round(hh)}`, "#006064");
    }
    if (ui.g.outline && !ui.outlineEl) {
      ui.outlineEl = h("style", {
        text: "*{outline:1px dashed rgba(255,61,129,.55)!important;outline-offset:-1px}#onipat-devtool,#onipat-devtool *{outline:0!important}",
      });
      document.documentElement.appendChild(ui.outlineEl);
    }
    if (!ui.g.outline && ui.outlineEl) {
      ui.outlineEl.remove();
      ui.outlineEl = null;
    }
  }

  // ---------- thành phần dùng chung ----------
  const kv = (rows) => {
    const g = h("div", { class: "kv" });
    for (const [k, v] of rows) {
      if (v === "" || v == null) continue;
      g.append(
        h("span", { text: k }),
        h("span", {
          text: String(v),
          title: "copy",
          onclick: () => copy(String(v)),
        }),
      );
    }
    return g;
  };
  const chk = (key, txt, after) => {
    const i = h("input", { type: "checkbox" });
    i.checked = !!ui.g[key];
    i.addEventListener("change", () => {
      ui.g[key] = i.checked;
      lastSig = "";
      if (after) after();
    });
    return h("label", { class: "sw2" }, i, h("span", { text: txt }));
  };
  const rebuild = () => {
    lastSig = "";
    build();
  };
  function editable(span, current, commit) {
    // bấm vào chữ để sửa tại chỗ; Enter/blur để lưu, Esc để huỷ
    span.addEventListener("click", () => {
      const i = h("input", { class: "ed", type: "text" });
      i.value = current();
      span.replaceWith(i);
      i.focus();
      i.select();
      let done = false;
      const fin = (ok) => {
        if (done) return;
        done = true;
        if (ok) commit(i.value);
        else rebuild();
      };
      i.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") fin(true);
        else if (e.key === "Escape") fin(false);
      });
      i.addEventListener("blur", () => fin(true));
    });
  }
  const tagLabel = (e) => {
    const s = h("span");
    s.append(h("span", { class: "tg", text: "<" + e.tagName.toLowerCase() }));
    if (e.id)
      s.append(
        h("span", { class: "at", text: " id" }),
        h("span", { text: '="' }),
        h("span", { class: "vl", text: e.id }),
        h("span", { text: '"' }),
      );
    const c = e.getAttribute("class");
    if (c) {
      const cs = c.length > 38 ? c.slice(0, 38) + "…" : c;
      s.append(
        h("span", { class: "at", text: " class" }),
        h("span", { text: '="' }),
        h("span", { class: "vl", text: cs }),
        h("span", { text: '"' }),
      );
    }
    s.append(h("span", { class: "tg", text: ">" }));
    if (!e.children.length) {
      const x = (e.textContent || "").trim();
      if (x)
        s.append(
          h("span", {
            class: "mut",
            text: " " + (x.length > 22 ? x.slice(0, 22) + "…" : x),
          }),
        );
    }
    return s;
  };
  const skipEl = (e) =>
    e.id === "onipat-devtool" || e.id === "onipat-devtool-css";
  function drawTree(wrap) {
    if (ui.sel)
      for (let e = ui.sel.parentElement; e; e = e.parentElement) ui.open.add(e);
    const add = (e, d) => {
      const kids = Array.from(e.children).filter((c) => !skipEl(c)),
        isOpen = ui.open.has(e);
      const row = h("div", {
        class: "tr" + (e === ui.sel ? " on" : ""),
        style: "padding-left:" + (6 + d * 12) + "px",
      });
      const caret = h("span", {
        class: "cr" + (kids.length ? (isOpen ? " o" : " c") : ""),
      });
      caret.addEventListener("click", (ev) => {
        ev.stopPropagation();
        isOpen ? ui.open.delete(e) : ui.open.add(e);
        ui.treeScroll = wrap.scrollTop;
        build();
      });
      row.append(caret, tagLabel(e));
      row.addEventListener("click", () => {
        ui.sel = e;
        ui.treeScroll = wrap.scrollTop;
        rebuild();
      });
      row.addEventListener("mouseenter", () => {
        ui.hov = e;
      });
      row.addEventListener("mouseleave", () => {
        if (ui.hov === e) ui.hov = null;
      });
      wrap.append(row);
      if (kids.length && isOpen) {
        kids.slice(0, 80).forEach((k) => add(k, d + 1));
        if (kids.length > 80)
          wrap.append(
            h("div", {
              class: "tr mut",
              style: "padding-left:" + (6 + (d + 1) * 12) + "px",
              text: "… +" + (kids.length - 80),
            }),
          );
      }
    };
    add(document.documentElement, 0);
  }

  // ---------- bảng điều khiển ----------
  function build() {
    if (!ui) return;
    const { pn } = ui;
    const prevBody = pn.querySelector(".body");
    if (prevBody) ui.bodyScroll = prevBody.scrollTop;
    pn.textContent = "";
    const pickBtn = h(
      "button",
      {
        class: "pri" + (ui.picking ? " on" : ""),
        onclick: () => {
          ui.picking = !ui.picking;
          if (ui.picking) ui.rulerOn = false;
          if (!ui.picking) ui.hov = null;
          build();
        },
      },
      svg("pick"),
      h("span", { text: ui.picking ? t("picking") : t("pick") }),
    );
    const sideBtn = h(
      "button",
      {
        title: t("side"),
        onclick: () => {
          const l = pn.classList.contains("l");
          pn.classList.toggle("l", !l);
          pn.classList.toggle("r", l);
          api.storage.local
            .set({ devPanel: l ? "right" : "left" })
            .catch(() => {});
        },
      },
      svg("side"),
    );
    pn.append(
      h(
        "header",
        null,
        h("b", { text: t("title") }),
        sideBtn,
        h("button", { title: t("close"), onclick: close }, svg("close")),
      ),
    );
    pn.append(
      h(
        "div",
        { class: "tabs" },
        ...[
          ["els", "tEls"],
          ["style", "tStyle"],
          ["css", "tCss"],
          ["color", "tColor"],
          ["font", "tFont"],
          ["layout", "tLayout"],
          ["con", "tCon"],
          ["net", "tNet"],
          ["audit", "tAudit"],
          ["tools", "tTools"],
        ].map(([k, n]) =>
          h("button", {
            class: ui.tab === k ? "on" : "",
            text: t(n),
            onclick: () => {
              ui.tab = k;
              ui.bodyScroll = 0;
              build();
            },
          }),
        ),
      ),
    );
    const body = h("div", { class: "body" });
    pn.append(body);
    body.append(h("div", { class: "row" }, pickBtn));
    ({
      els: tabEls,
      style: tabStyle,
      css: tabCss,
      color: tabColor,
      font: tabFont,
      layout: tabLayout,
      con: tabCon,
      net: tabNet,
      audit: tabAudit,
      tools: tabTools,
    })[ui.tab](body);
    body.scrollTop = ui.bodyScroll;
    if (ui.tab === "con" && ui.conList)
      ui.conList.scrollTop = ui.conList.scrollHeight;
    const tr = body.querySelector(".tree");
    if (tr) {
      tr.scrollTop = ui.treeScroll;
      const on = tr.querySelector(".tr.on");
      if (on && ui.sel) {
        const a = on.offsetTop - tr.offsetTop;
        if (a < tr.scrollTop || a > tr.scrollTop + tr.clientHeight - 24)
          tr.scrollTop = Math.max(0, a - 60);
      }
    }
  }
  const IMPL = {
    a: "link",
    button: "button",
    img: "img",
    h1: "heading",
    h2: "heading",
    h3: "heading",
    h4: "heading",
    h5: "heading",
    h6: "heading",
    nav: "navigation",
    main: "main",
    ul: "list",
    ol: "list",
    li: "listitem",
    input: "textbox",
    select: "combobox",
    textarea: "textbox",
    table: "table",
    form: "form",
    header: "banner",
    footer: "contentinfo",
    aside: "complementary",
    section: "region",
    article: "article",
  };
  const noSel = (body) =>
    body.append(h("p", { class: "mut", text: t("none") }));
  const navBtns = (el) => {
    const mk = (n, e) =>
      h("button", {
        text: t(n),
        onclick: () => {
          if (e) {
            ui.sel = e;
            rebuild();
          }
        },
      });
    return h(
      "div",
      { class: "row w" },
      mk(
        "parent",
        el.parentElement && el.parentElement !== document.documentElement
          ? el.parentElement
          : null,
      ),
      mk(
        "child",
        Array.from(el.children).find((c) => !skipEl(c)),
      ),
      mk("prev", el.previousElementSibling),
      mk("next", el.nextElementSibling),
    );
  };

  // --- Phần tử: cây DOM + chi tiết + sửa ---
  function tabEls(body) {
    body.append(h("h4", { text: t("tree") }));
    const wrap = h("div", { class: "tree" });
    body.append(wrap);
    drawTree(wrap);
    const el = ui.sel;
    if (!el || !el.isConnected) {
      noSel(body);
      return;
    }
    const r = el.getBoundingClientRect(),
      mt = metrics(el),
      n = (a) => a.map((v) => +v.toFixed(2));
    body.append(navBtns(el));
    body.append(
      h("h4", { text: t("details") }),
      h("div", {
        class: "code",
        title: "copy",
        text: cssPath(el),
        onclick: () => copy(cssPath(el)),
      }),
      h("div", { class: "row" }),
      kv([
        [t("size"), `${+r.width.toFixed(2)} × ${+r.height.toFixed(2)} px`],
        [
          t("pos"),
          `x ${Math.round(r.left + scrollX)}, y ${Math.round(r.top + scrollY)}`,
        ],
      ]),
    );
    body.append(
      h("h4", { text: t("box") }),
      h(
        "div",
        { class: "mb" },
        h(
          "div",
          { style: "border-color:#f6b26b" },
          h("span", { text: n(mt.m).join(" ") }),
          h(
            "div",
            { style: "border-color:#ffd966" },
            h("span", { text: n(mt.b).join(" ") }),
            h(
              "div",
              { style: "border-color:#93c47d" },
              h("span", { text: n(mt.p).join(" ") }),
              h(
                "div",
                { style: "border-color:#6fa8dc" },
                h("span", {
                  text: `${+(r.width - mt.b[1] - mt.b[3] - mt.p[1] - mt.p[3]).toFixed(1)} × ${+(r.height - mt.b[0] - mt.b[2] - mt.p[0] - mt.p[2]).toFixed(1)}`,
                }),
              ),
            ),
          ),
        ),
      ),
    );
    // thuộc tính: sửa tại chỗ
    body.append(h("h4", { text: t("attrs") }));
    const ad = h("div", { class: "rule" }),
      al = h("div", { class: "dl" });
    ad.append(al);
    for (const a of Array.from(el.attributes)) {
      if (a.name === "style") continue;
      const v = h("span", { class: "v", text: a.value || '""' });
      editable(
        v,
        () => el.getAttribute(a.name) || "",
        (val) => {
          el.setAttribute(a.name, val);
          rebuild();
        },
      );
      al.append(
        h(
          "div",
          { class: "d" },
          h("span", { class: "n", text: a.name + ":" }),
          v,
          h(
            "button",
            {
              title: t("del"),
              style: "min-height:18px;padding:0 5px;margin-left:auto",
              onclick: () => {
                el.removeAttribute(a.name);
                rebuild();
              },
            },
            svg("trash"),
          ),
        ),
      );
    }
    const add = h("input", {
      class: "add",
      placeholder: t("addAttr"),
      type: "text",
    });
    add.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        const m = /^\s*([^\s="']+)\s*(?:=\s*["']?(.*?)["']?)?\s*$/.exec(
          add.value,
        );
        if (m) {
          try {
            el.setAttribute(m[1], m[2] || "");
          } catch (_) {}
          rebuild();
        }
      }
    });
    al.append(add);
    body.append(ad);
    // truy cập + tương phản
    const cs = getComputedStyle(el),
      fg = parseColor(cs.color),
      bg = effBg(el),
      role = el.getAttribute("role") || IMPL[el.tagName.toLowerCase()] || "",
      name =
        el.getAttribute("aria-label") ||
        el.getAttribute("alt") ||
        el.getAttribute("title") ||
        (el.textContent || "").trim().slice(0, 60);
    body.append(
      h("h4", { text: t("a11y") }),
      kv([
        [t("role"), role],
        [t("name"), name],
        [t("focus"), el.tabIndex >= 0 ? t("yes") : t("no")],
      ]),
    );
    if (fg && el.textContent.trim()) {
      const f2 = over(fg, bg),
        cr = ratio(f2, bg),
        size = px(cs.fontSize),
        bold = px(cs.fontWeight) >= 700,
        large = size >= 24 || (size >= 18.66 && bold),
        okAA = cr >= (large ? 3 : 4.5),
        okAAA = cr >= (large ? 4.5 : 7);
      body.append(
        h("h4", { text: t("contrast") }),
        h(
          "div",
          { class: "cl" },
          h(
            "span",
            { class: "sw" },
            h("i", { style: `background:${fmtColor(bg, "rgb")}` }),
          ),
          h("b", { text: cr.toFixed(2) + " : 1" }),
          h("span", {
            class: okAA ? "ok" : "bad",
            text: "AA " + (okAA ? t("pass") : t("fail")),
          }),
          h("span", {
            class: okAAA ? "ok" : "bad",
            text: "AAA " + (okAAA ? t("pass") : t("fail")),
          }),
          h("span", {
            class: "mut",
            text: large ? t("largeText") : t("normalText"),
          }),
        ),
      );
    }
    // sửa HTML
    const ta = h("textarea");
    ta.value = el.outerHTML.slice(0, 20000);
    body.append(
      h("h4", { text: t("editHtml") }),
      ta,
      h(
        "div",
        { class: "row w" },
        h("button", {
          class: "pri",
          text: t("applyHtml"),
          onclick: () => {
            const p = el.parentElement;
            if (!p) return;
            const idx = Array.prototype.indexOf.call(p.children, el);
            try {
              el.outerHTML = ta.value;
              ui.sel = p.children[idx] || p;
            } catch (_) {}
            rebuild();
          },
        }),
        h("button", { text: t("cpSel"), onclick: () => copy(cssPath(el)) }),
        h("button", {
          text: t("cpHtml"),
          onclick: () => copy(el.outerHTML.slice(0, 50000)),
        }),
        h("button", {
          text: t("hide"),
          onclick: () => {
            if (!ui.orig.has(el)) ui.orig.set(el, el.getAttribute("style"));
            el.style.setProperty("display", "none", "important");
            rebuild();
          },
        }),
        h("button", {
          text: t("del"),
          onclick: () => {
            const p = el.parentElement;
            el.remove();
            ui.sel = p && p !== document.documentElement ? p : null;
            rebuild();
          },
        }),
        h("button", {
          text: t("scroll"),
          onclick: () =>
            el.scrollIntoView({
              block: "center",
              inline: "center",
              behavior: "smooth",
            }),
        }),
      ),
    );
  }

  // --- Style: element.style + quy tắc khớp (sửa, tắt/bật, thêm) và Tính toán ---
  function parseDecls(text) {
    // tách khai báo gốc (giữ shorthand), tôn trọng ngoặc và chuỗi
    const out = [];
    let cur = "",
      depth = 0,
      q = "";
    for (const c of String(text || "")) {
      if (q) {
        cur += c;
        if (c === q) q = "";
        continue;
      }
      if (c === '"' || c === "'") {
        q = c;
        cur += c;
        continue;
      }
      if (c === "(") depth++;
      else if (c === ")") depth--;
      if (c === ";" && depth <= 0) {
        out.push(cur);
        cur = "";
      } else cur += c;
    }
    if (cur.trim()) out.push(cur);
    return out
      .map((d) => {
        const i = d.indexOf(":");
        return i < 0 ? null : [d.slice(0, i).trim(), d.slice(i + 1).trim()];
      })
      .filter(Boolean);
  }
  const setDecl = (style, name, full) => {
    const imp = /\s*!important\s*$/i.test(full);
    const v = full.replace(/\s*!important\s*$/i, "");
    if (!v) style.removeProperty(name);
    else style.setProperty(name, v, imp ? "important" : "");
  };
  function declBlock(style, selector, source, canAdd) {
    const boxEl = h("div", { class: "rule" }),
      list = h("div", { class: "dl" });
    boxEl.append(
      h(
        "div",
        { class: "rh" },
        h("span", { class: "sl", text: selector + " {" }),
        source ? h("span", { class: "mut", text: source }) : null,
      ),
      list,
    );
    const off = ui.disabled.get(style) || new Map();
    ui.disabled.set(style, off);
    const row = (name, val, disabled) => {
      const cb = h("input", { type: "checkbox" });
      cb.checked = !disabled;
      cb.addEventListener("change", () => {
        if (cb.checked) {
          setDecl(style, name, off.get(name) || "");
          off.delete(name);
        } else {
          off.set(name, val);
          style.removeProperty(name);
        }
        rebuild();
      });
      const v = h("span", { class: "v", text: val });
      if (!disabled)
        editable(
          v,
          () => val,
          (nv) => {
            setDecl(style, name, nv);
            rebuild();
          },
        );
      list.append(
        h(
          "div",
          { class: "d" + (disabled ? " off" : "") },
          cb,
          h("span", { class: "n", text: name + ":" }),
          v,
          h("span", { text: ";" }),
        ),
      );
    };
    for (const [n, v] of parseDecls(style.cssText)) row(n, v, false);
    for (const [n, v] of off) row(n, v, true);
    if (canAdd) {
      const add = h("input", {
        class: "add",
        placeholder: t("addProp"),
        type: "text",
      });
      add.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          const d = parseDecls(add.value);
          for (const [n, v] of d) setDecl(style, n, v);
          rebuild();
        }
      });
      list.append(add);
    }
    boxEl.append(
      h(
        "div",
        { class: "rh", style: "border:0;border-top:1px solid var(--bd)" },
        h("span", { class: "sl", text: "}" }),
      ),
    );
    return boxEl;
  }
  function matchedRules(el) {
    const out = [];
    let blocked = 0;
    const walk = (rules, name) => {
      for (const r of rules) {
        try {
          if (r.selectorText != null) {
            if (el.matches(r.selectorText)) out.push({ r, name });
          } else if (
            r.cssRules &&
            (!r.media || matchMedia(r.media.mediaText).matches)
          )
            walk(r.cssRules, name);
        } catch (_) {}
      }
    };
    for (const sh of document.styleSheets) {
      if (sh.ownerNode && sh.ownerNode.id === "onipat-devtool-css") continue;
      let rules;
      try {
        rules = sh.cssRules;
      } catch (_) {
        blocked++;
        continue;
      }
      let nm = "<style>";
      if (sh.href) {
        try {
          nm = new URL(sh.href).pathname.split("/").pop() || sh.href;
        } catch (_) {
          nm = sh.href;
        }
      }
      walk(rules, nm);
    }
    return { list: out.reverse(), blocked };
  }
  const GRP = [
    [
      "layout",
      /^(display|position|top|right|bottom|left|inset|z-index|float|clear|overflow|visibility|flex|grid|align|justify|place|gap|row-gap|column-gap|order|width|height|min-|max-|margin|padding|box-sizing|aspect|object|contain|columns|column-)/,
    ],
    [
      "text",
      /^(font|line-height|letter-spacing|word-|text-|white-space|color$|direction|writing|hyphens|tab-size|vertical-align|list-style|content$|quotes)/,
    ],
    [
      "paint",
      /^(background|border|outline|box-shadow|opacity|filter|backdrop|mix-blend|transform|transition|animation|cursor|pointer-events|clip|mask|isolation|will-change|scroll|resize|user-select|appearance)/,
    ],
  ];
  const GN = {
    layout: "Bố cục / Layout",
    text: "Chữ / Text",
    paint: "Nền, viền, hiệu ứng / Paint",
    other: "Khác / Other",
  };
  function tabStyle(body) {
    body.append(
      h(
        "div",
        { class: "row" },
        h(
          "div",
          { class: "seg" },
          ...[
            ["rules", "rules"],
            ["computed", "computed"],
          ].map(([k, n]) =>
            h("button", {
              class: ui.sub === k ? "on" : "",
              text: t(n),
              onclick: () => {
                ui.sub = k;
                build();
              },
            }),
          ),
        ),
      ),
    );
    const el = ui.sel;
    // quy tắc tuỳ chỉnh của người dùng (luôn hiện, kể cả khi không khớp phần tử nào)
    const cust = [];
    try {
      if (cssEl && cssEl.sheet)
        for (const r of cssEl.sheet.cssRules)
          if (r.selectorText != null) cust.push(r);
    } catch (_) {}
    if (ui.sub === "computed") {
      computedView(body, el);
      return;
    }
    if (el && el.isConnected) {
      body.append(declBlock(el.style, t("elStyle"), "", true));
      const m = matchedRules(el);
      body.append(h("h4", { text: t("matched") + " (" + m.list.length + ")" }));
      for (const { r, name } of m.list.slice(0, 40))
        body.append(declBlock(r.style, r.selectorText, name, true));
      if (m.blocked)
        body.append(
          h("p", { class: "mut", text: m.blocked + " " + t("blocked") }),
        );
    } else noSel(body);
    body.append(h("h4", { text: t("myRules") }));
    for (const r of cust)
      body.append(declBlock(r.style, r.selectorText, "Onipat", true));
    const si = h("input", {
      class: "f",
      type: "text",
      placeholder: t("ruleSel"),
    });
    const addRule = () => {
      const sel = si.value.trim() || (el ? cssPath(el) : "");
      if (!sel) return;
      try {
        const s = getCssEl().sheet;
        s.insertRule(sel + " {}", s.cssRules.length);
      } catch (_) {
        toast(t("badSel"));
        return;
      }
      rebuild();
    };
    si.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") addRule();
    });
    body.append(
      h(
        "div",
        { class: "row" },
        si,
        h(
          "button",
          { class: "pri", onclick: addRule },
          svg("plus"),
          h("span", { text: t("addRule") }),
        ),
      ),
    );
  }
  function computedView(body, el) {
    if (!el || !el.isConnected) {
      noSel(body);
      return;
    }
    const cs = getComputedStyle(el),
      f = h("input", { class: "f", type: "search", placeholder: t("filter") });
    f.value = ui.cfilter;
    const out = h("div");
    body.append(f, out);
    const draw = () => {
      out.textContent = "";
      const q = f.value.trim().toLowerCase(),
        g = { layout: [], text: [], paint: [], other: [] };
      for (let i = 0; i < cs.length; i++) {
        const p = cs[i],
          v = cs.getPropertyValue(p);
        if (q && !(p.includes(q) || v.toLowerCase().includes(q))) continue;
        const k = (GRP.find(([, re]) => re.test(p)) || ["other"])[0];
        g[k].push([p, v]);
      }
      for (const k of ["layout", "text", "paint", "other"])
        if (g[k].length) {
          const d = h("details", { class: "grp" });
          if (q || k === "layout" || k === "text") d.open = true;
          d.append(
            h("summary", { text: GN[k] + " (" + g[k].length + ")" }),
            kv(g[k]),
          );
          out.append(d);
        }
    };
    f.addEventListener("input", () => {
      ui.cfilter = f.value;
      draw();
    });
    f.addEventListener("keydown", (e) => e.stopPropagation());
    draw();
  }

  // --- CSS tự do ---
  function tabCss(body) {
    const ta = h("textarea", {
      class: "big",
      placeholder: t("cssHint"),
      spellcheck: "false",
    });
    ta.value = cssEl ? customText() : "";
    let tm = 0;
    ta.addEventListener("input", () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        getCssEl().textContent = ta.value;
      }, 120);
    });
    ta.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Tab") {
        e.preventDefault();
        const s = ta.selectionStart;
        ta.value =
          ta.value.slice(0, s) + "  " + ta.value.slice(ta.selectionEnd);
        ta.selectionStart = ta.selectionEnd = s + 2;
        ta.dispatchEvent(new Event("input"));
      }
    });
    body.append(
      h("h4", { text: t("cssTitle") }),
      ta,
      h(
        "div",
        { class: "row w" },
        h("button", { text: t("copyAll"), onclick: () => copy(ta.value) }),
        h("button", {
          text: t("clear"),
          onclick: () => {
            ta.value = "";
            if (cssEl) cssEl.textContent = "";
          },
        }),
      ),
    );
  }

  // --- Màu ---
  function fmtSel() {
    const s = h("select");
    for (const f of ["hex", "rgb", "hsl"]) {
      const o = h("option", { value: f, text: f.toUpperCase() });
      if ((ui.cfg.devColor || "hex") === f) o.selected = true;
      s.append(o);
    }
    s.addEventListener("change", () => {
      ui.cfg.devColor = s.value;
      api.storage.local.set({ devColor: s.value }).catch(() => {});
      build();
    });
    return h(
      "div",
      { class: "row" },
      h("span", { class: "mut", text: t("fmt") }),
      s,
    );
  }
  const colorRow = (name, c) => {
    const f = ui.cfg.devColor || "hex",
      txt = fmtColor(c, f);
    return h(
      "div",
      { class: "cl" },
      h(
        "span",
        { class: "sw" },
        h("i", {
          style: `background:${c ? fmtColor(c, "rgb") : "transparent"}`,
        }),
      ),
      h("span", { class: "mut", style: "width:54px", text: name }),
      h("code", { text: txt || "—", onclick: () => txt && copy(txt) }),
    );
  };
  function scanPalette() {
    const f = new Map(),
      add = (s) => {
        const c = parseColor(s);
        if (!c || c.a === 0) return;
        const k = fmtColor(c, "hex");
        f.set(k, (f.get(k) || 0) + 1);
      };
    let n = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (++n > 4000) break;
      if (el.closest && el.closest("#onipat-devtool")) continue;
      const cs = getComputedStyle(el);
      add(cs.color);
      add(cs.backgroundColor);
      if (px(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none")
        add(cs.borderTopColor);
    }
    return Array.from(f)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30);
  }
  function tabColor(body) {
    body.append(fmtSel());
    const el = ui.sel;
    if (el && el.isConnected) {
      const cs = getComputedStyle(el);
      body.append(
        h("h4", { text: label(el) }),
        colorRow(t("text"), parseColor(cs.color)),
        colorRow(t("bg"), effBg(el)),
        px(cs.borderTopWidth) > 0
          ? colorRow(t("border"), parseColor(cs.borderTopColor))
          : null,
      );
    } else noSel(body);
    if (window.EyeDropper)
      body.append(
        h(
          "div",
          { class: "row" },
          h(
            "button",
            {
              onclick: async () => {
                try {
                  const r = await new EyeDropper().open(),
                    c = parseColor(
                      "rgb(" +
                        parseInt(r.sRGBHex.slice(1, 3), 16) +
                        "," +
                        parseInt(r.sRGBHex.slice(3, 5), 16) +
                        "," +
                        parseInt(r.sRGBHex.slice(5, 7), 16) +
                        ")",
                    );
                  copy(fmtColor(c, ui.cfg.devColor || "hex"));
                } catch (_) {}
              },
            },
            svg("eye"),
            h("span", { text: t("eye") }),
          ),
        ),
      );
    body.append(
      h(
        "div",
        { class: "row" },
        h("button", {
          text: t("scanC"),
          onclick: () => {
            ui.palette = scanPalette();
            build();
          },
        }),
      ),
    );
    if (ui.palette) {
      body.append(h("h4", { text: t("palette") }));
      const g = h("div", { class: "pal" });
      for (const [hx, cnt] of ui.palette) {
        const c = parseColor(
            "rgb(" +
              parseInt(hx.slice(1, 3), 16) +
              "," +
              parseInt(hx.slice(3, 5), 16) +
              "," +
              parseInt(hx.slice(5, 7), 16) +
              ")",
          ),
          txt = fmtColor(c, ui.cfg.devColor || "hex");
        g.append(
          h(
            "div",
            { title: txt, onclick: () => copy(txt) },
            h("span", { class: "sw" }, h("i", { style: `background:${hx}` })),
            h("span", { text: txt.length > 11 ? hx : txt }),
            h("div", { text: "×" + cnt }),
          ),
        );
      }
      body.append(g);
    }
  }

  // --- Font ---
  function scanFonts() {
    const f = new Map(),
      tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n = 0,
      node;
    while ((node = tw.nextNode()) && n < 6000) {
      const tx = node.nodeValue.trim();
      if (!tx) continue;
      const el = node.parentElement;
      if (
        !el ||
        (el.closest && el.closest("#onipat-devtool")) ||
        /^(script|style|noscript)$/i.test(el.tagName)
      )
        continue;
      n++;
      const cs = getComputedStyle(el);
      if (cs.display === "none") continue;
      const k = [
        usedFont(cs.fontFamily),
        cs.fontWeight,
        cs.fontSize,
        cs.fontStyle,
      ].join("|");
      f.set(k, (f.get(k) || 0) + tx.length);
    }
    return Array.from(f)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40);
  }
  function tabFont(body) {
    const el = ui.sel;
    if (el && el.isConnected) {
      const cs = getComputedStyle(el);
      body.append(
        h("h4", { text: label(el) }),
        kv([
          [t("usedFont"), usedFont(cs.fontFamily)],
          [t("stack"), cs.fontFamily],
          [t("fsize"), cs.fontSize],
          [t("weight"), cs.fontWeight],
          ["style", cs.fontStyle],
          [t("lh"), cs.lineHeight],
          [t("ls"), cs.letterSpacing],
        ]),
      );
    } else noSel(body);
    body.append(
      h(
        "div",
        { class: "row" },
        h("button", {
          text: t("scanF"),
          onclick: () => {
            ui.fonts = scanFonts();
            build();
          },
        }),
      ),
    );
    if (ui.fonts) {
      const tb = h("table");
      for (const [k, c] of ui.fonts) {
        const [fam, w, s, st] = k.split("|");
        tb.append(
          h(
            "tr",
            null,
            h("td", {
              onclick: () => copy(fam),
              style: `font-family:${JSON.stringify(fam.replace(/ \(.*\)$/, ""))}`,
              text: fam,
            }),
            h("td", { text: `${w}${st === "italic" ? " i" : ""} · ${s}` }),
            h("td", { text: c + " " + t("chars") }),
          ),
        );
      }
      body.append(tb);
    }
    try {
      const wf = Array.from(document.fonts || []);
      if (wf.length) {
        body.append(h("h4", { text: t("webFonts") }));
        const tb = h("table");
        for (const ff of wf.slice(0, 40))
          tb.append(
            h(
              "tr",
              null,
              h("td", {
                text: ff.family.replace(/^["']|["']$/g, ""),
                onclick: () => copy(ff.family),
              }),
              h("td", {
                text: ff.weight + (ff.style === "italic" ? " i" : ""),
              }),
              h("td", {
                class: ff.status === "loaded" ? "ok" : "mut",
                text: ff.status === "loaded" ? t("loaded") : t("notLoaded"),
              }),
            ),
          );
        body.append(tb);
      }
    } catch (_) {}
  }

  // --- Bố cục ---
  function tabLayout(body) {
    const g = ui.g;
    body.append(
      chk("edges", t("gEdges")),
      chk("center", t("gCenter")),
      chk("box", t("gBox")),
      chk("dist", t("gDist")),
      chk("outline", t("gOutline")),
    );
    const num = (k, n) => {
      const i = h("input", { type: "number", min: 1, max: 24 });
      i.value = g[k];
      i.addEventListener("input", () => {
        g[k] = clamp(parseInt(i.value) || 1, 1, 24);
        lastSig = "";
      });
      i.addEventListener("keydown", (e) => e.stopPropagation());
      return h(
        "label",
        { class: "row" },
        h("span", { class: "mut", text: t(n) }),
        i,
      );
    };
    body.append(
      h("h4", { text: t("gGrid") }),
      h("div", { class: "row w" }, num("cols", "cols"), num("rows", "rows")),
    );
    if (!ui.sel) noSel(body);
  }

  // --- Kiểm tra trang ---
  function runAudit() {
    const q = (s) =>
      Array.from(document.querySelectorAll(s)).filter(
        (e) => !(e.closest && e.closest("#onipat-devtool")),
      );
    const name = (e) =>
      e.getAttribute("aria-label") ||
      e.getAttribute("aria-labelledby") ||
      e.getAttribute("title") ||
      (e.textContent || "").trim() ||
      (e.querySelector && e.querySelector('img[alt]:not([alt=""])')) ||
      "";
    const heads = q("h1,h2,h3,h4,h5,h6"),
      issues = [];
    const h1 = heads.filter((e) => e.tagName === "H1").length;
    if (!h1) issues.push([t("noH1"), []]);
    else if (h1 > 1)
      issues.push([
        t("multiH1") + " (" + h1 + ")",
        heads.filter((e) => e.tagName === "H1"),
      ]);
    const skip = [];
    let last = 0;
    for (const e of heads) {
      const l = +e.tagName[1];
      if (last && l > last + 1) skip.push(e);
      last = l;
    }
    if (skip.length) issues.push([t("skipH"), skip]);
    const noAlt = q("img").filter((e) => !e.hasAttribute("alt"));
    if (noAlt.length) issues.push([t("imgNoAlt"), noAlt]);
    const le = q("a").filter((e) => !name(e));
    if (le.length) issues.push([t("linkEmpty"), le]);
    const be = q("button,[role=button]").filter(
      (e) => !name(e) && !e.getAttribute("value"),
    );
    if (be.length) issues.push([t("btnEmpty"), be]);
    const ie = q(
      "input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea",
    ).filter(
      (e) =>
        !(
          e.id &&
          document.querySelector('label[for="' + CSS.escape(e.id) + '"]')
        ) &&
        !e.closest("label") &&
        !e.getAttribute("aria-label") &&
        !e.getAttribute("aria-labelledby") &&
        !e.getAttribute("title"),
    );
    if (ie.length) issues.push([t("inputNoLabel"), ie]);
    const seen = new Map();
    for (const e of q("[id]")) {
      (seen.get(e.id) || seen.set(e.id, []).get(e.id)).push(e);
    }
    const dup = [];
    for (const l of seen.values()) if (l.length > 1) dup.push(...l);
    if (dup.length) issues.push([t("dupId"), dup]);
    const m = (n) => {
      const e = document.querySelector(
        'meta[name="' + n + '"],meta[property="' + n + '"]',
      );
      return e ? e.content : "";
    };
    return {
      issues,
      heads,
      meta: [
        ["title", document.title],
        ["lang", document.documentElement.lang],
        ["charset", document.characterSet],
        ["viewport", m("viewport")],
        ["description", m("description")],
        [
          "canonical",
          (document.querySelector("link[rel=canonical]") || {}).href || "",
        ],
        ["og:title", m("og:title")],
        ["og:image", m("og:image")],
        ["theme-color", m("theme-color")],
      ],
    };
  }
  const goTo = (e) => {
    ui.sel = e;
    try {
      e.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch (_) {}
    ui.tab = "els";
    rebuild();
  };
  function tabAudit(body) {
    body.append(
      h(
        "div",
        { class: "row" },
        h("button", {
          class: "pri",
          text: t("runAudit"),
          onclick: () => {
            ui.audit = runAudit();
            build();
          },
        }),
      ),
    );
    const A = ui.audit;
    if (!A) return;
    body.append(h("h4", { text: t("meta") }), kv(A.meta));
    body.append(h("h4", { text: t("headings") + " (" + A.heads.length + ")" }));
    const hl = h("div", { class: "rule" }, h("div", { class: "dl" }));
    for (const e of A.heads.slice(0, 80))
      hl.firstChild.append(
        h(
          "div",
          {
            class: "d",
            style: `padding-left:${(+e.tagName[1] - 1) * 12}px;cursor:pointer`,
            onclick: () => goTo(e),
          },
          h("span", { class: "tg", text: e.tagName.toLowerCase() }),
          h("span", { text: (e.textContent || "").trim().slice(0, 60) }),
        ),
      );
    body.append(hl);
    if (!A.issues.length) body.append(h("p", { class: "ok", text: t("ok") }));
    for (const [title, els] of A.issues) {
      body.append(
        h("h4", {
          class: "bad",
          text: title + (els.length ? " (" + els.length + ")" : ""),
        }),
      );
      if (els.length) {
        const l = h("div", { class: "rule" }, h("div", { class: "dl" }));
        for (const e of els.slice(0, 30))
          l.firstChild.append(
            h(
              "div",
              { class: "d", style: "cursor:pointer", onclick: () => goTo(e) },
              tagLabel(e),
            ),
          );
        body.append(l);
      }
    }
  }

  // --- Công cụ ---
  function tabTools(body) {
    const sw = (txt, on, fn) => {
      const i = h("input", { type: "checkbox" });
      i.checked = on;
      i.addEventListener("change", () => fn(i.checked));
      return h("label", { class: "sw2" }, i, h("span", { text: txt }));
    };
    body.append(
      sw(t("ruler"), ui.rulerOn, (v) => {
        ui.rulerOn = v;
        ui.ruler = null;
        if (v) {
          ui.picking = false;
          ui.hov = null;
        }
        lastSig = "";
        build();
      }),
    );
    if (ui.rulerOn) body.append(h("p", { class: "mut", text: t("rulerHint") }));
    body.append(
      sw(t("edit"), document.designMode === "on", (v) => {
        document.designMode = v ? "on" : "off";
      }),
    );
    body.append(
      sw(t("noCss"), pageCssOff, (v) => {
        pageCssOff = v;
        for (const s of document.styleSheets) {
          if (s.ownerNode && s.ownerNode.id === "onipat-devtool-css") continue;
          try {
            s.disabled = v;
          } catch (_) {}
        }
      }),
    );
    // ảnh
    body.append(h("h4", { text: t("images") }));
    const imgs = Array.from(document.images)
      .filter((i) => i.currentSrc || i.src)
      .slice(0, 60);
    for (const im of imgs) {
      const u = im.currentSrc || im.src;
      body.append(
        h(
          "div",
          {
            class: "cp",
            onclick: () => {
              ui.sel = im;
              try {
                im.scrollIntoView({ block: "center", behavior: "smooth" });
              } catch (_) {}
              lastSig = "";
            },
          },
          h("img", { src: u, referrerpolicy: "no-referrer" }),
          h("span", {
            style: "flex:1",
            text:
              u.replace(/^https?:\/\//, "") +
              "  ·  " +
              im.naturalWidth +
              "×" +
              im.naturalHeight +
              " / " +
              Math.round(im.getBoundingClientRect().width) +
              "×" +
              Math.round(im.getBoundingClientRect().height),
          }),
          h("button", {
            text: t("open"),
            onclick: (e) => {
              e.stopPropagation();
              api.runtime
                .sendMessage({
                  type: "openViewer",
                  url: u,
                  referer: location.href,
                  title: im.alt || "",
                })
                .catch(() => {});
            },
          }),
        ),
      );
    }
    if (!imgs.length) body.append(h("p", { class: "mut", text: "—" }));
    // lưu trữ
    body.append(h("h4", { text: t("storage") }));
    for (const [nm, st] of [
      ["localStorage", "localStorage"],
      ["sessionStorage", "sessionStorage"],
    ]) {
      let keys = [];
      try {
        keys = Object.keys(window[st]);
      } catch (_) {
        continue;
      }
      const tb = h("table");
      for (const k of keys.slice(0, 60)) {
        let v = "";
        try {
          v = window[st].getItem(k) || "";
        } catch (_) {}
        tb.append(
          h(
            "tr",
            null,
            h("td", { text: k, onclick: () => copy(k) }),
            h("td", {
              style: "text-align:left;color:var(--mut);word-break:break-all",
              text: v.length > 60 ? v.slice(0, 60) + "…" : v,
              onclick: () => copy(v),
            }),
            h(
              "td",
              null,
              h(
                "button",
                {
                  title: t("delKey"),
                  style: "min-height:18px;padding:0 5px",
                  onclick: () => {
                    try {
                      window[st].removeItem(k);
                    } catch (_) {}
                    build();
                  },
                },
                svg("trash"),
              ),
            ),
          ),
        );
      }
      body.append(
        h(
          "div",
          { class: "row" },
          h("b", { text: nm + " (" + keys.length + ")" }),
          keys.length
            ? h("button", {
                style: "margin-left:auto",
                text: t("clearAll"),
                onclick: () => {
                  try {
                    window[st].clear();
                  } catch (_) {}
                  build();
                },
              })
            : null,
        ),
        keys.length ? tb : null,
      );
    }
    const ck = (document.cookie || "").split(/;\s*/).filter(Boolean);
    body.append(
      h(
        "div",
        { class: "row" },
        h("b", { text: t("cookies") + " (" + ck.length + ")" }),
      ),
    );
    if (ck.length) {
      const tb = h("table");
      for (const c of ck.slice(0, 60)) {
        const i = c.indexOf("="),
          k = i < 0 ? c : c.slice(0, i),
          v = i < 0 ? "" : c.slice(i + 1);
        tb.append(
          h(
            "tr",
            null,
            h("td", { text: k, onclick: () => copy(k) }),
            h("td", {
              style: "text-align:left;color:var(--mut);word-break:break-all",
              text: v.length > 60 ? v.slice(0, 60) + "…" : v,
              onclick: () => copy(v),
            }),
          ),
        );
      }
      body.append(tb);
    }
  }
  // ---------- Console + Mạng ----------
  const devReq = (o) => {
    try {
      document.dispatchEvent(
        new CustomEvent("__wo_dreq", { detail: JSON.stringify(o) }),
      );
    } catch (_) {}
  };
  const hms = (ts) => {
    const d = new Date(ts);
    return (
      d.toTimeString().slice(0, 8) +
      "." +
      String(d.getMilliseconds()).padStart(3, "0")
    );
  };
  const conGrp = (e) =>
    e.k === "error" || e.k === "err"
      ? "error"
      : e.k === "warn"
        ? "warn"
        : e.k === "info"
          ? "info"
          : "log";
  const conPass = (e) => {
    if (
      e.k !== "in" &&
      e.k !== "out" &&
      ui.conF !== "all" &&
      conGrp(e) !== ui.conF
    )
      return false;
    const q = ui.conQ.toLowerCase();
    return !q || e.a.join(" ").toLowerCase().includes(q);
  };
  function conRow(e) {
    const r = h("div", { class: "cr2 " + e.k }),
      pre = e.k === "in" ? "› " : e.k === "out" ? "← " : "";
    r.append(
      h("span", { class: "ct", text: e.t ? hms(e.t) : "" }),
      h("span", { class: "cm", text: pre + e.a.join(" ") }),
    );
    if (e.s) r.lastChild.append(h("div", { class: "cs", text: e.s }));
    return r;
  }
  function conAdd(e) {
    ui.con.push(e);
    if (ui.con.length > 600) ui.con.shift();
    const l = ui.conList;
    if (ui.tab !== "con" || !l || !l.isConnected || !conPass(e)) return;
    const near = l.scrollHeight - l.scrollTop - l.clientHeight < 40;
    l.append(conRow(e));
    while (l.childNodes.length > 600) l.firstChild.remove();
    if (near) l.scrollTop = l.scrollHeight;
  }
  let netTimer = 0;
  const schedNet = () => {
    clearTimeout(netTimer);
    netTimer = setTimeout(() => {
      if (ui && ui.tab === "net" && ui.netList) renderNet();
    }, 250);
  };
  function onRes(ev) {
    let m;
    try {
      m = JSON.parse(ev.detail);
    } catch (_) {
      return;
    }
    if (!ui) return;
    if (m.type === "sync") {
      ui.con = (m.con || []).concat(
        ui.con.filter((x) => x.k === "in" || x.k === "out" || x.k === "err"),
      );
      for (const r of m.net || []) ui.recs.set(r.id, r);
      if (ui.tab === "con") build();
      else if (ui.tab === "net") schedNet();
    } else if (m.type === "con") conAdd(m.e);
    else if (m.type === "clear") {
      ui.con = [];
      if (ui.conList) ui.conList.textContent = "";
    } else if (m.type === "net") {
      ui.recs.set(m.r.id, m.r);
      if (ui.tab === "net") schedNet();
    } else if (m.type === "compl") acShow(m);
    else if (m.type === "evalres")
      conAdd({ k: m.ok ? "out" : "err", a: [m.v], t: Date.now(), s: "" });
  }
  const markSel = () => {
    document
      .querySelectorAll("[data-onipat-sel]")
      .forEach((x) => x.removeAttribute("data-onipat-sel"));
    if (ui.sel && ui.sel.isConnected)
      ui.sel.setAttribute("data-onipat-sel", "1");
  };
  function tabCon(body) {
    const seg = h("div", { class: "seg" });
    for (const [k, n] of [
      ["all", "conAll"],
      ["error", "conErr"],
      ["warn", "conWarn"],
      ["info", "conInfo"],
      ["log", "conLog"],
    ])
      seg.append(
        h("button", {
          class: ui.conF === k ? "on" : "",
          text: t(n),
          onclick: () => {
            ui.conF = k;
            build();
          },
        }),
      );
    const f = h("input", {
      class: "f",
      type: "search",
      placeholder: t("conFilter"),
    });
    f.value = ui.conQ;
    f.addEventListener("input", () => {
      ui.conQ = f.value;
      fill();
    });
    f.addEventListener("keydown", (e) => e.stopPropagation());
    body.append(
      h(
        "div",
        { class: "row w" },
        seg,
        h("button", {
          text: t("conClear"),
          onclick: () => {
            ui.con = [];
            fill();
          },
        }),
      ),
      f,
    );
    const list = h("div", { class: "conl", style: "margin-top:6px" });
    ui.conList = list;
    body.append(list);
    const fill = () => {
      list.textContent = "";
      const rows = ui.con.filter(conPass);
      if (!rows.length)
        list.append(h("div", { class: "cr2 mut", text: t("conEmpty") }));
      for (const e of rows.slice(-600)) list.append(conRow(e));
      list.scrollTop = list.scrollHeight;
    };
    fill();
    const ta = h("textarea", {
      class: "coninp",
      placeholder: t("conPrompt"),
      title: t("conTip"),
      spellcheck: "false",
    });
    const acBox = h("div", { class: "ac", style: "display:none" });
    ui.acBox = acBox;
    const wrap = h("div", { class: "acw" }, acBox, ta);
    const KW = [
      "const",
      "let",
      "var",
      "function",
      "return",
      "await",
      "async",
      "new",
      "typeof",
      "instanceof",
      "if",
      "else",
      "for",
      "while",
      "try",
      "catch",
      "throw",
      "class",
      "true",
      "false",
      "null",
      "undefined",
    ];
    const ctxOf = () => {
      const before = ta.value.slice(0, ta.selectionStart);
      const m =
        /((?:[A-Za-z_$][\w$]*)(?:\.[A-Za-z_$][\w$]*|\[(?:'[^']*'|"[^"]*"|\d+)\])*)\.([A-Za-z_$][\w$]*)?$/.exec(
          before,
        );
      if (m)
        return {
          base: m[1],
          prefix: m[2] || "",
          start: ta.selectionStart - (m[2] || "").length,
        };
      const g = /(?:^|[^\w$.])([A-Za-z_$][\w$]*)$/.exec(before);
      return g
        ? { base: "", prefix: g[1], start: ta.selectionStart - g[1].length }
        : null;
    };
    let tm = 0;
    const ask = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        const c = ctxOf();
        if (!c) return acHide();
        markSel();
        ui.acCtx = c;
        ui.acCtx.kw = !c.base
          ? KW.filter((k) => k.startsWith(c.prefix) && k !== c.prefix)
          : [];
        devReq({
          op: "complete",
          id: ++ui.acId,
          base: c.base,
          prefix: c.prefix,
        });
      }, 70);
    };
    const accept = (i) => {
      const it = ui.acItems[i],
        c = ui.acCtx;
      if (!it || !c) return;
      ta.value =
        ta.value.slice(0, c.start) + it.n + ta.value.slice(ta.selectionStart);
      ta.selectionStart = ta.selectionEnd = c.start + it.n.length;
      acHide();
      ask();
    };
    ui.acAccept = accept;
    ta.addEventListener("input", ask);
    ta.addEventListener("blur", () => setTimeout(acHide, 150));
    ta.addEventListener("keydown", (e) => {
      e.stopPropagation();
      const open = acBox.style.display !== "none" && ui.acItems.length;
      if (open && e.key === "ArrowDown") {
        e.preventDefault();
        ui.acSel = (ui.acSel + 1) % ui.acItems.length;
        acDraw();
        return;
      }
      if (open && e.key === "ArrowUp") {
        e.preventDefault();
        ui.acSel = (ui.acSel - 1 + ui.acItems.length) % ui.acItems.length;
        acDraw();
        return;
      }
      if (open && e.key === "Tab") {
        e.preventDefault();
        accept(Math.max(0, ui.acSel));
        return;
      }
      if (open && e.key === "Enter" && ui.acSel >= 0) {
        e.preventDefault();
        accept(ui.acSel);
        return;
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        acHide();
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const code = ta.value.trim();
        if (!code) return;
        acHide();
        ui.hist.push(code);
        ui.hi = ui.hist.length;
        ta.value = "";
        markSel();
        conAdd({ k: "in", a: [code], t: Date.now(), s: "" });
        devReq({ op: "eval", code, id: ++ui.evalId });
      } else if (
        e.key === "ArrowUp" &&
        !ta.value.includes("\n") &&
        ui.hist.length
      ) {
        e.preventDefault();
        ui.hi = Math.max(0, ui.hi - 1);
        ta.value = ui.hist[ui.hi] || "";
      } else if (
        e.key === "ArrowDown" &&
        !ta.value.includes("\n") &&
        ui.hist.length
      ) {
        e.preventDefault();
        ui.hi = Math.min(ui.hist.length, ui.hi + 1);
        ta.value = ui.hist[ui.hi] || "";
      }
    });
    ta.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") ask();
    });
    body.append(wrap);
  }
  function acHide() {
    if (!ui || !ui.acBox) return;
    ui.acBox.style.display = "none";
    ui.acItems = [];
    ui.acSel = -1;
  }
  function acDraw() {
    const box = ui.acBox,
      c = ui.acCtx;
    if (!box || !c) return;
    box.textContent = "";
    ui.acItems.forEach((it, i) => {
      const n = h("span");
      n.append(
        h("b", { text: it.n.slice(0, c.prefix.length) }),
        it.n.slice(c.prefix.length),
      );
      const row = h(
        "div",
        { class: "ai" + (i === ui.acSel ? " on" : "") },
        n,
        h("i", {
          text:
            it.t === "f"
              ? "ƒ"
              : it.t === "o"
                ? "{}"
                : it.t === "k"
                  ? "kw"
                  : "•",
        }),
      );
      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        ui.acAccept(i);
      });
      box.append(row);
    });
    const on = box.querySelector(".ai.on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  }
  function acShow(m) {
    if (!ui || m.id !== ui.acId || !ui.acBox || !ui.acCtx) return;
    const items = (m.items || []).slice();
    for (const k of ui.acCtx.kw || [])
      if (!items.some((x) => x.n === k)) items.push({ n: k, t: "k" });
    const only = items.length === 1 && items[0].n === ui.acCtx.prefix;
    if (!items.length || only || (!ui.acCtx.base && ui.acCtx.prefix.length < 1))
      return acHide();
    ui.acItems = items.slice(0, 40);
    ui.acSel = -1;
    ui.acBox.style.display = "block";
    acDraw();
  }
  const fmtB = (n) =>
    n == null || isNaN(n)
      ? "—"
      : n >= 1048576
        ? (n / 1048576).toFixed(2) + " MB"
        : n >= 1024
          ? (n / 1024).toFixed(1) + " KB"
          : n + " B";
  const fmtT = (ms) =>
    ms >= 1000 ? (ms / 1000).toFixed(2) + " s" : Math.round(ms) + " ms";
  function netType(it) {
    const n = it.name.split("?")[0].toLowerCase();
    if (it.it === "navigation" || it.it === "iframe" || it.it === "frame")
      return "doc";
    if (it.it === "fetch" || it.it === "xmlhttprequest" || it.it === "beacon")
      return "fetch";
    if (/\.(woff2?|ttf|otf|eot)$/.test(n)) return "font";
    if (it.it === "script" || /\.m?js$/.test(n)) return "js";
    if (/\.css$/.test(n) || (it.it === "link" && /css/.test(n))) return "css";
    if (
      it.it === "img" ||
      it.it === "image" ||
      /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp)$/.test(n)
    )
      return "img";
    if (
      /\.(mp4|webm|m3u8|mp3|ogg|m4a|wav)$/.test(n) ||
      it.it === "video" ||
      it.it === "audio"
    )
      return "media";
    return "other";
  }
  function netEntries() {
    const list = [],
      nav = performance.getEntriesByType("navigation")[0];
    if (nav && ui.netFrom === 0)
      list.push({
        key: "nav",
        name: nav.name,
        it: "navigation",
        st: 0,
        d: nav.duration,
        ts: nav.transferSize,
        es: nav.encodedBodySize,
        ds: nav.decodedBodySize,
        status: nav.responseStatus,
        proto: nav.nextHopProtocol,
        e: nav,
      });
    for (const e of performance.getEntriesByType("resource"))
      if (e.startTime >= ui.netFrom)
        list.push({
          key: e.name + "@" + e.startTime,
          name: e.name,
          it: e.initiatorType,
          st: e.startTime,
          d: e.duration,
          ts: e.transferSize,
          es: e.encodedBodySize,
          ds: e.decodedBodySize,
          status: e.responseStatus,
          proto: e.nextHopProtocol,
          e,
        });
    const recs = Array.from(ui.recs.values()),
      used = new Set();
    for (const it of list) {
      if (it.it !== "fetch" && it.it !== "xmlhttprequest") continue;
      const r = recs
        .filter((x) => !used.has(x.id) && x.url === it.name)
        .sort((a, b) => Math.abs(a.t0 - it.st) - Math.abs(b.t0 - it.st))[0];
      if (r && Math.abs(r.t0 - it.st) < 500) {
        used.add(r.id);
        it.rec = r;
      }
    }
    for (const r of recs)
      if (!used.has(r.id) && r.t0 >= ui.netFrom)
        list.push({
          key: "rec" + r.id,
          name: r.url,
          it: r.kind === "fetch" ? "fetch" : "xmlhttprequest",
          st: r.t0,
          d: (r.t1 || performance.now()) - r.t0,
          rec: r,
        });
    for (const it of list) {
      if (it.rec) {
        if (it.rec.status != null) it.status = it.rec.status;
        it.method = it.rec.method;
      } else it.method = it.it === "navigation" ? "GET" : "GET";
    }
    return list.sort((a, b) => a.st - b.st);
  }
  const stCls = (s) =>
    !s ? "mut" : s >= 400 ? "bad" : s >= 300 ? "mut" : "ok";
  function renderNet() {
    const box = ui.netList;
    if (!box) return;
    const all = netEntries(),
      q = ui.netQ.toLowerCase();
    const rows = all.filter(
      (it) =>
        (ui.netType === "all" || netType(it) === ui.netType) &&
        (!q || it.name.toLowerCase().includes(q)) &&
        (!ui.netErr || it.status >= 400 || (it.rec && it.rec.error)),
    );
    const t0 = Math.min(...rows.map((r) => r.st), 0),
      t1 = Math.max(...rows.map((r) => r.st + r.d), 1),
      span = Math.max(1, t1 - t0);
    box.textContent = "";
    box.append(
      h(
        "div",
        { class: "nh" },
        h("span", { text: t("nName") }),
        h("span", { text: t("nStatus") }),
        h("span", { text: t("nType") }),
        h("span", { text: t("nSize") }),
        h("span", { text: t("nTime") }),
        h("span"),
      ),
    );
    if (!rows.length)
      box.append(
        h("div", {
          class: "nr mut",
          style: "cursor:default",
          text: t("netEmpty"),
        }),
      );
    for (const it of rows.slice(0, 500)) {
      let u;
      try {
        u = new URL(it.name);
      } catch (_) {
        u = null;
      }
      const nm = u
          ? (u.pathname.split("/").pop() || u.hostname) + u.search
          : it.name,
        size =
          it.ts === 0 && it.ds > 0
            ? t("cache")
            : it.ts > 0
              ? fmtB(it.ts)
              : it.rec && it.rec.size != null
                ? fmtB(it.rec.size)
                : it.es
                  ? fmtB(it.es)
                  : "—";
      const st =
        it.rec && it.rec.error
          ? "✕"
          : it.status || (it.rec && !it.rec.t1 ? "…" : "—");
      const row = h(
        "div",
        {
          class: "nr" + (it.key === ui.netSel ? " on" : ""),
          title: it.name,
          onclick: () => {
            ui.netSel = it.key;
            renderNet();
          },
        },
        h("span", { class: "nm", text: nm }),
        h("span", {
          class: stCls(it.status) + (it.rec && it.rec.error ? " bad" : ""),
          text: String(st),
        }),
        h("span", { class: "mut", text: netType(it) }),
        h("span", { class: "mut", text: size }),
        h("span", { class: "mut", text: fmtT(it.d) }),
        h(
          "span",
          { class: "wf" },
          h("i", {
            style: `left:${(((it.st - t0) / span) * 100).toFixed(2)}%;width:${Math.max(1.5, (it.d / span) * 100).toFixed(2)}%`,
          }),
        ),
      );
      box.append(row);
    }
    let tot = 0;
    for (const it of rows) tot += it.ts > 0 ? it.ts : 0;
    if (ui.netSum)
      ui.netSum.textContent =
        rows.length +
        " " +
        t("netCount") +
        "  ·  " +
        fmtB(tot) +
        " " +
        t("netTransfer") +
        "  ·  " +
        fmtT(t1 - t0);
    renderNetDetail(all.find((x) => x.key === ui.netSel));
  }
  const curl = (it) => {
    const r = it.rec || {},
      hd = Object.entries(r.reqHeaders || {})
        .map(
          ([k, v]) =>
            " -H '" + k + ": " + String(v).replace(/'/g, "'\\''") + "'",
        )
        .join("");
    return (
      "curl '" +
      it.name +
      "'" +
      ((r.method || "GET") !== "GET" ? " -X " + r.method : "") +
      hd +
      (r.body ? " --data-raw '" + r.body.replace(/'/g, "'\\''") + "'" : "")
    );
  };
  function renderNetDetail(it) {
    const d = ui.netDet;
    if (!d) return;
    d.textContent = "";
    if (!it) return;
    const e = it.e,
      r = it.rec,
      f = (a, b) => (e && a > 0 && b >= a ? fmtT(b - a) : "—");
    d.append(
      h("h4", { text: t("nUrl") }),
      h("div", { class: "code", text: it.name, onclick: () => copy(it.name) }),
    );
    d.append(
      h("div", { class: "row" }),
      kv([
        [t("nMethod"), it.method],
        [
          t("nStatus"),
          it.status || (r && r.error)
            ? r && r.error
              ? t("failed")
              : it.status + (r && r.statusText ? " " + r.statusText : "")
            : "—",
        ],
        [t("nType"), netType(it) + " (" + it.it + ")"],
        [t("nProto"), it.proto || ""],
        [t("nTransfer"), it.ts != null ? fmtB(it.ts) : ""],
        [t("nEncoded"), it.es != null ? fmtB(it.es) : ""],
        [t("nDecoded"), it.ds != null ? fmtB(it.ds) : ""],
      ]),
    );
    if (e && e.requestStart > 0)
      d.append(
        h("h4", { text: t("timing") }),
        kv([
          [t("tRedirect"), f(e.redirectStart, e.redirectEnd)],
          [t("tDns"), f(e.domainLookupStart, e.domainLookupEnd)],
          [t("tConnect"), f(e.connectStart, e.connectEnd)],
          [
            t("tSsl"),
            e.secureConnectionStart > 0
              ? f(e.secureConnectionStart, e.connectEnd)
              : "—",
          ],
          [t("tWait"), f(e.requestStart, e.responseStart)],
          [t("tDownload"), f(e.responseStart, e.responseEnd)],
        ]),
      );
    if (r) {
      const hd = (o) => {
        const k = Object.entries(o || {});
        return k.length ? kv(k.map(([a, b]) => [a, b])) : null;
      };
      if (r.reqHeaders && Object.keys(r.reqHeaders).length)
        d.append(h("h4", { text: t("reqH") }), hd(r.reqHeaders));
      if (r.resHeaders && Object.keys(r.resHeaders).length)
        d.append(h("h4", { text: t("resH") }), hd(r.resHeaders));
      if (r.body)
        d.append(
          h("h4", { text: t("reqBody") }),
          h("pre", { class: "pv", text: r.body }),
        );
      if (r.preview) {
        let pv = r.preview;
        if (/json/i.test(r.ctype || "")) {
          try {
            pv = JSON.stringify(JSON.parse(r.preview), null, 2);
          } catch (_) {}
        }
        d.append(
          h("h4", { text: t("preview") }),
          h("pre", { class: "pv", text: pv.slice(0, 6000) }),
        );
      }
    } else if (it.it === "fetch" || it.it === "xmlhttprequest")
      d.append(h("p", { class: "mut", text: t("noDetail") }));
    d.append(
      h(
        "div",
        { class: "row w" },
        h("button", { text: t("cpUrl"), onclick: () => copy(it.name) }),
        h("button", { text: t("cpCurl"), onclick: () => copy(curl(it)) }),
        h("button", {
          text: t("openUrl"),
          onclick: () => window.open(it.name, "_blank", "noopener"),
        }),
      ),
    );
  }
  function tabNet(body) {
    const sel = h("select");
    for (const [k, n] of [
      ["all", "netAll"],
      ["doc", "netDoc"],
      ["fetch", "netFetch"],
      ["js", "netJs"],
      ["css", "netCss"],
      ["img", "netImg"],
      ["font", "netFont"],
      ["media", "netMedia"],
      ["other", "netOther"],
    ]) {
      const o = h("option", { value: k, text: t(n) });
      if (ui.netType === k) o.selected = true;
      sel.append(o);
    }
    sel.addEventListener("change", () => {
      ui.netType = sel.value;
      renderNet();
    });
    const f = h("input", {
      class: "f",
      type: "search",
      placeholder: t("netFilter"),
      style: "flex:1",
    });
    f.value = ui.netQ;
    f.addEventListener("input", () => {
      ui.netQ = f.value;
      renderNet();
    });
    f.addEventListener("keydown", (e) => e.stopPropagation());
    const er = h(
      "label",
      { class: "sw2", style: "margin:0" },
      (() => {
        const i = h("input", { type: "checkbox" });
        i.checked = ui.netErr;
        i.addEventListener("change", () => {
          ui.netErr = i.checked;
          renderNet();
        });
        return i;
      })(),
      h("span", { text: t("netErrOnly") }),
    );
    body.append(
      h("div", { class: "row w" }, sel, f),
      h(
        "div",
        { class: "row w" },
        er,
        h("button", {
          style: "margin-left:auto",
          text: t("netClear"),
          onclick: () => {
            ui.netFrom = performance.now();
            ui.recs.clear();
            ui.netSel = null;
            renderNet();
          },
        }),
      ),
    );
    ui.netSum = h("div", { class: "mut", style: "margin:4px 0" });
    body.append(ui.netSum);
    ui.netList = h("div", { class: "nlist" });
    ui.netDet = h("div");
    body.append(ui.netList, ui.netDet);
    renderNet();
  }
})();
