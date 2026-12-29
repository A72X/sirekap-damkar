/* Scan Dokumen dan alat PDF (v3.22). Untuk Admin, dan untuk anggota yang diizinkan Admin di Kelola Anggota (v3.23).
   Berkas ini kecil dan dimuat semua orang; isinya (js/scan*.js) baru diunduh saat menunya dibuka, dan alat yang berat
   baru diunduh saat alatnya dipakai. */
var Scan = {
  lokal: {},
  /** scn- = tersimpan di folder. skl- = hasil alat yang baru ada di perangkat ini. */
  milik: function (id) { return /^sc[nl]-/.test(id || ''); },
  data: function () { return Data.punya('scan.list', {}) || (Router.kini && Router.kini.id === 'scan' && Router.kini.d) || { folder: [], rows: [] }; },
  /** Milik anggota, hanya terisi di akun Admin (server v3.23). Tiap barisnya bertanda o = ID pemiliknya. */
  anggota: function () { return this.data().anggota || { orang: [], folder: [], rows: [] }; },
  orang: function (id) { return this.anggota().orang.filter(function (x) { return x.id === id; })[0]; },
  /** Milik sendiri (o kosong) atau milik satu anggota. */
  milikSiapa: function (o) { if (!o) return this.data(); var a = this.anggota(), p = function (x) { return x.o === o; }; return { folder: a.folder.filter(p), rows: a.rows.filter(p) }; },
  semua: function () { return this.data().rows.concat(this.anggota().rows); },
  folder: function (id) { if (!id) return 'Umum'; var f = this.data().folder.concat(this.anggota().folder).filter(function (x) { return x.id === id; })[0]; return f ? f.nama : 'Umum'; },
  /** "Surat Tugas", atau "Andi Pratama, Surat Tugas" untuk milik anggota. */
  letak: function (r) { var o = r.o && this.orang(r.o); return (o ? o.nama + ', ' : '') + this.folder(r.f); },
  dok: function (id) { if (this.lokal[id]) return this.lokal[id]; var r = this.semua().filter(function (x) { return x.id === id; })[0]; return r ? Object.assign({ k: this.letak(r) }, r) : null; },
  muat: function (a) { return a.reduce(function (p, n) { return p.then(function () { return muatAdmin(n); }); }, Promise.resolve()); }
};
Halaman.scan = {
  admin: true, izin: function () { return !!(Sesi.boot && Sesi.boot.scan); }, versi: '3.22.0', judul: 'Scan Dokumen', sub: 'Kamera, galeri, dan alat PDF', muat: function () { return [['scan.list', {}]]; },
  render: function (c) { return Promise.all([muatAdmin('scan'), Q('scan.list', {})]).then(function (r) { ScanHal.gambar(c, r[1]); }); },
  siap: function (c) { if (window.ScanHal) ScanHal.siap(c); },
  pergi: function () { LihatDok.tutup(true); if (window.ScanLayar) ScanLayar.lepas(); },
  fab: function (c) { return c && c.q && c.q.o ? { i: 'folder', l: 'Semua folder', ke: 'scan' } : { i: 'scan', l: 'Scan dengan kamera', a: 'kamera' }; },
  aksi: { x: function () { } }
};
['kamera', 'galeri', 'pdf', 'alat', 'lihat', 'unduh', 'lain', 'lagi', 'folder-baru', 'folder-ubah', 'folder-hapus', 'draf', 'draf-buang'].forEach(function (a) { Halaman.scan.aksi[a] = function (b, c) { ScanHal.tekan(a, b, c); }; });
