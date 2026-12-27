/* ==========================================================================
   kamera.js — kamera beruntun untuk Input Laporan: jepret beberapa foto
   tanpa menutup kamera. (v3.17)
   Dimuat saat tombolnya pertama kali ditekan. Setiap jepretan langsung masuk
   ke formulir dan ikut disimpan sebagai draf, jadi tidak hilang walau
   aplikasinya tertutup. Hanya memakai gambar, tidak pernah merekam suara.
   ========================================================================== */
'use strict';
var Kamera = {
  bisa: function () { return !!(window.isSecureContext !== false && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); },
  GALAT: {
    NotAllowedError: ['Izin kamera belum diberikan', 'Izinkan kamera untuk situs ini di pengaturan browser, lalu tekan Coba lagi.'], NotFoundError: ['Kamera tidak ditemukan', 'Perangkat ini tidak punya kamera yang bisa dipakai.'],
    NotReadableError: ['Kamera sedang dipakai', 'Tutup aplikasi lain yang memakai kamera, lalu tekan Coba lagi.'], tidak: ['Kamera belum bisa dibuka di sini', 'Browser ini belum mendukung kamera beruntun.']
  },
  /** o: {sisa: berapa foto lagi yang muat, tambah(File) -> Promise isi fotonya, buang(isi), selesai()} */
  buka: function (o) {
    if ($('.kmr')) return; var s = this, el = document.createElement('div'), arus = null, arah = bacaL('kmr_arah', 'environment'), isi = [], antre = Promise.resolve(), no = 0, sibuk = false, senter = false, sebelum = document.activeElement;
    el.className = 'kmr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kamera beruntun'); el.tabIndex = -1;
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-k="selesai" aria-label="Tutup kamera">' + ik('close') + '</button><p role="status">Membuka kamera…</p><button type="button" class="tbl-ik" data-k="senter" aria-label="Senter" aria-pressed="false" hidden>' + ik('senter') + '</button><button type="button" class="tbl-ik" data-k="ganti" aria-label="Ganti kamera depan atau belakang" hidden>' + ik('ganti_kamera') + '</button></header>'
      + '<div class="kmr-m"><video playsinline muted autoplay></video><i class="kmr-k" aria-hidden="true"></i><div class="kmr-g" hidden></div></div>'
      + '<footer><div class="kmr-f" aria-label="Foto yang sudah diambil"></div><div class="kmr-b"><span></span><button type="button" class="kmr-j" data-k="jepret" aria-label="Ambil foto" disabled></button><button type="button" class="btn hijau" data-k="selesai">' + ik('check') + 'Selesai</button></div></footer><input type="file" accept="image/*" capture="environment" class="sr" tabindex="-1" aria-hidden="true">';
    var v = $('video', el), pesan = $('header p', el), jepretB = $('.kmr-j', el), film = $('.kmr-f', el), lain = $('input', el), penuh = function () { return isi.length >= o.sisa; };
    v.muted = true; document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('ada-lembar'); el.focus({ preventScroll: true });

    var tulis = function () { pesan.textContent = penuh() ? 'Sudah penuh, ' + isi.length + ' foto diambil' : isi.length ? isi.length + ' foto diambil' : 'Ketuk tombol bulat untuk memotret'; jepretB.disabled = !arus || penuh(); $$('.btn.hijau', el)[0].lastChild.textContent = isi.length ? 'Selesai (' + isi.length + ')' : 'Selesai'; };
    var gambarFilm = function () { film.innerHTML = isi.map(function (f) { return '<figure><img alt="" src="' + f.url + '"><button type="button" data-k="buang" data-n="' + f.no + '" aria-label="Hapus foto ini">' + ik('close') + '</button></figure>'; }).join(''); film.scrollLeft = film.scrollWidth; };
    var henti = function () { if (arus) arus.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); arus = null; v.srcObject = null; senter = false; };
    var gagal = function (e) {
      var g = s.GALAT[e && e.name] || s.GALAT[e && e.name === 'SecurityError' ? 'NotAllowedError' : 'tidak'], w = $('.kmr-g', el); henti(); tulis(); pesan.textContent = isi.length ? isi.length + ' foto diambil' : 'Kamera'; w.hidden = false;
      w.innerHTML = ik('camera') + '<b>' + g[0] + '</b><p>' + g[1] + ' Anda tetap bisa memotret satu per satu dengan kamera bawaan.</p><div class="baris"><button type="button" class="btn putih" data-k="ulang">' + ik('refresh') + 'Coba lagi</button><button type="button" class="btn langit" data-k="bawaan">' + ik('camera') + 'Kamera bawaan</button></div>';
    };
    /** Setiap pembukaan punya nomor: jawaban kamera yang terlambat (sudah ditutup atau sudah berganti) langsung dimatikan. */
    var mulai = function () {
      var n = ++no; henti(); $('.kmr-g', el).hidden = true; jepretB.disabled = true; if (!s.bisa()) return gagal(); pesan.textContent = 'Membuka kamera…';
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: arah }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(function (a) {
        if (n !== no || !el.isConnected) return a.getTracks().forEach(function (t) { t.stop(); }); arus = a; var t = a.getVideoTracks()[0], b = {}; v.srcObject = a; v.classList.toggle('depan', arah === 'user'); var p = v.play(); if (p && p.catch) p.catch(function () { });
        t.onended = function () { if (arus === a && !document.hidden) gagal({ name: 'NotReadableError' }); }; try { b = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { } var st = $('[data-k=senter]', el); st.hidden = !b.torch; st.setAttribute('aria-pressed', 'false'); tulis();
        if (navigator.mediaDevices.enumerateDevices) navigator.mediaDevices.enumerateDevices().then(function (d) { $('[data-k=ganti]', el).hidden = d.filter(function (x) { return x.kind === 'videoinput'; }).length < 2; }, function () { });
      }, function (e) { if (n !== no || !el.isConnected) return; if (e && e.name === 'OverconstrainedError' && arah !== 'environment') { arah = 'environment'; return mulai(); } gagal(e); });
    };
    /** Foto masuk formulir satu per satu, sesuai urutan jepretan. Yang dihapus sebelum gilirannya tidak ikut diolah. */
    var masuk = function (bl, url) { var f = { no: uid('k'), url: url }; isi.push(f); gambarFilm(); tulis(); antre = antre.then(function () { return f.buang ? null : o.tambah(new File([bl], 'Kamera ' + (isi.indexOf(f) + 1) + '.jpg', { type: bl.type || 'image/jpeg' })); }).then(function (h) { f.isi = h; if (f.buang && h) o.buang(h); }, function () { }); };
    var jepret = function () {
      if (sibuk || !arus || penuh() || !v.videoWidth) return; sibuk = true; var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); var k = $('.kmr-k', el); k.classList.remove('nyala'); void k.offsetWidth; k.classList.add('nyala'); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { }
      var kc = document.createElement('canvas'), z = 160 / Math.min(c.width, c.height); kc.width = Math.round(c.width * z); kc.height = Math.round(c.height * z); kc.getContext('2d').drawImage(c, 0, 0, kc.width, kc.height); var url = kc.toDataURL('image/jpeg', .7);
      c.toBlob(function (bl) { sibuk = false; c.width = c.height = 0; if (bl) masuk(bl, url); else roti('Foto gagal diambil. Coba sekali lagi.', 'err'); }, 'image/jpeg', .92);
    };
    var buang = function (n) { var f = isi.filter(function (x) { return x.no === n; })[0]; if (!f) return; f.buang = 1; isi.splice(isi.indexOf(f), 1); if (f.isi) o.buang(f.isi); gambarFilm(); tulis(); };
    var tutup = function () { if (!el.isConnected) return; no++; henti(); el.remove(); document.removeEventListener('keydown', tek, true); document.removeEventListener('visibilitychange', tampak); window.removeEventListener('pindah', tutup); if (!$('.lembar')) { document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); } if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); if (o.selesai) o.selesai(isi.length); };
    var tampak = function () { if (document.hidden) { no++; henti(); } else if (!arus && $('.kmr-g', el).hidden) mulai(); };                    // iPhone mematikan kamera saat aplikasi disembunyikan
    var tek = function (e) { if (e.key === 'Escape') { e.stopPropagation(); tutup(); } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('button,input')) { e.preventDefault(); jepret(); } else if (e.key === 'Tab') { var a = $$('button', el).filter(function (b) { return !b.disabled && b.offsetParent; }), i = a.indexOf(document.activeElement); if (a.length && (i < 0 || i === (e.shiftKey ? 0 : a.length - 1))) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } } };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k; if (k === 'jepret') jepret(); else if (k === 'selesai') tutup(); else if (k === 'buang') buang(b.dataset.n); else if (k === 'ulang') mulai(); else if (k === 'bawaan') lain.click();
      else if (k === 'ganti') { arah = arah === 'user' ? 'environment' : 'user'; simpanL('kmr_arah', arah === 'user' ? 'user' : null); mulai(); }
      else if (k === 'senter' && arus) { senter = !senter; arus.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: senter }] }).then(function () { b.setAttribute('aria-pressed', senter); }, function () { senter = false; b.setAttribute('aria-pressed', 'false'); roti('Senter tidak bisa dinyalakan di HP ini.', 'err'); }); }
    });
    lain.addEventListener('change', function () { var f = lain.files[0]; lain.value = ''; if (!f || penuh()) return; masuk(f, URL.createObjectURL(f)); });
    document.addEventListener('keydown', tek, true); document.addEventListener('visibilitychange', tampak); window.addEventListener('pindah', tutup); mulai();
  }
};
