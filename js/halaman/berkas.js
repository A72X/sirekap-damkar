/* ==========================================================================
   berkas.js — Arsip Dokumen: unggah, cari, lihat isi, dan unduh ulang PDF, Excel, dan Word.
   Terpisah dari menu laporan. Berkas dikirim apa adanya (tidak dikompres) dan
   dicocokkan sidik jarinya, jadi yang diunduh sama persis dengan yang diunggah.
   ========================================================================== */
var ArsipDok = {
  POTONG: 1572864, MAKS: 20971520, SEJAJAR: 3, jalanUnduh: {},          // POTONG sama dengan BERKAS_POTONG di ArsipDokumen.gs
  /* [nama jenis, ikon, warna ikon] */
  JENIS: { pdf: ['PDF', 'pdf', 'm'], xls: ['Excel', 'table', 'h'], xlsx: ['Excel', 'table', 'h'], doc: ['Word', 'description', ''], docx: ['Word', 'description', ''] },
  TERIMA: '.pdf,.xls,.xlsx,.doc,.docx,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ext: function (n) { var m = /\.([a-z0-9]{2,5})$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; },
  admin: function () { return Sesi.me.role === 'ADMIN'; },
  tolak: function (f) { return !this.JENIS[this.ext(f.name)] ? 'Hanya PDF, Excel (.xls, .xlsx), dan Word (.doc, .docx) yang bisa diarsipkan.' : !f.size ? 'Berkas ini kosong. Pilih berkas lain.' : f.size > this.MAKS ? 'Berkas ini ' + ukuranB(f.size) + '. Paling besar 20 MB.' : ''; },
  sidik: function (buf) { return window.crypto && crypto.subtle ? crypto.subtle.digest('SHA-256', buf).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }, function () { return ''; }) : Promise.resolve(''); },
  baca: function (f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(new GalatApi('VALIDATION', 'Berkas tidak bisa dibaca.', { berkas: 'Berkas tidak bisa dibaca. Simpan dulu berkasnya di HP, lalu pilih lagi.' })); }; r.readAsArrayBuffer(f); }); },

  /* ---------------------------------------------------------- unggah */
  /** Berkas besar dikirim 3 potongan sekaligus. Dipanggil lagi dengan x yang sama = melanjutkan, bukan mengulang. */
  unggah: function (x, maju) {
    var s = this, n = Math.ceil(x.file.size / s.POTONG), isi = function (k) { return blobKeData(new Blob([x.buf.slice(k * s.POTONG, (k + 1) * s.POTONG)])).then(function (d) { return d.slice(d.indexOf(',') + 1); }); };
    var siap = x.buf ? Promise.resolve() : s.baca(x.file).then(function (b) { x.buf = b; return s.sidik(b); }).then(function (h) { x.sidik = h; });
    var simpan = function (k) { return T(x.scan ? 'scan.simpan' : x.sama ? 'sama.simpan' : 'berkas.simpan', Object.assign({ id: x.id, judul: x.judul, nama: x.file.name, ukuran: x.file.size, sidik: x.sidik, _rid: 'bk' + x.id }, x.scan || x.sama, k), { diam: true, sesudah: [[x.scan ? 'scan.list' : x.sama ? 'sama.list' : 'berkas.list', {}]], batas: 180000 }); };
    return siap.then(function () {
      if (n === 1) { maju(null); return isi(0).then(function (d) { return simpan({ data: d }); }); }
      x.tanda = x.tanda || new Array(n); var ke = 0, galat = null, jml = function () { return x.tanda.filter(Boolean).length; }, kerja = function () {
        while (ke < n && x.tanda[ke]) ke++; if (ke >= n || x.batal || galat) return null; var k = ke++;
        return isi(k).then(function (d) { return API.panggil('berkas.potong', { id: x.id, ke: k, data: d }, { diam: true, netral: true, batas: 120000 }); }).then(function (r) { x.tanda[k] = r.tanda; if (!galat) maju(jml() / n); return kerja(); }).catch(function (e) { galat = galat || e; });          // potongan lain yang sedang jalan ditunggu dulu, supaya tidak terkirim dua kali
      }, a = []; maju(jml() / n); for (var i = 0; i < s.SEJAJAR; i++) a.push(kerja());
      return Promise.all(a).then(function () { if (x.batal) throw new GalatApi('BATAL', 'Dibatalkan.'); if (galat) throw galat; return simpan({ potongan: x.tanda }); }).then(function (r) { s.rapikan(x); return r; }, function (e) {
        if (e.code !== 'POTONGAN') throw e; s.rapikan(x); x.tanda = null; if (x.ulang) throw new GalatApi('SERVER', e.message); x.ulang = 1; return s.unggah(x, maju);          // potongan di server hilang: kirim ulang semuanya, sekali saja
      });
    });
  },
  rapikan: function (x) { if (x.tanda && x.tanda.some(Boolean)) API.panggil('berkas.rapikan', { id: x.id, potongan: Array.prototype.map.call(x.tanda, function (t) { return t || ''; }) }, { diam: true, netral: true }).catch(function () { }); },
  jalan: function (x) {
    var s = this, tahan = function (e) { e.preventDefault(); e.returnValue = ''; }, lepas = function () { window.removeEventListener('beforeunload', tahan); window.removeEventListener('online', lanjut); }, lanjut = function () { lepas(); s.jalan(x); }, persen = 0;
    var batal = function () { x.batal = true; lepas(); Layar.tutup(); if (x.jeda) s.rapikan(x); roti('Unggahan dibatalkan.'); }, tb = [{ t: 'Batal', k: 'tembus', fn: batal }], ket = x.file.name + ' (' + ukuranB(x.file.size) + ')';
    var maju = function (p) { if (x.batal || !Layar.el) return; persen = p == null ? null : Math.round(p * 92); Layar.isi({ persen: persen, judul: p === 1 ? 'Menyimpan ke Google Drive' : 'Mengunggah dokumen', ket: p === 1 ? 'Sebentar lagi selesai. Mohon tunggu.' : ket, tombol: p === 1 ? [] : tb }); };
    x.jeda = false; window.addEventListener('beforeunload', tahan); Layar.buka({ persen: null, judul: 'Menyiapkan dokumen', ket: ket, tombol: [] });
    s.unggah(x, maju).then(function (r) {
      lepas(); if (x.batal) { API.panggil(x.sama ? 'sama.hapus' : 'berkas.hapus', { id: x.id }, { diam: true }).then(function () { Router.segarkanDiam(); }, function () { }); return; }
      s.ingat(r.id, { buf: x.buf, nama: r.n, jenis: x.file.type || '', berubah: false }); if (Router.kini && Router.kini.id === (x.sama ? 'bersama' : 'berkas')) Router._gambar(Router.kini, true);
      Layar.isi({ jenis: 'ok', persen: 100, judul: 'Dokumen tersimpan', ket: x.sama ? r.j + ' sekarang bisa dibuka semua anggota.' : r.j + ' masuk ke folder ' + Sesi.me.nama + '.', tombol: [{ t: 'Selesai', i: 'check', k: 'putih', fn: function () { Layar.tutup(); } }, { t: 'Unggah dokumen lain', i: 'add', k: 'tembus', fn: function () { Layar.tutup(); s.form(x.sama && { sama: x.sama }); } }] });
    }, function (e) {
      window.removeEventListener('beforeunload', tahan); if (x.batal) return s.rapikan(x); if (e.code === 'AUTH_REQUIRED' || !Layar.el) return;
      if (!/^(JARINGAN|SERVER_BUSY|SERVER|SETUP)$/.test(e.code)) { Layar.tutup(); return s.form({ judul: x.judul, file: x.file, er: e, sama: x.sama }); }
      var putus = navigator.onLine === false || e.code === 'JARINGAN'; x.jeda = true; if (putus) window.addEventListener('online', lanjut);
      Layar.isi({ jenis: 'jeda', persen: persen || 0, judul: putus ? 'Sinyal terputus' : 'Belum terkirim', ket: (putus ? '' : e.message + ' ') + (persen ? 'Yang sudah terkirim tidak diulang. ' : '') + 'Biarkan halaman ini terbuka.', tombol: [{ t: 'Lanjutkan', i: 'refresh', k: 'putih', fn: lanjut }].concat(tb) });
    });
  },
  /** Isian hanya judul dan berkas. awal: {judul, file, er} saat server menolak, supaya tidak mengetik ulang. */
  form: function (awal) {
    awal = awal || {}; var s = this, file = awal.file || null, kirim = function (l) {
      var j = $('[name=judul]', l.badan).value.trim(), sl = {}; if (!j) sl.judul = 'Judul dokumen wajib diisi.'; if (!file) sl.berkas = 'Pilih berkas yang akan diarsipkan.'; else if (s.tolak(file)) sl.berkas = s.tolak(file);
      var k = Object.keys(sl); if (k.length) { galatForm(l.badan, { message: sl[k[0]], fields: sl }); return false; }
      if (navigator.onLine === false) { roti('Tidak ada internet. Coba lagi setelah ada sinyal.', 'err'); return false; } var sama = awal.sama && { kelompok: $('[name=kelompok]', l.badan).value.trim() }; l.tutup(); s.jalan({ id: uid(sama ? 'sma-' : 'brk-'), judul: j, file: file, sama: sama }); return false;
    };
    var pilih = function (l, f) {
      if (!f) return; var t = s.tolak(f), i = $('[name=judul]', l.badan); if (t) { file = null; gambar(l); return galatForm(l.badan, { message: t, fields: { berkas: t } }); }
      file = f; gambar(l); $$('[data-m=berkas] .galat', l.badan).forEach(function (g) { g.remove(); }); $('[data-m=berkas]', l.badan).classList.remove('salah'); if (!i.value.trim()) i.value = f.name.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 120);
    }, gambar = function (l) {
      var w = $('.bk-pilih', l.badan), j = file && s.JENIS[s.ext(file.name)]; w.classList.toggle('ada', !!file); $('.bk-isi', w).innerHTML = file ? '<span class="ik-b kotak ' + j[2] + '">' + ik(j[1]) + '</span><span class="isi-penuh"><b>' + esc(file.name) + '</b><small>' + j[0] + ' • ' + ukuranB(file.size) + '</small></span><span class="btn kecil">Ganti</span>' : ik('upload_file') + '<span style="display:block">Pilih berkas' + (matchMedia('(hover:hover)').matches ? ' atau seret ke sini' : '') + '</span><small>PDF, Excel, atau Word. Paling besar 20 MB.</small>';
    };
    return lembar({ judul: awal.sama ? 'Unggah Dokumen Bersama' : 'Unggah Dokumen', isi: medan({ n: 'judul', l: 'Judul dokumen', wajib: 1, v: awal.judul || '', ph: awal.sama ? 'Contoh: SOP Pemadaman Kebakaran' : 'Contoh: SK Penempatan 2026', attr: 'maxlength="120" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"' }) + (awal.sama ? Bersama.medan(awal.sama.kelompok) : '') + '<div class="medan-f" data-m="berkas"><span class="bk-l">Berkas <em>*</em></span><label class="jatuh bk-pilih" tabindex="0"><span class="bk-isi"></span><input type="file" class="sr" tabindex="-1" aria-label="Pilih berkas" accept="' + s.TERIMA + '"></label></div><p class="ket" style="margin-top:12px">' + (awal.sama ? 'Semua anggota bisa melihat dan mengunduhnya. Jangan unggah berkas yang bersifat pribadi.' : 'Tersimpan di folder <b>' + esc(Sesi.me.nama) + '</b>. Berkas tidak dikompres atau diubah.') + '</p>',
      tombol: [{ t: 'Batal' }, { t: 'Unggah', i: 'cloud_upload', k: 'utama-b', fn: kirim }],
      siap: function (l) {
        var w = $('.bk-pilih', l.badan), i = $('input', w); gambar(l); if (awal.sama) Bersama.pasang(l.badan); i.addEventListener('change', function () { pilih(l, i.files[0]); i.value = ''; }); w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } });
        ['dragover', 'dragleave', 'drop'].forEach(function (n) { w.addEventListener(n, function (e) { e.preventDefault(); w.classList.toggle('di-atas', n === 'dragover'); if (n === 'drop') pilih(l, e.dataTransfer.files[0]); }); });
        $('[name=judul]', l.badan).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (file) kirim(l); else i.click(); } }); if (awal.er) galatForm(l.badan, awal.er);
      } });
  },

  /* ---------------------------------------------------------- unduh & hapus */
  kabarUnduh: function (id, p) { if (p == null) delete this.jalanUnduh[id]; else this.jalanUnduh[id] = p; $$('.bk[data-bk="' + id + '"]').forEach(function (e) { e.classList.toggle('unduh', p != null); var t = $('.bk-p', e); t.hidden = p == null; t.textContent = p ? 'Mengunduh ' + p + '%' : 'Mengunduh…'; $('[data-a=unduh]', e).classList.toggle('sibuk', p != null); }); },
  /** Isi berkas yang baru dibuka disimpan di memori (paling banyak 48 MB), jadi melihat lalu mengunduh tidak mengambilnya dua kali. */
  ingatan: { milik: '', isi: [] },
  ingat: function (id, h) { var m = this.ingatan, n = 0; if (m.milik !== Sesi.id) { m.milik = Sesi.id; m.isi = []; } m.isi = [{ id: id, h: h }].concat(m.isi.filter(function (x) { return x.id !== id; })).filter(function (x, i) { n += x.h.buf.byteLength; return !i || n <= 50331648; }); return h; },
  diingat: function (id) { var m = this.ingatan; if (m.milik !== Sesi.id) return null; var x = m.isi.filter(function (y) { return y.id === id; })[0]; return x ? x.h : null; },
  /** Berkas utuh dari server: {buf, nama, jenis, berubah}. maju(persen) dipanggil selama berjalan. Permintaan yang sama tidak digandakan. */
  ambil: function (id, maju) {
    var s = this, ada = s.diingat(id), siapa = Sesi.id; if (ada) return Promise.resolve(ada); s.jalanAmbil = s.jalanAmbil || {}; var j = s.jalanAmbil[id]; if (j) { j.maju.push(maju); return j.janji; } j = s.jalanAmbil[id] = { maju: [maju] };
    var bagian = [], kabar = function (p) { j.maju.forEach(function (f) { if (f) f(p); }); }, minta = function (k) { return API.panggil(Scan.milik(id) ? 'scan.ambil' : Bersama.milik(id) ? 'sama.ambil' : 'berkas.ambil', { id: id, ke: k }, { diam: true, batas: 120000 }).then(function (r) { var b = atob(r.data), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); bagian[k] = a; return r; }); };
    return j.janji = minta(0).then(function (r) {
      var ke = 1, jd = 1, kerja = function () { if (ke >= r.dari) return null; return minta(ke++).then(function () { jd++; kabar(Math.round(jd / r.dari * 100)); return kerja(); }); }, a = []; if (r.dari > 1) kabar(Math.round(100 / r.dari)); for (var i = 0; i < s.SEJAJAR; i++) a.push(kerja());
      return Promise.all(a).then(function () { var n = bagian.reduce(function (x, y) { return x + y.length; }, 0), u, o = 0; if (n !== r.ukuran) throw new GalatApi('SERVER', 'Unduhan belum lengkap. Coba lagi.'); if (bagian.length === 1) u = bagian[0]; else { u = new Uint8Array(n); bagian.forEach(function (x) { u.set(x, o); o += x.length; }); } return s.sidik(u.buffer).then(function (h) { var hs = { buf: u.buffer, nama: r.nama, jenis: r.jenis, berubah: !!(h && r.sidik && h !== r.sidik) }; if (Sesi.id === siapa) s.ingat(id, hs); return hs; }); });
    }).then(function (h) { delete s.jalanAmbil[id]; return h; }, function (e) { delete s.jalanAmbil[id]; throw e; });
  },
  unduh: function (id) {
    if (this.jalanUnduh[id] != null) return Promise.resolve(); if (navigator.onLine === false && !this.diingat(id)) { roti('Tidak ada internet. Berkas diambil dari Google Drive, jadi perlu sinyal.', 'err'); return Promise.resolve(); }
    var s = this; s.kabarUnduh(id, 0);
    return s.ambil(id, function (p) { s.kabarUnduh(id, p); }).then(function (h) { s.kabarUnduh(id, null); s.Baru.tandai(id); Dibaca.tandai(id); unduh(new Blob([h.buf], { type: h.jenis }), h.nama); if (h.berubah) roti('Berkas ini pernah diubah langsung di Google Drive. Yang diunduh adalah isi terbarunya.'); else if (!IOS) roti(h.nama + ' sudah diunduh.', 'ok'); }).catch(function (e) { s.kabarUnduh(id, null); if (e.code !== 'AUTH_REQUIRED') roti(e.message, 'err'); });
  },
  hapus: function (r) {
    tanya('Hapus dokumen?', '<b>' + esc(r.j) + '</b> hilang dari Arsip Dokumen' + (r.uid !== Sesi.id ? ' milik ' + esc(r.nm || 'anggota ini') : '') + '.', 'Hapus', 'merah').then(function (y) {
      if (y) T('berkas.hapus', { id: r.id }, { sesudah: [['berkas.list', {}]] }).then(function () { roti('Dokumen dihapus.', 'ok'); if (LihatDok.id === r.id) LihatDok.tutup(); if (Router.kini && Router.kini.id === 'berkas') Router._gambar(Router.kini, true); }, function (e) { roti(e.message, 'err'); });
    });
  },
  /** Admin: folder Drive untuk anggota yang belum punya dibuat diam-diam, dicicil sampai habis. */
  siapkan: function () { if (this.disiapkan === Sesi.id || !this.admin() || navigator.onLine === false) return; this.disiapkan = Sesi.id; var s = this, n = 0, lagi = function () { API.panggil('berkas.siapkan', {}, { diam: true, netral: true, ulang: 0, batas: 90000 }).then(function (r) { if (r.sisa && ++n < 40 && Sesi.me) setTimeout(lagi, 1500); }, function () { s.disiapkan = ''; }); }; lagi(); },

  /* ---------------------------------------------------------- dokumen baru muncul sendiri */
  /** "Baru" = kiriman orang lain yang belum dibuka di perangkat ini, paling lama 7 hari. */
  Baru: {
    v: null, id: '',
    muat: function () { if (this.id !== Sesi.id || !this.v) { this.id = Sesi.id; this.v = bacaL('bk_baru_' + Sesi.id, null); } return this.v; },
    /** Saat menu ini pertama kali dibuka, dokumen yang sudah ada tidak ikut ditandai (di demo, dua teratas ditandai sebagai contoh). */
    mulai: function (rows) { if (!this.muat()) { var r = rows[DEMO ? 2 : 0]; this.v = { s: r ? r.t : '0', b: [] }; simpanL('bk_baru_' + Sesi.id, this.v); } },
    cek: function (r) { var v = !r.k && this.muat(); return !!v && r.uid !== Sesi.id && r.t > v.s && v.b.indexOf(r.id) < 0 && Date.now() - new Date(String(r.t).replace(' ', 'T')).getTime() < 6048e5; },
    tandai: function (id) { var v = this.muat(); if (!v || v.b.indexOf(id) > -1) return; v.b = v.b.concat(id).slice(-500); simpanL('bk_baru_' + Sesi.id, v); $$('.bk[data-bk="' + id + '"] .bk-baru').forEach(function (e) { e.remove(); }); }
  },
  /** Server Apps Script tidak bisa mengirim kabar, jadi halaman ini bertanya sendiri: jumlah dan dokumen terakhir saja, isinya kecil.
      Hanya saat halaman ini terlihat. Daftar lengkap diambil bila ada yang berubah. */
  pantau: function (c, cepat) {
    var s = this, lagi = function (ms) { clearTimeout(s.jamPantau); s.jamPantau = setTimeout(cek, ms); }, diam = Date.now() - _gerak > 1800000, jeda_ = diam ? 60000 : s.admin() ? 12000 : 30000;
    var cek = function () {
      var k = Router.kini; if (!k || k.id !== 'berkas' || !API.token) return; if (document.hidden) return; if (navigator.onLine === false || Layar.el) return lagi(jeda_);
      var d = Data.punya('berkas.list', {}) || (k.d || null), siapa = Sesi.id; if (!d) return lagi(jeda_);
      (s.tanpaCek ? Promise.resolve(null) : API.panggil('berkas.cek', {}, { diam: true, ulang: 0 }).catch(function (e) { if (/versi lama/.test(e.message)) s.tanpaCek = 1; else throw e; })).then(function (r) {
        if (r ? r.n === d.total && r.id === (d.rows[0] || {}).id : !s.tanpaCek) return null;
        return API.panggil('berkas.list', { _fresh: true }, { diam: true, ulang: 0 }).then(function (b) { if (Sesi.id !== siapa) return; Data.c[Data.k('berkas.list', {})] = { d: b, t: Date.now(), h: hashData(b) }; Data.simpan(); s.sampai(d, b); });
      }).then(function () { lagi(s.tanpaCek ? 30000 : Date.now() - _gerak > 1800000 ? 60000 : jeda_); }, function () { lagi(60000); });
    }; if (cepat) cek(); else lagi(jeda_);
  },
  /** Daftar baru tiba: tampilkan, dan kabari bila ada kiriman orang lain. */
  sampai: function (lama, b) {
    var k = Router.kini, ada = {}, s = this; if (!k || k.id !== 'berkas') return; lama.rows.forEach(function (r) { ada[r.id] = 1; }); var baru = b.rows.filter(function (r) { return !ada[r.id] && r.uid !== Sesi.id; });
    var urut = function (d) { return d.rows.map(function (r) { return r.id; }).join(); }; if (urut(lama) === urut(b)) return; Halaman.berkas.segar(k); if (!baru.length) return; var nm = {}; (b.orang || []).forEach(function (o) { nm[o.id] = o.nama; }); var r = baru[0];
    roti(baru.length > 1 ? baru.length + ' dokumen baru masuk.' : (nm[r.uid] || 'Anggota') + ' mengirim: ' + r.j, 'ok', { label: 'Lihat', fn: function () { if (Router.kini === k || (Router.kini && Router.kini.id === 'berkas')) LihatDok.buka(r.id, baru.map(function (x) { return x.id; })); } });
  }
};
document.addEventListener('visibilitychange', function () { if (!document.hidden && Router.kini && Router.kini.id === 'berkas') ArsipDok.pantau(Router.kini, true); });

