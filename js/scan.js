/* ==========================================================================
   scan.js — halaman Scan Dokumen: folder, daftar, layar kerja, dan simpan. (v3.22)
   Dimuat saat menunya dibuka. Di akun Admin ada juga folder tiap anggota yang
   diizinkan (v3.23). Kamera, susunan halaman, dan alat PDF ada
   di berkas masing-masing (scan-*.js) dan dimuat saat dipakai.
   ========================================================================== */
'use strict';
/** Alat PDF. [id, nama, ikon, warna, keterangan singkat] */
var SCAN_ALAT = [
  ['gabung', 'Gabungkan PDF', 'gabung', 'm', 'Beberapa PDF jadi satu'], ['pisah-semua', 'Pisahkan per Halaman', 'pisah', 'm', 'Tiap halaman jadi satu PDF'], ['pisah-pilih', 'Pisahkan Beberapa Halaman', 'gunting', 'm', 'Pilih halaman yang diambil'],
  ['pdf-word', 'PDF ke Word', 'description', '', 'Tulisannya bisa diedit'], ['pdf-excel', 'PDF ke Excel', 'table', 'h', 'Tabel masuk ke kolom'], ['word-excel', 'Word ke Excel', 'table', 'h', 'Tabel Word jadi sheet'], ['word-pdf', 'Word ke PDF', 'pdf', 'm', 'Siap dicetak dan dikirim'], ['tulisan', 'Ambil Tulisan', 'tulis', 'a', 'Dari foto atau PDF scan']
];
var SCAN_ASAL_NAMA = { scan: 'Hasil scan', unggah: 'Diunggah', gabung: 'Gabungan', pisah: 'Pecahan', 'pdf-word': 'Dari PDF', 'pdf-excel': 'Dari PDF', 'word-excel': 'Dari Word', 'word-pdf': 'Dari Word' };

/* ------------------------------------------------------------ layar kerja: menutup seluruh aplikasi, tombol Kembali HP menutupnya */
var ScanLayar = {
  el: null, o: null,
  /** o: {judul, sub, isi, kaki, kelas, klik(aksi, tombol, e), tutup() -> dipanggil setelah ditutup, sebelum() -> true = sudah mundur satu langkah di dalam layarnya} */
  buka: function (o) {
    var ada = this.el && this.jejak; this.lepas(); var s = this, w = this.el = document.createElement('section'), asal = document.activeElement; this.o = o; w.className = 'sl ' + (o.kelas || ''); w.tabIndex = -1; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', o.judul);
    w.innerHTML = '<header><button type="button" class="tbl-ik" data-w="tutup" aria-label="Tutup">' + ik('back') + '</button><div class="sl-j"></div><div class="sl-h"></div></header><div class="sl-i"></div><footer></footer>'; this.asal = asal;
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (!b || b.disabled) return; if (b.dataset.w === 'tutup') return s.mundur(); s.o.klik(b.dataset.w, b, e); });
    document.addEventListener('keydown', this._tek = function (e) { if (e.key !== 'Escape' || $('.lembar,.kmr,.edf,.sbs,.dl,.lihat') || Layar.el) return; e.stopPropagation(); s.mundur(); }, true);
    document.body.appendChild(w); document.body.classList.add('dl-kunci'); this.judul(o.judul, o.sub, o.kepala); this.isi(o.isi || ''); this.kaki(o.kaki || ''); var jejak = function () { history.pushState({ sl: 1, r: Router.jalur }, ''); s.jejak = true; }; if (ada) s.jejak = true; else jejak(); window.addEventListener('popstate', this._pop = function () { if (!s.el) return; Router.balik = false; s.jejak = false; if (s.o.sebelum && s.o.sebelum()) return jejak(); s.lepas(); }); w.focus({ preventScroll: true }); return this;
  },
  judul: function (j, sub, kepala) { $('.sl-j', this.el).innerHTML = kepala || '<b>' + esc(j) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : ''); },
  isi: function (h) { $('.sl-i', this.el).innerHTML = h; }, kaki: function (h) { var f = $('footer', this.el); f.innerHTML = h; f.hidden = !h; },
  mundur: function () { if (!this.el || this.o.sebelum && this.o.sebelum()) return; if (this.jejak) history.back(); else this.lepas(); },
  /** Menutup tanpa menunggu tombol Kembali. */
  tutup: function () { if (!this.el) return; if (this.jejak) { this.jejak = false; window.removeEventListener('popstate', this._pop); window.addEventListener('popstate', function () { Router.balik = false; }, { once: true }); history.back(); } this.lepas(); },
  lepas: function () { var w = this.el, o = this.o; if (!w) return; this.el = this.o = null; w.remove(); document.removeEventListener('keydown', this._tek, true); window.removeEventListener('popstate', this._pop); if (!$('.dl')) document.body.classList.remove('dl-kunci'); if (o.tutup) o.tutup(); if (this.asal && this.asal.isConnected) this.asal.focus({ preventScroll: true }); }
};

