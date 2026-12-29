/* ==========================================================================
   scan-baca.js — membaca susunan halaman PDF: baris tulisan, garis tabel,
   gambar, dan warna. Halaman hasil scan dibaca tulisannya dengan Tesseract,
   langsung di perangkat ini. Dipakai alat PDF ke Word, PDF ke Excel, dan
   Ambil Tulisan. Satuan hasilnya poin, y dihitung dari atas halaman. (v3.22)
   ========================================================================== */
'use strict';
var ScanBaca = {
  kali: function (m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; },
  titik: function (m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },

  /** Satu halaman PDF -> {w, h, item, gh, gv, gbr, kv, sk}. */
  halaman: function (dok, n) {
    var s = this; return dok.getPage(n).then(function (p) {
      var vp = p.getViewport({ scale: 1 }), sk = Math.min(2.6, Math.sqrt(9e6 / (vp.width * vp.height))), vk = p.getViewport({ scale: sk }), c = ScanPdf.kanvas(vk.width, vk.height), h = { n: n, w: vp.width, h: vp.height, item: [], gh: [], gv: [], gbr: [], kv: c, sk: sk };
      return p.render({ canvasContext: c.getContext('2d', { alpha: false, willReadFrequently: true }), viewport: vk }).promise.then(function () { return Promise.all([p.getTextContent({ includeMarkedContent: false }), p.getOperatorList(), s.pdfjs()]); }).then(function (r) {
        s.lukisan(h, r[1], vp, r[2].OPS); s.tulisan(h, r[0], vp, p); p.cleanup(); return h;
      });
    });
  },
  pdfjs: function () { return Penampil.pdfjs(); },

  /** Nama huruf di PDF -> nama huruf yang dikenal Word. */
  HURUF: [[/times|tinos|liberation ?serif|nimbusrom|^tim/i, 'Times New Roman'], [/arialnarrow/i, 'Arial Narrow'], [/arial|helvet|liberation ?sans|arimo|nimbussan/i, 'Arial'], [/calibri|carlito/i, 'Calibri'], [/cambria|caladea/i, 'Cambria'], [/bookman/i, 'Bookman Old Style'], [/tahoma/i, 'Tahoma'], [/verdana/i, 'Verdana'], [/georgia/i, 'Georgia'], [/garamond/i, 'Garamond'], [/palatino|bookantiqua/i, 'Book Antiqua'], [/centurygothic/i, 'Century Gothic'], [/trebuchet/i, 'Trebuchet MS'], [/segoe/i, 'Segoe UI'], [/candara/i, 'Candara'], [/comic/i, 'Comic Sans MS'], [/courier|cousine|liberation ?mono|consol/i, 'Courier New'], [/roboto|opensans|poppins|inter|lato|montserrat/i, 'Arial']],
  huruf: function (f, gaya) {
    var n = String(f && f.name || '').replace(/^[A-Z]{6}\+/, ''), k = this.HURUF.filter(function (x) { return x[0].test(n); })[0];
    return { f: k ? k[1] : /serif/.test((gaya || {}).fontFamily || '') && !/sans/.test((gaya || {}).fontFamily || '') ? 'Times New Roman' : /mono/.test((gaya || {}).fontFamily || '') ? 'Courier New' : 'Arial', b: !!(f && (f.bold || f.black)) || /bold|black|heavy|semibold|demi/i.test(n), i: !!(f && f.italic) || /italic|oblique/i.test(n), simbol: /symbol|wingding|webding/i.test(n) };
  },
  tulisan: function (h, tc, vp, p) {
    var s = this, F = {}, px = h.kv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, h.kv.width, h.kv.height); h.px = px;
    tc.items.forEach(function (t) {
      if (t.str == null || !t.str.length) return; var m = s.kali(vp.transform, t.transform), fs = Math.hypot(m[2], m[3]), rot = Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI), g; if (!fs || !t.str.trim()) return;
      if (!F[t.fontName]) { var o = null; try { o = p.commonObjs.get(t.fontName); } catch (e) { } F[t.fontName] = s.huruf(o, tc.styles[t.fontName]); } g = F[t.fontName]; if (rot && Math.abs(rot) !== 90 && Math.abs(rot) !== 180) return;          // tanda air miring tidak ikut
      var it = { s: t.str.replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/[\u00AD\u200B-\u200D\uFEFF]/g, ''), x: m[4], y: m[5], w: t.width, fs: Math.round(fs * 2) / 2, b: g.b, i: g.i, f: g.f }; if (g.simbol || /[\uF000-\uF0FF]/.test(it.s)) it.s = it.s.replace(/[\uF000-\uF0FF]/g, function (c) { return Penampil.SIMBOL[(c.charCodeAt(0) & 255).toString(16).toUpperCase()] || '•'; });
      if (Math.abs(rot) === 90) { it.rot = rot; it.w = fs; it.tg = t.width; if (rot < 0) it.x = m[4] - fs * .8; else { it.x = m[4] - fs * .2; it.y = m[5] + t.width; } } s.warna(h, it); h.item.push(it);
    });
  },
  /** Warna huruf dan warna dasarnya diambil dari gambar halaman, jadi berlaku juga untuk PDF yang rumit. */
  warna: function (h, t) {
    var d = h.px.data, W = h.px.width, H = h.px.height, k = h.sk, x0 = Math.max(0, Math.floor(t.x * k)), x1 = Math.min(W - 1, Math.ceil(Math.min(t.x + t.w, t.x + 160) * k)), n = {}, bg = null, jauh = 0, fg = null, a = [];
    [.62, .5, .38, .25, .1].forEach(function (r) { var y = Math.round((t.y - r * t.fs) * k); if (y < 0 || y >= H) return; for (var x = x0; x <= x1; x++) { var i = (y * W + x) * 4, q = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; n[q] = (n[q] || 0) + 1; a.push(i); if (!bg || n[q] > bg.n) bg = { q: q, n: n[q], i: i }; } });
    if (!bg) return; var B = [d[bg.i], d[bg.i + 1], d[bg.i + 2]]; a.forEach(function (i) { var j = Math.abs(d[i] - B[0]) + Math.abs(d[i + 1] - B[1]) + Math.abs(d[i + 2] - B[2]); if (j > jauh) { jauh = j; fg = i; } });
    if (jauh < 60) { t.hilang = true; return; } if (Math.min(B[0], B[1], B[2]) < 236) t.bg = this.hex(B); if (Math.max(d[fg], d[fg + 1], d[fg + 2]) > 84) t.c = this.hex([d[fg], d[fg + 1], d[fg + 2]]);
  },
  hex: function (a) { return a.map(function (v) { return ('0' + Math.min(255, v).toString(16)).slice(-2); }).join('').toUpperCase(); },
  /** Warna dasar sebuah kotak (sel tabel): warna terbanyak di dalamnya. */
  dasar: function (h, x0, y0, x1, y1) { if (!h.px) return ''; var d = h.px.data, W = h.px.width, k = h.sk, n = {}, b = null, dx = Math.max(1, Math.round((x1 - x0) * k / 40)), dy = Math.max(1, Math.round((y1 - y0) * k / 14)); for (var y = Math.round((y0 + 1.5) * k); y < (y1 - 1.5) * k; y += dy) for (var x = Math.round((x0 + 1.5) * k); x < (x1 - 1.5) * k; x += dx) { var i = (y * W + x) * 4, q = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3; n[q] = (n[q] || 0) + 1; if (!b || n[q] > b.n) b = { q: q, n: n[q], i: i }; } if (!b) return ''; var c = [d[b.i], d[b.i + 1], d[b.i + 2]]; return Math.min(c[0], c[1], c[2]) > 240 ? '' : this.hex(c); },

  /** Garis, kotak, dan gambar dari perintah lukis halaman. */
  lukisan: function (h, ol, vp, O) {
    var s = this, m = vp.transform.slice(), tumpuk = [], lw = 1, isi = '#000000', grs = '#000000', jalan = [], kotak = [];
    var putih = function (c) { return /^#f[a-f0-9]f[a-f0-9]f[a-f0-9]$/i.test(c); }, wrn = function (a) { return typeof a[0] === 'string' ? a[0] : '#' + s.hex([a[0], a[1], a[2]].map(function (v) { return Math.round(v); })); };
    var garis = function (a, b, t, w) { var dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); if (dy < .8 && dx > 3) h.gh.push({ y: (a[1] + b[1]) / 2, x1: Math.min(a[0], b[0]), x2: Math.max(a[0], b[0]), t: t, c: w }); else if (dx < .8 && dy > 3) h.gv.push({ x: (a[0] + b[0]) / 2, y1: Math.min(a[1], b[1]), y2: Math.max(a[1], b[1]), t: t, c: w }); };
    var batas = function (p) { var x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; }); return [Math.min.apply(0, x), Math.min.apply(0, y), Math.max.apply(0, x), Math.max.apply(0, y)]; };
    var lukis = function (st, is) {
      jalan.forEach(function (j) {
        var p = j.p; if (p.length < 2) return; if (j.k) { if ((st && !putih(grs)) || (is && !putih(isi))) { var b = batas(p); kotak.push({ x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], g: 1 }); } return; }
        if (st && !putih(grs)) { var t = Math.max(.4, lw * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))); for (var i = 1; i < p.length; i++) garis(p[i - 1], p[i], t, grs); if (j.t) garis(p[p.length - 1], p[0], t, grs); }
        if (is && !putih(isi)) { var q = batas(p), w = q[2] - q[0], t2 = q[3] - q[1]; if (t2 <= 3.2 && w > 3 && w > t2 * 2) garis([q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2], t2, isi); else if (w <= 3.2 && t2 > 3 && t2 > w * 2) garis([(q[0] + q[2]) / 2, q[1]], [(q[0] + q[2]) / 2, q[3]], w, isi); }
      }); jalan = [];
    };
    var gbr = function () { var b = batas([s.titik(m, 0, 0), s.titik(m, 1, 0), s.titik(m, 0, 1), s.titik(m, 1, 1)]), w = b[2] - b[0], t = b[3] - b[1]; if (t <= 2.6 && w > 8) garis([b[0], (b[1] + b[3]) / 2], [b[2], (b[1] + b[3]) / 2], t, '#000000'); else if (w <= 2.6 && t > 8) garis([(b[0] + b[2]) / 2, b[1]], [(b[0] + b[2]) / 2, b[3]], w, '#000000'); else if (w > 6 && t > 6) kotak.push({ x: b[0], y: b[1], w: w, h: t }); };
    for (var i = 0; i < ol.fnArray.length; i++) {
      var f = ol.fnArray[i], a = ol.argsArray[i];
      if (f === O.save || f === O.beginGroup) tumpuk.push([m, lw, isi, grs]); else if (f === O.restore || f === O.endGroup || f === O.paintFormXObjectEnd || f === O.endAnnotation) { var z = tumpuk.pop(); if (z) { m = z[0]; lw = z[1]; isi = z[2]; grs = z[3]; } }
      else if (f === O.transform) m = s.kali(m, a); else if (f === O.paintFormXObjectBegin) { tumpuk.push([m, lw, isi, grs]); if (a[0]) m = s.kali(m, a[0]); } else if (f === O.beginAnnotation) { tumpuk.push([m, lw, isi, grs]); m = s.kali(s.kali(vp.transform, a[2]), a[3]); }
      else if (f === O.setLineWidth) lw = a[0]; else if (f === O.setFillRGBColor) isi = wrn(a); else if (f === O.setStrokeRGBColor) grs = wrn(a);
      else if (f === O.constructPath) {
        var op = a[0], d = a[1], k = 0, j = null, T = function (n) { var r = []; while (n--) { r.push(s.titik(m, d[k], d[k + 1])); k += 2; } return r; };
        for (var o = 0; o < op.length; o++) { var x = op[o]; if (x === O.moveTo) { j = { p: T(1) }; jalan.push(j); } else if (x === O.lineTo) { var q = T(1); if (j) j.p.push(q[0]); } else if (x === O.curveTo) { q = T(3); if (j) { j.p = j.p.concat(q); j.k = 1; } } else if (x === O.curveTo2 || x === O.curveTo3) { q = T(2); if (j) { j.p = j.p.concat(q); j.k = 1; } } else if (x === O.closePath) { if (j) j.t = 1; } else if (x === O.rectangle) { var X = d[k], Y = d[k + 1], w = d[k + 2], t = d[k + 3]; k += 4; j = { t: 1, p: [s.titik(m, X, Y), s.titik(m, X + w, Y), s.titik(m, X + w, Y + t), s.titik(m, X, Y + t)] }; jalan.push(j); } }
      }
      else if (f === O.stroke || f === O.closeStroke) lukis(true, false); else if (f === O.fill || f === O.eoFill) lukis(false, true); else if (f === O.fillStroke || f === O.eoFillStroke || f === O.closeFillStroke || f === O.closeEOFillStroke) lukis(true, true); else if (f === O.endPath || f === O.shadingFill) jalan = [];
      else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject) gbr();
    }
    // potongan gambar yang bersentuhan (satu logo sering dipecah-pecah) digabung kembali
    var ubah = true, luas = h.w * h.h; kotak = kotak.filter(function (b) { return b.w * b.h < luas * .97 || !b.g; }); while (ubah && kotak.length < 900) { ubah = false; for (i = 0; i < kotak.length && !ubah; i++) for (var y = i + 1; y < kotak.length; y++) { var A = kotak[i], B = kotak[y], e = A.g || B.g ? 3 : 1; if (A.x <= B.x + B.w + e && B.x <= A.x + A.w + e && A.y <= B.y + B.h + e && B.y <= A.y + A.h + e) { var r = Math.max(A.x + A.w, B.x + B.w), bw = Math.max(A.y + A.h, B.y + B.h); A.x = Math.min(A.x, B.x); A.y = Math.min(A.y, B.y); A.w = r - A.x; A.h = bw - A.y; A.g = A.g && B.g; kotak.splice(y, 1); ubah = true; break; } } }
    h.gbr = kotak.filter(function (b) { return b.x < h.w && b.y < h.h && b.x + b.w > 0 && b.y + b.h > 0 && b.w > 7 && b.h > 7; }).map(function (b) { var x = Math.max(0, b.x), y = Math.max(0, b.y); return { x: x, y: y, w: Math.min(h.w, b.x + b.w) - x, h: Math.min(h.h, b.y + b.h) - y, g: b.g }; });
  },

  /* ---------------------------------------------------------- tabel bergaris */
  /** Garis yang segaris dan bersambung dijadikan satu. a: tegak lurusnya, p/q: ujungnya. */
  rapat: function (g, a, p, q) { var o = []; g.slice().sort(function (x, y) { return x[a] - y[a] || x[p] - y[p]; }).forEach(function (l) { for (var i = o.length - 1; i >= 0 && l[a] - o[i][a] < 2.6; i--) if (l[p] <= o[i][q] + 3.5 && l[q] >= o[i][p] - 3.5) { o[i][p] = Math.min(o[i][p], l[p]); o[i][q] = Math.max(o[i][q], l[q]); o[i].t = Math.max(o[i].t, l.t); return; } o.push(Object.assign({}, l)); }); return o; },
  /** [{x0,y0,x1,y1, xs, ys, sel:[{b,k,rb,rk,x0,y0,x1,y1, grs:[atas,kanan,bawah,kiri]}]}] */
  tabel: function (h) {
    var s = this, H = s.rapat(h.gh, 'y', 'x1', 'x2'), V = s.rapat(h.gv, 'x', 'y1', 'y2'), ind = H.concat(V).map(function (_, i) { return i; }), cari = function (i) { while (ind[i] !== i) i = ind[i] = ind[ind[i]]; return i; }, kel = {}, T = [], pakai = {};
    H.forEach(function (a, i) { V.forEach(function (b, j) { if (b.x >= a.x1 - 3 && b.x <= a.x2 + 3 && a.y >= b.y1 - 3 && a.y <= b.y2 + 3) ind[cari(i)] = cari(H.length + j); }); }); ind.forEach(function (_, i) { var r = cari(i); (kel[r] = kel[r] || { h: [], v: [] })[i < H.length ? 'h' : 'v'].push(i < H.length ? H[i] : V[i - H.length]); });
    var gugus = function (a) { var o = []; a.sort(function (x, y) { return x - y; }).forEach(function (v) { if (!o.length || v - o[o.length - 1] > 3) o.push(v); }); return o; };
    Object.keys(kel).forEach(function (r) {
      var k = kel[r]; if (k.h.length < 2 || !k.v.length) return; var hx1 = Math.min.apply(0, k.h.map(function (l) { return l.x1; })), hx2 = Math.max.apply(0, k.h.map(function (l) { return l.x2; })), xs = gugus(k.v.map(function (l) { return l.x; })), ys = gugus(k.h.map(function (l) { return l.y; })), semu = {}; if (xs[0] - hx1 > 14) { xs.unshift(hx1); semu.ki = 1; } if (hx2 - xs[xs.length - 1] > 14) { xs.push(hx2); semu.ka = 1; }
      if (xs.length < 2 || ys.length < 2) return; var nk = xs.length - 1, nb = ys.length - 1; if (nk * nb === 1 && (xs[1] - xs[0]) * (ys[1] - ys[0]) > h.w * h.h * .45) { k.h.concat(k.v).forEach(function (l) { l.bingkai = 1; }); return; }          // bingkai halaman, bukan tabel
      var tv = function (i, b) { if ((semu.ki && !i) || (semu.ka && i === nk)) return .01; var y0 = ys[b], y1 = ys[b + 1], t = 0; k.v.forEach(function (l) { if (Math.abs(l.x - xs[i]) < 3.2 && Math.min(l.y2, y1) - Math.max(l.y1, y0) > (y1 - y0) * .6) t = Math.max(t, l.t); }); return t; }, th = function (i, c) { var x0 = xs[c], x1 = xs[c + 1], t = 0; k.h.forEach(function (l) { if (Math.abs(l.y - ys[i]) < 3.2 && Math.min(l.x2, x1) - Math.max(l.x1, x0) > (x1 - x0) * .6) t = Math.max(t, l.t); }); return t; };
      var isi = {}, sel = [], b, c, i, j, ok;
      for (b = 0; b < nb; b++) for (c = 0; c < nk; c++) {
        if (isi[b + '_' + c]) continue; var rk = 1, rb = 1; while (c + rk < nk && !isi[b + '_' + (c + rk)] && !tv(c + rk, b)) rk++; ok = true;
        while (ok && b + rb < nb) { for (i = c; i < c + rk && ok; i++) if (th(b + rb, i) || isi[(b + rb) + '_' + i] || (i > c && tv(i, b + rb))) ok = false; if (ok && !tv(c, b + rb) && tv(c, b)) ok = false; if (ok) rb++; }
        for (i = b; i < b + rb; i++) for (j = c; j < c + rk; j++) isi[i + '_' + j] = 1; sel.push({ b: b, k: c, rb: rb, rk: rk, x0: xs[c], y0: ys[b], x1: xs[c + rk], y1: ys[b + rb], grs: [th(b, c), tv(c + rk, b), th(b + rb, c), tv(c, b)], item: [] });
      }
      T.push({ x0: xs[0], y0: ys[0], x1: xs[nk], y1: ys[nb], xs: xs, ys: ys, sel: sel, garis: k, warna: (k.h[Math.floor(k.h.length / 2)].c || '#000000').replace('#', '').toUpperCase() });
    });
    T.sort(function (a, b) { return (a.x1 - a.x0) * (a.y1 - a.y0) - (b.x1 - b.x0) * (b.y1 - b.y0); }); T.forEach(function (t, i) { t.garis.h.concat(t.garis.v).forEach(function (l) { pakai[(l.y || 0) + '_' + (l.x || 0) + '_' + (l.x1 || l.y1)] = 1; }); T.slice(i + 1).forEach(function (u) { if (t.x0 >= u.x0 - 2 && t.x1 <= u.x1 + 2 && t.y0 >= u.y0 - 2 && t.y1 <= u.y1 + 2) t.dalam = u; }); });
    h.bebas = H.filter(function (l) { return !l.bingkai && !pakai[l.y + '_0_' + l.x1]; }); return T;
  },

  /* ---------------------------------------------------------- baris tulisan */
  /** item -> baris [{y, fs, x, x2, seg:[{x, x2, run:[item]}]}]. jarak = celah (kali ukuran huruf) yang memisahkan kolom. */
  baris: function (a, jarak) {
    var o = []; a = a.slice().sort(function (p, q) { return p.y - q.y || p.x - q.x; }); a.forEach(function (t) { var i, l = null, d; for (i = o.length - 1; i >= 0 && i > o.length - 8; i--) { d = t.y - o[i].y; if (Math.abs(d) < .38 * Math.max(Math.min(t.fs, o[i].fs), 5) || (t.fs < o[i].fs * .8 && d > -.6 * o[i].fs && d < .3 * o[i].fs && t.x > o[i].kiri)) { l = o[i]; break; } } if (!l) { l = { y: t.y, fs: t.fs, kiri: t.x, it: [] }; o.push(l); } l.it.push(t); l.kiri = Math.min(l.kiri, t.x); if (t.fs > l.fs) { l.fs = t.fs; l.y = t.y; } });
    return o.map(function (l) {
      var seg = [], g = null, akhir = 0, PENANDA = /^\s*(:|\(?(\d{1,3}|[a-zA-Z]|[ivxIVX]{2,5})[.)]\)?|[•▪◻➢✓❖●■–-])\s*$/; l.it.sort(function (p, q) { return p.x - q.x; }).forEach(function (t) { var c = g ? t.x - akhir : 0, u = Object.assign({}, t); if (g && c < -.5 * t.fs && t.s === g.run[g.run.length - 1].s) return; if (!g || c > jarak * l.fs || (c > .4 * l.fs && PENANDA.test(g.run.map(function (r) { return r.s; }).join('')))) { g = { x: t.x, run: [] }; seg.push(g); u.s = u.s.replace(/^ +/, ''); } else { var z = g.run[g.run.length - 1]; if (c > .14 * l.fs && !/ $/.test(z.s) && !/^ /.test(u.s)) z.s += ' '; if (u.fs < l.fs * .8 && Math.abs(u.y - l.y) > .12 * l.fs) u.naik = u.y < l.y ? 1 : -1; } g.run.push(u); akhir = Math.max(akhir, t.x + t.w); g.x2 = akhir; });
      seg.forEach(function (q) { var r = []; q.run.forEach(function (t) { var z = r[r.length - 1]; if (z && z.b === t.b && z.i === t.i && z.f === t.f && z.c === t.c && z.bg === t.bg && z.naik === t.naik && Math.abs(z.fs - t.fs) < .6) { z.s += t.s; z.w = t.x + t.w - z.x; } else r.push(t); }); q.run = r; q.s = r.map(function (t) { return t.s; }).join('').replace(/ +$/, ''); });
      return { y: l.y, fs: l.fs, x: seg[0].x, x2: Math.max.apply(0, seg.map(function (q) { return q.x2; })), seg: seg };
    }).filter(function (l) { return l.seg.some(function (q) { return q.s.trim(); }); }).sort(function (p, q) { return p.y - q.y; });
  },
  teks: function (l) { return l.seg.map(function (q) { return q.s.trim(); }).join(' '); },
  /** Menyatukan hasil halaman: tabel beserta isinya, baris di luar tabel, gambar, dan garis bebas. */
  susun: function (h, jarak) {
    var s = this, T = s.tabel(h), luar = [], luas = h.w * h.h; var latar = h.gbr.some(function (g) { return g.w * g.h > luas * .8; }); if (latar) h.gbr = h.gbr.filter(function (g) { return g.w * g.h <= luas * .8; }); if (!latar) h.item = h.item.filter(function (t) { return !t.hilang; });
    h.item.forEach(function (t) { var x = t.x + t.w / 2, y = t.rot ? t.y - t.tg / 2 : t.y - t.fs * .3, m = T.filter(function (u) { return x >= u.x0 - 1 && x <= u.x1 + 1 && y >= u.y0 - 1 && y <= u.y1 + 1; })[0], c = m && m.sel.filter(function (q) { return x >= q.x0 - .5 && x <= q.x1 + .5 && y >= q.y0 - .5 && y <= q.y1 + .5; })[0]; if (c) c.item.push(t); else if (!t.rot) luar.push(t); });
    // gambar kecil di dalam sel tetap di selnya; tulisan yang tertutup gambar tidak ditulis dua kali
    h.gbr = h.gbr.filter(function (g) { var kena = h.item.filter(function (t) { return t.x + t.w / 2 > g.x && t.x + t.w / 2 < g.x + g.w && t.y - t.fs * .3 > g.y && t.y - t.fs * .3 < g.y + g.h; }); return !(g.g && kena.length > 12) && !(g.g && T.some(function (t) { return Math.abs(t.x0 - g.x) < 6 && Math.abs(t.x1 - g.x - g.w) < 6; })); }); luar = luar.filter(function (t) { return !h.gbr.some(function (g) { return g.w > 30 && g.h > 24 && t.x > g.x - 1 && t.x + t.w < g.x + g.w + 1 && t.y - t.fs * .5 > g.y && t.y < g.y + g.h; }); });
    T = T.filter(function (t) { if (t.sel.length === 1 && !t.sel[0].item.length) { return false; } return true; }); T.forEach(function (t) { t.sel.forEach(function (c) { c.gbr = h.gbr.filter(function (g) { var x = g.x + g.w / 2, y = g.y + g.h / 2; return !g.sel && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && (g.sel = 1); }); var tegak = c.item.filter(function (i) { return i.rot; }); c.br = s.baris(c.item.filter(function (i) { return !i.rot; }), 1.8); if (tegak.length) { c.rot = tegak[0].rot; c.br = c.br.concat(tegak.sort(function (a, b) { return c.rot < 0 ? a.x - b.x : b.x - a.x; }).map(function (i) { return { y: i.y, fs: i.fs, x: c.x0, x2: c.x1, seg: [{ x: c.x0, x2: c.x1, s: i.s, run: [i] }] }; })); } c.bg = s.dasar(h, c.x0, c.y0, c.x1, c.y1); }); });
    h.gbr = h.gbr.filter(function (g) { return !g.sel; }); h.tabel = T.filter(function (t) { return !t.dalam || t.sel.some(function (c) { return c.item.length; }); }); h.br = s.baris(luar, jarak || 1.3); h.latar = latar; return h;
  },
  /** Celah tegak yang kosong di semua baris: batas kolom tabel tanpa garis. */
  kolom: function (br) {
    var iv = [], n = br.length, tahan = Math.floor(n * .06); br.forEach(function (l) { l.seg.forEach(function (q) { iv.push([q.x, 1], [q.x2, -1]); }); }); iv.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; }); var d = 0, mulai = null, K = [], batas = []; iv.forEach(function (e) { var lama = d; d += e[1]; if (lama <= tahan && d > tahan) { if (mulai != null && e[0] - mulai >= 3) batas.push([mulai, e[0]]); } if (lama > tahan && d <= tahan) mulai = e[0]; if (mulai == null && d > tahan) mulai = null; });
    var x0 = Math.min.apply(0, br.map(function (l) { return l.x; })), x1 = Math.max.apply(0, br.map(function (l) { return l.x2; })), kiri = x0; batas.forEach(function (b) { if (b[0] <= x0) return; K.push([kiri, b[0]]); kiri = b[1]; }); K.push([kiri, x1]); return K;
  }
};

