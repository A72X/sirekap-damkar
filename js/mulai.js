/* Titik mulai. Sesi & data tersimpan digambar dulu, server menyusul di latar. */
(function () {
  var ada = Sesi.mulai(); Jaringan.gambar(); if (Logo.d) Logo.pasang();
  Antrean.muat().then(function () { if (ada) { Antrean.proses(); Skp.muatTunda(); } });
  Router.mulai(); if (ada && Sesi.boot) Sesi.segarkan(true); setTimeout(function () { Sinkron.cekOto(); }, 8000);
  if (!DEMO && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(function () { });
})();