/* ------------------------------------------------------------ simpan ke folder */
var ScanSimpan = {
  /** o = ID anggota pemilik dokumennya, bila Admin sedang mengubah milik anggota: pilihannya hanya folder orang itu. */
  medanFolder: function (v, o) { return medan({ n: 'folder', l: o ? 'Folder milik ' + (Scan.orang(o) || {}).nama : 'Folder', t: 'select', v: v || '', op: [['', 'Umum']].concat(Scan.milikSiapa(o).folder.map(function (f) { return [f.id, f.nama]; }), o ? [] : [['+', 'Buat folder baru…']]) }) + '<div data-fb hidden>' + medan({ n: 'baru', l: 'Nama folder baru', ph: 'Contoh: Surat Tugas', attr: 'maxlength="60" autocomplete="off" autocapitalize="words"' }) + '</div>'; },
  pasang: function (r) { var p = $('[name=folder]', r), t = function () { var y = p.value === '+'; $('[data-fb]', r).hidden = !y; if (y) $('[name=baru]', r).focus(); }; p.addEventListener('change', t); },
  /** Folder yang dipilih; yang baru dibuat dulu di server. */
  folder: function (r) { var v = $('[name=folder]', r).value; if (v !== '+') return Promise.resolve(v); var n = $('[name=baru]', r).value.trim(); if (!n) return Promise.reject(new GalatApi('VALIDATION', 'Nama folder wajib diisi.', { baru: 'Nama folder wajib diisi.' })); return ScanHal.folderBaru(n); },
  /** berkas: [{blob, nama (tanpa akhiran), ext, halaman}]. o: {asal, folder, selesai(rows)} */
  buka: function (berkas, o) {
    var satu = berkas.length === 1, tot = berkas.reduce(function (a, b) { return a + b.blob.size; }, 0), besar = berkas.filter(function (b) { return b.blob.size > ArsipDok.MAKS; })[0];
    if (besar) return roti('Ukurannya ' + ukuranB(besar.blob.size) + '. Paling besar 20 MB untuk disimpan di folder.' + (o.asal === 'scan' ? ' Pilih mutu Kecil di Atur, atau unduh saja.' : ' Berkas ini masih bisa diunduh.'), 'err'); if (navigator.onLine === false) return roti('Tidak ada internet. Unduh dulu, atau simpan setelah ada sinyal.', 'err');
    var akhir = bacaL('scn_folder', ''); if (akhir && !Scan.data().folder.some(function (f) { return f.id === akhir; })) akhir = '';
    lembar({ judul: satu ? 'Simpan ke Folder' : 'Simpan ' + berkas.length + ' Berkas ke Folder', isi: (satu ? medan({ n: 'judul', l: 'Nama dokumen', wajib: 1, v: berkas[0].nama, attr: 'maxlength="120" autocomplete="off" autocapitalize="sentences"' }) : '') + this.medanFolder(o.folder != null ? o.folder : akhir) + '<p class="ket">Masuk ke menu Scan Dokumen dan Google Drive. Ukurannya ' + ukuranB(tot) + '.</p>', siap: function (l) { ScanSimpan.pasang(l.badan); }, tombol: [{ t: 'Batal' }, { t: 'Simpan', i: 'save', k: 'utama-b', fn: function (l) {
      if (satu) { var j = $('[name=judul]', l.badan).value.trim(); if (!j) { galatForm(l.badan, { message: 'Nama dokumen wajib diisi.', fields: { judul: 'Nama dokumen wajib diisi.' } }); return false; } berkas[0].nama = j; }
      return ScanSimpan.folder(l.badan).then(function (f) { simpanL('scn_folder', f || null); l.tutup(); ScanSimpan.kirim(berkas, f, o); return false; });
    } }] });
  },
  JENIS: { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  kirim: function (berkas, folder, o) {
    var s = this, n = berkas.length, hasil = [], x = null, batal = false, tahan = function (e) { e.preventDefault(); e.returnValue = ''; }, lepas = function () { window.removeEventListener('beforeunload', tahan); }, stop = function () { batal = true; if (x) { x.batal = true; ArsipDok.rapikan(x); } lepas(); Layar.tutup(); roti(hasil.length ? hasil.length + ' berkas tersimpan, sisanya dibatalkan.' : 'Dibatalkan.'); };
    window.addEventListener('beforeunload', tahan); Layar.buka({ persen: 0, judul: 'Menyimpan ke folder', ket: berkas[0].nama, tombol: [{ t: 'Batal', k: 'tembus', fn: stop }] });
    var satu = function (i) {
      if (batal) return null; if (i >= n) { lepas(); hasil.forEach(function (r) { r.k = Scan.folder(folder); }); return selesai(); } var b = berkas[i], j = s.JENIS[b.ext]; x = b._x = b._x || { id: uid('scn-'), judul: b.nama, file: new File([b.blob], namaBerkas(NamaBerkas.rapi(b.nama) || 'Dokumen') + '.' + b.ext, { type: j }), scan: { folder: folder, halaman: b.halaman || 0, asal: o.asal, ganti: o.ganti } };
      return ArsipDok.unggah(x, function (p) { if (batal || !Layar.el) return; Layar.isi({ persen: Math.round((i + (p == null ? .4 : p * .95)) / n * 100), judul: n > 1 ? 'Menyimpan ' + (i + 1) + ' dari ' + n : 'Menyimpan ke folder', ket: b.nama, tombol: [{ t: 'Batal', k: 'tembus', fn: stop }] }); }).then(function (r) { hasil.push(r); ArsipDok.ingat(r.id, { buf: x.buf, nama: r.n, jenis: j, berubah: false }); return satu(i + 1); });
    }, selesai = function () { var f = Scan.folder(folder); if (o.selesai) o.selesai(hasil); if (Router.kini && Router.kini.id === 'scan') Router._gambar(Router.kini, true); Layar.isi({ jenis: 'ok', persen: 100, judul: n > 1 ? n + ' berkas tersimpan' : o.ganti ? 'Dokumen diperbarui' : 'Dokumen tersimpan', ket: (n > 1 ? 'Semuanya' : hasil[0].j) + ' ada di folder ' + f + '.', tombol: [{ t: 'Buka folder', i: 'folder_open', k: 'putih', fn: function () { Layar.tutup(); ScanLayar.tutup(); setTimeout(function () { Router.ke('scan', o.siapa ? { o: o.siapa, f: folder || 'umum' } : { f: folder || 'umum' }); }, 60); } }, { t: 'Selesai', k: 'tembus', fn: function () { Layar.tutup(); } }] }); };
    var coba = function (i) { Promise.resolve(satu(i)).catch(function (e) { lepas(); if (batal || e.code === 'AUTH_REQUIRED' || !Layar.el) return; Layar.isi({ jenis: 'jeda', persen: Math.round(hasil.length / n * 100), judul: e.code === 'JARINGAN' ? 'Sinyal terputus' : 'Belum tersimpan', ket: e.message + ' Yang sudah terkirim tidak diulang.', tombol: [{ t: 'Lanjutkan', i: 'refresh', k: 'putih', fn: function () { window.addEventListener('beforeunload', tahan); coba(hasil.length); } }, { t: 'Batal', k: 'tembus', fn: stop }] }); }); }; coba(0);
  }
};

/* ------------------------------------------------------------ berkas dari perangkat */
var ScanAmbil = {
  /** Pemilih berkas bawaan HP atau laptop. Mengembalikan Promise [File]. */
  perangkat: function (terima, banyak) { return new Promise(function (ok) { var i = document.createElement('input'); i.type = 'file'; i.accept = terima; i.multiple = !!banyak; i.className = 'sr'; document.body.appendChild(i); i.addEventListener('change', function () { var a = Array.prototype.slice.call(i.files); i.remove(); ok(a); }); i.addEventListener('cancel', function () { i.remove(); ok([]); }); i.click(); }); },
  PDF: 'application/pdf,.pdf', WORD: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  /** Dokumen yang sudah ada di folder Scan. ext: ['pdf']. Mengembalikan [{buf, nama}] lewat pilih(). */
  folder: function (ext, banyak, pilih) {
    var a = Scan.semua().filter(function (r) { return ext.indexOf(r.e) > -1; }), pl = {}, cari = '', no = 0;
    if (!a.length) return roti('Belum ada ' + (ext[0] === 'pdf' ? 'PDF' : 'berkas Word') + ' di folder Scan Dokumen.', 'err');
    var isi = function () { var b = a.filter(function (r) { return (r.j + ' ' + Scan.letak(r)).toLowerCase().indexOf(cari) > -1; }).slice(0, 60); return b.length ? b.map(function (r) { var J = ArsipDok.JENIS[r.e]; return '<button type="button" class="baris-k sc-pl" data-id="' + esc(r.id) + '" aria-pressed="' + !!pl[r.id] + '"><span class="ik-b kotak ' + J[2] + '">' + ik(J[1]) + '</span><span class="isi-penuh"><b>' + esc(r.j) + '</b><span class="ket">' + esc(Scan.letak(r)) + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t) + '</span></span>' + (banyak ? '<i>' + (pl[r.id] ? ik('check') : '') + '</i>' : ik('right')) + '</button>'; }).join('') : '<p class="ket" style="padding:18px 0">Tidak ada yang cocok.</p>'; };
    var ambil = function (l, ids) { l.tutup(); Layar.buka({ persen: null, judul: 'Mengambil dokumen', ket: 'Mohon tunggu.', tombol: [] }); Promise.all(ids.map(function (id) { return ArsipDok.ambil(id).then(function (h) { return { buf: h.buf.slice(0), nama: Scan.dok(id).j }; }); })).then(function (h) { Layar.tutup(); pilih(h); }, function (e) { Layar.tutup(); if (e.code !== 'AUTH_REQUIRED') roti(e.message, 'err'); }); };
    lembar({ judul: 'Pilih dari Folder', fokus: false, isi: (a.length > 6 ? '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari</span><input type="search" name="crf" placeholder="Cari nama atau folder" autocomplete="off"></label>' : '') + '<div class="sc-pd">' + isi() + '</div>', ketik: function (e, l) { cari = e.target.value.toLowerCase().trim(); $('.sc-pd', l.badan).innerHTML = isi(); },
      klik: function (e, l) { var b = e.target.closest('.sc-pl'); if (!b) return; if (!banyak) return ambil(l, [b.dataset.id]); if (pl[b.dataset.id]) delete pl[b.dataset.id]; else pl[b.dataset.id] = ++no; $('.sc-pd', l.badan).innerHTML = isi(); var n = Object.keys(pl).length; $('footer .utama-b', l.el).lastChild.textContent = n ? 'Pakai ' + n + ' berkas' : 'Pakai'; },
      tombol: banyak ? [{ t: 'Batal' }, { t: 'Pakai', i: 'check', k: 'utama-b', fn: function (l) { var k = Object.keys(pl).sort(function (x, y) { return pl[x] - pl[y]; }); if (!k.length) { roti('Pilih dokumennya dulu.', 'err'); return false; } ambil(l, k); return false; } }] : [{ t: 'Batal' }] });
  }
};

