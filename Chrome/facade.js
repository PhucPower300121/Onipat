(function () {
  var url;
  try {
    var raw = location.search.replace(/^\?u=/, "");
    if (/^https?%3A/i.test(raw)) raw = decodeURIComponent(raw);
    url = new URL(raw);
  } catch (e) {
    return;
  }
  var m = /^\/embed\/([\w-]{11})(?:\/|$)/.exec(url.pathname);
  if (m && /^(videoseries|live_stream)$/.test(m[1])) return;
  if (
    url.protocol !== "https:" ||
    !/^(www\.)?(youtube\.com|youtube-nocookie\.com)$/.test(url.hostname) ||
    !m
  )
    return;
  var img = document.getElementById("t");
  img.onerror = function () {
    img.style.display = "none";
  };
  img.src = "https://i.ytimg.com/vi/" + m[1] + "/hqdefault.jpg";
  document.getElementById("b").addEventListener("click", function () {
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("woplay", "1");
    location.replace(url.href);
  });
})();
