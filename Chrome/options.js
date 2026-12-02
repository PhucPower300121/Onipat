const els = document.querySelectorAll("[data-k]");
const s = document.getElementById("s");
browser.storage.local.get(null).then((v) => {
  const c = Object.assign({}, WO_DEFAULTS, v);
  els.forEach((e) => {
    const x = c[e.dataset.k];
    if (e.type === "checkbox") e.checked = !!x;
    else e.value = x;
  });
});
let tm = 0;
els.forEach((e) => {
  if (e.tagName === "TEXTAREA" || e.type === "number" || e.type === "text")
    e.addEventListener("input", () => {
      clearTimeout(tm);
      tm = setTimeout(() => e.dispatchEvent(new Event("change")), 500);
    });
});
els.forEach((e) =>
  e.addEventListener("change", () => {
    const k = e.dataset.k;
    const v =
      e.type === "checkbox"
        ? e.checked
        : e.type === "number" || e.tagName === "SELECT"
          ? isNaN(e.value)
            ? e.value
            : Number(e.value)
          : e.value;
    browser.storage.local.set({ [k]: v }).then(() => {
      s.textContent = WO_T("saved") || "Đã lưu";
      setTimeout(() => (s.textContent = ""), 1200);
    });
  }),
);

// ---- tab + tìm kiếm ----
const tabs = Array.from(document.querySelectorAll("nav button")),
  secs = Array.from(document.querySelectorAll("section.tab"));
function show(id) {
  tabs.forEach((b) => b.classList.toggle("on", b.dataset.tab === id));
  secs.forEach((x) => x.classList.toggle("on", x.dataset.tab === id));
  history.replaceState(null, "", "#" + id);
}
const q = document.getElementById("q");
const norm = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
function filter(v) {
  v = norm(v.trim());
  document.body.classList.toggle("searching", !!v);
  document
    .querySelectorAll(".item")
    .forEach((i) =>
      i.classList.toggle("hide", !!v && !norm(i.textContent).includes(v)),
    );
  document
    .querySelectorAll(".sub")
    .forEach((sub) =>
      sub.classList.toggle(
        "hide",
        !!v && !sub.querySelector(".item:not(.hide)"),
      ),
    );
  secs.forEach((sc) =>
    sc.classList.toggle("empty", !!v && !sc.querySelector(".item:not(.hide)")),
  );
}
q.addEventListener("input", () => filter(q.value));
tabs.forEach((b) =>
  b.addEventListener("click", () => {
    if (q.value) {
      q.value = "";
      filter("");
    }
    show(b.dataset.tab);
  }),
);
show(
  tabs.some((b) => b.dataset.tab === location.hash.slice(1))
    ? location.hash.slice(1)
    : tabs[0].dataset.tab,
);

// ---- i18n: thay chữ theo ngôn ngữ trình duyệt (bản tiếng Việt trong HTML là dự phòng) ----
function render(el, text) {
  // chỉ hỗ trợ <b> và <code>, dựng bằng DOM (không innerHTML)
  el.textContent = "";
  text.split(/(<b>.*?<\/b>|<code>.*?<\/code>)/).forEach((p) => {
    const m = /^<(b|code)>(.*)<\/\1>$/.exec(p);
    if (m) {
      const x = document.createElement(m[1]);
      x.textContent = m[2];
      el.appendChild(x);
    } else if (p) el.appendChild(document.createTextNode(p));
  });
}
document.documentElement.lang =
  WO_I18N.lang() === "auto" ? browser.i18n.getUILanguage() : WO_I18N.lang();
browser.storage.onChanged.addListener((c) => {
  if (c.lang) location.reload();
});
document.querySelectorAll("[data-i]").forEach((e) => {
  const m = WO_T(e.dataset.i);
  if (m) render(e, m);
});
document.querySelectorAll("[data-i-ph]").forEach((e) => {
  const m = WO_T(e.dataset.iPh);
  if (m) e.placeholder = m;
});

