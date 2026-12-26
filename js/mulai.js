/* Titik mulai. Sesi & data tersimpan digambar dulu, server menyusul di latar. */
(function () {
  var ada = Sesi.mulai(); Jaringan.gambar();
  Antrean.muat().then(function () { if (ada) Antrean.proses(); });
  Router.mulai(); if (ada) Sesi.segarkan(true);
  if (!DEMO && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(function () { });
})();
