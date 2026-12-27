/* Service worker: aplikasi tetap terbuka tanpa sinyal. HANYA menyimpan berkas aplikasi,
   tidak pernah menyimpan balasan server. Naikkan VERSI setiap merilis perubahan. */
var VERSI = 'sirekap-3.15.0';
var INTI = ['./', 'index.html', 'css/app.css', 'js/tema.js', 'js/config.js', 'js/ikon.js', 'js/inti.js', 'js/antrean.js', 'js/qr.js', 'js/xlsx.js', 'js/peta.js', 'js/pdf.js', 'js/app.js', 'js/tambahan.js', 'js/animasi.js', 'js/foto.js', 'js/edit-foto.js', 'js/mulai.js', 'js/halaman/laporan.js', 'js/halaman/galeri.js', 'js/halaman/skp.js', 'js/halaman/berkas.js', 'js/penampil.js', 'js/halaman/banner.js', 'js/halaman/inti-lain.js', 'js/halaman/modul-admin.js', 'js/halaman/migrasi.js', 'js/halaman/modul-dokumen.js', 'js/halaman/studio.js', 'js/vendor/pdf-lib.min.js', 'fonts/poppins-400.woff', 'fonts/poppins-500.woff', 'fonts/poppins-700.woff', 'img/ikon-192.png', 'manifest.json'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return Promise.all(INTI.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var segar = function (c) { return fetch(e.request).then(function (r) { if (r.ok) c.put(u.pathname, r.clone()); return r; }); };
  e.respondWith(caches.open(VERSI).then(function (c) { return c.match(u.pathname).then(function (m) {
    if (e.request.mode === 'navigate' || /config\.js$/.test(u.pathname)) return segar(c).catch(function () { return m || c.match('index.html') || c.match('./'); });
    if (m) { segar(c).catch(function () { }); return m; } return segar(c); }); }));
});
