(function () {
  var w = window,
    n = function () {};
  var chain = function () {
    var p = new Proxy(function () {}, {
      get: function (t, k) {
        return k === Symbol.toPrimitive
          ? function () {
              return "";
            }
          : k === "then"
            ? undefined
            : p;
      },
      apply: function () {
        return p;
      },
      construct: function () {
        return p;
      },
    });
    return p;
  };
  w.dataLayer = w.dataLayer || [];
  if (!w.ga) {
    w.ga = function () {
      var a = arguments[arguments.length - 1];
      if (typeof a === "function") {
        try {
          a({
            get: function () {
              return "";
            },
            set: n,
          });
        } catch (e) {}
      }
    };
    w.ga.loaded = true;
  }
  w.gtag =
    w.gtag ||
    function () {
      w.dataLayer.push(arguments);
    };
  if (!w.fbq) {
    w.fbq = n;
    w.fbq.queue = [];
    w.fbq.loaded = true;
    w.fbq.version = "2.0";
    w._fbq = w.fbq;
  }
  w._gaq = w._gaq || { push: n };
  w.hj = w.hj || n;
  w.clarity = w.clarity || n;
  w._hjSettings = w._hjSettings || {};
  w.twq = w.twq || n;
  w.ttq = w.ttq || { track: n, page: n, load: n, identify: n };
  w.lintrk = w.lintrk || n;
  w.mixpanel = w.mixpanel || {
    track: n,
    init: n,
    identify: n,
    people: { set: n },
    register: n,
  };
  w.analytics = w.analytics || {
    track: n,
    page: n,
    identify: n,
    load: n,
    ready: function (f) {
      try {
        f();
      } catch (e) {}
    },
  };
  var ab = w.adsbygoogle;
  if (!ab) ab = w.adsbygoogle = [];
  ab.loaded = true;
  ab.push = n;
  if (!w.googletag || !w.googletag.__wo) {
    var base = {
      __wo: 1,
      apiReady: true,
      pubadsReady: true,
      cmd: {
        push: function (f) {
          try {
            f();
          } catch (e) {}
        },
      },
    };
    w.googletag = new Proxy(base, {
      get: function (t, k) {
        return k in t ? t[k] : chain();
      },
    });
  }
  w.canRunAds = true;
  w.isAdBlockActive = false;
})();
