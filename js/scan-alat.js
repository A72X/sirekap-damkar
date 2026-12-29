/* ==========================================================================
   scan-alat.js — layar tiap alat PDF: pilih berkas, atur, lalu lihat hasilnya. (v3.22)
   Gabung dan pisah dikerjakan di sini. Mengubah format ada di scan-ubah.js.
   Semua dikerjakan di perangkat ini: berkasnya tidak dikirim ke mana pun
   sampai Admin menekan Simpan.
   ========================================================================== */
'use strict';
/** "1-3, 5, 8-" -> {k: [[1,2,3],[5],[8,…,n]]} atau {galat}. Dipakai memilih halaman. */
function uraiHalaman(t, n) {
  var k = [], g = '', a = String(t || '').toLowerCase().replace(/hal(aman)?\.?|hlm\.?/g, '').replace(/[–—−]|s\s*\/\s*d|\bsd\b|sampai( dengan)?|hingga/g, '-').replace(/\bdan\b|[;\n+&]/g, ',').split(',');
  a.some(function (x) { x = x.trim(); if (!x) return false; var m = /^(\d{1,5})\s*(?:(-)\s*(\d{1,5})?)?$/.exec(x), r = [], i; if (!m) { g = '"' + x + '" belum benar. Contoh: 1-3, 5, 8-10'; return true; } var p = Number(m[1]), q = m[2] ? (m[3] ? Number(m[3]) : n) : p; if (!p || p > n || !q || q > n) { g = 'Halaman ' + (p && p <= n ? q : p) + ' tidak ada. PDF ini ' + n + ' halaman.'; return true; } if (p <= q) for (i = p; i <= q; i++) r.push(i); else for (i = p; i >= q; i--) r.push(i); k.push(r); return false; });
  return { k: k, galat: g };
}
/** [1,2,3,5] -> "1-3, 5" */
function ringkasHalaman(a) { var o = [], i = 0; while (i < a.length) { var j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; o.push(j > i ? a[i] + '-' + a[j] : '' + a[i]); i = j + 1; } return o.join(', '); }

/* ------------------------------------------------------------ membaca dan menulis PDF */
var ScanPdf = {
  siap: function () { return muatSkrip('js/vendor/pdf-lib.min.js'); },
  kanvas: function (w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; },
  blob: function (c, mutu, jenis) { return new Promise(function (ok, no) { c.toBlob(function (b) { c.width = c.height = 0; if (b) ok(b); else no(new Error('Memori HP tidak cukup. Tutup aplikasi lain, lalu coba lagi.')); }, jenis || 'image/jpeg', mutu || .84); }); },
  /** Menggambar satu halaman; sisi terpanjangnya maks piksel. */
  gambar: function (dok, n, maks) { return dok.getPage(n).then(function (p) { var v = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: maks / Math.max(v.width, v.height) }), c = ScanPdf.kanvas(vp.width, vp.height); return p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise.then(function () { p.cleanup(); return c; }); }); },
  /** Dokumen pdf-lib dari berkas; null bila isinya terkunci atau rusak, dan halamannya disalin sebagai gambar. */
  lib: function (b) { return b.lib = b.lib || this.siap().then(function () { return PDFLib.PDFDocument.load(b.buf, { updateMetadata: false }); }).then(function (d) { return d.getPageCount() === b.n ? d : null; }, function () { return null; }); },
  baru: function (nama) { return this.siap().then(function () { return PDFLib.PDFDocument.create(); }).then(function (d) { d.setTitle(nama || 'Dokumen'); d.setProducer('SIREKAP DAMKAR'); d.setCreator('SIREKAP DAMKAR'); return d; }); },
  /** Menyalin halaman hal (nomor mulai 1) dari berkas b ke dokumen d. */
  salin: function (d, b, hal) {
    var s = this; if (b.ext === 'foto') return Gambar.kompres(new Blob([b.buf], { type: b.jenis }), 2200, .86).then(function (u) { return d.embedJpg(u); }).then(function (g) { var t = g.width > g.height, W = t ? 841.89 : 595.28, H = t ? 595.28 : 841.89, m = 28, k = Math.min((W - 2 * m) / g.width, (H - 2 * m) / g.height), p = d.addPage([W, H]); p.drawImage(g, { x: (W - g.width * k) / 2, y: (H - g.height * k) / 2, width: g.width * k, height: g.height * k }); });
    var gambar = function () { b.raster = true; return hal.reduce(function (p, n) { return p.then(function () { return Promise.all([s.gambar(b.dok, n, 2200).then(function (c) { return s.blob(c); }).then(function (bl) { return new Response(bl).arrayBuffer(); }), b.dok.getPage(n)]); }).then(function (r) { return d.embedJpg(r[0]).then(function (g) { var v = r[1].getViewport({ scale: 1 }); d.addPage([v.width, v.height]).drawImage(g, { x: 0, y: 0, width: v.width, height: v.height }); }); }); }, Promise.resolve()); };
    return s.lib(b).then(function (l) { return l ? d.copyPages(l, hal.map(function (n) { return n - 1; })).then(function (p) { p.forEach(function (x) { d.addPage(x); }); }, gambar) : gambar(); });
  },
  jadi: function (d) { return d.save().then(function (u) { return new Blob([u], { type: 'application/pdf' }); }); }
};

