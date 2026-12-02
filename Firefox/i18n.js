// Onipat i18n: ngôn ngữ do người dùng chọn (auto/en/vi/ja), mặc định theo trình duyệt
(() => {
  "use strict";
  const api = browser,
    ext = location.protocol === "moz-extension:";
  let dict = null,
    cur = "auto";
  const norm = (l) => (/^(en|vi|ja)$/.test(l) ? l : "auto");
  const fmt = (e, a) => {
    let m = e.message;
    const p = e.placeholders;
    if (p)
      for (const n in p)
        m = m.replace(
          new RegExp("\\$" + n + "\\$", "gi"),
          String(p[n].content).replace(/\$(\d)/g, (_, i) =>
            a[i - 1] == null ? "" : a[i - 1],
          ),
        );
    return m;
  };
  const readJson = (l) => {
    // trang của ext đọc đồng bộ để chữ có ngay khi dựng giao diện
    const x = new XMLHttpRequest();
    x.open(
      "GET",
      api.runtime.getURL("_locales/" + l + "/messages.json"),
      false,
    );
    x.overrideMimeType("application/json");
    x.send();
    return JSON.parse(x.responseText);
  };
  function use(l) {
    cur = norm(l);
    if (cur === "auto") {
      dict = null;
      return;
    }
    try {
      const en = readJson("en");
      dict = cur === "en" ? en : Object.assign({}, en, readJson(cur));
    } catch (_) {
      dict = null;
    }
  }
  async function loadRemote() {
    // content script: xin bản dịch từ background
    let l = "auto";
    try {
      l = norm((await api.storage.local.get("lang")).lang);
    } catch (_) {}
    cur = l;
    if (l === "auto") {
      dict = null;
      return;
    }
    try {
      dict =
        (await api.runtime.sendMessage({ type: "i18nDict", lang: l })) || null;
    } catch (_) {
      dict = null;
    }
  }
  let ready = Promise.resolve();
  if (ext) {
    let l = "auto";
    try {
      l = localStorage.getItem("wo_lang") || "auto";
    } catch (_) {}
    use(l);
    api.storage.local
      .get("lang")
      .then((s) => {
        const n = norm(s.lang);
        if (n !== cur) {
          try {
            localStorage.setItem("wo_lang", n);
          } catch (_) {}
          use(n);
        }
      })
      .catch(() => {});
  } else ready = loadRemote();
  api.storage.onChanged.addListener((c) => {
    if (!c.lang) return;
    const n = norm(c.lang.newValue);
    if (ext) {
      try {
        localStorage.setItem("wo_lang", n);
      } catch (_) {}
      use(n);
    } else loadRemote();
  });
  window.WO_I18N = {
    ready,
    lang: () => cur,
    dictFor: (l) => {
      if (norm(l) !== cur) use(l);
      return dict;
    },
  };
  window.WO_T = (k, ...a) => {
    const e = dict && dict[k];
    return e ? fmt(e, a) : api.i18n.getMessage(k, a.map(String)) || "";
  };
})();
