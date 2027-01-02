/* Penyedia AI, Generator SKP, dan Bukti Dukung SKP, khusus Admin (v3.29). Berkas ini kecil dan dimuat semua orang;
   isinya (js/ai-setup.js, js/ai-limit.js, js/gen-saran.js, js/gen-dokumen.js, js/gen-skp.js, dan js/bukti*.js) baru diunduh saat Admin membukanya, jadi HP anggota tidak bertambah berat. */
function muatAdmin(n) { return muatSkrip('js/' + n + '.js?v=' + VERSI); }
function muatGen() { return Promise.all([muatAdmin('gen-saran'), muatAdmin('gen-dokumen'), muatAdmin('ai-limit')]).then(function () { return muatAdmin('gen-skp'); }); }

Halaman.ai = {
  admin: true, versi: '3.19.0', anak: 'pengaturan', judul: 'Penyedia AI', sub: 'Kunci API dan model untuk Generator SKP', tanpaSegar: true, muat: function () { return [['ai.list', {}], ['ai.katalog', {}]]; },
  render: function (c) { return Promise.all([muatAdmin('ai-setup'), Q('ai.list', {}, { baru: true }), Q('ai.katalog', {})]).then(function (r) { c.el.innerHTML = '<div id="ais"></div>'; AiSetup.pasang($('#ais', c.el), r[1], r[2]); }); }
};

/* Daftar SKP yang sudah dibuat. */
Halaman['gen-skp'] = {
  admin: true, versi: '3.21.0', judul: 'Generator SKP', sub: 'SKP harian, bulanan, triwulan, dan final untuk e-Kinerja', muat: function () { return [['gen.list', {}]]; },
  render: function (c) { return Promise.all([muatGen(), Q('gen.list', {}, { baru: true })]).then(function (r) { GenSkp.daftar(c, r[1]); }); },
  siap: function (c) { GenSkp.siapDaftar(c); },
  aksi: { baru: function () { GenSkp.data(); }, salin: function (b) { GenSkp.salinKe(b.dataset.id); }, hapus: function (b) { GenSkp.hapus(b.dataset.id); } }
};

/* Isi satu SKP. */
Halaman['gen-isi'] = {
  admin: true, versi: '3.21.0', anak: 'gen-skp', judul: 'Isi SKP', sub: 'Tersimpan otomatis', tanpaSegar: true,
  muat: function (q) { return q.id ? [['gen.list', {}], ['gen.contoh', {}]] : []; },
  render: function (c) { if (!c.q.id) { Router.ganti('gen-skp'); return Promise.resolve(); } return Promise.all([muatGen(), Q('gen.list', {}, { baru: true }), Q('gen.contoh', {}, { ttl: 36e5 })]).then(function (r) { return GenSkp.buka(c, r[1], r[2]); }); },
  siap: function (c) { if (window.GenSkp) GenSkp.siap(c); },
  pergi: function () { if (window.GenSkp) GenSkp.pergi(); },
  aksi: { x: function (b, c, e) { GenSkp.tekan(b.dataset.x, b, e); } }
};

/* Bukti Dukung SKP: daftar anggota untuk satu hari atau satu bulan, lalu pekerjaannya. Tanpa AI. */
function muatBukti() { return muatAdmin('bukti-isi').then(function () { return muatAdmin('bukti'); }); }
Halaman.bukti = {
  admin: true, versi: '3.29.0', judul: 'Bukti Dukung SKP', sub: 'Foto kegiatan menjadi PDF per RHK', tanpaSegar: true,
  render: function (c) { return muatBukti().then(function () { return BuktiSkp.daftar(c); }); },
  siap: function (c) { BuktiSkp.siapDaftar(c); },
  aksi: { x: function (b, c, e) { BuktiSkp.tekan(b.dataset.x, b, e); } }
};
Halaman['bukti-isi'] = {
  admin: true, versi: '3.29.0', anak: 'bukti', judul: 'Bukti Dukung SKP', sub: 'Tersimpan otomatis', tanpaSegar: true,
  render: function (c) { if (!c.q.u) { Router.ganti('bukti'); return Promise.resolve(); } return muatBukti().then(function () { return BuktiSkp.buka(c); }); },
  siap: function (c) { if (window.BuktiSkp) BuktiSkp.siap(c); },
  pergi: function () { if (window.BuktiSkp) BuktiSkp.pergi(); },
  aksi: { x: function (b, c, e) { BuktiSkp.tekan(b.dataset.x, b, e); } }
};
/* Beberapa anggota sekaligus (v3.32): foto masuk ke RHK menurut pekerjaan sebelumnya, PDF tersimpan ke folder masing-masing. */
Halaman['bukti-massal'] = {
  admin: true, versi: '3.32.0', anak: 'bukti', judul: 'Beberapa Anggota Sekaligus', sub: 'PDF bukti dukung ke folder masing-masing', tanpaSegar: true,
  render: function (c) { return muatBukti().then(function () { return muatAdmin('bukti-massal'); }).then(function () { return BuktiMassal.buka(c); }); },
  siap: function (c) { if (window.BuktiMassal) BuktiMassal.siap(c); },
  pergi: function () { if (window.BuktiMassal) BuktiMassal.pergi(); },
  aksi: { x: function (b) { BuktiMassal.tekan(b.dataset.x, b); } }
};
/* Papan Kelengkapan SKP (v3.32): siapa yang belum lengkap centang, foto, RHK, atau PDF-nya. */
Halaman.papan = {
  admin: true, versi: '3.32.0', judul: 'Papan Kelengkapan SKP', sub: 'Centang, foto, RHK, dan PDF tiap anggota', tanpaSegar: true,
  render: function (c) { return muatAdmin('papan').then(function () { return PapanSkp.gambar(c); }); },
  siap: function (c) { PapanSkp.siap(c); },
  aksi: { x: function (b, c) { PapanSkp.tekan(b.dataset.x, b, c); } }
};
