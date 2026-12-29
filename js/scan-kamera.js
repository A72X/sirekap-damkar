/* ==========================================================================
   scan-kamera.js — kamera menu Scan Dokumen: garis tepi kertas mengikuti
   kertasnya, bisa memotret sendiri saat kertasnya diam. (v3.22)
   Memakai pemeriksaan izin dan pesan galat yang sama dengan kamera.js.
   ========================================================================== */
'use strict';
var ScanKamera = {
  /** o: {tambah(blob, q) -> dipanggil tiap jepretan, selesai(jumlah), maks: berapa halaman lagi yang muat} */
  buka: function (o) {
    if ($('.kmr')) return; var el = document.createElement('div'), arus = null, no = 0, n = 0, sibuk = false, senter = false, sebelum = document.activeElement, oto = !!bacaL('scn_oto', 0), Q = null, luput = 0, diam = 0, akhir = null, jam = 0, terakhir = null;
    el.className = 'kmr sck'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kamera scan'); el.tabIndex = -1;
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-k="selesai" aria-label="Tutup kamera">' + ik('close') + '</button><p role="status">Membuka kamera…</p><button type="button" class="tbl-ik" data-k="senter" aria-label="Senter" aria-pressed="false" hidden>' + ik('senter') + '</button></header>'
      + '<div class="kmr-m"><video playsinline muted autoplay></video><svg class="sck-t" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><polygon/></svg><i class="kmr-k" aria-hidden="true"></i><div class="kmr-g" hidden></div></div>'
      + '<footer><div class="kmr-b"><button type="button" class="sck-o" data-k="oto" aria-pressed="false">' + ik('auto') + '<span>Otomatis</span></button><button type="button" class="kmr-j" data-k="jepret" aria-label="Ambil halaman" disabled></button><button type="button" class="sck-s" data-k="selesai"><span class="sck-f"></span><b>Selesai</b></button></div></footer><input type="file" accept="image/*" capture="environment" class="sr" tabindex="-1" aria-hidden="true">';
    var v = $('video', el), pesan = $('header p', el), J = $('.kmr-j', el), svg = $('.sck-t', el), pg = $('polygon', svg), lain = $('input', el), penuh = function () { return n >= o.maks; };
    v.muted = true; document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('ada-lembar'); el.focus({ preventScroll: true });
    var tulis = function (t) { pesan.textContent = t || (penuh() ? 'Sudah penuh, ' + n + ' halaman' : !arus ? 'Kamera' : Q ? oto ? 'Kertas ketemu. Tahan sebentar…' : 'Kertas ketemu. Ketuk tombol bulat' : 'Arahkan ke kertas di alas yang berbeda warna'); J.disabled = !arus || penuh(); $('.sck-s b', el).textContent = n ? 'Selesai (' + n + ')' : 'Selesai'; $('.sck-o', el).setAttribute('aria-pressed', oto); };
    var gambarTepi = function () { svg.setAttribute('viewBox', '0 0 ' + (v.videoWidth || 1) + ' ' + (v.videoHeight || 1)); pg.setAttribute('points', Q ? Q.map(function (p) { return (p[0] * v.videoWidth).toFixed(1) + ',' + (p[1] * v.videoHeight).toFixed(1); }).join(' ') : ''); svg.classList.toggle('mantap', diam > 2); };
    /** Tepi dicari 6 sampai 8 kali sedetik. HP yang lambat otomatis diberi jeda lebih panjang. */
    var intai = function () {
      clearTimeout(jam); if (!arus || !el.isConnected) return; if (sibuk || !v.videoWidth || penuh()) { jam = setTimeout(intai, 200); return; } var t0 = performance.now(), h = null; try { h = ScanOlah.cari(v); } catch (e) { }
      if (h) { var g = Q ? Math.max.apply(0, h.q.map(function (p, i) { return Math.hypot(p[0] - Q[i][0], p[1] - Q[i][1]); })) : 1; diam = g < .014 ? diam + 1 : 0; Q = Q && g < .09 ? Q.map(function (p, i) { return [p[0] + (h.q[i][0] - p[0]) * .55, p[1] + (h.q[i][1] - p[1]) * .55]; }) : h.q; luput = 0; } else if (++luput > 3) { Q = null; diam = 0; akhir = null; }
      if (akhir && Q && Math.max.apply(0, Q.map(function (p, i) { return Math.hypot(p[0] - akhir[i][0], p[1] - akhir[i][1]); })) > .16) akhir = null;          // kertas sudah diganti atau dibalik: boleh memotret lagi
      gambarTepi(); tulis(akhir && oto ? 'Halaman ' + n + ' tersimpan. Ganti kertasnya' : ''); if (oto && Q && diam >= 6 && !akhir && ScanOlah.luas(Q) > .18) jepret(); jam = setTimeout(intai, Math.max(110, Math.min(600, (performance.now() - t0) * 2.2)));
    };
    var henti = function () { clearTimeout(jam); if (arus) arus.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); arus = null; v.srcObject = null; senter = false; Q = null; diam = 0; gambarTepi(); };
    var gagal = function (e) { var G = Kamera.GALAT, g = G[e && e.name] || G[e && e.name === 'SecurityError' ? 'NotAllowedError' : 'tidak'], w = $('.kmr-g', el); henti(); tulis(); w.hidden = false; w.innerHTML = ik('camera') + '<b>' + g[0] + '</b><p>' + g[1] + ' Anda tetap bisa memotret dengan kamera bawaan.</p><div class="baris"><button type="button" class="btn putih" data-k="ulang">' + ik('refresh') + 'Coba lagi</button><button type="button" class="btn langit" data-k="bawaan">' + ik('camera') + 'Kamera bawaan</button></div>'; };
    var mulai = function () {
      var u = ++no; henti(); $('.kmr-g', el).hidden = true; J.disabled = true; if (!Kamera.bisa()) return gagal(); pesan.textContent = 'Membuka kamera…';
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } } }).then(function (a) {
        if (u !== no || !el.isConnected) return a.getTracks().forEach(function (t) { t.stop(); }); arus = a; var t = a.getVideoTracks()[0], b = {}, p; v.srcObject = a; p = v.play(); if (p && p.catch) p.catch(function () { }); t.onended = function () { if (arus === a && !document.hidden) gagal({ name: 'NotReadableError' }); };
        try { b = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { } $('[data-k=senter]', el).hidden = !b.torch; if ((b.focusMode || []).indexOf('continuous') > -1) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () { }); tulis(); intai();
      }, function (e) { if (u === no && el.isConnected) gagal(e); });
    };
    var masuk = function (bl, q) { n++; if (terakhir) URL.revokeObjectURL(terakhir); terakhir = URL.createObjectURL(bl); $('.sck-f', el).innerHTML = '<img alt="" src="' + terakhir + '">'; tulis(); o.tambah(bl, q); };
    var jepret = function () {
      if (sibuk || !arus || penuh() || !v.videoWidth) return; sibuk = true; var c = ScanOlah.kanvas(v.videoWidth, v.videoHeight), q = Q; c.getContext('2d').drawImage(v, 0, 0); akhir = q; var k = $('.kmr-k', el); k.classList.remove('nyala'); void k.offsetWidth; k.classList.add('nyala'); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { }
      setTimeout(function () { var h = null; try { h = ScanOlah.cari(c, true); } catch (e) { } c.toBlob(function (bl) { sibuk = false; c.width = c.height = 0; if (bl) masuk(bl, h ? h.q : q); else roti('Gambar gagal diambil. Coba sekali lagi.', 'err'); }, 'image/jpeg', .93); }, 30);
    };
    var tutup = function () { if (!el.isConnected) return; no++; henti(); el.remove(); if (terakhir) URL.revokeObjectURL(terakhir); document.removeEventListener('keydown', tek, true); document.removeEventListener('visibilitychange', tampak); window.removeEventListener('pindah', tutup); if (!$('.lembar')) { document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); } if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); if (o.selesai) o.selesai(n); };
    var tampak = function () { if (document.hidden) { no++; henti(); } else if (!arus && $('.kmr-g', el).hidden) mulai(); };
    var tek = function (e) { if (e.key === 'Escape') { e.stopPropagation(); tutup(); } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('button,input')) { e.preventDefault(); jepret(); } else if (e.key === 'Tab') { var a = $$('button', el).filter(function (b) { return !b.disabled && b.offsetParent; }), i = a.indexOf(document.activeElement); if (a.length && (i < 0 || i === (e.shiftKey ? 0 : a.length - 1))) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } } };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k; if (k === 'jepret') jepret(); else if (k === 'selesai') tutup(); else if (k === 'ulang') mulai(); else if (k === 'bawaan') lain.click(); else if (k === 'oto') { oto = !oto; simpanL('scn_oto', oto ? 1 : null); diam = 0; tulis(); }
      else if (k === 'senter' && arus) { senter = !senter; arus.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: senter }] }).then(function () { b.setAttribute('aria-pressed', senter); }, function () { senter = false; b.setAttribute('aria-pressed', 'false'); roti('Senter tidak bisa dinyalakan di HP ini.', 'err'); }); }
    });
    lain.addEventListener('change', function () { var f = lain.files[0]; lain.value = ''; if (f && !penuh()) masuk(f, null); }); document.addEventListener('keydown', tek, true); document.addEventListener('visibilitychange', tampak); window.addEventListener('pindah', tutup); tulis(); mulai();
  }
};