/* ------------------------------------------------------------ membaca tulisan dari gambar */
var ScanOcr = {
  w: null,
  /** Mesin baca dan kamus bahasa Indonesia, kira-kira 4 MB, diunduh sekali lalu tersimpan di perangkat. */
  siap: function (maju) {
    var s = this, A = new URL('js/vendor/tesseract/', document.baseURI).href; s.maju = maju; if (s.w) return s.w; if (!s.bisa()) return Promise.reject(new GalatApi('PRATINJAU', 'Membaca tulisan dari gambar perlu browser yang lebih baru. Perbarui Chrome atau iOS, minimal iOS 16.4.'));
    return s.w = muatSkrip('js/vendor/tesseract/tesseract.min.js').then(function () { return Tesseract.createWorker('ind', 1, { workerPath: A + 'worker.min.js', corePath: A + 'tesseract-core-simd-lstm.js', langPath: A.replace(/\/$/, ''), workerBlobURL: false, gzip: true, logger: function (m) { if (s.maju && m.status === 'recognizing text') s.maju(m.progress); }, errorHandler: function () { } }); }).then(function (w) { return w.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '220' }).then(function () { return w; }); }).catch(function (e) { s.w = null; throw new GalatApi('JARINGAN', DEMO ? 'Halaman demo ini tidak mengizinkan pembaca tulisan. Di aplikasi yang dipasang, fitur ini jalan.' : 'Pembaca tulisan belum termuat. Periksa sinyal, lalu coba lagi.'); });
  },
  bisa: function () { try { return typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } },
  henti: function () { var w = this.w; this.w = null; if (w) w.then(function (x) { x.terminate(); }, function () { }); },
  /** Kertas yang miring sedikit diputar lurus. Kemiringannya dicari dari deretan huruf: paling rapat saat barisnya mendatar. */
  tegakkan: function (c) {
    var k = Math.min(1, 1000 / Math.max(c.width, c.height)), W = Math.round(c.width * k), H = Math.round(c.height * k), o = ScanPdf.kanvas(W, H), g = o.getContext('2d', { willReadFrequently: true }), d, P = [], x, y; g.drawImage(c, 0, 0, W, H); d = g.getImageData(0, 0, W, H).data; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (d[(y * W + x) * 4 + 1] < 140) P.push(x - W / 2, y); if (P.length < 600) return c; if (P.length > 240000) { var L = Math.ceil(P.length / 240000), Q = []; for (x = 0; x < P.length; x += 2 * L) Q.push(P[x], P[x + 1]); P = Q; }
    var nilai = function (s) { var t = Math.tan(s * Math.PI / 180), h = new Float64Array(H + 240), n = 0; for (var i = 0; i < P.length; i += 2) h[Math.round(P[i + 1] - P[i] * t) + 120 | 0]++; for (i = 1; i < h.length; i++) n += (h[i] - h[i - 1]) * (h[i] - h[i - 1]); return n; }, b = 0, m = nilai(0) * 1.02, s, v; for (s = -6; s <= 6; s += .5) if ((v = nilai(s)) > m) { m = v; b = s; } for (var l = .25; l > .04; l /= 2) [b - l, b + l].forEach(function (z) { var v = nilai(z); if (v > m) { m = v; b = z; } });
    if (Math.abs(b) < .08) return c; var r = ScanPdf.kanvas(c.width, c.height), q = r.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#fff'; q.fillRect(0, 0, r.width, r.height); q.imageSmoothingQuality = 'high'; q.translate(r.width / 2, r.height / 2); q.rotate(-b * Math.PI / 180); q.drawImage(c, -c.width / 2, -c.height / 2); c.width = c.height = 0; return r;
  },
  /** Garis tabel di gambar scan. Yang ketemu dihapus dari gambarnya supaya tidak terbaca sebagai huruf. */
  garis: function (c) {
    var g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, A = new Uint8Array(W * H), i, hapus = [];
    for (i = 0; i < A.length; i++) A[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11 < 150 ? 1 : 0;
    var arah = function (n, m, at) {          // n = banyak baris, m = panjang baris
      var min = Math.max(56, m * .045), lama = [], K = [], y, x, B = new Uint8Array(m); for (y = 1; y < n - 1; y++) {
        for (x = 0; x < m; x++) B[x] = A[at(y, x)] || A[at(y - 1, x)] || A[at(y + 1, x)]; var kini = [], a = -1, akhir = -9; for (x = 0; x <= m; x++) { if (x < m && B[x]) { if (a < 0) a = x; akhir = x; } else if (a >= 0 && (x - akhir > 3 || x === m)) { if (akhir - a >= min) kini.push({ a: a, b: akhir, y: y }); a = -1; } }
        kini.forEach(function (r) { lama.forEach(function (q) { if (q.a <= r.b + 3 && r.a <= q.b + 3) { if (!r.k) r.k = q.k; else if (r.k !== q.k) { var t = q.k; r.k.r = r.k.r.concat(t.r); t.r.forEach(function (z) { z.k = r.k; }); t.r = []; } } }); if (!r.k) { r.k = { r: [] }; K.push(r.k); } r.k.r.push(r); }); lama = kini;
      }
      return K.filter(function (k) { return k.r.length; }).map(function (k) { var a = 1e9, b = 0, l = 0, ys = 0, y0 = 1e9, y1 = 0; k.r.forEach(function (r) { a = Math.min(a, r.a); b = Math.max(b, r.b); l += r.b - r.a; ys += r.y * (r.b - r.a); y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y); }); return { a: a, b: b, y: ys / l, t: Math.max(1, l / (b - a) - 2), y0: y0, y1: y1, r: k.r }; }).filter(function (k) { return k.t <= Math.max(9, W * .006) && k.b - k.a > min && k.y1 - k.y0 < (k.b - k.a) * .03 + 12; });
    };
    var gh = arah(H, W, function (y, x) { return y * W + x; }), gv = arah(W, H, function (x, y) { return y * W + x; }).filter(function (k) { return k.b - k.a > H * .012; }), jauh = 8; gv = gv.filter(function (v) { return gh.some(function (h) { return v.y >= h.a - jauh && v.y <= h.b + jauh && h.y >= v.a - jauh && h.y <= v.b + jauh; }); });
    gh = gh.filter(function (h) { return h.b - h.a > W * .065 || gv.some(function (v) { return v.y >= h.a - jauh && v.y <= h.b + jauh && h.y >= v.a - jauh && h.y <= v.b + jauh; }); });
    var bersih = function (x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return; var j = (y * W + x) * 4; d[j] = d[j + 1] = d[j + 2] = 255; }; gh.forEach(function (k) { k.r.forEach(function (r) { for (var x = r.a; x <= r.b; x++) { bersih(x, r.y); } }); }); gv.forEach(function (k) { k.r.forEach(function (r) { for (var y = r.a; y <= r.b; y++) { bersih(r.y, y); } }); }); g.putImageData(im, 0, 0);
    return { gh: gh.map(function (k) { return { y: k.y, x1: k.a, x2: k.b, t: k.t }; }), gv: gv.map(function (k) { return { x: k.y, y1: k.a, y2: k.b, t: k.t }; }) };
  },
  /** Kanvas -> halaman yang bentuknya sama dengan ScanBaca.halaman. sk = piksel per poin. */
  baca: function (c, sk, maju) {
    var s = this, g = s.garis(c); return s.siap(maju).then(function (w) { return ScanPdf.blob(c, .92).then(function (b) { return w.recognize(b, {}, { blocks: true, text: true }); }); }).then(function (r) {
      var h = { w: c.w0 / sk, h: c.h0 / sk, item: [], gbr: [], yakin: r.data.confidence, gh: g.gh.map(function (l) { return { y: l.y / sk, x1: l.x1 / sk, x2: l.x2 / sk, t: l.t / sk }; }), gv: g.gv.map(function (l) { return { x: l.x / sk, y1: l.y1 / sk, y2: l.y2 / sk, t: l.t / sk }; }) };
      (r.data.blocks || []).forEach(function (b) { b.paragraphs.forEach(function (p) { p.lines.forEach(function (l) {
        var q = l.words.filter(function (x) { return x.text.trim() && x.confidence > 12; }); if (!q.length) return; var tg = q.map(function (x) { return x.bbox.y1 - x.bbox.y0; }).sort(function (a, b) { return a - b; }), ra = l.rowAttributes || l.row_attributes || {}, fs = (ra.rowHeight || ra.row_height || tg[Math.floor(tg.length / 2)] * 1.25) / sk * .92, bl = l.baseline; fs = Math.max(6, Math.min(40, Math.round(fs))); var alas = bl && bl.x1 > bl.x0 ? (bl.y0 + bl.y1) / 2 : 0;
        q.forEach(function (x) { h.item.push({ s: s.betul(x.text), x: x.bbox.x0 / sk, y: (alas || x.bbox.y1) / sk, w: (x.bbox.x1 - x.bbox.x0) / sk, fs: fs, b: false, i: false, f: 'Arial' }); });
      }); }); }); return s.seragam(h);
    });
  },
  /** Angka Romawi di nomor surat sering terbaca 11, misalnya /X11/2026. */
  betul: function (t) { return t.replace(/\/([XVI1l|]{1,5})\/((19|20)\d\d)/g, function (s, r, y) { return /[XVI]/.test(r) || /^[1l|]{2,3}$/.test(r) ? '/' + r.replace(/[1l|]/g, 'I') + '/' + y : s; }).replace(/\.\.(?=,|$)/, function (s, i) { return /[A-Z]{2,}\.\.$/.test(t) ? '.' : s; }); },
  /** Ukuran huruf hasil baca naik turun sedikit. Yang berdekatan disamakan. */
  seragam: function (h) { var n = {}, a; h.item.forEach(function (t) { n[t.fs] = (n[t.fs] || 0) + t.s.length; }); a = Object.keys(n).map(Number).sort(function (x, y) { return n[y] - n[x]; }); h.item.forEach(function (t) { var u = a.filter(function (x) { return Math.abs(x - t.fs) <= Math.max(1.5, x * .16); })[0]; if (u) t.fs = u; }); return h; },
  /** Halaman PDF hasil scan. */
  halaman: function (dok, n, maju) { var s = this, v; return dok.getPage(n).then(function (p) { v = p.getViewport({ scale: 1 }); return ScanPdf.gambar(dok, n, Math.min(3300, Math.max(v.width, v.height) * 3.4)); }).then(function (c) { return s.bersih(c, false); }).then(function (c) { var sk = c.width / v.width; return s.baca(c, sk, maju); }).then(function (h) { h.n = n; h.scan = true; return h; }); },
  /** Foto: kertasnya dicari dan diluruskan dulu. */
  foto: function (b, maju) { var s = this; return Gambar.bitmap(new Blob([b.buf], { type: b.jenis })).then(function (bm) { var c = ScanOlah.kecilkan(bm, 3000); if (bm.close) bm.close(); return s.bersih(c, true); }).then(function (c) { var sk = c.width > c.height ? c.width / 841.89 : c.width / 595.28; return s.baca(c, sk, maju); }).then(function (h) { h.scan = true; return h; }); },
  /** Bayangan dibuang supaya tulisannya jelas. Gambar kecil diperbesar dulu. */
  bersih: function (c, cari) { return Scan.muat(['kamera', 'scan-olah']).then(function () { var q = null; if (cari) try { q = ScanOlah.cari(c, true); } catch (e) { } var o = q ? ScanOlah.luruskan(c, q.q, 2600) : c, m = Math.max(o.width, o.height); if (m < 1700) { var z = Math.min(3, 2000 / m), k = ScanPdf.kanvas(o.width * z, o.height * z), g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(o, 0, 0, k.width, k.height); o = k; } ScanOlah.saring(o, 'cerah', 0); o = ScanOcr.tegakkan(o); o.w0 = o.width; o.h0 = o.height; return o; }); }
};
