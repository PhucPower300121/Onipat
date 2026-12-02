// Onipat (Chrome): lớp tương thích cho API kiểu Firefox (browser.*)
(function () {
  if (typeof chrome === "undefined" || !chrome.runtime) return;
  if (typeof globalThis.browser === "undefined") globalThis.browser = chrome;
})();
// chrome.runtime.onMessage không hỗ trợ trả Promise: bọc lại để listener trả Promise vẫn trả lời được
function WO_onMessage(fn) {
  chrome.runtime.onMessage.addListener(function (m, s, send) {
    var r = fn(m, s);
    if (r && typeof r.then === "function") {
      r.then(
        function (v) {
          try {
            send(v);
          } catch (_) {}
        },
        function () {
          try {
            send();
          } catch (_) {}
        },
      );
      return true;
    }
    return false;
  });
}
