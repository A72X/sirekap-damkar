/* ==========================================================================
   pdf.js — semua PDF disusun di browser (pdf-lib, dimuat saat pertama dipakai):
   laporan + foto, rekap bulanan, SKP, tabel, hasil kuisioner, dan desain studio.
   ========================================================================== */
/** Tata letak foto di kertas A4, dipakai bersama oleh Live Preview dan PDF supaya hasilnya sama persis. Satuan pt.
    Foto mengisi baris sampai penuh (1-4 per baris), dan foto sebaris dibuat sama tinggi tanpa dipotong. */
var Susun = {
  W: 595.28, H: 841.89, M: 36, G: 8, KOP: 16, KOP_BAWAAN: 'LAPORAN DOKUMENTASI KEGIATAN', kode: { 1: 'Full', 2: '50', 3: '33', 4: '25' },
  per: function (u) { u = String(u); return u === '25' ? 4 : u === '33' ? 3 : /^(Full|100|80)$/.test(u) ? 1 : 2; },
  /** Kop selalu satu baris: huruf mengecil bila teksnya panjang. */
  ukuranKop: function (t) { var g = this.g = this.g || document.createElement('canvas').getContext('2d'), z = this.KOP; g.font = 'bold 100px Helvetica, Arial, sans-serif'; return Math.max(6, Math.min(z, (this.W - this.M * 2) / (g.measureText(t).width / 100))); },
  /* Garis hitam sedikit di bawah kop, selebar area foto, hanya di halaman pertama. y dari tepi atas kertas. */
  GARIS: { y: 59, t: 1.5 },
  /* Keterangan foto: Helvetica Z pt, tinggi baris LD, berjarak SELA dari foto. Lebar huruf diambil dari tabel ini (per 1000, mulai spasi),
     bukan diukur browser: huruf bawaan tiap HP berbeda, padahal pergantian barisnya harus sama dengan PDF. */
  Z: 9.5, LD: 12, SELA: 4, HURUF: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  lebar: function (t) { var s = this; return String(t).split('').reduce(function (n, h) { var k = h.charCodeAt(0); if (k > 159) { if (h === '\u2014' || h === '\u2026') return n + 1000; k = h.normalize ? h.normalize('NFD').charCodeAt(0) : 97; } return n + (s.HURUF[k - 32] || 556); }, 0) * this.Z / 1000; },
  rapi: function (t) { return Pdf.aman(t).replace(/\s+/g, ' ').trim(); },
  /** Keterangan -> baris-baris selebar w. Kata yang lebih panjang dari w dipotong per huruf. */
  bungkus: function (t, w) {
    var s = this, out = [], c = ''; t = this.rapi(t); if (!t) return out;
    t.split(' ').forEach(function (k) { var x = c ? c + ' ' + k : k; if (s.lebar(x) <= w) { c = x; return; } if (c) out.push(c); while (s.lebar(k) > w && k.length > 1) { var n = k.length - 1; while (n > 1 && s.lebar(k.slice(0, n)) > w) n--; out.push(k.slice(0, n)); k = k.slice(n); } c = k; }); out.push(c); return out;
  },
  /** foto: [{r: lebar/tinggi, n: 1-4 per baris, gr: kelompok, ket: keterangan}] -> halaman: [[{i, x, y, w, h, b, by, bh}]], y dari tepi atas kertas. Kelompok yang berganti selalu mulai di halaman baru.
      ket tidak diisi = tanpa ruang keterangan. ket '' = ruangnya tetap ada satu baris, supaya kertas di layar dan PDF sama. b = baris tulisan, by = tepi atasnya, bh = tingginya. */
  halaman: function (foto) {
    var s = this, L = this.W - this.M * 2, G = this.G, atas = this.KOP + 25, baris = [], b = null, isi = 0, gr;
    foto.forEach(function (f, i) { var p = 1 / f.n, putus = b && f.gr !== gr; gr = f.gr; if (!b || putus || isi + p > 1.001) { baris.push(b = { a: [], putus: putus }); isi = 0; } b.a.push({ i: i, r: f.r, n: f.n, k: f.ket }); b.isi = isi += p; });
    var ruang = function (q, h) { return q.a.reduce(function (t, f) { return f.k === undefined ? t : Math.max(t, s.SELA + s.LD * Math.max(1, s.bungkus(f.k, f.r * h).length)); }, 0); },          // tinggi keterangan satu baris foto
      muatkan = function (a, m) { var z = 1, i, t, k; for (i = 0; i < 40; i++) { t = k = 0; a.forEach(function (q) { t += q.h; k += ruang(q, q.h * z); }); if (t * z + k <= m + .01) break; z = Math.min(z - .0001, (m - k) / t); } return Math.max(.05, z); };          // foto mengecil, hurufnya tetap: diulang karena foto yang lebih sempit bisa menambah baris
    baris.forEach(function (q) { var k = q.a.length, sr = q.a.reduce(function (t, f) { return t + f.r; }, 0), l = q.isi > .99 ? L - G * (k - 1) : q.a.reduce(function (t, f) { return t + (L - (f.n - 1) * G) / f.n; }, 0); q.h = Math.min(l / sr, k > 1 || q.a[0].n > 1 ? 460 : 9999); q.h *= muatkan([q], s.H - s.M * 2 - atas); q.t = ruang(q, q.h); });
    var hal = [], kini = [], sum = 0, ket = 0, maks = function () { return s.H - s.M * 2 - (hal.length ? 0 : atas); }, tutup = function () {
      var z = muatkan(kini, maks() - G * (kini.length - 1)), y = s.M + (hal.length ? 0 : atas), out = []; kini.forEach(function (q) { var h = q.h * z, t = ruang(q, h), lb = q.a.reduce(function (t, f) { return t + f.r * h; }, 0) + G * (q.a.length - 1), x = (s.W - lb) / 2; q.a.forEach(function (f) { var o = { i: f.i, x: x, y: y, w: f.r * h, h: h }; if (f.k !== undefined) { o.b = s.bungkus(f.k, o.w); o.by = y + h + s.SELA; o.bh = t - s.SELA; } out.push(o); x += f.r * h + G; }); y += h + t + G; }); hal.push(out); kini = []; sum = ket = 0; };
    baris.forEach(function (q) { var z = (maks() - G * kini.length - ket - q.t) / (sum + q.h); if (kini.length && (q.putus || z < .86)) tutup(); kini.push(q); sum += q.h; ket += q.t; }); if (kini.length || !hal.length) { if (kini.length) tutup(); else hal.push([]); } return hal;
  }
};
var Pdf = {
  siap: function () { return muatSkrip('js/vendor/pdf-lib.min.js'); },
  /** Helvetica hanya mengenal WinAnsi: karakter lain diganti agar PDF tidak gagal. */
  aman: function (s) { return String(s == null ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\t/g, ' ').replace(/[^\n\x20-\x7e\xa0-\xff\u2013\u2014\u2022\u2026\u20ac]/g, ''); },
  baru: function (o) {
    o = o || {}; var L = PDFLib, s = this; return L.PDFDocument.create().then(function (doc) { return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)]).then(function (f) {
      var W = o.lanskap ? 841.89 : 595.28, H = o.lanskap ? 595.28 : 841.89, M = 42, rgb = function (h) { var n = parseInt(h.slice(1), 16); return L.rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }, warna = { biru: '#0A00B4', teks: '#141c27', abu: '#626b80', garis: '#dbe3f2', isian: '#eff4ff' };
      var d = { doc: doc, W: W, H: H, M: M, L: W - M * 2, y: 0, hal: null,
        halaman: function () { d.hal = doc.addPage([W, H]); d.y = H - M; return d; }, cukup: function (t) { if (d.y - t < M) { d.halaman(); if (d.ulang) d.ulang(); return true; } return false; },
        lebar: function (t, z, b) { return f[b ? 1 : 0].widthOfTextAtSize(t, z); },
        bungkus: function (t, w, z, b) { var out = []; s.aman(t).split('\n').forEach(function (p) { var c = ''; p.split(/ +/).forEach(function (k) { while (d.lebar(k, z, b) > w) { var n = k.length; while (n > 1 && d.lebar(k.slice(0, n), z, b) > w) n--; if (c) { out.push(c); c = ''; } out.push(k.slice(0, n)); k = k.slice(n); } var x = c ? c + ' ' + k : k; if (d.lebar(x, z, b) > w) { out.push(c); c = k; } else c = x; }); out.push(c); }); return out; },
        tulis: function (t, x, y, z, k) { k = k || {}; t = s.aman(t).replace(/\n/g, ' '); var w = d.lebar(t, z, k.b); if (k.maks && w > k.maks) { while (t.length > 1 && d.lebar(t + '…', z, k.b) > k.maks) t = t.slice(0, -1); t += '…'; w = d.lebar(t, z, k.b); } d.hal.drawText(t, { x: k.r ? x - w : k.c ? x - w / 2 : x, y: y, size: z, font: f[k.b ? 1 : 0], color: rgb(k.w || warna.teks) }); return w; },
        alinea: function (t, z, k) { k = k || {}; var x = k.x || M, w = k.lebar || d.L; d.bungkus(t, w, z, k.b).forEach(function (r) { d.cukup(z * 1.5); d.y -= z * 1.45; d.tulis(r, k.c ? x + w / 2 : x, d.y, z, k); }); return d; }, kotak: function (x, y, w, h, c, tepi) { d.hal.drawRectangle({ x: x, y: y, width: w, height: h, color: c ? rgb(c) : undefined, borderColor: tepi ? rgb(tepi) : undefined, borderWidth: tepi ? .7 : 0 }); }, garis: function (y, c) { d.hal.drawLine({ start: { x: M, y: y }, end: { x: W - M, y: y }, thickness: .8, color: rgb(c || warna.garis) }); }, jarak: function (n) { d.y -= n; return d; },
        gambar: function (u) { var b = u.split(','), p = /png/.test(b[0]); return p ? doc.embedPng(u) : doc.embedJpg(u); },
        /** Kop satu baris di tengah, mengecil bila panjang. Tanpa nomor, tanpa logo. */
        kop: function (t) { t = s.aman(t).replace(/\s+/g, ' '); var z = 15; while (z > 7 && d.lebar(t, z, 1) > d.L) z -= .5; d.y -= 14; d.tulis(t, W / 2, d.y, z, { b: 1, c: 1, maks: d.L }); d.y -= 18; return d; },
        info: function (a) { var n = Math.min(3, a.length), w = (d.L - 24) / n, br = a.map(function (x) { return d.bungkus(x[1] || '-', w - 12, 10, 0); }), i, t = 0, bar = []; for (i = 0; i < a.length; i += n) bar.push(Math.max.apply(0, br.slice(i, i + n).map(function (x) { return x.length; }))); t = bar.reduce(function (q, r) { return q + 18 + r * 13; }, 14); d.cukup(t); d.kotak(M, d.y - t, d.L, t, warna.isian); var y = d.y - 18; bar.forEach(function (tb, b) { for (var j = 0; j < n && b * n + j < a.length; j++) { d.tulis(a[b * n + j][0], M + 14 + j * w, y, 8, { w: warna.abu }); br[b * n + j].forEach(function (r, q) { d.tulis(r, M + 14 + j * w, y - 13 - q * 13, 10); }); } y -= 18 + tb * 13; }); d.y -= t + 6; return d; },
        tabel: function (kol, rows, o2) { o2 = o2 || {}; var z = o2.z || 8.5, tot = kol.reduce(function (q, k) { return q + k[1]; }, 0), w = kol.map(function (k) { return k[1] / tot * d.L; }); var kepala = function () { d.kotak(M, d.y - 20, d.L, 20, warna.biru); var x = M; kol.forEach(function (k, i) { d.tulis(k[0], k[2] ? x + w[i] / 2 : x + 5, d.y - 13, z, { b: 1, w: '#ffffff', c: k[2], maks: w[i] - 8 }); x += w[i]; }); d.y -= 20; }; d.cukup(60); kepala(); d.ulang = kepala; rows.forEach(function (r, n) { var c = r.map(function (v, i) { return d.bungkus(v == null ? '' : v, w[i] - 10, z, 0).slice(0, 40); }), t = Math.max.apply(0, c.map(function (x) { return x.length; })) * z * 1.32 + 8; d.cukup(t); if (n % 2) d.kotak(M, d.y - t, d.L, t, '#f7f9ff'); var x = M; c.forEach(function (b, i) { b.forEach(function (g, q) { d.tulis(g, kol[i][2] ? x + w[i] / 2 : x + 5, d.y - z - 3 - q * z * 1.32, z, { c: kol[i][2] }); }); x += w[i]; }); d.y -= t; d.garis(d.y); }); d.ulang = null; if (!rows.length) { d.y -= 22; d.tulis('Tidak ada data.', M + d.L / 2, d.y, 9.5, { c: 1, w: warna.abu }); d.y -= 8; } return d; },
        ttd: function (a) { d.cukup(120); d.y -= 26; var w = d.L / 2; a.forEach(function (t, i) { if (!t) return; var x = M + w * i + w / 2, y = d.y; d.tulis(t[0], x, y, 9.5, { c: 1 }); d.tulis(t[1] || '', x, y - 13, 9.5, { c: 1, maks: w - 10 }); d.tulis(t[2] || '................................', x, y - 74, 10, { c: 1, b: 1, maks: w - 10 }); if (t[3]) d.tulis(labelNip(t[3]) + ' ' + t[3], x, y - 87, 8.5, { c: 1, w: warna.abu }); }); d.y -= 96; return d; },
        selesai: function (judul) { doc.setTitle(s.aman(judul || '')); doc.setCreator('SIREKAP DAMKAR'); return doc.save().then(function (b) { return new Blob([b], { type: 'application/pdf' }); }); } };
      d.halaman(); return d; }); });
  },
  /** Sisi terpanjang foto pada PDF ukuran Kecil, menurut jumlah foto per baris. Cukup tajam di layar HP, sekitar seperempat ukuran Tajam. */
  KECIL: { 1: 1100, 2: 720, 3: 540, 4: 440 }, MUTU_KECIL: .6, DRIVE: 20971520,
  /** Foto siap tempel. Tajam = apa adanya, kecuali yang belum tegak atau jenisnya tidak dikenal PDF (foto hasil migrasi). */
  siapkan: function (src, n, kecil) {
    var ok = /^data:image\/(jpe?g|png);/.test(src) && Gambar.arah(src) === 1; if (ok && !kecil) return Promise.resolve(src);
    return Gambar.img(src).then(function (i) { var c = Gambar.kanvas(i, kecil ? Pdf.KECIL[n] || 720 : 2400), d = c.toDataURL('image/jpeg', kecil ? Pdf.MUTU_KECIL : .86); return ok && d.length >= src.length ? src : d; }, function () { return src; });
  },
  /** PDF yang terlalu besar untuk Drive ditawarkan dalam ukuran Kecil. Hasil: PDF yang dikirim, atau null bila dibatalkan. */
  muatDrive: function (bl, buatKecil) {
    if (bl.size <= Pdf.DRIVE) return Promise.resolve(bl); return buatKecil().then(function (k) { Layar.tutup(); if (k.size > Pdf.DRIVE) throw new GalatApi('BESAR', 'PDF ini ' + ukuranB(bl.size) + ', dan ukuran Kecil pun masih ' + ukuranB(k.size) + '. Paling besar 20 MB untuk Drive. Unduh PDF-nya, atau kurangi fotonya.');
      return tanya('Kirim ukuran Kecil?', 'PDF ini ' + ukuranB(bl.size) + ', padahal paling besar 20 MB untuk Drive. Ukuran Kecil hanya ' + ukuranB(k.size) + ' dan tetap jelas dibaca di layar.', 'Kirim ukuran Kecil').then(function (y) { return y ? k : null; }); });
  },
  /** Laporan: kop satu baris di tengah, garis, lalu foto (dan keterangannya bila f.ket diisi), tanpa nomor laporan dan tanpa nomor halaman. */
  laporan: function (judul, foto, kecil) {
    var s = this, kop = s.aman(Sesi.boot.set.KOP_PDF || Susun.KOP_BAWAAN).replace(/\s+/g, ' '); return this.siap().then(function () { return s.baru(); }).then(function (d) {
      return foto.reduce(function (p, f) { return p.then(function (a) { return s.siapkan(f.src, Susun.per(f.ukuran), kecil).then(d.gambar).then(function (g) { a.push({ g: g, r: g.width / g.height, n: Susun.per(f.ukuran), gr: f.gr, ket: f.ket }); return a; }, function () { return a; }); }); }, Promise.resolve([])).then(function (a) {
        Susun.halaman(a).forEach(function (hal, n) { if (n) d.halaman(); else { var z = Susun.ukuranKop(kop); d.tulis(kop, d.W / 2, d.H - Susun.M - z, z, { b: 1, c: 1 }); d.kotak(Susun.M, d.H - Susun.GARIS.y - Susun.GARIS.t, d.W - Susun.M * 2, Susun.GARIS.t, '#000000'); }
          hal.forEach(function (k) { d.hal.drawImage(a[k.i].g, { x: k.x, y: d.H - k.y - k.h, width: k.w, height: k.h }); (k.b || []).forEach(function (t, j) { d.tulis(t, k.x + k.w / 2, d.H - k.by - j * Susun.LD - 9.3, Susun.Z, { c: 1 }); }); }); });
        return d.selesai(judul); }); });
  },
  /** Rekap periode & SKP. foto = {id: dataUrl} sampul (opsional). */
  rekap: function (x, skp, foto) {
    var s = this; return this.siap().then(function () { return s.baru(); }).then(function (d) {
      var j = {}; x.rows.forEach(function (r) { var g = r.gol || r.jenis; j[g] = (j[g] || 0) + 1; }); var persen = Math.round(x.rows.length / x.target * 100);
      d.kop(skp ? 'LAPORAN CAPAIAN SKP BULANAN' : 'REKAPITULASI KEGIATAN'); var lk = adaLok(x.rows);
      if (skp) d.info([['Periode', x.label], ['Nama', x.orang.nama], [labelNip(x.orang.nrp), x.orang.nrp], ['Regu / Jabatan', [x.orang.regu, x.orang.jabatan].filter(String).join(' • ')], ['Capaian', x.rows.length + ' dari ' + x.target + ' kegiatan (' + persen + '%)'], ['Status', x.rows.length >= x.target ? 'Memenuhi Target' : 'Perlu Tambahan']]); else d.info([['Periode', x.label], ['Cakupan', x.orang ? x.orang.nama : x.regu || 'Semua anggota'], ['Jumlah kegiatan', String(x.rows.length)]]);
      d.jarak(6).alinea('Ringkasan per kelompok kegiatan', 11, { b: 1 }).jarak(6).tabel([['Kelompok kegiatan', 5], ['Jumlah', 1, 1]], Object.keys(j).sort(function (a, b) { return j[b] - j[a]; }).map(function (k) { return [k, String(j[k])]; })); d.jarak(16).alinea('Rincian kegiatan', 11, { b: 1 }).jarak(6);
      var kol = [['No', .5, 1], ['Tanggal', 1.25], ['Kegiatan', 2.4], ['Uraian', 3.1]].concat(lk ? [['Lokasi', 1.7]] : []); if (!x.orang) kol.push(['Pelapor', 1.4]); d.tabel(kol, x.rows.map(function (r, i) { var b = [String(i + 1), tgl(r.tgl), r.jenis, r.uraian.length > 420 ? r.uraian.slice(0, 417) + '...' : r.uraian || '-'].concat(lk ? [r.lok] : []); if (!x.orang) b.push(r.nama); return b; }));
      var p = foto ? x.rows.filter(function (r) { return foto[r.id]; }) : []; return Promise.all(p.map(function (r) { return d.gambar(foto[r.id]).then(function (g) { return [r, g]; }, function () { return null; }); })).then(function (a) {
        a = a.filter(Boolean); if (a.length) { d.halaman(); d.alinea('Lampiran foto', 11, { b: 1 }).jarak(8); for (var i = 0; i < a.length; i += 2) { d.cukup(200); a.slice(i, i + 2).forEach(function (q, k) { var w = d.L / 2 - 6, h = 165, f = Math.min(w / q[1].width, h / q[1].height), lx = d.M + k * (w + 12); d.kotak(lx, d.y - h, w, h, '#eff4ff'); d.hal.drawImage(q[1], { x: lx + (w - q[1].width * f) / 2, y: d.y - h + (h - q[1].height * f) / 2, width: q[1].width * f, height: q[1].height * f }); d.tulis(tgl(q[0].tgl) + ' - ' + q[0].judul, lx, d.y - h - 12, 8.5, { maks: w }); }); d.y -= 194; } }
        d.ttd([skp && x.orang ? ['Pegawai yang dinilai,', x.orang.jabatan, x.orang.nama, x.orang.nrp] : null, [tgl(hariIni(), 1), x.pimpinan ? x.pimpinan.jabatan : 'Pimpinan', x.pimpinan ? x.pimpinan.nama : '', x.pimpinan ? x.pimpinan.nrp : '']]); return d.selesai((skp ? 'SKP ' + x.orang.nama : 'Rekap') + ' ' + x.label); }); });
  },
  daftar: function (judul, ket, kol, rows, lanskap) { var s = this; return this.siap().then(function () { return s.baru({ lanskap: lanskap }); }).then(function (d) { d.kop(judul); if (ket) d.alinea(ket, 9, { w: '#626b80' }).jarak(8); d.tabel(kol, rows); return d.selesai(judul); }); },
  kuisioner: function (h) {
    var s = this, kl = h.kelompok; return this.siap().then(function () { return s.baru(); }).then(function (d) {
      d.kop('LAPORAN HASIL KUISIONER'); d.alinea(h.form.judul, 13, { b: 1 }); if (h.form.deskripsi) d.alinea(h.form.deskripsi, 9, { w: '#626b80' }); d.jarak(10); var A = h.aspek; d.info([['Responden', String(h.total)], ['Rata-rata (skala 10)', h.rata == null ? '-' : String(h.rata)], ['Aspek terbaik', A[0] ? A[0].aspek + ' (' + A[0].rata + ')' : '-'], ['Perlu perhatian', A.length > 1 ? A[A.length - 1].aspek + ' (' + A[A.length - 1].rata + ')' : '-']]);
      d.jarak(8).alinea('1. Partisipasi responden', 11, { b: 1 }).jarak(6).tabel([['Kelompok', 3], ['Sasaran', 1, 1], ['Mengisi', 1, 1], ['Persen', 1, 1]], Object.keys(h.sasaran).map(function (k) { return [kl[k].label, h.sasaran[k] ? String(h.sasaran[k]) : '-', String(h.respon[k]), h.sasaran[k] ? Math.round(h.respon[k] / h.sasaran[k] * 100) + '%' : '-']; }));
      d.jarak(14).alinea('2. Nilai rata-rata per aspek', 11, { b: 1 }).jarak(8); if (!A.length) d.alinea('Belum ada jawaban berskala.', 9.5); A.forEach(function (a) { d.cukup(24); d.tulis(a.aspek, d.M, d.y - 10, 9, { maks: 130 }); d.kotak(d.M + 140, d.y - 13, d.L - 185, 10, '#e6eefd'); d.kotak(d.M + 140, d.y - 13, (d.L - 185) * a.rata / 10, 10, a.rata >= 8 ? '#2d9420' : a.rata >= 7 ? '#0A00B4' : '#DC2626'); d.tulis(String(a.rata), d.W - d.M, d.y - 11, 9.5, { b: 1, r: 1 }); d.y -= 20; });
      d.jarak(12).alinea('3. Rincian pertanyaan', 11, { b: 1 }).jarak(6).tabel([['Aspek', 1.3], ['Pertanyaan', 4], ['n', .6, 1], ['Rata-rata', 1, 1]], h.hasil.map(function (x) { return [x.aspek, x.tanya, String(x.n), x.rata == null ? '-' : String(x.rata)]; }));
      var pil = h.hasil.filter(function (x) { return x.jenis === 'PILIHAN' && x.n; }); if (pil.length) { d.jarak(14).alinea('4. Distribusi pilihan', 11, { b: 1 }).jarak(6); pil.forEach(function (x) { d.jarak(6).alinea(x.tanya, 9.5, { b: 1 }).jarak(4).tabel([['Pilihan', 4], ['Jumlah', 1, 1], ['Persen', 1, 1]], Object.keys(x.distribusi).map(function (k) { return [k, String(x.distribusi[k]), Math.round(x.distribusi[k] / x.n * 100) + '%']; })); }); }
      var kom = h.hasil.filter(function (x) { return x.komentar.length; }); if (kom.length) { d.jarak(14).alinea((pil.length ? '5' : '4') + '. Saran dan komentar', 11, { b: 1 }); kom.forEach(function (x) { d.jarak(6).alinea(x.tanya, 9.5, { b: 1 }); x.komentar.forEach(function (k) { d.alinea('• ' + k.isi + '  (' + kl[k.kel].label + ')', 9); }); }); } return d.selesai('Hasil Kuisioner - ' + h.form.judul); });
  },
  cetak: function (blob) { var u = URL.createObjectURL(blob); if (/Android|iPhone|iPad/.test(navigator.userAgent)) { var w = window.open(u, '_blank'); if (!w) unduh(blob, 'dokumen.pdf'); return; } var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; f.src = u; f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(u, '_blank'); } }, 250); }; document.body.appendChild(f); setTimeout(function () { f.remove(); URL.revokeObjectURL(u); }, 180000); },
  /** Layar tertutup selama mengirim, sehingga PDF tidak terkirim dua kali. */
  keDrive: function (blob, isi, o) { Layar.buka({ persen: null, judul: 'Mengirim PDF ke Google Drive', ket: 'Mohon tunggu, jangan tutup aplikasi dulu.' }); return blobKeData(blob).then(function (d) { return T('pdf.simpan', Object.assign({ data: d }, isi), Object.assign({ batas: 120000 }, o || {})); }).then(function (r) { Layar.tutup(); return r; }, function (e) { Layar.tutup(); throw e; }); }
};
function zona() { return Sesi.boot && Sesi.boot.zona || ''; }
