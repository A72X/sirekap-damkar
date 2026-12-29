/* ==========================================================================
   scan-olah.js — mata dan tangan menu Scan Dokumen. (v3.22)
   Mencari tepi kertas di foto, meluruskan kertas yang miring, lalu membersihkan
   bayangannya. Semua dihitung di perangkat ini, fotonya tidak dikirim ke mana pun.
   Sudut kertas (q) selalu 4 titik pecahan 0 sampai 1: kiri atas, kanan atas,
   kanan bawah, kiri bawah.
   ========================================================================== */
'use strict';
var ScanOlah = {
  PENUH: function () { return [[0, 0], [1, 0], [1, 1], [0, 1]]; },
  penuh: function (q) { return !q || q.every(function (t, i) { var p = ScanOlah.PENUH()[i]; return Math.abs(t[0] - p[0]) < .004 && Math.abs(t[1] - p[1]) < .004; }); },
  kanvas: function (w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; },
  lebar: function (s) { return s.videoWidth || s.naturalWidth || s.width; }, tinggi: function (s) { return s.videoHeight || s.naturalHeight || s.height; },
  /** Salinan yang sisi terpanjangnya paling besar maks. Diperkecil bertahap supaya hurufnya tidak bergerigi. */
  kecilkan: function (s, maks) {
    var w = this.lebar(s), h = this.tinggi(s), z = Math.min(1, maks / Math.max(w, h)), c = this.kanvas(w * z, h * z), g, k = s, kw = w, kh = h, b;
    while (kw > c.width * 2.2) { b = this.kanvas(kw / 2, kh / 2); b.getContext('2d').drawImage(k, 0, 0, b.width, b.height); if (k !== s) k.width = k.height = 0; k = b; kw = b.width; kh = b.height; }
    g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, c.width, c.height); if (k !== s) k.width = k.height = 0; return c;
  },

  /* ---------------------------------------------------------- mencari tepi kertas */
  /** Nilai tertinggi (atau terendah) di sekitar tiap titik, sejauh r. Dua kali jalan: mendatar lalu tegak. */
  _ambang: function (p, w, h, r, besar) {
    var o = new Uint8Array(p.length), x, y, i, k, v, a, b;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { a = Math.max(0, x - r); b = Math.min(w - 1, x + r); v = p[y * w + a]; for (k = a + 1; k <= b; k++) { i = p[y * w + k]; if (besar ? i > v : i < v) v = i; } o[y * w + x] = v; }
    var q = new Uint8Array(p.length); for (y = 0; y < h; y++) { a = Math.max(0, y - r); b = Math.min(h - 1, y + r); for (x = 0; x < w; x++) { v = o[a * w + x]; for (k = a + 1; k <= b; k++) { i = o[k * w + x]; if (besar ? i > v : i < v) v = i; } q[y * w + x] = v; } } return q;
  },
  _halus: function (p, w, h) { var o = new Uint8Array(p.length), q = new Uint8Array(p.length), x, y, i; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; o[i] = (p[x ? i - 1 : i] + 2 * p[i] + p[x < w - 1 ? i + 1 : i] + 2) >> 2; } for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; q[i] = (o[y ? i - w : i] + 2 * o[i] + o[y < h - 1 ? i + w : i] + 2) >> 2; } return q; },
  /** Peta tepi: tulisan di kertas dihapus dulu (hanya bagian terang yang disisakan), lalu dicari perubahan warna paling tajam. */
  _tepi: function (c, r) {
    var w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, n = w * h, G = new Float32Array(n), A = new Float32Array(n), L, k, i, x, y, p;
    for (k = 0; k < 3; k++) {
      p = new Uint8Array(n); for (i = 0; i < n; i++) p[i] = d[i * 4 + k]; p = this._halus(this._ambang(this._ambang(p, w, h, r, true), w, h, r, false), w, h); if (k === 1) L = p;
      for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; var gx = p[i + 1 - w] + 2 * p[i + 1] + p[i + 1 + w] - p[i - 1 - w] - 2 * p[i - 1] - p[i - 1 + w], gy = p[i + w - 1] + 2 * p[i + w] + p[i + w + 1] - p[i - w - 1] - 2 * p[i - w] - p[i - w + 1], m = Math.sqrt(gx * gx + gy * gy); if (m > G[i]) { G[i] = m; A[i] = Math.atan2(gy, gx); } }
    }
    return { w: w, h: h, G: G, A: A, L: L };
  },
  _batas: function (T) { var h = new Uint32Array(512), i, n = 0, a = 0, mk = 0; for (i = 0; i < T.G.length; i++) { var v = Math.min(511, T.G[i] >> 2); if (v > 2) { h[v]++; n++; if (v > mk) mk = v; } } for (i = 511; i > 2; i--) { a += h[i]; if (a > T.G.length * .07) break; } return Math.max(26, i * 4); },
  /** Garis lurus terkuat (cara Hough). Tiap titik tepi hanya memilih garis yang searah dengannya. */
  _garis: function (T, t) {
    var w = T.w, h = T.h, R = Math.ceil(Math.hypot(w, h)), N = 180, V = new Float32Array(N * (2 * R + 1)), C = [], S = [], i, k, x, y, a, r, o = 2 * R + 1; for (i = 0; i < N; i++) { C[i] = Math.cos(i * Math.PI / N); S[i] = Math.sin(i * Math.PI / N); }
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (T.G[i] < t) continue; a = Math.round(T.A[i] * 180 / Math.PI); for (k = -5; k <= 5; k++) { r = ((a + k) % 180 + 180) % 180; V[r * o + Math.round(x * C[r] + y * S[r]) + R] += Math.min(2.5, T.G[i] / t) * (1 - Math.abs(k) * .12); } }
    var out = [], J = function (tegak) { for (var n = 0; n < 9; n++) { var bs = 0, bi = -1; for (a = 0; a < N; a++) { if (tegak !== (a < 45 || a >= 135)) continue; for (r = 0; r < o; r++) if (V[a * o + r] > bs) { bs = V[a * o + r]; bi = a * o + r; } } if (bi < 0 || bs < (tegak ? h : w) * .16) return; var ba = Math.floor(bi / o), br = bi % o; out.push({ a: ba, c: C[ba], s: S[ba], r: br - R, tegak: tegak }); for (k = -8; k <= 8; k++) { var aa = ba + k, rr = br; if (aa < 0) { aa += N; rr = o - 1 - br; } else if (aa >= N) { aa -= N; rr = o - 1 - br; } for (r = Math.max(0, rr - 7); r <= Math.min(o - 1, rr + 7); r++) V[aa * o + r] = 0; } } };
    J(true); J(false); return out;
  },
  _temu: function (p, q) { var d = p.c * q.s - q.c * p.s; return Math.abs(d) < 1e-6 ? null : [(p.r * q.s - q.r * p.s) / d, (p.c * q.r - q.c * p.r) / d]; },
  /** Seberapa banyak bagian sisi a-b yang benar-benar berada di atas tepi (0 sampai 1). */
  _sokong: function (T, t, a, b) {
    var n = 36, i, k, ada = 0, dx = b[0] - a[0], dy = b[1] - a[1], p = Math.hypot(dx, dy) || 1, nx = -dy / p, ny = dx / p, sd = Math.atan2(ny, nx);
    for (i = 1; i < n; i++) { var x = a[0] + dx * i / n, y = a[1] + dy * i / n, mk = 0; for (k = -1.5; k <= 1.5; k += .75) { var X = Math.round(x + nx * k), Y = Math.round(y + ny * k); if (X < 1 || Y < 1 || X >= T.w - 1 || Y >= T.h - 1) continue; var j = Y * T.w + X, g = T.G[j]; if (g <= mk) continue; var b2 = Math.abs(Math.sin(T.A[j] - sd)); if (b2 < .42) mk = g; } ada += mk >= t ? 1 : mk >= t * .5 ? .5 : 0; } return ada / (n - 1);
  },
  /** {q, skor} atau null bila kertasnya tidak ketemu. halus: sudutnya diperiksa lagi pada gambar yang lebih besar. */
  cari: function (s, halus) {
    var c = this.kecilkan(s, 240), T = this._tepi(c, 3), t = this._batas(T), L = this._garis(T, t), w = T.w, h = T.h, V = L.filter(function (l) { return l.tegak; }), H = L.filter(function (l) { return !l.tegak; }), me = this, best = null, i, j, k, m;
    V.push({ c: 1, s: 0, r: 1, b: 1 }, { c: 1, s: 0, r: w - 2, b: 1 }); H.push({ c: 0, s: 1, r: 1, b: 1 }, { c: 0, s: 1, r: h - 2, b: 1 });
    var di = function (l, y) { return Math.abs(l.c) < 1e-6 ? 0 : (l.r - l.s * y) / l.c; }, ti = function (l, x) { return Math.abs(l.s) < 1e-6 ? 0 : (l.r - l.c * x) / l.s; }, ingat = {}, sisi = function (n, a, b, pinggir) { if (pinggir) return .42; var k = n + '|' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(b[0]) + ',' + Math.round(b[1]); return k in ingat ? ingat[k] : ingat[k] = me._sokong(T, t, a, b); };
    for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) {
      var l = V[i], r = V[j]; if (di(l, h / 2) > di(r, h / 2)) { l = V[j]; r = V[i]; } if (di(r, h / 2) - di(l, h / 2) < w * .2) continue;
      for (k = 0; k < H.length; k++) for (m = k + 1; m < H.length; m++) {
        var a = H[k], b = H[m]; if (ti(a, w / 2) > ti(b, w / 2)) { a = H[m]; b = H[k]; } if (ti(b, w / 2) - ti(a, w / 2) < h * .2) continue; var pg = (l.b || 0) + (r.b || 0) + (a.b || 0) + (b.b || 0); if (pg > 2) continue;
        var q = [me._temu(l, a), me._temu(r, a), me._temu(r, b), me._temu(l, b)]; if (q.some(function (p) { return !p || p[0] < -w * .04 || p[1] < -h * .04 || p[0] > w * 1.04 || p[1] > h * 1.04; }) || !me.cembung(q)) continue; var ls = me.luas(q) / (w * h); if (ls < .1) continue;
        var S = [sisi('a', q[0], q[1], a.b), sisi('r', q[1], q[2], r.b), sisi('b', q[2], q[3], b.b), sisi('l', q[3], q[0], l.b)], rt = (S[0] + S[1] + S[2] + S[3]) / 4, mn = Math.min.apply(0, S); if (rt < .5 || mn < .25) continue; var sk = (rt * .65 + mn * .35) * Math.pow(ls, .22) * (1 - pg * .06) * me.siku(q); if (!best || sk > best.skor) best = { q: q, skor: sk, m: mn, ls: ls };
      }
    }
    if (!best || best.skor < .42) { c.width = c.height = 0; return null; } var Q = best.q; if (halus) { var bs = this.kecilkan(s, 960), z = bs.width / w; Q = this._perhalus(bs, Q.map(function (p) { return [p[0] * z, p[1] * z]; }), z * 2.2).map(function (p) { return [p[0] / z, p[1] / z]; }); bs.width = bs.height = 0; }
    c.width = c.height = 0; return { q: Q.map(function (p) { return [Math.max(0, Math.min(1, p[0] / w)), Math.max(0, Math.min(1, p[1] / h))]; }), skor: best.skor };
  },
  luas: function (q) { var a = 0, i; for (i = 0; i < 4; i++) { var p = q[i], n = q[(i + 1) % 4]; a += p[0] * n[1] - n[0] * p[1]; } return Math.abs(a) / 2; },
  cembung: function (q) { for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false; } return true; },
  /** 1 bila semua sudutnya mendekati siku-siku, mengecil bila kotaknya terlalu gepeng. */
  siku: function (q) { var n = 1, i; for (i = 0; i < 4; i++) { var a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], k = Math.abs((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)); n = Math.min(n, 1 - Math.max(0, k - .12) * .9); } return n; },
  /** Tiap sisi digeser ke tepi yang paling tajam di dekatnya, lalu sudutnya dihitung ulang dari garis yang baru. */
  _perhalus: function (c, q, r) {
    var T = this._tepi(c, 4), t = this._batas(T) * .5, G = [], i, k, n, me = this;
    for (i = 0; i < 4; i++) {
      var a = q[i], b = q[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], p = Math.hypot(dx, dy) || 1, ux = dx / p, uy = dy / p, nx = -uy, ny = ux, P = [], sd = Math.atan2(ny, nx);
      for (n = 3; n < 77; n++) { var x = a[0] + dx * n / 80, y = a[1] + dy * n / 80, mk = 0, mp = 0; for (k = -r; k <= r; k++) { var X = Math.round(x + nx * k), Y = Math.round(y + ny * k); if (X < 1 || Y < 1 || X >= T.w - 1 || Y >= T.h - 1) continue; var j = Y * T.w + X, g = Math.abs(Math.sin(T.A[j] - sd)) < .45 ? T.G[j] * (1 - Math.abs(k) / r * .25) : 0; if (g > mk) { mk = g; mp = k; } } if (mk >= t) P.push([p * n / 80, mp]); }
      var m = 0, s0 = 0; if (P.length > 14) for (k = 0; k < 4; k++) { var sx = 0, sy = 0, sxx = 0, sxy = 0, N = P.length; P.forEach(function (o) { sx += o[0]; sy += o[1]; sxx += o[0] * o[0]; sxy += o[0] * o[1]; }); var D = N * sxx - sx * sx; if (Math.abs(D) < 1e-6) break; m = (N * sxy - sx * sy) / D; s0 = (sy - m * sx) / N; var e = P.map(function (o) { return Math.abs(o[1] - s0 - m * o[0]); }).sort(function (u, v) { return u - v; }), bt = Math.max(1, e[Math.floor(N * .6)] * 1.6), P2 = P.filter(function (o) { return Math.abs(o[1] - s0 - m * o[0]) <= bt; }); if (P2.length === N || P2.length < 12) break; P = P2; }
      var A = [a[0] + nx * s0, a[1] + ny * s0], B = [a[0] + ux * p + nx * (s0 + m * p), a[1] + uy * p + ny * (s0 + m * p)], gx = -(B[1] - A[1]), gy = B[0] - A[0], gl = Math.hypot(gx, gy) || 1; G.push({ c: gx / gl, s: gy / gl, r: (gx * A[0] + gy * A[1]) / gl });
    }
    var o = [0, 1, 2, 3].map(function (i) { return me._temu(G[(i + 3) % 4], G[i]); }); return o.every(function (p, i) { return p && Math.hypot(p[0] - q[i][0], p[1] - q[i][1]) < r * 3; }) ? o : q;
  },

  /* ---------------------------------------------------------- meluruskan */
  /** Lebar dibagi tinggi kertas yang sebenarnya. Kertas yang difoto dari samping tampak lebih pendek dari aslinya, jadi
      dihitung dari sudut pandang kameranya (cara Zhang dan He), dengan lensa kamera HP pada umumnya sebagai patokan. */
  rasio: function (q, W, H) {
    var m = [0, 1, 3, 2].map(function (i) { return [q[i][0] * W - W / 2, q[i][1] * H - H / 2, 1]; }), X = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, D = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    var u = D(X(m[1], m[3]), m[2]), v = D(X(m[2], m[3]), m[1]); if (!u || !v) return 0; var k2 = D(X(m[0], m[3]), m[2]) / u, k3 = D(X(m[0], m[3]), m[1]) / v, a = m[1].map(function (t, i) { return k2 * t - m[0][i]; }), b = m[2].map(function (t, i) { return k3 * t - m[0][i]; }), L = Math.max(W, H), f = .76 * L, f2 = -(a[0] * b[0] + a[1] * b[1]) / (a[2] * b[2]);
    if (Math.abs(a[2]) > .06 && Math.abs(b[2]) > .06 && f2 > .3 * L * L && f2 < 2 * L * L) f = Math.sqrt(f2); var n = function (t) { return Math.sqrt((t[0] * t[0] + t[1] * t[1]) / (f * f) + t[2] * t[2]); }; return n(a) / n(b);
  },
  /** Ukuran hasil (piksel) dari empat sudut. Yang perbandingannya mendekati kertas A4, F4, atau KTP dibulatkan ke sana. */
  ukuran: function (q, W, H, maks) {
    var j = function (a, b) { return Math.hypot((q[a][0] - q[b][0]) * W, (q[a][1] - q[b][1]) * H); }, w = Math.max(j(0, 1), j(3, 2)), h = Math.max(j(0, 3), j(1, 2)), r = this.penuh(q) ? 0 : this.rasio(q, W, H), z, p;
    if (r > .15 && r < 7) { p = r < 1 ? 1 / r : r; var d = 9, t = p; [1.4142, 1.5349, 1.5858, 1.2941].forEach(function (k, i) { var e = Math.abs(p / k - 1); if (e < (i ? .022 : .05) && e < d) { d = e; t = k; } }); r = r < 1 ? 1 / t : t; if (w / h > r) h = w / r; else w = h * r; }
    z = Math.min(1, maks / Math.max(w, h)); return { w: Math.max(8, Math.round(w * z)), h: Math.max(8, Math.round(h * z)) };
  },
  /** Titik pada foto untuk tiap titik hasil: X = (a x + b y + c) / (g x + h y + 1). */
  _peta: function (q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1], sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1, g = d ? (sx * dy2 - dx2 * sy) / d : 0, h = d ? (dx1 * sy - sx * dy1) / d : 0;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
  },
  luruskan: function (s, q, maks) {
    var W = this.lebar(s), H = this.tinggi(s); if (this.penuh(q)) return this.kecilkan(s, maks); var u = this.ukuran(q, W, H, maks), mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    q = q.map(function (p) { return [p[0] + (mx - p[0]) * .006, p[1] + (my - p[1]) * .006]; });          // masuk sedikit, supaya meja di pinggir kertas tidak ikut
    var b = this.kecilkan(s, Math.max(W, H) * Math.min(1, 1.25 * Math.max(u.w / Math.max(1, Math.hypot((q[1][0] - q[0][0]) * W, (q[1][1] - q[0][1]) * H)), u.h / Math.max(1, Math.hypot((q[3][0] - q[0][0]) * W, (q[3][1] - q[0][1]) * H))))), bw = b.width, bh = b.height;
    var A = new Uint32Array(b.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, bw, bh).data.buffer), c = this.kanvas(u.w, u.h), g = c.getContext('2d', { willReadFrequently: true }), D = g.createImageData(u.w, u.h), O = new Uint32Array(D.data.buffer), M = this._peta(q.map(function (p) { return [p[0] * bw, p[1] * bh]; })), x, y, i = 0;
    for (y = 0; y < u.h; y++) {
      var Y = (y + .5) / u.h, px = M[1] * Y + M[2], py = M[4] * Y + M[5], pz = M[7] * Y + 1;
      for (x = 0; x < u.w; x++, i++) {
        var X = (x + .5) / u.w, z = M[6] * X + pz, fx = (M[0] * X + px) / z - .5, fy = (M[3] * X + py) / z - .5; if (fx < 0) fx = 0; else if (fx > bw - 1.001) fx = bw - 1.001; if (fy < 0) fy = 0; else if (fy > bh - 1.001) fy = bh - 1.001;
        var ix = fx | 0, iy = fy | 0, tx = ((fx - ix) * 256) | 0, ty = ((fy - iy) * 256) | 0, k = iy * bw + ix, p = A[k], q1 = A[k + 1], r = A[k + bw], t = A[k + bw + 1], wa = (256 - tx) * (256 - ty) >> 8, wb = tx * (256 - ty) >> 8, wc = (256 - tx) * ty >> 8, wd = 256 - wa - wb - wc;
        O[i] = 0xff000000 | ((((p & 0xff00ff) * wa + (q1 & 0xff00ff) * wb + (r & 0xff00ff) * wc + (t & 0xff00ff) * wd) >>> 8) & 0xff00ff) | ((((p >>> 8 & 0xff) * wa + (q1 >>> 8 & 0xff) * wb + (r >>> 8 & 0xff) * wc + (t >>> 8 & 0xff) * wd) >>> 8) << 8);
      }
    }
    g.putImageData(D, 0, 0); b.width = b.height = 0; return c;
  },
  putar: function (c, n) { n = ((n % 4) + 4) % 4; if (!n) return c; var o = n % 2 ? this.kanvas(c.height, c.width) : this.kanvas(c.width, c.height), g = o.getContext('2d', { willReadFrequently: true }); g.translate(o.width / 2, o.height / 2); g.rotate(n * Math.PI / 2); g.drawImage(c, -c.width / 2, -c.height / 2); c.width = c.height = 0; return o; },

  /* ---------------------------------------------------------- membersihkan */
  SARING: [['cerah', 'Cerah'], ['asli', 'Asli'], ['abu', 'Abu-abu'], ['hitam', 'Hitam putih']],
  /** Warna kertas di tiap bagian (kisi kasar). Bagian yang gelap karena foto atau kop tidak ikut dianggap bayangan. */
  _latar: function (d, w, h) {
    var K = Math.max(12, Math.round(Math.max(w, h) / 36)), nx = Math.ceil(w / K) + 1, ny = Math.ceil(h / K) + 1, B = [0, 1, 2].map(function () { return new Float32Array(nx * ny); }), s = Math.max(1, K >> 3), i, j, k, x, y;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var H = [new Uint16Array(64), new Uint16Array(64), new Uint16Array(64)], n = 0, xa = Math.max(0, Math.min(w - s * 2, (i - .5) * K | 0)), xb = Math.min(w, xa + K), ya = Math.max(0, Math.min(h - s * 2, (j - .5) * K | 0)), yb = Math.min(h, ya + K); for (y = ya; y < yb; y += s) for (x = xa; x < xb; x += s) { k = (y * w + x) * 4; H[0][d[k] >> 2]++; H[1][d[k + 1] >> 2]++; H[2][d[k + 2] >> 2]++; n++; } for (k = 0; k < 3; k++) { var a = 0, v = 63; for (; v > 0; v--) { a += H[k][v]; if (a >= n * .14) break; } B[k][j * nx + i] = v * 4 + 2; } }
    var n2 = nx * ny, U = B.map(function (b) { return Array.prototype.slice.call(b).sort(function (a, c) { return a - c; })[Math.floor(b.length * .85)]; }), us = U[0] + U[1] + U[2], K2 = new Uint8Array(n2), ada = 0;
    /* bukan kertas: jauh lebih gelap, atau warnanya lain sendiri. Bayangan hanya menggelapkan, warnanya tetap sama. */
    for (k = 0; k < n2; k++) { var t = B[0][k] + B[1][k] + B[2][k], bd = Math.abs(B[0][k] / t - U[0] / us) + Math.abs(B[1][k] / t - U[1] / us) + Math.abs(B[2][k] / t - U[2] / us); K2[k] = t < us * .3 || (bd > .13 && t < us * .86) ? 0 : 1; ada += K2[k]; }
    if (!ada) K2.fill(1);
    return { nx: nx, ny: ny, K: K, B: B.map(function (b, k) {
      var o = new Float32Array(n2), p, r, S = K2, S2, v, s0, n0;
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { v = 0; for (y = Math.max(0, j - 1); y <= Math.min(ny - 1, j + 1); y++) for (x = Math.max(0, i - 1); x <= Math.min(nx - 1, i + 1); x++) if (S[y * nx + x] && b[y * nx + x] > v) v = b[y * nx + x]; o[j * nx + i] = S[j * nx + i] ? Math.max(v, 24) : 0; }
      for (var kosong = true, u = 0; kosong && u < nx + ny; u++) { kosong = false; p = o; o = Float32Array.from(p); S2 = Uint8Array.from(S); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { if (S[j * nx + i]) continue; s0 = n0 = 0; for (y = Math.max(0, j - 1); y <= Math.min(ny - 1, j + 1); y++) for (x = Math.max(0, i - 1); x <= Math.min(nx - 1, i + 1); x++) if (S[y * nx + x]) { s0 += p[y * nx + x]; n0++; } if (n0) { o[j * nx + i] = s0 / n0; S2[j * nx + i] = 1; } else kosong = true; } S = S2; }
      for (r = 0; r < 3; r++) { p = o; o = new Float32Array(n2); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { s0 = n0 = 0; for (y = Math.max(0, j - 1); y <= Math.min(ny - 1, j + 1); y++) for (x = Math.max(0, i - 1); x <= Math.min(nx - 1, i + 1); x++) { s0 += p[y * nx + x]; n0++; } o[j * nx + i] = s0 / n0; } } return o;
    }) };
  },
  /** jenis: cerah, asli, abu, hitam. terang: -100 sampai 100. Kanvasnya diubah langsung. */
  saring: function (c, jenis, terang) {
    terang = terang || 0; if (jenis === 'asli' && !terang) return c; var w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), D = g.getImageData(0, 0, w, h), d = D.data, i = 0, x, y, k, v, T = new Uint8ClampedArray(1024), gm = Math.pow(2, -terang / 80);
    if (jenis === 'asli') { for (v = 0; v < 256; v++) T[v] = Math.pow(v / 255, gm) * 255; for (i = 0; i < d.length; i += 4) { d[i] = T[d[i]]; d[i + 1] = T[d[i + 1]]; d[i + 2] = T[d[i + 2]]; } g.putImageData(D, 0, 0); return c; }
    var ht = jenis === 'hitam', lo = ht ? .5 : .16, hi = ht ? .8 : .9; for (v = 0; v < 1024; v++) { k = Math.max(0, Math.min(1, (v / 768 - lo) / (hi - lo))); if (ht) k = k * k * (3 - 2 * k); T[v] = Math.pow(k, gm) * 255; }
    var L = this._latar(d, w, h), nx = L.nx, R = new Float32Array(nx * 3), P, q, a, b, f;
    for (y = 0; y < h; y++) {
      q = Math.min(L.ny - 1.001, y / L.K); a = q | 0; f = q - a; for (k = 0; k < 3; k++) for (x = 0; x < nx; x++) R[k * nx + x] = 768 / (L.B[k][a * nx + x] * (1 - f) + L.B[k][Math.min(L.ny - 1, a + 1) * nx + x] * f);
      for (x = 0; x < w; x++, i += 4) {
        P = x / L.K; b = P | 0; f = P - b; var r1 = d[i] * (R[b] * (1 - f) + R[b + 1] * f), g1 = d[i + 1] * (R[nx + b] * (1 - f) + R[nx + b + 1] * f), b1 = d[i + 2] * (R[2 * nx + b] * (1 - f) + R[2 * nx + b + 1] * f);
        if (jenis === 'cerah') { var m = .3 * r1 + .59 * g1 + .11 * b1; r1 = m + (r1 - m) * 1.18; g1 = m + (g1 - m) * 1.18; b1 = m + (b1 - m) * 1.18; d[i] = T[r1 < 0 ? 0 : r1 > 1023 ? 1023 : r1 | 0]; d[i + 1] = T[g1 < 0 ? 0 : g1 > 1023 ? 1023 : g1 | 0]; d[i + 2] = T[b1 < 0 ? 0 : b1 > 1023 ? 1023 : b1 | 0]; }
        else { v = .3 * r1 + .59 * g1 + .11 * b1; d[i] = d[i + 1] = d[i + 2] = T[v > 1023 ? 1023 : v | 0]; }
      }
    }
    g.putImageData(D, 0, 0); return c;
  },
  /** Satu halaman jadi: dipotong menurut sudutnya, diputar, dibersihkan. */
  jadikan: function (foto, h, maks) { return this.saring(this.putar(this.luruskan(foto, h.q, maks), h.r), h.f, h.t); }
};