/* Live Preview. Laptop lebar: daftar di kiri, isi dokumen di kanan. HP dan jendela sempit: satu layar penuh, tombol Kembali menutupnya. */
var LihatDok = {
  el: null, id: '', urut: [], kend: null, z: 1, penuh: false, LEBAR: matchMedia('(min-width:1200px)'), TINGKAT: [.5, .67, .8, 1, 1.25, 1.5, 2, 2.5, 3, 4],
  dua: function () { return this.LEBAR.matches && !this.penuh; },
  dok: function (id) { if (Scan.milik(id)) return Scan.dok(id); if (Bersama.milik(id)) return Bersama.dok(id); var d = Data.punya('berkas.list', {}) || (Router.kini && Router.kini.d) || { rows: [] }, r = d.rows.filter(function (x) { return x.id === id; })[0]; if (r && !r.nm && d.orang) r.nm = (d.orang.filter(function (o) { return o.id === r.uid; })[0] || {}).nama || ''; return r; },
  buka: function (id, urut) {
    var r = this.dok(id); if (!r) return roti('Dokumen ini sudah tidak ada.', 'err'); if (urut) this.urut = urut; if (!this.el) this.pasang(); if (this.id === id && this.kend) return; this.id = id; this.judul(); this.muat(r); this.tandaiBaris(); Dibaca.tandai(id);
  },
  pasang: function () {
    var s = this, w = this.el = document.createElement('section'); w.className = 'dl'; w.tabIndex = -1; w.setAttribute('aria-label', 'Isi dokumen'); this.asal = document.activeElement;
    w.innerHTML = '<header><button class="tbl-ik dl-tutup" data-l="tutup" aria-label="Tutup">' + ik('close') + '</button><div class="dl-j"><b></b><span></span></div><button class="tbl-ik" data-l="-1" aria-label="Dokumen sebelumnya">' + ik('left') + '</button><button class="tbl-ik" data-l="1" aria-label="Dokumen berikutnya">' + ik('right') + '</button><button class="tbl-ik dl-lbr" data-l="lebar"></button></header>' +
      '<p class="dl-c" role="note" hidden></p><div class="dl-w" tabindex="0" role="group" aria-label="Isi dokumen"></div><div class="dl-t" role="tablist" aria-label="Sheet" hidden></div>' +
      '<footer><span class="dl-i" role="status"></span><span class="dl-z"><button class="tbl-ik" data-l="kecil" aria-label="Perkecil">' + ik('minus') + '</button><button class="dl-p" data-l="pas" aria-label="Kembali ke ukuran pas"></button><button class="tbl-ik" data-l="besar" aria-label="Perbesar">' + ik('add') + '</button></span><button class="btn kecil garis dl-e" data-l="edit" hidden>' + ik('potong') + 'Edit</button><button class="btn kecil utama-b" data-l="unduh">' + ik('download') + 'Unduh</button></footer>';
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; var k = b.dataset.l; if (k === 'tutup') s.tutup(); else if (k === 'unduh') ArsipDok.unduh(s.id); else if (k === 'edit') ScanHal.edit(s.id); else if (k === 'lebar') { s.penuh = !s.penuh; s.tata(); } else if (k === 'kecil' || k === 'besar') s.langkah(k === 'besar' ? 1 : -1); else if (k === 'pas') s.zoom(1); else if (k === 'ulang') s.muat(s.dok(s.id)); else if (k === 'sheet') s.sheet(Number(b.dataset.i)); else s.geser(Number(k)); });
    s.cubit($('.dl-w', w)); document.addEventListener('keydown', s._tek = function (e) { if (e.key !== 'Escape' || $('.lembar') || Layar.el || $('.pop,.mc')) return; e.stopPropagation(); if (s.penuh && s.LEBAR.matches) { s.penuh = false; s.tata(); } else s.tutup(); }, true);
    s.LEBAR.addEventListener('change', s._ubah = function () { s.tata(); }); window.addEventListener('resize', s._ukur = debounce(function () { if (s.kend) s.kend.zoom(s.z); }, 180)); document.body.appendChild(w); s.tata(true);
  },
  /** Menyesuaikan bentuk: di samping daftar, atau satu layar penuh. */
  tata: function (awal) {
    var d = this.dua(), w = this.el, b = $('.dl-lbr', w); if (!w) return; w.classList.toggle('dua', d); document.body.classList.toggle('ada-dl', d); document.body.classList.toggle('dl-kunci', !d); b.innerHTML = ik(this.penuh ? 'layar_kecil' : 'layar_penuh'); b.setAttribute('aria-label', this.penuh ? 'Tampilkan daftar lagi' : 'Layar penuh');
    if (d) { w.removeAttribute('aria-modal'); w.setAttribute('role', 'region'); } else { w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.focus({ preventScroll: true }); }
    if (!this.LEBAR.matches && !this.jejak) { this.jejak = true; history.pushState({ dl: 1, r: Router.jalur }, ''); window.addEventListener('popstate', this._mundur = function () { Router.balik = false; LihatDok.jejak = false; LihatDok.tutup(); }); }
    if (!awal && this.kend) this.kend.zoom(this.z);
  },
  judul: function () {
    var r = this.dok(this.id), w = this.el, i = this.urut.indexOf(this.id), j; if (!r || !w) return; j = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf; $('.dl-j b', w).textContent = r.j; $('.dl-j span', w).textContent = (r.k ? r.k + ' • ' : ArsipDok.admin() && r.nm ? r.nm + ' • ' : '') + j[0] + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t); $('.dl-e', w).hidden = !this.bisaEdit(r); w.classList.toggle('ed', this.bisaEdit(r)); $('[data-l="-1"]', w).disabled = i < 1; $('[data-l="1"]', w).disabled = i < 0 || i >= this.urut.length - 1;
  },
  /** PDF di menu Scan Dokumen bisa diedit halamannya. Hasil alat yang belum disimpan (skl-) tidak. */
  bisaEdit: function (r) { return r.e === 'pdf' && /^scn-/.test(r.id) && !!window.ScanHal && !Scan.lokal[r.id]; },
  tandaiBaris: function () { var id = this.el ? this.id : ''; $$('.bk[data-bk]').forEach(function (e) { var y = e.dataset.bk === id; e.classList.toggle('aktif', y); if (y) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); }); },
  lepas: function () { if (this.kend) { this.kend.buang(); this.kend = null; } var w = this.el; this.pilihSheet = null; if (!w) return; $('.dl-t', w).hidden = true; $('.dl-c', w).hidden = true; $('.dl-i', w).textContent = ''; w.classList.remove('jadi'); $('.dl-w', w).scrollTop = $('.dl-w', w).scrollLeft = 0; },
  muat: function (r) {
    var s = this, w = $('.dl-w', s.el), tiket = s.tiket = {}, basi = function () { return s.tiket !== tiket || !s.el; }; s.lepas(); s.z = 1; s.persen();
    w.innerHTML = '<div class="dl-m">' + Adegan.html('muat', 'Membuka dokumen…') + '</div>'; var kt = $('.dl-m .adegan > span', w); if (navigator.onLine === false && !ArsipDok.diingat(r.id)) return s.gagal(new GalatApi('JARINGAN', 'Tidak ada internet. Isi dokumen diambil dari Google Drive, jadi perlu sinyal.'));
    var alat = window.Penampil ? Promise.resolve() : muatSkrip('js/penampil.js').then(function () { if (!window.Penampil) throw new GalatApi('PRATINJAU', 'Browser ini terlalu lama untuk menampilkan isi dokumen. Unduh untuk membukanya.'); });
    return Promise.all([ArsipDok.ambil(r.id, function (p) { if (!basi() && kt) kt.textContent = 'Mengambil dokumen ' + p + '%'; }), alat]).then(function (h) {
      if (basi()) return null; if (kt) kt.textContent = 'Menampilkan isi…'; return jeda(20).then(function () { return Penampil.buka(w, h[0].buf, r.e, { info: function (t) { if (!basi()) $('.dl-i', s.el).textContent = t; }, catatan: function (t) { if (basi()) return; var c = $('.dl-c', s.el); c.textContent = t; c.hidden = !t; }, tab: function (n, fn) { if (!basi()) s.tab(n, fn); } }); });
    }).then(function (k) { if (!k) return; if (basi()) return k.buang(); s.kend = k; s.el.classList.add('jadi'); s.baruDibaca = s.baruDibaca || ArsipDok.Baru.cek(r); ArsipDok.Baru.tandai(r.id); }, function (e) { if (!basi() && e.code !== 'AUTH_REQUIRED') s.gagal(e); });
  },
  gagal: function (e) { var u = /^(JARINGAN|SERVER|SERVER_BUSY|SETUP)$/.test(e.code); $('.dl-w', this.el).innerHTML = '<div class="dl-m"><div class="kosong">' + ik(u ? 'cloud_off' : 'warning') + '<b>' + (u ? 'Dokumen belum terbuka' : 'Tidak bisa ditampilkan') + '</b><p>' + esc(e.message) + '</p>' + (u ? '<button class="btn utama-b" data-l="ulang">' + ik('refresh') + 'Coba lagi</button>' : '') + '</div></div>'; },
  tab: function (n, fn) { var t = $('.dl-t', this.el); this.pilihSheet = fn; t.hidden = n.length < 2; t.innerHTML = n.map(function (x, i) { return '<button role="tab" data-l="sheet" data-i="' + i + '" aria-selected="' + !i + '">' + esc(x) + '</button>'; }).join(''); },
  sheet: function (i) { if (!this.pilihSheet) return; $$('.dl-t button', this.el).forEach(function (b, k) { b.setAttribute('aria-selected', k === i); if (k === i) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); this.pilihSheet(i); },
  geser: function (d) { var id = this.urut[this.urut.indexOf(this.id) + d]; if (id && this.dok(id)) this.buka(id); },
  persen: function () { $('.dl-p', this.el).textContent = Math.round(this.z * 100) + '%'; },
  langkah: function (d) { var z = this.z, t = this.TINGKAT, n = d > 0 ? t.filter(function (x) { return x > z + .01; })[0] : t.filter(function (x) { return x < z - .01; }).pop(); if (n) this.zoom(n); },
  /** Titik yang sedang dilihat (atau di antara dua jari) tetap di tempatnya. */
  zoom: function (z, cx, cy) {
    if (!this.kend) return; z = Math.max(.5, Math.min(4, z)); var w = $('.dl-w', this.el); if (cx == null) { cx = w.clientWidth / 2; cy = w.clientHeight / 2; } var k = z / this.z, x = (w.scrollLeft + cx) * k - cx, y = (w.scrollTop + cy) * k - cy; this.z = z; this.kend.zoom(z); this.persen(); w.scrollLeft = x; w.scrollTop = y;
  },
  /** Cubit dua jari di HP, Ctrl + roda di laptop. */
  cubit: function (w) {
    var s = this, a = null, jarak = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }, bingkai = 0;
    w.addEventListener('touchstart', function (e) { if (e.touches.length === 2 && s.kend) { a = { j: jarak(e.touches), z: s.z }; } }, { passive: true });
    w.addEventListener('touchmove', function (e) { if (!a || e.touches.length !== 2) return; e.preventDefault(); var b = w.getBoundingClientRect(), x = (e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left, y = (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top, z = a.z * jarak(e.touches) / a.j; cancelAnimationFrame(bingkai); bingkai = requestAnimationFrame(function () { s.zoom(z, x, y); }); }, { passive: false });
    ['touchend', 'touchcancel'].forEach(function (n) { w.addEventListener(n, function (e) { if (e.touches.length < 2) a = null; }); }); w.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    w.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); var b = w.getBoundingClientRect(); s.zoom(s.z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 240), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  },
  tutup: function (pergi) {
    var w = this.el; if (!w) return; this.lepas(); this.tiket = null; this.el = null; this.id = ''; this.penuh = false; w.remove(); document.body.classList.remove('ada-dl', 'dl-kunci'); document.removeEventListener('keydown', this._tek, true); this.LEBAR.removeEventListener('change', this._ubah); window.removeEventListener('resize', this._ukur);
    if (this._mundur) { window.removeEventListener('popstate', this._mundur); this._mundur = null; } if (this.jejak) { this.jejak = false; if (history.state && history.state.dl) { window.addEventListener('popstate', function f() { window.removeEventListener('popstate', f); Router.balik = false; }); history.back(); } } this.tandaiBaris(); var a = this.asal, c = Router.kini; if (a && a.isConnected) a.focus({ preventScroll: true });
    if (this.baruDibaca) { this.baruDibaca = false; if (!pergi && c && c.id === 'berkas') Halaman.berkas.segar(c); }          // angka "baru" di folder ikut turun
  }
};

