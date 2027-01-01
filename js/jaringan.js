/* Kecepatan jaringan di kepala halaman (Laju) dan tombol Perbarui aplikasi (Versi). v3.29.0
   Laju menghitung dari data yang memang lewat (foto dan berkas). Contoh kecil hanya diambil bila belum ada data yang lewat. */
var Laju = {
  n: 0, u: 0, tg: 0, t: 0, ramai: 0, sibuk: false, BERKAS: 'js/vendor/tesseract/ind.traineddata.gz', CADANGAN: 'js/vendor/pdfjs.worker.min.js', CONTOH: 98304, SELA: 6e5,
  mati: function () { return navigator.onLine === false || API.putus || API.paksaPutus; },
  tingkat: function (v) { return this.mati() ? 'o' : !v ? 'x' : v >= 5 ? 'h' : v >= 1 ? 'k' : 'm'; },
  kata: { h: 'Cepat', k: 'Sedang', m: 'Lambat', x: 'Belum diukur', o: 'Offline' },
  angka: function (v) { return !v ? '–' : v >= 10 ? String(Math.round(v)) : Math.max(.1, Math.round(v * 10) / 10).toFixed(1).replace('.', ','); },
  batang: function (k, v) { var b = k === 'o' || k === 'x' ? 0 : k === 'm' ? 1 : k === 'k' ? 2 : v >= 15 ? 4 : 3; return '<svg viewBox="0 0 20 16" aria-hidden="true">' + [5, 8.5, 12, 15.5].map(function (h, i) { return '<rect x="' + i * 5.2 + '" y="' + (16 - h) + '" width="3.8" height="' + h + '" rx="1.2"' + (i < b ? ' class="a"' : '') + '/>'; }).join('') + (k === 'o' ? '<path d="M1 1l18 14"/>' : '') + '</svg>'; },
  isi: function () { var k = this.tingkat(this.n); return this.batang(k, this.n) + (k === 'o' ? '<b class="of">Offline</b>' : '<b>' + this.angka(this.n) + '</b><small>Mbps</small>'); },
  ket: function () { var k = this.tingkat(this.n); return 'Kecepatan jaringan: ' + (k === 'o' ? 'offline' : this.n ? this.angka(this.n) + ' Mbps, ' + this.kata[k].toLowerCase() : 'belum diukur'); },
  html: function () { return Sesi.boot ? '<button type="button" class="tbl-ik lj ' + this.tingkat(this.n) + '" data-g="laju" aria-haspopup="dialog" aria-label="' + this.ket() + '" title="Kecepatan jaringan">' + this.isi() + '</button>' : ''; },
  gambar: function () { var s = this, h = this.isi(), k = 'tbl-ik lj ' + this.tingkat(this.n); $$('.lj').forEach(function (e) { if (e._h === h && e.className === k) return; e._h = h; e.className = k; e.innerHTML = h; e.setAttribute('aria-label', s.ket()); }); },
  /** Satu hasil ukur. Data yang besar lebih dipercaya daripada yang kecil. */
  hasil: function (v, byte, arah) { if (!(v > 0) || !isFinite(v)) return; v = Math.min(300, Math.max(.05, v)); var w = Math.min(.75, .2 + byte / 8e5), a = arah ? 'u' : 'n'; this[a] = this[a] && Date.now() - this.t < this.SELA ? this[a] * (1 - w) + v * w : v; if (!arah) this.t = Date.now(); this.gambar(); },
  /** Dipanggil tiap permintaan ke server: t0 mulai, tH balasan mulai datang, t1 selesai (ms), srv lama kerja server. */
  catat: function (isi, n, t0, tH, t1, srv) {
    var foto = /^\{"action":"(foto\.|pdf\.|profil\.foto|studio\.|dok\.unduh|[a-z]+\.ambil)/.test(isi), b = n * (foto ? .76 : .17), d = tH - t0 - (srv || 0);          // teks JSON dikirim server dalam keadaan dimampatkan
    if (n < 2e4 && isi.length < 8e3) this.tg = this.tg ? this.tg * .7 + (tH - t0) * .3 : tH - t0;
    if (b > 4e4 && t1 - tH > 25) this.hasil(b * 8 / (t1 - tH) / 1000, b); if (isi.length > 15e4 && d > 120) this.hasil(isi.length * 8 / d / 1000, isi.length, 1);
  },
  /** Unduh sampai `maks` byte atau `batas` ms, lalu berhenti. Potongan pertama tidak dihitung karena baru mulai. */
  unduh: function (maks, batas, maju, cad) {
    var s = this, c = new AbortController(), mulai = 0, n = 0, t = 0, kali = cad ? .32 : 1, henti = setTimeout(function () { c.abort(); }, batas + 9000);
    return fetch((cad ? this.CADANGAN : this.BERKAS) + '?laju=' + Date.now(), { cache: 'no-store', signal: c.signal }).then(function (r) {
      if (!r.ok || !r.body || !r.body.getReader) throw new Error(String(r.status)); var b = r.body.getReader(), baca = function () { return b.read().then(function (x) { var k = performance.now(); if (x.done) return; if (!mulai) mulai = k; else { n += x.value.length * kali; t = k - mulai; } if (maju) maju(n, t); if (n >= maks || t >= batas) { b.cancel().catch(function () { }); return; } return baca(); }); }; return baca();
    }).then(function () { clearTimeout(henti); if (n < 15e3) throw new Error('kosong'); return { v: n * 8 / Math.max(t, 3) / 1000, n: n, t: t }; }).catch(function (e) { clearTimeout(henti); if (!cad && /^(403|404|kosong)$/.test(e.message)) return s.unduh(maks, batas, maju, 1); throw e; });
  },
  /** Ukuran otomatis: hemat kuota, hanya saat aplikasi dipakai dan belum ada data yang lewat. */
  cek: function (segera) {
    var s = this, kn = navigator.connection || {}; if (this.mati() || document.hidden || this.sibuk || !$('.lj') || (this.n && Date.now() - this.t < this.SELA) || (!segera && Date.now() - this.ramai > 9e4)) return; if (API.jalan > 0) { clearTimeout(this.ul); this.ul = setTimeout(function () { s.cek(segera); }, 3000); return; }
    if (kn.downlink > 0 && kn.downlink < 9) return this.hasil(kn.downlink, 2e5); if (kn.saveData) return kn.downlink ? this.hasil(kn.downlink, 2e5) : undefined;
    this.sibuk = true; this.unduh(this.CONTOH, 2500).then(function (h) { s.sibuk = false; s.hasil(Math.max(h.v, kn.downlink || 0), h.n); }, function () { s.sibuk = false; if (kn.downlink) s.hasil(kn.downlink, 2e5); });
  },
  lupa: function () { var s = this; this.n = this.u = this.t = 0; this.gambar(); setTimeout(function () { s.cek(true); }, 1500); },
  mulai: function () {
    var s = this, k = navigator.connection; this.ramai = Date.now(); ['pointerdown', 'keydown', 'touchmove', 'wheel'].forEach(function (e) { window.addEventListener(e, function () { s.ramai = Date.now(); }, { passive: true }); });
    setTimeout(function () { s.cek(true); }, 4500); setInterval(function () { s.cek(); }, 6e4); document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(function () { s.cek(true); }, 2500); });
    window.addEventListener('online', function () { s.lupa(); }); window.addEventListener('offline', function () { s.gambar(); }); if (k && k.addEventListener) { var jn = k.type; k.addEventListener('change', function () { if (k.type !== jn) { jn = k.type; s.lupa(); } }); }
  },
  /* ------------------------------------------------------------ pop up dan uji teliti */
  badan: function (u) {
    u = u || {}; var v = u.n || this.n, k = this.tingkat(v), up = u.u || this.u, kirim = up || v, tg = u.tg || this.tg, dtk = kirim ? Math.max(1, Math.round(1.6 * 8 / kirim + (tg || 1500) / 1000)) : 0;
    return '<div class="lj-l ' + k + '"><div class="lj-b">' + this.batang(k, v) + '<b role="status">' + (k === 'o' ? 'Offline' : this.angka(v) + ' <small>Mbps</small>') + '</b><span>' + (u.jalan || this.kata[k]) + '</span></div><div class="lj-p"><i style="width:' + Math.round(100 * (u.p || 0)) + '%"></i></div><div class="data-k"><div><small>Unduh</small><b>' + this.angka(v) + ' Mbps</b></div><div><small>Unggah</small><b>' + (up ? this.angka(up) + ' Mbps' : '–') + '</b></div><div><small>Waktu tunggu server</small><b>' + (tg ? this.angka(tg / 1000) + ' detik' : '–') + '</b></div></div><p class="ket">'
      + (k === 'o' ? 'HP sedang tidak tersambung. Laporan baru tetap bisa dibuat dan dikirim sendiri setelah sinyal kembali.' : !v ? 'Belum ada data yang lewat untuk dihitung. Tekan Uji lebih teliti.' : (k === 'h' ? 'Jaringan lancar.' : k === 'k' ? 'Cukup untuk bekerja. Foto banyak perlu menunggu sebentar.' : 'Jaringan lambat. Pindah ke tempat yang sinyalnya lebih baik sebelum mengirim banyak foto.') + ' Satu laporan dengan 4 foto terkirim kira-kira ' + dtk + ' detik.') + '</p></div>';
  },
  buka: function () {
    var s = this; lembar({ judul: 'Kecepatan jaringan', isi: this.badan(), siap: function (l) { s.l = l; }, saatTutup: function () { s.l = null; }, tombol: [{ t: 'Uji lebih teliti', i: 'limit', k: 'utama-b', fn: function (l, b) { if (s.mati()) { roti('Sedang offline. Sambungkan dulu ke internet.', 'err'); return false; } b.classList.add('sibuk'); s.uji().then(function () { b.classList.remove('sibuk'); }); return false; } }] });
    $('.lj-l', this.l.el).insertAdjacentHTML('afterend', '<p class="ket" style="margin-top:10px">Uji teliti memakai sekitar 1 sampai 3 MB kuota.</p>');
  },
  tulis: function (u) { if (!this.l) return; var e = $('.lj-l', this.l.el); if (e) e.outerHTML = this.badan(u); },
  uji: function () {
    var s = this, u = { jalan: 'Menguji unduh…', p: .02 }, tt = 0, tn = 0, putaran = 0, cepat = 0, MB = 2.6e6, BT = 4000; this.sibuk = true; this.tulis(u);
    var dl = function () { var n0 = tn, t0 = tt, w = 0; return s.unduh(MB - tn, BT - tt, function (n, t) { tn = n0 + n; tt = t0 + t; if (performance.now() - w < 120 || tt < 60) return; w = performance.now(); u.n = tn * 8 / tt / 1000; u.p = .6 * Math.min(1, Math.max(tn / MB, tt / BT)); s.tulis(u); }).then(function (h) { tn = n0 + h.n; tt = t0 + h.t; cepat = Math.max(cepat, h.v); if (++putaran < 3 && tn < MB * .9 && tt < BT * .8) return dl(); }); };
    return dl().then(function () { u.n = tn * 8 / Math.max(tt, 3) / 1000; s.t = 0; s.hasil(u.n, 3e6); }, function () { }).then(function () {
      if (DEMO) return; u.jalan = 'Menguji unggah…'; u.p = .65; s.tulis(u); var kirim = function (n) { var t = performance.now(); return API._kirim(JSON.stringify({ action: 'publik.logo', payload: {}, isi: n ? new Array(n + 1).join('x') : '' }), 25000).then(function (r) { return { t: performance.now() - t, s: (r && r.ms) || 0 }; }); };
      return kirim(0).then(function (a) { return kirim(0).then(function (b) { var d = Math.min(a.t - a.s, b.t - b.s); u.tg = Math.min(a.t, b.t); s.tg = u.tg; u.p = .8; s.tulis(u); return kirim(35e4).then(function (c) { u.u = 35e4 * 8 / Math.max(c.t - c.s - d, 20) / 1000; s.u = Math.min(300, u.u); }); }); }).catch(function () { });
    }).then(function () { s.sibuk = false; u.jalan = ''; u.p = 1; s.tulis(u); s.gambar(); });
  }
};
Umum.laju = function () { Laju.buka(); };

