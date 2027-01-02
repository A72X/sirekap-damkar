/* Service worker: aplikasi tetap terbuka tanpa sinyal. HANYA menyimpan berkas aplikasi,
   tidak pernah menyimpan balasan server. Naikkan VERSI setiap merilis perubahan. */
var VERSI = 'sirekap-3.33.0';
var TITIPAN = 'sirekap-titipan';          // foto dari menu Bagikan HP, dibaca js/foto-masuk.js
var INTI = ['./', 'index.html', 'css/app.css', 'js/tema.js', 'js/config.js', 'js/ikon.js', 'js/inti.js', 'js/antrean.js', 'js/qr.js', 'js/xlsx.js', 'js/peta.js', 'js/pdf.js', 'js/tata.js', 'js/tata-unduh.js', 'js/kunci.js', 'js/skp-plus.js', 'js/jaringan.js', 'js/app.js', 'js/tambahan.js', 'js/animasi.js', 'js/gerak.js', 'js/hidup.js', 'js/adegan.js', 'js/adegan-kerja.js', 'js/hidup-dua.js', 'js/kartu-medali.js', 'js/foto.js', 'js/foto-masuk.js', 'js/edit-foto.js', 'js/hiasan.js', 'js/dibaca.js', 'js/cari.js', 'js/kilas.js', 'js/gambar.js', 'js/kamera.js', 'js/mulai.js', 'js/halaman/laporan.js', 'js/halaman/galeri.js', 'js/halaman/skp.js', 'js/halaman/tugas.js', 'js/halaman/perintah.js', 'js/bagi-tanggal.js', 'js/bantuan.js', 'js/halaman/berkas.js', 'js/halaman/bersama.js', 'js/halaman/nomor.js', 'js/halaman/scan.js', 'js/penampil.js', 'js/halaman/banner.js', 'js/halaman/inti-lain.js', 'js/halaman/modul-admin.js', 'js/halaman/migrasi.js', 'js/halaman/modul-dokumen.js', 'js/halaman/studio.js', 'js/halaman/admin-ai.js', 'js/vendor/pdf-lib.min.js', 'fonts/poppins-400.woff', 'fonts/poppins-500.woff', 'fonts/poppins-700.woff', 'img/logo.png', 'img/ikon-tab.png', 'img/ikon-192.png', 'manifest.json'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return Promise.all(INTI.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI && x !== TITIPAN; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
/** Foto yang dibagikan ke SIREKAP dari Galeri atau WhatsApp (Android). Disimpan di HP dulu, lalu formulir laporannya dibuka. */
function terimaTitipan(req) {
  return req.formData().then(function (f) {
    var a = f.getAll('foto').filter(function (x) { return x && typeof x !== 'string' && x.size; }).slice(0, 40), t = Date.now(); if (!a.length) throw new Error('kosong');
    return caches.open(TITIPAN).then(function (c) { return Promise.all(a.map(function (x, i) { return c.put('titipan/' + t + '-' + i, new Response(x, { headers: { 'content-type': x.type || 'application/octet-stream', 'x-nama': encodeURIComponent(x.name || 'foto'), 'x-waktu': String(t) } })); })); });
  }).then(function () { return '1'; }, function () { return 'gagal'; }).then(function (h) { return Response.redirect('./#/input?titipan=' + h, 303); });
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method === 'POST' && u.origin === location.origin && /\/bagikan$/.test(u.pathname)) return e.respondWith(terimaTitipan(e.request)); if (e.request.method !== 'GET' || u.origin !== location.origin || /[?&](cek|laju|segar)=/.test(u.search)) return;          // periksa versi, uji kecepatan, dan muat ulang langsung ke situs
  var segar = function (c) { return fetch(e.request).then(function (r) { if (r.ok) c.put(u.pathname, r.clone()); return r; }); };
  e.respondWith(caches.open(VERSI).then(function (c) { return c.match(u.pathname).then(function (m) {
    if (e.request.mode === 'navigate' || /config\.js$/.test(u.pathname)) return segar(c).catch(function () { return m || c.match('index.html') || c.match('./'); });
    if (m && u.searchParams.get('v') && 'sirekap-' + u.searchParams.get('v') !== VERSI) return segar(c).catch(function () { return m; });          // halaman versi lain meminta berkasnya: jangan diberi berkas lama
    if (m) { if (!/\/vendor\//.test(u.pathname)) segar(c).catch(function () { }); return m; } return segar(c); }); }));
});
