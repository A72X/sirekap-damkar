/* ==========================================================================
   scan-olah.js — mata dan tangan menu Scan Dokumen. (v3.22, pencari tepi baru v3.23, edit halaman v3.24)
   Mencari tepi kertas di foto, meluruskan kertas yang miring, lalu membersihkan
   bayangannya. Semua dihitung di perangkat ini, fotonya tidak dikirim ke mana pun.
   Berkas ini juga berjalan sebagai pekerja latar (lihat baris terakhir), supaya
   gambar kamera tetap mulus saat tepi kertas sedang dihitung.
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
    var L = 2 * r + 1, satu = function (p, n, m, dk, dn) {          // n baris berisi m titik; dk = jarak antar titik, dn = jarak antar baris
      var o = new Uint8Array(p.length), a = new Uint8Array(m + 2 * r + L), b, c, i, k, s, v; for (i = 0; i < n; i++) {
        s = i * dn; for (k = 0; k < r; k++) a[k] = p[s]; for (k = 0; k < m; k++) a[k + r] = p[s + k * dk]; v = p[s + (m - 1) * dk]; for (k = m + r; k < a.length; k++) a[k] = v;
        for (b = 1; b * 2 <= L; b *= 2) for (k = 0; k < a.length - b; k++) { c = a[k + b]; if (besar ? c > a[k] : c < a[k]) a[k] = c; }          // lebar jendela berlipat dua tiap putaran
        for (k = 0; k < m; k++) { v = a[k]; c = a[k + L - b]; o[s + k * dk] = (besar ? c > v : c < v) ? c : v; }
      } return o; };
    return satu(satu(p, h, w, 1, w), w, h, w, 1);
  },
  _halus: function (p, w, h) { var o = new Uint8Array(p.length), q = new Uint8Array(p.length), x, y, i; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; o[i] = (p[x ? i - 1 : i] + 2 * p[i] + p[x < w - 1 ? i + 1 : i] + 2) >> 2; } for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; q[i] = (o[y ? i - w : i] + 2 * o[i] + o[y < h - 1 ? i + w : i] + 2) >> 2; } return q; },
  /** Peta tepi: tulisan di kertas dihapus dulu (hanya bagian terang yang disisakan), lalu dicari perubahan warna paling tajam.
      Bayangan tipis di pinggir kertas ikut hilang bersama tulisannya, jadi gambar yang tulisannya masih ada ikut dibaca dengan bobot lebih kecil. */
  _titik: function (c) { return c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); },
  _tepi: function (c, r) {
    var w = c.width, h = c.height, d = c.data, n = w * h, G = new Float32Array(n), A = new Float32Array(n), X = new Int16Array(n), Y = new Int16Array(n), W = [], i, k, x, y, p, z;
    for (k = 0; k < 4; k++) {
      p = new Uint8Array(n); z = k < 3 ? 1 : .49; for (i = 0; i < n; i++) p[i] = d[i * 4 + (k < 3 ? k : 1)]; if (k < 3) p = this._ambang(this._ambang(p, w, h, r, true), w, h, r, false); p = this._halus(p, w, h); if (k < 3) W.push(p);
      for (y = 1; y < h - 1; y++) for (x = 1, i = y * w + 1; x < w - 1; x++, i++) { var a = p[i + 1 + w] - p[i - 1 - w], b = p[i + 1 - w] - p[i - 1 + w], gx = a + b + 2 * (p[i + 1] - p[i - 1]), gy = a - b + 2 * (p[i + w] - p[i - w]), m = (gx * gx + gy * gy) * z; if (m > G[i]) { G[i] = m; X[i] = gx; Y[i] = gy; } }
    }
    for (i = 0; i < n; i++) if (G[i] > 25) { G[i] = Math.sqrt(G[i]); A[i] = Math.atan2(Y[i], X[i]); } else G[i] = 0; return { w: w, h: h, G: G, A: A, W: W };
  },
  _batas: function (T) { var h = new Uint32Array(512), i, n = 0, a = 0; for (i = 0; i < T.G.length; i++) { var v = Math.min(511, T.G[i] >> 2); if (v > 2) { h[v]++; n++; } } for (i = 511; i > 2; i--) { a += h[i]; if (a > T.G.length * .07) break; } return Math.max(24, Math.min(72, i * 4)); },
  /** Garis lurus terkuat (cara Hough). Tiap titik tepi hanya memilih garis yang searah dengannya, lalu garisnya dirapikan. */
  _garis: function (T, t) {
    var w = T.w, h = T.h, R = Math.ceil(Math.hypot(w, h)), N = 180, o = 2 * R + 1, V = new Float32Array(N * o), C = [], S = [], i, k, x, y, a, r, K = [], me = this; for (i = 0; i < N; i++) { C[i] = Math.cos(i * Math.PI / N); S[i] = Math.sin(i * Math.PI / N); K[i] = Math.round(S[i]) * w + Math.round(C[i]); }
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
      i = y * w + x; var g = T.G[i]; if (g < t * .5) continue; a = Math.round(T.A[i] * 180 / Math.PI); r = (a % 180 + 180) % 180; k = K[r]; if (T.G[i + k] > g || T.G[i - k] > g) continue;          // hanya puncak tepinya
      for (k = -4; k <= 4; k++) { r = ((a + k) % 180 + 180) % 180; V[r * o + Math.round(x * C[r] + y * S[r]) + R] += Math.min(1.4, g / t) * (1 - Math.abs(k) * .12); }
    }
    var out = [], mk = new Float32Array(N), mi = new Int32Array(N), puncak = function (a) { var bs = 0, bi = 0, j = a * o, u = j + o; for (; j < u; j++) if (V[j] > bs) { bs = V[j]; bi = j; } mk[a] = bs; mi[a] = bi; }; for (a = 0; a < N; a++) puncak(a);
    var J = function (tegak, maks) { for (var n = 0; n < maks; n++) { var ba = -1; for (a = 0; a < N; a++) if (tegak === (a < 45 || a >= 135) && (ba < 0 || mk[a] > mk[ba])) ba = a; if (mk[ba] < (tegak ? h : w) * .1) return; var br = mi[ba] % o; out.push(me._bukti(T, t, { c: C[ba], s: S[ba], r: br - R, tegak: tegak })); for (k = -6; k <= 6; k++) { var aa = ba + k, rr = br; if (aa < 0) { aa += N; rr = o - 1 - br; } else if (aa >= N) { aa -= N; rr = o - 1 - br; } for (r = Math.max(0, rr - 4); r <= Math.min(o - 1, rr + 4); r++) V[aa * o + r] = 0; puncak(aa); } } };
    J(true, 15); J(false, 15); return out;
  },
  /** Merapikan satu garis ke titik tepi di dekatnya, lalu mencatat di bagian mana saja garis itu benar-benar berupa tepi (l.P = jumlah berjalan). */
  _bukti: function (T, t, l) {
    var w = T.w, h = T.h, n = l.tegak ? h : w, u, k, P, z; if (l.tegak ? l.c < 0 : l.s < 0) { l.c = -l.c; l.s = -l.s; l.r = -l.r; }
    for (z = 0; z < 3; z++) {
      var sd = Math.atan2(l.s, l.c), m = l.tegak ? l.c : l.s, lb = z ? 2 : 3, sx = 0, sy = 0, sxx = 0, sxy = 0, sw = 0; P = new Float32Array(n + 1);
      for (u = 0; u < n; u++) {
        var v = l.tegak ? (l.r - l.s * u) / l.c : (l.r - l.c * u) / l.s, mk = 0, mv = 0; for (k = -lb; k <= lb; k++) { var q = Math.round(v + k), X = l.tegak ? q : u, Y = l.tegak ? u : q; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; var j = Y * w + X, g = T.G[j]; if (g <= mk || Math.abs(Math.sin(T.A[j] - sd)) > .34) continue; mk = g; mv = q; }
        var e = Math.min(1, mk / t); e = e < .3 ? 0 : e; P[u + 1] = P[u] + e; if (e) { sw += e; sx += e * u; sy += e * mv; sxx += e * u * u; sxy += e * u * mv; }
      }
      if (z === 2 || sw < 12) break; var D = sw * sxx - sx * sx; if (Math.abs(D) < 1e-6) break; var b = (sw * sxy - sx * sy) / D, a = (sy - b * sx) / sw, H = Math.hypot(1, b); if (Math.abs(b) > 1.2) break; if (l.tegak) { l.c = 1 / H; l.s = -b / H; } else { l.s = 1 / H; l.c = -b / H; } l.r = a / H;
    }
    l.P = P; return l;
  },
  _temu: function (p, q) { var d = p.c * q.s - q.c * p.s; return Math.abs(d) < 1e-6 ? null : [(p.r * q.s - q.r * p.s) / d, (p.c * q.r - q.c * p.r) / d]; },
  /** Seberapa banyak bagian garis l antara titik a dan b yang benar-benar berada di atas tepi (0 sampai 1). */
  _sokong: function (l, a, b) { if (l.b) return .42; var n = l.P.length - 1, i = l.tegak ? 1 : 0, x = Math.max(0, Math.min(n, Math.round(Math.min(a[i], b[i])) + 2)), y = Math.max(0, Math.min(n, Math.round(Math.max(a[i], b[i])) - 1)); return y - x < 6 ? 0 : (l.P[y] - l.P[x]) / (y - x); },
  /** Pemeriksaan kedua: bagian dalam pinggir kotak harus sewarna kertasnya, bagian luarnya harus lain. */
  _isi: function (T, q) {
    var w = T.w, h = T.h, L = T.W, cx = 0, cy = 0, i, k, n, me = this, M = this._peta(q), ti = function (u, v) { var z = M[6] * u + M[7] * v + 1, x = Math.round((M[0] * u + M[1] * v + M[2]) / z), y = Math.round((M[3] * u + M[4] * v + M[5]) / z); return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };
    var A = [[], [], []]; for (i = 1; i < 10; i++) for (k = 1; k < 12; k++) { n = ti(i / 10, k / 12); if (n >= 0) for (cx = 0; cx < 3; cx++) A[cx].push(L[cx][n]); } var W = A.map(function (a) { a.sort(function (x, y) { return x - y; }); return a[Math.floor(a.length * .7)] || 1; }), S = W[0] + W[1] + W[2];
    var mirip = function (j) { var r = L[0][j], g = L[1][j], b = L[2][j], s = r + g + b || 1, f = s / S; if (f > 1.35 || f < .5) return 0; var d = Math.abs(r / s - W[0] / S) + Math.abs(g / s - W[1] / S) + Math.abs(b / s - W[2] / S); return d < .045 ? 1 : d < .08 ? .5 : 0; };
    var dl = 0, lr = 0, nd = 0, nl = 0; for (i = 1; i < 20; i++) [[i / 20, -1], [i / 20, 2], [-1, i / 20], [2, i / 20]].forEach(function (p) { var f = function (x, d) { return x === -1 ? d : x === 2 ? 1 - d : x; }, a = ti(f(p[0], .035), f(p[1], .028)), b = ti(f(p[0], -.04), f(p[1], -.032)); if (a >= 0) { nd++; dl += mirip(a); } if (b >= 0) { nl++; lr += mirip(b); } });
    return { d: nd ? dl / nd : 0, l: nl > 8 ? lr / nl : .5 };
  },
  /** Kertas umumnya A4, F4, Letter, atau kartu. Bentuk lain tetap boleh, nilainya hanya sedikit lebih rendah. */
  _bentuk: function (q, w, h) { var r = this.rasio(q.map(function (p) { return [p[0] / w, p[1] / h]; }), w, h); if (!r) return .9; if (r < 1) r = 1 / r; return r > 1.24 && r < 1.7 ? 1 : r < 1.1 || r > 2 ? .84 : .9; },
  /** {q, skor} atau null bila kertasnya tidak ketemu. halus: sudutnya diperiksa lagi pada gambar yang lebih besar. */
  cari: function (s, halus) {
    var c = this.kecilkan(s, 256), h = this.hitung(this._titik(c)), w = c.width, t = c.height, Q; c.width = c.height = 0; if (!h) return null; Q = h.q;
    if (halus) { var bs = this.kecilkan(s, 960), z = bs.width / w; Q = this._perhalus(this._titik(bs), Q.map(function (p) { return [p[0] * z, p[1] * z]; }), z * 2.2).map(function (p) { return [p[0] / z, p[1] / z]; }); bs.width = bs.height = 0; }
    return { q: this._pecahan(Q, w, t), skor: h.skor };
  },
  _pecahan: function (q, w, h) { return q.map(function (p) { return [Math.max(0, Math.min(1, p[0] / w)), Math.max(0, Math.min(1, p[1] / h))]; }); },
  /** Bagian hitungannya saja, tanpa layar, jadi bisa dikerjakan pekerja latar. d: {width, height, data}. Hasilnya dalam piksel. */
  hitung: function (d) {
    var T = this._tepi(d, 3), t = this._batas(T), L = this._garis(T, t), w = T.w, h = T.h, V = L.filter(function (l) { return l.tegak; }), H = L.filter(function (l) { return !l.tegak; }), me = this, best = null, A = [], i, j, k, m, n;
    V.push({ c: 1, s: 0, r: 1, b: 1, tegak: true }, { c: 1, s: 0, r: w - 2, b: 1, tegak: true }); H.push({ c: 0, s: 1, r: 1, b: 1 }, { c: 0, s: 1, r: h - 2, b: 1 });
    var di = function (l) { return (l.r - l.s * h / 2) / l.c; }, ti = function (l) { return (l.r - l.c * w / 2) / l.s; }; V.sort(function (a, b) { return di(a) - di(b); }); H.sort(function (a, b) { return ti(a) - ti(b); }); var X = V.map(di), Y = H.map(ti), I = V.map(function (v) { return H.map(function (g) { return me._temu(v, g); }); });
    for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) {
      var l = V[i], r = V[j]; if (X[j] - X[i] < w * .2) continue;
      for (k = 0; k < H.length; k++) for (m = k + 1; m < H.length; m++) {
        var a = H[k], b = H[m]; if (Y[m] - Y[k] < h * .2) continue; var pg = (l.b || 0) + (r.b || 0) + (a.b || 0) + (b.b || 0); if (pg > 2) continue; var q = [I[i][k], I[j][k], I[j][m], I[i][m]];
        var S0 = me._sokong(l, q[3], q[0]), S1 = me._sokong(r, q[1], q[2]); if (S0 < .25 || S1 < .25) continue; var S2 = me._sokong(a, q[0], q[1]), S3 = me._sokong(b, q[2], q[3]), mn = Math.min(S0, S1, S2, S3), rt = (S0 + S1 + S2 + S3) / 4; if (rt < .45 || mn < .22) continue;
        if (q.some(function (p) { return !p || p[0] < -w * .04 || p[1] < -h * .04 || p[0] > w * 1.04 || p[1] > h * 1.04; }) || !me.cembung(q)) continue; var ls = me.luas(q) / (w * h); if (ls < .1) continue;
        A.push({ q: q, g: [i, j, k, m], m: mn, ls: ls, pg: pg, n: (rt * .6 + mn * .4) * Math.pow(ls, .3) * (1 - pg * .06) * me.siku(q) });
      }
    }
    A.sort(function (a, b) { return b.n - a.n; }); A.slice(0, 40).forEach(function (o) { var z = me._isi(T, o.q); o.skor = o.n * me._bentuk(o.q, w, h) * (.72 + .28 * z.d) * (1.06 - .34 * z.l); if (!best || o.skor > best.skor) best = o; });
    /* Kop berwarna selebar kertas tampak seperti batas kertas. Bila sisi kiri dan kanannya (atau atas dan bawahnya) berlanjut lurus sampai garis berikutnya, kertasnya memang sampai di sana. */
    for (n = 0; best && n < 3; n++) {
      var g = best.g, luas = null; A.forEach(function (o) {
        var e = o.g, d = [0, 1, 2, 3].filter(function (z) { return e[z] !== g[z]; }); if (d.length !== 1 || o.ls <= best.ls || o.ls > best.ls * 1.75) return; d = d[0]; if (d % 2 ? e[d] < g[d] : e[d] > g[d]) return; var z = d < 2, p = z ? H[g[2]] : V[g[0]], q2 = z ? H[g[3]] : V[g[1]], N = z ? V[e[d]] : H[e[d]], O = z ? V[g[d]] : H[g[d]];
        var u = me._sokong(p, me._temu(p, O), me._temu(p, N)), v = me._sokong(q2, me._temu(q2, O), me._temu(q2, N)), y = N.b ? .5 : me._sokong(N, me._temu(N, p), me._temu(N, q2)); if (Math.min(u, v) < (N.b ? .8 : .42) || u + v < 1.05 || y < .45) return; if (!luas || y * o.ls > luas.y * luas.o.ls) luas = { o: o, y: y };
      }); if (!luas) break; luas.o.skor = Math.max(best.skor, luas.o.n); best = luas.o;
    }
    return best && best.skor >= .47 ? { q: best.q, skor: best.skor } : null;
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

  /** Dua halaman berdampingan (buku terbuka, atau dua kertas yang ditempel): kotaknya dibelah di tengah menurut sudut pandang kameranya. */
  belah: function (q, W, H) {
    var M = this._peta(q), T = function (u, v) { var z = M[6] * u + M[7] * v + 1; return [(M[0] * u + M[1] * v + M[2]) / z, (M[3] * u + M[4] * v + M[5]) / z]; }, r = this.rasio(q, W, H) || 1;
    if (r >= 1) { var a = T(.5, 0), b = T(.5, 1); return [[q[0], a, b, q[3]], [a, q[1], q[2], b]]; } var k = T(0, .5), n = T(1, .5); return [[q[0], q[1], n, k], [k, n, q[2], q[3]]];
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
  /** Masuk sedikit ke dalam, supaya meja di pinggir kertas tidak ikut. */
  _susut: function (q) { var mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4; return q.map(function (p) { return [p[0] + (mx - p[0]) * .006, p[1] + (my - p[1]) * .006]; }); },
  /** Titik di foto asli (pecahan) ke titik di halaman yang sudah lurus (pecahan), dan sebaliknya. Coretan disimpan menurut foto aslinya, jadi tetap di tempatnya walau sudutnya diatur ulang. */
  petaHal: function (q) {
    var M = this._peta(this.penuh(q) ? this.PENUH() : this._susut(q)), a = M[0], b = M[1], c = M[2], d = M[3], e = M[4], f = M[5], g = M[6], h = M[7];
    var A = e - f * h, B = c * h - b, C = b * f - c * e, D = f * g - d, E = a - c * g, F = c * d - a * f, G = d * h - e * g, H = b * g - a * h, I = a * e - b * d;
    return { ke: function (p) { var z = G * p[0] + H * p[1] + I; return [(A * p[0] + B * p[1] + C) / z, (D * p[0] + E * p[1] + F) / z]; }, dari: function (p) { var z = g * p[0] + h * p[1] + 1; return [(a * p[0] + b * p[1] + c) / z, (d * p[0] + e * p[1] + f) / z]; } };
  },
  luruskan: function (s, q, maks) {
    var W = this.lebar(s), H = this.tinggi(s); if (this.penuh(q)) return this.kecilkan(s, maks); var u = this.ukuran(q, W, H, maks);
    q = this._susut(q);
    var b = this.kecilkan(s, Math.max(W, H) * Math.min(1, 1.25 * Math.max(u.w / Math.max(1, Math.hypot((q[1][0] - q[0][0]) * W, (q[1][1] - q[0][1]) * H)), u.h / Math.max(1, Math.hypot((q[3][0] - q[0][0]) * W, (q[3][1] - q[0][1]) * H))))), bw = b.width, bh = b.height, xs = q.map(function (p) { return p[0] * bw; }), ys = q.map(function (p) { return p[1] * bh; }), x0 = Math.max(0, Math.floor(Math.min.apply(0, xs)) - 2), y0 = Math.max(0, Math.floor(Math.min.apply(0, ys)) - 2);          // hanya bagian yang berisi kertas yang dibaca, supaya foto 12 MP tidak menghabiskan memori HP
    bw = Math.max(3, Math.min(bw, Math.ceil(Math.max.apply(0, xs)) + 3) - x0); bh = Math.max(3, Math.min(bh, Math.ceil(Math.max.apply(0, ys)) + 3) - y0);
    var A = new Uint32Array(b.getContext('2d', { willReadFrequently: true }).getImageData(x0, y0, bw, bh).data.buffer); b.width = b.height = 0; var c = this.kanvas(u.w, u.h), g = c.getContext('2d', { willReadFrequently: true }), D = g.createImageData(u.w, u.h), O = new Uint32Array(D.data.buffer), M = this._peta(q.map(function (p, i) { return [xs[i] - x0, ys[i] - y0]; })), x, y, i = 0;
    for (y = 0; y < u.h; y++) {
      var Y = (y + .5) / u.h, px = M[1] * Y + M[2], py = M[4] * Y + M[5], pz = M[7] * Y + 1;
      for (x = 0; x < u.w; x++, i++) {
        var X = (x + .5) / u.w, z = M[6] * X + pz, fx = (M[0] * X + px) / z - .5, fy = (M[3] * X + py) / z - .5; if (fx < 0) fx = 0; else if (fx > bw - 1.001) fx = bw - 1.001; if (fy < 0) fy = 0; else if (fy > bh - 1.001) fy = bh - 1.001;
        var ix = fx | 0, iy = fy | 0, tx = ((fx - ix) * 256) | 0, ty = ((fy - iy) * 256) | 0, k = iy * bw + ix, p = A[k], q1 = A[k + 1], r = A[k + bw], t = A[k + bw + 1], wa = (256 - tx) * (256 - ty) >> 8, wb = tx * (256 - ty) >> 8, wc = (256 - tx) * ty >> 8, wd = 256 - wa - wb - wc;
        O[i] = 0xff000000 | ((((p & 0xff00ff) * wa + (q1 & 0xff00ff) * wb + (r & 0xff00ff) * wc + (t & 0xff00ff) * wd) >>> 8) & 0xff00ff) | ((((p >>> 8 & 0xff) * wa + (q1 >>> 8 & 0xff) * wb + (r >>> 8 & 0xff) * wc + (t >>> 8 & 0xff) * wd) >>> 8) << 8);
      }
    }
    g.putImageData(D, 0, 0); return c;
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
  /** Mempertegas tepi huruf: selisih tiap titik dengan rata-rata sekitarnya (5 x 5) ditambahkan lagi. Bintik halus di bawah batas dibiarkan supaya kertasnya tetap bersih. */
  tajamkan: function (d, w, h, kuat) {
    var n = w * h, Y = new Uint8Array(n), B = [], i, x, y, k, r, a, b, e, f, g, t, v; for (i = 0, k = 0; i < n; i++, k += 4) Y[i] = (d[k] * 77 + d[k + 1] * 151 + d[k + 2] * 28) >> 8;
    var baris = function (y) { y = y < 0 ? 0 : y >= h ? h - 1 : y; var o = B.length > 5 ? B.pop() : new Uint16Array(w), p = y * w; for (var x = 0; x < w; x++) o[x] = Y[p + (x < 2 ? 0 : x - 2)] + Y[p + (x > w - 3 ? w - 1 : x + 2)] + 4 * (Y[p + (x < 1 ? 0 : x - 1)] + Y[p + (x > w - 2 ? w - 1 : x + 1)]) + 6 * Y[p + x]; return o; };
    a = baris(-2); b = baris(-1); e = baris(0); f = baris(1); g = baris(2);
    for (y = 0, i = 0, k = 0; y < h; y++) { for (x = 0; x < w; x++, i++, k += 4) { v = Y[i] - ((a[x] + g[x] + 4 * (b[x] + f[x]) + 6 * e[x]) >> 8); if (v > 4 || v < -4) { r = v > 0 ? v - 4 : v + 4; t = r * kuat; if (t > 70) t = 70; else if (t < -70) t = -70; d[k] += t; d[k + 1] += t; d[k + 2] += t; } } r = a; a = b; b = e; e = f; f = g; B.length = 0; g = baris(y + 3); }
  },
  /** jenis: cerah, asli, abu, hitam. terang dan kontras: -100 sampai 100. tajam: 0 sampai 100, bawaannya 50. Kanvasnya diubah langsung. */
  saring: function (c, jenis, terang, kontras, tajam) {
    terang = terang || 0; kontras = kontras || 0; tajam = tajam == null ? 1 : tajam / 50; if (jenis === 'asli' && !terang && !kontras && !tajam) return c;
    var ko = function (v) { return !kontras ? v : kontras > 0 ? Math.max(0, Math.min(1, .78 + (v - .78) * (1 + kontras / 80))) : 1 - (1 - v) * (1 + kontras / 160); };          // ditambah: tulisan yang samar menjadi gelap; dikurangi: hurufnya memudar. Kertasnya tetap putih
    var w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), D = g.getImageData(0, 0, w, h), d = D.data, i = 0, x, y, k, v, T = new Uint8ClampedArray(1024), gm = Math.pow(2, -terang / 80);
    if (jenis === 'asli') { if (terang || kontras) { for (v = 0; v < 256; v++) T[v] = ko(Math.pow(v / 255, gm)) * 255; for (i = 0; i < d.length; i += 4) { d[i] = T[d[i]]; d[i + 1] = T[d[i + 1]]; d[i + 2] = T[d[i + 2]]; } } if (tajam) this.tajamkan(d, w, h, .7 * tajam); g.putImageData(D, 0, 0); return c; }
    var ht = jenis === 'hitam', lo = ht ? .5 : .16, hi = ht ? .8 : .9; for (v = 0; v < 1024; v++) { k = Math.max(0, Math.min(1, (v / 768 - lo) / (hi - lo))); if (ht) k = k * k * (3 - 2 * k); T[v] = ko(Math.pow(k, gm)) * 255; }
    var L = this._latar(d, w, h), nx = L.nx, R = new Float32Array(nx * 3), P, q, a, b, f;
    for (y = 0; y < h; y++) {
      q = Math.min(L.ny - 1.001, y / L.K); a = q | 0; f = q - a; for (k = 0; k < 3; k++) for (x = 0; x < nx; x++) R[k * nx + x] = 768 / (L.B[k][a * nx + x] * (1 - f) + L.B[k][Math.min(L.ny - 1, a + 1) * nx + x] * f);
      for (x = 0; x < w; x++, i += 4) {
        P = x / L.K; b = P | 0; f = P - b; var r1 = d[i] * (R[b] * (1 - f) + R[b + 1] * f), g1 = d[i + 1] * (R[nx + b] * (1 - f) + R[nx + b + 1] * f), b1 = d[i + 2] * (R[2 * nx + b] * (1 - f) + R[2 * nx + b + 1] * f);
        if (jenis === 'cerah') { var m = .3 * r1 + .59 * g1 + .11 * b1; r1 = m + (r1 - m) * 1.18; g1 = m + (g1 - m) * 1.18; b1 = m + (b1 - m) * 1.18; d[i] = T[r1 < 0 ? 0 : r1 > 1023 ? 1023 : r1 | 0]; d[i + 1] = T[g1 < 0 ? 0 : g1 > 1023 ? 1023 : g1 | 0]; d[i + 2] = T[b1 < 0 ? 0 : b1 > 1023 ? 1023 : b1 | 0]; }
        else { v = .3 * r1 + .59 * g1 + .11 * b1; d[i] = d[i + 1] = d[i + 2] = T[v > 1023 ? 1023 : v | 0]; }
      }
    }
    if (!ht && tajam) this.tajamkan(d, w, h, .9 * tajam); g.putImageData(D, 0, 0); return c;
  },

  /* ---------------------------------------------------------- edit halaman (v3.24)
     h.k  = potongan [kiri, atas, kanan, bawah], pecahan halaman sesudah diputar.   h.m = kemiringan yang dikoreksi (derajat).
     h.kt = kontras, h.tj = ketajaman.                                              h.rp = lebar pinggir yang dibersihkan (pecahan sisi terpanjang).
     h.tb = coretan: {j:'n', u: tebal, p:[titik]} noda yang dihapus, {j:'t', w: 0 hitam | 1 warna kertas, p:[4 titik]} bagian yang ditutup. Titiknya pecahan foto asli. */
  /** Potongan ikut berputar n kali 90 derajat ke kanan. */
  putarK: function (k, n) { if (!k) return k; k = k.slice(); for (n = ((n % 4) + 4) % 4; n > 0; n--) k = [1 - k[3], k[0], 1 - k[1], k[2]]; return k; },
  /** Warna kertas di tiap bagian, tanpa menghitung bagian yang akan ditambal (m: titik topeng). Mengembalikan kanvas kecil, satu titik per petak. */
  _kertas: function (d, w, h, m, K) {
    var nx = Math.ceil(w / K), ny = Math.ceil(h / K), n = nx * ny, B = new Float32Array(n * 3), S = new Uint8Array(n), Y = new Float32Array(n), i, j, k, x, y, v, a, c = this.kanvas(nx, ny), g = c.getContext('2d'), D = g.createImageData(nx, ny);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var H = [new Uint16Array(256), new Uint16Array(256), new Uint16Array(256)], ada = 0, xb = Math.min(w, (i + 1) * K), yb = Math.min(h, (j + 1) * K), e = j * nx + i; for (y = j * K; y < yb; y++) for (x = i * K; x < xb; x++) { k = (y * w + x) * 4; if (m && m[k + 3] > 20) continue; H[0][d[k]]++; H[1][d[k + 1]]++; H[2][d[k + 2]]++; ada++; }
      if (ada < K * K * .2) continue; for (k = 0; k < 3; k++) { a = 0; for (v = 255; v > 0; v--) { a += H[k][v]; if (a >= ada * .4) break; } B[e * 3 + k] = v; } S[e] = 1; Y[e] = B[e * 3] + B[e * 3 + 1] + B[e * 3 + 2];
    }
    var U = Array.prototype.filter.call(Y, function (z, i) { return S[i]; }).sort(function (a, b) { return a - b; }), u = U.length ? U[Math.floor(U.length * .75)] : 765, sisa = 0; for (i = 0; i < n; i++) { if (S[i] && Y[i] < u * .72) S[i] = 0; sisa += S[i]; }
    if (!sisa) { B.fill(255); S.fill(1); }
    for (var kosong = true, z = 0; kosong && z < nx + ny; z++) { kosong = false; var S2 = Uint8Array.from(S); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { if (S[j * nx + i]) continue; var s0 = [0, 0, 0], n0 = 0; for (y = Math.max(0, j - 1); y <= Math.min(ny - 1, j + 1); y++) for (x = Math.max(0, i - 1); x <= Math.min(nx - 1, i + 1); x++) { a = y * nx + x; if (S[a]) { s0[0] += B[a * 3]; s0[1] += B[a * 3 + 1]; s0[2] += B[a * 3 + 2]; n0++; } } if (n0) { a = j * nx + i; for (k = 0; k < 3; k++) B[a * 3 + k] = s0[k] / n0; S2[a] = 1; } else kosong = true; } S = S2; }
    for (i = 0; i < n; i++) { for (k = 0; k < 3; k++) D.data[i * 4 + k] = B[i * 3 + k] > 249 ? 255 : B[i * 3 + k]; D.data[i * 4 + 3] = 255; } g.putImageData(D, 0, 0); return c;
  },
  /** Jalur satu coretan pada kanvas selebar w dan setinggi t. */
  _coret: function (g, b, P, w, t) { var a = b.p.map(function (p) { p = P.ke(p); return [p[0] * w, p[1] * t]; }); g.beginPath(); a.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (b.j === 't') { g.closePath(); g.fill(); } else { if (a.length === 1) g.lineTo(a[0][0] + .01, a[0][1]); g.lineCap = g.lineJoin = 'round'; g.lineWidth = b.u * Math.max(w, t); g.stroke(); } return a; },
  _pinggir: function (g, rp, w, t) { var z = Math.round(rp * Math.max(w, t)); g.beginPath(); g.rect(0, 0, w, t); g.rect(z, z, w - 2 * z, t - 2 * z); g.fill('evenodd'); },
  /** Noda dan pinggir diganti warna kertas di sekitarnya, lalu bagian rahasia ditutup rapat. */
  tambal: function (c, h) {
    var a = h.tb || [], rp = h.rp || 0; if (!a.length && !rp) return c; var s = this, w = c.width, t = c.height, g = c.getContext('2d', { willReadFrequently: true }), P = s.petaHal(h.q), halus = a.filter(function (b) { return b.j === 'n' || b.w; });
    if (halus.length || rp) {
      var k = s.kecilkan(c, 640), z = k.width / w, m = s.kanvas(k.width, k.height), mg = m.getContext('2d', { willReadFrequently: true }), K = Math.max(8, Math.round(Math.max(k.width, k.height) / 48)); halus.forEach(function (b) { s._coret(mg, b.j === 'n' ? { j: 'n', p: b.p, u: b.u + .008 } : b, P, m.width, m.height); if (b.w) { mg.lineWidth = 5; mg.stroke(); } }); if (rp) s._pinggir(mg, rp, m.width, m.height);
      var N = s._kertas(s._titik(k).data, k.width, k.height, s._titik(m).data, K), kena = function (g, x, y, u) { g.imageSmoothingEnabled = true; g.drawImage(N, -x * u, -y * u, N.width * K / z * u, N.height * K / z * u); }; k.width = k.height = m.width = m.height = 0;
      if (rp) { g.save(); var r = Math.round(rp * Math.max(w, t)); g.beginPath(); g.rect(0, 0, w, t); g.rect(r, r, w - 2 * r, t - 2 * r); g.clip('evenodd'); kena(g, 0, 0, 1); g.restore(); }
      halus.forEach(function (b) {
        var q = b.p.map(P.ke), e = b.j === 'n' ? b.u * Math.max(w, t) / 2 + 2 : 1, xs = q.map(function (p) { return p[0] * w; }), ys = q.map(function (p) { return p[1] * t; }), x0 = Math.max(0, Math.floor(Math.min.apply(0, xs) - e)), y0 = Math.max(0, Math.floor(Math.min.apply(0, ys) - e)), x1 = Math.min(w, Math.ceil(Math.max.apply(0, xs) + e)), y1 = Math.min(t, Math.ceil(Math.max.apply(0, ys) + e)); if (x1 <= x0 || y1 <= y0) return;
        var u = Math.min(1, Math.sqrt(4e6 / ((x1 - x0) * (y1 - y0)))), l = s.kanvas((x1 - x0) * u, (y1 - y0) * u), lg = l.getContext('2d'); lg.save(); lg.scale(u, u); lg.translate(-x0, -y0); s._coret(lg, b, P, w, t); lg.restore(); lg.globalCompositeOperation = 'source-in'; kena(lg, x0, y0, u); g.drawImage(l, x0, y0, x1 - x0, y1 - y0); l.width = l.height = 0;
      }); N.width = N.height = 0;
    }
    g.fillStyle = '#000'; a.forEach(function (b) { if (b.j === 't' && !b.w) s._coret(g, b, P, w, t); }); return c;
  },
  /** Warna kertas secara umum, untuk mengisi pojok yang kosong setelah halamannya diluruskan. */
  _warna: function (c) { var k = this.kecilkan(c, 80), d = this._titik(k).data, a = [], i; for (i = 0; i < d.length; i += 4) a.push([d[i] + d[i + 1] + d[i + 2], i]); a.sort(function (x, y) { return x[0] - y[0]; }); i = a[Math.floor(a.length * .7)][1]; k.width = k.height = 0; return Math.min(d[i], d[i + 1], d[i + 2]) > 246 ? '#fff' : 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')'; },
  /** Memutar, meluruskan, dan memotong. Tanpa kemiringan, titik gambarnya tidak berubah sama sekali. */
  bingkai: function (c, h) {
    var r = h.r || 0, m = h.m || 0, k = h.k; if (!m && !k) return this.putar(c, r); var W = r % 2 ? c.height : c.width, H = r % 2 ? c.width : c.height; k = k || [0, 0, 1, 1]; var x = Math.round(k[0] * W), y = Math.round(k[1] * H), o = this.kanvas(Math.max(8, Math.round(k[2] * W) - x), Math.max(8, Math.round(k[3] * H) - y)), g = o.getContext('2d', { willReadFrequently: true });
    if (m) { g.fillStyle = this._warna(c); g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; } g.translate(W / 2 - x, H / 2 - y); g.rotate((r * 90 + m) * Math.PI / 180); g.drawImage(c, -c.width / 2, -c.height / 2); c.width = c.height = 0; return o;
  },
  /** Satu halaman jadi: dipotong menurut sudutnya, dibersihkan, ditambal, diputar, lalu dipotong. Potongannya tetap setajam mungkin. */
  jadikan: function (foto, h, maks) {
    var k = h.k, z = k ? Math.min(Math.max(4400, maks), maks / Math.max(k[2] - k[0], k[3] - k[1])) : maks; if (!k && !h.m && !h.rp && !(h.tb && h.tb.length)) return this.saring(this.putar(this.luruskan(foto, h.q, maks), h.r), h.f, h.t, h.kt, h.tj);
    return this.bingkai(this.tambal(this.saring(this.luruskan(foto, h.q, z), h.f, h.t, h.kt, h.tj), h), h);
  }
};
/* Sebagai pekerja latar: menerima titik gambar kamera, membalas sudut kertasnya. */
if (typeof document === 'undefined' && typeof self !== 'undefined') self.onmessage = function (e) { var d = e.data, h = null; try { h = ScanOlah.hitung({ width: d.w, height: d.h, data: new Uint8ClampedArray(d.b) }); } catch (x) { } self.postMessage(h ? { q: ScanOlah._pecahan(h.q, d.w, d.h), skor: h.skor } : null); };
