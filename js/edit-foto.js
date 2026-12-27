/* ==========================================================================
   edit-foto.js — putar, luruskan, potong, cerahkan, samarkan, dan beri tanda pada foto laporan.
   Dimuat saat pertama dibuka dari Live Preview. Semua diolah di perangkat ini dari foto ASLI, jadi mutunya tidak turun walau
   diedit berkali-kali dan kotak samar bisa dilepas lagi. Yang disimpan ke server: gambar jadinya dan pengaturannya.
   E = {q: putaran 90° (0-3), m: kemiringan (derajat), k: [kiri, atas, kanan, bawah] potongan, s: [{x, y, w, h, a}] kotak samar,
        c: [terang, kontras] masing-masing -100 sampai 100,
        t: tanda. Panah {j:'p', x, y, u, v}, lingkaran {j:'l', x, y, w, h, a}, tulisan {j:'t', x, y, h, a, t}; n = nomor warna}   (c dan t sejak v3.17)
   k = pecahan bingkai (foto sesudah diputar). s = pecahan foto asli (w dan h per LEBAR foto), a = sudut kotak (radian): kotaknya
   menempel pada wajahnya, jadi tidak bergeser bila fotonya diputar atau dipotong sesudahnya.
   ========================================================================== */
'use strict';
var EditFoto = {
  SISI: 1600, SUDUT: 20, BLOK: 6, PEG: 26, TANDA: 20, WARNA: [['#E11D2E', '#fff', 'Merah'], ['#FFD21F', '#241700', 'Kuning'], ['#FFFFFF', '#141c27', 'Putih'], ['#1557D6', '#fff', 'Biru']],
  awal: function () { return { q: 0, m: 0, k: [0, 0, 1, 1], s: [], c: [0, 0], t: [] }; },
  urai: function (t) {
    var d = this.awal(), o, n = function (v, a, b, c) { v = Number(v); return isFinite(v) ? Math.min(b, Math.max(a, v)) : c; }; try { o = JSON.parse(t || '{}') || {}; } catch (e) { return d; }
    d.q = ((Math.round(n(o.q, -8, 8, 0)) % 4) + 4) % 4; d.m = n(o.m, -this.SUDUT, this.SUDUT, 0); if (Array.isArray(o.k) && o.k.length === 4) { var k = o.k.map(function (v, i) { return n(v, 0, 1, i > 1 ? 1 : 0); }); if (k[2] - k[0] > .02 && k[3] - k[1] > .02) d.k = k; }
    d.s = (Array.isArray(o.s) ? o.s : []).slice(0, 60).map(function (b) { b = b || {}; return { x: n(b.x, -1, 2, .5), y: n(b.y, -1, 2, .5), w: n(b.w, .002, 3, .1), h: n(b.h, .002, 3, .1), a: n(b.a, -10, 10, 0) }; });
    if (Array.isArray(o.c)) d.c = [Math.round(n(o.c[0], -100, 100, 0)), Math.round(n(o.c[1], -100, 100, 0))];
    d.t = (Array.isArray(o.t) ? o.t : []).slice(0, this.TANDA).map(function (b) { b = b || {}; var r = { j: /^[plt]$/.test(b.j) ? b.j : 'l', x: n(b.x, -1, 2, .5), y: n(b.y, -1, 2, .5), n: Math.round(n(b.n, 0, 3, 0)) }; if (r.j === 'p') { r.u = n(b.u, -1, 2, .6); r.v = n(b.v, -1, 2, .6); } else { r.h = n(b.h, .004, 3, .06); r.a = n(b.a, -10, 10, 0); if (r.j === 'l') r.w = n(b.w, .004, 3, .1); else r.t = String(b.t || '').slice(0, 40); } return r; }).filter(function (b) { return b.j !== 't' || b.t; }); return d;
  },
  tulis: function (E) { var r = function (v) { return Math.round(v * 1e5) / 1e5; }; return JSON.stringify({ q: E.q, m: r(E.m), k: E.k.map(r), s: E.s.map(function (b) { return { x: r(b.x), y: r(b.y), w: r(b.w), h: r(b.h), a: r(b.a) }; }), c: E.c[0] || E.c[1] ? E.c : undefined, t: E.t.length ? E.t.map(function (b) { var o = {}; Object.keys(b).forEach(function (k) { o[k] = typeof b[k] === 'number' ? r(b[k]) : b[k]; }); return o; }) : undefined }); },
  polos: function (E) { return !E.q && Math.abs(E.m) < .01 && !E.s.length && !E.t.length && !E.c[0] && !E.c[1] && E.k[0] < .002 && E.k[1] < .002 && E.k[2] > .998 && E.k[3] > .998; },
  /** Ukuran bingkai dalam piksel foto asli. Foto yang diluruskan sedikit membesar sehingga tidak ada pojok kosong. */
  bingkai: function (E, W, H) { var g = E.q % 2, w = g ? H : W, h = g ? W : H, m = Math.abs(E.m) * Math.PI / 180, z = 1 / (Math.cos(m) + Math.sin(m) * Math.max(w / h, h / w)); return { w: w * z, h: h * z, a: (E.q * 90 + E.m) * Math.PI / 180 }; },
  /** Isi kotak samar: diratakan menjadi paling banyak 6 titik warna. Rinciannya benar-benar hilang, bukan sekadar ditutupi. */
  samar: function (foto, b) {
    var W = foto.width, H = foto.height, w = b.w * W, h = b.h * W, p = Math.max(w, h), nx = Math.max(2, Math.round(w / p * this.BLOK)), ny = Math.max(2, Math.round(h / p * this.BLOK)), c = document.createElement('canvas'), g, i; c.width = nx * 16; c.height = ny * 16; g = c.getContext('2d'); g.fillStyle = '#8a93a8'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high'; g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2); g.rotate(-b.a); g.translate(-b.x * W, -b.y * H); g.drawImage(foto, 0, 0);
    for (i = 0; i < 4; i++) { var d = document.createElement('canvas'), q; d.width = c.width / 2; d.height = c.height / 2; q = d.getContext('2d'); q.drawImage(c, 0, 0, d.width, d.height); c = d; } return c;
  },
  /** Foto dengan cahaya yang sudah diatur. Bagian gelap diangkat lebih banyak daripada yang sudah terang, jadi langit tidak menjadi putih polos. ringan = versi kecil selagi penggeser ditarik. */
  cahaya: function (foto, c, ringan) {
    if (!c[0] && !c[1]) return foto; var k = c.join() + (ringan ? 'r' : ''), m = foto._c = foto._c || {}; if (m.k === k) return m.v; var b = foto, i, d, p, L = new Uint8ClampedArray(256), g = Math.pow(2, -c[0] / 62), t = 1 + c[1] / (c[1] < 0 ? 160 : 110);
    if (ringan && Math.max(foto.width, foto.height) > 900) b = m.r = m.r || Gambar.kanvas(foto, 900); for (i = 0; i < 256; i++) L[i] = (.5 + (Math.pow(i / 255, g) - .5) * t) * 255;
    var v = m.v && m.v !== foto && m.v.width === b.width ? m.v : document.createElement('canvas'), q; v.width = b.width; v.height = b.height; q = v.getContext('2d', { willReadFrequently: true }); q.drawImage(b, 0, 0); d = q.getImageData(0, 0, v.width, v.height); p = d.data; for (i = 0; i < p.length; i += 4) { p[i] = L[p[i]]; p[i + 1] = L[p[i + 1]]; p[i + 2] = L[p[i + 2]]; } q.putImageData(d, 0, 0); m.k = k; m.v = v; return v;
  },
  /** Cerahkan sekali ketuk: [terang, kontras] dihitung dari sebaran terang fotonya. */
  otomatis: function (foto) {
    var c = Gambar.kanvas(foto, 160), p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, h = [], n = p.length / 4, i, a = 0, lo = -1, hi = 255, sum = 0; for (i = 0; i < 256; i++) h[i] = 0; for (i = 0; i < p.length; i += 4) { var y = Math.round(.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]); h[y]++; sum += y; }
    var rata = sum / n / 255; for (i = 0; i < 256; i++) { a += h[i]; if (lo < 0 && a > n * .02) lo = i; if (a >= n * .98) { hi = i; break; } } rata = Math.max(.03, Math.min(.95, rata)); var g = Math.log(.47) / Math.log(rata), t = Math.round(-62 * Math.log(g) / Math.LN2), r = Math.pow(hi / 255, g) - Math.pow(Math.max(0, lo) / 255, g), k = Math.round((.88 / Math.max(.35, r) - 1) * 110);
    return [Math.max(-35, Math.min(85, t)), Math.max(0, Math.min(45, k))];
  },
  HURUF: '700 100px Poppins,system-ui,sans-serif',
  /** Lebar tulisan dibagi tinggi labelnya. */
  lebarTeks: function (t) { var g = this._g = this._g || document.createElement('canvas').getContext('2d'); g.font = this.HURUF; return g.measureText(t).width / 100 * .62 + .6; },
  /** Bentuk kotak (pusat, ukuran, sudut) sebuah lingkaran atau tulisan; ukurannya per lebar foto seperti kotak samar. */
  kotakTanda: function (b) { return b.j === 't' ? { x: b.x, y: b.y, w: b.h * this.lebarTeks(b.t), h: b.h, a: b.a } : b; },
  tanda: function (g, b, W, H) {
    var w = this.WARNA[b.n] || this.WARNA[0], z = Math.max(W, H) * .0085; g.save(); g.lineCap = g.lineJoin = 'round';
    if (b.j === 'p') { var x = b.x * W, y = b.y * H, u = b.u * W, v = b.v * H, a = Math.atan2(v - y, u - x), p = Math.hypot(u - x, v - y), k = Math.min(p * .6, z * 4.6), bx = u - Math.cos(a) * k * .8, by = v - Math.sin(a) * k * .8, jalur = function () { g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke(); g.beginPath(); g.moveTo(u, v); g.lineTo(u - Math.cos(a - .5) * k, v - Math.sin(a - .5) * k); g.lineTo(u - Math.cos(a + .5) * k, v - Math.sin(a + .5) * k); g.closePath(); g.stroke(); g.fill(); }; g.strokeStyle = g.fillStyle = 'rgba(0,0,0,.42)'; g.lineWidth = z * 1.75; jalur(); g.strokeStyle = g.fillStyle = w[0]; g.lineWidth = z; jalur(); }
    else { var q = this.kotakTanda(b), l = q.w * W, t = q.h * W; g.translate(q.x * W, q.y * H); g.rotate(q.a); if (b.j === 'l') { g.beginPath(); g.ellipse(0, 0, l / 2, t / 2, 0, 0, 7); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = z * 1.75; g.stroke(); g.strokeStyle = w[0]; g.lineWidth = z; g.stroke(); } else { var r = t * .22; g.beginPath(); g.moveTo(-l / 2 + r, -t / 2); g.arcTo(l / 2, -t / 2, l / 2, t / 2, r); g.arcTo(l / 2, t / 2, -l / 2, t / 2, r); g.arcTo(-l / 2, t / 2, -l / 2, -t / 2, r); g.arcTo(-l / 2, -t / 2, l / 2, -t / 2, r); g.closePath(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = t * .12; g.fillStyle = w[0]; g.fill(); g.shadowColor = 'transparent'; g.scale(t / 100, t / 100); g.font = this.HURUF.replace('100px', '62px'); g.fillStyle = w[1]; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(b.t, 0, 22); } }
    g.restore();
  },
  /** Gambar foto beserta kotak samarnya. Titik bingkai (x, y) jatuh di (ox + x*S, oy + y*S). */
  gambar: function (g, foto, E, S, ox, oy, T, ringan) {
    var W = foto.width, H = foto.height, fc = this.cahaya(foto, E.c, ringan), F = this.bingkai(E, W, H), s = this; g.save(); g.transform(S, 0, 0, S, ox, oy); g.translate(F.w / 2, F.h / 2); g.rotate(F.a); g.translate(-W / 2, -H / 2); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(fc, 0, 0, W, H);
    E.s.forEach(function (b) { var kk = [b.x, b.y, b.w, b.h, b.a, E.c].join(), t = T && T[kk] || s.samar(fc, b); if (T) T[kk] = t; g.save(); g.translate(b.x * W, b.y * H); g.rotate(b.a); g.drawImage(t, -b.w * W / 2, -b.h * W / 2, b.w * W, b.h * W); g.restore(); }); E.t.forEach(function (b) { s.tanda(g, b, W, H); }); g.restore();
  },
  /** {data, kecil, r: lebar/tinggi} */
  hasil: function (foto, E) {
    var F = this.bingkai(E, foto.width, foto.height), w = (E.k[2] - E.k[0]) * F.w, h = (E.k[3] - E.k[1]) * F.h, S = Math.min(1, this.SISI / Math.max(w, h)), c = document.createElement('canvas'), g, q = .88, d; c.width = Math.max(1, Math.round(w * S)); c.height = Math.max(1, Math.round(h * S)); g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    this.gambar(g, foto, E, S, -E.k[0] * F.w * S, -E.k[1] * F.h * S); d = c.toDataURL('image/jpeg', q); while (d.length * .75 > 7e5 && q > .6) { q -= .08; d = c.toDataURL('image/jpeg', q); }
    return { data: d, kecil: Gambar.versiKecil(c), r: c.width / c.height };
  },

  /** o: {src, ubah, diedit, judul, simpan({data, kecil, r, ubah}) -> Promise, kembali() -> Promise} */
  buka: function (o) {
    var s = this, el = document.createElement('div'), foto = null, E = s.urai(o.ubah), mula = s.tulis(E), jejak = [], alat = 'putar', pil = -1, Z = { s: 1, x: 0, y: 0 }, T = {}, jari = {}, g = null, cubit = null, kisi = false, tunda = 0, sebelum = document.activeElement;
    var ALAT = [['putar', 'putar_kanan', 'Putar'], ['potong', 'potong', 'Potong'], ['cahaya', 'cerah', 'Cahaya'], ['samar', 'samar', 'Samarkan'], ['tanda', 'panah', 'Tanda']], jt = 'p', wt = 0, seret = false;
    el.className = 'edf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.judul || 'Edit foto');
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-e="tutup" aria-label="Tutup tanpa menyimpan">' + ik('close') + '</button><h2>' + esc(o.judul || 'Edit foto') + '</h2><button type="button" class="tbl-ik" data-e="urung" aria-label="Urungkan" disabled>' + ik('urung') + '</button><button type="button" class="btn hijau kecil" data-e="simpan" disabled>' + ik('check') + 'Simpan</button></header>'
      + '<div class="edf-m"><canvas aria-label="Foto yang sedang diedit"></canvas><span class="edf-z"><button type="button" class="tbl-ik" data-e="z-" aria-label="Perkecil tampilan">' + ik('minus') + '</button><button type="button" class="tbl-ik" data-e="z+" aria-label="Perbesar tampilan">' + ik('add') + '</button></span><p class="edf-t" role="status">Memuat foto…</p></div>'
      + '<div class="edf-b"><div class="edf-a"></div><nav role="group" aria-label="Alat edit">' + ALAT.map(function (a) { return '<button type="button" data-e="alat" data-n="' + a[0] + '">' + ik(a[1]) + '<span>' + a[2] + '</span></button>'; }).join('') + '</nav></div>';
    document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('ada-lembar');
    var cv = $('canvas', el), cx = cv.getContext('2d'), pesan = $('.edf-t', el), dpr = Math.min(2, window.devicePixelRatio || 1), cw = 0, ch = 0;

    /* ---------- hitungan letak ---------- */
    var F = function () { return s.bingkai(E, foto.width, foto.height); },
      tampak = function (f) { return alat === 'potong' ? [0, 0, f.w, f.h] : [E.k[0] * f.w, E.k[1] * f.h, E.k[2] * f.w, E.k[3] * f.h]; },
      letak = function () { var f = F(), v = tampak(f), p = alat === 'potong' ? 26 : 14, S = Math.min((cw - p * 2) / (v[2] - v[0]), (ch - p * 2) / (v[3] - v[1])) * Z.s, mx = Math.max(0, ((v[2] - v[0]) * S - (cw - p * 2)) / 2), my = Math.max(0, ((v[3] - v[1]) * S - (ch - p * 2)) / 2); Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y)); return { f: f, v: v, S: S, ox: cw / 2 + Z.x - (v[0] + v[2]) / 2 * S, oy: ch / 2 + Z.y - (v[1] + v[3]) / 2 * S }; },
      /* titik foto asli (piksel) <-> titik layar */
      keLayar = function (L, x, y) { var c = Math.cos(L.f.a), d = Math.sin(L.f.a), u = x - foto.width / 2, w = y - foto.height / 2; return [L.ox + (u * c - w * d + L.f.w / 2) * L.S, L.oy + (u * d + w * c + L.f.h / 2) * L.S]; },
      keFoto = function (L, x, y) { var c = Math.cos(L.f.a), d = Math.sin(L.f.a), u = (x - L.ox) / L.S - L.f.w / 2, w = (y - L.oy) / L.S - L.f.h / 2; return [u * c + w * d + foto.width / 2, -u * d + w * c + foto.height / 2]; },
      /* pojok kotak samar di layar: kiri atas, kanan atas, kanan bawah, kiri bawah */
      pojok = function (L, b) { var W = foto.width, c = Math.cos(b.a), d = Math.sin(b.a), w = b.w * W / 2, h = b.h * W / 2; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(function (p) { return keLayar(L, b.x * W + p[0] * c - p[1] * d, b.y * foto.height + p[0] * d + p[1] * c); }); };

    var titik = function (q) { cx.beginPath(); cx.arc(q[0], q[1], 7, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#0A00B4'; cx.lineWidth = 2.5; cx.stroke(); };
    var lukis = function () {
      tunda = 0; if (!foto || !el.isConnected) return; var L = letak(), v = L.v; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cw, ch); var x0 = L.ox + v[0] * L.S, y0 = L.oy + v[1] * L.S, x1 = L.ox + v[2] * L.S, y1 = L.oy + v[3] * L.S;
      cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip(); s.gambar(cx, foto, E, L.S, L.ox, L.oy, T, seret); cx.restore();
      if (alat === 'putar' && kisi) { cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 1; cx.beginPath(); for (var i = 1; i < 6; i++) { var gx = x0 + (x1 - x0) * i / 6, gy = y0 + (y1 - y0) * i / 6; cx.moveTo(gx, y0); cx.lineTo(gx, y1); cx.moveTo(x0, gy); cx.lineTo(x1, gy); } cx.stroke(); }
      if (alat === 'potong') {
        var kx = x0 + (x1 - x0) * E.k[0], ky = y0 + (y1 - y0) * E.k[1], kw = (x1 - x0) * (E.k[2] - E.k[0]), kh = (y1 - y0) * (E.k[3] - E.k[1]); cx.fillStyle = 'rgba(8,12,24,.66)'; cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.rect(kx, ky, kw, kh); cx.fill('evenodd');
        cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 1; cx.beginPath(); for (var j = 1; j < 3; j++) { cx.moveTo(kx + kw * j / 3, ky); cx.lineTo(kx + kw * j / 3, ky + kh); cx.moveTo(kx, ky + kh * j / 3); cx.lineTo(kx + kw, ky + kh * j / 3); } cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(kx, ky, kw, kh);
        cx.lineWidth = 5; cx.lineCap = 'round'; var t = Math.min(22, kw / 3, kh / 3); cx.beginPath(); [[kx, ky, 1, 1], [kx + kw, ky, -1, 1], [kx + kw, ky + kh, -1, -1], [kx, ky + kh, 1, -1]].forEach(function (q) { cx.moveTo(q[0] + q[2] * t, q[1]); cx.lineTo(q[0], q[1]); cx.lineTo(q[0], q[1] + q[3] * t); }); [[kx + kw / 2, ky, 1, 0], [kx + kw / 2, ky + kh, 1, 0], [kx, ky + kh / 2, 0, 1], [kx + kw, ky + kh / 2, 0, 1]].forEach(function (q) { cx.moveTo(q[0] - q[2] * t / 2, q[1] - q[3] * t / 2); cx.lineTo(q[0] + q[2] * t / 2, q[1] + q[3] * t / 2); }); cx.stroke();
      }
      if (alat === 'tanda' && E.t[pil]) { var bt = E.t[pil], pg = bt.j === 'p' ? [keLayar(L, bt.x * foto.width, bt.y * foto.height), keLayar(L, bt.u * foto.width, bt.v * foto.height)] : pojok(L, s.kotakTanda(bt)); if (bt.j !== 'p') { cx.beginPath(); pg.forEach(function (q, i) { if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.closePath(); cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(8,12,24,.55)'; cx.stroke(); cx.strokeStyle = '#fff'; cx.setLineDash([5, 4]); cx.stroke(); cx.setLineDash([]); } pg.forEach(titik); }
      if (alat === 'samar') E.s.forEach(function (b, n) { var p = pojok(L, b), ini = n === pil; cx.beginPath(); p.forEach(function (q, i) { if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.closePath(); cx.lineWidth = ini ? 2 : 1.5; cx.strokeStyle = 'rgba(8,12,24,.55)'; cx.setLineDash([]); cx.stroke(); cx.strokeStyle = '#fff'; cx.setLineDash(ini ? [] : [5, 4]); cx.stroke(); cx.setLineDash([]); if (ini) p.forEach(titik); });
    }, segar = function () { if (!tunda) tunda = requestAnimationFrame(lukis); },
      ukur = function () { var r = cv.parentNode.getBoundingClientRect(); if (r.width === cw && r.height === ch) return; cw = r.width; ch = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; segar(); };

    /* ---------- panel ---------- */
    var angkaM = function () { return E.m.toFixed(1).replace('.', ',').replace(/,0$/, '') + '°'; },
      panel = function () {
        var a = $('.edf-a', el); $$('nav button', el).forEach(function (b) { var y = b.dataset.n === alat; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); });
        a.innerHTML = alat === 'putar' ? '<div class="baris"><button type="button" class="btn garis kecil" data-e="kiri">' + ik('putar_kiri') + 'Putar kiri</button><button type="button" class="btn garis kecil" data-e="kanan">' + ik('putar_kanan') + 'Putar kanan</button></div><label class="edf-l"><span>Luruskan</span><input type="range" min="-' + s.SUDUT + '" max="' + s.SUDUT + '" step="0.5" value="' + E.m + '" aria-label="Luruskan foto yang miring"><output>' + angkaM() + '</output></label>'
          : alat === 'potong' ? '<p class="ket">Geser tepi atau pojok bingkai. Yang gelap tidak ikut dicetak.</p><div class="baris"><button type="button" class="btn garis kecil" data-e="utuh"' + (E.k.join() === '0,0,1,1' ? ' disabled' : '') + '>' + ik('layar_penuh') + 'Tampilkan utuh</button></div>'
          : alat === 'cahaya' ? '<div class="baris"><button type="button" class="btn hijau kecil" data-e="cerahkan">' + ik('cerah') + 'Cerahkan otomatis</button><button type="button" class="btn garis kecil" data-e="semula"' + (E.c[0] || E.c[1] ? '' : ' disabled') + '>Semula</button></div>' + [['Terang', 0], ['Kontras', 1]].map(function (r) { return '<label class="edf-l"><span>' + r[0] + '</span><input type="range" min="-100" max="100" step="1" value="' + E.c[r[1]] + '" data-c="' + r[1] + '" aria-label="' + r[0] + '"><output>' + (E.c[r[1]] > 0 ? '+' : '') + E.c[r[1]] + '</output></label>'; }).join('')
          : alat === 'tanda' ? '<div class="edf-tj" role="group" aria-label="Jenis tanda">' + [['p', 'panah', 'Panah'], ['l', 'lingkaran', 'Lingkaran'], ['t', 'tulis', 'Tulisan']].map(function (t) { return '<button type="button" data-e="jenis" data-n="' + t[0] + '" class="' + (jt === t[0] ? 'aktif' : '') + '" aria-pressed="' + (jt === t[0]) + '">' + ik(t[1]) + t[2] + '</button>'; }).join('') + '</div><p class="ket">' + ({ p: 'Tarik garis menuju bagian yang ditunjuk.', l: 'Tarik garis mengelilingi bagian yang penting.', t: 'Ketuk tempat tulisannya.' })[jt] + '</p><div class="baris"><span class="edf-w" role="group" aria-label="Warna">' + s.WARNA.map(function (w, i) { return '<button type="button" data-e="warna" data-n="' + i + '" class="' + (wt === i ? 'aktif' : '') + '" aria-pressed="' + (wt === i) + '" aria-label="' + w[2] + '" style="background:' + w[0] + '"></button>'; }).join('') + '</span>' + (E.t[pil] && E.t[pil].j === 't' ? '<button type="button" class="btn garis kecil" data-e="tulis">' + ik('edit') + 'Ubah</button>' : '') + '<button type="button" class="btn garis kecil" data-e="buang"' + (E.t[pil] ? '' : ' disabled') + '>' + ik('delete') + 'Hapus</button></div>'
            : '<p class="ket">' + (E.s.length ? 'Geser kotaknya agar menutup wajah atau plat nomor. Tarik pojoknya untuk mengubah ukuran.' : 'Ketuk wajah atau plat nomor, atau tarik garis di atasnya. Perbesar tampilan bila objeknya kecil.') + '</p><div class="baris"><button type="button" class="btn garis kecil" data-e="lepas"' + (pil < 0 ? ' disabled' : '') + '>' + ik('delete') + 'Hapus kotak ini</button></div>';
        if (o.diedit || !s.polos(E)) a.insertAdjacentHTML('beforeend', '<button type="button" class="edf-k" data-e="asli">' + ik('restore') + 'Kembalikan foto asli</button>');
        $('[data-e=urung]', el).disabled = !jejak.length; $('[data-e=simpan]', el).disabled = !foto || s.tulis(E) === mula; ukur();
      },
      catat = function (lama) { if (lama === s.tulis(E)) return; jejak.push(lama); if (jejak.length > 60) jejak.shift(); },
      ubah = function (fn) { var l = s.tulis(E); fn(); catat(l); panel(); segar(); },
      zoom = function (z, x, y) { var L = letak(), px = x == null ? cw / 2 : x, py = y == null ? ch / 2 : y, q = [(px - L.ox) / L.S, (py - L.oy) / L.S]; Z.s = Math.max(1, Math.min(8, z)); L = letak(); Z.x += px - (L.ox + q[0] * L.S); Z.y += py - (L.oy + q[1] * L.S); segar(); };

    /* ---------- jari dan mouse ---------- */
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, jarak = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); },
      dalam = function (p, q) { var k = 0; for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); k += c > 0 ? 1 : -1; } return Math.abs(k) === 4; },
      batal = function () { if (g) { E = s.urai(g.lama); pil = Math.min(pil, (alat === 'tanda' ? E.t : E.s).length - 1); g = null; } },
      mulai = function (p, mouse) {
        var L = letak(), r = mouse ? 14 : s.PEG, lama = s.tulis(E); g = { p: p, lama: lama, x: Z.x, y: Z.y };
        if (alat === 'potong') { var x0 = L.ox, y0 = L.oy, w = L.f.w * L.S, h = L.f.h * L.S, a = x0 + E.k[0] * w, b = y0 + E.k[1] * h, c = x0 + E.k[2] * w, d = y0 + E.k[3] * h, dk = function (u, v) { return Math.abs(u - v) <= r; }, dy = p[1] > b - r && p[1] < d + r, dx = p[0] > a - r && p[0] < c + r; g.t = ''; if (dy) { var ki = dk(p[0], a), ka = dk(p[0], c); if (ki && ka) { if (Math.abs(p[0] - a) < Math.abs(p[0] - c)) ka = false; else ki = false; } g.t += ki ? 'k' : ka ? 'n' : ''; } if (dx) { var at = dk(p[1], b), bw = dk(p[1], d); if (at && bw) { if (Math.abs(p[1] - b) < Math.abs(p[1] - d)) bw = false; else at = false; } g.t += at ? 'a' : bw ? 'b' : ''; } if (!g.t) g.t = dx && dy ? 'geser' : 'layar'; g.k = E.k.slice(); g.w = w; g.h = h; }
        else if (alat === 'samar') {
          var n = -1, i; if (pil > -1) { var pj = pojok(L, E.s[pil]), t = pj.map(function (q) { return jarak(p, q); }), m = Math.min.apply(0, t); if (m <= r) { g.t = 'ukur'; i = t.indexOf(m); g.lwn = keFoto(L, pj[(i + 2) % 4][0], pj[(i + 2) % 4][1]); g.i = pil; return; } if (dalam(p, pj)) n = pil; }
          for (i = E.s.length - 1; n < 0 && i >= 0; i--) if (dalam(p, pojok(L, E.s[i]))) n = i; if (n > -1) { pil = n; g.t = 'pindah'; g.i = n; g.b = Object.assign({}, E.s[n]); g.o = keFoto(L, p[0], p[1]); panel(); segar(); } else g.t = 'baru';
        } else if (alat === 'tanda') {
          var y = -1, j, W = foto.width, H = foto.height, ujung = function (b) { return [keLayar(L, b.x * W, b.y * H), keLayar(L, b.u * W, b.v * H)]; }, kena = function (b) { if (b.j !== 'p') return dalam(p, pojok(L, s.kotakTanda(b))); var q = ujung(b), d = jarak(q[0], q[1]) || 1, k = Math.max(0, Math.min(1, ((p[0] - q[0][0]) * (q[1][0] - q[0][0]) + (p[1] - q[0][1]) * (q[1][1] - q[0][1])) / d / d)); return jarak(p, [q[0][0] + (q[1][0] - q[0][0]) * k, q[0][1] + (q[1][1] - q[0][1]) * k]) < (mouse ? 10 : 18); }, B = E.t[pil];
          if (B) { var pt = B.j === 'p' ? ujung(B) : pojok(L, s.kotakTanda(B)), tt = pt.map(function (q) { return jarak(p, q); }), mn = Math.min.apply(0, tt); if (mn <= r) { j = tt.indexOf(mn); g.t = 'tk-ukur'; g.i = pil; g.b = Object.assign({}, B); if (B.j === 'p') g.u = j; else if (B.j === 'l') g.lwn = keFoto(L, pt[(j + 2) % 4][0], pt[(j + 2) % 4][1]); else { g.pus = keLayar(L, B.x * W, B.y * H); g.d0 = Math.max(8, jarak(p, g.pus)); } return; } if (kena(B)) y = pil; }
          for (j = E.t.length - 1; y < 0 && j >= 0; j--) if (kena(E.t[j])) y = j; if (y > -1) { pil = y; jt = E.t[y].j; wt = E.t[y].n; g.t = 'tk-pindah'; g.i = y; g.b = Object.assign({}, E.t[y]); g.o = keFoto(L, p[0], p[1]); panel(); segar(); } else { pil = -1; g.t = 'tk-baru'; }
        } else g.t = 'layar';
      },
      kotak = function (a, b, sudut) { /* dua pojok berhadapan (piksel foto asli) -> kotak bersudut a */ var W = foto.width, c = Math.cos(-sudut), d = Math.sin(-sudut), u = b[0] - a[0], v = b[1] - a[1]; return { x: (a[0] + b[0]) / 2 / W, y: (a[1] + b[1]) / 2 / foto.height, w: Math.max(6, Math.abs(u * c - v * d)) / W, h: Math.max(6, Math.abs(u * d + v * c)) / W, a: sudut }; },
      gerak = function (p) {
        var L = letak(), dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (!g.jalan && Math.abs(dx) + Math.abs(dy) < 6) return; g.jalan = true;
        if (g.t === 'layar') { Z.x = g.x + dx; Z.y = g.y + dy; }
        else if (alat === 'potong') { var k = g.k.slice(), u = dx / g.w, v = dy / g.h, mx = Math.min(.9, 44 / g.w), my = Math.min(.9, 44 / g.h); if (g.t === 'geser') { u = Math.max(-k[0], Math.min(1 - k[2], u)); v = Math.max(-k[1], Math.min(1 - k[3], v)); k = [k[0] + u, k[1] + v, k[2] + u, k[3] + v]; } else { if (/k/.test(g.t)) k[0] = Math.max(0, Math.min(k[2] - mx, k[0] + u)); if (/n/.test(g.t)) k[2] = Math.min(1, Math.max(k[0] + mx, k[2] + u)); if (/a/.test(g.t)) k[1] = Math.max(0, Math.min(k[3] - my, k[1] + v)); if (/b/.test(g.t)) k[3] = Math.min(1, Math.max(k[1] + my, k[3] + v)); } E.k = k; }
        else if (g.t === 'tk-pindah') { var qa = keFoto(L, p[0], p[1]), da = (qa[0] - g.o[0]) / foto.width, db = (qa[1] - g.o[1]) / foto.height, nb = Object.assign({}, g.b); nb.x += da; nb.y += db; if (nb.j === 'p') { nb.u += da; nb.v += db; } E.t[g.i] = nb; }
        else if (g.t === 'tk-ukur') { var bb = E.t[g.i], qf = keFoto(L, p[0], p[1]); if (bb.j === 'p') { if (g.u) { bb.u = qf[0] / foto.width; bb.v = qf[1] / foto.height; } else { bb.x = qf[0] / foto.width; bb.y = qf[1] / foto.height; } } else if (bb.j === 'l') Object.assign(bb, kotak(g.lwn, qf, bb.a)); else bb.h = Math.max(.02, Math.min(.6, g.b.h * jarak(p, g.pus) / g.d0)); }
        else if (g.t === 'tk-baru') { if (jt === 't') { Z.x = g.x + dx; Z.y = g.y + dy; } else if (g.i !== undefined || E.t.length < s.TANDA) { var m0 = keFoto(L, g.p[0], g.p[1]), m1 = keFoto(L, p[0], p[1]), br = jt === 'p' ? { j: 'p', x: m0[0] / foto.width, y: m0[1] / foto.height, u: m1[0] / foto.width, v: m1[1] / foto.height, n: wt } : Object.assign({ j: 'l', n: wt }, kotak(m0, m1, -L.f.a)); if (g.i === undefined) g.i = pil = E.t.push(br) - 1; else E.t[g.i] = br; } }
        else if (g.t === 'pindah') { var q = keFoto(L, p[0], p[1]); E.s[g.i] = Object.assign({}, g.b, { x: g.b.x + (q[0] - g.o[0]) / foto.width, y: g.b.y + (q[1] - g.o[1]) / foto.height }); }
        else if (g.t === 'ukur') E.s[g.i] = kotak(g.lwn, keFoto(L, p[0], p[1]), E.s[g.i].a);
        else if (g.t === 'baru') { var b = kotak(keFoto(L, g.p[0], g.p[1]), keFoto(L, p[0], p[1]), -L.f.a); if (g.i === undefined) { if (E.s.length >= 60) return; g.i = pil = E.s.push(b) - 1; } else E.s[g.i] = b; }
        segar();
      },
      selesai = function (p) {
        var q = g; g = null; if (!q) return; if (q.t === 'baru') { var L = letak(), v = tampak(L.f), f = [(p[0] - L.ox) / L.S, (p[1] - L.oy) / L.S]; if (q.i === undefined && f[0] > v[0] && f[0] < v[2] && f[1] > v[1] && f[1] < v[3] && E.s.length < 60) { var c = keFoto(L, p[0], p[1]), u = 58 / L.S / foto.width; pil = E.s.push({ x: c[0] / foto.width, y: c[1] / foto.height, w: u, h: u, a: -L.f.a }) - 1; } else if (q.i !== undefined && Math.max(E.s[q.i].w, E.s[q.i].h) * foto.width * L.S < 12) { E.s.splice(q.i, 1); pil = -1; } }
        if (q.t === 'tk-baru') {
          var La = letak(), vt = tampak(La.f), ft = [(p[0] - La.ox) / La.S, (p[1] - La.oy) / La.S], ada = ft[0] > vt[0] && ft[0] < vt[2] && ft[1] > vt[1] && ft[1] < vt[3], ct = keFoto(La, p[0], p[1]); if (!q.jalan && ada && E.t.length >= s.TANDA) roti('Paling banyak ' + s.TANDA + ' tanda per foto.', 'err');
          else if (!q.jalan && ada && jt === 't') return tulisTeks({ j: 't', x: ct[0] / foto.width, y: ct[1] / foto.height, h: Math.max(.03, 34 / La.S / foto.width), a: -La.f.a, n: wt, t: '' });
          else if (!q.jalan && ada && jt === 'l') pil = E.t.push({ j: 'l', x: ct[0] / foto.width, y: ct[1] / foto.height, w: 90 / La.S / foto.width, h: 90 / La.S / foto.width, a: -La.f.a, n: wt }) - 1;
          else if (!q.jalan && ada && jt === 'p') { var cs = keFoto(La, p[0] - 64, p[1] + 48); pil = E.t.push({ j: 'p', x: cs[0] / foto.width, y: cs[1] / foto.height, u: ct[0] / foto.width, v: ct[1] / foto.height, n: wt }) - 1; }
          else if (q.i !== undefined && (function (b) { return (b.j === 'p' ? Math.hypot((b.u - b.x) * foto.width, (b.v - b.y) * foto.height) : Math.max(b.w, b.h) * foto.width) * La.S < 14; })(E.t[q.i])) { E.t.splice(q.i, 1); pil = -1; }
        }
        if (E.s.length || E.t.length || q.t !== 'layar') catat(q.lama); panel(); segar();
      };
    /** Menulis atau mengubah tulisan. b.t kosong = tulisan baru. */
    var tulisTeks = function (b, ke) {
      panel(); segar(); lembar({ judul: ke === undefined ? 'Tulisan di foto' : 'Ubah tulisan', isi: medan({ n: 't', l: 'Tulisan', v: b.t, ph: 'Contoh: titik api', attr: 'maxlength="40" autocomplete="off" enterkeyhint="done"' }), siap: function (l) { var i = $('[name=t]', l.el); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('footer .utama-b', l.el).click(); } }); setTimeout(function () { i.focus(); }, 30); },
        tombol: [{ t: 'Batal' }, { t: 'Pakai', k: 'utama-b', fn: function (l) { var t = nilaiForm(l.badan).t.trim(); if (!t) { roti('Isi tulisannya dulu.', 'err'); return false; } ubah(function () { b.t = t; if (ke === undefined) { var lb = s.lebarTeks(t) * b.h, mx = .92 * (E.k[2] - E.k[0]) * F().w / foto.width; if (lb > mx) b.h *= mx / lb; pil = E.t.push(b) - 1; } else E.t[ke].t = t; }); } }] });
    };
    cv.addEventListener('pointerdown', function (e) {
      if (!foto || e.button || kerja) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } jari[e.pointerId] = pos(e); var a = Object.keys(jari);
      if (a.length === 2) { batal(); panel(); var p = jari[a[0]], q = jari[a[1]]; cubit = { a: a, d: Math.max(20, jarak(p, q)), z: Z.s, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }; } else if (a.length === 1) mulai(jari[e.pointerId], e.pointerType === 'mouse');
    });
    /* Tanpa ini, sesudah usapan cepat browser HP mengira halaman masih meluncur dan mengabaikan ketukan pertama pada tombol. */
    ['touchstart', 'touchmove'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    cv.addEventListener('pointermove', function (e) {
      if (!jari[e.pointerId]) return; jari[e.pointerId] = pos(e); if (cubit) { var p = jari[cubit.a[0]], q = jari[cubit.a[1]]; if (!p || !q) return; var m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; Z.x += m[0] - cubit.m[0]; Z.y += m[1] - cubit.m[1]; cubit.m = m; zoom(cubit.z * jarak(p, q) / cubit.d, m[0], m[1]); } else if (g) gerak(jari[e.pointerId]);
    });
    var lepas = function (e) { if (!jari[e.pointerId]) return; var p = jari[e.pointerId]; delete jari[e.pointerId]; if (cubit) { if (!Object.keys(jari).length) cubit = null; return; } if (e.type === 'pointercancel') { batal(); panel(); segar(); } else selesai(p); };
    cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('wheel', function (e) { if (!foto) return; e.preventDefault(); var p = pos(e); zoom(Z.s * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), p[0], p[1]); }, { passive: false });

    $$('.roti > div').forEach(function (x) { if (!$('button', x)) x.remove(); });   // pesan lama jangan menutupi tombol Simpan

    /* ---------- tombol ---------- */
    var kerja = false, tutup = function () { if (!el.isConnected) return; el.remove(); clearTimeout(el._t); document.removeEventListener('keydown', tek, true); window.removeEventListener('resize', ukur); window.removeEventListener('pindah', tutup); if (!$('.lembar')) { document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); } if (sebelum && sebelum.isConnected && sebelum.focus) sebelum.focus({ preventScroll: true }); if (o.tutup) o.tutup(); },
      keluar = function () { if (kerja) return; if (!foto || s.tulis(E) === mula) return tutup(); tanya('Tutup tanpa menyimpan?', 'Perubahan pada foto ini tidak akan disimpan.', 'Tutup', 'merah').then(function (y) { if (y) tutup(); }); },
      jalan = function (p, teks) { kerja = true; el.classList.add('sibuk'); pesan.textContent = teks; pesan.hidden = false; $$('button,input', el).forEach(function (b) { b._d = b.disabled; b.disabled = true; }); return p.then(tutup, function (e) { kerja = false; el.classList.remove('sibuk'); pesan.hidden = true; $$('button,input', el).forEach(function (b) { b.disabled = b._d; }); panel(); roti(e.message, 'err'); }); },
      aksi = {
        tutup: keluar, alat: function (b) { alat = b.dataset.n; Z = { s: 1, x: 0, y: 0 }; pil = alat === 'samar' && E.s.length ? E.s.length - 1 : -1; panel(); segar(); },
        cerahkan: function () { var c = s.otomatis(foto); if (c.join() === E.c.join()) return roti('Cahaya foto ini sudah pas.'); ubah(function () { E.c = c; }); }, semula: function () { ubah(function () { E.c = [0, 0]; }); },
        jenis: function (b) { jt = b.dataset.n; pil = -1; panel(); segar(); }, warna: function (b) { wt = Number(b.dataset.n); if (E.t[pil]) ubah(function () { E.t[pil].n = wt; }); else panel(); }, tulis: function () { if (E.t[pil]) tulisTeks(Object.assign({}, E.t[pil]), pil); }, buang: function () { if (E.t[pil]) ubah(function () { E.t.splice(pil, 1); pil = E.t.length - 1; }); },
        kiri: function () { ubah(function () { var k = E.k; E.q = (E.q + 3) % 4; E.k = [k[1], 1 - k[2], k[3], 1 - k[0]]; Z = { s: 1, x: 0, y: 0 }; }); }, kanan: function () { ubah(function () { var k = E.k; E.q = (E.q + 1) % 4; E.k = [1 - k[3], k[0], 1 - k[1], k[2]]; Z = { s: 1, x: 0, y: 0 }; }); },
        utuh: function () { ubah(function () { E.k = [0, 0, 1, 1]; }); }, lepas: function () { if (pil > -1) ubah(function () { E.s.splice(pil, 1); pil = E.s.length - 1; }); }, 'z+': function () { zoom(Z.s * 1.6); }, 'z-': function () { zoom(Z.s / 1.6); },
        urung: function () { var l = jejak.pop(); if (!l) return; E = s.urai(l); pil = Math.min(pil, (alat === 'tanda' ? E.t : E.s).length - 1); panel(); segar(); },
        asli: function () { if (!o.diedit) return ubah(function () { E = s.awal(); pil = -1; }); tanya('Kembalikan foto asli?', 'Putaran, potongan, cahaya, tanda, dan semua kotak samar pada foto ini dilepas. Wajah atau plat nomor yang disamarkan akan terlihat lagi di laporan.', 'Kembalikan').then(function (y) { if (y) jalan(o.kembali(), 'Mengembalikan foto asli…'); }); },
        simpan: function () { if (!foto || s.tulis(E) === mula) return; if (s.polos(E) && o.diedit) return aksi.asli(); jalan(new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { var h = s.hasil(foto, E); h.ubah = s.tulis(E); return o.simpan(h); }), 'Menyimpan foto…'); }
      };
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-e]'); if (!b || b.disabled || (!foto && b.dataset.e !== 'tutup')) return; aksi[b.dataset.e](b); });
    $('.edf-a', el).addEventListener('input', function (e) { if (e.target.type !== 'range') return; if (!g) g = { t: 'luruskan', lama: s.tulis(E) }; if (e.target.dataset.c) { var i = Number(e.target.dataset.c), v = Number(e.target.value); if (Math.abs(v) < 3) v = 0; seret = true; E.c[i] = v; e.target.parentNode.querySelector('output').textContent = (v > 0 ? '+' : '') + v; return segar(); } kisi = true; E.m = Math.abs(Number(e.target.value)) < .3 ? 0 : Number(e.target.value); $('output', el).textContent = angkaM(); segar(); });
    $('.edf-a', el).addEventListener('change', function (e) { if (e.target.type !== 'range') return; var q = g; g = null; kisi = seret = false; if (q) catat(q.lama); if (e.target.dataset.c) { panel(); return segar(); } $('[data-e=urung]', el).disabled = !jejak.length; $('[data-e=simpan]', el).disabled = s.tulis(E) === mula; segar(); });
    var tek = function (e) {
      if ($('.lembar') || !el.isConnected) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keluar(); } else if (kerja || !foto) return; else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); aksi.urung(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && (alat === 'samar' || alat === 'tanda') && pil > -1 && e.target.type !== 'range') { e.preventDefault(); aksi[alat === 'samar' ? 'lepas' : 'buang'](); }
      else if (e.key === 'Tab') { var a = $$('button:not(:disabled),input', el), i = a.indexOf(document.activeElement); if (a.length && (i < 0 || (e.shiftKey ? i === 0 : i === a.length - 1))) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } }
    }; document.addEventListener('keydown', tek, true); window.addEventListener('resize', ukur); window.addEventListener('pindah', tutup); $('[data-e=tutup]', el).focus({ preventScroll: true }); ukur();
    Promise.resolve(o.src).then(function (d) { if (d && d.data) { if (d.ubah) { E = s.urai(d.ubah); mula = s.tulis(E); } d = d.data; } return Gambar.img(d); }).then(function (i) { if (!el.isConnected) return; foto = Gambar.kanvas(i, 2000); pesan.hidden = true; panel(); segar(); }, function (e) { pesan.textContent = 'Foto tidak bisa dibuka. ' + (e && e.message || ''); });
    panel(); return { el: el, tutup: tutup, keadaan: function () { return E; }, lihat: function () { return { L: letak(), pil: pil, z: Z.s }; }, keLayar: function (x, y) { return keLayar(letak(), x * foto.width, y * foto.height); } };
  }
};
