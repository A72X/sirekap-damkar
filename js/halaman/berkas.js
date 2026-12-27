/* ==========================================================================
   berkas.js — Arsip Dokumen: unggah, cari, dan unduh ulang PDF, Excel, dan Word.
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
    var simpan = function (k) { return T('berkas.simpan', Object.assign({ id: x.id, judul: x.judul, nama: x.file.name, ukuran: x.file.size, sidik: x.sidik, _rid: 'bk' + x.id }, k), { diam: true, sesudah: [['berkas.list', {}]], batas: 180000 }); };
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
      lepas(); if (x.batal) { API.panggil('berkas.hapus', { id: x.id }, { diam: true }).then(function () { Router.segarkanDiam(); }, function () { }); return; }
      if (Router.kini && Router.kini.id === 'berkas') Router._gambar(Router.kini, true);
      Layar.isi({ jenis: 'ok', persen: 100, judul: 'Dokumen tersimpan', ket: r.j + ' masuk ke folder ' + Sesi.me.nama + '.', tombol: [{ t: 'Selesai', i: 'check', k: 'putih', fn: function () { Layar.tutup(); } }, { t: 'Unggah dokumen lain', i: 'add', k: 'tembus', fn: function () { Layar.tutup(); s.form(); } }] });
    }, function (e) {
      window.removeEventListener('beforeunload', tahan); if (x.batal) return s.rapikan(x); if (e.code === 'AUTH_REQUIRED' || !Layar.el) return;
      if (!/^(JARINGAN|SERVER_BUSY|SERVER|SETUP)$/.test(e.code)) { Layar.tutup(); return s.form({ judul: x.judul, file: x.file, er: e }); }
      var putus = navigator.onLine === false || e.code === 'JARINGAN'; x.jeda = true; if (putus) window.addEventListener('online', lanjut);
      Layar.isi({ jenis: 'jeda', persen: persen || 0, judul: putus ? 'Sinyal terputus' : 'Belum terkirim', ket: (putus ? '' : e.message + ' ') + (persen ? 'Yang sudah terkirim tidak diulang. ' : '') + 'Biarkan halaman ini terbuka.', tombol: [{ t: 'Lanjutkan', i: 'refresh', k: 'putih', fn: lanjut }].concat(tb) });
    });
  },
  /** Isian hanya judul dan berkas. awal: {judul, file, er} saat server menolak, supaya tidak mengetik ulang. */
  form: function (awal) {
    awal = awal || {}; var s = this, file = awal.file || null, kirim = function (l) {
      var j = $('[name=judul]', l.badan).value.trim(), sl = {}; if (!j) sl.judul = 'Judul dokumen wajib diisi.'; if (!file) sl.berkas = 'Pilih berkas yang akan diarsipkan.'; else if (s.tolak(file)) sl.berkas = s.tolak(file);
      var k = Object.keys(sl); if (k.length) { galatForm(l.badan, { message: sl[k[0]], fields: sl }); return false; }
      if (navigator.onLine === false) { roti('Tidak ada internet. Coba lagi setelah ada sinyal.', 'err'); return false; } l.tutup(); s.jalan({ id: uid('brk-'), judul: j, file: file }); return false;
    };
    var pilih = function (l, f) {
      if (!f) return; var t = s.tolak(f), i = $('[name=judul]', l.badan); if (t) { file = null; gambar(l); return galatForm(l.badan, { message: t, fields: { berkas: t } }); }
      file = f; gambar(l); $$('[data-m=berkas] .galat', l.badan).forEach(function (g) { g.remove(); }); $('[data-m=berkas]', l.badan).classList.remove('salah'); if (!i.value.trim()) i.value = f.name.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 120);
    }, gambar = function (l) {
      var w = $('.bk-pilih', l.badan), j = file && s.JENIS[s.ext(file.name)]; w.classList.toggle('ada', !!file); $('.bk-isi', w).innerHTML = file ? '<span class="ik-b kotak ' + j[2] + '">' + ik(j[1]) + '</span><span class="isi-penuh"><b>' + esc(file.name) + '</b><small>' + j[0] + ' • ' + ukuranB(file.size) + '</small></span><span class="btn kecil">Ganti</span>' : ik('upload_file') + '<span style="display:block">Pilih berkas' + (matchMedia('(hover:hover)').matches ? ' atau seret ke sini' : '') + '</span><small>PDF, Excel, atau Word. Paling besar 20 MB.</small>';
    };
    return lembar({ judul: 'Unggah Dokumen', isi: medan({ n: 'judul', l: 'Judul dokumen', wajib: 1, v: awal.judul || '', ph: 'Contoh: SK Penempatan 2026', attr: 'maxlength="120" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"' }) + '<div class="medan-f" data-m="berkas"><span class="bk-l">Berkas <em>*</em></span><label class="jatuh bk-pilih" tabindex="0"><span class="bk-isi"></span><input type="file" class="sr" tabindex="-1" aria-label="Pilih berkas" accept="' + s.TERIMA + '"></label></div><p class="ket" style="margin-top:12px">Tersimpan di folder <b>' + esc(Sesi.me.nama) + '</b>. Berkas tidak dikompres atau diubah.</p>',
      tombol: [{ t: 'Batal' }, { t: 'Unggah', i: 'cloud_upload', k: 'utama-b', fn: kirim }],
      siap: function (l) {
        var w = $('.bk-pilih', l.badan), i = $('input', w); gambar(l); i.addEventListener('change', function () { pilih(l, i.files[0]); i.value = ''; }); w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } });
        ['dragover', 'dragleave', 'drop'].forEach(function (n) { w.addEventListener(n, function (e) { e.preventDefault(); w.classList.toggle('di-atas', n === 'dragover'); if (n === 'drop') pilih(l, e.dataTransfer.files[0]); }); });
        $('[name=judul]', l.badan).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (file) kirim(l); else i.click(); } }); if (awal.er) galatForm(l.badan, awal.er);
      } });
  },

  /* ---------------------------------------------------------- unduh & hapus */
  kabarUnduh: function (id, p) { if (p == null) delete this.jalanUnduh[id]; else this.jalanUnduh[id] = p; $$('.bk[data-bk="' + id + '"]').forEach(function (e) { e.classList.toggle('unduh', p != null); var t = $('.bk-p', e); t.hidden = p == null; t.textContent = p ? 'Mengunduh ' + p + '%' : 'Mengunduh…'; $('[data-a=unduh]', e).classList.toggle('sibuk', p != null); }); },
  unduh: function (id) {
    if (this.jalanUnduh[id] != null) return Promise.resolve(); if (navigator.onLine === false) { roti('Tidak ada internet. Berkas diambil dari Google Drive, jadi perlu sinyal.', 'err'); return Promise.resolve(); }
    var s = this, bagian = [], minta = function (k) { return API.panggil('berkas.ambil', { id: id, ke: k }, { diam: true, batas: 120000 }).then(function (r) { var b = atob(r.data), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); bagian[k] = a; return r; }); }; s.kabarUnduh(id, 0);
    return minta(0).then(function (r) {
      var ke = 1, jd = 1, kerja = function () { if (ke >= r.dari) return null; return minta(ke++).then(function () { jd++; s.kabarUnduh(id, Math.round(jd / r.dari * 100)); return kerja(); }); }, a = []; if (r.dari > 1) s.kabarUnduh(id, Math.round(100 / r.dari)); for (var i = 0; i < s.SEJAJAR; i++) a.push(kerja());
      return Promise.all(a).then(function () { var bl = new Blob(bagian, { type: r.jenis }); if (bl.size !== r.ukuran) throw new GalatApi('SERVER', 'Unduhan belum lengkap. Coba lagi.'); return s.baca(bl).then(function (b) { return s.sidik(b); }).then(function (h) { s.kabarUnduh(id, null); unduh(bl, r.nama); if (h && r.sidik && h !== r.sidik) roti('Berkas ini pernah diubah langsung di Google Drive. Yang diunduh adalah isi terbarunya.'); else if (!IOS) roti(r.nama + ' sudah diunduh.', 'ok'); }); });
    }).catch(function (e) { s.kabarUnduh(id, null); if (e.code !== 'AUTH_REQUIRED') roti(e.message, 'err'); });
  },
  hapus: function (r) {
    tanya('Hapus dokumen?', '<b>' + esc(r.j) + '</b> hilang dari Arsip Dokumen' + (r.uid !== Sesi.id ? ' milik ' + esc(r.nm || 'anggota ini') : '') + '.', 'Hapus', 'merah').then(function (y) {
      if (y) T('berkas.hapus', { id: r.id }, { sesudah: [['berkas.list', {}]] }).then(function () { roti('Dokumen dihapus.', 'ok'); if (Router.kini && Router.kini.id === 'berkas') Router._gambar(Router.kini, true); }, function (e) { roti(e.message, 'err'); });
    });
  },
  /** Admin: folder Drive untuk anggota yang belum punya dibuat diam-diam, dicicil sampai habis. */
  siapkan: function () { if (this.disiapkan === Sesi.id || !this.admin() || navigator.onLine === false) return; this.disiapkan = Sesi.id; var s = this, n = 0, lagi = function () { API.panggil('berkas.siapkan', {}, { diam: true, netral: true, ulang: 0, batas: 90000 }).then(function (r) { if (r.sisa && ++n < 40 && Sesi.me) setTimeout(lagi, 1500); }, function () { s.disiapkan = ''; }); }; lagi(); }
};

