/* ==========================================================================
   edit-foto.js — putar, luruskan, potong, dan samarkan foto laporan.
   Dimuat saat pertama dibuka dari Live Preview. Semua diolah di perangkat ini dari foto ASLI, jadi mutunya tidak turun walau
   diedit berkali-kali dan kotak samar bisa dilepas lagi. Yang disimpan ke server: gambar jadinya dan pengaturannya.
   E = {q: putaran 90° (0-3), m: kemiringan (derajat), k: [kiri, atas, kanan, bawah] potongan, s: [{x, y, w, h, a}] kotak samar}
   k = pecahan bingkai (foto sesudah diputar). s = pecahan foto asli (w dan h per LEBAR foto), a = sudut kotak (radian): kotaknya
   menempel pada wajahnya, jadi tidak bergeser bila fotonya diputar atau dipotong sesudahnya.
   ========================================================================== */
'use strict';
var EditFoto = {
  SISI: 1600, SUDUT: 20, BLOK: 6, PEG: 26,
  awal: function () { return { q: 0, m: 0, k: [0, 0, 1, 1], s: [] }; },
  urai: function (t) {
    var d = this.awal(), o, n = function (v, a, b, c) { v = Number(v); return isFinite(v) ? Math.min(b, Math.max(a, v)) : c; }; try { o = JSON.parse(t || '{}') || {}; } catch (e) { return d; }
    d.q = ((Math.round(n(o.q, -8, 8, 0)) % 4) + 4) % 4; d.m = n(o.m, -this.SUDUT, this.SUDUT, 0); if (Array.isArray(o.k) && o.k.length === 4) { var k = o.k.map(function (v, i) { return n(v, 0, 1, i > 1 ? 1 : 0); }); if (k[2] - k[0] > .02 && k[3] - k[1] > .02) d.k = k; }
    d.s = (Array.isArray(o.s) ? o.s : []).slice(0, 60).map(function (b) { b = b || {}; return { x: n(b.x, -1, 2, .5), y: n(b.y, -1, 2, .5), w: n(b.w, .002, 3, .1), h: n(b.h, .002, 3, .1), a: n(b.a, -10, 10, 0) }; }); return d;
  },
  tulis: function (E) { var r = function (v) { return Math.round(v * 1e5) / 1e5; }; return JSON.stringify({ q: E.q, m: r(E.m), k: E.k.map(r), s: E.s.map(function (b) { return { x: r(b.x), y: r(b.y), w: r(b.w), h: r(b.h), a: r(b.a) }; }) }); },
  polos: function (E) { return !E.q && Math.abs(E.m) < .01 && !E.s.length && E.k[0] < .002 && E.k[1] < .002 && E.k[2] > .998 && E.k[3] > .998; },
  /** Ukuran bingkai dalam piksel foto asli. Foto yang diluruskan sedikit membesar sehingga tidak ada pojok kosong. */
  bingkai: function (E, W, H) { var g = E.q % 2, w = g ? H : W, h = g ? W : H, m = Math.abs(E.m) * Math.PI / 180, z = 1 / (Math.cos(m) + Math.sin(m) * Math.max(w / h, h / w)); return { w: w * z, h: h * z, a: (E.q * 90 + E.m) * Math.PI / 180 }; },
  /** Isi kotak samar: diratakan menjadi paling banyak 6 titik warna. Rinciannya benar-benar hilang, bukan sekadar ditutupi. */
  samar: function (foto, b) {
    var W = foto.width, H = foto.height, w = b.w * W, h = b.h * W, p = Math.max(w, h), nx = Math.max(2, Math.round(w / p * this.BLOK)), ny = Math.max(2, Math.round(h / p * this.BLOK)), c = document.createElement('canvas'), g, i; c.width = nx * 16; c.height = ny * 16; g = c.getContext('2d'); g.fillStyle = '#8a93a8'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high'; g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2); g.rotate(-b.a); g.translate(-b.x * W, -b.y * H); g.drawImage(foto, 0, 0);
    for (i = 0; i < 4; i++) { var d = document.createElement('canvas'), q; d.width = c.width / 2; d.height = c.height / 2; q = d.getContext('2d'); q.drawImage(c, 0, 0, d.width, d.height); c = d; } return c;
  },
  /** Gambar foto beserta kotak samarnya. Titik bingkai (x, y) jatuh di (ox + x*S, oy + y*S). */
  gambar: function (g, foto, E, S, ox, oy, T) {
    var W = foto.width, H = foto.height, F = this.bingkai(E, W, H), s = this; g.save(); g.transform(S, 0, 0, S, ox, oy); g.translate(F.w / 2, F.h / 2); g.rotate(F.a); g.translate(-W / 2, -H / 2); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(foto, 0, 0);
    E.s.forEach(function (b) { var kk = [b.x, b.y, b.w, b.h, b.a].join(), t = T && T[kk] || s.samar(foto, b); if (T) T[kk] = t; g.save(); g.translate(b.x * W, b.y * H); g.rotate(b.a); g.drawImage(t, -b.w * W / 2, -b.h * W / 2, b.w * W, b.h * W); g.restore(); }); g.restore();
  },
  /** {data, kecil, r: lebar/tinggi} */
  hasil: function (foto, E) {
    var F = this.bingkai(E, foto.width, foto.height), w = (E.k[2] - E.k[0]) * F.w, h = (E.k[3] - E.k[1]) * F.h, S = Math.min(1, this.SISI / Math.max(w, h)), c = document.createElement('canvas'), g, q = .88, d; c.width = Math.max(1, Math.round(w * S)); c.height = Math.max(1, Math.round(h * S)); g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    this.gambar(g, foto, E, S, -E.k[0] * F.w * S, -E.k[1] * F.h * S); d = c.toDataURL('image/jpeg', q); while (d.length * .75 > 7e5 && q > .6) { q -= .08; d = c.toDataURL('image/jpeg', q); }
    var k = document.createElement('canvas'), n = Math.min(c.width, c.height); k.width = k.height = 160; k.getContext('2d').drawImage(c, (c.width - n) / 2, (c.height - n) / 2, n, n, 0, 0, 160, 160); return { data: d, kecil: k.toDataURL('image/jpeg', .7), r: c.width / c.height };
  },

  /** o: {src, ubah, diedit, judul, simpan({data, kecil, r, ubah}) -> Promise, kembali() -> Promise} */
  buka: function (o) {
    var s = this, el = document.createElement('div'), foto = null, E = s.urai(o.ubah), mula = s.tulis(E), jejak = [], alat = 'putar', pil = -1, Z = { s: 1, x: 0, y: 0 }, T = {}, jari = {}, g = null, cubit = null, kisi = false, tunda = 0, sebelum = document.activeElement;
    var ALAT = [['putar', 'putar_kanan', 'Putar'], ['potong', 'potong', 'Potong'], ['samar', 'samar', 'Samarkan']];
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

    var lukis = function () {
      tunda = 0; if (!foto || !el.isConnected) return; var L = letak(), v = L.v; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cw, ch); var x0 = L.ox + v[0] * L.S, y0 = L.oy + v[1] * L.S, x1 = L.ox + v[2] * L.S, y1 = L.oy + v[3] * L.S;
      cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip(); s.gambar(cx, foto, E, L.S, L.ox, L.oy, T); cx.restore();
      if (alat === 'putar' && kisi) { cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 1; cx.beginPath(); for (var i = 1; i < 6; i++) { var gx = x0 + (x1 - x0) * i / 6, gy = y0 + (y1 - y0) * i / 6; cx.moveTo(gx, y0); cx.lineTo(gx, y1); cx.moveTo(x0, gy); cx.lineTo(x1, gy); } cx.stroke(); }
      if (alat === 'potong') {
        var kx = x0 + (x1 - x0) * E.k[0], ky = y0 + (y1 - y0) * E.k[1], kw = (x1 - x0) * (E.k[2] - E.k[0]), kh = (y1 - y0) * (E.k[3] - E.k[1]); cx.fillStyle = 'rgba(8,12,24,.66)'; cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.rect(kx, ky, kw, kh); cx.fill('evenodd');
        cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 1; cx.beginPath(); for (var j = 1; j < 3; j++) { cx.moveTo(kx + kw * j / 3, ky); cx.lineTo(kx + kw * j / 3, ky + kh); cx.moveTo(kx, ky + kh * j / 3); cx.lineTo(kx + kw, ky + kh * j / 3); } cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(kx, ky, kw, kh);
        cx.lineWidth = 5; cx.lineCap = 'round'; var t = Math.min(22, kw / 3, kh / 3); cx.beginPath(); [[kx, ky, 1, 1], [kx + kw, ky, -1, 1], [kx + kw, ky + kh, -1, -1], [kx, ky + kh, 1, -1]].forEach(function (q) { cx.moveTo(q[0] + q[2] * t, q[1]); cx.lineTo(q[0], q[1]); cx.lineTo(q[0], q[1] + q[3] * t); }); [[kx + kw / 2, ky, 1, 0], [kx + kw / 2, ky + kh, 1, 0], [kx, ky + kh / 2, 0, 1], [kx + kw, ky + kh / 2, 0, 1]].forEach(function (q) { cx.moveTo(q[0] - q[2] * t / 2, q[1] - q[3] * t / 2); cx.lineTo(q[0] + q[2] * t / 2, q[1] + q[3] * t / 2); }); cx.stroke();
      }
      if (alat === 'samar') E.s.forEach(function (b, n) { var p = pojok(L, b), ini = n === pil; cx.beginPath(); p.forEach(function (q, i) { if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.closePath(); cx.lineWidth = ini ? 2 : 1.5; cx.strokeStyle = 'rgba(8,12,24,.55)'; cx.setLineDash([]); cx.stroke(); cx.strokeStyle = '#fff'; cx.setLineDash(ini ? [] : [5, 4]); cx.stroke(); cx.setLineDash([]); if (ini) p.forEach(function (q) { cx.beginPath(); cx.arc(q[0], q[1], 7, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#0A00B4'; cx.lineWidth = 2.5; cx.stroke(); }); });
    }, segar = function () { if (!tunda) tunda = requestAnimationFrame(lukis); },
      ukur = function () { var r = cv.parentNode.getBoundingClientRect(); if (r.width === cw && r.height === ch) return; cw = r.width; ch = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; segar(); };

    /* ---------- panel ---------- */
    var angkaM = function () { return E.m.toFixed(1).replace('.', ',').replace(/,0$/, '') + '°'; },
      panel = function () {
        var a = $('.edf-a', el); $$('nav button', el).forEach(function (b) { var y = b.dataset.n === alat; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); });
        a.innerHTML = alat === 'putar' ? '<div class="baris"><button type="button" class="btn garis kecil" data-e="kiri">' + ik('putar_kiri') + 'Putar kiri</button><button type="button" class="btn garis kecil" data-e="kanan">' + ik('putar_kanan') + 'Putar kanan</button></div><label class="edf-l"><span>Luruskan</span><input type="range" min="-' + s.SUDUT + '" max="' + s.SUDUT + '" step="0.5" value="' + E.m + '" aria-label="Luruskan foto yang miring"><output>' + angkaM() + '</output></label>'
          : alat === 'potong' ? '<p class="ket">Geser tepi atau pojok bingkai. Yang gelap tidak ikut dicetak.</p><div class="baris"><button type="button" class="btn garis kecil" data-e="utuh"' + (E.k.join() === '0,0,1,1' ? ' disabled' : '') + '>' + ik('layar_penuh') + 'Tampilkan utuh</button></div>'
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
      batal = function () { if (g) { E = s.urai(g.lama); pil = Math.min(pil, E.s.length - 1); g = null; } },
      mulai = function (p, mouse) {
        var L = letak(), r = mouse ? 14 : s.PEG, lama = s.tulis(E); g = { p: p, lama: lama, x: Z.x, y: Z.y };
        if (alat === 'potong') { var x0 = L.ox, y0 = L.oy, w = L.f.w * L.S, h = L.f.h * L.S, a = x0 + E.k[0] * w, b = y0 + E.k[1] * h, c = x0 + E.k[2] * w, d = y0 + E.k[3] * h, dk = function (u, v) { return Math.abs(u - v) <= r; }, dy = p[1] > b - r && p[1] < d + r, dx = p[0] > a - r && p[0] < c + r; g.t = ''; if (dy) { var ki = dk(p[0], a), ka = dk(p[0], c); if (ki && ka) { if (Math.abs(p[0] - a) < Math.abs(p[0] - c)) ka = false; else ki = false; } g.t += ki ? 'k' : ka ? 'n' : ''; } if (dx) { var at = dk(p[1], b), bw = dk(p[1], d); if (at && bw) { if (Math.abs(p[1] - b) < Math.abs(p[1] - d)) bw = false; else at = false; } g.t += at ? 'a' : bw ? 'b' : ''; } if (!g.t) g.t = dx && dy ? 'geser' : 'layar'; g.k = E.k.slice(); g.w = w; g.h = h; }
        else if (alat === 'samar') {
          var n = -1, i; if (pil > -1) { var pj = pojok(L, E.s[pil]), t = pj.map(function (q) { return jarak(p, q); }), m = Math.min.apply(0, t); if (m <= r) { g.t = 'ukur'; i = t.indexOf(m); g.lwn = keFoto(L, pj[(i + 2) % 4][0], pj[(i + 2) % 4][1]); g.i = pil; return; } if (dalam(p, pj)) n = pil; }
          for (i = E.s.length - 1; n < 0 && i >= 0; i--) if (dalam(p, pojok(L, E.s[i]))) n = i; if (n > -1) { pil = n; g.t = 'pindah'; g.i = n; g.b = Object.assign({}, E.s[n]); g.o = keFoto(L, p[0], p[1]); panel(); segar(); } else g.t = 'baru';
        } else g.t = 'layar';
      },
      kotak = function (a, b, sudut) { /* dua pojok berhadapan (piksel foto asli) -> kotak bersudut a */ var W = foto.width, c = Math.cos(-sudut), d = Math.sin(-sudut), u = b[0] - a[0], v = b[1] - a[1]; return { x: (a[0] + b[0]) / 2 / W, y: (a[1] + b[1]) / 2 / foto.height, w: Math.max(6, Math.abs(u * c - v * d)) / W, h: Math.max(6, Math.abs(u * d + v * c)) / W, a: sudut }; },
      gerak = function (p) {
        var L = letak(), dx = p[0] - g.p[0], dy = p[1] - g.p[1]; if (!g.jalan && Math.abs(dx) + Math.abs(dy) < 6) return; g.jalan = true;
        if (g.t === 'layar') { Z.x = g.x + dx; Z.y = g.y + dy; }
        else if (alat === 'potong') { var k = g.k.slice(), u = dx / g.w, v = dy / g.h, mx = Math.min(.9, 44 / g.w), my = Math.min(.9, 44 / g.h); if (g.t === 'geser') { u = Math.max(-k[0], Math.min(1 - k[2], u)); v = Math.max(-k[1], Math.min(1 - k[3], v)); k = [k[0] + u, k[1] + v, k[2] + u, k[3] + v]; } else { if (/k/.test(g.t)) k[0] = Math.max(0, Math.min(k[2] - mx, k[0] + u)); if (/n/.test(g.t)) k[2] = Math.min(1, Math.max(k[0] + mx, k[2] + u)); if (/a/.test(g.t)) k[1] = Math.max(0, Math.min(k[3] - my, k[1] + v)); if (/b/.test(g.t)) k[3] = Math.min(1, Math.max(k[1] + my, k[3] + v)); } E.k = k; }
        else if (g.t === 'pindah') { var q = keFoto(L, p[0], p[1]); E.s[g.i] = Object.assign({}, g.b, { x: g.b.x + (q[0] - g.o[0]) / foto.width, y: g.b.y + (q[1] - g.o[1]) / foto.height }); }
        else if (g.t === 'ukur') E.s[g.i] = kotak(g.lwn, keFoto(L, p[0], p[1]), E.s[g.i].a);
        else if (g.t === 'baru') { var b = kotak(keFoto(L, g.p[0], g.p[1]), keFoto(L, p[0], p[1]), -L.f.a); if (g.i === undefined) { if (E.s.length >= 60) return; g.i = pil = E.s.push(b) - 1; } else E.s[g.i] = b; }
        segar();
      },
      selesai = function (p) {
        var q = g; g = null; if (!q) return; if (q.t === 'baru') { var L = letak(), v = tampak(L.f), f = [(p[0] - L.ox) / L.S, (p[1] - L.oy) / L.S]; if (q.i === undefined && f[0] > v[0] && f[0] < v[2] && f[1] > v[1] && f[1] < v[3] && E.s.length < 60) { var c = keFoto(L, p[0], p[1]), u = 58 / L.S / foto.width; pil = E.s.push({ x: c[0] / foto.width, y: c[1] / foto.height, w: u, h: u, a: -L.f.a }) - 1; } else if (q.i !== undefined && Math.max(E.s[q.i].w, E.s[q.i].h) * foto.width * L.S < 12) { E.s.splice(q.i, 1); pil = -1; } }
        if (E.s.length || q.t !== 'layar') catat(q.lama); panel(); segar();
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
        kiri: function () { ubah(function () { var k = E.k; E.q = (E.q + 3) % 4; E.k = [k[1], 1 - k[2], k[3], 1 - k[0]]; Z = { s: 1, x: 0, y: 0 }; }); }, kanan: function () { ubah(function () { var k = E.k; E.q = (E.q + 1) % 4; E.k = [1 - k[3], k[0], 1 - k[1], k[2]]; Z = { s: 1, x: 0, y: 0 }; }); },
        utuh: function () { ubah(function () { E.k = [0, 0, 1, 1]; }); }, lepas: function () { if (pil > -1) ubah(function () { E.s.splice(pil, 1); pil = E.s.length - 1; }); }, 'z+': function () { zoom(Z.s * 1.6); }, 'z-': function () { zoom(Z.s / 1.6); },
        urung: function () { var l = jejak.pop(); if (!l) return; E = s.urai(l); pil = Math.min(pil, E.s.length - 1); panel(); segar(); },
        asli: function () { if (!o.diedit) return ubah(function () { E = s.awal(); pil = -1; }); tanya('Kembalikan foto asli?', 'Putaran, potongan, dan semua kotak samar pada foto ini dilepas. Wajah atau plat nomor yang disamarkan akan terlihat lagi di laporan.', 'Kembalikan').then(function (y) { if (y) jalan(o.kembali(), 'Mengembalikan foto asli…'); }); },
        simpan: function () { if (!foto || s.tulis(E) === mula) return; if (s.polos(E) && o.diedit) return aksi.asli(); jalan(new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { var h = s.hasil(foto, E); h.ubah = s.tulis(E); return o.simpan(h); }), 'Menyimpan foto…'); }
      };
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-e]'); if (!b || b.disabled || (!foto && b.dataset.e !== 'tutup')) return; aksi[b.dataset.e](b); });
    $('.edf-a', el).addEventListener('input', function (e) { if (e.target.type !== 'range') return; if (!g) g = { t: 'luruskan', lama: s.tulis(E) }; kisi = true; E.m = Math.abs(Number(e.target.value)) < .3 ? 0 : Number(e.target.value); $('output', el).textContent = angkaM(); segar(); });
    $('.edf-a', el).addEventListener('change', function (e) { if (e.target.type !== 'range') return; var q = g; g = null; kisi = false; if (q) catat(q.lama); $('[data-e=urung]', el).disabled = !jejak.length; $('[data-e=simpan]', el).disabled = s.tulis(E) === mula; segar(); });
    var tek = function (e) {
      if ($('.lembar') || !el.isConnected) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keluar(); } else if (kerja || !foto) return; else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); aksi.urung(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && alat === 'samar' && pil > -1 && e.target.type !== 'range') { e.preventDefault(); aksi.lepas(); }
      else if (e.key === 'Tab') { var a = $$('button:not(:disabled),input', el), i = a.indexOf(document.activeElement); if (a.length && (i < 0 || (e.shiftKey ? i === 0 : i === a.length - 1))) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } }
    }; document.addEventListener('keydown', tek, true); window.addEventListener('resize', ukur); window.addEventListener('pindah', tutup); $('[data-e=tutup]', el).focus({ preventScroll: true }); ukur();
    Promise.resolve(o.src).then(function (d) { if (d && d.data) { if (d.ubah) { E = s.urai(d.ubah); mula = s.tulis(E); } d = d.data; } return Gambar.img(d); }).then(function (i) { if (!el.isConnected) return; foto = Gambar.kanvas(i, 2000); pesan.hidden = true; panel(); segar(); }, function (e) { pesan.textContent = 'Foto tidak bisa dibuka. ' + (e && e.message || ''); });
    panel(); return { el: el, tutup: tutup, keadaan: function () { return E; }, lihat: function () { return { L: letak(), pil: pil, z: Z.s }; }, keLayar: function (x, y) { return keLayar(letak(), x * foto.width, y * foto.height); } };
  }
};
