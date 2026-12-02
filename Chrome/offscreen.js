// Tài liệu offscreen: tạo Blob URL cho trình tải và sao chép clipboard (service worker không làm được)
const bc = new BroadcastChannel("onipat");
bc.onmessage = (e) => {
  const m = e.data || {};
  if (!m.id || m.re) return;
  if (m.op === "blob")
    bc.postMessage({ re: m.id, url: URL.createObjectURL(m.blob) });
  else if (m.op === "revoke") {
    try {
      URL.revokeObjectURL(m.url);
    } catch (_) {}
    bc.postMessage({ re: m.id, ok: true });
  } else if (m.op === "copy") {
    let ok = false;
    try {
      const x = document.createElement("textarea");
      x.value = m.text;
      document.body.appendChild(x);
      x.select();
      ok = document.execCommand("copy");
      x.remove();
    } catch (_) {}
    bc.postMessage({ re: m.id, ok });
  }
};