/* ------------------------------------------------------------ Perbarui aplikasi */
var Versi = {
  baru: '', t: 0, sibuk: false, nanti: 0, SELA: 18e5,
  lebih: function (a, b) { a = String(a).split('.'); b = String(b).split('.'); for (var i = 0; i < 3; i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d > 0; } return false; },
  /** Membaca nomor versi yang terpasang di situs. Tidak menyentuh data dan tidak perlu masuk. */
  cek: function () { var s = this; if (DEMO) return Promise.resolve(''); this.t = Date.now(); return fetch('sw.js?cek=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP'); return r.text(); }).then(function (x) { var m = /VERSI = 'sirekap-(\d+\.\d+\.\d+)'/.exec(x); if (!m) throw new Error('versi'); var ada = s.lebih(m[1], VERSI); s.baru = ada ? m[1] : ''; s.gambar(); return s.baru; }); },
  ket: function () { return this.baru ? 'Versi ' + this.baru + ' sudah ada. Yang dipakai sekarang ' + VERSI : 'Versi ' + VERSI + '. Tekan untuk memeriksa versi baru'; },
  gambar: function () {
    var s = this, b = this.baru; document.documentElement.classList.toggle('ada-versi', !!b); $$('[data-versi-ket]').forEach(function (e) { e.textContent = s.ket(); }); $$('.vb-t span').forEach(function (e) { e.textContent = b ? 'Perbarui ke versi ' + b : 'Perbarui aplikasi'; });
    var e = $('.vb'); if (!b || this.sibuk || Date.now() < this.nanti || !Sesi.boot) { if (e) e.remove(); return; } if (e) return; e = document.createElement('div'); e.className = 'vb'; e.setAttribute('role', 'status'); e.innerHTML = ik('perbarui') + '<span><b>Versi baru sudah ada</b><small>Draf, laporan yang belum terkirim, dan login tetap aman.</small></span><button type="button" class="btn kecil hijau" data-g="perbarui-app">Perbarui</button><button type="button" class="tbl-ik" data-g="versi-nanti" aria-label="Nanti saja">' + ik('close') + '</button>'; document.body.appendChild(e);
  },
  /** Ditekan: ada versi baru langsung dipasang, tidak ada tetap bisa memuat ulang berkas aplikasinya. */
  tekan: function (b) {
    var s = this; if (this.sibuk || Layar.kunci) return; if (navigator.onLine === false) return roti('Sedang offline. Sambungkan dulu ke internet.', 'err'); if (this.baru) return this.pasang(); if (DEMO) return roti('Ini demo, versinya selalu ' + VERSI + '.', 'ok'); if (b) b.classList.add('sibuk');
    this.cek().then(function (v) { if (b) b.classList.remove('sibuk'); if (v) return s.pasang(); tanya('Aplikasi sudah versi terbaru', 'Versi yang dipakai ' + VERSI + '. Kalau tampilannya terasa aneh atau ada menu yang tidak muncul, muat ulang berkas aplikasinya. Draf, laporan yang belum terkirim, dan login tidak hilang.', 'Muat ulang').then(function (y) { if (y) s.pasang(true); }); }, function () { if (b) b.classList.remove('sibuk'); roti('Belum bisa memeriksa versi. Periksa sinyal, lalu coba lagi.', 'err'); });
  },
  pasang: function (ulang) {
    var s = this, p = 4, jam, maju = function (x) { p = Math.max(p, x); Layar.isi({ persen: p, judul: 'Memperbarui aplikasi', ket: 'Jangan ditutup dulu. Draf, laporan yang belum terkirim, dan login tetap aman.' }); }, mulai = Date.now(); this.sibuk = true; this.gambar(); Layar.buka({ persen: p, judul: 'Memperbarui aplikasi', ket: 'Menunggu data yang sedang dikirim selesai.' });
    var tunggu = function () { return new Promise(function (ok) { (function u() { if (API.jalan < 1 || Date.now() - mulai > 20000) return ok(); setTimeout(u, 250); })(); }); };
    return tunggu().then(function () { maju(10); jam = setInterval(function () { maju(Math.min(92, p + (92 - p) * .05)); }, 300); return ulang ? s.segarkan(maju) : s.pekerja().then(function (ok) { return ok ? 0 : s.segarkan(maju); }); }).then(function () { clearInterval(jam); maju(100); simpanL('versi_dari', VERSI); location.reload(); }, function () {
      clearInterval(jam); s.sibuk = false; Layar.isi({ jenis: 'jeda', persen: p, judul: 'Belum berhasil diperbarui', ket: 'Sinyal terputus saat mengunduh. Aplikasi yang sekarang tetap bisa dipakai.', tombol: [{ t: 'Coba lagi', i: 'sync', k: 'putih', fn: function () { s.pasang(ulang); } }, { t: 'Nanti', k: 'tembus', fn: function () { s.nanti = Date.now() + 36e5; Layar.tutup(); } }] });
    });
  },
  /** Service worker versi baru mengunduh semua berkasnya. Selesai bila ia sudah aktif. */
  pekerja: function () {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false); var s = this; return navigator.serviceWorker.getRegistration().then(function (r) {
      if (!r) return false; return r.update().then(function () { var w = r.installing || r.waiting; if (!w) return s.punya(); return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('lama')); }, 9e4), c = function () { if (w.state === 'activated') { clearTimeout(t); ok(true); } else if (w.state === 'redundant') { clearTimeout(t); no(new Error('gagal')); } }; w.addEventListener('statechange', c); c(); }); });
    });
  },
  /** Service worker barunya sudah terpasang lebih dulu di latar: berkasnya tinggal dipakai. */
  punya: function () { var v = this.baru; return window.caches && v ? caches.has('sirekap-' + v) : Promise.resolve(false); },
  /** Mengunduh ulang semua berkas aplikasi yang tersimpan di HP. Yang gagal memakai berkas lama. */
  segarkan: function (maju) {
    if (!window.caches) return fetch('index.html?segar=' + Date.now(), { cache: 'reload' }).then(function () { }); var nama = 'sirekap-' + VERSI; return caches.open(nama).then(function (c) { return c.keys().then(function (k) {
      var i = 0, n = k.length, gagal = 0, satu = function () { if (i >= n) return Promise.resolve(); var q = k[i++], u = new URL(q.url); return fetch(u.pathname + '?segar=' + Date.now(), { cache: 'reload' }).then(function (r) { if (r.ok) return c.put(u.pathname, r); if (r.status === 404) return c.delete(q); gagal++; }, function () { gagal++; }).then(function () { maju(10 + 85 * i / n); return satu(); }); };
      return Promise.all([satu(), satu(), satu(), satu(), satu(), satu()]).then(function () { if (n && gagal > n / 2) throw new Error('putus'); });
    }); });
  },
  mulai: function () {
    var s = this, d = bacaL('versi_dari', ''), dulu; if (d) { simpanL('versi_dari', null); setTimeout(function () { roti(d !== VERSI ? 'Aplikasi sudah diperbarui ke versi ' + VERSI + '.' : 'Berkas aplikasi sudah dimuat ulang.', 'ok'); }, 900); } if (DEMO) return; var diam = function () { s.cek().catch(function () { }); };
    setTimeout(diam, 9000); setInterval(function () { if (!document.hidden && navigator.onLine !== false) diam(); }, this.SELA); document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - s.t > 6e5) diam(); });
    if ('serviceWorker' in navigator) { dulu = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', function () { if (dulu && !s.sibuk) diam(); dulu = true; }); }
  }
};
Umum['perbarui-app'] = function (b) { Versi.tekan(b.closest('.vb') ? null : b); };
Umum['versi-nanti'] = function () { Versi.nanti = Date.now() + 108e5; Versi.gambar(); roti('Bisa diperbarui kapan saja dari Menu atau Akun Saya.'); };
