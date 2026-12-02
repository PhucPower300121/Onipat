(function () {
  document.documentElement.lang =
    WO_I18N.lang() === "auto" ? browser.i18n.getUILanguage() : WO_I18N.lang();
  document.querySelectorAll("[data-i]").forEach(function (e) {
    var m = WO_T(e.getAttribute("data-i"));
    if (m) e.textContent = m;
  });
  var q = new URLSearchParams(location.search),
    url;
  try {
    url = new URL(q.get("u"));
  } catch (e) {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  var left = Math.min(30, Math.max(1, parseInt(q.get("d"), 10) || 3)),
    t = q.get("t") || "";
  document.title = t || url.hostname;
  document.getElementById("t").textContent = t || url.href;
  document.getElementById("h").textContent = url.hostname;
  var c = document.getElementById("c");
  c.textContent = left;
  function go() {
    location.replace(url.href);
  }
  var iv = setInterval(function () {
    left--;
    c.textContent = Math.max(left, 0);
    if (left <= 0) {
      clearInterval(iv);
      go();
    }
  }, 1000);
  document.getElementById("b").addEventListener("click", go);
})();
