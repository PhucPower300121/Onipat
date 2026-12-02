(function () {
  var url;
  try {
    url = new URL(new URLSearchParams(location.search).get("u"));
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