// ---- sao lưu / khôi phục ----
(function () {
  const st = browser.storage.local,
    say = (m) => {
      s.textContent = m;
      setTimeout(() => {
        if (s.textContent === m) s.textContent = "";
      }, 2500);
    };
  document.getElementById("bk-export").addEventListener("click", async () => {
    const all = Object.assign({}, WO_DEFAULTS, await st.get(null)),
      out = {};
    for (const k in WO_DEFAULTS) out[k] = all[k];
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: "onipat",
            exportedAt: new Date().toISOString(),
            settings: out,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a"),
      d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download =
      "onipat-settings-" +
      d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0") +
      ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(WO_T("bkExported"));
  });
  const file = document.getElementById("bk-file");
  document
    .getElementById("bk-import")
    .addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0];
    file.value = "";
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()),
        src =
          j &&
          typeof j === "object" &&
          j.settings &&
          typeof j.settings === "object"
            ? j.settings
            : j,
        ok = {};
      for (const k in WO_DEFAULTS)
        if (k in src && typeof src[k] === typeof WO_DEFAULTS[k]) ok[k] = src[k];
      if (ok.siteRules) ok.siteRules = WO_tidyRules(ok.siteRules);
      if (
        !src.siteRules &&
        (src.exclude ||
          src.referKeep ||
          src.fontKeep ||
          src.gstaticCtx ||
          src.gstaticKeep ||
          src.dsExcept)
      ) {
        // bản sao lưu cũ: gộp danh sách loại trừ rời rạc
        const m = WO_migrate(src, WO_DEFAULTS.siteRules);
        ok.siteRules = m.rules;
      }
      const n = Object.keys(ok).length;
      if (!n) {
        say(WO_T("bkInvalid"));
        return;
      }
      await st.set(ok);
      say(WO_T("bkImported", n));
      setTimeout(() => location.reload(), 700);
    } catch (_) {
      say(WO_T("bkInvalid"));
    }
  });
  document.getElementById("bk-reset").addEventListener("click", async () => {
    if (!confirm(WO_T("bkResetConfirm"))) return;
    await st.clear();
    location.reload();
  });
})();

// ---- quy tắc theo trang (siteRules) ----
(function () {
  const st = browser.storage.local,
    list = document.getElementById("r-list"),
    inp = document.getElementById("r-host");
  const GN = {
    media: "Thanh media",
    block: "Chặn quảng cáo",
    fonts: "Font",
    gstatic: "gstatic",
    referer: "Referer",
    privacy: "Riêng tư",
    links: "Liên kết",
    perf: "Hiệu năng",
    copy: "Mở khoá chuột phải",
    yt: "YouTube",
    tabs: "Discard tab",
  };
  let rules = {};
  const gname = (g) => WO_T("grp_" + g) || GN[g];
  const save = () =>
    st.set({ siteRules: rules }).then(() => {
      s.textContent = WO_T("saved") || "Đã lưu";
      setTimeout(() => (s.textContent = ""), 1200);
    });
  function draw() {
    list.textContent = "";
    const hosts = Object.keys(rules).sort();
    if (!hosts.length) {
      const p = document.createElement("div");
      p.className = "note";
      p.textContent = WO_T("o_rules_empty") || "Chưa có quy tắc nào.";
      list.appendChild(p);
      return;
    }
    for (const h of hosts) {
      const row = document.createElement("div");
      row.className = "rrow";
      const b = document.createElement("b");
      b.textContent = h;
      row.appendChild(b);
      const cur = rules[h] || [],
        all = cur.indexOf("*") >= 0;
      const chip = (label, on, fn, cls) => {
        const c = document.createElement("button");
        c.type = "button";
        c.className = "chip" + (on ? " on" : "") + (cls ? " " + cls : "");
        c.textContent = label;
        c.addEventListener("click", fn);
        row.appendChild(c);
      };
      chip(WO_T("o_rules_all") || "Tất cả", all, () => {
        rules[h] = all ? [] : ["*"];
        save();
        draw();
      });
      for (const g of WO_GROUPS)
        chip(gname(g), all || cur.indexOf(g) >= 0, () => {
          if (all) return;
          const a =
            cur.indexOf(g) >= 0 ? cur.filter((x) => x !== g) : cur.concat(g);
          if (!a.length) delete rules[h];
          else rules[h] = a;
          save();
          draw();
        });
      chip(
        "",
        false,
        () => {
          delete rules[h];
          save();
          draw();
        },
        "del",
      );
      const del = row.lastChild;
      del.title = WO_T("vwDelete") || "Xoá";
      const sv = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      for (const [k, v] of [
        ["viewBox", "0 0 24 24"],
        ["width", "15"],
        ["height", "15"],
        ["fill", "none"],
        ["stroke", "currentColor"],
        ["stroke-width", "2"],
        ["stroke-linecap", "round"],
        ["stroke-linejoin", "round"],
      ])
        sv.setAttribute(k, v);
      const pt = document.createElementNS("http://www.w3.org/2000/svg", "path");
      pt.setAttribute(
        "d",
        "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
      );
      sv.appendChild(pt);
      del.appendChild(sv);
      list.appendChild(row);
    }
  }
  const add = () => {
    const h = WO_hostList(inp.value)[0];
    inp.value = "";
    if (!h || !/^[a-z0-9.-]+$/.test(h)) return;
    if (!rules[h]) rules[h] = ["*"];
    save();
    draw();
  };
  document.getElementById("r-add").addEventListener("click", add);
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") add();
  });
  st.get("siteRules").then((v) => {
    rules = Object.assign({}, v.siteRules || WO_DEFAULTS.siteRules);
    draw();
  });
  browser.storage.onChanged.addListener((c) => {
    if (
      c.siteRules &&
      JSON.stringify(c.siteRules.newValue) !== JSON.stringify(rules)
    ) {
      rules = Object.assign({}, c.siteRules.newValue || {});
      draw();
    }
  });
})();