/* Admin: satu folder per anggota (berkas), isi folder (berkas?f=ID). Peran lain langsung di berkasnya sendiri. */
Halaman.berkas = {
  judul: 'Arsip Dokumen', PER: 24, muat: function () { return [['berkas.list', {}]]; },
  kepala: function () { return { sub: ArsipDok.admin() ? 'PDF, Excel, dan Word per anggota' : 'PDF, Excel, dan Word milik Anda' }; },
  /** ID folder yang dibuka: '' = daftar folder (hanya Admin). */
  folder: function (c) { return ArsipDok.admin() ? c.q.f || '' : Sesi.id; },
  bolehUnggah: function (c) { var f = this.folder(c); return Sesi.hak('berkas') && (!f || f === Sesi.id); },
  fab: function (c) { return this.bolehUnggah(c) ? { i: 'upload_file', l: 'Unggah dokumen', a: 'unggah' } : ArsipDok.admin() ? { i: 'folder', l: 'Semua folder', ke: 'berkas' } : null; },
  pergi: function () { LihatDok.tutup(true); clearTimeout(ArsipDok.jamPantau); },
  /** Data berubah di latar. Bila sedang mengetik di kotak cari, hanya daftarnya yang diganti. */
  segar: function (c) { var a = document.activeElement, d = Data.punya('berkas.list', {}); if (a && a.name === 'cr' && d && c.el) { this.olah(c, d); $('#bk-isi', c.el).innerHTML = this.isi(c); LihatDok.tandaiBaris(); } else Router._gambar(c, true); },
  olah: function (c, d) { var nm = {}, f = this.folder(c); (d.orang || []).forEach(function (o) { nm[o.id] = o; }); d.rows.forEach(function (r) { r.nm = (nm[r.uid] || {}).nama || ''; }); c.d = d; c.nm = nm; c.isi = f ? d.rows.filter(function (r) { return r.uid === f; }) : d.rows; ArsipDok.Baru.mulai(d.rows); },
  render: function (c) {
    var s = this, f = this.folder(c), ad = ArsipDok.admin(); if (c.st.fol !== f) { c.st.fol = f; c.st.cari = ''; c.st.n = 0; }
    return Q('berkas.list', {}).then(function (d) {
      s.olah(c, d); var isi = c.isi, o = c.nm[f], byte = isi.reduce(function (a, r) { return a + r.u; }, 0), jml = angka(isi.length) + ' dokumen' + (isi.length ? ' • ' + ukuranB(byte) : '');
      c.el.innerHTML = (ad && f ? '<div class="jejak"><a role="link" tabindex="0" data-ke="berkas" class="tbl-ik" aria-label="Semua folder">' + ik('back') + '</a><span class="ik-b a kotak">' + ik('folder_open') + '</span><div class="isi-penuh"><h2>' + esc(o ? o.nama : 'Folder') + '</h2><p class="ket">' + (o && o.regu ? esc(o.regu) + ' • ' : '') + jml + '</p></div></div>' : '') +
        '<div class="bk-alat">' + (isi.length || (ad && !f) ? '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari dokumen</span><input type="search" name="cr" enterkeyhint="search" autocomplete="off" placeholder="' + (ad && !f ? 'Cari anggota atau dokumen' : 'Cari judul dokumen') + '" value="' + esc(c.st.cari || '') + '"></label>' : '') + (s.bolehUnggah(c) ? '<button class="btn hijau" data-a="unggah">' + ik('upload_file') + 'Unggah Dokumen</button>' : '') + '</div>' +
        (ad && f ? '' : '<p class="ket bk-j">' + (ad ? s.daftarFolder(c).length + ' folder anggota • ' : '') + jml + '</p>') + '<div id="bk-isi">' + s.isi(c) + '</div>';
    });
  },
  /** Semua anggota aktif punya folder, walau masih kosong. Admin dan anggota nonaktif tampil bila ada isinya. */
  daftarFolder: function (c) { var n = {}, t = {}, b = {}; c.d.rows.forEach(function (r) { n[r.uid] = (n[r.uid] || 0) + 1; if (!t[r.uid]) t[r.uid] = r.t; if (ArsipDok.Baru.cek(r)) b[r.uid] = (b[r.uid] || 0) + 1; }); return (c.d.orang || []).filter(function (o) { return n[o.id] || (o.aktif && !o.admin); }).map(function (o) { return Object.assign({ n: n[o.id] || 0, t: t[o.id] || '', b: b[o.id] || 0 }, o); }).sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); }); },
  ubin: function (o) { return '<a class="folder" role="link" tabindex="0" data-ke="berkas?f=' + encodeURIComponent(o.id) + '"><span class="fd">' + ik('folder') + '<b>' + angka(o.n) + '</b></span><span class="nm">' + esc(o.nama) + '</span><span class="ket">' + (o.n ? 'Terakhir ' + tgl(o.t) : 'Belum ada dokumen') + '</span>' + (o.b ? '<span class="bk-baru">' + o.b + ' baru</span>' : '') + (o.aktif ? '' : '<span class="pil">' + (o.hapus ? 'Akun dihapus' : 'Nonaktif') + '</span>') + '</a>'; },
  baris: function (r, orang) {
    var j = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf, p = ArsipDok.jalanUnduh[r.id], hp = Sesi.hak('berkas') && (ArsipDok.admin() || r.uid === Sesi.id);
    return '<article class="bk' + (p != null ? ' unduh' : '') + (LihatDok.el && LihatDok.id === r.id ? ' aktif' : '') + '" data-bk="' + esc(r.id) + '"><span class="ik-b kotak ' + j[2] + '">' + ik(j[1]) + '</span><div class="bk-t" data-a="lihat" data-id="' + esc(r.id) + '"><h3>' + esc(r.j) + (ArsipDok.Baru.cek(r) ? ' <span class="bk-baru">Baru</span>' : '') + '</h3><p class="ket">' + (orang ? esc(r.nm) + ' • ' : '') + j[0] + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t) + '</p><p class="bk-p" role="status"' + (p == null ? ' hidden' : '') + '>' + (p ? 'Mengunduh ' + p + '%' : 'Mengunduh…') + '</p></div><div class="bk-a"><button class="btn kecil muda" data-a="lihat" data-id="' + esc(r.id) + '" aria-label="Lihat ' + esc(r.j) + '">' + ik('eye') + '<span>Lihat</span></button><button class="btn kecil garis' + (p != null ? ' sibuk' : '') + '" data-a="unduh" data-id="' + esc(r.id) + '" aria-label="Unduh ' + esc(r.j) + '">' + ik('download') + '<span>Unduh</span></button>' + (hp ? '<button class="tbl-ik" data-a="hapus" data-id="' + esc(r.id) + '" aria-label="Hapus ' + esc(r.j) + '">' + ik('delete') + '</button>' : '') + '</div></article>';
  },
  isi: function (c) {
    var s = this, f = c.st.fol, akar = !f, k = (c.st.cari || '').toLowerCase().trim(), kata = k.split(/\s+/), cocok = function (t) { t = t.toLowerCase(); return kata.every(function (w) { return t.indexOf(w) > -1; }); }, fl = akar ? s.daftarFolder(c) : [];
    if (akar && !k) { var br = c.isi.filter(function (r) { return ArsipDok.Baru.cek(r); }); c.tampil = br.slice(0, 6); }
    if (akar && !k) return fl.length ? (br.length ? '<section class="bk-masuk"><h2>Baru masuk' + (br.length > 6 ? ' <span class="ket">6 dari ' + br.length + ', lainnya di folder bertanda</span>' : '') + '</h2><div class="bk-g">' + c.tampil.map(function (r) { return s.baris(r, true); }).join('') + '</div></section>' : '') + '<div class="folder-g">' + fl.map(s.ubin).join('') + '</div>' : '<div class="kartu kosong" style="margin-top:14px">' + ik('folder') + '<b>Belum ada anggota</b>Folder muncul otomatis setelah anggota ditambahkan.</div>';
    if (k) fl = fl.filter(function (o) { return cocok(o.nama + ' ' + (o.regu || '')); }).slice(0, 8); var a = k ? c.isi.filter(function (r) { return cocok(r.j + ' ' + r.n + ' ' + (akar ? r.nm : '')); }) : c.isi, n = c.st.n || s.PER; c.tampil = a;
    if (!a.length && !fl.length) return '<div class="kartu kosong" style="margin-top:14px">' + Adegan.kosong(k ? 'cari' : 'map', 'archive') + (k ? '<b>Tidak ada dokumen yang cocok</b>Coba kata lain dari judulnya.' : '<b>Belum ada dokumen</b>' + (s.bolehUnggah(c) ? 'Simpan SK, surat tugas, atau berkas lain di sini. Cukup isi judul dan pilih berkasnya.' : 'Dokumen muncul di sini setelah diunggah.')) + '</div>';
    return (fl.length ? '<div class="folder-g">' + fl.map(s.ubin).join('') + '</div>' : '') + (a.length ? '<div class="bk-g">' + a.slice(0, n).map(function (r) { return s.baris(r, akar); }).join('') + '</div>' : '') + (a.length > n ? '<div class="lagi-b"><button class="btn garis" data-a="lagi">' + ik('down') + 'Tampilkan ' + Math.min(s.PER, a.length - n) + ' lagi</button></div>' : '');
  },
  siap: function (c) { var s = this, i = $('[name=cr]', c.el); if (i) i.addEventListener('input', function () { c.st.cari = i.value; c.st.n = 0; $('#bk-isi', c.el).innerHTML = s.isi(c); LihatDok.tandaiBaris(); }); if (LihatDok.el) { var u = (c.tampil || []).map(function (r) { return r.id; }); if (u.indexOf(LihatDok.id) > -1) LihatDok.urut = u; LihatDok.judul(); LihatDok.tandaiBaris(); } ArsipDok.siapkan(); ArsipDok.pantau(c); },
  aksi: {
    lihat: function (b, c) { LihatDok.buka(b.dataset.id, c.tampil.map(function (r) { return r.id; })); }, unggah: function () { ArsipDok.form(); }, unduh: function (b) { ArsipDok.unduh(b.dataset.id); }, hapus: function (b, c) { ArsipDok.hapus(c.d.rows.filter(function (r) { return r.id === b.dataset.id; })[0]); },
    lagi: function (b, c) { c.st.n = (c.st.n || Halaman.berkas.PER) + Halaman.berkas.PER; $('#bk-isi', c.el).innerHTML = Halaman.berkas.isi(c); }
  }
};
