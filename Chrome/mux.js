// Onipat: ghép fMP4 video + audio (DASH: YouTube, Bilibili...) không cần ffmpeg
async function muxFmp4(vBlob, aBlob) {
  const T4 = (u, p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]);
  const rd = async (b, s, e) =>
    new Uint8Array(await b.slice(s, e).arrayBuffer());
  const kids = (u, s, e) => {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength),
      out = [];
    let p = s;
    while (p + 8 <= e) {
      let size = dv.getUint32(p),
        hl = 8;
      if (size === 1) {
        size = dv.getUint32(p + 8) * 4294967296 + dv.getUint32(p + 12);
        hl = 16;
      } else if (size === 0) size = e - p;
      if (size < hl || p + size > e) break;
      out.push({ t: T4(u, p + 4), s: p, e: p + size, hl });
      p += size;
    }
    return out;
  };
  const sub = (u, b, t) => kids(u, b.s + b.hl, b.e).find((x) => x.t === t);
  const top = async (b) => {
    // liệt kê box cấp cao nhất của Blob
    const out = [];
    let p = 0;
    while (p + 8 <= b.size) {
      const h = await rd(b, p, p + 16),
        dv = new DataView(h.buffer);
      let size = dv.getUint32(0),
        hl = 8;
      if (size === 1) {
        size = dv.getUint32(8) * 4294967296 + dv.getUint32(12);
        hl = 16;
      } else if (size === 0) size = b.size - p;
      if (size < hl || p + size > b.size) break;
      out.push({ t: T4(h, 4), s: p, size, hl });
      p += size;
    }
    return out;
  };
  const mk = (type, parts) => {
    let n = 8;
    for (const x of parts) n += x.length;
    const o = new Uint8Array(n),
      dv = new DataView(o.buffer);
    dv.setUint32(0, n);
    for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    let p = 8;
    for (const x of parts) {
      o.set(x, p);
      p += x.length;
    }
    return o;
  };
  async function load(b, want) {
    const tb = await top(b),
      mv = tb.find((x) => x.t === "moov");
    if (!mv) throw new Error("no moov");
    if (!tb.some((x) => x.t === "moof")) throw new Error("not fragmented");
    const moov = await rd(b, mv.s, mv.s + mv.size),
      root = { s: 0, e: moov.length, hl: 8 };
    const dv = new DataView(moov.buffer);
    let trak = null;
    for (const k of kids(moov, 8, moov.length).filter((x) => x.t === "trak")) {
      const hd = sub(moov, sub(moov, k, "mdia"), "hdlr");
      if (hd && T4(moov, hd.s + hd.hl + 8) === want) {
        trak = k;
        break;
      }
    }
    if (!trak) throw new Error("no track " + want);
    const tk = sub(moov, trak, "tkhd"),
      ver = moov[tk.s + tk.hl];
    const idPos = tk.s + tk.hl + 4 + (ver ? 16 : 8),
      id = dv.getUint32(idPos);
    const md = sub(moov, sub(moov, trak, "mdia"), "mdhd"),
      mver = moov[md.s + md.hl];
    const ts = dv.getUint32(md.s + md.hl + 4 + (mver ? 16 : 8));
    const mvex = sub(moov, root, "mvex"),
      trex =
        mvex &&
        kids(moov, mvex.s + mvex.hl, mvex.e).find(
          (x) => x.t === "trex" && dv.getUint32(x.s + x.hl + 4) === id,
        );
    if (!trex) throw new Error("no trex");
    return {
      b,
      tb,
      moov,
      trak,
      tk,
      idPos,
      id,
      ts,
      trex,
      mvhd: sub(moov, root, "mvhd"),
    };
  }
  const V = await load(vBlob, "vide"),
    A = await load(aBlob, "soun");
  // moov mới: mvhd (video) + trak video(id 1) + trak audio(id 2) + mvex
  const mvhd = V.moov.slice(V.mvhd.s, V.mvhd.e),
    mdv = new DataView(mvhd.buffer);
  mdv.setUint32(mvhd.length - 4, 3); // next_track_ID (nằm ở 4 byte cuối của mvhd)
  const trakOf = (X, nid) => {
    const c = X.moov.slice(X.trak.s, X.trak.e);
    new DataView(c.buffer).setUint32(X.idPos - X.trak.s, nid);
    return c;
  };
  const trexOf = (X, nid) => {
    const c = X.moov.slice(X.trex.s, X.trex.e);
    new DataView(c.buffer).setUint32(c.length >= 16 ? 12 : 12, nid);
    return c;
  };
  const moov = mk("moov", [
    mvhd,
    trakOf(V, 1),
    trakOf(A, 2),
    mk("mvex", [trexOf(V, 1), trexOf(A, 2)]),
  ]);
  // các fragment: sửa track_ID trong tfhd, đánh lại số thứ tự, xen kẽ theo thời gian
  const frags = [];
  for (const [X, nid] of [
    [V, 1],
    [A, 2],
  ]) {
    for (let i = 0; i < X.tb.length; i++) {
      const bx = X.tb[i];
      if (bx.t !== "moof") continue;
      const nx = X.tb[i + 1];
      if (!nx || nx.t !== "mdat") continue;
      const mf = await rd(X.b, bx.s, bx.s + bx.size),
        dv = new DataView(mf.buffer),
        ks = kids(mf, 8, mf.length);
      const mfhd = ks.find((x) => x.t === "mfhd"),
        traf = ks.find((x) => x.t === "traf");
      const tf = sub(mf, traf, "tfhd");
      if (!tf) throw new Error("no tfhd");
      if (dv.getUint32(tf.s + tf.hl) & 1) throw new Error("base_data_offset");
      dv.setUint32(tf.s + tf.hl + 4, nid);
      let t = 0;
      const td = sub(mf, traf, "tfdt");
      if (td)
        t =
          (mf[td.s + td.hl]
            ? dv.getUint32(td.s + td.hl + 4) * 4294967296 +
              dv.getUint32(td.s + td.hl + 8)
            : dv.getUint32(td.s + td.hl + 4)) / X.ts;
      frags.push({
        t,
        nid,
        mf,
        mfhd: mfhd && mfhd.s + mfhd.hl + 4,
        data: X.b.slice(nx.s, nx.s + nx.size),
      });
    }
  }
  if (!frags.length) throw new Error("no fragments");
  frags.sort((a, b) => a.t - b.t || a.nid - b.nid);
  const parts = [],
    ft = V.tb.find((x) => x.t === "ftyp");
  parts.push(
    ft
      ? vBlob.slice(ft.s, ft.s + ft.size)
      : mk("ftyp", [
          new Uint8Array([
            105, 115, 111, 109, 0, 0, 2, 0, 105, 115, 111, 109, 105, 115, 111,
            54,
          ]),
        ]),
    moov,
  );
  frags.forEach((f, i) => {
    if (f.mfhd) new DataView(f.mf.buffer).setUint32(f.mfhd, i + 1);
    parts.push(f.mf, f.data);
  });
  return new Blob(parts, { type: "video/mp4" });
}

