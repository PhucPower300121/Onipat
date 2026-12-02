var WO_clean = (function () {
  var G = new Set([
    "fbclid",
    "gclid",
    "gclsrc",
    "dclid",
    "gbraid",
    "wbraid",
    "msclkid",
    "twclid",
    "ttclid",
    "li_fat_id",
    "igshid",
    "igsh",
    "yclid",
    "ysclid",
    "mc_cid",
    "mc_eid",
    "_hsenc",
    "_hsmi",
    "__hssc",
    "__hstc",
    "__hsfp",
    "hsctatracking",
    "oly_enc_id",
    "oly_anon_id",
    "vero_id",
    "vero_conv",
    "mkt_tok",
    "_ga",
    "_gl",
    "_openstat",
    "wickedid",
    "irclickid",
    "ef_id",
    "epik",
    "gad_source",
    "gad_campaignid",
    "srsltid",
    "mibextid",
    "rdt_cid",
    "ref_src",
    "ref_url",
    "fb_action_ids",
    "fb_action_types",
    "fb_source",
    "fb_ref",
    "sscid",
    "s_kwcid",
    "ncid",
  ]);
  var P = [
    "utm_",
    "pk_",
    "mtm_",
    "matomo_",
    "hsa_",
    "pd_rd_",
    "pf_rd_",
    "__cft__",
    "__tn__",
  ];
  // [host, path|null, params]
  var H = [
    [
      /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/,
      null,
      ["si", "feature", "pp"],
    ],
    [/(^|\.)(twitter\.com|x\.com)$/, null, ["s", "t"]],
    [
      /(^|\.)tiktok\.com$/,
      null,
      ["_t", "_r", "is_from_webapp", "sender_device", "sender_web_id"],
    ],
    [
      /(^|\.)linkedin\.com$/,
      null,
      [
        "trk",
        "trackingid",
        "refid",
        "lipi",
        "midtoken",
        "midsig",
        "eid",
        "otptoken",
        "trkemail",
      ],
    ],
    [
      /(^|\.)reddit\.com$/,
      null,
      ["share_id", "ref", "ref_source", "correlation_id"],
    ],
    [
      /(^|\.)google\.[a-z.]+$/,
      /^\/search/,
      [
        "ved",
        "ei",
        "sxsrf",
        "gs_lcp",
        "gs_lp",
        "sclient",
        "uact",
        "oq",
        "aqs",
        "gs_ssp",
        "rlz",
        "iflsig",
      ],
    ],
    [/(^|\.)shopee\.vn$/, null, ["sp_atk", "xptdk"]],
    [
      /(^|\.)(lazada\.[a-z.]+|aliexpress\.[a-z.]+|taobao\.com|tmall\.com)$/,
      null,
      [
        "spm",
        "scm",
        "algo_pvid",
        "algo_exp_id",
        "pdp_npi",
        "pdp_ext_f",
        "clicktrackinfo",
      ],
    ],
  ];
  var cacheKey = null,
    cacheSet = null;
  function extraSet(s) {
    if (s !== cacheKey) {
      cacheKey = s;
      cacheSet = new Set(
        String(s || "")
          .toLowerCase()
          .split(/[\s,]+/)
          .filter(Boolean),
      );
    }
    return cacheSet;
  }
  return function (u, extra) {
    var p;
    try {
      p = new URL(u);
    } catch (_) {
      return u;
    }
    if (p.protocol !== "http:" && p.protocol !== "https:") return u;
    var h = p.hostname,
      changed = false;
    if (/(^|\.)amazon\./.test(h) && /\/ref=[^/]*/.test(p.pathname)) {
      p.pathname = p.pathname.replace(/\/ref=[^/]*/, "");
      changed = true;
    }
    if (p.search) {
      var hs = new Set(),
        ex = extraSet(extra);
      for (var i = 0; i < H.length; i++)
        if (H[i][0].test(h) && (!H[i][1] || H[i][1].test(p.pathname)))
          H[i][2].forEach(function (k) {
            hs.add(k);
          });
      var parts = p.search.slice(1).split("&");
      var keep = parts.filter(function (s) {
        var k = s.split("=")[0],
          n;
        try {
          n = decodeURIComponent(k);
        } catch (_) {
          n = k;
        }
        n = n.toLowerCase();
        if (G.has(n) || hs.has(n) || ex.has(n)) return false;
        for (var j = 0; j < P.length; j++)
          if (n.indexOf(P[j]) === 0) return false;
        return true;
      });
      if (keep.length !== parts.length) {
        p.search = keep.join("&");
        changed = true;
      }
    }
    return changed ? p.href : u;
  };
})();

