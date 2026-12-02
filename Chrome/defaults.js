var WO_DEFAULTS = {
  on: true, exclude: '',
  hideCanvas: true, offscreen: false, glLow: false, dpr: 0, fps: 0,
  ytH264: true,
  imgWidth: 0, lazy: true,
  stubTrackers: true, stubGTM: false,
  noAnim: false,
  discardMin: 0,
  webrtc: 'public', canvasNoise: true,
  blockAds: true, blockTrackers: true, blockAntiAB: true,
  chatOpt: true, wsBatch: 0,
  textCache: true, opaqueHosts: '',
  mediaBar: true, mediaMinSize: 120, dlFolder: 'Onipat', dlSaveAs: false,
  cssPrune: false, cssVarPrune: false, superReload: false, superReloadDelay: 3,
  skipHidden: true, skipHiddenFrames: false,
  tidy: true, tidyScripts: false, noSW: false,
  skipRedirect: true, skipInterstitial: true, skipRedirectGeneric: true,
  fontSpoof: true, fontAllow: 'Arial,Helvetica,Times New Roman,Times,Courier New,Courier,Verdana,Georgia,Tahoma,Trebuchet MS,Segoe UI,Calibri,Cambria,Consolas,Impact,Comic Sans MS,Lucida Console,Palatino Linotype,Roboto,Liberation Sans,Liberation Serif,Liberation Mono,DejaVu Sans,DejaVu Serif,DejaVu Sans Mono,Noto Sans,Noto Serif,Menlo,Monaco,SF Pro,San Francisco,Apple Color Emoji,Segoe UI Emoji,Segoe UI Symbol,Noto Color Emoji',
  ytFacade: true,
  blockGstatic: false, gstaticKeep: '/recaptcha/ gemini.gstatic.com',
  gstaticCtx: '',
  audioBuf: true, ytAdaptive: true, mediaDiscardMin: 0,
  recycle: 0, bgTimers: 0, minTimer: false, muteConsole: false,
  hideDR: true, cleanUrl: true, cleanExtra: '',
  ytNoAmbient: true, ytNonstop: false, classicSearch: false, searchNewTab: false,
  idleFps: 0, ytCapFix: true, ytCapEvery: 0, ytCapNodes: 150,
  lightFx: false, passive: false, pauseVideo: true, cvAuto: false,
  blockFonts: false, fontKeep: '', blockGoogleExtras: false,
  referer: 'smart', referKeep: 'youtube.com youtube-nocookie.com',
  lang: 'auto',
  unRight: false, unSelect: false, unKeys: false, unOnly: '',
  dsMinTabs: 0, dsMaxCheck: 50, dsJobs: 10, dsOnly: false, dsOnlyList: '', dsPinned: false,
  dsStartup: false, dsStartupPinned: false, dsIdleOnly: false, dsIdleMin: 5,
  dsKeepAudible: true, dsKeepPaused: false, dsKeepForm: true, dsKeepNotif: false, dsKeepOffline: false,
  dsExcept: '', dsNow: '', dsMenuTab: true, dsZzz: true
};

var _wo_hl = { s: null, v: [] };
function WO_hostList(s) {
  s = String(s || '');
  if (_wo_hl.s === s) return _wo_hl.v;
  _wo_hl.s = s;
  _wo_hl.v = s.toLowerCase().split(/[\s,;]+/)
    .map(function (x) { return x.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\*\.?/, '').replace(/[\/:?#].*$/, '').replace(/^\./, ''); })
    .filter(Boolean);
  return _wo_hl.v;
}
function WO_hostIn(host, s) {
  host = String(host || '').toLowerCase();
  return WO_hostList(s).some(function (x) { return host === x || host.endsWith('.' + x); });
}