/* Admin: satu folder per anggota (#/berkas), isi folder (#/berkas?f=ID). Peran lain langsung di berkasnya sendiri. */
Halaman.berkas = {
  judul: 'Arsip Dokumen', PER: 24, muat: function () { return [['berkas.list', {}]]; },
  kepala: function () { return { sub: ArsipDok.admin() ? 'PDF, Excel, dan Word per anggota' : 'PDF, Excel, dan Word milik Anda' }; },
  /** ID folder yang dibuka: '' = daftar folder (hanya Admin). */
  folder: function (c) { return ArsipDok.admin() ? c.q.f || '' : Sesi.id; },
  bolehUnggah: function (c) { var f = this.folder(c); return Sesi.hak('berkas') && (!f || f === Sesi.id); },
  fab: function (c) { return this.bolehUnggah(c) ? { i: 'upload_file', l: 'Unggah dokumen', a: 'unggah' } : ArsipDok.admin() ? { i: 'folder', l: 'Semua folder', href: '#/berkas' } : null; },
  render: function (c) {
    var s = this, f = this.folder(c), ad = ArsipDok.admin(); if (c.st.fol !== f) { c.st.fol = f; c.st.cari = ''; c.st.n = 0; }
    return Q('berkas.list', {}).then(function (d) {
      var nm = {}; (d.orang || []).forEach(function (o) { nm[o.id] = o; }); d.rows.forEach(function (r) { r.nm = (nm[r.uid] || {}).nama || ''; }); c.d = d; c.nm = nm;
      var isi = f ? d.rows.filter(function (r) { return r.uid === f; }) : d.rows, o = nm[f], byte = isi.reduce(function (a, r) { return a + r.u; }, 0), jml = angka(isi.length) + ' dokumen' + (isi.length ? ' • ' + ukuranB(byte) : ''); c.isi = isi;
      c.el.innerHTML = (ad && f ? '<div class="jejak"><a href="#/berkas" class="tbl-ik" aria-label="Semua folder">' + ik('back') + '</a><span class="ik-b a kotak">' + ik('folder_open') + '</span><div class="isi-penuh"><h2>' + esc(o ? o.nama : 'Folder') + '</h2><p class="ket">' + (o && o.regu ? esc(o.regu) + ' • ' : '') + jml + '</p></div></div>' : '') +
        '<div class="bk-alat">' + (isi.length || (ad && !f) ? '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari dokumen</span><input type="search" name="cr" enterkeyhint="search" autocomplete="off" placeholder="' + (ad && !f ? 'Cari anggota atau dokumen' : 'Cari judul dokumen') + '" value="' + esc(c.st.cari || '') + '"></label>' : '') + (s.bolehUnggah(c) ? '<button class="btn hijau" data-a="unggah">' + ik('upload_file') + 'Unggah Dokumen</button>' : '') + '</div>' +
        (ad && f ? '' : '<p class="ket bk-j">' + (ad ? s.daftarFolder(c).length + ' folder anggota • ' : '') + jml + '</p>') + '<div id="bk-isi">' + s.isi(c) + '</div>';
    });
  },
  /** Semua anggota aktif punya folder, walau masih kosong. Admin dan anggota nonaktif tampil bila ada isinya. */
  daftarFolder: function (c) { var n = {}, t = {}; c.d.rows.forEach(function (r) { n[r.uid] = (n[r.uid] || 0) + 1; if (!t[r.uid]) t[r.uid] = r.t; }); return (c.d.orang || []).filter(function (o) { return n[o.id] || (o.aktif && !o.admin); }).map(function (o) { return Object.assign({ n: n[o.id] || 0, t: t[o.id] || '' }, o); }).sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); }); },
  ubin: function (o) { return '<a class="folder" href="#/berkas?f=' + encodeURIComponent(o.id) + '"><span class="fd">' + ik('folder') + '<b>' + angka(o.n) + '</b></span><span class="nm">' + esc(o.nama) + '</span><span class="ket">' + (o.n ? 'Terakhir ' + tgl(o.t) : 'Belum ada dokumen') + '</span>' + (o.aktif ? '' : '<span class="pil">Nonaktif</span>') + '</a>'; },
  baris: function (r, orang) {
    var j = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf, p = ArsipDok.jalanUnduh[r.id], hp = Sesi.hak('berkas') && (ArsipDok.admin() || r.uid === Sesi.id);
    return '<article class="bk' + (p != null ? ' unduh' : '') + '" data-bk="' + esc(r.id) + '"><span class="ik-b kotak ' + j[2] + '">' + ik(j[1]) + '</span><div class="bk-t"><h3>' + esc(r.j) + '</h3><p class="ket">' + (orang ? esc(r.nm) + ' • ' : '') + j[0] + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t) + '</p><p class="bk-p" role="status"' + (p == null ? ' hidden' : '') + '>' + (p ? 'Mengunduh ' + p + '%' : 'Mengunduh…') + '</p></div><div class="bk-a"><button class="btn kecil garis' + (p != null ? ' sibuk' : '') + '" data-a="unduh" data-id="' + esc(r.id) + '" aria-label="Unduh ' + esc(r.j) + '">' + ik('download') + 'Unduh</button>' + (hp ? '<button class="tbl-ik" data-a="hapus" data-id="' + esc(r.id) + '" aria-label="Hapus ' + esc(r.j) + '">' + ik('delete') + '</button>' : '') + '</div></article>';
  },
  isi: function (c) {
    var s = this, f = c.st.fol, akar = !f, k = (c.st.cari || '').toLowerCase().trim(), kata = k.split(/\s+/), cocok = function (t) { t = t.toLowerCase(); return kata.every(function (w) { return t.indexOf(w) > -1; }); }, fl = akar ? s.daftarFolder(c) : [];
    if (akar && !k) return fl.length ? '<div class="folder-g">' + fl.map(s.ubin).join('') + '</div>' : '<div class="kartu kosong" style="margin-top:14px">' + ik('folder') + '<b>Belum ada anggota</b>Folder muncul otomatis setelah anggota ditambahkan.</div>';
    if (k) fl = fl.filter(function (o) { return cocok(o.nama + ' ' + (o.regu || '')); }).slice(0, 8); var a = k ? c.isi.filter(function (r) { return cocok(r.j + ' ' + r.n + ' ' + (akar ? r.nm : '')); }) : c.isi, n = c.st.n || s.PER;
    if (!a.length && !fl.length) return '<div class="kartu kosong" style="margin-top:14px">' + ik('archive') + (k ? '<b>Tidak ada dokumen yang cocok</b>Coba kata lain dari judulnya.' : '<b>Belum ada dokumen</b>' + (s.bolehUnggah(c) ? 'Simpan SK, surat tugas, atau berkas lain di sini. Cukup isi judul dan pilih berkasnya.' : 'Dokumen muncul di sini setelah diunggah.')) + '</div>';
    return (fl.length ? '<div class="folder-g">' + fl.map(s.ubin).join('') + '</div>' : '') + (a.length ? '<div class="bk-g">' + a.slice(0, n).map(function (r) { return s.baris(r, akar); }).join('') + '</div>' : '') + (a.length > n ? '<div class="lagi-b"><button class="btn garis" data-a="lagi">' + ik('down') + 'Tampilkan ' + Math.min(s.PER, a.length - n) + ' lagi</button></div>' : '');
  },
  siap: function (c) { var s = this, i = $('[name=cr]', c.el); if (i) i.addEventListener('input', function () { c.st.cari = i.value; c.st.n = 0; $('#bk-isi', c.el).innerHTML = s.isi(c); }); ArsipDok.siapkan(); },
  aksi: {
    unggah: function () { ArsipDok.form(); }, unduh: function (b) { ArsipDok.unduh(b.dataset.id); }, hapus: function (b, c) { ArsipDok.hapus(c.d.rows.filter(function (r) { return r.id === b.dataset.id; })[0]); },
    lagi: function (b, c) { c.st.n = (c.st.n || Halaman.berkas.PER) + Halaman.berkas.PER; $('#bk-isi', c.el).innerHTML = Halaman.berkas.isi(c); }
  }
};