/* ------------------------------------------------------------ halaman menunya */
var ScanHal = {
  PER: 20,
  folderBaru: function (nama) { return T('scan.folder', { id: uid('sfd-'), nama: nama }, { sesudah: [['scan.list', {}]] }).then(function (r) { var d = Data.punya('scan.list', {}); if (d && !d.folder.some(function (f) { return f.id === r.id; })) d.folder.push({ id: r.id, nama: r.nama }); return r.id; }, function (e) { if (e.fields && e.fields.nama) e.fields = { baru: e.fields.nama }; throw e; }); },
  baris: function (r, tunjuk) {
    var J = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf, p = ArsipDok.jalanUnduh[r.id], id = esc(r.id);
    return '<article class="bk' + (p != null ? ' unduh' : '') + (LihatDok.el && LihatDok.id === r.id ? ' aktif' : '') + '" data-bk="' + id + '"><span class="ik-b kotak ' + J[2] + '">' + ik(J[1]) + '</span><div class="bk-t" data-a="lihat" data-id="' + id + '"><h3>' + esc(r.j) + '</h3><p class="ket">' + (tunjuk ? esc(tunjuk === 2 ? Scan.folder(r.f) : Scan.letak(r)) + ' • ' : '') + J[0] + (r.h ? ' • ' + r.h + ' hal' : '') + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t) + '</p><p class="bk-p" role="status"' + (p == null ? ' hidden' : '') + '>Mengunduh…</p></div><div class="bk-a"><button class="btn kecil muda" data-a="lihat" data-id="' + id + '" aria-label="Lihat ' + esc(r.j) + '">' + ik('eye') + '<span>Lihat</span></button><button class="btn kecil garis' + (p != null ? ' sibuk' : '') + '" data-a="unduh" data-id="' + id + '" aria-label="Unduh ' + esc(r.j) + '">' + ik('download') + '<span>Unduh</span></button><button class="tbl-ik" data-a="lain" data-id="' + id + '" aria-label="Pilihan lain untuk ' + esc(r.j) + '">' + ik('more') + '</button></div></article>';
  },
  /** Folder satu anggota, di akun Admin. */
  ubinOrang: function (o) { return '<a class="folder" role="link" tabindex="0" data-ke="scan?o=' + encodeURIComponent(o.id) + '"><span class="fd">' + ik('folder') + '<b>' + angka(o.n) + '</b></span><span class="nm">' + esc(o.nama) + '</span><span class="ket">' + (o.n ? 'Terakhir ' + tgl(o.t) : 'Belum ada scan') + '</span>' + (o.hapus ? '<span class="pil">Akun dihapus</span>' : o.izin ? '' : '<span class="pil">Izin dimatikan</span>') + '</a>'; },
  ubin: function (f, n) { return '<a class="folder" role="link" tabindex="0" data-ke="scan?' + (f.o ? 'o=' + encodeURIComponent(f.o) + '&' : '') + 'f=' + encodeURIComponent(f.id || 'umum') + '"><span class="fd">' + ik('folder') + '<b>' + angka(n) + '</b></span><span class="nm">' + esc(f.nama) + '</span></a>'; },
  gambar: function (c, d) {
    c.semua = d; var s = this, o = c.q.o || '', siapa = o && Scan.orang(o); if (o && !siapa) { Router.ganti('scan'); return; } d = o ? Scan.milikSiapa(o) : d; c.d = d; c.o = o;
    var f = c.q.f || '', id = f === 'umum' ? '' : f, kt = o + '|' + f; if (c.st.fol !== kt) { c.st.fol = kt; c.st.cari = ''; c.st.n = 0; } c.akar = !f; if (id && !d.folder.some(function (x) { return x.id === id; })) { Router.ganti(o ? 'scan?o=' + o : 'scan'); return; }
    var cari = function (t) { return '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari dokumen</span><input type="search" name="cr" enterkeyhint="search" autocomplete="off" placeholder="' + t + '" value="' + esc(c.st.cari || '') + '"></label>'; }, isi = f ? d.rows.filter(function (r) { return r.f === id; }) : d.rows;
    c.isi = isi; if (f) { c.el.innerHTML = '<div class="jejak"><a role="link" tabindex="0" data-ke="scan' + (o ? '?o=' + esc(o) : '') + '" class="tbl-ik" aria-label="Kembali">' + ik('back') + '</a><span class="ik-b a kotak">' + ik('folder_open') + '</span><div class="isi-penuh"><h2>' + esc(Scan.folder(id)) + '</h2><p class="ket">' + (o ? esc(siapa.nama) + ' • ' : '') + angka(isi.length) + ' dokumen</p></div>' + (id ? '<button class="tbl-ik" data-a="folder-ubah" data-id="' + esc(id) + '" aria-label="Ganti nama folder">' + ik('edit') + '</button><button class="tbl-ik" data-a="folder-hapus" data-id="' + esc(id) + '" aria-label="Hapus folder">' + ik('delete') + '</button>' : '') + '</div>' + (isi.length > 5 ? '<div class="bk-alat">' + cari('Cari di folder ini') + '</div>' : '') + '<div id="bk-isi">' + s.daftar(c) + '</div>'; return; }
    if (o) { c.el.innerHTML = '<div class="jejak"><a role="link" tabindex="0" data-ke="scan" class="tbl-ik" aria-label="Kembali ke Scan Dokumen">' + ik('back') + '</a>' + avatar(siapa) + '<div class="isi-penuh"><h2>' + esc(siapa.nama) + '</h2><p class="ket">' + [siapa.regu ? esc(siapa.regu) : '', angka(isi.length) + ' hasil scan', siapa.hapus ? 'akun dihapus' : siapa.izin ? '' : 'izin dimatikan'].filter(String).join(' • ') + '</p></div></div>' + (isi.length > 5 ? '<div class="bk-alat">' + cari('Cari di folder ' + esc(siapa.nama)) + '</div>' : '') + '<div id="bk-isi">' + s.daftar(c) + '</div>'; return; }
    c.el.innerHTML = '<div id="sc-draf"></div><div class="sc-m"><button class="sc-mk" data-a="kamera">' + ik('scan') + '<b>Scan dengan Kamera</b><span>Tepi kertas dicari sendiri, bayangan dibersihkan</span></button><button data-a="galeri">' + ik('galeri') + '<b>Dari Galeri Foto</b><span>Foto yang sudah ada</span></button><button data-a="pdf">' + ik('pdf') + '<b>Dari PDF</b><span>Tambah atau atur halamannya</span></button></div>'
      + '<h2 class="sc-h">Alat PDF</h2><div class="sc-a">' + SCAN_ALAT.map(function (a) { return '<button data-a="alat" data-id="' + a[0] + '"><span class="ik-b kotak ' + a[3] + '">' + ik(a[2]) + '</span><b>' + a[1] + '</b><span>' + a[4] + '</span></button>'; }).join('') + '</div>'
      + '<div class="baris antara sc-h"><h2>Folder</h2><button class="btn garis kecil" data-a="folder-baru">' + ik('folder_baru') + 'Folder baru</button></div>' + (Sesi.me.role === 'ADMIN' ? '' : '<p class="ket sc-kt">Admin dapat melihat dokumen yang Anda simpan di sini.</p>') + (Scan.semua().length > 5 ? cari('Cari di semua folder') : '') + '<div id="bk-isi">' + s.daftar(c) + '</div>';
  },
  daftar: function (c) {
    var s = this, k = (c.st.cari || '').toLowerCase().trim(), kata = k.split(/\s+/), akar = c.akar, o = c.o, n = {}, a = !k ? c.isi : (akar && !o ? Scan.semua() : c.isi).filter(function (r) { var t = (r.j + ' ' + r.n + ' ' + (akar ? Scan.letak(r) : '')).toLowerCase(); return kata.every(function (w) { return t.indexOf(w) > -1; }); }), m = c.st.n || (akar && !k && !o ? 6 : s.PER); c.d.rows.forEach(function (r) { n[r.f] = (n[r.f] || 0) + 1; }); c.tampil = a;
    var ps = c.semua.anggota, f = akar && !k && (!o || c.d.folder.length) ? '<div class="folder-g">' + s.ubin({ id: '', nama: 'Umum', o: o }, n[''] || 0) + c.d.folder.map(function (x) { return s.ubin(x, n[x.id] || 0); }).join('') + '</div>' : '';
    if (akar && !k && !o && ps) f += '<div class="baris antara sc-h"><h2>Folder Anggota</h2><a class="btn garis kecil" role="link" tabindex="0" data-ke="anggota">' + ik('group') + 'Atur izin</a></div>' + (ps.orang.length ? '<div class="folder-g">' + ps.orang.map(s.ubinOrang).join('') + '</div>' : '<p class="ket sc-kt">Belum ada anggota yang diizinkan memakai Scan Dokumen. Nyalakan sakelarnya di Kelola Anggota, lalu foldernya muncul di sini.</p>');
    if (!a.length) return f + '<div class="kartu kosong" style="margin-top:14px">' + Adegan.kosong(k ? 'cari' : 'pindai', 'scan') + (k ? '<b>Tidak ada dokumen yang cocok</b>Coba kata lain dari namanya.' : o ? '<b>Belum ada dokumen</b>Hasil scan yang disimpan anggota ini muncul di sini.' : '<b>Belum ada dokumen</b>Hasil scan dan hasil alat PDF yang disimpan muncul di sini.') + '</div>';
    return f + (akar && !k ? '<h2 class="sc-h">' + (o ? 'Semua hasil scan' : 'Terakhir disimpan') + '</h2>' : '') + '<div class="bk-g">' + a.slice(0, m).map(function (r) { return s.baris(r, akar ? o ? 2 : 1 : 0); }).join('') + '</div>' + (a.length > m ? '<div class="lagi-b"><button class="btn garis" data-a="lagi">' + ik('down') + 'Tampilkan ' + Math.min(s.PER, a.length - m) + ' lagi</button></div>' : '');
  },
  siap: function (c) {
    var s = this, i = $('[name=cr]', c.el); if (i) i.addEventListener('input', function () { c.st.cari = i.value; c.st.n = 0; $('#bk-isi', c.el).innerHTML = s.daftar(c); LihatDok.tandaiBaris(); }); if (LihatDok.el) { LihatDok.urut = (c.tampil || []).map(function (r) { return r.id; }); LihatDok.judul(); LihatDok.tandaiBaris(); }
    var w = $('#sc-draf', c.el); if (w) Kotak.ambil('gambar', 'scn_draf_' + Sesi.id).then(function (d) { if (d && d.hal && d.hal.length && w.isConnected) w.innerHTML = '<div class="catatan a sc-d">' + ik('scan') + '<span class="isi-penuh"><b>Scan belum selesai: ' + d.hal.length + ' halaman</b><small>' + esc(d.nama) + '</small></span><button class="btn kecil utama-b" data-a="draf">Lanjutkan</button><button class="tbl-ik" data-a="draf-buang" aria-label="Buang scan ini">' + ik('delete') + '</button></div>'; }, function () { });
  },
  susun: function () { return Scan.muat(['kamera', 'scan-olah', 'scan-kamera', 'scan-susun']); },
  gagal: function (e) { roti(e.message, 'err'); },
  tekan: function (a, b, c) {
    var s = this, id = b.dataset && b.dataset.id, r = id && Scan.dok(id), segar = function () { if (Router.kini && Router.kini.id === 'scan') Router._gambar(Router.kini, true); }, fol = c && c.q && c.q.f ? (c.q.f === 'umum' ? '' : c.q.f) : null;
    if (a === 'kamera') s.susun().then(function () { ScanSusun.mulai({ kamera: true, folder: fol }); }).catch(s.gagal);
    else if (a === 'galeri') ScanAmbil.perangkat(TERIMA_FOTO, true).then(function (f) { if (f.length) return s.susun().then(function () { ScanSusun.mulai({ foto: f, folder: fol }); }); }).catch(s.gagal);
    else if (a === 'pdf') ScanAmbil.perangkat(ScanAmbil.PDF, true).then(function (f) { if (f.length) return s.susun().then(function () { ScanSusun.mulai({ foto: f, folder: fol }); }); }).catch(s.gagal);
    else if (a === 'draf') s.susun().then(function () { ScanSusun.lanjut(); }).catch(s.gagal);
    else if (a === 'draf-buang') tanya('Buang scan ini?', 'Halaman yang belum disimpan akan hilang.', 'Buang', 'merah').then(function (y) { if (y) s.susun().then(function () { return ScanSusun.buangDraf(); }).then(segar, s.gagal); });
    else if (a === 'alat') s.alat(id);
    else if (a === 'lihat') LihatDok.buka(id, (c.tampil || []).map(function (x) { return x.id; }));
    else if (a === 'unduh') ArsipDok.unduh(id);
    else if (a === 'lagi') { c.st.n = (c.st.n || (!c.akar || c.o || c.st.cari ? s.PER : 6)) + s.PER; $('#bk-isi', c.el).innerHTML = s.daftar(c); }
    else if (a === 'folder-baru' || a === 'folder-ubah') { var ub = a === 'folder-ubah', idBaru = uid('sfd-'); lembar({ judul: ub ? 'Ganti Nama Folder' : 'Folder Baru', isi: medan({ n: 'nama', l: 'Nama folder', wajib: 1, v: ub ? Scan.folder(id) : '', ph: 'Contoh: Surat Tugas', attr: 'maxlength="60" autocomplete="off" autocapitalize="words"' }), tombol: [{ t: 'Batal' }, { t: ub ? 'Simpan' : 'Buat', k: 'utama-b', i: 'check', fn: function (l) { return T('scan.folder', { id: ub ? id : idBaru, nama: nilaiForm(l.badan).nama, ubah: ub || undefined }, { sesudah: [['scan.list', {}]] }).then(function () { roti(ub ? 'Nama folder diganti.' : 'Folder dibuat.', 'ok'); segar(); }); } }] }); }
    else if (a === 'folder-hapus') s.hapusFolder(id, c.isi.length, c.o);
    else if (a === 'lain' && r) s.lain(r, segar);
  },
  hapusFolder: function (id, n, o) {
    var akhir = function (isi) { return T('scan.folderHapus', { id: id, isi: isi }, { sesudah: [['scan.list', {}]] }).then(function () { roti('Folder dihapus.', 'ok'); LihatDok.tutup(); Router.ganti(o ? 'scan?o=' + o : 'scan'); }); };
    lembar({ judul: 'Hapus folder ' + Scan.folder(id) + '?', fokus: false, isi: '<p>' + (n ? 'Folder ini berisi ' + n + ' dokumen. Pilih apa yang dilakukan dengan isinya.' : 'Folder ini kosong.') + '</p>', tombol: n ? [{ t: 'Pindahkan ke Umum', fn: function () { return akhir(); } }, { t: 'Hapus semua', k: 'merah', fn: function () { return akhir('hapus'); } }] : [{ t: 'Batal' }, { t: 'Hapus', k: 'merah', fn: function () { return akhir(); } }] });
  },
  /** Mengedit PDF yang sudah tersimpan: halamannya dibuka lagi di layar susun. */
  edit: function (id) { var s = this, r = Scan.dok(id); if (!r) return roti('Dokumen ini sudah tidak ada.', 'err'); Layar.buka({ persen: null, judul: 'Membuka dokumen', ket: r.j, tombol: [] }); return Promise.all([ArsipDok.ambil(id), s.susun()]).then(function (h) { Layar.tutup(); LihatDok.tutup(); setTimeout(function () { ScanSusun.sunting(r, h[0].buf.slice(0)); }, 80); }).catch(function (e) { Layar.tutup(); if (e.code !== 'AUTH_REQUIRED') roti(e.message, 'err'); }); },
  lain: function (r, segar) {
    var s = this, p = r.e === 'pdf', w = r.e === 'docx', A = (p ? [['edit', 'potong', 'Edit halaman']] : []).concat([['wa', 'wa', 'Kirim ke WhatsApp'], ['ubah', 'edit', 'Ganti nama atau pindah folder']], p ? ['pisah-pilih', 'pisah-semua', 'gabung', 'pdf-word', 'pdf-excel'] : w ? ['word-pdf', 'word-excel'] : []).map(function (x) { if (typeof x !== 'string') return x; var a = SCAN_ALAT.filter(function (y) { return y[0] === x; })[0]; return [x, a[2], a[1]]; }).concat([['hapus', 'delete', 'Hapus']]);
    lembar({ judul: r.j, fokus: false, isi: A.map(function (a) { return '<button type="button" class="baris-k sc-pl' + (a[0] === 'hapus' ? ' bahaya' : '') + '" data-id="' + a[0] + '">' + '<span class="ik-b ' + (a[0] === 'hapus' ? 'm' : '') + '">' + ik(a[1]) + '</span><span class="isi-penuh"><b>' + a[2] + '</b></span></button>'; }).join(''), klik: function (e, l) {
      var b = e.target.closest('.sc-pl'); if (!b) return; var a = b.dataset.id; l.tutup();
      if (a === 'edit') s.edit(r.id);
      else if (a === 'wa') { Layar.buka({ persen: null, judul: 'Mengambil dokumen', ket: r.j, tombol: [] }); ArsipDok.ambil(r.id).then(function (h) { Layar.tutup(); ScanKirim(new Blob([h.buf], { type: h.jenis }), h.nama); }, function (er) { Layar.tutup(); roti(er.message, 'err'); }); }
      else if (a === 'ubah') lembar({ judul: 'Ubah Dokumen', isi: medan({ n: 'judul', l: 'Nama dokumen', wajib: 1, v: r.j, attr: 'maxlength="120" autocomplete="off"' }) + ScanSimpan.medanFolder(r.f, r.o), siap: function (x) { ScanSimpan.pasang(x.badan); }, tombol: [{ t: 'Batal' }, { t: 'Simpan', i: 'save', k: 'utama-b', fn: function (x) { return ScanSimpan.folder(x.badan).then(function (f) { return T('scan.ubah', { id: r.id, judul: $('[name=judul]', x.badan).value, folder: f }, { sesudah: [['scan.list', {}]] }); }).then(function () { roti('Dokumen diperbarui.', 'ok'); segar(); }); } }] });
      else if (a === 'hapus') tanya('Hapus dokumen?', '<b>' + esc(r.j) + '</b> hilang dari folder ' + esc(Scan.letak(r)) + '.', 'Hapus', 'merah').then(function (y) { if (y) T('scan.hapus', { id: r.id }, { sesudah: [['scan.list', {}]] }).then(function () { roti('Dokumen dihapus.', 'ok'); if (LihatDok.id === r.id) LihatDok.tutup(); segar(); }, function (er) { roti(er.message, 'err'); }); });
      else { Layar.buka({ persen: null, judul: 'Mengambil dokumen', ket: r.j, tombol: [] }); ArsipDok.ambil(r.id).then(function (h) { Layar.tutup(); s.alat(a, [{ buf: h.buf.slice(0), nama: r.j }]); }, function (er) { Layar.tutup(); roti(er.message, 'err'); }); }
    } });
  },
  alat: function (id, berkas) { muatAdmin('scan-alat').then(function () { ScanAlat.buka(id, berkas); }).catch(this.gagal); }
};
/** PDF, Word, atau Excel ke WhatsApp: lewat menu Bagikan di HP, atau diunduh dulu di komputer. */
function ScanKirim(blob, nama) { var f = new File([blob], nama, { type: blob.type }); if (!KirimWa.bisa(f)) return KirimWa.unduhDulu(blob, nama); return navigator.share({ files: [f] }).catch(function (e) { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError') return lembar({ judul: 'Siap dikirim', fokus: false, isi: '<p>Ketuk Kirim, pilih WhatsApp, lalu pilih kontak atau grupnya.</p><p class="ket" style="margin-top:8px;overflow-wrap:anywhere">' + esc(nama) + ', ' + ukuranB(blob.size) + '</p>', tombol: [{ t: 'Unduh saja', fn: function () { unduh(blob, nama); } }, { t: 'Kirim', i: 'wa', k: 'hijau', fn: function () { navigator.share({ files: [f] }).catch(function () { }); } }] }); KirimWa.unduhDulu(blob, nama); }); }
