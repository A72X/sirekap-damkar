/* Scan Dokumen dan alat PDF, khusus Admin (v3.22). Berkas ini kecil dan dimuat semua orang; isinya (js/scan*.js)
   baru diunduh saat Admin membuka menunya, dan alat yang berat baru diunduh saat alatnya dipakai. */
var Scan = {
  VERSI_: '3.22.0', lokal: {},
  /** scn- = tersimpan di folder. skl- = hasil alat yang baru ada di perangkat ini. */
  milik: function (id) { return /^sc[nl]-/.test(id || ''); },
  data: function () { return Data.punya('scan.list', {}) || (Router.kini && Router.kini.id === 'scan' && Router.kini.d) || { folder: [], rows: [] }; },
  folder: function (id) { if (!id) return 'Umum'; var f = this.data().folder.filter(function (x) { return x.id === id; })[0]; return f ? f.nama : 'Umum'; },
  dok: function (id) { if (this.lokal[id]) return this.lokal[id]; var r = this.data().rows.filter(function (x) { return x.id === id; })[0]; return r ? Object.assign({ k: this.folder(r.f) }, r) : null; },
  muat: function (a) { return a.reduce(function (p, n) { return p.then(function () { return muatAdmin(n); }); }, Promise.resolve()); }
};
Halaman.scan = {
  admin: true, versi: '3.22.0', judul: 'Scan Dokumen', sub: 'Kamera, galeri, dan alat PDF', muat: function () { return [['scan.list', {}]]; },
  render: function (c) { return Promise.all([muatAdmin('scan'), Q('scan.list', {})]).then(function (r) { ScanHal.gambar(c, r[1]); }); },
  siap: function (c) { if (window.ScanHal) ScanHal.siap(c); },
  pergi: function () { LihatDok.tutup(true); if (window.ScanLayar) ScanLayar.lepas(); },
  fab: function () { return { i: 'scan', l: 'Scan dengan kamera', a: 'kamera' }; },
  aksi: { x: function () { } }
};
['kamera', 'galeri', 'pdf', 'alat', 'lihat', 'unduh', 'lain', 'lagi', 'folder-baru', 'folder-ubah', 'folder-hapus', 'draf', 'draf-buang'].forEach(function (a) { Halaman.scan.aksi[a] = function (b, c) { ScanHal.tekan(a, b, c); }; });
