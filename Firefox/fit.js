// Onipat: popup tự co/dời để không tràn màn hình
(() => {
  const api = typeof browser !== "undefined" ? browser : chrome;
  (async () => {
    try {
      const w = await api.windows.getCurrent();
      if (!w || w.type !== "popup") return;
      const aw = screen.availWidth,
        ah = screen.availHeight,
        al = screen.availLeft || 0,
        at = screen.availTop || 0;
      const nw = Math.min(w.width, Math.floor(aw * 0.92)),
        nh = Math.min(w.height, Math.floor(ah * 0.92));
      const nl = Math.max(al, Math.min(w.left || 0, al + aw - nw)),
        nt = Math.max(at, Math.min(w.top || 0, at + ah - nh));
      if (nw !== w.width || nh !== w.height || nl !== w.left || nt !== w.top)
        await api.windows.update(w.id, {
          width: nw,
          height: nh,
          left: nl,
          top: nt,
        });
    } catch (_) {}
  })();
})();