// ---- cấu hình nhanh ----
(function () {
  const PRE = {
    light: {
      hideCanvas: false,
      textCache: false,
      noAnim: false,
      lazy: true,
      tidy: false,
      skipHidden: false,
      canvasNoise: false,
      fontSpoof: false,
      webrtc: "off",
      cleanUrl: true,
      passive: false,
      lightFx: false,
      blockFonts: false,
      blockGoogleExtras: false,
      cssPrune: false,
      cssVarPrune: false,
      idleFps: 0,
      dpr: 0,
    },
    balanced: {},
    max: {
      noAnim: true,
      lightFx: true,
      passive: true,
      blockFonts: true,
      blockGoogleExtras: true,
      cssPrune: true,
      idleFps: 10,
      dpr: 1.5,
      textCache: true,
      hideCanvas: true,
    },
  };
  document.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (
        !confirm(
          WO_T("o_preset_confirm") ||
            "Áp dụng cấu hình này? Các tuỳ chọn tính năng sẽ bị thay đổi.",
        )
      )
        return;
      const keep = [
          "siteRules",
          "rulesV",
          "lang",
          "dlFolder",
          "dlSaveAs",
          "opaqueHosts",
          "cleanExtra",
          "dsNow",
          "theme",
          "iconStyle",
          "readerTheme",
          "readerFont",
          "readerSize",
          "readerWidth",
          "readerImages",
          "readerMenu",
          "devMenu",
          "devColor",
          "devCenter",
          "devPanel",
          "devCapture",
          "zoomBtn",
          "viewerStart",
          "viewerStep",
          "viewerBg",
          "viewerStatus",
          "gstaticKeep",
          "fontAllow",
        ],
        out = {};
      for (const k in WO_DEFAULTS)
        if (keep.indexOf(k) < 0) out[k] = WO_DEFAULTS[k];
      await browser.storage.local.set(
        Object.assign(out, PRE[b.dataset.preset] || {}),
      );
      location.reload();
    }),
  );
})();