/* ------------------------------------------------------------ gambar kecil halaman, dibuat saat terlihat */
var ScanIntip = {
  mata: null, antre: [], kerjaan: false,
  mulai: function (akar) { var s = this; s.henti(); s.mata = new IntersectionObserver(function (a) { a.forEach(function (x) { if (!x.isIntersecting) return; s.mata.unobserve(x.target); s.antre.push(x.target); }); s.kerja(); }, { root: akar, rootMargin: '300px 0px' }); },
  henti: function () { if (this.mata) this.mata.disconnect(); this.mata = null; this.antre = []; },
  pasang: function (e, b, n) { e._b = b; e._n = n; if (this.mata) this.mata.observe(e); },
  kerja: function () { var s = this, e; if (s.kerjaan) return; do e = s.antre.shift(); while (e && !e.isConnected); if (!e) return; s.kerjaan = true; s.kecil(e._b, e._n).then(function (c) { if (e.isConnected) e.replaceChildren(c); }, function () { }).then(function () { e.classList.add('siap'); s.kerjaan = false; s.kerja(); }); },
  kecil: function (b, n) { if (b.ext === 'foto') return Gambar.bitmap(new Blob([b.buf], { type: b.jenis })).then(function (x) { var c = Gambar.kanvas(x, 260); if (x.close) x.close(); return c; }); return ScanPdf.gambar(b.dok, n, 300); }
};

/** Pratinjau hasil di dalam layar alat. Zoom cubit dan tab sheet sama dengan Arsip Dokumen. */
function ScanLihat(el, buf, ext) {
  var p = Object.create(LihatDok), w = $('.dl-w', el); p.el = el; p.kend = null; p.z = 1; p.persen = function () { }; p.cubit(w);
  $('.dl-t', el).addEventListener('click', function (e) { var b = e.target.closest('[data-l=sheet]'); if (b) p.sheet(Number(b.dataset.i)); }); var ukur = debounce(function () { if (p.kend) p.kend.zoom(p.z); }, 180); window.addEventListener('resize', ukur);
  p.lepaskan = function () { window.removeEventListener('resize', ukur); p.mati = true; if (p.kend) p.kend.buang(); p.kend = null; };
  p.siap = muatSkrip('js/penampil.js').then(function () { return Penampil.buka(w, buf, ext, { info: function (t) { var i = $('.dl-i', el); if (i) i.textContent = t; }, catatan: function () { }, tab: function (n, fn) { p.tab(n, fn); } }); }).then(function (k) { if (p.mati) k.buang(); else p.kend = k; }, function (e) { if (!p.mati) w.innerHTML = '<div class="dl-m"><div class="kosong">' + ik('warning') + '<b>Pratinjau tidak tersedia</b><p>' + esc(e.message) + '</p></div></div>'; }); return p;
}