// Onipat: biến các fMP4 (init + fragment, kiểu MSE/DASH) thành MP4 thường: moov ở đầu file, có bảng sample, đủ duration,
// xen kẽ video/audio -> VLC/trình phát nào cũng mở và tua được. Nhận mảng Blob (1 hoặc 2 track).
async function flatMp4(blobs) {
  const T4 = (u, p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]);
  const rd = async (b, s, e) =>
    new Uint8Array(await b.slice(s, e).arrayBuffer());
  const kids = (u, s, e) => {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength),
      out = [];
    let p = s;
    while (p + 8 <= e) {
      let size = dv.getUint32(p),
        hl = 8;
      if (size === 1) {
        size = dv.getUint32(p + 8) * 4294967296 + dv.getUint32(p + 12);
        hl = 16;
      } else if (size === 0) size = e - p;
      if (size < hl || p + size > e) break;
      out.push({ t: T4(u, p + 4), s: p, e: p + size, hl });
      p += size;
    }
    return out;
  };
  const sub = (u, b, t) => b && kids(u, b.s + b.hl, b.e).find((x) => x.t === t);
  const top = async (b) => {
    const out = [];
    let p = 0;
    while (p + 8 <= b.size) {
      const h = await rd(b, p, p + 16),
        dv = new DataView(h.buffer);
      let size = dv.getUint32(0),
        hl = 8;
      if (size === 1) {
        size = dv.getUint32(8) * 4294967296 + dv.getUint32(12);
        hl = 16;
      } else if (size === 0) size = b.size - p;
      if (size < hl || p + size > b.size) break;
      out.push({ t: T4(h, 4), s: p, size, hl });
      p += size;
    }
    return out;
  };
  const mk = (type, parts) => {
    let n = 8;
    for (const x of parts) n += x.length;
    const o = new Uint8Array(n),
      dv = new DataView(o.buffer);
    dv.setUint32(0, n);
    for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    let p = 8;
    for (const x of parts) {
      o.set(x, p);
      p += x.length;
    }
    return o;
  };
  const u32 = (...a) => {
    const o = new Uint8Array(a.length * 4),
      dv = new DataView(o.buffer);
    a.forEach((v, i) => dv.setUint32(i * 4, v >>> 0));
    return o;
  };
  const setDur = (c, off32, off64, ver, v) => {
    const dv = new DataView(c.buffer);
    if (ver) {
      dv.setUint32(off64, Math.floor(v / 4294967296));
      dv.setUint32(off64 + 4, v >>> 0);
    } else dv.setUint32(off32, v >>> 0);
  };

  const tracks = [];
  for (const entry of blobs) {
    // mỗi phần tử: 1 Blob hoặc mảng Blob (các đoạn nối tiếp có init khác nhau, vd phim chia 2 nửa)
    const parts = Array.isArray(entry) ? entry : [entry];
    let T = null;
    for (const part of parts) {
      const blob = part && part.blob ? part.blob : part,
        only = part && part.blob ? part.only : "";
      const tb = await top(blob),
        mv = tb.find((x) => x.t === "moov");
      if (!mv) throw new Error("no moov");
      const moov = await rd(blob, mv.s, mv.s + mv.size),
        dv = new DataView(moov.buffer),
        root = { s: 0, e: moov.length, hl: 8 };
      const trak = kids(moov, 8, moov.length)
        .filter((x) => x.t === "trak")
        .find((x) => {
          if (!only) return true;
          const hd = sub(moov, sub(moov, x, "mdia"), "hdlr");
          return hd && T4(moov, hd.s + hd.hl + 8) === only;
        });
      if (!trak) throw new Error("no trak");
      const tkhd = sub(moov, trak, "tkhd"),
        mdia = sub(moov, trak, "mdia"),
        mdhd = sub(moov, mdia, "mdhd"),
        minf = sub(moov, mdia, "minf"),
        stbl = sub(moov, minf, "stbl"),
        stsd = sub(moov, stbl, "stsd");
      if (!tkhd || !mdhd || !minf || !stsd) throw new Error("bad init");
      const tver = moov[tkhd.s + 8],
        id = dv.getUint32(tkhd.s + (tver ? 28 : 20)),
        mver = moov[mdhd.s + 8],
        ts = dv.getUint32(mdhd.s + (mver ? 28 : 20));
      const mvex = sub(moov, root, "mvex"),
        trex =
          mvex &&
          kids(moov, mvex.s + mvex.hl, mvex.e).find(
            (x) => x.t === "trex" && dv.getUint32(x.s + 12) === id,
          );
      const D = trex
        ? {
            dur: dv.getUint32(trex.s + 20),
            size: dv.getUint32(trex.s + 24),
            flags: dv.getUint32(trex.s + 28),
          }
        : { dur: 0, size: 0, flags: 0 };
      if (!T)
        T = {
          moov,
          root,
          trak,
          tkhd,
          mdia,
          mdhd,
          minf,
          stbl,
          stsd,
          tver,
          mver,
          ts,
          durs: [],
          sizes: [],
          flags: [],
          ctos: [],
          chunks: [],
          neg: false,
          time: 0,
          start: null,
          descN: 0,
          descBytes: [],
        };
      const f0 = T.ts / ts,
        cv = (v) => (f0 === 1 ? v : Math.round(v * f0)),
        descBase = T.descN;
      T.descN += dv.getUint32(stsd.s + 12);
      T.descBytes.push(moov.slice(stsd.s + 16, stsd.e));
      let pstart = null;
      const pbase = T.time;
      for (let i = 0; i < tb.length; i++) {
        const bx = tb[i];
        if (bx.t !== "moof") continue;
        const mf = await rd(blob, bx.s, bx.s + bx.size),
          mdv = new DataView(mf.buffer);
        for (const traf of kids(mf, 8, mf.length).filter(
          (x) => x.t === "traf",
        )) {
          const tf = sub(mf, traf, "tfhd");
          if (!tf) throw new Error("no tfhd");
          if (mdv.getUint32(tf.s + 12) !== id) continue; // traf của track khác
          const fl = mdv.getUint32(tf.s + 8) & 0xffffff;
          let p = tf.s + 16,
            sdi = 1;
          if (fl & 1) throw new Error("base_data_offset");
          if (fl & 2) {
            sdi = mdv.getUint32(p) || 1;
            p += 4;
          }
          const dd = { dur: D.dur, size: D.size, flags: D.flags };
          if (fl & 8) {
            dd.dur = mdv.getUint32(p);
            p += 4;
          }
          if (fl & 0x10) {
            dd.size = mdv.getUint32(p);
            p += 4;
          }
          if (fl & 0x20) {
            dd.flags = mdv.getUint32(p);
            p += 4;
          }
          const td = sub(mf, traf, "tfdt");
          let bm = null; // vị trí thật của fragment trên timeline
          if (td)
            bm = cv(
              mf[td.s + 8]
                ? mdv.getUint32(td.s + 12) * 4294967296 +
                    mdv.getUint32(td.s + 16)
                : mdv.getUint32(td.s + 12),
            );
          if (pstart == null) {
            pstart = bm == null ? 0 : bm;
            if (T.start == null) T.start = pstart;
          } else if (bm != null) {
            const exp = pstart + (T.time - pbase);
            if (bm > exp && T.durs.length) {
              T.durs[T.durs.length - 1] += bm - exp;
              T.time += bm - exp;
            }
          } // đoạn bị thiếu: giữ nguyên nhịp
          let pos = bx.s,
            start = -1,
            total = 0,
            count = 0;
          const tstart = T.time;
          for (const tr of kids(mf, traf.s + traf.hl, traf.e).filter(
            (x) => x.t === "trun",
          )) {
            const tfl = mdv.getUint32(tr.s + 8) & 0xffffff,
              ver = mf[tr.s + 8],
              n = mdv.getUint32(tr.s + 12);
            let q = tr.s + 16,
              firstFl = null;
            if (tfl & 1) {
              pos = bx.s + mdv.getInt32(q);
              q += 4;
            }
            if (tfl & 4) {
              firstFl = mdv.getUint32(q);
              q += 4;
            }
            if (start < 0) start = pos;
            else if (pos !== start + total) throw new Error("non-contiguous");
            for (let k = 0; k < n; k++) {
              let d = dd.dur,
                s = dd.size,
                f = dd.flags,
                c = 0;
              if (tfl & 0x100) {
                d = mdv.getUint32(q);
                q += 4;
              }
              if (tfl & 0x200) {
                s = mdv.getUint32(q);
                q += 4;
              }
              if (tfl & 0x400) {
                f = mdv.getUint32(q);
                q += 4;
              }
              if (tfl & 0x800) {
                c = ver ? mdv.getInt32(q) : mdv.getUint32(q);
                q += 4;
                if (c < 0) T.neg = true;
                c = cv(c);
              }
              if (k === 0 && firstFl != null) f = firstFl;
              d = cv(d);
              T.durs.push(d);
              T.sizes.push(s);
              T.flags.push(f);
              T.ctos.push(c);
              total += s;
              count++;
              T.time += d;
            }
          }
          if (count)
            T.chunks.push({
              t: (T.start + tstart) / T.ts,
              blob: blob.slice(start, start + total),
              len: total,
              count,
              off: 0,
              desc: descBase + sdi,
            });
        }
      }
    }
    if (!T || !T.durs.length) throw new Error("no samples");
    tracks.push(T);
  }
  const MV = tracks[0],
    mvts = new DataView(MV.moov.buffer).getUint32(
      sub(MV.moov, MV.root, "mvhd").s +
        (MV.moov[sub(MV.moov, MV.root, "mvhd").s + 8] ? 28 : 20),
    );
  const mcOf = (T) => Math.max(0, Math.min(...T.ctos));
  const minStart = Math.min(...tracks.map((T) => (T.start + mcOf(T)) / T.ts)); // mốc trình chiếu đầu tiên chung của mọi track
  const runs = (arr, f) => {
    const o = [];
    for (const v of arr) {
      const l = o[o.length - 1];
      if (l && f(l, v)) l[0]++;
      else o.push([1, v]);
    }
    return o;
  };
  const buildMoov = () => {
    const traks = [];
    let maxDur = 0;
    tracks.forEach((T, ti) => {
      const nS = T.durs.length,
        dur = T.durs.reduce((a, b) => a + b, 0),
        mc = mcOf(T),
        off = Math.round(((T.start + mc) / T.ts - minStart) * mvts),
        mdur = Math.round(((dur - mc) * mvts) / T.ts),
        tdur = mdur + off;
      maxDur = Math.max(maxDur, tdur);
      const st = runs(T.durs, (l, v) => l[1] === v);
      const stts = mk("stts", [
        u32(0, st.length),
        ...st.map((r) => u32(r[0], r[1])),
      ]);
      const parts = [mk("stsd", [u32(0, T.descN), ...T.descBytes]), stts];
      if (T.ctos.some((x) => x !== 0)) {
        const cr = runs(T.ctos, (l, v) => l[1] === v),
          b = new Uint8Array(8 + cr.length * 8),
          dv = new DataView(b.buffer);
        dv.setUint32(0, T.neg ? 0x01000000 : 0);
        dv.setUint32(4, cr.length);
        cr.forEach((r, i) => {
          dv.setUint32(8 + i * 8, r[0]);
          dv.setInt32(12 + i * 8, r[1]);
        });
        parts.push(mk("ctts", [b]));
      }
      const sync = [];
      T.flags.forEach((f, i) => {
        if (!(f & 0x10000)) sync.push(i + 1);
      });
      if (sync.length && sync.length < nS)
        parts.push(mk("stss", [u32(0, sync.length, ...sync)]));
      const sc = [],
        cc = T.chunks;
      cc.forEach((c, i) => {
        const l = sc[sc.length - 1];
        if (!l || l[1] !== c.count || l[2] !== c.desc)
          sc.push([i + 1, c.count, c.desc]);
      });
      parts.push(
        mk("stsc", [
          u32(0, sc.length),
          ...sc.map((r) => u32(r[0], r[1], r[2])),
        ]),
      );
      const sz = new Uint8Array(12 + nS * 4),
        sdv = new DataView(sz.buffer);
      sdv.setUint32(8, nS);
      T.sizes.forEach((s, i) => sdv.setUint32(12 + i * 4, s));
      parts.push(mk("stsz", [sz]));
      parts.push(mk("stco", [u32(0, cc.length, ...cc.map((c) => c.off))]));
      const stbl = mk("stbl", parts);
      const mi = [
        ...kids(T.moov, T.minf.s + T.minf.hl, T.minf.e)
          .filter((x) => x.t !== "stbl")
          .map((x) => T.moov.slice(x.s, x.e)),
        stbl,
      ];
      const mdhd = T.moov.slice(T.mdhd.s, T.mdhd.e);
      setDur(mdhd, 24, 32, T.mver, dur);
      const md = [
        mdhd,
        ...kids(T.moov, T.mdia.s + T.mdia.hl, T.mdia.e)
          .filter((x) => x.t !== "mdhd" && x.t !== "minf")
          .map((x) => T.moov.slice(x.s, x.e)),
        mk("minf", mi),
      ];
      const tk = T.moov.slice(T.tkhd.s, T.tkhd.e),
        tdv = new DataView(tk.buffer);
      tdv.setUint32(T.tver ? 28 : 20, ti + 1);
      setDur(tk, 28, 36, T.tver, tdur);
      const tr = [tk];
      if (off > 0)
        tr.push(
          mk("edts", [
            mk("elst", [
              u32(0, 2, off, 0xffffffff, 0x00010000, mdur, mc, 0x00010000),
            ]),
          ]),
        ); // track bắt đầu muộn hơn: chèn đoạn trống
      else if (mc > 0)
        tr.push(mk("edts", [mk("elst", [u32(0, 1, mdur, mc, 0x00010000)])]));
      tr.push(mk("mdia", md));
      traks.push(mk("trak", tr));
    });
    const src = sub(MV.moov, MV.root, "mvhd"),
      mvhd = MV.moov.slice(src.s, src.e);
    setDur(mvhd, 24, 32, MV.moov[src.s + 8], maxDur);
    new DataView(mvhd.buffer).setUint32(mvhd.length - 4, tracks.length + 1);
    return mk("moov", [mvhd, ...traks]);
  };
  const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const ftyp = mk("ftyp", [ascii("isom"), u32(512), ascii("isomiso2avc1mp41")]);
  const all = [];
  for (const T of tracks) for (const c of T.chunks) all.push(c);
  all.sort((a, b) => a.t - b.t);
  const totalLen = all.reduce((n, c) => n + c.len, 0),
    hl2 = totalLen + 8 > 4294967295 ? 16 : 8;
  const sz0 = buildMoov().length,
    base = ftyp.length + sz0 + hl2;
  let cum = 0;
  for (const c of all) {
    c.off = base + cum;
    cum += c.len;
  }
  if (base + cum > 4294967295) throw new Error("quá 4GB");
  const moov = buildMoov();
  if (moov.length !== sz0) throw new Error("moov size");
  const mh = new Uint8Array(hl2),
    mdv = new DataView(mh.buffer);
  if (hl2 === 8) mdv.setUint32(0, totalLen + 8);
  else {
    mdv.setUint32(0, 1);
    mdv.setUint32(8, Math.floor((totalLen + 16) / 4294967296));
    mdv.setUint32(12, (totalLen + 16) >>> 0);
  }
  mh.set(ascii("mdat"), 4);
  const out = new Blob([ftyp, moov, mh, ...all.map((c) => c.blob)], {
    type: "video/mp4",
  });
  out.onipatAudioOnly = tracks.every((T) => {
    const hd = sub(T.moov, T.mdia, "hdlr");
    return hd && T4(T.moov, hd.s + hd.hl + 8) === "soun";
  });
  out.onipatDur = Math.max(
    ...tracks.map(
      (T) =>
        (T.start + mcOf(T)) / T.ts -
        minStart +
        (T.durs.reduce((a, b) => a + b, 0) - mcOf(T)) / T.ts,
    ),
  );
  return out;
}

