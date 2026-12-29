/* ==========================================================================
   scan-edit.js — mengedit satu halaman scan: potong, sudut kertas, putar dan
   luruskan, warna, hapus noda, dan menutup data rahasia. (v3.24)
   Dimuat saat tombol Edit pertama kali ditekan. Semua dihitung di perangkat ini
   dari foto aslinya, jadi mutunya tidak turun walau diedit berkali-kali, dan
   setiap edit bisa diurungkan atau dikembalikan. Isi pengaturannya dijelaskan
   di scan-olah.js (bagian edit halaman).
   Halaman PDF yang hanya dipotong atau diputar tetap berupa PDF, tulisannya masih
   bisa disalin. Alat lain menjadikannya gambar.
   ========================================================================== */
'use strict';
var ScanEdit = {
  el: null, SISI: 1700, RINGAN: 760, MIRING: 15,
  ALAT: [['potong', 'potong', 'Potong'], ['sudut', 'sudut', 'Sudut'], ['putar', 'putar_kanan', 'Putar'], ['warna', 'cerah', 'Warna'], ['noda', 'bersih', 'Noda'], ['tutup', 'eye_off', 'Tutup']],
  /** Pengaturan satu halaman, lepas dari halamannya, supaya bisa dibatalkan. */
  baca: function (h) { return { q: h.q || ScanOlah.PENUH(), r: h.r || 0, m: h.m || 0, k: h.k || [0, 0, 1, 1], f: h.f || 'asli', t: h.t || 0, kt: h.kt || 0, tj: h.tj == null ? h.j === 'pdf' ? 0 : 50 : h.tj, tb: (h.tb || []).slice(), rp: h.rp || 0 }; },
  /** Pengaturan semula: foto kembali seperti saat pertama masuk, halaman PDF kembali seperti aslinya. */
  semula: function (h) { var pdf = h.j === 'pdf' || h.asal; return { q: pdf ? ScanOlah.PENUH() : h.q0 || h.q || ScanOlah.PENUH(), r: 0, m: 0, k: [0, 0, 1, 1], f: pdf ? 'asli' : ScanSusun.S.f || 'cerah', t: 0, kt: 0, tj: pdf ? 0 : 50, tb: [], rp: 0 }; },
  utuh: function (k) { return k[0] < .002 && k[1] < .002 && k[2] > .998 && k[3] > .998; },
  /** Halaman PDF hanya dijadikan gambar bila memang diperlukan. */
  perluGambar: function (E) { return !ScanOlah.penuh(E.q) || E.f !== 'asli' || !!(E.m || E.t || E.kt || E.tj || E.tb.length || E.rp); },
  tulis: function (E) { return JSON.stringify(E, function (k, v) { return typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v; }); },
  /** Menulis pengaturan ke halamannya. Yang masih bawaan tidak ditulis. */
  pasang: function (h, E) { h.r = E.r; if (h.j === 'foto') { h.q = E.q; h.f = E.f; h.t = E.t; } [['m', 0], ['kt', 0], ['rp', 0], ['tj', h.asal || h.j === 'pdf' ? null : 50]].forEach(function (x) { if (E[x[0]] === x[1] || h.j === 'pdf') delete h[x[0]]; else h[x[0]] = E[x[0]]; }); if (E.tb.length) h.tb = E.tb; else delete h.tb; if (this.utuh(E.k)) delete h.k; else h.k = E.k; },

  /* ---------------------------------------------------------- hitungan otomatis */
  /** Potongan yang pas dengan isinya. c: halaman yang sudah tegak. Null bila halamannya kosong. */
  potongOto: function (c) {
    var k = ScanOlah.kecilkan(c, 460), w = k.width, h = k.height, d = ScanOlah._titik(k).data, Y = new Uint8Array(w * h), H = new Uint32Array(256), i, x, y, a = 0, p = 255, B = new Uint16Array(h), L = new Uint16Array(w); k.width = k.height = 0;
    for (i = 0; i < Y.length; i++) { Y[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28) >> 8; H[Y[i]]++; } for (; p > 0; p--) { a += H[p]; if (a > Y.length * .3) break; }
    for (y = 0, i = 0; y < h; y++) for (x = 0; x < w; x++, i++) if (Y[i] < p * .78) { B[y]++; L[x]++; }
    var ujung = function (A, n, dari, ke) { for (var s = dari; s !== ke; s += dari < ke ? 1 : -1) if (A[s] >= n && A[s + (dari < ke ? 1 : -1)] >= n) return s; return -1; }, t = ujung(B, 2, 0, h - 1), b = ujung(B, 2, h - 1, 0), l = ujung(L, 2, 0, w - 1), r = ujung(L, 2, w - 1, 0); if (t < 0 || l < 0 || b <= t || r <= l) return null;
    var m = Math.max(w, h) * .022; return [Math.max(0, (l - m) / w), Math.max(0, (t - m) / h), Math.min(1, (r + 1 + m) / w), Math.min(1, (b + 1 + m) / h)];
  },
  /** Kemiringan barisnya dalam derajat. Baris yang lurus membuat jumlah titik gelap per baris berubah paling tajam. 0 bila sudah lurus atau tidak terbaca. */
  miringOto: function (c) {
    var k = ScanOlah.kecilkan(c, 620), w = k.width, h = k.height, d = ScanOlah._titik(k).data, P = [], i, x, y, a = 0, p = 255, H = new Uint32Array(256), Y = new Uint8Array(w * h), R = Math.ceil(Math.hypot(w, h)), V = new Float32Array(R * 2 + 2); k.width = k.height = 0;
    for (i = 0; i < Y.length; i++) { Y[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28) >> 8; H[Y[i]]++; } for (; p > 0; p--) { a += H[p]; if (a > Y.length * .3) break; }
    for (y = Math.round(h * .03); y < h * .97; y++) for (x = Math.round(w * .03); x < w * .97; x++) if (Y[y * w + x] < p * .68) P.push(x, y); if (P.length < 300) return 0; var lk = Math.max(2, 2 * Math.ceil(P.length / 60000));
    var nilai = function (g) { var s = Math.sin(g * Math.PI / 180), o = Math.cos(g * Math.PI / 180), n = 0, j; V.fill(0); for (j = 0; j < P.length; j += lk) { var v = P[j + 1] * o - P[j] * s + R, b = v | 0; V[b] += 1 - (v - b); V[b + 1] += v - b; } for (j = 1; j < V.length; j++) n += (V[j] - V[j - 1]) * (V[j] - V[j - 1]); return n; };
    var g, n, bs = nilai(0), bg = 0, nol = bs; for (g = -this.MIRING; g <= this.MIRING; g += .5) { n = nilai(g); if (n > bs) { bs = n; bg = g; } } for (g = bg - .4; g <= bg + .41; g += .1) { n = nilai(g); if (n > bs) { bs = n; bg = g; } } return bs > nol * 1.03 ? Math.round(-bg * 10) / 10 : 0;
  },

  /* ---------------------------------------------------------- layar */
  mundur: function () { if (this._mundur) this._mundur(); },
  /** h: halaman di ScanSusun.S.hal. alat: alat yang langsung terbuka. */
  buka: function (h0, alat) {
    var s = this, U = ScanSusun, S = U.S, h = h0, el = document.createElement('div'), sebelum = document.activeElement, E, mula, awalR, jejak = [], semua = {}, Z = { s: 1, x: 0, y: 0 }, src = null, P = null, F = null, C = null, no = 0, jari = {}, cubit = null, g = null, gores = null, pil = -1, kisi = false, kuas = bacaL('scn_kuas', 22), wt = 0, tunda = 0, jam = 0, sibuk = true;
    alat = alat || bacaL('scn_edit', 'potong'); if (!s.ALAT.some(function (a) { return a[0] === alat && a[0] !== 'sudut'; })) alat = 'potong'; if (s.el) return; s.el = el; el.className = 'edf sce'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Edit halaman');
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-e="tutup" aria-label="Tutup tanpa memakai">' + ik('close') + '</button><div class="sce-n"><button type="button" class="tbl-ik" data-e="lalu" aria-label="Halaman sebelumnya">' + ik('left') + '</button><h2></h2><button type="button" class="tbl-ik" data-e="lanjut" aria-label="Halaman berikutnya">' + ik('right') + '</button></div><button type="button" class="tbl-ik" data-e="urung" aria-label="Urungkan" disabled>' + ik('urung') + '</button><button type="button" class="btn langit kecil" data-e="pakai">' + ik('check') + 'Pakai</button></header>'
      + '<div class="edf-m"><canvas aria-label="Halaman yang sedang diedit"></canvas><span class="edf-z"><button type="button" class="tbl-ik" data-e="z-" aria-label="Perkecil tampilan">' + ik('minus') + '</button><button type="button" class="tbl-ik" data-e="z+" aria-label="Perbesar tampilan">' + ik('add') + '</button></span><p class="edf-t" role="status">Membuka halaman…</p></div>'
      + '<div class="edf-b"><div class="edf-a"></div><nav role="group" aria-label="Alat edit">' + s.ALAT.map(function (a) { return '<button type="button" data-e="alat" data-n="' + a[0] + '">' + ik(a[1]) + '<span>' + a[2] + '</span></button>'; }).join('') + '</nav></div>';
    document.body.appendChild(el); document.body.classList.add('ada-sce'); el.focus({ preventScroll: true }); var cv = $('canvas', el), cx = cv.getContext('2d'), pesan = $('.edf-t', el), A = $('.edf-a', el), dpr = Math.min(2, window.devicePixelRatio || 1), cw = 0, ch = 0;

    /* ---------- letak: titik layar, titik halaman (piksel P), titik foto asli (pecahan) */
    var bingkai = function () { return E.r % 2 ? { w: P.height, h: P.width } : { w: P.width, h: P.height }; }, sudut = function () { return (E.r * 90 + E.m) * Math.PI / 180; },
      letak = function () { var f = bingkai(), v = alat === 'potong' ? [0, 0, f.w, f.h] : [E.k[0] * f.w, E.k[1] * f.h, E.k[2] * f.w, E.k[3] * f.h], p = alat === 'potong' ? 26 : 14, B = Math.min((cw - p * 2) / (v[2] - v[0]), (ch - p * 2) / (v[3] - v[1])) * Z.s, mx = Math.max(0, ((v[2] - v[0]) * B - (cw - p * 2)) / 2), my = Math.max(0, ((v[3] - v[1]) * B - (ch - p * 2)) / 2); Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y)); return { f: f, v: v, S: B, a: sudut(), ox: cw / 2 + Z.x - (v[0] + v[2]) / 2 * B, oy: ch / 2 + Z.y - (v[1] + v[3]) / 2 * B }; },
      keLayar = function (L, p) { var u = (p[0] - .5) * P.width, w = (p[1] - .5) * P.height, c = Math.cos(L.a), d = Math.sin(L.a); return [L.ox + (u * c - w * d + L.f.w / 2) * L.S, L.oy + (u * d + w * c + L.f.h / 2) * L.S]; },
      keHal = function (L, p) { var u = (p[0] - L.ox) / L.S - L.f.w / 2, w = (p[1] - L.oy) / L.S - L.f.h / 2, c = Math.cos(L.a), d = Math.sin(L.a); return [(u * c + w * d) / P.width + .5, (-u * d + w * c) / P.height + .5]; },
      peta = function () { return ScanOlah.petaHal(E.q); }, kotakLayar = function (L, b) { var M = peta(); return b.p.map(function (p) { return keLayar(L, M.ke(p)); }); }, dariLayar = function (L, a) { var M = peta(); return a.map(function (p) { return M.dari(keHal(L, p)); }); };

    /* ---------- gambar */
    var titik = function (q) { cx.beginPath(); cx.arc(q[0], q[1], 7, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#0A00B4'; cx.lineWidth = 2.5; cx.stroke(); }, garis = function (p, putus) { cx.beginPath(); p.forEach(function (q, i) { cx[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); cx.closePath(); cx.lineWidth = 1.5; cx.setLineDash([]); cx.strokeStyle = 'rgba(8,12,24,.6)'; cx.stroke(); cx.strokeStyle = '#fff'; if (putus) cx.setLineDash([5, 4]); cx.stroke(); cx.setLineDash([]); };
    var lukis = function () {
      tunda = 0; if (!C || !el.isConnected) return; var L = letak(), v = L.v, x0 = L.ox + v[0] * L.S, y0 = L.oy + v[1] * L.S, x1 = L.ox + v[2] * L.S, y1 = L.oy + v[3] * L.S, i, j; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cw, ch);
      cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip(); if (E.m) { cx.fillStyle = s._pojok || '#fff'; cx.fillRect(x0, y0, x1 - x0, y1 - y0); } cx.translate(L.ox + L.f.w / 2 * L.S, L.oy + L.f.h / 2 * L.S); cx.rotate(L.a); cx.imageSmoothingQuality = 'high'; cx.drawImage(C, -P.width * L.S / 2, -P.height * L.S / 2, P.width * L.S, P.height * L.S); cx.restore();
      if (alat === 'putar' && (kisi || E.m)) { cx.strokeStyle = 'rgba(10,0,180,.28)'; cx.lineWidth = 1; cx.beginPath(); for (i = 1; i < 10; i++) { j = y0 + (y1 - y0) * i / 10; cx.moveTo(x0, j); cx.lineTo(x1, j); } for (i = 1; i < 6; i++) { j = x0 + (x1 - x0) * i / 6; cx.moveTo(j, y0); cx.lineTo(j, y1); } cx.stroke(); }
      if (alat === 'potong') {
        var kx = x0 + (x1 - x0) * E.k[0], ky = y0 + (y1 - y0) * E.k[1], kw = (x1 - x0) * (E.k[2] - E.k[0]), kh = (y1 - y0) * (E.k[3] - E.k[1]), t = Math.min(24, kw / 3, kh / 3); cx.fillStyle = 'rgba(8,12,24,.6)'; cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.rect(kx, ky, kw, kh); cx.fill('evenodd'); cx.strokeStyle = '#4FB3F6'; cx.lineWidth = 2; cx.strokeRect(kx, ky, kw, kh);
        cx.lineCap = 'round'; [['#0A00B4', 7], ['#fff', 4]].forEach(function (w) { cx.strokeStyle = w[0]; cx.lineWidth = w[1]; cx.beginPath(); [[kx, ky, 1, 1], [kx + kw, ky, -1, 1], [kx + kw, ky + kh, -1, -1], [kx, ky + kh, 1, -1]].forEach(function (q) { cx.moveTo(q[0] + q[2] * t, q[1]); cx.lineTo(q[0], q[1]); cx.lineTo(q[0], q[1] + q[3] * t); }); [[kx + kw / 2, ky, 1, 0], [kx + kw / 2, ky + kh, 1, 0], [kx, ky + kh / 2, 0, 1], [kx + kw, ky + kh / 2, 0, 1]].forEach(function (q) { cx.moveTo(q[0] - q[2] * t / 2, q[1] - q[3] * t / 2); cx.lineTo(q[0] + q[2] * t / 2, q[1] + q[3] * t / 2); }); cx.stroke(); });
      }
      if (gores) { cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip(); cx.lineCap = cx.lineJoin = 'round'; cx.lineWidth = tebal(L); cx.strokeStyle = 'rgba(79,179,246,.55)'; cx.beginPath(); gores.forEach(function (p, i) { cx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (gores.length === 1) cx.lineTo(gores[0][0] + .01, gores[0][1]); cx.stroke(); cx.restore(); }
      if (alat === 'tutup') E.tb.forEach(function (b, n) { if (b.j !== 't') return; var p = kotakLayar(L, b); garis(p, n !== pil); if (n === pil) p.forEach(titik); });
      if (alat === 'noda' && s._lihatKuas) { cx.beginPath(); cx.arc(cw / 2, ch / 2, tebal(L) / 2, 0, 7); cx.fillStyle = 'rgba(79,179,246,.4)'; cx.fill(); cx.strokeStyle = '#0A00B4'; cx.lineWidth = 2; cx.stroke(); }
    }, segar = function () { if (!tunda) tunda = requestAnimationFrame(lukis); }, tebal = function (L) { return kuas / 1000 * Math.max(P.width, P.height) * L.S; },
      ukur = function () { var r = cv.parentNode.getBoundingClientRect(); if (r.width === cw && r.height === ch) return; cw = r.width; ch = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; segar(); };

    /* ---------- mengolah halamannya. P = sudah lurus, F = warnanya sudah diatur, C = nodanya sudah ditambal */
    var salin = function (a, maks) { if (maks && Math.max(a.width, a.height) > maks) return ScanOlah.kecilkan(a, maks); var c = ScanOlah.kanvas(a.width, a.height); c.getContext('2d', { willReadFrequently: true }).drawImage(a, 0, 0); return c; }, bebas = function (c) { if (c) c.width = c.height = 0; };
    var tambal = function (ringan) { var c = salin(F, ringan ? s.RINGAN : 0); ScanOlah.tambal(c, E); bebas(C); C = c; s._pojok = E.m ? ScanOlah._warna(c) : '#fff'; segar(); }, warna = function (ringan) { var c = salin(P, ringan ? s.RINGAN : 0); ScanOlah.saring(c, E.f, E.t, E.kt, E.tj); bebas(F); F = c; tambal(); }, lurus = function () { bebas(P); P = ScanOlah.luruskan(src, E.q, s.SISI); warna(); };
    /** Selagi penggesernya ditarik dipakai gambar kecil supaya lancar, lalu yang tajam menyusul. */
    var pelan = function (fn) { fn(true); clearTimeout(jam); jam = setTimeout(function () { if (F && el.isConnected) fn(); }, 180); };
    var muat = function () {
      var n = ++no; sibuk = true; C = null; pil = -1; jejak = []; semua = {}; Z = { s: 1, x: 0, y: 0 }; E = s.baca(h); mula = s.tulis(E); awalR = E.r; if (h.j === 'foto' && !h.q0) h.q0 = h.q; pesan.textContent = 'Membuka halaman…'; pesan.hidden = false; cx.clearRect(0, 0, cv.width, cv.height); panel();
      return (h.j === 'foto' ? U.sumber(h) : U.kanvas({ j: 'pdf', p: h.p, n: h.n, r: 0 }, 2200)).then(function (b) { if (n !== no || !el.isConnected) return; src = b; sibuk = false; lurus(); pesan.hidden = true; panel(); }, function () { if (n !== no) return; pesan.textContent = 'Halaman ini tidak bisa dibuka.'; });
    };

    /* ---------- panel */
    var geser = function (l, n, min, max, v, sat, lk) { return '<label class="edf-l"><span>' + l + '</span><input type="range" name="' + n + '" min="' + min + '" max="' + max + '" step="' + (lk || 1) + '" value="' + v + '" aria-label="' + l + '"><output>' + sat(v) + '</output></label>'; }, tanda = function (v) { return (v > 0 ? '+' : '') + v; }, der = function (v) { return (v > 0 ? '+' : '') + String(v).replace('.', ',') + '°'; }, persen = function (v) { return v + '%'; }, piksel = function (v) { return v ? String(v / 10).replace('.', ',') + '%' : 'Tidak'; };
    var untukSemua = function (n) { var pdf = h.j === 'pdf' || h.asal, m = S.hal.filter(function (x) { return x !== h && (n !== 'warna' || pdf || x.j === 'foto'); }).length; return m ? '<label class="sc-ck sce-s"><input type="checkbox" class="cek" name="semua"' + (semua[n] ? ' checked' : '') + '><span>' + ({ warna: 'Semua halaman' + (!pdf && S.hal.some(function (x) { return x.j === 'pdf'; }) ? ' foto' : ''), putar: 'Putar semua', potong: 'Potong semua' })[n] + '</span></label>' : ''; };
    var TB = function (e, i, t, k, mati) { return '<button type="button" class="btn ' + (k || 'garis') + ' kecil" data-e="' + e + '"' + (mati ? ' disabled' : '') + '>' + (i ? ik(i) : '') + t + '</button>'; };
    var panel = function () {
      var i = S.hal.indexOf(h), n = S.hal.length, jadi = h.j === 'pdf' && E && s.perluGambar(E); $('h2', el).innerHTML = n > 1 ? '<span class="sce-p">Hal. </span>' + (i + 1) + '<span class="sce-p"> dari ' + n + '</span><span class="sce-r" aria-hidden="true">/' + n + '</span>' : 'Edit halaman'; $$('.sce-n .tbl-ik', el).forEach(function (b, k) { b.hidden = n < 2; b.disabled = sibuk || (k ? i >= n - 1 : i < 1); }); $$('nav button', el).forEach(function (b) { var y = b.dataset.n === alat; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); b.disabled = sibuk; }); $('[data-e=urung]', el).disabled = !jejak.length; $('[data-e=pakai]', el).disabled = sibuk;
      if (sibuk) { A.innerHTML = ''; ukur(); return; }
      A.innerHTML = alat === 'potong' ? '<p class="ket">Geser tepi atau pojoknya. Yang gelap dibuang.' + (h.j === 'pdf' ? ' Untuk data rahasia, pakai Tutup.' : '') + '</p><div class="baris">' + TB('p-oto', 'auto', 'Potong otomatis') + TB('p-utuh', 'layar_penuh', 'Tampilkan utuh', '', s.utuh(E.k)) + '</div>'
        : alat === 'putar' ? '<div class="baris">' + TB('kiri', 'putar_kiri', 'Kiri') + TB('kanan', 'putar_kanan', 'Kanan') + TB('m-oto', 'luruskan', 'Luruskan') + '</div>' + geser('Miring', 'm', -s.MIRING, s.MIRING, E.m, der, .1)
        : alat === 'warna' ? '<div class="sce-f" role="group" aria-label="Pilihan warna">' + ScanOlah.SARING.map(function (x) { return '<button type="button" class="keping' + (E.f === x[0] ? ' aktif' : '') + '" data-e="saring" data-n="' + x[0] + '" aria-pressed="' + (E.f === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + geser('Terang', 't', -60, 60, E.t, tanda) + geser('Kontras', 'kt', -100, 100, E.kt, tanda) + (E.f === 'hitam' ? '' : geser('Ketajaman', 'tj', 0, 100, E.tj, persen))
        : alat === 'noda' ? '<p class="ket">Usap noda, jari, atau bayangan. Bagian itu diganti warna kertasnya.</p>' + geser('Kuas', 'kuas', 6, 90, kuas, function (v) { return v < 16 ? 'Kecil' : v < 40 ? 'Sedang' : 'Besar'; }) + geser('Bersihkan pinggir', 'rp', 0, 80, Math.round(E.rp * 1000), piksel, 2)
        : '<p class="ket">' + (E.tb.some(function (b) { return b.j === 't'; }) ? 'Geser kotaknya, atau tarik pojoknya untuk mengubah ukuran.' : 'Tarik kotak di atas data yang tidak boleh terbaca, misalnya NIK.') + '</p><div class="baris"><span class="sce-f" role="group" aria-label="Warna penutup">' + ['Hitam', 'Warna kertas'].map(function (t, i) { return '<button type="button" class="keping' + (wt === i ? ' aktif' : '') + '" data-e="wt" data-n="' + i + '" aria-pressed="' + (wt === i) + '">' + t + '</button>'; }).join('') + '</span>' + TB('buang', 'delete', 'Hapus', '', !E.tb[pil]) + '</div>';
      if (jadi) A.insertAdjacentHTML('beforeend', '<p class="ket sce-g">' + ik('info') + 'Halaman ini akan menjadi gambar, jadi tulisannya tidak bisa disalin lagi.</p>');
      A.insertAdjacentHTML('beforeend', '<div class="sce-k">' + (/^(potong|putar|warna)$/.test(alat) ? untukSemua(alat) : '') + '<button type="button" class="edf-k" data-e="semula"' + (s.tulis(E) === s.tulis(s.semula(h)) ? ' disabled' : '') + '>' + ik('restore') + 'Kembalikan semula</button></div>'); ukur();
    };
    var catat = function (lama) { if (lama === s.tulis(E)) return; jejak.push(lama); if (jejak.length > 60) jejak.shift(); }, ubah = function (fn, olah) { var l = s.tulis(E); fn(); catat(l); if (olah) olah(); panel(); segar(); },
      kembali = function (l) { var a = E; E = JSON.parse(l); pil = -1; if (s.tulis(a.q) !== s.tulis(E.q)) lurus(); else warna(); panel(); segar(); },
      zoom = function (z, x, y) { if (!C) return; var L = letak(), px = x == null ? cw / 2 : x, py = y == null ? ch / 2 : y, q = [(px - L.ox) / L.S, (py - L.oy) / L.S]; Z.s = Math.max(1, Math.min(8, z)); L = letak(); Z.x += px - (L.ox + q[0] * L.S); Z.y += py - (L.oy + q[1] * L.S); segar(); };

    /* ---------- jari dan tetikus */
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, jarak = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, dalam = function (p, q) { var k = 0; for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4]; k += (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0 ? 1 : -1; } return Math.abs(k) === 4; }, segi = function (a, b) { return [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])], [Math.min(a[0], b[0]), Math.max(a[1], b[1])]]; },
      batal = function () { if (g && g.lama) E = JSON.parse(g.lama); if (g && g.t === 'baru') pil = -1; g = gores = null; },
      mulai = function (p, mouse) {
        var L = letak(), r = mouse ? 14 : 28, i; g = { p: p, x: Z.x, y: Z.y, lama: s.tulis(E) };
        if (alat === 'potong') {
          var w = L.f.w * L.S, t = L.f.h * L.S, a = L.ox + E.k[0] * w, b = L.oy + E.k[1] * t, c = L.ox + E.k[2] * w, d = L.oy + E.k[3] * t, dy = p[1] > b - r && p[1] < d + r, dx = p[0] > a - r && p[0] < c + r, dekat = function (u, x, y) { var m = Math.abs(u - x), n = Math.abs(u - y); return Math.min(m, n) > r ? 0 : m <= n ? 1 : 2; }, m = dy ? dekat(p[0], a, c) : 0, n = dx ? dekat(p[1], b, d) : 0;
          g.t = (m ? 'k' + 'in'[m - 1] : '') + (n ? 'ab'[n - 1] : ''); if (!g.t) g.t = dx && dy && !s.utuh(E.k) ? 'geser' : 'layar'; g.k = E.k.slice(); g.w = w; g.h = t;
        } else if (alat === 'noda') { g.t = 'gores'; gores = [p]; segar(); }
        else if (alat === 'tutup') {
          var B = E.tb[pil], q; if (B) { q = kotakLayar(L, B); var jr = q.map(function (x) { return jarak(p, x); }), mn = Math.min.apply(0, jr); if (mn <= r) { i = jr.indexOf(mn); g.t = 'ukur'; g.i = pil; g.lwn = q[(i + 2) % 4]; return; } }
          for (i = E.tb.length - 1; i >= 0; i--) if (E.tb[i].j === 't' && dalam(p, q = kotakLayar(L, E.tb[i]))) break; if (i > -1) { pil = i; wt = E.tb[i].w; g.t = 'pindah'; g.i = i; g.q = q; panel(); segar(); } else { pil = -1; g.t = 'baru'; panel(); segar(); }
        } else g.t = 'layar';
      },
      gerak = function (p) {
        var L = letak(), dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (g.t === 'gores') { if (jarak(p, gores[gores.length - 1]) > 2.5 && gores.length < 1500) { gores.push(p); segar(); } return; } if (!g.jalan && Math.abs(dx) + Math.abs(dy) < 5) return; g.jalan = true;
        if (g.t === 'layar') { Z.x = g.x + dx; Z.y = g.y + dy; }
        else if (alat === 'potong') { var k = g.k.slice(), u = dx / g.w, v = dy / g.h, mx = Math.min(.9, 36 / g.w), my = Math.min(.9, 36 / g.h); if (g.t === 'geser') { u = Math.max(-k[0], Math.min(1 - k[2], u)); v = Math.max(-k[1], Math.min(1 - k[3], v)); k = [k[0] + u, k[1] + v, k[2] + u, k[3] + v]; } else { if (/ki/.test(g.t)) k[0] = Math.max(0, Math.min(k[2] - mx, k[0] + u)); if (/kn/.test(g.t)) k[2] = Math.min(1, Math.max(k[0] + mx, k[2] + u)); if (/a/.test(g.t)) k[1] = Math.max(0, Math.min(k[3] - my, k[1] + v)); if (/b/.test(g.t)) k[3] = Math.min(1, Math.max(k[1] + my, k[3] + v)); } E.k = k; }
        else if (g.t === 'pindah') E.tb[g.i] = Object.assign({}, E.tb[g.i], { p: dariLayar(L, g.q.map(function (x) { return [x[0] + dx, x[1] + dy]; })) });
        else if (g.t === 'ukur') E.tb[g.i] = Object.assign({}, E.tb[g.i], { p: dariLayar(L, segi(g.lwn, p)) });
        else if (g.t === 'baru') { if (E.tb.length >= 200) return; var b = { j: 't', w: wt, p: dariLayar(L, segi(g.p, p)) }; if (g.i == null) g.i = pil = E.tb.push(b) - 1; else E.tb[g.i] = b; }
        segar();
      },
      selesai = function (p) {
        var q = g, L = letak(), a = gores; g = gores = null; if (!q) return;
        if (q.t === 'gores') { var M = peta(), t = tebal(L), o = [a[0]]; a.forEach(function (x, i) { if (jarak(x, o[o.length - 1]) > Math.max(2.5, t * .16) || i === a.length - 1) o.push(x); }); if (E.tb.length < 200) E.tb.push({ j: 'n', u: Math.round(kuas) / 1000, p: o.map(function (x) { return M.dari(keHal(L, x)); }) }); else roti('Terlalu banyak usapan di satu halaman.', 'err'); }
        else if (q.t === 'baru' && q.i != null) { var z = kotakLayar(L, E.tb[q.i]); if (jarak(z[0], z[1]) < 8 || jarak(z[1], z[2]) < 6) { E.tb.splice(q.i, 1); pil = -1; } }
        else if (q.t === 'baru' && !q.jalan) { var v = L.v, f = [(p[0] - L.ox) / L.S, (p[1] - L.oy) / L.S]; if (f[0] > v[0] && f[0] < v[2] && f[1] > v[1] && f[1] < v[3]) pil = E.tb.push({ j: 't', w: wt, p: dariLayar(L, segi([p[0] - 60, p[1] - 14], [p[0] + 60, p[1] + 14])) }) - 1; }
        if (q.t !== 'layar') { catat(q.lama); if (alat !== 'potong') tambal(); } panel(); segar();
      };
    cv.addEventListener('pointerdown', function (e) { if (sibuk || !C || e.button) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } jari[e.pointerId] = pos(e); var a = Object.keys(jari); if (a.length === 2) { batal(); panel(); segar(); var p = jari[a[0]], q = jari[a[1]]; cubit = { a: a, d: Math.max(20, jarak(p, q)), z: Z.s, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }; } else if (a.length === 1) mulai(jari[e.pointerId], e.pointerType === 'mouse'); });
    ['touchstart', 'touchmove'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });          // tanpa ini browser HP mengira halamannya sedang digulir
    cv.addEventListener('pointermove', function (e) { if (!jari[e.pointerId]) return; jari[e.pointerId] = pos(e); if (cubit) { var p = jari[cubit.a[0]], q = jari[cubit.a[1]]; if (!p || !q) return; var m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; Z.x += m[0] - cubit.m[0]; Z.y += m[1] - cubit.m[1]; cubit.m = m; zoom(cubit.z * jarak(p, q) / cubit.d, m[0], m[1]); } else if (g) gerak(jari[e.pointerId]); });
    var lepas = function (e) { if (!jari[e.pointerId]) return; var p = jari[e.pointerId]; delete jari[e.pointerId]; if (cubit) { if (!Object.keys(jari).length) cubit = null; return; } if (e.type === 'pointercancel') { batal(); panel(); segar(); } else selesai(p); };
    cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); }); cv.addEventListener('wheel', function (e) { if (!C) return; e.preventDefault(); var p = pos(e); zoom(Z.s * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), p[0], p[1]); }, { passive: false });

    /* ---------- menyimpan ke susunan */
    var berubah = function () { return !!E && (s.tulis(E) !== mula || Object.keys(semua).some(function (k) { return semua[k]; })); };
    /** Rasio halaman jadi, supaya letaknya di kertas langsung benar sebelum gambarnya selesai diolah. */
    var satu = function (x, e, l) {          // x: halaman, e: pengaturannya. Mengembalikan janji halaman yang sudah jadi (bisa diganti: PDF menjadi gambar atau sebaliknya)
      var i = S.hal.indexOf(x), jadi = x.j === 'pdf' && s.perluGambar(e) ? U.jadiFoto(x) : Promise.resolve(x.j === 'foto' && x.asal && !s.perluGambar(e) ? U.jadiPdf(x) : x); return jadi.then(function (y) { s.pasang(y, e); if (l) y.l = l; if (y !== x) { S.hal[i] = y; if (U.url[x.id]) { U.url[y.id] = U.url[x.id]; delete U.url[x.id]; } if (U.pilih === x.id) U.pilih = y.id; } return y; });
    };
    var terapkan = function () {
      if (!berubah()) return Promise.resolve(h); var e = E, f = bingkai(), l = (e.k[2] - e.k[0]) * f.w / ((e.k[3] - e.k[1]) * f.h), dr = ((e.r - awalR) % 4 + 4) % 4, pdf = h.j === 'pdf' || h.asal, W = semua, lain = !Object.keys(W).some(function (k) { return W[k]; }) ? [] : S.hal.filter(function (x) { return x !== h && (x.j === 'pdf' || x.b); }), n = lain.length, berat = W.warna && pdf && n > 1; sibuk = true; panel();
      if (berat) Layar.buka({ persen: 0, judul: 'Menerapkan ke semua halaman', ket: 'Mohon tunggu.', tombol: [] });
      return satu(h, e, l).then(function (y) {
        h = y; U.pilih = y.id; U.olah(y, true); return lain.reduce(function (p, x, i) { return p.then(function () {
          var o = s.baca(x), a = s.tulis(o), lx = x.l; if (W.putar && dr) { o.r = (o.r + dr) % 4; o.k = ScanOlah.putarK(o.k, dr); if (dr % 2) lx = 1 / lx; } if (W.potong) { lx = lx / ((o.k[2] - o.k[0]) / (o.k[3] - o.k[1])) * ((e.k[2] - e.k[0]) / (e.k[3] - e.k[1])); o.k = e.k.slice(); } if (W.warna && (pdf || x.j === 'foto')) { o.f = e.f; o.t = e.t; o.kt = e.kt; o.tj = e.tj; } if (s.tulis(o) === a) return null;
          return satu(x, o, lx).then(function (z) { U.olah(z); if (berat && Layar.el) Layar.isi({ persen: (i + 1) / n * 100, judul: 'Menerapkan ke semua halaman', ket: (i + 1) + ' dari ' + n, tombol: [] }); return jeda(0); });
        }); }, Promise.resolve());
      }).then(function () { if (W.warna && h.j === 'foto' && !h.asal) S.f = h.f; if (berat) Layar.tutup(); sibuk = false; U.berubah(); return h; }, function (er) { if (berat) Layar.tutup(); sibuk = false; panel(); roti('Belum bisa dipakai. ' + (er && er.message || ''), 'err'); throw er; });
    };
    var pindah = function (d) { var i = S.hal.indexOf(h) + d; if (sibuk || !S.hal[i]) return; terapkan().then(function () { h = S.hal[i]; if (!h || !el.isConnected) return tutup(); if (h.j === 'foto' && !h.b) { roti('Halaman berikutnya masih disiapkan.'); return tutup(); } U.pilih = h.id; muat(); }, function () { }); };
    var tutup = function () { if (!el.isConnected) return; no++; clearTimeout(jam); el.remove(); document.body.classList.remove('ada-sce'); s.el = s._mundur = null; [P, F, C].forEach(bebas); P = F = C = src = null; document.removeEventListener('keydown', tek, true); window.removeEventListener('resize', ukur); window.removeEventListener('pindah', tutup); if (U.S === S && U.el && U.el.isConnected) { U.gambar(); var a = $('.ss-l.aktif', U.el); if (a) a.scrollIntoView({ block: 'nearest' }); } if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); };
    var batalkan = s._mundur = function () { if (sibuk && C) return; if (!C || !berubah()) return tutup(); tanya('Buang hasil edit?', 'Perubahan di halaman ini belum dipakai.', 'Buang', 'merah').then(function (y) { if (y) tutup(); }); };
    var tek = function (e) { if ($('.sud,.lembar') || Layar.el) return; if (e.key === 'Escape') { e.stopPropagation(); batalkan(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && jejak.length && !sibuk) { e.preventDefault(); kembali(jejak.pop()); } else if ((e.key === 'Delete' || e.key === 'Backspace') && alat === 'tutup' && E && E.tb[pil]) { e.preventDefault(); ubah(function () { E.tb = E.tb.filter(function (b, i) { return i !== pil; }); pil = -1; }, tambal); } };

    /* ---------- tombol dan penggeser */
    var tegak = function () { return ScanOlah.bingkai(salin(C, 900), { r: E.r, m: E.m }); };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-e]'); if (!b || b.disabled) return; var a = b.dataset.e; if (a === 'tutup') return batalkan(); if (sibuk) return;
      if (a === 'pakai') terapkan().then(tutup, function () { }); else if (a === 'lalu') pindah(-1); else if (a === 'lanjut') pindah(1); else if (a === 'urung') { if (jejak.length) kembali(jejak.pop()); } else if (a === 'z+') zoom(Z.s * 1.5); else if (a === 'z-') zoom(Z.s / 1.5);
      else if (a === 'alat') { if (b.dataset.n === 'sudut') return ScanSudut.buka(src, { q: E.q, r: E.r }, function (q, r) { ubah(function () { var sama = s.tulis(q) === s.tulis(E.q); E.k = sama ? ScanOlah.putarK(E.k, r - E.r) : [0, 0, 1, 1]; E.q = q; E.r = r; }, lurus); }); alat = b.dataset.n; simpanL('scn_edit', alat); pil = -1; Z = { s: 1, x: 0, y: 0 }; panel(); segar(); }
      else if (a === 'p-utuh') ubah(function () { E.k = [0, 0, 1, 1]; }); else if (a === 'p-oto') { var c = tegak(), k = s.potongOto(c); bebas(c); if (!k) return roti('Halamannya kosong, jadi tidak ada yang dipotong.', 'err'); if (s.utuh(k)) roti('Isinya sudah memenuhi halaman.'); ubah(function () { E.k = k; }); }
      else if (a === 'kiri' || a === 'kanan') ubah(function () { var d = a === 'kanan' ? 1 : 3; E.r = (E.r + d) % 4; E.k = ScanOlah.putarK(E.k, d); }); else if (a === 'm-oto') { var d = ScanOlah.bingkai(salin(C, 900), { r: E.r }), m = s.miringOto(d); bebas(d); if (Math.abs(m - E.m) < .15) return roti(m || E.m ? 'Barisnya sudah lurus.' : 'Barisnya sudah lurus, atau tulisannya terlalu sedikit untuk dibaca.'); ubah(function () { E.m = m; }, tambal); }
      else if (a === 'saring') ubah(function () { E.f = b.dataset.n; if (h.j === 'pdf' && !E.tj && E.f !== 'asli') E.tj = 50; }, warna); else if (a === 'wt') { wt = Number(b.dataset.n); if (E.tb[pil]) ubah(function () { E.tb = E.tb.map(function (x, i) { return i === pil ? Object.assign({}, x, { w: wt }) : x; }); }, tambal); else panel(); }
      else if (a === 'buang') ubah(function () { E.tb = E.tb.filter(function (x, i) { return i !== pil; }); pil = -1; }, tambal); else if (a === 'semula') ubah(function () { var q = E.q; E = s.semula(h); pil = -1; if (s.tulis(q) !== s.tulis(E.q)) lurus(); else warna(); });
    });
    var lama = null; el.addEventListener('input', function (e) {
      var i = e.target, n = i.name, v = Number(i.value), o = i.parentNode.querySelector('output'); if (n === 'semua') { semua[alat] = i.checked; return; } if (sibuk || i.type !== 'range') return; if (n === 'kuas') { kuas = v; s._lihatKuas = true; o.textContent = v < 16 ? 'Kecil' : v < 40 ? 'Sedang' : 'Besar'; return segar(); }
      if (lama === null) lama = s.tulis(E); if (n === 'm') { E.m = Math.abs(v) < .15 ? 0 : v; kisi = true; o.textContent = der(E.m); if (E.m && s._pojok === '#fff') s._pojok = ScanOlah._warna(C); segar(); } else if (n === 'rp') { E.rp = v / 1000; o.textContent = piksel(v); pelan(tambal); } else { E[n] = v; o.textContent = n === 'tj' ? persen(v) : tanda(v); pelan(warna); }
    });
    el.addEventListener('change', function (e) { if (e.target.type !== 'range') return; if (e.target.name === 'kuas') { simpanL('scn_kuas', kuas); s._lihatKuas = false; return segar(); } if (lama !== null) { catat(lama); lama = null; } kisi = false; if (sibuk) return; clearTimeout(jam); if (e.target.name === 'rp') tambal(); else if (e.target.name !== 'm') warna(); panel(); segar(); });
    window.addEventListener('resize', ukur); window.addEventListener('pindah', tutup); document.addEventListener('keydown', tek, true); ukur(); muat();
  }
};
