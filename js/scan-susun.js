/* ==========================================================================
   scan-susun.js — menyusun halaman scan dengan pratinjau langsung. (v3.22)
   Yang tampil di layar sama dengan PDF-nya: letak gambar dihitung satu kali
   (lembaran) dan dipakai keduanya. Foto asli selalu disimpan, jadi sudut dan
   warnanya bisa diubah lagi tanpa menurunkan mutu. Selama belum disimpan,
   susunannya tersimpan sebagai draf di perangkat ini. (v3.23) Mutu bawaannya
   Paling tajam: resolusi penuh, gambarnya masuk ke PDF tanpa dikompres.
   (v3.24) Tiap halaman bisa diedit (scan-edit.js), juga PDF yang sudah tersimpan.
   ========================================================================== */
'use strict';
var ScanSusun = {
  MAKS: 100, FOTO: 4096, KERTAS: { A4: [595.28, 841.89, 'A4'], F4: [609.45, 935.43, 'F4 (Folio)'], LETTER: [612, 792, 'Letter'], PAS: [0, 0, 'Pas gambar'] },
  /** Batas ukuran PDF (byte): yang disimpan di folder paling besar 20 MB, yang diunduh boleh lebih besar. */
  BATAS: { folder: 19.2e6, unduh: 60e6, foto: 9e6 },
  /** Mutu yang dicoba berurutan bila PDF-nya melewati batas: [sisi terpanjang, mutu JPEG, perkiraan ukuran dibanding mutu penuh]. */
  TURUN: [[1, .97, .56], [1, .94, .46], [1, .9, .39], [1, .82, .29], [2700, .84, .2], [2300, .8, .135], [1860, .76, .086], [1560, .7, .056], [1240, .62, .033], [1000, .52, .02]],
  /** Lebar pratinjau mengikuti ketajaman layar, supaya di layar pun hurufnya tajam. */
  lihat: function () { var n = this.S ? this.S.hal.length : 1; return n > 30 ? 1000 : Math.max(1000, Math.min(n > 12 ? 1400 : 1900, Math.round(Math.min(window.innerWidth, 640) * 1.4 * Math.min(3, window.devicePixelRatio || 1)))); },
  MUTU: { kecil: [1240, .62, 'Kecil', 'untuk WhatsApp'], sedang: [1860, .76, 'Sedang', 'untuk arsip'], tajam: [2700, .86, 'Tajam', 'untuk dicetak'], asli: [4400, 1, 'Paling tajam', 'resolusi penuh tanpa kompres, berkasnya lebih besar'] },
  S: null, el: null, pilih: '', url: {}, antre: Promise.resolve(), pdfs: {},

  /* ---------------------------------------------------------- mulai, draf */
  baru: function (o) { var d = new Date(); return { nama: 'Scan ' + tgl(hariIni()).replace(/ \d{4}$/, '') + ' ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2), folder: o.folder, kertas: bacaL('scn_kertas', 'A4'), mutu: bacaL('scn_mt', 'asli'), v: 323, nomor: 0, muat: 1, f: 'cerah', hal: [] }; },
  /** o: {kamera, foto:[File], folder}. Bila masih ada draf, ditanyakan dulu. */
  mulai: function (o) {
    var s = this; return Kotak.ambil('gambar', 'scn_draf_' + Sesi.id).catch(function () { }).then(function (d) {
      if (!d || !d.hal || !d.hal.length) return s.buka(s.baru(o), o);
      lembar({ judul: 'Masih ada scan yang belum disimpan', fokus: false, isi: '<p><b style="font-weight:500">' + esc(d.nama) + '</b>, ' + d.hal.length + ' halaman.</p>', tombol: [{ t: 'Buang, mulai baru', fn: function () { s.buangDraf().then(function () { s.buka(s.baru(o), o); }); } }, { t: 'Tambahkan ke situ', k: 'utama-b', i: 'add', fn: function () { s.lanjut(o); } }] });
    });
  },
  kunci: function () { return 'scn_draf_' + Sesi.id; },
  /** Mengedit PDF yang sudah tersimpan di folder. Tidak memakai draf: berkas aslinya baru berubah setelah disimpan. r: baris daftar, buf: isi berkasnya. */
  sunting: function (r, buf) { var s = this, S = s.baru({ folder: r.f }); S.nama = r.j; S.kertas = 'PAS'; S.f = 'asli'; S.sunting = { id: r.id, o: r.o || '', a: r.a, j: r.j }; s.buka(S, {}); s.pdf({ buf: buf, siap: function () { S.sunting.awal = s.cap(S); if (S.hal.length === 1) s.edit(S.hal[0]); } }); },
  /** Isi susunan dalam bentuk ringkas, untuk mengetahui apakah ada yang berubah. */
  cap: function (S) { return JSON.stringify([S.nama, S.kertas, S.muat, S.nomor, S.hal.map(function (h) { return Object.assign({}, h, { b: 0, l: 0, rusak: 0, q0: 0 }); })]); },
  /** Tombol Kembali: menutup lapisan paling atas dulu. Hasil edit yang belum disimpan ditanyakan. */
  sebelum: function () {
    var s = this, S = s.S, a = $('.sud [data-u=batal]') || $('.sbs [data-b=tutup]'); if (a) { a.click(); return true; } if (window.ScanEdit && ScanEdit.el) { ScanEdit.mundur(); return true; } if (!S || !S.sunting || !S.sunting.awal || !S.hal.length || s.cap(S) === S.sunting.awal) return false;
    tanya('Tutup tanpa menyimpan?', 'Hasil editnya hilang. Dokumen yang tersimpan di folder tidak berubah.', 'Tutup', 'merah').then(function (y) { if (y && s.S === S) { S.hal = []; ScanLayar.tutup(); } }); return true;
  },
  lanjut: function (o) {
    var s = this; return Kotak.ambil('gambar', s.kunci()).then(function (d) {
      if (!d) return roti('Scan ini sudah tidak ada.', 'err'); return Promise.all(d.hal.map(function (h) { return h.j === 'foto' ? Kotak.ambil('gambar', 'scn_b_' + h.id).then(function (b) { h.b = b; }) : null; }).concat(Object.keys(d.pdf || {}).map(function (k) { return Kotak.ambil('gambar', 'scn_b_' + k).then(function (b) { s.pdfs[k] = { buf: b }; }); }))).then(function () {
        d.hal = d.hal.filter(function (h) { return h.j === 'foto' ? h.b : s.pdfs[h.p] && s.pdfs[h.p].buf; }); d.hal.forEach(function (h) { if (h.asal && !(s.pdfs[h.asal.p] || {}).buf) delete h.asal; }); delete d.pdf; if (!d.v) { d.v = 323; d.mutu = bacaL('scn_mt', 'asli'); } s.buka(d, o || {});
      });
    });
  },
  simpanDraf: debounce(function () {
    var s = ScanSusun, S = s.S; if (!S || S.sunting) return; var d = Object.assign({}, S, { pdf: {} }); d.hal = S.hal.filter(function (h) { return h.b || h.j === 'pdf'; }).map(function (h) { var x = Object.assign({}, h); delete x.b; if (h.j === 'pdf') d.pdf[h.p] = 1; else if (h.asal) d.pdf[h.asal.p] = 1; return x; });
    s.antreDraf = (s.antreDraf || Promise.resolve()).then(function () { if (s.S !== S) return null; return S.hal.length ? Kotak.simpan('gambar', s.kunci(), d) : Kotak.buang('gambar', s.kunci()); }).catch(function () { });
  }, 500),
  /** Isi draf yang berat (foto dan PDF asal) disimpan sekali saja saat halamannya ditambahkan. */
  titip: function (id, isi) { return this.S && this.S.sunting ? Promise.resolve() : Kotak.simpan('gambar', 'scn_b_' + id, isi).catch(function () { }); },
  buangDraf: function () { var s = this, k = s.kunci(), punya = function (h) { return h.j === 'foto' ? h.asal ? [h.id, h.asal.p] : [h.id] : [h.p]; }; if (s.S && s.S.sunting) return Promise.resolve(); return Kotak.ambil('gambar', k).then(function (d) { return Promise.all((d ? d.hal : []).concat(s.S ? s.S.hal : []).reduce(function (a, h) { return a.concat(punya(h)); }, []).map(function (i) { return Kotak.buang('gambar', 'scn_b_' + i); })); }).catch(function () { }).then(function () { return Kotak.buang('gambar', k); }).catch(function () { }); },

  buka: function (S, o) {
    var s = this; s.S = S; s.pilih = ''; s.url = {}; s.el = ScanLayar.buka({ judul: S.nama, kelas: 'ss', isi: '<div class="ss-g"></div>', kaki: '<nav><button type="button" data-w="tambah">' + ik('add') + '<span>Tambah</span></button><button type="button" data-w="atur">' + ik('tune') + '<span>Atur</span></button><button type="button" data-w="unduh">' + ik('download') + '<span>Unduh</span></button></nav><button type="button" class="btn utama-b" data-w="simpan">' + ik('save') + 'Simpan</button>',
      klik: function (a, b) { s.tekan(a, b); }, sebelum: function () { return s.sebelum(); }, tutup: function () { Object.keys(s.url).forEach(function (k) { URL.revokeObjectURL(s.url[k]); }); s.simpanDraf(); setTimeout(function () { if (!ScanLayar.el) { s.S = null; s.pdfs = {}; s.lepasSumber(); } if (Router.kini && Router.kini.id === 'scan' && !ScanLayar.el) Halaman.scan.siap(Router.kini); }, 700); } }).el;
    s.gambar(); S.hal.forEach(function (h) { s.olah(h); }); if (o.foto && o.foto.length) s.tambah(o.foto); if (o.kamera) s.kamera();
  },

  /* ---------------------------------------------------------- menambah halaman */
  kamera: function () { var s = this, sisa = s.MAKS - s.S.hal.length; if (sisa < 1) return s.penuh(); ScanKamera.buka({ maks: sisa, saring: function () { return s.S ? s.S.f : 'cerah'; }, folder: { nama: function () { return Scan.folder(s.tujuan()); }, pilih: function (ok) { s.pilihFolder(ok); } }, tambah: function (bl, q) { s.foto(bl, q); }, selesai: function () { if (s.S && !s.S.hal.length && s.el.isConnected) ScanLayar.tutup(); } }); },
  /** Folder tempat hasilnya nanti disimpan: yang dipilih, yang sedang dibuka, atau yang terakhir dipakai. */
  tujuan: function () { var f = this.S ? this.S.folder : null; if (f == null) f = bacaL('scn_folder', ''); return f && Scan.data().folder.some(function (x) { return x.id === f; }) ? f : ''; },
  pilihFolder: function (ok) {
    var s = this, S = s.S, kini = s.tujuan(), pakai = function (id) { S.folder = id; s.simpanDraf(); if (ok) ok(); };
    lembar({ judul: 'Simpan ke folder', fokus: false, isi: [{ id: '', nama: 'Umum' }].concat(Scan.data().folder, [{ id: '+', nama: 'Buat folder baru' }]).map(function (f) { return '<button type="button" class="baris-k sc-pl" data-id="' + esc(f.id) + '" aria-pressed="' + (f.id === kini) + '"><span class="ik-b' + (f.id === '+' ? '' : ' a') + '">' + ik(f.id === '+' ? 'folder_baru' : 'folder') + '</span><span class="isi-penuh"><b>' + esc(f.nama) + '</b></span>' + (f.id === kini ? ik('check') : '') + '</button>'; }).join(''), klik: function (e, l) {
      var b = e.target.closest('.sc-pl'); if (!b) return; l.tutup(); if (b.dataset.id !== '+') return pakai(b.dataset.id);
      lembar({ judul: 'Folder Baru', isi: medan({ n: 'nama', l: 'Nama folder', wajib: 1, ph: 'Contoh: Surat Tugas', attr: 'maxlength="60" autocomplete="off" autocapitalize="words"' }), tombol: [{ t: 'Batal' }, { t: 'Buat', k: 'utama-b', i: 'check', fn: function (x) { return ScanHal.folderBaru($('input', x.badan).value.trim()).then(function (id) { roti('Folder dibuat.', 'ok'); pakai(id); }, function (er) { if (er.fields && er.fields.baru) er.fields = { nama: er.fields.baru }; throw er; }); } }] });
    } });
  },
  penuh: function () { roti('Sudah ' + this.MAKS + ' halaman. Simpan dulu, lalu mulai scan yang baru.', 'err'); },
  tambah: function (files) { var s = this, a = Array.prototype.slice.call(files); a.forEach(function (f) { if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) s.pdf(f); else s.foto(f); }); },
  foto: function (f, q) {
    var s = this, S = s.S; if (S.hal.length >= s.MAKS) return s.penuh(); var h = { id: uid('h'), j: 'foto', q: q || null, r: 0, f: S.f, t: 0, l: 3 / 4 }; S.hal.push(h); s.gambar(); s.keBawah();
    s.antre = s.antre.then(function () {
      if (s.S !== S || S.hal.indexOf(h) < 0) return null; return Gambar.bitmap(f).then(function (b) {
        if (!h.q) { try { var k = ScanOlah.cari(b, true); h.q = k ? k.q : ScanOlah.PENUH(); h.oto = k ? 1 : 0; } catch (e) { h.q = ScanOlah.PENUH(); } }
        /* Foto biasa disimpan apa adanya, tidak ditulis ulang. Hanya yang sangat besar atau berjenis lain (HEIC) yang diubah dulu. */
        if (/^image\/(jpeg|png|webp)$/.test(f.type) && Math.max(ScanOlah.lebar(b), ScanOlah.tinggi(b)) <= s.FOTO) { if (b.close) b.close(); return f instanceof File ? new Response(f).arrayBuffer().then(function (u) { return new Blob([u], { type: f.type }); }) : f; }
        var c = ScanOlah.kecilkan(b, s.FOTO); if (b.close) b.close(); return s.blob(c, 'image/jpeg', .98);
      }).then(function (bl) { if (!bl) throw new Error('kosong'); h.b = bl; s.titip(h.id, bl).then(s.simpanDraf); return s.olah(h, true); }).catch(function () { var i = S.hal.indexOf(h); if (i < 0) return; S.hal.splice(i, 1); if (s.S === S) { s.gambar(); roti('Satu foto tidak bisa dibuka, jadi dilewati.', 'err'); } });
    });
  },
  pdfjs: function () { return muatSkrip('js/penampil.js').then(function () { return Penampil.pdfjs(); }); },
  pdf: function (f) {
    var s = this, S = s.S, k = uid('p'); s.antre = s.antre.then(function () {
      return (f.buf ? Promise.resolve(f.buf) : ArsipDok.baca(f)).then(function (buf) { return s.pdfjs().then(function () { return Penampil.dokPdf(new Uint8Array(buf)); }).then(function (d) {
        s.pdfs[k] = { buf: buf, dok: d }; s.titip(k, buf); var a = [], n = Math.min(d.numPages, s.MAKS - S.hal.length); if (n < d.numPages) s.penuh(); for (var i = 1; i <= n; i++) a.push(i); if (!S.hal.length && f.name && !S.sunting) { S.nama = f.name.replace(/\.pdf$/i, '').slice(0, 110); s.judul(); }
        return a.reduce(function (p, i) { return p.then(function () { return d.getPage(i); }).then(function (g) { var v = g.getViewport({ scale: 1 }); S.hal.push({ id: uid('h'), j: 'pdf', p: k, n: i, r: 0, l: v.width / v.height, lb: v.width, tg: v.height }); }); }, Promise.resolve()).then(function () { if (s.S !== S) return; s.gambar(); s.simpanDraf(); S.hal.forEach(function (h) { if (h.p === k) s.olah(h); }); if (f.siap) f.siap(); });
      }); }).catch(function (e) { if (S.sunting && !S.hal.length && s.S === S) ScanLayar.tutup(); roti(/password|encrypt/i.test((e.name || '') + e.message) ? 'PDF ini diberi sandi, jadi tidak bisa dipakai.' : 'PDF ini tidak bisa dibuka.', 'err'); });
    });
  },

  /* ---------------------------------------------------------- mengolah satu halaman */
  /** Foto asli yang sedang dipakai disimpan di memori, jadi mengganti warna atau sudutnya terasa seketika. */
  sumber: function (h) { var s = this; if (s.kini && s.kini.id === h.id) return s.kini.p; s.lepasSumber(); var p = Gambar.bitmap(h.b); s.kini = { id: h.id, p: p }; return p; },
  /** Foto 12 MP memakai sekitar 50 MB memori, jadi dilepas begitu tidak dipakai lagi. */
  lepasSumber: function () { var k = this.kini; this.kini = null; if (k) k.p.then(function (b) { setTimeout(function () { if (b.close) b.close(); }, 3000); }, function () { }); },
  kanvas: function (h, maks, batas) {
    var s = this; if (h.j === 'foto') return (s.kini && s.kini.id === h.id) || h.id === s.pilih ? s.sumber(h).then(function (b) { return ScanOlah.jadikan(b, h, maks); }) : Gambar.bitmap(h.b).then(function (b) { var c = ScanOlah.jadikan(b, h, maks); if (b.close) b.close(); return c; });
    return s.halPdf(h).then(function (g) { var putar = g.rotate + h.r * 90, k = h.k || [0, 0, 1, 1], v = g.getViewport({ scale: 1, rotation: putar }), w = v.width * (k[2] - k[0]), t = v.height * (k[3] - k[1]), z = Math.min(maks, batas || 3300) / Math.max(w, t), vp = g.getViewport({ scale: z, rotation: putar, offsetX: -k[0] * v.width * z, offsetY: -k[1] * v.height * z }), c = ScanOlah.kanvas(w * z, t * z); return g.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise.then(function () { return c; }); });
  },
  /** Halaman PDF yang butuh diolah sebagai gambar (warna, kemiringan, noda, bagian yang ditutup). Dibuat dari halaman utuhnya dengan resolusi penuh. Asalnya diingat, jadi bisa dikembalikan. */
  jadiFoto: function (h) {
    var s = this, m = s.S.mutu === 'asli' ? 4096 : 3300; return s.kanvas({ j: 'pdf', p: h.p, n: h.n, r: 0 }, m, m).then(function (c) { return s.blob(c, 'image/png', 1, true).then(function (b) { if (b.size <= 14e6) { c.width = c.height = 0; return b; } return s.blob(c, 'image/jpeg', 1); }); })
      .then(function (b) { var n = { id: uid('h'), j: 'foto', b: b, q: ScanOlah.PENUH(), q0: ScanOlah.PENUH(), r: h.r, k: h.k, f: 'asli', t: 0, tj: 0, l: h.l, asal: { p: h.p, n: h.n, lb: h.lb, tg: h.tg } }; if (!h.k) delete n.k; s.titip(n.id, b).then(s.simpanDraf); return n; });
  },
  /** Kebalikannya: halaman yang tidak lagi memerlukan olahan gambar kembali menjadi halaman PDF aslinya, tulisannya bisa disalin lagi. */
  jadiPdf: function (h) { var a = h.asal, n = { id: uid('h'), j: 'pdf', p: a.p, n: a.n, r: h.r, l: h.l, lb: a.lb, tg: a.tg }; if (h.k) n.k = h.k; return n; },
  /** Ukuran halaman PDF (poin) sesudah diputar dan dipotong. */
  ukurHal: function (h) { var a = h.asal || h, k = h.k || [0, 0, 1, 1], u = h.r % 2 ? [a.tg, a.lb] : [a.lb, a.tg]; return [u[0] * (k[2] - k[0]), u[1] * (k[3] - k[1])]; },
  halPdf: function (h) { var s = this, p = s.pdfs[h.p]; p.buka = p.buka || (p.dok ? Promise.resolve(p.dok) : s.pdfjs().then(function () { return Penampil.dokPdf(new Uint8Array(p.buf)); })); return p.buka.then(function (d) { return d.getPage(h.n); }); },
  blob: function (c, jenis, mutu, simpan) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (!simpan) c.width = c.height = 0; if (b) ok(b); else no(new Error('Gambar gagal dibuat. Tutup aplikasi lain, lalu coba lagi.')); }, jenis || 'image/jpeg', mutu || .82); }); },
  /** Membuat ulang gambar pratinjau satu halaman. Permintaan yang sudah disusul dibatalkan. */
  olah: function (h, langsung) {
    var s = this, S = s.S, baru, no = h._no = (h._no || 0) + 1, kerja = function () { if (s.S !== S || h._no !== no || S.hal.indexOf(h) < 0 || (h.j === 'foto' && !h.b)) return null; return s.kanvas(h, s.lihat()).then(function (c) { h.l = c.width / c.height; return s.blob(c, 'image/jpeg', .9); }).then(function (b) { if (h._no !== no || s.S !== S) return; if (s.url[h.id]) URL.revokeObjectURL(s.url[h.id]); baru = !s.url[h.id]; s.url[h.id] = URL.createObjectURL(b); s.gambar(); if (baru && !Gerak.hemat()) { var e = $('.ss-b[data-id="' + h.id + '"]', s.el); if (e) { e.classList.add('sapu'); setTimeout(function () { e.classList.remove('sapu'); }, 1050); } } }, function () { h.rusak = 1; s.gambar(); }); };
    Object.defineProperty(h, '_no', { enumerable: false, writable: true, value: no }); return langsung ? kerja() : s.antre = s.antre.then(kerja);
  },

  /* ---------------------------------------------------------- letak di kertas: dipakai layar dan PDF */
  /** [{w, h, isi:[{h: halaman, x, y, w, h}]}] dalam satuan poin, y dari atas. */
  lembaran: function (S) {
    var s = this, K = this.KERTAS[S.kertas] || this.KERTAS.A4, pas = !K[0], o = [], muat = function (r, x, y, w, h) { var a = w, b = w / r; if (b > h) { b = h; a = h * r; } return { x: x + (w - a) / 2, y: y + (h - b) / 2, w: a, h: b }; };
    if (S.muat === 2) { if (pas) K = this.KERTAS.A4; for (var i = 0; i < S.hal.length; i += 2) o.push({ w: K[0], h: K[1], isi: S.hal.slice(i, i + 2).map(function (h, k) { var kartu = Math.abs((h.l > 1 ? h.l : 1 / h.l) - 1.5858) < .09, m = 40, t = K[1] / 2 - m * 1.5, b = muat(h.l, m, m + k * (t + m), K[0] - m * 2, t), z = kartu ? Math.min(1, (h.l > 1 ? 340 : 214) / b.w) : 1, w = b.w * z, g = b.h * z; return { hal: h, x: b.x + (b.w - w) / 2, y: b.y + (b.h - g) / 2, w: w, h: g }; }) }); return o; }
    return S.hal.map(function (h) { var w, t, m = 0, b; if (pas) { if (h.j === 'pdf' || h.asal && ScanOlah.penuh(h.q)) { b = s.ukurHal(h); w = b[0]; t = b[1]; } else { t = h.l < 1 ? 841.89 : 841.89 / h.l; w = t * h.l; } } else { w = h.l > 1.02 ? K[1] : K[0]; t = h.l > 1.02 ? K[0] : K[1]; if (h.j === 'foto' && Math.abs(h.l / (w / t) - 1) > .045) m = 28; } b = muat(h.l, m, m, w - 2 * m, t - 2 * m); return { w: w, h: t, isi: [Object.assign({ hal: h }, b)] }; });
  },
  judul: function () { var S = this.S, n = S.hal.length; ScanLayar.judul('', '', '<button type="button" class="ss-n" data-w="nama" aria-label="Ganti nama"><b>' + esc(S.nama) + '</b>' + ik('edit') + '</button><span>' + (n ? (S.sunting ? 'Mengedit • ' : '') + n + ' halaman • ' + (this.KERTAS[S.kertas] || [])[2] + (S.muat === 2 ? ' • 2 per lembar' : '') : 'Belum ada halaman') + '</span>'); $('.sl-h', this.el).innerHTML = n ? '<button type="button" class="tbl-ik" data-w="lain" aria-label="Pilihan lain">' + ik('more') + '</button>' : ''; },
  gambar: function () {
    var s = this, S = s.S; if (!S || !s.el || !s.el.isConnected) return; s.judul(); $$('footer button', s.el).forEach(function (b) { if (b.dataset.w !== 'tambah') b.disabled = !S.hal.length; });
    var g = $('.ss-g', s.el), L = s.lembaran(S), no = 0, P = function (v) { return (v * 100).toFixed(3) + '%'; }; if (!L.length) { g.innerHTML = '<div class="kosong ss-k0">' + Adegan.kosong('pindai', 'scan') + '<b>Belum ada halaman</b>Tambahkan dari kamera, galeri foto, atau PDF.<div class="baris"><button type="button" class="btn utama-b" data-w="t-kamera">' + ik('scan') + 'Kamera</button><button type="button" class="btn garis" data-w="t-galeri">' + ik('galeri') + 'Galeri</button><button type="button" class="btn garis" data-w="t-pdf">' + ik('pdf') + 'PDF</button></div></div>'; return; }
    g.innerHTML = L.map(function (k, i) {
      var ada = k.isi.some(function (x) { return x.hal.id === s.pilih; }); return '<section class="ss-l' + (ada ? ' aktif' : '') + '" data-l="' + i + '">' + (ada ? s.alat(k.isi.filter(function (x) { return x.hal.id === s.pilih; })[0].hal) : '') + '<div class="ss-k" style="aspect-ratio:' + k.w.toFixed(2) + '/' + k.h.toFixed(2) + '">' + k.isi.map(function (x) { var h = x.hal, u = s.url[h.id]; no++; return '<button type="button" class="ss-b' + (h.id === s.pilih ? ' pl' : '') + '" data-w="pilih" data-id="' + h.id + '" aria-pressed="' + (h.id === s.pilih) + '" aria-label="Halaman ' + no + '" style="left:' + P(x.x / k.w) + ';top:' + P(x.y / k.h) + ';width:' + P(x.w / k.w) + ';height:' + P(x.h / k.h) + '">' + (u ? '<img alt="" draggable="false" src="' + u + '">' : h.rusak ? '<span class="ss-t">Tidak bisa ditampilkan</span>' : '<span class="ss-t putar"></span>') + '</button>'; }).join('') + (S.nomor ? '<i class="ss-no">' + (i + 1) + '</i>' : '') + '</div><p class="ss-c">' + (S.muat === 2 ? 'Lembar ' : 'Halaman ') + (i + 1) + '<button type="button" class="ss-z" data-w="besar" data-l="' + i + '">' + ik('search') + 'Perbesar</button><button type="button" class="ss-z" data-w="edit" data-l="' + i + '" aria-label="Edit halaman ' + (i + 1) + '">' + ik('edit') + 'Edit</button></p></section>';
    }).join('');
  },
  /** Tombol pengaturan selalu di ATAS halaman yang dipilih. */
  alat: function (h) { var S = this.S, i = S.hal.indexOf(h), n = S.hal.length, B = function (a, k, t, mati) { return '<button type="button" data-w="' + a + '"' + (mati ? ' disabled' : '') + '>' + ik(k) + '<span>' + t + '</span></button>'; }; return '<div class="ss-a" role="toolbar" aria-label="Atur halaman ' + (i + 1) + '">' + B('edit', 'edit', 'Edit') + (h.j === 'foto' ? B('sudut', 'sudut', 'Sudut') + B('warna', 'cerah', 'Warna') : '') + B('putar', 'putar_kanan', 'Putar') + B('naik', 'arrow_up', 'Naik', !i) + B('turun', 'arrow_down', 'Turun', i === n - 1) + B('buang', 'delete', 'Hapus') + '</div>'; },
  keBawah: function () { var w = $('.sl-i', this.el); w.scrollTop = w.scrollHeight; },
  kini_: function () { var id = this.pilih; return this.S.hal.filter(function (h) { return h.id === id; })[0]; },
  berubah: function () { this.gambar(); this.simpanDraf(); },

  tekan: function (a, b) {
    var s = this, S = s.S, h = s.kini_(), i = S.hal.indexOf(h), w = $('.sl-i', s.el), tukar = function (j) { S.hal.splice(j, 0, S.hal.splice(i, 1)[0]); s.berubah(); var e = $('.ss-l.aktif', s.el); if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    if (a === 'pilih') { s.pilih = s.pilih === b.dataset.id ? '' : b.dataset.id; var y = w.scrollTop; s.gambar(); w.scrollTop = y; var e = $('.ss-l.aktif', s.el); if (e) e.scrollIntoView({ block: 'nearest' }); }
    else if (a === 'putar') { h.r = (h.r + 1) % 4; h.l = 1 / h.l; if (h.k) h.k = ScanOlah.putarK(h.k, 1); s.olah(h, true); s.simpanDraf(); } else if (a === 'naik') tukar(i - 1); else if (a === 'turun') tukar(i + 1);
    else if (a === 'buang') { S.hal.splice(i, 1); s.pilih = ''; s.berubah(); roti('Halaman ' + (i + 1) + ' dihapus.', '', { label: 'Urungkan', fn: function () { if (s.S !== S) return; S.hal.splice(i, 0, h); s.berubah(); } }); }
    else if (a === 'sudut') s.sumber(h).then(function (bm) { ScanSudut.buka(bm, h, function (q, r) { if (h.k) { if (JSON.stringify(q) === JSON.stringify(h.q)) h.k = ScanOlah.putarK(h.k, r - h.r); else delete h.k; } h.q = q; h.r = r; s.olah(h, true); s.simpanDraf(); }); });
    else if (a === 'edit' && !b.dataset.l) s.edit(h);
    else if (a === 'besar' || a === 'edit') { var K = s.lembaran(S)[b.dataset.l].isi, x = K.filter(function (x) { return x.hal === h; })[0] || K[0]; if (a === 'edit') return s.edit(x.hal); ScanBesar.buka('Halaman ' + (S.hal.indexOf(x.hal) + 1), function () { return s.kanvas(x.hal, s.MUTU[S.mutu][0]); }); }
    else if (a === 'warna') s.warna(h); else if (a === 'nama') s.nama(); else if (a === 'atur') s.atur(); else if (a === 'tambah') s.menuTambah(); else if (a === 'lain') s.lain();
    else if (a === 't-kamera') s.kamera(); else if (a === 't-galeri') ScanAmbil.perangkat(TERIMA_FOTO, true).then(function (f) { s.tambah(f); }); else if (a === 't-pdf') ScanAmbil.perangkat(ScanAmbil.PDF, true).then(function (f) { s.tambah(f); });
    else if (a === 'unduh') s.jadi(function (bl) { PdfSiap.buka({ nama: S.nama, bl: bl, kecil: S.mutu === 'kecil', ket: S.hal.length + ' halaman', buat: function (kecil) { return s.susunPdf(S, kecil ? 'kecil' : S.mutu === 'kecil' ? 'tajam' : S.mutu); } }); }, 'unduh');
    else if (a === 'simpan' && S.sunting && s.cap(S) === S.sunting.awal) roti('Belum ada yang diubah.');
    else if (a === 'simpan') s.jadi(function (bl) { if (S.sunting) return s.simpanSunting(bl); ScanSimpan.buka([{ blob: bl, nama: S.nama, ext: 'pdf', halaman: s.lembaran(S).length }], { asal: 'scan', folder: S.folder, selesai: function () { s.buangDraf(); S.hal = []; s.S = null; ScanLayar.tutup(); } }); }, 'folder');
  },
  /** Selesai mengedit dokumen tersimpan: yang lama diganti, atau dijadikan dokumen baru. Mengganti memerlukan server v3.24. */
  simpanSunting: function (bl) {
    var s = this, S = s.S, a = S.sunting, x = [{ blob: bl, nama: S.nama, ext: 'pdf', halaman: s.lembaran(S).length }], o = { asal: 'scan', folder: a.o ? null : S.folder, selesai: function () { S.hal = []; s.S = null; ScanLayar.tutup(); } }, bisa = Sesi.versi('3.24.0'), siapa = a.o && Scan.orang(a.o), baru = function (n) { x[0].nama = n && n !== a.j ? n : (n || S.nama).slice(0, 110) + ' (edit)'; ScanSimpan.buka(x, o); }; if (!bisa || bl.size > ArsipDok.MAKS) return baru(S.nama);
    lembar({ judul: 'Simpan Hasil Edit', isi: medan({ n: 'judul', l: 'Nama dokumen', wajib: 1, v: S.nama, attr: 'maxlength="120" autocomplete="off" autocapitalize="sentences"' }) + '<p class="ket">Yang lama diganti dengan hasil edit ini' + (siapa ? ', tetap di folder ' + esc(siapa.nama) : '') + '. Berkas lamanya masuk ke Sampah Google Drive dan masih bisa diambil selama 30 hari. Ukurannya ' + ukuranB(bl.size) + '.</p>', tombol: [{ t: 'Simpan sebagai baru', fn: function (l) { var n = $('[name=judul]', l.badan).value.trim(); setTimeout(function () { baru(n); }, 0); } }, { t: 'Ganti yang lama', i: 'save', k: 'utama-b', fn: function (l) {
      var j = $('[name=judul]', l.badan).value.trim(); if (!j) { galatForm(l.badan, { message: 'Nama dokumen wajib diisi.', fields: { judul: 'Nama dokumen wajib diisi.' } }); return false; } if (navigator.onLine === false) { roti('Tidak ada internet. Coba lagi setelah ada sinyal.', 'err'); return false; } x[0].nama = j; l.tutup(); ScanSimpan.kirim(x, S.folder, Object.assign({ ganti: a.id, siapa: siapa && siapa.id }, o)); return false;
    } }] });
  },
  menuTambah: function () { var s = this; lembar({ judul: 'Tambah halaman', fokus: false, isi: [['t-kamera', 'scan', 'Kamera', 'Potret halaman berikutnya'], ['t-galeri', 'galeri', 'Galeri foto', 'Pilih beberapa foto sekaligus'], ['t-pdf', 'pdf', 'PDF', 'Semua halamannya ditambahkan']].map(function (x) { return '<button type="button" class="baris-k sc-pl" data-id="' + x[0] + '"><span class="ik-b">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[2] + '</b><span class="ket">' + x[3] + '</span></span></button>'; }).join(''), klik: function (e, l) { var b = e.target.closest('.sc-pl'); if (b) { l.tutup(); s.tekan(b.dataset.id); } } }); },
  nama: function () { var s = this; lembar({ judul: 'Nama dokumen', isi: medan({ n: 'nama', l: 'Nama', wajib: 1, v: s.S.nama, attr: 'maxlength="110" autocomplete="off" autocapitalize="sentences"' }), siap: function (l) { $('input', l.badan).select(); }, tombol: [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function (l) { var v = $('input', l.badan).value.trim(); if (v) { s.S.nama = v; s.judul(); s.simpanDraf(); } } }] }); },
  /** Pilihan warna dengan contoh dari halamannya sendiri. */
  warna: function (h) {
    var s = this, S = s.S, f = h.f, t = h.t || 0, l, kecil = null, gambar = function () { if (!kecil) return; ScanOlah.SARING.forEach(function (x) { var c = $('[data-f="' + x[0] + '"] canvas', l.badan), o = ScanOlah.kanvas(kecil.width, kecil.height); o.getContext('2d', { willReadFrequently: true }).drawImage(kecil, 0, 0); ScanOlah.saring(o, x[0], t, h.kt, h.tj); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); }); };
    l = lembar({ judul: 'Warna halaman', fokus: false, isi: '<div class="ss-w" role="group" aria-label="Pilihan warna">' + ScanOlah.SARING.map(function (x) { return '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (x[0] === f) + '"><canvas></canvas><b>' + x[1] + '</b></button>'; }).join('') + '</div><label class="edf-l ss-g2">Terang<input type="range" min="-60" max="60" value="' + t + '" name="t"><output>' + t + '</output></label><label class="sc-ck"><input type="checkbox" class="cek" name="semua"' + (S.hal.length > 1 && !h.f2 ? ' checked' : '') + '><span>Terapkan ke semua halaman foto</span></label>',
      klik: function (e) { var b = e.target.closest('[data-f]'); if (!b) return; f = b.dataset.f; $$('[data-f]', l.badan).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }, ketik: function (e) { if (e.target.name === 't') { t = Number(e.target.value); $('output', l.badan).textContent = t; clearTimeout(s._tw); s._tw = setTimeout(gambar, 60); } },
      tombol: [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function () { var semua = $('[name=semua]', l.badan).checked; h.f2 = semua ? 0 : 1; (semua ? S.hal.filter(function (x) { return x.j === 'foto'; }) : [h]).forEach(function (x) { x.f = f; x.t = t; s.olah(x, x === h); }); if (semua) S.f = f; s.simpanDraf(); } }] });
    s.sumber(h).then(function (b) { if (!l.el.isConnected) return; kecil = ScanOlah.putar(ScanOlah.luruskan(b, h.q, 300), h.r); gambar(); });
  },
  /** Layar edit satu halaman: potong, sudut, putar, warna, noda, dan menutup data rahasia. */
  edit: function (h) { var s = this; if (h.j === 'foto' && !h.b) return roti('Fotonya masih disiapkan. Coba lagi sebentar.'); return muatAdmin('scan-edit').then(function () { if (s.S && s.S.hal.indexOf(h) > -1) ScanEdit.buka(h); }).catch(function (e) { roti(e.message, 'err'); }); },
  atur: function () {
    var s = this, S = s.S, B = function (n, v, op) { return '<div class="ss-o" role="group" aria-label="' + n + '" data-n="' + v + '">' + op.map(function (x) { return '<button type="button" class="keping" data-v="' + x[0] + '" aria-pressed="' + (String(S[v]) === String(x[0])) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }, tanda = function (l) { $$('.ss-o', l.badan).forEach(function (g) { $$('.keping', g).forEach(function (b) { var y = String(S[g.dataset.n]) === b.dataset.v; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); }); }); $('[data-km]', l.badan).textContent = s.MUTU[S.mutu][2] + ', ' + s.MUTU[S.mutu][3] + '.'; };
    lembar({ judul: 'Atur PDF', fokus: false, isi: '<h3 class="ss-h">Ukuran kertas</h3>' + B('Ukuran kertas', 'kertas', Object.keys(s.KERTAS).map(function (k) { return [k, s.KERTAS[k][2]]; })) + '<h3 class="ss-h">Susunan</h3>' + B('Susunan', 'muat', [[1, 'Satu per lembar'], [2, 'Dua per lembar']]) + '<p class="ket">Dua per lembar cocok untuk KTP atau kartu, depan dan belakang.</p><h3 class="ss-h">Nomor halaman</h3>' + B('Nomor halaman', 'nomor', [[0, 'Tanpa nomor'], [1, 'Pakai nomor']]) + '<h3 class="ss-h">Mutu gambar</h3>' + B('Mutu gambar', 'mutu', Object.keys(s.MUTU).map(function (k) { return [k, s.MUTU[k][2]]; })) + '<p class="ket" data-km></p>', siap: tanda,
      klik: function (e, l) { var b = e.target.closest('.ss-o .keping'); if (!b) return; var n = b.closest('.ss-o').dataset.n, v = b.dataset.v; S[n] = /^\d+$/.test(v) ? Number(v) : v; if (n === 'kertas' || n === 'mutu') simpanL(n === 'mutu' ? 'scn_mt' : 'scn_kertas', v); tanda(l); s.berubah(); }, tombol: [{ t: 'Selesai', i: 'check', k: 'utama-b' }] });
  },
  lain: function () {
    var s = this, S = s.S; lembar({ judul: S.nama, fokus: false, isi: [['jpg', 'image', 'Simpan sebagai foto JPG', S.hal.length + ' foto'], ['tulisan', 'tulis', 'Ambil tulisannya', 'Dibaca dari gambar, lalu bisa disalin']].concat(S.sunting ? [] : [['buang', 'delete', 'Buang scan ini', 'Semua halaman dihapus']]).map(function (x) { return '<button type="button" class="baris-k sc-pl" data-id="' + x[0] + '"><span class="ik-b ' + (x[0] === 'buang' ? 'm' : '') + '">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[2] + '</b><span class="ket">' + x[3] + '</span></span></button>'; }).join(''), klik: function (e, l) {
      var b = e.target.closest('.sc-pl'); if (!b) return; l.tutup(); if (b.dataset.id === 'buang') tanya('Buang scan ini?', S.hal.length + ' halaman akan hilang.', 'Buang', 'merah').then(function (y) { if (y) s.buangDraf().then(function () { S.hal = []; s.S = null; ScanLayar.tutup(); }); });
      else if (b.dataset.id === 'tulisan') s.jadi(function (bl) { new Response(bl).arrayBuffer().then(function (buf) { ScanHal.alat('tulisan', [{ buf: buf, nama: S.nama }]); }); }, 'unduh', S.mutu === 'asli' ? 'tajam' : ''); else s.foto_(S);
    } });
  },
  foto_: function (S) { var s = this, o = [], nm = NamaBerkas.rapi(S.nama) || 'Scan', n = S.hal.length; Layar.buka({ persen: 0, judul: 'Membuat foto', ket: 'Mohon tunggu.', tombol: [] }); S.hal.reduce(function (p, h, i) { return p.then(function () { return s.kanvas(h, s.MUTU[S.mutu][0]); }).then(function (c) { return s.blob(c, 'image/jpeg', S.mutu === 'asli' ? 1 : .88); }).then(function (b) { o.push([b, nm + (n > 1 ? ' ' + ('0' + (i + 1)).slice(-2) : '') + '.jpg']); Layar.isi({ persen: (i + 1) / n * 100, judul: 'Membuat foto ' + (i + 1) + ' dari ' + n, ket: 'Mohon tunggu.', tombol: [] }); }); }, Promise.resolve()).then(function () { Layar.tutup(); if (o.length < 6 || IOS) return unduhBanyak(o); return Promise.all(o.map(function (x) { return new Response(x[0]).arrayBuffer().then(function (b) { return [x[1], new Uint8Array(b)]; }); })).then(function (b) { unduh(new Blob([Xlsx.zip(b)], { type: 'application/zip' }), nm + '.zip'); }); }).catch(function (e) { Layar.tutup(); roti(e.message, 'err'); }); },

  /* ---------------------------------------------------------- PDF */
  /** Menunggu semua halaman selesai diolah, lalu membuat PDF dengan layar progres. */
  jadi: function (fn, batas, mutu) { var s = this, S = s.S; if (!S.hal.length) return; Layar.buka({ persen: 0, lembar: 1, judul: 'Menyusun PDF', ket: S.hal.length + ' halaman', tombol: [] }); s.antre.then(function () { return s.susunPdf(S, mutu || S.mutu, function (p) { if (Layar.el) Layar.isi({ persen: p * 100, lembar: 1, judul: 'Menyusun PDF', ket: S.hal.length + ' halaman', tombol: [] }); }, batas); }).then(function (b) { Layar.tutup(); fn(b); }, function (e) { Layar.tutup(); roti('PDF gagal dibuat. ' + (e && e.message || ''), 'err'); }); },
  /** Foto paling tajam yang muat di jatahnya. Dicoba tanpa kompres dulu (PNG), lalu JPEG mutu penuh, baru diturunkan sedikit demi sedikit. */
  padat: function (c, jatah) {
    var s = this, W = Math.max(c.width, c.height), penuh = 0, turun = function (i) {
      var t = s.TURUN[i], akhir = i === s.TURUN.length - 1; if (!akhir && penuh * t[2] * (t[0] > 1 ? Math.min(1, W / 3423) : 1) > jatah * 1.15 || t[0] > 1 && t[0] >= W && !akhir) return turun(i + 1); var k = t[0] > 1 && t[0] < W ? ScanOlah.kecilkan(c, t[0]) : c;
      return s.blob(k, 'image/jpeg', t[1], k === c).then(function (b) { return b.size <= jatah || akhir ? b : turun(i + 1); });
    };
    return s.utuh(c).then(function (u) { return u && u.n <= Math.min(jatah, s.BATAS.foto) ? u : s.blob(c, 'image/jpeg', 1, true).then(function (j) { penuh = j.size; return j.size <= jatah ? j : turun(0); }); }).then(function (b) { c.width = c.height = 0; return b; }, function (e) { c.width = c.height = 0; throw e; });
  },
  /** Titik gambar yang sama persis, dalam susunan yang bisa langsung dimasukkan ke PDF: {w, h, u, n}. Null bila browsernya tidak bisa. */
  utuh: function (c) {
    var w = c.width, h = c.height; return this.blob(c, 'image/png', 1, true).then(function (b) { return new Response(b).arrayBuffer(); }).then(function (B) {
      var u = new Uint8Array(B), v = new DataView(B), i = 8, o = [], n = 0, k, p, t; while (i < u.length) { p = v.getUint32(i); t = String.fromCharCode(u[i + 4], u[i + 5], u[i + 6], u[i + 7]); if (t === 'IHDR' && (u[i + 16] !== 8 || u[i + 17] !== 2 || u[i + 20])) { o = null; break; } if (t === 'IDAT') { o.push(u.subarray(i + 8, i + 8 + p)); n += p; } i += 12 + p; }
      if (o) { k = new Uint8Array(n); n = 0; o.forEach(function (x) { k.set(x, n); n += x.length; }); return k; }
      if (!window.CompressionStream) return null; var d = c.getContext('2d').getImageData(0, 0, w, h).data, L = w * 3 + 1, x, y, a = 0, q = w * 4; k = new Uint8Array(L * h); n = 0;          // PNG dari Safari menyertakan lapisan tembus pandang, jadi disusun sendiri
      for (y = 0; y < h; y++) { k[n++] = 2; for (x = 0; x < w; x++, a += 4) { k[n++] = d[a] - (y ? d[a - q] : 0); k[n++] = d[a + 1] - (y ? d[a + 1 - q] : 0); k[n++] = d[a + 2] - (y ? d[a + 2 - q] : 0); } }
      return new Response(new Blob([k]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer().then(function (z) { return new Uint8Array(z); });
    }).then(function (u) { return u && { w: w, h: h, u: u, n: u.length }; }).catch(function () { return null; });
  },
  /** batas: 'folder' atau 'unduh' (bawaan). Hanya mutu Paling tajam yang memerlukannya, mutu lain ukurannya sudah tetap. */
  susunPdf: function (S, mutu, maju, batas) {
    var s = this, M = s.MUTU[mutu], L = s.lembaran(S), asal = {}, no = 0, sisaFoto = S.hal.filter(function (h) { return h.j === 'foto'; }).length, jatah = s.BATAS[batas || 'unduh'];
    Object.keys(s.pdfs).forEach(function (k) { var p = s.pdfs[k], n = S.hal.filter(function (h) { return h.p === k; }).length; if (n) jatah -= p.buf.byteLength * Math.min(1, n / (p.dok ? p.dok.numPages : n)); }); jatah = Math.max(2e6, jatah);
    return muatSkrip('js/vendor/pdf-lib.min.js').then(function () { return PDFLib.PDFDocument.create(); }).then(function (d) {
      d.setTitle(S.nama); d.setCreator('SIREKAP DAMKAR'); d.setProducer('SIREKAP DAMKAR'); var huruf = null;
      /* PDF asal yang tidak bisa disalin (misalnya terkunci) dijadikan gambar. */
      var sumber = function (k) { return asal[k] = asal[k] || PDFLib.PDFDocument.load(s.pdfs[k].buf).catch(function () { return null; }); };
      var tajam = function (x, hal, K) {
        return s.kanvas(x.hal, M[0]).then(function (c) { var o = ScanOlah.kanvas(c.width, c.height); o.getContext('2d', { alpha: false }).drawImage(c, 0, 0); c.width = c.height = 0; return s.padat(o, jatah / Math.max(1, sisaFoto)); }).then(function (b) {
          var y = K.h - x.y - x.h, P = PDFLib; sisaFoto--; jatah -= b.n || b.size; if (!b.u) return new Response(b).arrayBuffer().then(function (u) { return d.embedJpg(u); }).then(function (g) { hal.drawImage(g, { x: x.x, y: y, width: x.w, height: x.h }); });
          var r = d.context.register(P.PDFRawStream.of(d.context.obj({ Type: 'XObject', Subtype: 'Image', Width: b.w, Height: b.h, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'FlateDecode', DecodeParms: { Predictor: 15, Colors: 3, BitsPerComponent: 8, Columns: b.w } }), b.u));
          hal.pushOperators(P.pushGraphicsState(), P.concatTransformationMatrix(x.w, 0, 0, x.h, x.x, y), P.drawObject(hal.node.newXObject('Foto', r)), P.popGraphicsState());
        });
      };
      var foto = mutu === 'asli' ? tajam : function (x, hal, K) { return s.kanvas(x.hal, M[0]).then(function (c) { return s.blob(c, 'image/jpeg', M[1]); }).then(function (b) { return new Response(b).arrayBuffer(); }).then(function (b) { return d.embedJpg(b); }).then(function (g) { hal.drawImage(g, { x: x.x, y: K.h - x.y - x.h, width: x.w, height: x.h }); }); };
      var isi = function (x, hal, K) {
        if (x.hal.j === 'foto') return foto(x, hal, K); return sumber(x.hal.p).then(function (sd) {
          if (!sd) return foto(x, hal, K); var p = sd.getPage(x.hal.n - 1), rot = (((p.getRotation().angle + x.hal.r * 90) % 360) + 360) % 360, kk = p.getCropBox(), y0 = K.h - x.y - x.h, k = ScanOlah.putarK(x.hal.k || [0, 0, 1, 1], -rot / 90);
          return d.embedPage(p, { left: kk.x + k[0] * kk.width, bottom: kk.y + (1 - k[3]) * kk.height, right: kk.x + k[2] * kk.width, top: kk.y + (1 - k[1]) * kk.height }).then(function (g) { var o = rot % 180 ? { width: x.h, height: x.w } : { width: x.w, height: x.h }; o.rotate = PDFLib.degrees(-rot); o.x = x.x + (rot === 180 || rot === 270 ? x.w : 0); o.y = y0 + (rot === 90 || rot === 180 ? x.h : 0); hal.drawPage(g, o); }, function () { return foto(x, hal, K); });
        });
      };
      return L.reduce(function (p, K, i) {
        return p.then(function () {
          var x = K.isi[0], h = x.hal; if (S.muat === 1 && h.j === 'pdf' && !h.k && (S.kertas === 'PAS' || (Math.abs((h.r % 2 ? h.tg : h.lb) - K.w) < 6 && Math.abs((h.r % 2 ? h.lb : h.tg) - K.h) < 6))) return sumber(h.p).then(function (sd) { if (!sd) { var q = d.addPage([K.w, K.h]); return foto(x, q, K).then(function () { return q; }); } return d.copyPages(sd, [h.n - 1]).then(function (c) { if (h.r) c[0].setRotation(PDFLib.degrees((c[0].getRotation().angle + h.r * 90) % 360)); return d.addPage(c[0]); }); });
          var hal = d.addPage([K.w, K.h]); return K.isi.reduce(function (q, y) { return q.then(function () { return isi(y, hal, K); }); }, Promise.resolve()).then(function () { return hal; });
        }).then(function (hal) {
          if (S.nomor) return (huruf ? Promise.resolve(huruf) : d.embedFont(PDFLib.StandardFonts.Helvetica)).then(function (f) { huruf = f; var t = String(i + 1), w = f.widthOfTextAtSize(t, 10), z = hal.getSize(); hal.drawRectangle({ x: z.width / 2 - w / 2 - 5, y: 14, width: w + 10, height: 15, color: PDFLib.rgb(1, 1, 1) }); hal.drawText(t, { x: z.width / 2 - w / 2, y: 18, size: 10, font: f, color: PDFLib.rgb(.1, .1, .1) }); });
        }).then(function () { no++; if (maju) maju(no / L.length * .95); return jeda(0); });
      }, Promise.resolve()).then(function () { return d.save(); }).then(function (u) { return new Blob([u], { type: 'application/pdf' }); });
    });
  }
};

/* ------------------------------------------------------------ satu halaman dengan resolusi penuh, bisa diperbesar sampai titik aslinya */
var ScanBesar = {
  /** buat(): menjanjikan kanvas halamannya. Cubit dengan dua jari, ketuk dua kali, tombol, atau roda tetikus + Ctrl. */
  buka: function (judul, buat) {
    var el = document.createElement('div'), sebelum = document.activeElement, c = null, z = 1, dasar = 1, jari = null, tek; el.className = 'sbs'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', judul);
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-b="tutup" aria-label="Tutup">' + ik('close') + '</button><div><b>' + esc(judul) + '</b><span>Menyiapkan…</span></div><button type="button" class="tbl-ik" data-b="kecil" aria-label="Perkecil" disabled>' + ik('minus') + '</button><button type="button" class="tbl-ik" data-b="besar" aria-label="Perbesar" disabled>' + ik('add') + '</button></header><div class="sbs-i"><span class="ss-t putar"></span></div>'; document.body.appendChild(el); el.focus({ preventScroll: true });
    var w = $('.sbs-i', el), asli = function () { return 1 / dasar / (window.devicePixelRatio || 1); }, maks = function () { return Math.max(3, asli() * 2); }, ketuk = null;          // asli: satu titik foto tepat satu titik layar
    var ukur = function (n, x, y) { if (!c) return; n = Math.max(1, Math.min(maks(), n)); var R = w.getBoundingClientRect(), a = x == null ? R.width / 2 : x - R.left, b = y == null ? R.height / 2 : y - R.top, k = c.getBoundingClientRect(), u = (a + R.left - k.left) / k.width, v = (b + R.top - k.top) / k.height; z = n; c.style.width = Math.round(c.width * dasar * z) + 'px'; k = c.getBoundingClientRect(); w.scrollLeft += k.left + u * k.width - a - R.left; w.scrollTop += k.top + v * k.height - b - R.top; $('[data-b=kecil]', el).disabled = z <= 1.01; $('[data-b=besar]', el).disabled = z >= maks() - .01; };
    var pas = function () { if (!c) return; dasar = Math.min(w.clientWidth / c.width, 900 / c.width, Math.max(.05, w.clientHeight / c.height) * (w.clientWidth < 700 ? 9 : 1.6)); ukur(z); };
    var tutup = function () { if (!el.isConnected) return; el.remove(); if (c) c.width = c.height = 0; document.removeEventListener('keydown', tek, true); window.removeEventListener('resize', pas); window.removeEventListener('pindah', tutup); if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); }, jarak = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
    tek = function (e) { if (e.key === 'Escape') { e.stopPropagation(); tutup(); } else if (e.key === '+' || e.key === '=') ukur(z * 1.5); else if (e.key === '-') ukur(z / 1.5); }; document.addEventListener('keydown', tek, true); window.addEventListener('resize', pas); window.addEventListener('pindah', tutup);
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (b) { if (b.dataset.b === 'tutup') tutup(); else ukur(b.dataset.b === 'besar' ? z * 1.6 : z / 1.6); } }); w.addEventListener('click', function (e) { var t = Date.now(); if (ketuk && t - ketuk.t < 350 && Math.hypot(e.clientX - ketuk.x, e.clientY - ketuk.y) < 30) { ketuk = null; ukur(z > 1.2 ? 1 : Math.max(2.2, asli()), e.clientX, e.clientY); } else ketuk = { t: t, x: e.clientX, y: e.clientY }; });
    w.addEventListener('touchstart', function (e) { if (e.touches.length === 2) jari = { d: jarak(e.touches), z: z }; }, { passive: true }); w.addEventListener('touchmove', function (e) { if (!jari || e.touches.length !== 2) return; e.preventDefault(); ukur(jari.z * jarak(e.touches) / jari.d, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2); }, { passive: false }); w.addEventListener('touchend', function () { jari = null; }); w.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); ukur(z * Math.exp(-e.deltaY / 240), e.clientX, e.clientY); }, { passive: false });
    buat().then(function (k) { if (!el.isConnected) { k.width = k.height = 0; return; } c = k; w.innerHTML = ''; w.appendChild(c); $('header span', el).textContent = angka(c.width) + ' × ' + angka(c.height) + ' titik. Cubit atau ketuk dua kali untuk memperbesar'; pas(); }).catch(function () { tutup(); roti('Halaman ini tidak bisa diperbesar.', 'err'); });
  }
};

/* ------------------------------------------------------------ mengatur empat sudut kertas, dengan kaca pembesar */
var ScanSudut = {
  buka: function (foto, h, pakai) {
    var el = document.createElement('div'), q = (h.q || ScanOlah.PENUH()).map(function (p) { return p.slice(); }), r = h.r, W = ScanOlah.lebar(foto), H = ScanOlah.tinggi(foto), tarik = null, S, ox, oy, T = {}, sebelum = document.activeElement, kecil = ScanOlah.kecilkan(foto, 1400);
    el.className = 'edf sud'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Atur sudut kertas'); el.tabIndex = -1;
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-u="batal" aria-label="Batal">' + ik('close') + '</button><h2>Atur sudut kertas</h2><button type="button" class="btn langit" data-u="pakai">' + ik('check') + 'Pakai</button></header><div class="edf-m"><canvas></canvas><canvas class="sud-k" width="220" height="220" hidden></canvas></div><div class="edf-b"><div class="edf-a"><p class="ket" role="status">Tarik titiknya ke sudut kertas. Titik di tengah menggeser satu sisi.</p></div><nav><button type="button" data-u="cari">' + ik('auto') + 'Cari sendiri</button><button type="button" data-u="penuh">' + ik('layar_penuh') + 'Seluruh foto</button><button type="button" data-u="putar">' + ik('putar_kanan') + 'Putar</button></nav></div>';
    document.body.appendChild(el); el.focus({ preventScroll: true }); var m = $('.edf-m', el), c = $('canvas', m), g = c.getContext('2d'), k = $('.sud-k', m), kg = k.getContext('2d');
    var ukur = function () { var d = window.devicePixelRatio || 1, w = m.clientWidth, t = m.clientHeight, a = r % 2 ? H : W, b = r % 2 ? W : H; S = Math.min((w - 48) / a, (t - 48) / b); ox = w / 2; oy = t / 2; c.width = w * d; c.height = t * d; c.style.width = w + 'px'; c.style.height = t + 'px'; T.d = d; lukis(); };
    /** Titik foto (0-1) ke titik layar, dan sebaliknya, memperhitungkan putarannya. */
    var ke = function (p) { var x = (p[0] - .5) * W * S, y = (p[1] - .5) * H * S, a = r * Math.PI / 2, s = Math.round(Math.sin(a)), o = Math.round(Math.cos(a)); return [ox + x * o - y * s, oy + x * s + y * o]; }, dari = function (x, y) { x -= ox; y -= oy; var a = -r * Math.PI / 2, s = Math.round(Math.sin(a)), o = Math.round(Math.cos(a)); return [Math.max(0, Math.min(1, (x * o - y * s) / (W * S) + .5)), Math.max(0, Math.min(1, (x * s + y * o) / (H * S) + .5))]; };
    var titik = function () { return q.map(function (p, i) { return { p: p, i: i }; }).concat([0, 1, 2, 3].map(function (i) { var a = q[i], b = q[(i + 1) % 4]; return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s: i }; })); };
    var lukis = function () {
      g.setTransform(T.d, 0, 0, T.d, 0, 0); g.clearRect(0, 0, m.clientWidth, m.clientHeight); g.save(); g.translate(ox, oy); g.rotate(r * Math.PI / 2); g.drawImage(kecil, -W * S / 2, -H * S / 2, W * S, H * S); g.restore(); var P = q.map(ke), sah = ScanOlah.cembung(q);
      g.beginPath(); g.rect(0, 0, m.clientWidth, m.clientHeight); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fillStyle = 'rgba(8,12,24,.55)'; g.fill('evenodd'); g.beginPath(); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.strokeStyle = sah ? '#4FB3F6' : '#ff6b6b'; g.lineWidth = 2.5; g.stroke();
      titik().forEach(function (t) { var p = ke(t.p), z = t.s == null ? 11 : 7; g.beginPath(); g.arc(p[0], p[1], z, 0, 7); g.fillStyle = tarik && (tarik.i === t.i && tarik.s === t.s) ? '#FFB02E' : '#fff'; g.fill(); g.strokeStyle = '#0A00B4'; g.lineWidth = 2.5; g.stroke(); });
      if (tarik && tarik.i != null) { var a = ke(q[tarik.i]), z2 = 2.6, kn = a[0] < m.clientWidth / 2; k.hidden = false; k.style.left = kn ? 'auto' : '12px'; k.style.right = kn ? '12px' : 'auto'; kg.fillStyle = '#0d1322'; kg.fillRect(0, 0, 220, 220); kg.save(); kg.translate(110, 110); kg.scale(z2, z2); kg.translate(-a[0], -a[1]); kg.translate(ox, oy); kg.rotate(r * Math.PI / 2); kg.drawImage(foto, -W * S / 2, -H * S / 2, W * S, H * S); kg.restore(); kg.save(); kg.translate(110, 110); kg.scale(z2, z2); kg.translate(-a[0], -a[1]); kg.beginPath(); P.forEach(function (p, i) { kg[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); kg.closePath(); kg.strokeStyle = '#4FB3F6'; kg.lineWidth = 1; kg.stroke(); kg.restore(); } else k.hidden = true; $('[data-u=pakai]', el).disabled = !sah;
    };
    var pos = function (e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', function (e) { var p = pos(e), best = null, bd = 44; titik().forEach(function (t) { var a = ke(t.p), d = Math.hypot(a[0] - p[0], a[1] - p[1]) * (t.s == null ? 1 : 1.25); if (d < bd) { bd = d; best = t; } }); if (!best) return; e.preventDefault(); c.setPointerCapture(e.pointerId); var a = ke(best.p); tarik = { i: best.i, s: best.s, dx: a[0] - p[0], dy: a[1] - p[1], awal: q.map(function (x) { return x.slice(); }), m: best.p }; lukis(); });
    c.addEventListener('pointermove', function (e) { if (!tarik) return; var p = pos(e), t = dari(p[0] + tarik.dx, p[1] + tarik.dy); if (tarik.i != null) q[tarik.i] = t; else { var dx = t[0] - tarik.m[0], dy = t[1] - tarik.m[1]; [tarik.s, (tarik.s + 1) % 4].forEach(function (i) { q[i] = [Math.max(0, Math.min(1, tarik.awal[i][0] + dx)), Math.max(0, Math.min(1, tarik.awal[i][1] + dy))]; }); } lukis(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { if (tarik) { tarik = null; lukis(); } }); });
    var tutup = function () { el.remove(); kecil.width = kecil.height = 0; window.removeEventListener('resize', ukur); window.removeEventListener('pindah', tutup); document.removeEventListener('keydown', tek, true); if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); }, tek = function (e) { if (e.key === 'Escape') { e.stopPropagation(); tutup(); } };
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-u]'); if (!b) return; var a = b.dataset.u; if (a === 'batal') tutup(); else if (a === 'pakai') { tutup(); pakai(q, r); } else if (a === 'penuh') { q = ScanOlah.PENUH(); lukis(); } else if (a === 'putar') { r = (r + 1) % 4; ukur(); } else if (a === 'cari') { var x = ScanOlah.cari(foto, true); if (x) { q = x.q; lukis(); } $('.edf-a .ket', el).textContent = x ? 'Tepi kertas ketemu. Geser titiknya bila belum pas.' : 'Tepi kertas tidak ketemu. Tarik titiknya sendiri.'; } });
    window.addEventListener('resize', ukur); window.addEventListener('pindah', tutup); document.addEventListener('keydown', tek, true); ukur();
  }
};