/* ------------------------------------------------------------ layarnya */
var ScanAlat = {
  A: null, tiket: 0,
  D: {
    gabung: { banyak: 1, foto: 1, ajak: 'Pilih PDF yang mau digabung', ket: 'Pilih beberapa sekaligus. Foto juga bisa ikut digabung.', atur: 'aturGabung', asal: 'gabung' },
    'pisah-semua': { ajak: 'Pilih PDF yang mau dipisah', ket: 'Tiap halamannya menjadi satu PDF.', atur: 'aturPisah', asal: 'pisah' },
    'pisah-pilih': { ajak: 'Pilih PDF yang mau dipisah', ket: 'Setelah itu pilih halaman yang mau diambil.', atur: 'aturPisah', asal: 'pisah' },
    'pdf-word': { ajak: 'Pilih PDF yang mau dijadikan Word', ket: 'Tulisan, tabel, dan gambarnya disusun ulang supaya bisa diedit. PDF hasil scan dibaca tulisannya dulu.', asal: 'pdf-word' },
    'pdf-excel': { ajak: 'Pilih PDF yang mau dijadikan Excel', ket: 'Tabelnya masuk ke baris dan kolom. PDF hasil scan dibaca tulisannya dulu.', asal: 'pdf-excel', op: { sheet: 'satu' }, pilihan: ['sheet', [['satu', 'Semua di satu sheet'], ['hal', 'Tiap halaman satu sheet']]] },
    'word-excel': { word: 1, ajak: 'Pilih Word yang mau dijadikan Excel', ket: 'Untuk berkas .docx. Tabelnya masuk ke baris dan kolom.', asal: 'word-excel', op: { isi: 'semua' }, pilihan: ['isi', [['semua', 'Seluruh isi, satu sheet'], ['tabel', 'Tiap tabel satu sheet']]] },
    'word-pdf': { word: 1, ajak: 'Pilih Word yang mau dijadikan PDF', ket: 'Untuk berkas .docx.', asal: 'word-pdf' },
    tulisan: { banyak: 1, foto: 1, ajak: 'Pilih foto atau PDF', ket: 'Tulisan di gambarnya dibaca, lalu bisa disalin atau dijadikan Word.', asal: 'pdf-word' }
  },
  INFO: { pdf: 'PDF', docx: 'Word', xlsx: 'Excel' },

  buka: function (id, berkas) {
    var s = this, a = SCAN_ALAT.filter(function (x) { return x[0] === id; })[0], D = s.D[id]; s.beres(); s.A = { id: id, a: a, D: D, b: [], op: Object.assign({}, D.op), hasil: null, lihat: -1 };
    ScanLayar.buka({ judul: a[1], sub: a[4], kelas: 'sa', klik: function (k, b, e) { s.tekan(k, b, e); }, sebelum: function () { return s.sebelum(); }, tutup: function () { s.beres(); } }); s.el = ScanLayar.el;
    s.el.addEventListener('dragover', function (e) { e.preventDefault(); s.el.classList.add('jatuh'); }); s.el.addEventListener('dragleave', function (e) { if (e.target === s.el || !s.el.contains(e.relatedTarget)) s.el.classList.remove('jatuh'); }); s.el.addEventListener('drop', function (e) { e.preventDefault(); s.el.classList.remove('jatuh'); if (s.A && !s.A.kerja && e.dataTransfer.files.length) s.masuk(Array.prototype.slice.call(e.dataTransfer.files), !!s.A.b.length && !D.banyak); });
    if (berkas && berkas.length) s.masuk(berkas); else s.pilih();
  },
  beres: function () { this.tiket++; ScanIntip.henti(); if (this.pra) { this.pra.lepaskan(); this.pra = null; } if (this.A) this.A.b.forEach(function (b) { if (b.dok) b.dok.destroy(); }); this.A = null; },
  bentuk: function (k) { this.el.classList.toggle('lht', k === 'lihat'); if (this.pra && k !== 'lihat') { this.pra.lepaskan(); this.pra = null; } if (k !== 'atur') ScanIntip.henti(); this.A.layar = k; },

  /* ---------------------------------------------------------- memilih berkas */
  pilih: function () {
    var s = this, A = s.A, D = A.D; s.bentuk('pilih'); ScanLayar.judul(A.a[1], A.a[4]); ScanLayar.isi('<div class="sa-p"><button type="button" class="sa-pp" data-w="perangkat"><span class="ik-b kotak ' + A.a[3] + '">' + ik(A.a[2]) + '</span><b>' + D.ajak + '</b><span>' + D.ket + '</span><i class="btn utama-b">' + ik('upload_file') + 'Pilih dari ' + (KirimWa.HP ? 'HP' : 'komputer') + '</i></button><button type="button" class="btn garis" data-w="folder">' + ik('folder_open') + 'Ambil dari folder Scan</button>' + (D.foto ? '<button type="button" class="btn garis" data-w="galeri">' + ik('galeri') + 'Dari Galeri Foto</button>' : '') + (KirimWa.HP ? '' : '<p class="ket">Berkasnya juga bisa ditarik ke sini.</p>') + '</div>'); ScanLayar.kaki('');
  },
  ambil: function (dari) { var s = this, D = s.A.D, ganti = !D.banyak, t = function (f) { if (f.length && s.A) s.masuk(f, ganti); }; if (dari === 'folder') ScanAmbil.folder([D.word ? 'docx' : 'pdf'], !!D.banyak, t); else ScanAmbil.perangkat(dari === 'galeri' ? TERIMA_FOTO : D.word ? ScanAmbil.WORD : ScanAmbil.PDF + (D.foto ? ',' + TERIMA_FOTO : ''), !!D.banyak).then(t); },
  /** a: [File] atau [{buf, nama}]. Isinya diperiksa, bukan akhirannya saja. */
  masuk: function (a, ganti) {
    var s = this, A = s.A, D = A.D, t = ++s.tiket, tolak = [], baru = []; if (!D.banyak && a.length > 1) { a = a.slice(0, 1); roti('Alat ini memakai satu berkas. Yang dipakai berkas pertama.'); } s.sibuk('Membuka berkas…');
    return a.reduce(function (p, f) {
      return p.then(function () { return f.buf ? f.buf : ArsipDok.baca(f); }).then(function (buf) {
        var u = new Uint8Array(buf), awal = String.fromCharCode.apply(null, u.subarray(0, 1024)), nm = (f.nama || f.name || 'Dokumen').replace(/\.(pdf|docx?|jpe?g|png|heic|heif|webp)$/i, ''), b = { buf: buf, nama: nm, ukuran: buf.byteLength, id: uid('b') };
        if (D.word) { if (awal.slice(0, 2) === 'PK' && !/\.xlsx?$/i.test(f.name || '')) { b.ext = 'docx'; baru.push(b); return null; } throw new Error(awal.slice(0, 4) === '\xD0\xCF\x11\xE0' ? 'Ini Word lama (.doc) atau berkas bersandi. Buka di Word atau Google Docs, simpan sebagai .docx, lalu coba lagi.' : 'bukan berkas Word (.docx).'); }
        if (awal.indexOf('%PDF-') < 0) { if (!D.foto || !(/^image\//.test(f.type || '') || /\.(jpe?g|png|heic|heif|webp|bmp|gif)$/i.test(f.name || ''))) throw new Error('bukan PDF.'); b.ext = 'foto'; b.jenis = f.type || 'image/jpeg'; b.n = 1; return Gambar.bitmap(new Blob([buf], { type: b.jenis })).then(function (x) { b.w = x.width; b.h = x.height; if (x.close) x.close(); baru.push(b); }, function () { throw new Error('fotonya tidak bisa dibuka.'); }); }
        b.ext = 'pdf'; return muatSkrip('js/penampil.js').then(function () { return Penampil.dokPdf(u); }).then(function (d) { b.dok = d; b.n = d.numPages; baru.push(b); }, function (e) { throw /password/i.test((e.name || '') + e.message) ? new Error('diberi sandi. Buka dengan sandinya, simpan tanpa sandi, lalu coba lagi.') : /gagal dimuat|import/i.test(e.message || '') ? new Error('pembaca PDF belum termuat. Periksa sinyal, lalu coba lagi.') : new Error('PDF-nya rusak atau tidak bisa dibaca.'); });
      }).catch(function (e) { tolak.push((f.nama || f.name || 'Berkas') + ': ' + e.message); });
    }, Promise.resolve()).then(function () {
      if (t !== s.tiket || s.A !== A) return baru.forEach(function (b) { if (b.dok) b.dok.destroy(); }); if (tolak.length) roti(tolak.slice(0, 2).join(' ') + (tolak.length > 2 ? ' dan ' + (tolak.length - 2) + ' lainnya.' : ''), 'err');
      if (baru.length) { if (ganti) { A.b.forEach(function (b) { if (b.dok) b.dok.destroy(); }); A.b = []; } A.b = A.b.concat(baru); A.hasil = null; if (ganti || !A.nama) A.nama = baru[0].nama; } A.kerja = false;
      if (!A.b.length) return s.pilih(); if (D.atur) s[D.atur](); else if (baru.length || !A.hasil) s.jalan(); else s.tampil();
    });
  },
  sibuk: function (t, p) {
    var s = this; if (!s.A.kerja) { s.bentuk('kerja'); s.A.kerja = true; ScanLayar.kaki(''); ScanLayar.isi('<div class="sa-s" role="status">' + Adegan.html('muat', '') + '<b></b><div class="sa-b"><i></i></div><p class="ket"></p></div>'); }
    $('.sa-s>b', s.el).textContent = t; var b = $('.sa-b', s.el); b.hidden = p == null; if (p != null) b.firstChild.style.width = Math.round(p * 100) + '%';
  },

  /* ---------------------------------------------------------- mengatur: gabung */
  aturGabung: function () {
    var s = this, A = s.A, n = A.b.reduce(function (a, b) { return a + b.n; }, 0), y = $('.sl-i', s.el).scrollTop; A.kerja = false; s.bentuk('atur'); ScanLayar.judul('Gabungkan PDF', A.b.length + ' berkas, jadi ' + n + ' halaman');
    ScanLayar.isi('<div class="sa-g">' + (A.b.length > 1 ? '<p class="ket">Urutan di sini menjadi urutan halamannya. Pakai panah untuk memindahkan.</p>' : '<p class="ket">Tambahkan minimal satu berkas lagi.</p>') + A.b.map(function (b, i) { return '<article class="sa-f"><span class="sa-k" data-i="' + i + '"></span><div><b>' + esc(b.nama) + '</b><span>' + (b.ext === 'foto' ? 'Foto' : b.n + ' halaman') + ' • ' + ukuranB(b.ukuran) + '</span></div><button type="button" class="tbl-ik" data-w="naik" data-i="' + i + '" aria-label="Naikkan ' + esc(b.nama) + '"' + (i ? '' : ' disabled') + '>' + ik('arrow_up') + '</button><button type="button" class="tbl-ik" data-w="turun" data-i="' + i + '" aria-label="Turunkan ' + esc(b.nama) + '"' + (i < A.b.length - 1 ? '' : ' disabled') + '>' + ik('arrow_down') + '</button><button type="button" class="tbl-ik" data-w="buang" data-i="' + i + '" aria-label="Keluarkan ' + esc(b.nama) + '">' + ik('close') + '</button></article>'; }).join('') + '<button type="button" class="btn garis blok" data-w="tambah">' + ik('add') + 'Tambah berkas</button></div>');
    ScanLayar.kaki('<button type="button" class="btn utama-b blok" data-w="jalan"' + (A.b.length < 2 ? ' disabled' : '') + '>' + ik('gabung') + 'Gabungkan</button>'); $('.sl-i', s.el).scrollTop = y; ScanIntip.mulai($('.sl-i', s.el)); $$('.sa-k', s.el).forEach(function (e) { ScanIntip.pasang(e, A.b[e.dataset.i], 1); });
  },

  /* ---------------------------------------------------------- mengatur: pisah */
  CARA: [['pilih', 'Pilih halaman'], ['kelompok', 'Per kelompok'], ['tiap', 'Tiap beberapa halaman']],
  aturPisah: function () {
    var s = this, A = s.A, b = A.b[0], semua = A.id === 'pisah-semua', op = A.op; A.kerja = false; s.bentuk('atur'); if (!semua && !op.cara) { op.cara = 'pilih'; op.teks = ''; op.hasil = 'satu'; op.kel = ''; op.tiap = 2; }
    ScanLayar.judul(b.nama, b.n + ' halaman • ' + ukuranB(b.ukuran)); if (b.n < 2) { ScanLayar.isi('<div class="kosong" style="padding-top:12vh">' + ik('pdf') + '<b>PDF ini hanya satu halaman</b>Tidak ada yang perlu dipisah.</div>'); ScanLayar.kaki('<button type="button" class="btn utama-b blok" data-w="lain">' + ik('upload_file') + 'Pilih PDF lain</button>'); return; }
    var h = ''; for (var i = 1; i <= b.n; i++) h += (semua ? '<div class="sa-h"' : '<button type="button" class="sa-h" data-w="hal" aria-pressed="false"') + ' data-n="' + i + '"><span class="sa-k"></span><b>' + i + '</b>' + (semua ? '</div>' : '<i>' + ik('check') + '</i></button>');
    ScanLayar.isi((semua ? '' : '<div class="keping-b" role="group" aria-label="Cara memisah">' + s.CARA.map(function (c) { return '<button type="button" class="keping" data-w="cara" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div class="sa-o"></div>') + '<div class="sa-hh">' + h + '</div>');
    s.kakiPisah(); if (!semua) s.caraPisah(); ScanIntip.mulai($('.sl-i', s.el)); $$('.sa-k', s.el).forEach(function (e) { ScanIntip.pasang(e, b, Number(e.parentNode.dataset.n)); });
  },
  caraPisah: function () {
    var s = this, A = s.A, op = A.op, n = A.b[0].n, o = $('.sa-o', s.el), K = function (w, v, t, y) { return '<button type="button" class="keping' + (y ? ' aktif' : '') + '" data-w="' + w + '" data-v="' + v + '" aria-pressed="' + !!y + '">' + t + '</button>'; };
    $$('[data-w=cara]', s.el).forEach(function (b) { var y = b.dataset.v === op.cara; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); });
    o.innerHTML = op.cara === 'tiap' ? '<p class="ket">Satu PDF berisi berapa halaman?</p><div class="ss-o">' + [2, 3, 4, 5, 10].filter(function (x) { return x < n; }).map(function (x) { return K('tiap', x, x + ' halaman', x === op.tiap); }).join('') + '<label class="sa-n"><span class="sr">Jumlah lain</span><input type="number" inputmode="numeric" min="1" max="' + (n - 1) + '" name="tiap" placeholder="Lainnya"></label></div>'
      : op.cara === 'kelompok' ? medan({ n: 'kel', l: 'Kelompok halaman', v: op.kel, ph: 'Contoh: 1-3, 4-6, 7', attr: 'autocomplete="off" inputmode="text" maxlength="400"' }) + '<p class="ket">Pisahkan dengan koma. Tiap kelompok menjadi satu PDF.</p>'
        : medan({ n: 'hal', l: 'Halaman yang diambil', v: op.teks, ph: 'Ketuk halamannya, atau tulis: 1-3, 5', attr: 'autocomplete="off" inputmode="text" maxlength="400"' }) + '<div class="ss-o">' + K('cepat', 'semua', 'Semua') + K('cepat', 'ganjil', 'Ganjil') + K('cepat', 'genap', 'Genap') + K('cepat', '', 'Kosongkan') + '</div><div class="ss-o sa-j">' + K('hasil', 'satu', 'Jadi satu PDF', op.hasil === 'satu') + K('hasil', 'terpisah', 'Satu PDF per halaman', op.hasil === 'terpisah') + '</div>';
    var i = $('.sa-o input', s.el); if (i && i.name === 'tiap' && [2, 3, 4, 5, 10].indexOf(op.tiap) < 0) i.value = op.tiap; if (i) i.addEventListener('input', function () { if (i.name === 'hal') op.teks = i.value; else if (i.name === 'kel') op.kel = i.value; else { var v = Math.floor(Number(i.value)); if (v >= 1) { op.tiap = Math.min(v, n); $$('[data-w=tiap]', o).forEach(function (b) { b.classList.remove('aktif'); }); } } s.kakiPisah(); }); s.kakiPisah();
  },
  /** Kelompok halaman yang akan dibuat menurut pilihannya sekarang. */
  kelompok: function () {
    var A = this.A, n = A.b[0].n, op = A.op, r = [], i; if (A.id === 'pisah-semua') { for (i = 1; i <= n; i++) r.push([i]); return { k: r }; }
    if (op.cara === 'tiap') { for (i = 1; i <= n; i += op.tiap) { var g = []; for (var j = i; j < i + op.tiap && j <= n; j++) g.push(j); r.push(g); } return { k: r }; }
    var u = uraiHalaman(op.cara === 'kelompok' ? op.kel : op.teks, n); if (u.galat || op.cara === 'kelompok') return u; var semua = u.k.reduce(function (a, b) { return a.concat(b); }, []).filter(function (x, i, a) { return a.indexOf(x) === i; }); return { k: !semua.length ? [] : op.hasil === 'terpisah' ? semua.map(function (x) { return [x]; }) : [semua] };
  },
  kakiPisah: function () {
    var s = this, A = s.A, u = s.kelompok(), k = u.k || [], tanda = {}, banyak = k.length > 1; if (A.id !== 'pisah-semua') {
      k.forEach(function (g, i) { g.forEach(function (x) { tanda[x] = i + 1; }); }); $$('.sa-h', s.el).forEach(function (e) { var t = !u.galat && tanda[e.dataset.n]; e.setAttribute('aria-pressed', !!t); e.dataset.k = t ? (A.op.cara === 'pilih' ? '' : 'PDF ' + t) : ''; e.classList.toggle('selang', !!t && A.op.cara !== 'pilih' && t % 2 === 0); });
      var m = $('.sa-o .medan', s.el); if (m) { var g = $('.galat', m); if (g) g.remove(); m.classList.toggle('salah', !!u.galat); if (u.galat) { g = document.createElement('span'); g.className = 'galat'; g.textContent = u.galat; m.appendChild(g); } }
    }
    ScanLayar.kaki('<button type="button" class="btn utama-b blok" data-w="jalan"' + (u.galat || !k.length ? ' disabled' : '') + '>' + ik(A.a[2]) + (u.galat || !k.length ? 'Pilih halamannya dulu' : banyak ? 'Pisahkan jadi ' + k.length + ' PDF' : 'Ambil ' + k[0].length + ' halaman') + '</button>');
  },

  /* ---------------------------------------------------------- mengerjakan */
  jalan: function () {
    var s = this, A = s.A, t = ++s.tiket, nama = A.nama, basi = function () { return t !== s.tiket || s.A !== A; }, maju = function (p, k) { if (basi()) throw new GalatApi('BATAL', ''); s.sibuk(k, p); }, kerja; A.catatan = '';
    if (A.D.atur) { s.sibuk('Menyusun PDF…', 0); kerja = jeda(30).then(function () { return A.id === 'gabung' ? s.gabung(A, maju) : s.pisah(A, maju); }); }
    else { s.sibuk('Menyiapkan alat…'); kerja = Scan.muat(['scan-baca', 'scan-ubah']).then(function () { return jeda(20); }).then(function () { return ScanUbah[A.id](A, maju); }); }
    return kerja.then(function (h) { if (basi()) return; A.kerja = false; A.hasil = h; A.lihat = h.length === 1 ? 0 : -1; if (nama) A.nama = nama; s.tampil(); }, function (e) {
      if (basi() || e.code === 'BATAL') return; A.kerja = false; console.warn('Alat ' + A.id + ': ' + (e && e.stack || e)); s.bentuk('gagal'); var tahu = e instanceof GalatApi || e.tahu;
      ScanLayar.isi('<div class="kosong" style="padding-top:12vh">' + ik('warning') + '<b>Belum berhasil</b>' + esc(tahu ? e.message : /gagal dimuat|network|fetch|import/i.test(e.message || '') ? 'Alatnya belum termuat. Periksa sinyal, lalu coba lagi.' : 'Berkas ini tidak bisa diolah di perangkat ini.') + '</div>'); ScanLayar.kaki('<button type="button" class="btn garis" data-w="lain">' + ik('upload_file') + 'Berkas lain</button><button type="button" class="btn utama-b" data-w="jalan">' + ik('refresh') + 'Coba lagi</button>');
    });
  },
  /** Tanda tangan elektronik (BSrE dan sejenisnya) tidak berlaku lagi begitu PDF-nya disusun ulang. */
  tte: function (b) { return b.some(function (x) { return x.ext === 'pdf' && /\/ByteRange\s*\[/.test(new TextDecoder('windows-1252').decode(x.buf)); }) ? 'Tanda tangan elektronik di PDF asalnya tidak berlaku lagi di hasil ini. Simpan juga PDF aslinya.' : ''; },
  gabung: function (A, maju) {
    var n = A.b.length; A.nama = A.b[0].nama + ' (gabungan)'; return ScanPdf.baru(A.nama).then(function (d) { return A.b.reduce(function (p, b, i) { return p.then(function () { maju(i / n, 'Menggabungkan ' + (i + 1) + ' dari ' + n); var a = []; for (var k = 1; k <= b.n; k++) a.push(k); return ScanPdf.salin(d, b, a); }); }, Promise.resolve()).then(function () { maju(.97, 'Merapikan PDF…'); A.catatan = ScanAlat.tte(A.b); return ScanPdf.jadi(d); }).then(function (bl) { return [{ blob: bl, nama: A.nama, ext: 'pdf', halaman: d.getPageCount() }]; }); });
  },
  pisah: function (A, maju) {
    var b = A.b[0], k = this.kelompok().k, n = k.length, h = []; A.nama = b.nama; return k.reduce(function (p, g, i) { return p.then(function () { maju(i / n, n > 1 ? 'Memisahkan ' + (i + 1) + ' dari ' + n : 'Mengambil halaman…'); var nm = b.nama + ' - hal ' + ringkasHalaman(g).replace(/, /g, ','); if (nm.length > 110) nm = b.nama.slice(0, 80) + ' - ' + g.length + ' halaman'; return ScanPdf.baru(nm).then(function (d) { return ScanPdf.salin(d, b, g).then(function () { return ScanPdf.jadi(d); }); }).then(function (bl) { h.push({ blob: bl, nama: nm, ext: 'pdf', halaman: g.length, awal: g[0] }); return i % 8 === 7 ? jeda(0) : null; }); }); }, Promise.resolve()).then(function () { A.catatan = ScanAlat.tte(A.b); return h; });
  },

  /* ---------------------------------------------------------- hasil */
  tampil: function () { if (this.A.teks != null && this.A.id === 'tulisan') return this.tampilTeks(); if (this.A.lihat < 0) this.daftar(); else this.satu(this.A.hasil[this.A.lihat]); },
  nav: function (a) { return '<nav>' + a.map(function (x) { return '<button type="button" data-w="' + x[0] + '">' + ik(x[1]) + '<span>' + x[2] + '</span></button>'; }).join('') + '</nav>'; },
  pilihan: function () { var A = this.A, p = A.D.pilihan; if (!p || (A.id === 'pdf-excel' && A.b[0].n < 2) || (A.id === 'word-excel' && !A.tabel)) return ''; return '<div class="keping-b sa-op" role="group" aria-label="Susunan sheet">' + p[1].map(function (x) { var y = A.op[p[0]] === x[0]; return '<button type="button" class="keping' + (y ? ' aktif' : '') + '" data-w="opsi" data-v="' + x[0] + '" aria-pressed="' + y + '">' + x[1] + '</button>'; }).join('') + '</div>'; },
  satu: function (h) {
    var s = this, A = s.A, banyak = A.hasil.length > 1; s.bentuk('lihat'); ScanLayar.judul('', '', '<button type="button" class="ss-n" data-w="nama" aria-label="Ganti nama"><b>' + esc(h.nama) + '</b>' + ik('edit') + '</button><span>' + s.INFO[h.ext] + (h.halaman ? ' • ' + h.halaman + ' halaman' : '') + ' • ' + ukuranB(h.blob.size) + '</span>');
    ScanLayar.isi((banyak ? '' : s.pilihan()) + (A.catatan ? '<p class="dl-c" role="note">' + esc(A.catatan) + '</p>' : '') + '<div class="dl-w" tabindex="0" role="group" aria-label="Pratinjau hasil"><div class="dl-m">' + Adegan.html('muat', 'Menampilkan hasil…') + '</div></div><div class="dl-t" role="tablist" aria-label="Sheet" hidden></div>');
    ScanLayar.kaki(s.nav([banyak ? ['kembali', 'rows', 'Daftar'] : ['lain', 'refresh', 'Berkas lain'], ['kirim', 'wa', 'Kirim'], ['unduh', 'download', 'Unduh']]) + '<button type="button" class="btn utama-b" data-w="simpan">' + ik('save') + 'Simpan</button>');
    if (s.pra) s.pra.lepaskan(); new Response(h.blob).arrayBuffer().then(function (buf) { if (s.A === A && A.layar === 'lihat' && A.hasil[A.lihat] === h) s.pra = ScanLihat($('.sl-i', s.el), buf, h.ext); });
  },
  daftar: function () {
    var s = this, A = s.A, H = A.hasil, tot = H.reduce(function (a, h) { return a + h.blob.size; }, 0); s.bentuk('daftar'); ScanLayar.judul(A.nama, 'Jadi ' + H.length + ' PDF • ' + ukuranB(tot));
    ScanLayar.isi('<div class="sa-g">' + (A.catatan ? '<p class="catatan a">' + ik('info') + '<span>' + esc(A.catatan) + '</span></p>' : '') + H.map(function (h, i) { return '<article class="sa-f"><button type="button" class="sa-t" data-w="buka" data-i="' + i + '"><span class="sa-k" data-i="' + i + '"></span><span><b>' + esc(h.nama) + '</b><span>' + h.halaman + ' halaman • ' + ukuranB(h.blob.size) + '</span></span></button><button type="button" class="tbl-ik" data-w="kirim" data-i="' + i + '" aria-label="Kirim ' + esc(h.nama) + '">' + ik('wa') + '</button><button type="button" class="tbl-ik" data-w="unduh" data-i="' + i + '" aria-label="Unduh ' + esc(h.nama) + '">' + ik('download') + '</button></article>'; }).join('') + '</div>');
    ScanLayar.kaki(s.nav([['lain', 'refresh', 'Berkas lain'], ['zip', 'folder_zip', 'Unduh semua']]) + '<button type="button" class="btn utama-b" data-w="simpan-semua">' + ik('save') + 'Simpan semua</button>'); ScanIntip.mulai($('.sl-i', s.el)); $$('.sa-k', s.el).forEach(function (e) { ScanIntip.pasang(e, A.b[0], H[e.dataset.i].awal); });
  },
  tampilTeks: function () {
    var s = this, A = s.A, kata = function (t) { return (t.trim().match(/\S+/g) || []).length; }; s.bentuk('teks'); ScanLayar.judul('Ambil Tulisan', angka(kata(A.teks)) + ' kata');
    ScanLayar.isi('<div class="sa-g">' + (A.catatan ? '<p class="catatan a">' + ik('info') + '<span>' + esc(A.catatan) + '</span></p>' : '') + '<label class="medan sa-tx"><span>Tulisannya, periksa lalu perbaiki bila ada yang salah baca</span><textarea name="teks" spellcheck="false">' + esc(A.teks) + '</textarea></label></div>');
    $('textarea', s.el).addEventListener('input', function (e) { A.teks = e.target.value; $('.sl-j span', s.el).textContent = angka(kata(A.teks)) + ' kata'; }); ScanLayar.kaki(s.nav([['lain', 'refresh', 'Berkas lain'], ['salin', 'copy', 'Salin'], ['unduh-teks', 'download', 'Unduh Word']]) + '<button type="button" class="btn utama-b" data-w="simpan-teks">' + ik('save') + 'Simpan</button>');
  },
  /** Satu langkah mundur di dalam alat. false = layarnya ditutup. */
  sebelum: function () {
    var s = this, A = s.A; if (!A) return false; if (A.layar === 'lihat' && A.hasil && A.hasil.length > 1) { A.lihat = -1; s.daftar(); return true; }
    if (A.D.atur && /^(lihat|daftar|gagal|kerja)$/.test(A.layar) && A.b.length) { s.tiket++; A.kerja = false; A.hasil = null; s[A.D.atur](); return true; } return false;
  },

  tekan: function (k, b) {
    var s = this, A = s.A, i = Number(b.dataset.i), h = A.hasil && (b.dataset.i != null ? A.hasil[i] : A.hasil[A.lihat]), nm = function (x) { return (NamaBerkas.rapi(x.nama) || 'Dokumen') + '.' + x.ext; };
    if (k === 'perangkat' || k === 'folder' || k === 'galeri') s.ambil(k);
    else if (k === 'tambah') lembar({ judul: 'Tambah berkas', fokus: false, isi: [['perangkat', 'pdf', 'PDF dari ' + (KirimWa.HP ? 'HP' : 'komputer')], ['folder', 'folder_open', 'PDF dari folder Scan'], ['galeri', 'galeri', 'Foto dari galeri']].map(function (x) { return '<button type="button" class="baris-k sc-pl" data-id="' + x[0] + '"><span class="ik-b">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[2] + '</b></span></button>'; }).join(''), klik: function (e, l) { var x = e.target.closest('.sc-pl'); if (x) { l.tutup(); s.ambil(x.dataset.id); } } });
    else if (k === 'naik' || k === 'turun') { var j = i + (k === 'naik' ? -1 : 1); A.b.splice(j, 0, A.b.splice(i, 1)[0]); s.aturGabung(); var f = $$('[data-w=' + k + ']', s.el)[j]; if (f && !f.disabled) f.focus({ preventScroll: true }); }
    else if (k === 'buang') { var o = A.b.splice(i, 1)[0]; if (A.b.length) s.aturGabung(); else { A.nama = ''; s.pilih(); } roti('Dikeluarkan dari daftar.', '', { label: 'Urungkan', fn: function () { if (s.A !== A) return; A.b.splice(i, 0, o); s.aturGabung(); } }); }
    else if (k === 'cara') { A.op.cara = b.dataset.v; s.caraPisah(); } else if (k === 'tiap') { A.op.tiap = Number(b.dataset.v); s.caraPisah(); } else if (k === 'hasil') { A.op.hasil = b.dataset.v; s.caraPisah(); }
    else if (k === 'cepat') { var n = A.b[0].n, a = []; for (var x = 1; x <= n; x++) if (b.dataset.v === 'semua' || (b.dataset.v === 'ganjil' && x % 2) || (b.dataset.v === 'genap' && !(x % 2))) a.push(x); A.op.teks = b.dataset.v === 'semua' ? '1-' + n : ringkasHalaman(a); s.caraPisah(); }
    else if (k === 'hal') s.ketukHal(Number(b.dataset.n));
    else if (k === 'jalan') s.jalan(); else if (k === 'opsi') { if (A.op[A.D.pilihan[0]] !== b.dataset.v) { A.op[A.D.pilihan[0]] = b.dataset.v; s.jalan(); } }
    else if (k === 'lain') { A.b.forEach(function (y) { if (y.dok) y.dok.destroy(); }); A.b = []; A.hasil = null; A.nama = ''; A.teks = null; A.op = Object.assign({}, A.D.op); s.pilih(); }
    else if (k === 'buka') { A.lihat = i; s.satu(A.hasil[i]); } else if (k === 'kembali') { A.lihat = -1; s.daftar(); }
    else if (k === 'nama') lembar({ judul: 'Nama dokumen', isi: medan({ n: 'nama', l: 'Nama', wajib: 1, v: h.nama, attr: 'maxlength="110" autocomplete="off" autocapitalize="sentences"' }), siap: function (l) { $('input', l.badan).select(); }, tombol: [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function (l) { var v = $('input', l.badan).value.trim(); if (v) { h.nama = v; if (A.hasil.length === 1) A.nama = v; $('.ss-n b', s.el).textContent = v; } } }] });
    else if (k === 'unduh') unduh(h.blob, nm(h)); else if (k === 'kirim') ScanKirim(h.blob, nm(h));
    else if (k === 'simpan') ScanSimpan.buka([h], { asal: A.D.asal }); else if (k === 'simpan-semua') { if (A.hasil.length > 60) return roti('Terlalu banyak untuk disimpan sekaligus. Unduh semua, atau pisahkan maksimal 60 PDF.', 'err'); ScanSimpan.buka(A.hasil, { asal: A.D.asal }); }
    else if (k === 'zip') { b.classList.add('sibuk'); Promise.all(A.hasil.map(function (y) { return new Response(y.blob).arrayBuffer().then(function (u) { return [nm(y), new Uint8Array(u)]; }); })).then(function (z) { unduh(new Blob([Xlsx.zip(z)], { type: 'application/zip' }), (NamaBerkas.rapi(A.nama) || 'PDF') + '.zip'); }).catch(function (e) { roti(e.message, 'err'); }).then(function () { b.classList.remove('sibuk'); }); }
    else if (k === 'salin') { if (!A.teks.trim()) return roti('Masih kosong.', 'err'); salin(A.teks).then(function (y) { roti(y ? 'Tulisan disalin.' : 'Browser ini tidak mengizinkan menyalin. Tekan lama tulisannya, lalu pilih Salin.', y ? 'ok' : 'err'); }); }
    else if (k === 'unduh-teks' || k === 'simpan-teks') { if (!A.teks.trim()) return roti('Masih kosong.', 'err'); ScanUbah.teksKeWord(A.teks).then(function (bl) { var y = { blob: bl, nama: A.nama || 'Tulisan', ext: 'docx' }; if (k === 'unduh-teks') unduh(bl, nm(y)); else ScanSimpan.buka([y], { asal: 'pdf-word' }); }, function (e) { roti(e.message, 'err'); }); }
  },
  /** Mengetuk halaman menambah atau membuangnya dari tulisan "Halaman yang diambil". */
  ketukHal: function (n) {
    var s = this, op = s.A.op, u; if (op.cara !== 'pilih') { op.cara = 'pilih'; op.teks = ''; } u = uraiHalaman(op.teks, s.A.b[0].n); var a = u.galat ? [] : u.k.reduce(function (x, y) { return x.concat(y); }, []), i = a.indexOf(n), urut = a.every(function (x, j) { return !j || x > a[j - 1]; });
    if (i > -1) a = a.filter(function (x) { return x !== n; }); else { a.push(n); if (urut) a.sort(function (x, y) { return x - y; }); } op.teks = ringkasHalaman(a); var m = $('.sa-o [name=hal]', s.el); if (m) { m.value = op.teks; s.kakiPisah(); } else s.caraPisah();
  }
};
