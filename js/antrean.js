/* ==========================================================================
   antrean.js — antrean kirim laporan. Laporan & foto disimpan dulu di HP
   (IndexedDB), lalu dikirim satu per satu. Sinyal putus = lanjut dari potongan
   terakhir, bukan mengulang. Tertutup pun aman: lanjut saat aplikasi dibuka.
   Laporan untuk folder tahun yang terkunci (v3.31) berstatus 'izin': tetap di HP,
   izinnya diminta sendiri ke Admin, dan terkirim sendiri setelah diizinkan.
   ========================================================================== */
var LAP = { per: 300 };                       // permintaan daftar bawaan (dipakai bersama semua halaman)
var Antrean = {
  isi: [], n: 0, jalan: false, POTONG: 240000, tunda: 0, _t: null,
  muat: function () { var s = this; return Kotak.semua('antrean').then(function (r) { s.isi = (r || []).sort(function (a, b) { return a.dibuat - b.dibuat; }); s.kabar(); }).catch(function () { s.isi = []; }); },
  milik: function () { var id = Sesi.id; return this.isi.filter(function (x) { return x.uid === id; }); },
  kabar: function () { var m = this.milik(); this.n = m.length; document.dispatchEvent(new CustomEvent('antrean')); },
  simpan: function (x) { return Kotak.simpan('antrean', x.cid, x).catch(function (e) { if (e && e.name === 'QuotaExceededError') roti('Memori HP penuh. Kosongkan ruang agar laporan aman.', 'err'); }); },
  tambah: function (x) { var s = this; x.uid = Sesi.id; x.dibuat = Date.now(); x.coba = 0; x.st = 'antri'; this.isi.push(x); x.foto.forEach(function (f) { Gambar.simpanLokal(f.id, f.kecil, f.data); }); return this.simpan(x).then(function () { s.kabar(); s.tunda = 0; s.proses(); }); },
  buang: function (cid) { this.isi = this.isi.filter(function (x) { return x.cid !== cid; }); this.kabar(); return Kotak.buang('antrean', cid).catch(function () { }); },
  sisaFoto: function () { return this.milik().reduce(function (n, x) { return n + x.foto.filter(function (f) { return f.st !== 'ok'; }).length; }, 0); },
  proses: function () {
    var s = this; clearTimeout(this._t); if (this.jalan || !API.token || !Sesi.id) return; var x = this.milik().filter(function (y) { return y.st !== 'tolak' && y.st !== 'izin'; })[0]; if (navigator.onLine === false) return; if (!x) return this.minta();
    this.jalan = true; this._satu(x).then(function () { s.jalan = false; s.tunda = 0; s.proses(); }, function (e) {
      s.jalan = false; x.galat = e.message; x.coba++;
      if (e.code === 'JARINGAN' || e.code === 'SERVER_BUSY' || e.code === 'SERVER' || e.code === 'SETUP') { x.st = 'antri'; x.foto.forEach(function (f) { if (f.st === 'unggah') f.st = 'gagal'; }); s.tunda = Math.min(120000, (s.tunda || 4000) * 1.8) + Math.random() * 3000; s._t = setTimeout(function () { s.proses(); }, s.tunda); if (x.coba === 4) x.lapor = true; }
      else if (e.code === 'AUTH_REQUIRED' || e.code === 'WAJIB_GANTI') x.st = 'antri';
      else if (e.code === 'TAHUN_KUNCI' && Sesi.versi('3.31.0')) { var f = e.fields || {}; x.st = 'izin'; x.coba--; x.th = f.tahun || String((x.isi || {}).tanggal || '').slice(0, 4); Kunci.catat(x.th, f.status, f.pesan, f.waktu); setTimeout(function () { s.proses(); }, 0); }
      else x.st = 'tolak'; s.simpan(x); s.kabar(); });
  },
  /* ---------- menunggu izin Admin. x.th = tahunnya, x.minta = waktu izinnya diminta (kosong = belum sampai ke server). */
  menanti: function (th) { return this.milik().filter(function (x) { return x.st === 'izin' && (!th || x.th === th); }); },
  /** Satu permintaan per tahun, menyebut semua laporan yang menunggu. Dipanggil setelah tidak ada lagi yang bisa dikirim. */
  minta: function () {
    var s = this, x = this.menanti().filter(function (y) { return !y.minta; })[0], a; if (!x || this.sibukMinta) return; this.sibukMinta = true; a = this.menanti(x.th);
    var t = a.map(function (y) { return y.judul + (y.isi && y.isi.tanggal ? ' (' + tgl(y.isi.tanggal) + ')' : ''); }).join(', ');
    T('tahun.minta', { tahun: x.th, kirim: 1, alasan: ('Mengirim ' + (a.length > 1 ? a.length + ' ' : '') + 'laporan: ' + t).slice(0, 190) }, { diam: true }).then(function (d) { a.forEach(function (y) { y.minta = Date.now(); s.simpan(y); }); Kunci.catat(x.th, 'MINTA', '', new Date().toISOString()); Kunci.pasang(d); return true; }, function (e) {
      if (e.code !== 'VALIDATION') return false; a.forEach(function (y) { y.st = 'antri'; s.simpan(y); }); Sesi.segarkan(true); return !x.ulangIzin && (x.ulangIzin = 1);          // baru saja dibuka Admin: langsung dikirim lagi, sekali
    }).then(function (y) { s.sibukMinta = false; s.kabar(); if (y) s.proses(); });
  },
  /** Ada kabar baru dari server: yang sudah diizinkan langsung dikirim. */
  cekIzin: function () { var s = this, a = this.menanti(), n = 0, h = ''; if (!a.length) return; a.forEach(function (x) { var k = Kunci.keadaan(x.th); h += x.cid + k.k + k.s + k.p; if (!k.k) { x.st = 'antri'; x.minta = 0; s.simpan(x); n++; } }); if (n || h !== this._hi) { this._hi = h; this.kabar(); } this.proses(); },
  mintaLagi: function (th) { this.menanti(th).forEach(function (x) { x.minta = 0; }); this.kabar(); this.proses(); },
  /** Laporannya ditarik dari antrean: permintaan izinnya ikut ditarik bila tidak ada lagi yang menunggu. */
  tarik: function (x) { var s = this, th = x.st === 'izin' ? x.th : '', d = x.minta; return this.buang(x.cid).then(function () { if (!th || !d || Kunci.keadaan(th).s !== 'MINTA') return; if (s.menanti(th).length) return s.mintaLagi(th); return T('tahun.minta', { tahun: th, kirim: 1, batal: 1 }, { diam: true }).then(function (a) { Kunci.catat(th, ''); Kunci.pasang(a); Sesi.segarkan(true); }, function () { }); }); },
  _satu: function (x) {
    var s = this, p; x.st = 'kirim'; s.kabar();
    if (x.idk && x.isi === null) p = Promise.resolve({ id: x.idk });
    else p = T('lap.simpan', Object.assign({ client_request_id: x.cid, jumlah_foto: x.foto.length, _rid: 'lap' + x.cid }, x.isi, x.idk ? { id: x.idk, foto_tambah: x.foto.length } : {}, x.foto.some(function (f) { return f.sidik; }) ? { sidik: x.foto.reduce(function (o, f) { if (f.sidik) o[f.id] = f.sidik; return o; }, {}) } : {}), { diam: true, sesudah: [['lap.list', LAP], ['auth.boot', {}]], batas: 60000 });
    return p.then(function (r) { x.idk = r.id; x.isi = null; return s.simpan(x); }).then(function () {
      if (x.lapor) { x.lapor = false; API.panggil('lap.gagal', { id: x.idk, jumlah: x.foto.filter(function (f) { return f.st !== 'ok'; }).length }, { diam: true, netral: true }).catch(function () { }); }
      return x.foto.reduce(function (pr, f, i) { return pr.then(function () { return f.st === 'ok' ? null : s._foto(x, f, i); }); }, Promise.resolve());
    }).then(function () { return s.buang(x.cid); }).then(function () { Data.setelahTulis(); Sesi.segarkan(true); if (x.foto.length && Layar.cid !== x.cid) roti('Laporan dan ' + x.foto.length + ' foto sudah tersimpan di Drive.', 'ok'); if (Router.kini && /^(daftar|beranda|pratinjau)$/.test(Router.kini.id)) Router.segarkanDiam(); });
  },
  _foto: function (x, f, i) {
    var s = this, d = f.data.split(',')[1], n = Math.ceil(d.length / this.POTONG), urutan = (x.mulaiUrut || 0) + i + 1; f.st = 'unggah'; f.p = f.p || 1; s.kabar();
    var mulai = n > 1 ? API.panggil('foto.cek', { id_foto: f.id, id_kegiatan: x.idk }, { diam: true, netral: true }) : Promise.resolve({ selesai: false, ada: [] });
    return mulai.then(function (c) {
      if (c.selesai) return true; var ada = {}; c.ada.forEach(function (k) { ada[k] = 1; });
      var kirim = function (putaran) {
        var k = 0; while (k < n && ada[k]) k++; if (k >= n) k = 0; if (putaran > n * 3 + 6) throw new GalatApi('SERVER', 'Foto belum bisa disimpan.');
        return API.panggil('foto.unggah', { id_kegiatan: x.idk, id_foto: f.id, urutan: urutan, ke: k, dari: n, data: d.substr(k * s.POTONG, s.POTONG), keterangan: f.ket || '', kecil: k === n - 1 || n === 1 ? f.kecil : '' }, { diam: true, netral: true, batas: 90000 }).then(function (r) { if (r.selesai) return true; ada = {}; r.ada.forEach(function (q) { ada[q] = 1; }); f.p = Math.round(Math.max(5, r.ada.length / n * 100)); s.kabar(); return kirim(putaran + 1); });
      }; return kirim(0);
    }).then(function () { f.st = 'ok'; f.p = 100; f.data = ''; s.kabar(); return s.simpan(x); }).then(function () { return n ? jeda(120 + Math.random() * 260) : null; });
  },
  ulangi: function (cid) { var s = this; this.isi.forEach(function (x) { if (!cid || x.cid === cid) { if (x.st === 'tolak') x.st = 'antri'; x.foto.forEach(function (f) { if (f.st === 'gagal') f.st = 'antri'; }); } }); this.tunda = 0; API.putus = false; s.kabar(); this.proses(); }
};
document.addEventListener('visibilitychange', function () { if (!document.hidden) { Antrean.proses(); Sesi.segarkan(); setTimeout(function () { Sinkron.cekOto(); }, 2500); } });
/* satu-satunya pemeriksaan berkala: tiap 60 detik saat aktif, 180 detik saat diam, tidak pernah saat tab tersembunyi */
var _gerak = Date.now(); ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, function () { _gerak = Date.now(); }, { passive: true }); });
(function detak() { setTimeout(function () { if (!document.hidden && API.token && navigator.onLine !== false) { Sesi.segarkan(true); Antrean.proses(); Sinkron.cekOto(); } detak(); }, Date.now() - _gerak > 120000 ? 180000 : 60000); })();