// ---- AAK filter: uBlock không nhận lệnh đăng ký từ trang nội bộ -> sao chép liên kết ----
document.getElementById("aak-copy").addEventListener("click", async () => {
  const u =
    "https://raw.githubusercontent.com/reek/anti-adblock-killer/master/anti-adblock-killer-filters.txt";
  try {
    await navigator.clipboard.writeText(u);
    s.textContent = WO_T("aak_copied") || "Đã sao chép liên kết filter";
  } catch (_) {
    prompt("", u);
  }
  setTimeout(() => (s.textContent = ""), 2500);
});

// ---- giao diện & cá nhân hóa: chế độ sáng/tối, kiểu biểu tượng (kiểu Legacy mở khoá bằng cách gõ BACKONTRACK) ----
(function () {
  const st = browser.storage.local;
  const ICO = {
    default: "icon.svg",
    mono: "icon-mono.svg",
    inverse: "icon-inverse.svg",
    legacy: "icons-onipat/legacy128.png",
  };
  const themeBtns = Array.from(document.querySelectorAll("[data-theme-pick]")),
    iconBtns = Array.from(document.querySelectorAll("[data-icon-pick]"));
  const box = document.getElementById("pv-icon");
  let cur = { theme: "dark", iconStyle: "default" },
    unlocked = false; // unlocked: chỉ trong lần mở trang này
  function legacyBtn() {
    let b = box.querySelector('[data-icon-pick="legacy"]');
    if (b || !(unlocked || cur.iconStyle === "legacy")) return b;
    b = document.createElement("button");
    b.type = "button";
    b.className = "pv";
    b.dataset.iconPick = "legacy";
    const ic = document.createElement("div");
    ic.className = "ic";
    const im = document.createElement("img");
    im.alt = "";
    im.src = ICO.legacy;
    ic.appendChild(im);
    const t = document.createElement("b");
    t.textContent = WO_T("o_icon_legacy") || "Legacy";
    b.append(ic, t);
    b.addEventListener("click", () => pickIcon("legacy"));
    box.appendChild(b);
    iconBtns.push(b);
    return b;
  }
  function paint() {
    const th = cur.theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = th;
    try {
      localStorage.setItem("wo_theme", th);
    } catch (_) {}
    legacyBtn();
    themeBtns.forEach((b) =>
      b.classList.toggle("on", b.dataset.themePick === th),
    );
    iconBtns.forEach((b) =>
      b.classList.toggle("on", b.dataset.iconPick === cur.iconStyle),
    );
    const src = ICO[cur.iconStyle] || ICO.default;
    document.querySelectorAll(".brand img, .about img").forEach((i) => {
      i.src = src;
    });
    const ln = document.querySelector('link[rel~="icon"]');
    if (ln) {
      ln.removeAttribute("type");
      ln.href = src;
    }
  }
  const saved = () => {
    s.textContent = WO_T("saved") || "Đã lưu";
    setTimeout(() => (s.textContent = ""), 1200);
  };
  function pickIcon(k) {
    cur.iconStyle = k;
    paint();
    st.set({ iconStyle: k }).then(saved);
  }
  themeBtns.forEach((b) =>
    b.addEventListener("click", () => {
      cur.theme = b.dataset.themePick;
      paint();
      st.set({ theme: cur.theme }).then(saved);
    }),
  );
  iconBtns.forEach((b) =>
    b.addEventListener("click", () => pickIcon(b.dataset.iconPick)),
  );
  st.get(["theme", "iconStyle"]).then((v) => {
    cur = Object.assign(cur, v);
    paint();
  });
  browser.storage.onChanged.addListener((c) => {
    let hit = false;
    for (const k of ["theme", "iconStyle"])
      if (c[k] && c[k].newValue !== cur[k]) {
        cur[k] = c[k].newValue;
        hit = true;
      }
    if (hit) paint();
  });
  let buf = "";
  addEventListener("keydown", (e) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    buf = (buf + e.key.toUpperCase()).slice(-11);
    if (buf === "BACKONTRACK" && !unlocked) {
      unlocked = true;
      paint();
      s.textContent = "✓";
      setTimeout(() => (s.textContent = ""), 1500);
    }
  });
})();