// ===== Onipat: MPEG-TS (HLS) -> fMP4 (H.264 + AAC) để ghép/chuyển thành MP4 thường =====
function spsInfo(sps) {
  // sps gồm cả byte NAL header; trả {w,h}
  const b = [];
  for (let i = 1; i < sps.length; i++) {
    if (i >= 3 && sps[i] === 3 && sps[i - 1] === 0 && sps[i - 2] === 0)
      continue;
    b.push(sps[i]);
  }
  let p = 0;
  const bit = () => (b[p >> 3] >> (7 - (p++ & 7))) & 1;
  const bits = (n) => {
    let v = 0;
    while (n--) v = v * 2 + bit();
    return v;
  };
  const ue = () => {
    let z = 0;
    while (!bit() && z < 32) z++;
    return z ? Math.pow(2, z) - 1 + bits(z) : 0;
  };
  const se = () => {
    const v = ue();
    return v & 1 ? (v + 1) / 2 : -v / 2;
  };
  const prof = bits(8);
  bits(16);
  ue();
  let chroma = 1;
  if (
    [100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(
      prof,
    )
  ) {
    chroma = ue();
    if (chroma === 3) bit();
    ue();
    ue();
    bit();
    if (bit())
      for (let i = 0; i < (chroma !== 3 ? 8 : 12); i++)
        if (bit()) {
          let last = 8,
            next = 8;
          const n = i < 6 ? 16 : 64;
          for (let j = 0; j < n; j++) {
            if (next !== 0) next = (last + se() + 256) % 256;
            last = next === 0 ? last : next;
          }
        }
  }
  ue();
  const poc = ue();
  if (poc === 0) ue();
  else if (poc === 1) {
    bit();
    se();
    se();
    const n = ue();
    for (let i = 0; i < n; i++) se();
  }
  ue();
  bit();
  const wm = ue() + 1,
    hm = ue() + 1,
    fmo = bit();
  if (!fmo) bit();
  bit();
  let cl = 0,
    cr = 0,
    ct = 0,
    cb = 0;
  if (bit()) {
    cl = ue();
    cr = ue();
    ct = ue();
    cb = ue();
  }
  const cux = chroma === 0 || chroma === 3 ? 1 : 2,
    cuy = (chroma === 1 ? 2 : 1) * (2 - fmo);
  return {
    w: wm * 16 - cux * (cl + cr),
    h: (2 - fmo) * hm * 16 - cuy * (ct + cb),
  };
}
async function tsDemux(blob) {
  // -> { v: {sps,pps,w,h,samples}, a: {aot,sfi,chan,sr,frames,pts0}, types:[] }
  const es = new Map();
  let pmt = -1;
  const types = [];
  const ts5 = (b) =>
    (b[0] & 0x0e) * 536870912 +
    (b[1] << 22) +
    ((b[2] & 0xfe) << 14) +
    (b[3] << 7) +
    (b[4] >> 1);
  const V = { samples: [], sps: null, pps: null },
    A = {
      frames: [],
      pts0: null,
      sr: 0,
      aot: 2,
      sfi: 4,
      chan: 2,
      rem: null,
      next: 0,
    };
  const SR = [
    96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025,
    8000, 7350,
  ];
  function pes(st) {
    if (!st.parts.length) return;
    let n = 0;
    for (const x of st.parts) n += x.length;
    const u = new Uint8Array(n);
    let o = 0;
    for (const x of st.parts) {
      u.set(x, o);
      o += x.length;
    }
    st.parts = [];
    if (u.length < 9 || u[0] || u[1] || u[2] !== 1) return;
    const fl = u[7],
      hl = u[8];
    let pts = null,
      dts = null;
    if (fl & 0x80) pts = ts5(u.subarray(9, 14));
    if (fl & 0x40) dts = ts5(u.subarray(14, 19));
    if (dts == null) dts = pts;
    const d = u.subarray(9 + hl);
    if (st.type === 0x1b) {
      // H.264 Annex B -> NAL có tiền tố độ dài
      const nals = [];
      let i = 0,
        s = -1;
      while (i + 2 < d.length) {
        if (
          d[i] === 0 &&
          d[i + 1] === 0 &&
          (d[i + 2] === 1 || (d[i + 2] === 0 && d[i + 3] === 1))
        ) {
          if (s >= 0) nals.push(d.subarray(s, i));
          i += d[i + 2] === 1 ? 3 : 4;
          s = i;
        } else i++;
      }
      if (s >= 0 && s < d.length) nals.push(d.subarray(s));
      let sync = false,
        len = 0;
      const keep = [];
      for (const nl of nals) {
        const t = nl[0] & 31;
        if (t === 7) {
          if (!V.sps) V.sps = nl.slice();
        } else if (t === 8) {
          if (!V.pps) V.pps = nl.slice();
        } else if (t !== 9) {
          if (t === 5) sync = true;
          keep.push(nl);
          len += 4 + nl.length;
        }
      }
      if (!keep.length) return;
      const out = new Uint8Array(len);
      let q = 0;
      for (const nl of keep) {
        new DataView(out.buffer).setUint32(q, nl.length);
        out.set(nl, q + 4);
        q += 4 + nl.length;
      }
      V.samples.push({ dts, pts: pts == null ? dts : pts, data: out, sync });
    } else if (st.type === 0x0f) {
      // AAC ADTS
      let buf = d;
      if (A.rem) {
        const t = new Uint8Array(A.rem.length + d.length);
        t.set(A.rem);
        t.set(d, A.rem.length);
        buf = t;
        A.rem = null;
      }
      let i = 0,
        first = true;
      while (i + 7 <= buf.length) {
        if (buf[i] !== 0xff || (buf[i + 1] & 0xf0) !== 0xf0) {
          i++;
          continue;
        }
        const hdr = buf[i + 1] & 1 ? 7 : 9,
          flen =
            ((buf[i + 3] & 3) << 11) | (buf[i + 4] << 3) | (buf[i + 5] >> 5);
        if (flen < hdr) {
          i++;
          continue;
        }
        if (i + flen > buf.length) break;
        if (!A.sr) {
          A.aot = (buf[i + 2] >> 6) + 1;
          A.sfi = (buf[i + 2] >> 2) & 15;
          A.chan = ((buf[i + 2] & 1) << 2) | (buf[i + 3] >> 6);
          A.sr = SR[A.sfi] || 44100;
        }
        if (A.pts0 == null && pts != null) A.pts0 = pts;
        A.frames.push(buf.subarray(i + hdr, i + flen));
        i += flen;
        first = false;
      }
      if (i < buf.length) A.rem = buf.slice(i);
    }
  }
  const CH = 188 * 8000;
  let carry = new Uint8Array(0);
  for (let pos = 0; pos < blob.size; pos += CH) {
    let u = new Uint8Array(await blob.slice(pos, pos + CH).arrayBuffer());
    if (carry.length) {
      const t = new Uint8Array(carry.length + u.length);
      t.set(carry);
      t.set(u, carry.length);
      u = t;
    }
    let i = 0;
    while (i + 188 <= u.length && u[i] !== 0x47) i++;
    for (; i + 188 <= u.length; i += 188) {
      if (u[i] !== 0x47) {
        while (i + 188 <= u.length && u[i] !== 0x47) i++;
        if (i + 188 > u.length) break;
      }
      const pusi = u[i + 1] & 0x40,
        pid = ((u[i + 1] & 0x1f) << 8) | u[i + 2],
        afc = (u[i + 3] >> 4) & 3;
      let o = i + 4;
      if (afc & 2) o += 1 + u[o];
      if (!(afc & 1) || o >= i + 188) continue;
      const pl = u.subarray(o, i + 188);
      if (pid === 0 && pusi) {
        const s = 1 + pl[0];
        const len = ((pl[s + 1] & 0xf) << 8) | pl[s + 2];
        for (let p = s + 8; p + 4 <= s + 3 + len - 4; p += 4) {
          const pn = (pl[p] << 8) | pl[p + 1];
          if (pn) {
            pmt = ((pl[p + 2] & 0x1f) << 8) | pl[p + 3];
            break;
          }
        }
      } else if (pid === pmt && pusi && !types.length) {
        const s = 1 + pl[0],
          len = ((pl[s + 1] & 0xf) << 8) | pl[s + 2],
          pil = ((pl[s + 10] & 0xf) << 8) | pl[s + 11];
        for (let p = s + 12 + pil; p + 5 <= s + 3 + len - 4; ) {
          const t = pl[p],
            ep = ((pl[p + 1] & 0x1f) << 8) | pl[p + 2],
            el = ((pl[p + 3] & 0xf) << 8) | pl[p + 4];
          types.push(t);
          es.set(ep, { type: t, parts: [] });
          p += 5 + el;
        }
      } else {
        const st = es.get(pid);
        if (st) {
          if (pusi) pes(st);
          st.parts.push(pl.slice());
        }
      }
    }
    carry = u.slice(Math.max(0, Math.min(u.length, i)));
  }
  for (const st of es.values()) pes(st);
  const bad = types.filter(
    (t) =>
      t !== 0x1b &&
      t !== 0x0f &&
      (t === 0x24 ||
        t === 0x03 ||
        t === 0x04 ||
        t === 0x81 ||
        t === 0x87 ||
        t === 0x02),
  );
  const out = { types, bad };
  if (V.samples.length && V.sps && V.pps) {
    const sz = spsInfo(V.sps);
    out.v = { sps: V.sps, pps: V.pps, w: sz.w, h: sz.h, samples: V.samples };
  }
  if (A.frames.length)
    out.a = {
      aot: A.aot,
      sfi: A.sfi,
      chan: A.chan,
      sr: A.sr,
      frames: A.frames,
      pts0: A.pts0 || 0,
    };
  return out;
}
function fmp4FromTs(kind, st) {
  // dựng fMP4 (init + 1 fragment) từ stream đã demux
  const mk = (type, parts) => {
    let n = 8;
    for (const x of parts) n += x.length;
    const o = new Uint8Array(n);
    new DataView(o.buffer).setUint32(0, n);
    for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    let p = 8;
    for (const x of parts) {
      o.set(x, p);
      p += x.length;
    }
    return o;
  };
  const u32 = (...a) => {
    const o = new Uint8Array(a.length * 4),
      dv = new DataView(o.buffer);
    a.forEach((v, i) => dv.setUint32(i * 4, v >>> 0));
    return o;
  };
  const u16 = (...a) => {
    const o = new Uint8Array(a.length * 2),
      dv = new DataView(o.buffer);
    a.forEach((v, i) => dv.setUint16(i * 2, v));
    return o;
  };
  const z = (n) => new Uint8Array(n),
    ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const matrix = u32(0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000);
  let ts,
    entry,
    handler,
    w = 0,
    h = 0,
    samples = [],
    t0 = 0;
  if (kind === "v") {
    ts = 90000;
    w = st.w;
    h = st.h;
    handler = "vide";
    const S = st.samples.slice().sort((a, b) => a.dts - b.dts);
    S.forEach((s, i) => {
      s.dur = i + 1 < S.length ? S[i + 1].dts - s.dts : i ? S[i - 1].dur : 3003;
    });
    samples = S.map((s) => ({
      dur: s.dur,
      size: s.data.length,
      flags: s.sync ? 0x02000000 : 0x01010000,
      cto: s.pts - s.dts,
      data: s.data,
    }));
    t0 = S[0].dts;
    const avcC = mk("avcC", [
      new Uint8Array([1, st.sps[1], st.sps[2], st.sps[3], 0xff, 0xe1]),
      u16(st.sps.length),
      st.sps,
      new Uint8Array([1]),
      u16(st.pps.length),
      st.pps,
    ]);
    entry = mk("avc1", [
      z(6),
      u16(1),
      z(16),
      u16(w, h),
      u32(0x00480000, 0x00480000, 0),
      u16(1),
      z(32),
      u16(0x18, 0xffff),
      avcC,
    ]);
  } else {
    ts = st.sr;
    handler = "soun";
    samples = st.frames.map((f) => ({
      dur: 1024,
      size: f.length,
      flags: 0x02000000,
      cto: 0,
      data: f,
    }));
    t0 = Math.round((st.pts0 / 90000) * ts);
    const asc = new Uint8Array([
      (st.aot << 3) | (st.sfi >> 1),
      ((st.sfi & 1) << 7) | (st.chan << 3),
    ]);
    const dsi = new Uint8Array([5, 2, ...asc]),
      dcd = new Uint8Array([
        0x40,
        0x15,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        ...dsi,
      ]);
    const esd = new Uint8Array([
      3,
      3 + 2 + dcd.length + 3 + 3,
      0,
      0,
      0,
      4,
      dcd.length,
      ...dcd,
      6,
      1,
      2,
    ]);
    entry = mk("mp4a", [
      z(6),
      u16(1),
      z(8),
      u16(st.chan, 16, 0, 0),
      u32(ts * 65536),
      mk("esds", [u32(0), esd]),
    ]);
  }
  const hd = mk("hdlr", [u32(0, 0), ascii(handler), z(12), z(1)]);
  const minf = mk("minf", [
    kind === "v" ? mk("vmhd", [u32(1), z(8)]) : mk("smhd", [u32(0), z(4)]),
    mk("dinf", [mk("dref", [u32(0, 1), mk("url ", [u32(1)])])]),
    mk("stbl", [
      mk("stsd", [u32(0, 1), entry]),
      mk("stts", [u32(0, 0)]),
      mk("stsc", [u32(0, 0)]),
      mk("stsz", [u32(0, 0, 0)]),
      mk("stco", [u32(0, 0)]),
    ]),
  ]);
  const trak = mk("trak", [
    mk("tkhd", [
      u32(3, 0, 0, 1, 0, 0),
      z(8),
      u16(0, 0, kind === "v" ? 0 : 0x0100, 0),
      matrix,
      u32(w * 65536, h * 65536),
    ]),
    mk("mdia", [mk("mdhd", [u32(0, 0, 0, ts, 0), u16(0x55c4, 0)]), hd, minf]),
  ]);
  const moov = mk("moov", [
    mk("mvhd", [
      u32(0, 0, 0, 1000, 0, 0x00010000),
      u16(0x0100, 0),
      z(8),
      matrix,
      z(24),
      u32(2),
    ]),
    trak,
    mk("mvex", [mk("trex", [u32(0, 1, 1, 0, 0, 0)])]),
  ]);
  const neg = samples.some((s) => s.cto < 0),
    n = samples.length;
  const trun = new Uint8Array(20 + 16 * n),
    tv = new DataView(trun.buffer);
  tv.setUint32(0, trun.length);
  trun.set(ascii("trun"), 4);
  tv.setUint32(8, (neg ? 0x01000000 : 0) | 0xf01);
  tv.setUint32(12, n);
  const moofSize = 8 + 16 + 8 + 16 + 20 + trun.length;
  tv.setUint32(16, moofSize + 8);
  let total = 0;
  samples.forEach((s, i) => {
    const o = 20 + i * 16;
    tv.setUint32(o, s.dur);
    tv.setUint32(o + 4, s.size);
    tv.setUint32(o + 8, s.flags);
    tv.setInt32(o + 12, s.cto);
    total += s.size;
  });
  const moof = mk("moof", [
    mk("mfhd", [u32(0, 1)]),
    mk("traf", [
      mk("tfhd", [u32(0x20000, 1)]),
      mk("tfdt", [u32(0x01000000, Math.floor(t0 / 4294967296), t0 >>> 0)]),
      trun,
    ]),
  ]);
  const mh = new Uint8Array(8);
  new DataView(mh.buffer).setUint32(0, total + 8);
  mh.set(ascii("mdat"), 4);
  const ftyp = mk("ftyp", [ascii("isom"), u32(512), ascii("isomiso2avc1mp41")]);
  return new Blob([ftyp, moov, moof, mh, ...samples.map((s) => s.data)], {
    type: "video/mp4",
  });
}
async function tsToFmp4(blob) {
  // -> { v: Blob|null, a: Blob|null, info }
  const d = await tsDemux(blob);
  if (d.bad.length)
    throw new Error("codec TS chưa hỗ trợ (0x" + d.bad[0].toString(16) + ")");
  if (!d.v && !d.a) throw new Error("TS không có H.264/AAC");
  return {
    v: d.v ? fmp4FromTs("v", d.v) : null,
    a: d.a ? fmp4FromTs("a", d.a) : null,
    info: {
      w: d.v && d.v.w,
      h: d.v && d.v.h,
      hasV: !!d.v,
      hasA: !!d.a,
      sr: d.a && d.a.sr,
    },
  };
}

// Trích track audio từ MP4 thường (progressive) thành file m4a, không giải mã lại
async function extractAudioMp4(blob) {
  const T4 = (u, p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]);
  const rd = async (b, s, e) =>
    new Uint8Array(await b.slice(s, e).arrayBuffer());
  const kids = (u, s, e) => {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength),
      out = [];
    let p = s;
    while (p + 8 <= e) {
      let size = dv.getUint32(p),
        hl = 8;
      if (size === 1) {
        size = dv.getUint32(p + 8) * 4294967296 + dv.getUint32(p + 12);
        hl = 16;
      } else if (size === 0) size = e - p;
      if (size < hl || p + size > e) break;
      out.push({ t: T4(u, p + 4), s: p, e: p + size, hl });
      p += size;
    }
    return out;
  };
  const sub = (u, b, t) => b && kids(u, b.s + b.hl, b.e).find((x) => x.t === t);
  const mk = (type, parts) => {
    let n = 8;
    for (const x of parts) n += x.length;
    const o = new Uint8Array(n);
    new DataView(o.buffer).setUint32(0, n);
    for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
    let p = 8;
    for (const x of parts) {
      o.set(x, p);
      p += x.length;
    }
    return o;
  };
  const top = [];
  for (let p = 0; p + 8 <= blob.size; ) {
    const h = await rd(blob, p, p + 16),
      dv = new DataView(h.buffer);
    let size = dv.getUint32(0),
      hl = 8;
    if (size === 1) {
      size = dv.getUint32(8) * 4294967296 + dv.getUint32(12);
      hl = 16;
    } else if (size === 0) size = blob.size - p;
    if (size < hl || p + size > blob.size) break;
    top.push({ t: T4(h, 4), s: p, size });
    p += size;
  }
  const mv = top.find((x) => x.t === "moov");
  if (!mv) throw new Error("no moov");
  const moov = await rd(blob, mv.s, mv.s + mv.size),
    dv = new DataView(moov.buffer);
  const trak = kids(moov, 8, moov.length)
    .filter((x) => x.t === "trak")
    .find((x) => {
      const hd = sub(moov, sub(moov, x, "mdia"), "hdlr");
      return hd && T4(moov, hd.s + hd.hl + 8) === "soun";
    });
  if (!trak) throw new Error("không có track audio");
  const stbl = sub(moov, sub(moov, sub(moov, trak, "mdia"), "minf"), "stbl"),
    stsc = sub(moov, stbl, "stsc"),
    stsz = sub(moov, stbl, "stsz"),
    stco = sub(moov, stbl, "stco"),
    co64 = sub(moov, stbl, "co64");
  if (!stsc || !stsz || !(stco || co64)) throw new Error("thiếu bảng sample");
  const nCh = dv.getUint32((stco || co64).s + 12),
    offs = [];
  for (let i = 0; i < nCh; i++)
    offs.push(
      stco
        ? dv.getUint32(stco.s + 16 + i * 4)
        : dv.getUint32(co64.s + 16 + i * 8) * 4294967296 +
            dv.getUint32(co64.s + 20 + i * 8),
    );
  const fixed = dv.getUint32(stsz.s + 12),
    nS = dv.getUint32(stsz.s + 16),
    size = (i) => fixed || dv.getUint32(stsz.s + 20 + i * 4);
  const nR = dv.getUint32(stsc.s + 12),
    runs = [];
  for (let i = 0; i < nR; i++)
    runs.push([
      dv.getUint32(stsc.s + 16 + i * 12),
      dv.getUint32(stsc.s + 20 + i * 12),
    ]);
  const lens = [];
  let si = 0,
    ri = 0;
  for (let c = 1; c <= nCh; c++) {
    while (ri + 1 < runs.length && runs[ri + 1][0] <= c) ri++;
    let l = 0;
    for (let k = 0; k < runs[ri][1] && si < nS; k++) l += size(si++);
    lens.push(l);
  }
  const rep = (b, path, f) => {
    const cs = kids(moov, b.s + b.hl, b.e);
    return mk(
      b.t,
      path.length
        ? cs.map((c) =>
            c.t === path[0] ? rep(c, path.slice(1), f) : moov.slice(c.s, c.e),
          )
        : f(cs),
    );
  };
  const build = (offsets) => {
    const co = new Uint8Array(8 + 4 * nCh),
      cdv = new DataView(co.buffer);
    cdv.setUint32(4, nCh);
    offsets.forEach((o, i) => cdv.setUint32(8 + i * 4, o));
    const tr = rep(trak, ["mdia", "minf", "stbl"], (cs) => [
      ...cs
        .filter((c) => c.t !== "stco" && c.t !== "co64")
        .map((c) => moov.slice(c.s, c.e)),
      mk("stco", [co]),
    ]);
    const mvhd = sub(moov, { s: 0, e: moov.length, hl: 8 }, "mvhd");
    return mk("moov", [moov.slice(mvhd.s, mvhd.e), tr]);
  };
  const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)),
    ftyp = mk("ftyp", [
      ascii("M4A "),
      new Uint8Array([0, 0, 2, 0]),
      ascii("M4A mp42isom"),
    ]);
  const total = lens.reduce((a, b) => a + b, 0),
    sz0 = build(offs.map(() => 0)).length,
    base = ftyp.length + sz0 + 8;
  if (base + total > 4294967295) throw new Error("quá 4GB");
  let cum = 0;
  const no = lens.map((l) => {
    const o = base + cum;
    cum += l;
    return o;
  });
  const mh = new Uint8Array(8);
  new DataView(mh.buffer).setUint32(0, total + 8);
  mh.set(ascii("mdat"), 4);
  return new Blob(
    [ftyp, build(no), mh, ...offs.map((o, i) => blob.slice(o, o + lens[i]))],
    { type: "audio/mp4" },
  );
}
