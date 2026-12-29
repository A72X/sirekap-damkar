/* ==========================================================================
   scan-susun.js — menyusun halaman scan dengan pratinjau langsung. (v3.22)
   Yang tampil di layar sama dengan PDF-nya: letak gambar dihitung satu kali
   (lembaran) dan dipakai keduanya. Foto asli selalu disimpan, jadi sudut dan
   warnanya bisa diubah lagi tanpa menurunkan mutu. Selama belum disimpan,
   susunannya tersimpan sebagai draf di perangkat ini.
   ========================================================================== */
'use strict';
var ScanSusun = {
  MAKS: 100, LIHAT: 1000, KERTAS: { A4: [595.28, 841.89, 'A4'], F4: [609.45, 935.43, 'F4 (Folio)'], LETTER: [612, 792, 'Letter'], PAS: [0, 0, 'Pas gambar'] },
  MUTU: { kecil: [1240, .62, 'Kecil', 'untuk WhatsApp'], sedang: [1860, .76, 'Sedang', 'untuk arsip'], tajam: [2700, .86, 'Tajam', 'untuk dicetak'] },
  S: null, el: null, pilih: '', url: {}, antre: Promise.resolve(), pdfs: {},

  /* ---------------------------------------------------------- mulai, draf */
  baru: function (o) { var d = new Date(); return { nama: 'Scan ' + tgl(hariIni()).replace(/ \d{4}$/, '') + ' ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2), folder: o.folder, kertas: bacaL('scn_kertas', 'A4'), mutu: bacaL('scn_mutu', 'sedang'), nomor: 0, muat: 1, f: 'cerah', hal: [] }; },
  /** o: {kamera, foto:[File], folder}. Bila masih ada draf, ditanyakan dulu. */
  mulai: function (o) {
    var s = this; return Kotak.ambil('gambar', 'scn_draf_' + Sesi.id).catch(function () { }).then(function (d) {
      if (!d || !d.hal || !d.hal.length) return s.buka(s.baru(o), o);
      lembar({ judul: 'Masih ada scan yang belum disimpan', fokus: false, isi: '<p><b style="font-weight:500">' + esc(d.nama) + '</b>, ' + d.hal.length + ' halaman.</p>', tombol: [{ t: 'Buang, mulai baru', fn: function () { s.buangDraf().then(function () { s.buka(s.baru(o), o); }); } }, { t: 'Tambahkan ke situ', k: 'utama-b', i: 'add', fn: function () { s.lanjut(o); } }] });
    });
  },
  kunci: function () { return 'scn_draf_' + Sesi.id; },
  lanjut: function (o) {
    var s = this; return Kotak.ambil('gambar', s.kunci()).then(function (d) {
      if (!d) return roti('Scan ini sudah tidak ada.', 'err'); return Promise.all(d.hal.map(function (h) { return h.j === 'foto' ? Kotak.ambil('gambar', 'scn_b_' + h.id).then(function (b) { h.b = b; }) : null; }).concat(Object.keys(d.pdf || {}).map(function (k) { return Kotak.ambil('gambar', 'scn_b_' + k).then(function (b) { s.pdfs[k] = { buf: b }; }); }))).then(function () {
        d.hal = d.hal.filter(function (h) { return h.j === 'foto' ? h.b : s.pdfs[h.p] && s.pdfs[h.p].buf; }); delete d.pdf; s.buka(d, o || {});
      });
    });
  },
  simpanDraf: debounce(function () {
    var s = ScanSusun, S = s.S; if (!S) return; var d = Object.assign({}, S, { pdf: {} }); d.hal = S.hal.filter(function (h) { return h.b || h.j === 'pdf'; }).map(function (h) { var x = Object.assign({}, h); delete x.b; if (h.j === 'pdf') d.pdf[h.p] = 1; return x; });
    s.antreDraf = (s.antreDraf || Promise.resolve()).then(function () { if (s.S !== S) return null; return S.hal.length ? Kotak.simpan('gambar', s.kunci(), d) : Kotak.buang('gambar', s.kunci()); }).catch(function () { });
  }, 500),
  /** Isi draf yang berat (foto dan PDF asal) disimpan sekali saja saat halamannya ditambahkan. */
  titip: function (id, isi) { return Kotak.simpan('gambar', 'scn_b_' + id, isi).catch(function () { }); },
  buangDraf: function () { var s = this, k = s.kunci(); return Kotak.ambil('gambar', k).then(function (d) { return Promise.all((d ? d.hal.map(function (h) { return h.j === 'foto' ? h.id : h.p; }) : []).concat(s.S ? s.S.hal.map(function (h) { return h.j === 'foto' ? h.id : h.p; }) : []).map(function (i) { return Kotak.buang('gambar', 'scn_b_' + i); })); }).catch(function () { }).then(function () { return Kotak.buang('gambar', k); }).catch(function () { }); },

  buka: function (S, o) {
    var s = this; s.S = S; s.pilih = ''; s.url = {}; s.el = ScanLayar.buka({ judul: S.nama, kelas: 'ss', isi: '<div class="ss-g"></div>', kaki: '<nav><button type="button" data-w="tambah">' + ik('add') + '<span>Tambah</span></button><button type="button" data-w="atur">' + ik('tune') + '<span>Atur</span></button><button type="button" data-w="unduh">' + ik('download') + '<span>Unduh</span></button></nav><button type="button" class="btn utama-b" data-w="simpan">' + ik('save') + 'Simpan</button>',
      klik: function (a, b) { s.tekan(a, b); }, tutup: function () { Object.keys(s.url).forEach(function (k) { URL.revokeObjectURL(s.url[k]); }); s.simpanDraf(); setTimeout(function () { if (!ScanLayar.el) { s.S = null; s.pdfs = {}; s.kini = null; } if (Router.kini && Router.kini.id === 'scan' && !ScanLayar.el) Halaman.scan.siap(Router.kini); }, 700); } }).el;
    s.gambar(); S.hal.forEach(function (h) { s.olah(h); }); if (o.foto && o.foto.length) s.tambah(o.foto); if (o.kamera) s.kamera();
  },

  /* ---------------------------------------------------------- menambah halaman */
  kamera: function () { var s = this, sisa = s.MAKS - s.S.hal.length; if (sisa < 1) return s.penuh(); ScanKamera.buka({ maks: sisa, tambah: function (bl, q) { s.foto(bl, q); }, selesai: function () { if (s.S && !s.S.hal.length && s.el.isConnected) ScanLayar.tutup(); } }); },
  penuh: function () { roti('Sudah ' + this.MAKS + ' halaman. Simpan dulu, lalu mulai scan yang baru.', 'err'); },
  tambah: function (files) { var s = this, a = Array.prototype.slice.call(files); a.forEach(function (f) { if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) s.pdf(f); else s.foto(f); }); },
  foto: function (f, q) {
    var s = this, S = s.S; if (S.hal.length >= s.MAKS) return s.penuh(); var h = { id: uid('h'), j: 'foto', q: q || null, r: 0, f: S.f, t: 0, l: 3 / 4 }; S.hal.push(h); s.gambar(); s.keBawah();
    s.antre = s.antre.then(function () {
      if (s.S !== S || S.hal.indexOf(h) < 0) return null; return Gambar.bitmap(f).then(function (b) {
        var c = ScanOlah.kecilkan(b, 3000); if (b.close) b.close(); if (!h.q) { try { var k = ScanOlah.cari(c, true); h.q = k ? k.q : ScanOlah.PENUH(); h.oto = k ? 1 : 0; } catch (e) { h.q = ScanOlah.PENUH(); } } return new Promise(function (ok) { c.toBlob(function (bl) { c.width = c.height = 0; ok(bl); }, 'image/jpeg', .9); });
      }).then(function (bl) { if (!bl) throw new Error('kosong'); h.b = bl; s.titip(h.id, bl).then(s.simpanDraf); return s.olah(h, true); }).catch(function () { S.hal.splice(S.hal.indexOf(h), 1); if (s.S === S) { s.gambar(); roti('Satu foto tidak bisa dibuka, jadi dilewati.', 'err'); } });
    });
  },
  pdfjs: function () { return muatSkrip('js/penampil.js').then(function () { return Penampil.pdfjs(); }); },
  pdf: function (f) {
    var s = this, S = s.S, k = uid('p'); s.antre = s.antre.then(function () {
      return (f.buf ? Promise.resolve(f.buf) : ArsipDok.baca(f)).then(function (buf) { return s.pdfjs().then(function () { return Penampil.dokPdf(new Uint8Array(buf)); }).then(function (d) {
        s.pdfs[k] = { buf: buf, dok: d }; s.titip(k, buf); var a = [], n = Math.min(d.numPages, s.MAKS - S.hal.length); if (n < d.numPages) s.penuh(); for (var i = 1; i <= n; i++) a.push(i); if (!S.hal.length && f.name) { S.nama = f.name.replace(/\.pdf$/i, '').slice(0, 110); s.judul(); }
        return a.reduce(function (p, i) { return p.then(function () { return d.getPage(i); }).then(function (g) { var v = g.getViewport({ scale: 1 }); S.hal.push({ id: uid('h'), j: 'pdf', p: k, n: i, r: 0, l: v.width / v.height, lb: v.width, tg: v.height }); }); }, Promise.resolve()).then(function () { if (s.S !== S) return; s.gambar(); s.simpanDraf(); S.hal.forEach(function (h) { if (h.p === k) s.olah(h); }); });
      }); }).catch(function (e) { roti(/password|encrypt/i.test((e.name || '') + e.message) ? 'PDF ini diberi sandi, jadi tidak bisa dipakai.' : 'PDF ini tidak bisa dibuka.', 'err'); });
    });
  },

  /* ---------------------------------------------------------- mengolah satu halaman */
  /** Foto asli yang sedang dipakai disimpan di memori, jadi mengganti warna atau sudutnya terasa seketika. */
  sumber: function (h) { var s = this; if (s.kini && s.kini.id === h.id) return s.kini.p; var p = Gambar.bitmap(h.b).then(function (b) { return b; }); s.kini = { id: h.id, p: p }; return p; },
  kanvas: function (h, maks) {
    var s = this; if (h.j === 'foto') return s.sumber(h).then(function (b) { return ScanOlah.jadikan(b, h, maks); });
    return s.halPdf(h).then(function (g) { var v = g.getViewport({ scale: 1, rotation: g.rotate + h.r * 90 }), z = maks / Math.max(v.width, v.height), vp = g.getViewport({ scale: z, rotation: g.rotate + h.r * 90 }), c = ScanOlah.kanvas(vp.width, vp.height); return g.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise.then(function () { return c; }); });
  },
  halPdf: function (h) { var s = this, p = s.pdfs[h.p]; p.buka = p.buka || (p.dok ? Promise.resolve(p.dok) : s.pdfjs().then(function () { return Penampil.dokPdf(new Uint8Array(p.buf)); })); return p.buka.then(function (d) { return d.getPage(h.n); }); },
  blob: function (c, jenis, mutu) { return new Promise(function (ok, no) { c.toBlob(function (b) { c.width = c.height = 0; if (b) ok(b); else no(new Error('Gambar gagal dibuat. Tutup aplikasi lain, lalu coba lagi.')); }, jenis || 'image/jpeg', mutu || .82); }); },
  /** Membuat ulang gambar pratinjau satu halaman. Permintaan yang sudah disusul dibatalkan. */
  olah: function (h, langsung) {
    var s = this, S = s.S, no = h._no = (h._no || 0) + 1, kerja = function () { if (s.S !== S || h._no !== no || S.hal.indexOf(h) < 0 || (h.j === 'foto' && !h.b)) return null; return s.kanvas(h, s.LIHAT).then(function (c) { h.l = c.width / c.height; return s.blob(c); }).then(function (b) { if (h._no !== no || s.S !== S) return; if (s.url[h.id]) URL.revokeObjectURL(s.url[h.id]); s.url[h.id] = URL.createObjectURL(b); s.gambar(); }, function () { h.rusak = 1; s.gambar(); }); };
    Object.defineProperty(h, '_no', { enumerable: false, writable: true, value: no }); return langsung ? kerja() : s.antre = s.antre.then(kerja);
  },

  /* ---------------------------------------------------------- letak di kertas: dipakai layar dan PDF */
  /** [{w, h, isi:[{h: halaman, x, y, w, h}]}] dalam satuan poin, y dari atas. */
  lembaran: function (S) {
    var K = this.KERTAS[S.kertas] || this.KERTAS.A4, pas = !K[0], o = [], muat = function (r, x, y, w, h) { var a = w, b = w / r; if (b > h) { b = h; a = h * r; } return { x: x + (w - a) / 2, y: y + (h - b) / 2, w: a, h: b }; };
    if (S.muat === 2) { if (pas) K = this.KERTAS.A4; for (var i = 0; i < S.hal.length; i += 2) o.push({ w: K[0], h: K[1], isi: S.hal.slice(i, i + 2).map(function (h, k) { var kartu = Math.abs((h.l > 1 ? h.l : 1 / h.l) - 1.5858) < .09, m = 40, t = K[1] / 2 - m * 1.5, b = muat(h.l, m, m + k * (t + m), K[0] - m * 2, t), z = kartu ? Math.min(1, (h.l > 1 ? 340 : 214) / b.w) : 1, w = b.w * z, g = b.h * z; return { hal: h, x: b.x + (b.w - w) / 2, y: b.y + (b.h - g) / 2, w: w, h: g }; }) }); return o; }
    return S.hal.map(function (h) { var w, t, m = 0, b; if (pas) { if (h.j === 'pdf') { w = h.r % 2 ? h.tg : h.lb; t = h.r % 2 ? h.lb : h.tg; } else { t = h.l < 1 ? 841.89 : 841.89 / h.l; w = t * h.l; } } else { w = h.l > 1.02 ? K[1] : K[0]; t = h.l > 1.02 ? K[0] : K[1]; if (h.j === 'foto' && Math.abs(h.l / (w / t) - 1) > .045) m = 28; } b = muat(h.l, m, m, w - 2 * m, t - 2 * m); return { w: w, h: t, isi: [Object.assign({ hal: h }, b)] }; });
  },
  judul: function () { var S = this.S, n = S.hal.length; ScanLayar.judul('', '', '<button type="button" class="ss-n" data-w="nama" aria-label="Ganti nama"><b>' + esc(S.nama) + '</b>' + ik('edit') + '</button><span>' + (n ? n + ' halaman • ' + (this.KERTAS[S.kertas] || [])[2] + (S.muat === 2 ? ' • 2 per lembar' : '') : 'Belum ada halaman') + '</span>'); $('.sl-h', this.el).innerHTML = n ? '<button type="button" class="tbl-ik" data-w="lain" aria-label="Pilihan lain">' + ik('more') + '</button>' : ''; },
  gambar: function () {
    var s = this, S = s.S; if (!S || !s.el || !s.el.isConnected) return; s.judul(); $$('footer button', s.el).forEach(function (b) { if (b.dataset.w !== 'tambah') b.disabled = !S.hal.length; });
    var g = $('.ss-g', s.el), L = s.lembaran(S), no = 0, P = function (v) { return (v * 100).toFixed(3) + '%'; }; if (!L.length) { g.innerHTML = '<div class="kosong ss-k0">' + ik('scan') + '<b>Belum ada halaman</b>Tambahkan dari kamera, galeri foto, atau PDF.<div class="baris"><button type="button" class="btn utama-b" data-w="t-kamera">' + ik('scan') + 'Kamera</button><button type="button" class="btn garis" data-w="t-galeri">' + ik('galeri') + 'Galeri</button><button type="button" class="btn garis" data-w="t-pdf">' + ik('pdf') + 'PDF</button></div></div>'; return; }
    g.innerHTML = L.map(function (k, i) {
      var ada = k.isi.some(function (x) { return x.hal.id === s.pilih; }); return '<section class="ss-l' + (ada ? ' aktif' : '') + '" data-l="' + i + '">' + (ada ? s.alat(k.isi.filter(function (x) { return x.hal.id === s.pilih; })[0].hal) : '') + '<div class="ss-k" style="aspect-ratio:' + k.w.toFixed(2) + '/' + k.h.toFixed(2) + '">' + k.isi.map(function (x) { var h = x.hal, u = s.url[h.id]; no++; return '<button type="button" class="ss-b' + (h.id === s.pilih ? ' pl' : '') + '" data-w="pilih" data-id="' + h.id + '" aria-pressed="' + (h.id === s.pilih) + '" aria-label="Halaman ' + no + '" style="left:' + P(x.x / k.w) + ';top:' + P(x.y / k.h) + ';width:' + P(x.w / k.w) + ';height:' + P(x.h / k.h) + '">' + (u ? '<img alt="" draggable="false" src="' + u + '">' : h.rusak ? '<span class="ss-t">Tidak bisa ditampilkan</span>' : '<span class="ss-t putar"></span>') + '</button>'; }).join('') + (S.nomor ? '<i class="ss-no">' + (i + 1) + '</i>' : '') + '</div><p class="ss-c">' + (S.muat === 2 ? 'Lembar ' : 'Halaman ') + (i + 1) + '</p></section>';
    }).join('');
  },
  /** Tombol pengaturan selalu di ATAS halaman yang dipilih. */
  alat: function (h) { var S = this.S, i = S.hal.indexOf(h), n = S.hal.length, B = function (a, k, t, mati) { return '<button type="button" data-w="' + a + '"' + (mati ? ' disabled' : '') + '>' + ik(k) + '<span>' + t + '</span></button>'; }; return '<div class="ss-a" role="toolbar" aria-label="Atur halaman ' + (i + 1) + '">' + (h.j === 'foto' ? B('sudut', 'potong', 'Sudut') + B('warna', 'cerah', 'Warna') : B('gambar', 'edit', 'Edit')) + B('putar', 'putar_kanan', 'Putar') + B('naik', 'arrow_up', 'Naik', !i) + B('turun', 'arrow_down', 'Turun', i === n - 1) + B('buang', 'delete', 'Hapus') + '</div>'; },
  keBawah: function () { var w = $('.sl-i', this.el); w.scrollTop = w.scrollHeight; },
  kini_: function () { var id = this.pilih; return this.S.hal.filter(function (h) { return h.id === id; })[0]; },
  berubah: function () { this.gambar(); this.simpanDraf(); },

  tekan: function (a, b) {
    var s = this, S = s.S, h = s.kini_(), i = S.hal.indexOf(h), w = $('.sl-i', s.el), tukar = function (j) { S.hal.splice(j, 0, S.hal.splice(i, 1)[0]); s.berubah(); var e = $('.ss-l.aktif', s.el); if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    if (a === 'pilih') { s.pilih = s.pilih === b.dataset.id ? '' : b.dataset.id; var y = w.scrollTop; s.gambar(); w.scrollTop = y; var e = $('.ss-l.aktif', s.el); if (e) e.scrollIntoView({ block: 'nearest' }); }
    else if (a === 'putar') { h.r = (h.r + 1) % 4; h.l = 1 / h.l; s.olah(h, true); s.simpanDraf(); } else if (a === 'naik') tukar(i - 1); else if (a === 'turun') tukar(i + 1);
    else if (a === 'buang') { S.hal.splice(i, 1); s.pilih = ''; s.berubah(); roti('Halaman ' + (i + 1) + ' dihapus.', '', { label: 'Urungkan', fn: function () { if (s.S !== S) return; S.hal.splice(i, 0, h); s.berubah(); } }); }
    else if (a === 'sudut') s.sumber(h).then(function (bm) { ScanSudut.buka(bm, h, function (q, r) { h.q = q; h.r = r; s.olah(h, true); s.simpanDraf(); }); });
    else if (a === 'warna') s.warna(h); else if (a === 'gambar') s.jadiFoto(h); else if (a === 'nama') s.nama(); else if (a === 'atur') s.atur(); else if (a === 'tambah') s.menuTambah(); else if (a === 'lain') s.lain();
    else if (a === 't-kamera') s.kamera(); else if (a === 't-galeri') ScanAmbil.perangkat(TERIMA_FOTO, true).then(function (f) { s.tambah(f); }); else if (a === 't-pdf') ScanAmbil.perangkat(ScanAmbil.PDF, true).then(function (f) { s.tambah(f); });
    else if (a === 'unduh') s.jadi(function (bl) { PdfSiap.buka({ nama: S.nama, bl: bl, kecil: S.mutu === 'kecil', ket: S.hal.length + ' halaman', buat: function (kecil) { return s.susunPdf(S, kecil ? 'kecil' : S.mutu === 'kecil' ? 'tajam' : S.mutu); } }); });
    else if (a === 'simpan') s.jadi(function (bl) { ScanSimpan.buka([{ blob: bl, nama: S.nama, ext: 'pdf', halaman: s.lembaran(S).length }], { asal: 'scan', folder: S.folder, selesai: function () { s.buangDraf(); S.hal = []; s.S = null; ScanLayar.tutup(); } }); });
  },
  menuTambah: function () { var s = this; lembar({ judul: 'Tambah halaman', fokus: false, isi: [['t-kamera', 'scan', 'Kamera', 'Potret halaman berikutnya'], ['t-galeri', 'galeri', 'Galeri foto', 'Pilih beberapa foto sekaligus'], ['t-pdf', 'pdf', 'PDF', 'Semua halamannya ditambahkan']].map(function (x) { return '<button type="button" class="baris-k sc-pl" data-id="' + x[0] + '"><span class="ik-b">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[2] + '</b><span class="ket">' + x[3] + '</span></span></button>'; }).join(''), klik: function (e, l) { var b = e.target.closest('.sc-pl'); if (b) { l.tutup(); s.tekan(b.dataset.id); } } }); },
  nama: function () { var s = this; lembar({ judul: 'Nama dokumen', isi: medan({ n: 'nama', l: 'Nama', wajib: 1, v: s.S.nama, attr: 'maxlength="110" autocomplete="off" autocapitalize="sentences"' }), siap: function (l) { $('input', l.badan).select(); }, tombol: [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function (l) { var v = $('input', l.badan).value.trim(); if (v) { s.S.nama = v; s.judul(); s.simpanDraf(); } } }] }); },
  /** Pilihan warna dengan contoh dari halamannya sendiri. */
  warna: function (h) {
    var s = this, S = s.S, f = h.f, t = h.t || 0, l, kecil = null, gambar = function () { if (!kecil) return; ScanOlah.SARING.forEach(function (x) { var c = $('[data-f="' + x[0] + '"] canvas', l.badan), o = ScanOlah.kanvas(kecil.width, kecil.height); o.getContext('2d', { willReadFrequently: true }).drawImage(kecil, 0, 0); ScanOlah.saring(o, x[0], t); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); }); };
    l = lembar({ judul: 'Warna halaman', fokus: false, isi: '<div class="ss-w" role="group" aria-label="Pilihan warna">' + ScanOlah.SARING.map(function (x) { return '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (x[0] === f) + '"><canvas></canvas><b>' + x[1] + '</b></button>'; }).join('') + '</div><label class="edf-l ss-g2">Terang<input type="range" min="-60" max="60" value="' + t + '" name="t"><output>' + t + '</output></label><label class="sc-ck"><input type="checkbox" class="cek" name="semua"' + (S.hal.length > 1 && !h.f2 ? ' checked' : '') + '><span>Terapkan ke semua halaman foto</span></label>',
      klik: function (e) { var b = e.target.closest('[data-f]'); if (!b) return; f = b.dataset.f; $$('[data-f]', l.badan).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }, ketik: function (e) { if (e.target.name === 't') { t = Number(e.target.value); $('output', l.badan).textContent = t; clearTimeout(s._tw); s._tw = setTimeout(gambar, 60); } },
      tombol: [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function () { var semua = $('[name=semua]', l.badan).checked; h.f2 = semua ? 0 : 1; (semua ? S.hal.filter(function (x) { return x.j === 'foto'; }) : [h]).forEach(function (x) { x.f = f; x.t = t; s.olah(x, x === h); }); if (semua) S.f = f; s.simpanDraf(); } }] });
    s.sumber(h).then(function (b) { if (!l.el.isConnected) return; kecil = ScanOlah.putar(ScanOlah.luruskan(b, h.q, 300), h.r); gambar(); });
  },
  /** Halaman PDF dijadikan gambar supaya sudut dan warnanya bisa diubah. */
  jadiFoto: function (h) { var s = this, S = s.S; tanya('Jadikan gambar?', 'Halaman ini berasal dari PDF. Setelah dijadikan gambar, sudut dan warnanya bisa diubah, tetapi tulisannya tidak bisa disalin lagi.', 'Jadikan gambar').then(function (y) { if (!y) return; s.kanvas(h, 2700).then(function (c) { return s.blob(c, 'image/jpeg', .9); }).then(function (b) { var n = { id: uid('h'), j: 'foto', b: b, q: ScanOlah.PENUH(), r: 0, f: 'asli', t: 0, l: h.l }; S.hal[S.hal.indexOf(h)] = n; s.pilih = n.id; s.titip(n.id, b).then(s.simpanDraf); return s.olah(n, true); }).catch(function (e) { roti(e.message, 'err'); }); }); },
  atur: function () {
    var s = this, S = s.S, B = function (n, v, op) { return '<div class="ss-o" role="group" aria-label="' + n + '" data-n="' + v + '">' + op.map(function (x) { return '<button type="button" class="keping" data-v="' + x[0] + '" aria-pressed="' + (String(S[v]) === String(x[0])) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }, tanda = function (l) { $$('.ss-o', l.badan).forEach(function (g) { $$('.keping', g).forEach(function (b) { var y = String(S[g.dataset.n]) === b.dataset.v; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); }); }); $('[data-km]', l.badan).textContent = s.MUTU[S.mutu][2] + ', ' + s.MUTU[S.mutu][3] + '.'; };
    lembar({ judul: 'Atur PDF', fokus: false, isi: '<h3 class="ss-h">Ukuran kertas</h3>' + B('Ukuran kertas', 'kertas', Object.keys(s.KERTAS).map(function (k) { return [k, s.KERTAS[k][2]]; })) + '<h3 class="ss-h">Susunan</h3>' + B('Susunan', 'muat', [[1, 'Satu per lembar'], [2, 'Dua per lembar']]) + '<p class="ket">Dua per lembar cocok untuk KTP atau kartu, depan dan belakang.</p><h3 class="ss-h">Nomor halaman</h3>' + B('Nomor halaman', 'nomor', [[0, 'Tanpa nomor'], [1, 'Pakai nomor']]) + '<h3 class="ss-h">Mutu gambar</h3>' + B('Mutu gambar', 'mutu', Object.keys(s.MUTU).map(function (k) { return [k, s.MUTU[k][2]]; })) + '<p class="ket" data-km></p>', siap: tanda,
      klik: function (e, l) { var b = e.target.closest('.ss-o .keping'); if (!b) return; var n = b.closest('.ss-o').dataset.n, v = b.dataset.v; S[n] = /^\d+$/.test(v) ? Number(v) : v; if (n === 'kertas' || n === 'mutu') simpanL('scn_' + n, v); tanda(l); s.berubah(); }, tombol: [{ t: 'Selesai', i: 'check', k: 'utama-b' }] });
  },
  lain: function () {
    var s = this, S = s.S; lembar({ judul: S.nama, fokus: false, isi: [['jpg', 'image', 'Simpan sebagai foto JPG', S.hal.length + ' foto'], ['tulisan', 'tulis', 'Ambil tulisannya', 'Dibaca dari gambar, lalu bisa disalin'], ['buang', 'delete', 'Buang scan ini', 'Semua halaman dihapus']].map(function (x) { return '<button type="button" class="baris-k sc-pl" data-id="' + x[0] + '"><span class="ik-b ' + (x[0] === 'buang' ? 'm' : '') + '">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[2] + '</b><span class="ket">' + x[3] + '</span></span></button>'; }).join(''), klik: function (e, l) {
      var b = e.target.closest('.sc-pl'); if (!b) return; l.tutup(); if (b.dataset.id === 'buang') tanya('Buang scan ini?', S.hal.length + ' halaman akan hilang.', 'Buang', 'merah').then(function (y) { if (y) s.buangDraf().then(function () { S.hal = []; s.S = null; ScanLayar.tutup(); }); });
      else if (b.dataset.id === 'tulisan') s.jadi(function (bl) { new Response(bl).arrayBuffer().then(function (buf) { ScanHal.alat('tulisan', [{ buf: buf, nama: S.nama }]); }); }); else s.foto_(S);
    } });
  },
  foto_: function (S) { var s = this, o = [], nm = NamaBerkas.rapi(S.nama) || 'Scan', n = S.hal.length; Layar.buka({ persen: 0, judul: 'Membuat foto', ket: 'Mohon tunggu.', tombol: [] }); S.hal.reduce(function (p, h, i) { return p.then(function () { return s.kanvas(h, s.MUTU[S.mutu][0]); }).then(function (c) { return s.blob(c, 'image/jpeg', .88); }).then(function (b) { o.push([b, nm + (n > 1 ? ' ' + ('0' + (i + 1)).slice(-2) : '') + '.jpg']); Layar.isi({ persen: (i + 1) / n * 100, judul: 'Membuat foto ' + (i + 1) + ' dari ' + n, ket: 'Mohon tunggu.', tombol: [] }); }); }, Promise.resolve()).then(function () { Layar.tutup(); if (o.length < 6 || IOS) return unduhBanyak(o); return Promise.all(o.map(function (x) { return new Response(x[0]).arrayBuffer().then(function (b) { return [x[1], new Uint8Array(b)]; }); })).then(function (b) { unduh(new Blob([Xlsx.zip(b)], { type: 'application/zip' }), nm + '.zip'); }); }).catch(function (e) { Layar.tutup(); roti(e.message, 'err'); }); },

  /* ---------------------------------------------------------- PDF */
  /** Menunggu semua halaman selesai diolah, lalu membuat PDF dengan layar progres. */
  jadi: function (fn) { var s = this, S = s.S; if (!S.hal.length) return; Layar.buka({ persen: 0, judul: 'Menyusun PDF', ket: S.hal.length + ' halaman', tombol: [] }); s.antre.then(function () { return s.susunPdf(S, S.mutu, function (p) { if (Layar.el) Layar.isi({ persen: p * 100, judul: 'Menyusun PDF', ket: S.hal.length + ' halaman', tombol: [] }); }); }).then(function (b) { Layar.tutup(); fn(b); }, function (e) { Layar.tutup(); roti('PDF gagal dibuat. ' + (e && e.message || ''), 'err'); }); },
  susunPdf: function (S, mutu, maju) {
    var s = this, M = s.MUTU[mutu], L = s.lembaran(S), asal = {}, no = 0;
    return muatSkrip('js/vendor/pdf-lib.min.js').then(function () { return PDFLib.PDFDocument.create(); }).then(function (d) {
      d.setTitle(S.nama); d.setCreator('SIREKAP DAMKAR'); d.setProducer('SIREKAP DAMKAR'); var huruf = null;
      /* PDF asal yang tidak bisa disalin (misalnya terkunci) dijadikan gambar. */
      var sumber = function (k) { return asal[k] = asal[k] || PDFLib.PDFDocument.load(s.pdfs[k].buf).catch(function () { return null; }); };
      var foto = function (x, hal, K) { return s.kanvas(x.hal, M[0]).then(function (c) { return s.blob(c, 'image/jpeg', M[1]); }).then(function (b) { return new Response(b).arrayBuffer(); }).then(function (b) { return d.embedJpg(b); }).then(function (g) { hal.drawImage(g, { x: x.x, y: K.h - x.y - x.h, width: x.w, height: x.h }); }); };
      var isi = function (x, hal, K) {
        if (x.hal.j === 'foto') return foto(x, hal, K); return sumber(x.hal.p).then(function (sd) {
          if (!sd) return foto(x, hal, K); var p = sd.getPage(x.hal.n - 1), rot = (((p.getRotation().angle + x.hal.r * 90) % 360) + 360) % 360, kk = p.getCropBox(), y0 = K.h - x.y - x.h;
          return d.embedPage(p, { left: kk.x, bottom: kk.y, right: kk.x + kk.width, top: kk.y + kk.height }).then(function (g) { var o = rot % 180 ? { width: x.h, height: x.w } : { width: x.w, height: x.h }; o.rotate = PDFLib.degrees(-rot); o.x = x.x + (rot === 180 || rot === 270 ? x.w : 0); o.y = y0 + (rot === 90 || rot === 180 ? x.h : 0); hal.drawPage(g, o); }, function () { return foto(x, hal, K); });
        });
      };
      return L.reduce(function (p, K, i) {
        return p.then(function () {
          var x = K.isi[0], h = x.hal; if (S.muat === 1 && h.j === 'pdf' && (S.kertas === 'PAS' || (Math.abs((h.r % 2 ? h.tg : h.lb) - K.w) < 6 && Math.abs((h.r % 2 ? h.lb : h.tg) - K.h) < 6))) return sumber(h.p).then(function (sd) { if (!sd) { var q = d.addPage([K.w, K.h]); return foto(x, q, K).then(function () { return q; }); } return d.copyPages(sd, [h.n - 1]).then(function (c) { if (h.r) c[0].setRotation(PDFLib.degrees((c[0].getRotation().angle + h.r * 90) % 360)); return d.addPage(c[0]); }); });
          var hal = d.addPage([K.w, K.h]); return K.isi.reduce(function (q, y) { return q.then(function () { return isi(y, hal, K); }); }, Promise.resolve()).then(function () { return hal; });
        }).then(function (hal) {
          if (S.nomor) return (huruf ? Promise.resolve(huruf) : d.embedFont(PDFLib.StandardFonts.Helvetica)).then(function (f) { huruf = f; var t = String(i + 1), w = f.widthOfTextAtSize(t, 10), z = hal.getSize(); hal.drawRectangle({ x: z.width / 2 - w / 2 - 5, y: 14, width: w + 10, height: 15, color: PDFLib.rgb(1, 1, 1) }); hal.drawText(t, { x: z.width / 2 - w / 2, y: 18, size: 10, font: f, color: PDFLib.rgb(.1, .1, .1) }); });
        }).then(function () { no++; if (maju) maju(no / L.length * .95); return jeda(0); });
      }, Promise.resolve()).then(function () { return d.save(); }).then(function (u) { return new Blob([u], { type: 'application/pdf' }); });
    });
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
