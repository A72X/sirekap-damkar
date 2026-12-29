/* Penyedia AI dan Generator SKP, khusus Admin (v3.21). Berkas ini kecil dan dimuat semua orang;
   isinya (js/ai-setup.js, js/ai-limit.js, js/gen-saran.js, js/gen-dokumen.js, dan js/gen-skp.js) baru diunduh saat Admin membukanya, jadi HP anggota tidak bertambah berat. */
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
