// Onipat: mở khoá chuột phải / chọn chữ / sao chép ở vùng bị chặn + báo trạng thái tab cho tính năng discard
(() => {
  "use strict";
  const api = browser,
    host = location.hostname;
  let cfg = Object.assign({}, WO_DEFAULTS),
    st = null;
  const live = () => cfg.on;
  function style() {
    const want = live() && cfg.unSelect,
      root = document.head || document.documentElement;
    if (want && !st && root) {
      st = document.createElement("style");
      st.textContent =
        "*,*::before,*::after{-moz-user-select:text!important;user-select:text!important}";
      root.appendChild(st);
    } else if (!want && st) {
      st.remove();
      st = null;
    } else if (want && st && !st.isConnected && root) root.appendChild(st);
  }
  const load = () =>
    api.storage.local.get(null).then((s) => {
      cfg = WO_eff(Object.assign({}, WO_DEFAULTS, s), host);
      style();
    });
  load();
  api.storage.onChanged.addListener(load);
  addEventListener("DOMContentLoaded", style);
  addEventListener("load", style);

  const stop = (e) => {
    if (e.isTrusted) e.stopImmediatePropagation();
  }; // không preventDefault: hành vi mặc định của Firefox vẫn chạy
  const editable = (t) =>
    t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  addEventListener(
    "contextmenu",
    (e) => {
      if (cfg.unRight && live()) stop(e);
    },
    true,
  );
  for (const ev of [
    "mousedown",
    "mouseup",
    "auxclick",
    "pointerdown",
    "pointerup",
  ])
    addEventListener(
      ev,
      (e) => {
        if (e.button === 2 && cfg.unRight && live()) stop(e);
      },
      true,
    );
  for (const ev of ["selectstart", "copy", "cut", "dragstart"])
    addEventListener(
      ev,
      (e) => {
        if (cfg.unSelect && live()) stop(e);
      },
      true,
    );
  addEventListener(
    "keydown",
    (e) => {
      if (!cfg.unKeys || !live() || !e.isTrusted || editable(e.target)) return;
      const k = String(e.key || "").toLowerCase(),
        c = e.ctrlKey || e.metaKey;
      if (
        (c &&
          !e.shiftKey &&
          !e.altKey &&
          "cxausp".indexOf(k) >= 0 &&
          k.length === 1) ||
        e.key === "F12" ||
        (c && e.shiftKey && "ijc".indexOf(k) >= 0 && k.length === 1)
      )
        e.stopImmediatePropagation();
    },
    true,
  );

  // ---- trạng thái cho discard ----
  const touched = new WeakMap(),
    refs = [];
  addEventListener(
    "input",
    (e) => {
      const t = e.target;
      if (!e.isTrusted || !editable(t) || touched.has(t)) return;
      touched.set(t, 1);
      refs.push(new WeakRef(t));
      if (refs.length > 300) refs.shift();
    },
    true,
  );
  const changed = (el) =>
    el.isContentEditable
      ? !!el.textContent.trim()
      : el.type === "checkbox" || el.type === "radio"
        ? el.checked !== el.defaultChecked
        : el.tagName === "SELECT"
          ? Array.from(el.options).some((o) => o.selected !== o.defaultSelected)
          : el.value !== el.defaultValue;
  let zOrig = null;
  api.runtime.onMessage.addListener((m) => {
    // đặt/khôi phục tiêu đề "Zzz ..." quanh lúc discard
    if (!m || m.type !== "dsTitle" || window !== window.top) return;
    if (m.undo) {
      if (zOrig != null && /^Zzz /.test(document.title)) document.title = zOrig;
      zOrig = null;
    } else if (!/^Zzz /.test(document.title)) {
      zOrig = document.title;
      document.title = "Zzz " + (zOrig || host);
    }
    return Promise.resolve(true);
  });
  api.runtime.onMessage.addListener((m) => {
    if (!m || m.type !== "dsGuard" || window !== window.top) return;
    const paused = Array.from(document.querySelectorAll("video,audio")).some(
      (v) => v.paused && !v.ended && v.currentTime > 0,
    );
    const dirty = refs.some((r) => {
      const el = r.deref();
      return !!el && el.isConnected && changed(el);
    });
    return Promise.resolve({
      paused,
      dirty,
      notif:
        typeof Notification !== "undefined" &&
        Notification.permission === "granted",
    });
  });
})();