var WO_unwrap = (function () {
  var RR = [
    [/(^|\.)google\.[a-z.]+$/, /^\/url$/, ["url", "q"]],
    [/(^|\.)facebook\.com$/, /^\/(l\.php|flx\/warn\/?)$/, ["u"]],
    [/(^|\.)messenger\.com$/, /^\/l\.php$/, ["u"]],
    [/^l\.instagram\.com$/, /./, ["u"]],
    [/^l\.threads\.(com|net)$/, /./, ["u"]],
    [/(^|\.)youtube\.com$/, /^\/redirect$/, ["q"]],
    [/^steamcommunity\.com$/, /^\/linkfilter\/?$/, ["u", "url"]],
    [/^out\.reddit\.com$/, /./, ["url"]],
    [/(^|\.)linkedin\.com$/, /^\/(safety\/go|redir\/redirect)\/?$/, ["url"]],
    [/^vk\.com$/, /^\/away\.php$/, ["to"]],
    [/^duckduckgo\.com$/, /^\/l\/?$/, ["uddg"]],
    [/(^|\.)deviantart\.com$/, /^\/users\/outgoing$/, ["url"]],
    [/^slack-redir\.net$/, /^\/link$/, ["url"]],
    [/^(www\.|t\.)?tumblr\.com$|^t\.umblr\.com$/, /^\/redirect$/, ["z"]],
    [/^(www\.)?pixiv\.net$/, /^\/jump\.php$/, ["url", ""]],
    [/(^|\.)bing\.com$/, /^\/ck\/a$/, ["u"], true],
  ];
  var GEN_PATH =
    /^\/(redirect|redir|out|away|goto|go|exit|outgoing|link|linkout|click|url|leaving|external|jump|safelink|redirector|l)(\.php|\.aspx|\.html)?\/?$/i;
  var GEN_KEYS = [
    "url",
    "u",
    "target",
    "to",
    "dest",
    "destination",
    "link",
    "goto",
    "out",
    "href",
    "q",
    "uri",
  ];
  function asUrl(v, b64) {
    if (!v) return null;
    var t = v;
    if (b64) {
      if (t.indexOf("a1") === 0) t = t.slice(2);
      try {
        t = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
      } catch (_) {
        return null;
      }
    }
    for (var n = 0; n < 2 && !/^https?:\/\//i.test(t); n++) {
      try {
        t = decodeURIComponent(t);
      } catch (_) {
        break;
      }
    }
    return /^https?:\/\//i.test(t) ? t : null;
  }
  return function (u, generic) {
    var p;
    try {
      p = new URL(u);
    } catch (_) {
      return null;
    }
    var h = p.hostname;
    for (var i = 0; i < RR.length; i++) {
      var r = RR[i];
      if (!r[0].test(h) || !r[1].test(p.pathname)) continue;
      for (var j = 0; j < r[2].length; j++) {
        var k = r[2][j];
        var t = asUrl(
          k === "" ? p.search.slice(1) : p.searchParams.get(k),
          r[3],
        );
        if (t && t !== u) return t;
      }
    }
    if (generic && GEN_PATH.test(p.pathname))
      for (var m = 0; m < GEN_KEYS.length; m++) {
        var t2 = asUrl(p.searchParams.get(GEN_KEYS[m]));
        if (t2) {
          try {
            if (new URL(t2).hostname !== h) return t2;
          } catch (_) {}
        }
      }
    return null;
  };
})();

// Tìm kiếm cổ điển: Google thêm udm=14 (không AI Overviews), Bing thêm -ai vào truy vấn; bỏ qua tab Ảnh/Video/Tin tức của Google (udm/tbm có sẵn)
function WO_classic(u) {
  try {
    var p = new URL(u),
      h = p.hostname;
    if (p.pathname !== "/search" || !p.searchParams.has("q")) return u;
    if (/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(h)) {
      if (p.searchParams.has("udm") || p.searchParams.has("tbm")) return u;
      p.searchParams.set("udm", "14");
      return p.href;
    }
    if (/^(www\.|cn\.)?bing\.com$/.test(h)) {
      var q = p.searchParams.get("q");
      if (!q.trim() || /(^|\s)-ai$/i.test(q.trim())) return u;
      p.searchParams.set("q", q.trim() + " -ai");
      return p.href;
    }
    return u;
  } catch (_) {
    return u;
  }
}
