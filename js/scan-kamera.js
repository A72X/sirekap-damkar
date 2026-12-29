/* ==========================================================================
   scan-kamera.js — kamera menu Scan Dokumen. (v3.22, langsung lurus v3.23)
   Bidang berwarna mengikuti kertasnya. Setelah dipotret, kertasnya langsung
   terpotong, diluruskan, dan dibersihkan di depan mata, lalu masuk ke kotak
   kecil di kanan bawah. Memakai pesan izin dan galat yang sama dengan kamera.js.
   Fotonya diambil dengan sensor penuh kamera HP (biasanya 12 MP) dan disimpan apa
   adanya. Bila HP tidak bisa, dipakai gambar paling tajam dari kameranya.
   ========================================================================== */
'use strict';
var ScanKamera = {
  /** Pencari tepi dikerjakan di latar bila bisa, supaya gambar kameranya tidak tersendat. Bila tidak bisa, dikerjakan di tempat. */
  mata: function () {
    var w = null, tunggu = null, jam = 0, lepas = function () { clearTimeout(jam); if (w) w.terminate(); w = null; }, balas = function (h) { var t = tunggu; tunggu = null; clearTimeout(jam); if (t) t(h); };
    try { w = new Worker('js/scan-olah.js'); w.onmessage = function (e) { balas(e.data); }; w.onerror = function (e) { if (e.preventDefault) e.preventDefault(); lepas(); balas(null); }; } catch (e) { w = null; }
    return { lepas: lepas, cari: function (v) {
      if (!w) return new Promise(function (ok) { var h = null; try { h = ScanOlah.cari(v); } catch (e) { } ok(h); });
      return new Promise(function (ok) { var c = ScanOlah.kecilkan(v, 256), d = ScanOlah._titik(c); c.width = c.height = 0; tunggu = ok; jam = setTimeout(function () { lepas(); balas(null); }, 4000); w.postMessage({ w: d.width, h: d.height, b: d.data.buffer }, [d.data.buffer]); });
    } };
  },
  /** Tukang foto untuk satu kamera: ambil() memberi foto asli dari sensor penuh, atau null bila HP ini tidak bisa. */
  sensor: function (t) {
    var ic = null, at = null, macet = 0; try { ic = window.ImageCapture && ImageCapture.prototype.takePhoto ? new ImageCapture(t) : null; } catch (e) { }
    if (ic && ic.getPhotoCapabilities) try { ic.getPhotoCapabilities().then(function (c) { var w = c.imageWidth && c.imageWidth.max, h = c.imageHeight && c.imageHeight.max, z = Math.min(1, 4096 / Math.max(w, h)); if (w > 0 && h > 0) at = { imageWidth: Math.round(w * z), imageHeight: Math.round(h * z) }; }).catch(function () { }); } catch (e) { }
    var minta = function (o) { return new Promise(function (ok) { var j = setTimeout(function () { macet++; ok(null); }, 5000), beres = function (b) { clearTimeout(j); ok(b && b.size > 5e3 ? b : null); }; try { (o ? ic.takePhoto(o) : ic.takePhoto()).then(beres, function () { beres(null); }); } catch (e) { beres(null); } }); };
    return { bisa: function () { return !!ic && macet < 2; }, ambil: function () { if (!this.bisa()) return Promise.resolve(null); var m = macet; return minta(at).then(function (b) { return b || !at || macet > m ? b : minta(null); }); } };
  },
  /** Seberapa tajam sebuah gambar: rata-rata lompatan terang antar titik, dilihat pada ukuran yang sama. */
  ketajaman: function (s) {
    var c = ScanOlah.kecilkan(s, 640), w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, x, y, i, n = 0, v; for (y = 2; y < h - 2; y += 2) for (x = 2; x < w - 2; x++) { i = (y * w + x) * 4 + 1; v = Math.abs(2 * d[i] - d[i - 8] - d[i + 8]); if (v > 12) n += v; } c.width = c.height = 0; return n / (w * h);
  },
  /** Berapa kali foto harus diputar ke kanan supaya searah dengan layar. Sebagian HP memberi foto yang masih rebah. */
  arah: function (foto, layar) {
    var N = 24, abu = function (s, p) { var a = ScanOlah.lebar(s), b = ScanOlah.tinggi(s), k = ScanOlah.kecilkan(s, 192), c = ScanOlah.kanvas(N, N), g = c.getContext('2d', { willReadFrequently: true }), z = Math.min(1, p / (a / b)), t = Math.min(1, a / b / p), o = [], r = 0, i, d; g.drawImage(k, k.width * (1 - z) / 2, k.height * (1 - t) / 2, k.width * z, k.height * t, 0, 0, N, N); d = g.getImageData(0, 0, N, N).data; for (i = 0; i < N * N; i++) { o[i] = d[i * 4] + d[i * 4 + 1] * 2 + d[i * 4 + 2]; r += o[i]; } r /= N * N; k.width = c.width = 0; return o.map(function (v) { return v - r; }); };
    var p = ScanOlah.lebar(layar) / ScanOlah.tinggi(layar), L = abu(layar, p), tegak = abu(foto, p), rebah = abu(foto, 1 / p), nilai = [0, 1, 2, 3].map(function (r) { var F = r % 2 ? rebah : tegak, ab = 0, aa = 1, bb = 1; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var u = r === 0 ? y * N + x : r === 1 ? (N - 1 - x) * N + y : r === 2 ? (N - 1 - y) * N + N - 1 - x : x * N + N - 1 - y, a = F[u], b = L[y * N + x]; ab += a * b; aa += a * a; bb += b * b; } return ab / Math.sqrt(aa * bb); }), t = nilai.indexOf(Math.max.apply(0, nilai)); return nilai[t] > .5 && nilai[t] > nilai[0] + .15 ? t : 0;
  },
  /** Sudut di gambar kamera dipindahkan ke foto. Foto biasanya melihat lebih luas ke atas dan ke bawah (atau ke samping) daripada videonya. */
  pindah: function (q, vw, vh, w, h) { var s = Math.min(w / vw, h / vh), a = vw * s / w, b = vh * s / h; return q && q.map(function (p) { return [(1 - a) / 2 + p[0] * a, (1 - b) / 2 + p[1] * b]; }); },
  /** o: {tambah(blob, q) -> dipanggil tiap halaman, selesai(jumlah), maks: berapa halaman lagi yang muat, saring(): warna halaman, folder: {nama(), pilih(selesai)}, galeri(files)} */
  buka: function (o) {
    if ($('.kmr')) return; var el = document.createElement('div'), arus = null, no = 0, n = 0, sibuk = false, senter = false, sebelum = document.activeElement, oto = !!bacaL('scn_oto', 0), dua = !!bacaL('scn_dua', 0), Q = null, D = null, sensor = null, luput = 0, beda = 0, diam = 0, akhir = null, jam = 0, rangka = 0, wkt = 0, kata = '', jamKata = 0, mata = this.mata();
    el.className = 'kmr sck'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kamera scan'); el.tabIndex = -1;
    el.innerHTML = '<header><button type="button" class="tbl-ik" data-k="selesai" aria-label="Tutup kamera">' + ik('close') + '</button>' + (o.folder ? '<button type="button" class="sck-d" data-k="folder">' + ik('folder') + '<span></span>' + ik('down') + '</button>' : '<i class="isi-penuh"></i>') + '<button type="button" class="tbl-ik" data-k="senter" aria-label="Senter" aria-pressed="false" hidden>' + ik('senter') + '</button></header>'
      + '<div class="kmr-m"><video playsinline muted autoplay></video><svg class="sck-t" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><polygon/><path/></svg><i class="kmr-k" aria-hidden="true"></i><div class="kmr-g" hidden></div><p class="sck-i" role="status">Membuka kamera…</p></div>'
      + '<footer><div class="sck-p" role="group" aria-label="Jumlah halaman dalam satu foto"><button type="button" data-k="satu">1 halaman</button><button type="button" data-k="dua">2 halaman</button></div><div class="kmr-b"><span class="sck-l"><button type="button" class="sck-o" data-k="galeri">' + ik('galeri') + '<span>Galeri</span></button><button type="button" class="sck-o" data-k="oto" aria-pressed="false">' + ik('auto') + '<span>Otomatis</span></button></span><button type="button" class="kmr-j" data-k="jepret" aria-label="Ambil halaman" disabled></button><button type="button" class="sck-s" data-k="selesai"><span class="sck-f"></span><b>Selesai</b></button></div></footer><input type="file" accept="image/*" capture="environment" class="sr" tabindex="-1" aria-hidden="true">';
    var v = $('video', el), pesan = $('.sck-i', el), J = $('.kmr-j', el), svg = $('.sck-t', el), pg = $('polygon', svg), pt = $('path', svg), lain = $('input', el), penuh = function () { return n >= o.maks; };
    v.muted = true; v.addEventListener('loadedmetadata', function () { tulis(); }); document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('ada-lembar'); el.focus({ preventScroll: true });
    var tulis = function () {
      var t = kata || (penuh() ? 'Sudah penuh, ' + n + ' halaman' : !arus ? 'Kamera' : akhir && oto ? 'Halaman ' + n + ' tersimpan. Ganti kertasnya' : Q ? oto ? 'Kertas ketemu. Tahan sebentar…' : 'Kertas ketemu. Ketuk tombol bulat' : 'Mencari kertas…'); if (pesan.textContent !== t) pesan.textContent = t; pesan.hidden = !arus && !$('.kmr-g', el).hidden;
      J.disabled = !arus || !v.videoWidth || penuh(); $('.sck-s b', el).textContent = n ? 'Selesai (' + n + ')' : 'Selesai'; $('[data-k=oto]', el).setAttribute('aria-pressed', oto); $('[data-k=satu]', el).setAttribute('aria-pressed', !dua); $('[data-k=dua]', el).setAttribute('aria-pressed', dua); if (o.folder) { var f = $('.sck-d span', el); if (f.textContent !== o.folder.nama()) f.textContent = o.folder.nama(); $('.sck-d', el).setAttribute('aria-label', 'Folder tujuan: ' + o.folder.nama()); }
    }, kabar = function (t, ms) { kata = t; clearTimeout(jamKata); jamKata = setTimeout(function () { kata = ''; if (el.isConnected) tulis(); }, ms || 2600); tulis(); };
    /** Bidangnya digeser sedikit demi sedikit di tiap gambar layar, jadi mengikuti kertas dengan mulus walau tepinya hanya dihitung beberapa kali sedetik. */
    var lukis = function (t) {
      rangka = requestAnimationFrame(lukis); var w = v.videoWidth, h = v.videoHeight, k = 1 - Math.exp(-Math.min(100, t - (wkt || t)) / 75); wkt = t; svg.classList.toggle('ada', !!Q && !!arus); svg.classList.toggle('mantap', diam > 2); if (!w || !Q) return; var g = 0; if (!D) { D = Q.map(function (p) { return p.slice(); }); g = 1; }
      D.forEach(function (p, i) { var x = Q[i][0] - p[0], y = Q[i][1] - p[1]; g = Math.max(g, Math.abs(x), Math.abs(y)); p[0] += x * k; p[1] += y * k; }); if (g < .0002 && svg.dua === dua) return; svg.dua = dua;
      var s = function (p) { return (p[0] * w).toFixed(1) + ',' + (p[1] * h).toFixed(1); }, B = dua ? ScanOlah.belah(D, w, h) : null; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); pg.setAttribute('points', D.map(s).join(' ')); pt.setAttribute('d', B ? 'M' + s(B[1][0]) + 'L' + s(B[0][2]) : '');
    };
    /** Tepi dicari 6 sampai 8 kali sedetik. HP yang lambat otomatis diberi jeda lebih panjang. */
    var intai = function () {
      clearTimeout(jam); if (!arus || !el.isConnected) return; if (sibuk || !v.videoWidth || penuh() || $('.lembar')) { jam = setTimeout(intai, 200); return; } var t0 = performance.now(), u = no;
      mata.cari(v).then(function (h) {
        if (u !== no || !arus || !el.isConnected) return; if (h) { var g = Q ? Math.max.apply(0, h.q.map(function (p, i) { return Math.hypot(p[0] - Q[i][0], p[1] - Q[i][1]); })) : 1, lompat = Q && g > .09; luput = 0; if (lompat && !beda) beda = 1; else { diam = g < .014 ? diam + 1 : 0; beda = 0; Q = Q && !lompat ? Q.map(function (p, i) { return [p[0] + (h.q[i][0] - p[0]) * .6, p[1] + (h.q[i][1] - p[1]) * .6]; }) : h.q; } } else if (++luput > 3) { Q = D = null; diam = beda = 0; akhir = null; }          // satu kali lompat jauh belum dipercaya, dua kali baru diikuti
        if (akhir && Q && Math.max.apply(0, Q.map(function (p, i) { return Math.hypot(p[0] - akhir[i][0], p[1] - akhir[i][1]); })) > .16) akhir = null;          // kertas sudah diganti atau dibalik: boleh memotret lagi
        tulis(); if (oto && Q && diam >= 6 && !akhir && ScanOlah.luas(Q) > .18) jepret(); jam = setTimeout(intai, Math.max(70, Math.min(600, (performance.now() - t0) * 1.6)));
      });
    };
    var henti = function () { clearTimeout(jam); cancelAnimationFrame(rangka); if (arus) arus.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); arus = sensor = null; v.srcObject = null; senter = false; Q = D = null; diam = 0; svg.classList.remove('ada'); };
    var gagal = function (e) { var G = Kamera.GALAT, g = G[e && e.name] || G[e && e.name === 'SecurityError' ? 'NotAllowedError' : 'tidak'], w = $('.kmr-g', el); henti(); w.hidden = false; tulis(); w.innerHTML = ik('camera') + '<b>' + g[0] + '</b><p>' + g[1] + ' Anda tetap bisa memotret dengan kamera bawaan.</p><div class="baris"><button type="button" class="btn putih" data-k="ulang">' + ik('refresh') + 'Coba lagi</button><button type="button" class="btn langit" data-k="bawaan">' + ik('camera') + 'Kamera bawaan</button></div>'; };
    var mulai = function () {
      var u = ++no; henti(); $('.kmr-g', el).hidden = true; tulis(); J.disabled = true; if (!Kamera.bisa()) return gagal(); pesan.textContent = 'Membuka kamera…';
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: window.ImageCapture ? 2560 : 4096 }, height: { ideal: window.ImageCapture ? 1920 : 3072 } } }).then(function (a) {
        if (u !== no || !el.isConnected) return a.getTracks().forEach(function (t) { t.stop(); }); arus = a; var t = a.getVideoTracks()[0], b = {}, p; v.srcObject = a; p = v.play(); if (p && p.catch) p.catch(function () { }); t.onended = function () { if (arus === a && !document.hidden) gagal({ name: 'NotReadableError' }); };
        try { b = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { } $('[data-k=senter]', el).hidden = !b.torch; if ((b.focusMode || []).indexOf('continuous') > -1) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () { }); sensor = ScanKamera.sensor(t); tulis(); wkt = 0; rangka = requestAnimationFrame(lukis); intai();
      }, function (e) { if (u === no && el.isConnected) gagal(e); });
    };
    /** Hasilnya terangkat dari kertasnya, melurus di tengah layar, lalu mengecil ke kotak di kanan bawah. a: [{c: kanvas hasil, q: sudut di foto}] */
    var terbang = function (a, vw, vh) {
      var f = $('.sck-f', el), mendarat = function () { if (!el.isConnected) return; var c = a[a.length - 1].c; f.innerHTML = ''; c.removeAttribute('style'); c.className = ''; f.appendChild(c); f.classList.remove('denyut'); void f.offsetWidth; f.classList.add('denyut'); a.slice(0, -1).forEach(function (x) { x.c.remove(); }); }; if (Gerak.hemat()) return mendarat();
      var m = $('.kmr-m', el).getBoundingClientRect(), s = Math.min(m.width / vw, m.height / vh), ox = m.left + (m.width - vw * s) / 2, oy = m.top + (m.height - vh * s) / 2, F = f.getBoundingClientRect(), W = m.width * .84, H = m.height * .8, jr = 12, tidur = a.length > 1 && a[0].c.width < a[0].c.height, lb = a.length > 1 && tidur ? (W - jr) / 2 : W, tg = a.length > 1 && !tidur ? (H - jr) / 2 : H, t0 = 0;
      a.forEach(function (x, i) {
        var c = x.c, z = Math.min(lb / c.width, tg / c.height), w = c.width * z, h = c.height * z, cx = m.left + m.width / 2 + (a.length > 1 && tidur ? (i ? 1 : -1) * (w + jr) / 2 : 0), cy = m.top + m.height / 2 + (a.length > 1 && !tidur ? (i ? 1 : -1) * (h + jr) / 2 : 0);
        var kt = function (l, t, w, h) { return [[l, t], [l + w, t], [l + w, t + h], [l, t + h]]; }; x.A = x.q ? x.q.map(function (p) { return [ox + p[0] * vw * s, oy + p[1] * vh * s]; }) : kt(ox, oy, vw * s, vh * s); x.B = kt(cx - w / 2, cy - h / 2, w, h); var k = Math.min(F.width / w, F.height / h); x.C = kt(F.left + (F.width - w * k) / 2, F.top + (F.height - h * k) / 2, w * k, h * k); c.className = 'sck-h'; el.appendChild(c);
      });
      var pasang = function (x, P, Z, t) { t = t * t * (3 - 2 * t); var M = ScanOlah._peta(P.map(function (p, i) { return [p[0] + (Z[i][0] - p[0]) * t, p[1] + (Z[i][1] - p[1]) * t]; })), w = x.c.width, h = x.c.height; x.c.style.transform = 'matrix3d(' + [M[0] / w, M[3] / w, 0, M[6] / w, M[1] / h, M[4] / h, 0, M[7] / h, 0, 0, 1, 0, M[2], M[5], 0, 1].map(function (u) { return Math.abs(u) < 1e-9 ? 0 : u.toFixed(9); }).join() + ')'; };
      var jalan = function (t) { if (!el.isConnected) return; t0 = t0 || t; var d = t - t0; if (d > 1240) return mendarat(); a.forEach(function (x) { if (d < 320) pasang(x, x.A, x.B, d / 320); else pasang(x, x.B, x.C, Math.max(0, Math.min(1, (d - 960) / 280))); }); requestAnimationFrame(jalan); }; a.forEach(function (x) { pasang(x, x.A, x.B, 0); }); requestAnimationFrame(jalan);
    };
    /** s: kanvas foto utuh. Mengembalikan kanvas hasil yang kecil untuk dilihat. */
    var contoh = function (s, q) { try { return ScanOlah.jadikan(s, { q: q || ScanOlah.PENUH(), r: 0, f: o.saring ? o.saring() : 'cerah', t: 0 }, 1100); } catch (e) { return null; } };
    var masuk = function (bl, q, a, vw, vh, pw, ph) { var k = q && dua && n + 2 <= o.maks ? ScanOlah.belah(q, pw || vw, ph || vh) : [q]; n += k.length; k.forEach(function (x) { o.tambah(bl, x); }); a = a.filter(function (x) { return x.c; }); if (a.length) terbang(a, vw, vh); if (!q) kabar('Tepi kertas tidak ketemu. Fotonya disimpan utuh.', 3200); else kabar(k.length > 1 ? 'Dua halaman masuk' : 'Halaman ' + n + ' masuk', 1500); };
    var pecah = function (q, w, t) { return q && dua && n + 2 <= o.maks ? ScanOlah.belah(q, w, t) : [q]; }, cari = function (s) { try { var h = ScanOlah.cari(s, true); return h && h.q; } catch (e) { return null; } }, jadiBlob = function (c, m) { return new Promise(function (ok) { c.toBlob(function (b) { c.width = c.height = 0; ok(b); }, 'image/jpeg', m); }); };
    /** Gambar dari video: tiga kali ambil dalam sekejap, dipakai yang paling tajam (tangan jarang diam sepenuhnya). */
    var bidik = function (c, kali) { var B = c, z = 0, ulang = function (i) { if (i >= kali || !arus || !v.videoWidth) return Promise.resolve(B); return new Promise(function (ok) { setTimeout(ok, 70); }).then(function () { if (!arus || !v.videoWidth || v.videoWidth !== c.width && B === c) return B; var d = ScanOlah.kanvas(v.videoWidth, v.videoHeight), k; d.getContext('2d').drawImage(v, 0, 0); k = ScanKamera.ketajaman(d); if (k > z * 1.06) { B.width = B.height = 0; B = d; z = k; } else d.width = d.height = 0; return ulang(i + 1); }); }; if (kali > 1) z = ScanKamera.ketajaman(c); return ulang(1); };
    var jepret = function () {
      if (sibuk || !arus || penuh() || !v.videoWidth || $('.lembar')) return; sibuk = true; var c = ScanOlah.kanvas(v.videoWidth, v.videoHeight), q = Q, w = c.width, t = c.height, S = sensor, foto = S && S.bisa(); c.getContext('2d').drawImage(v, 0, 0); akhir = q; var k = $('.kmr-k', el); k.classList.remove('nyala'); void k.offsetWidth; k.classList.add('nyala'); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { }
      if (foto) kabar('Memotret, tahan sebentar…', 7000); J.classList.toggle('sibuk', !!foto);
      var selesai = function (bl, h, a, pw, ph) { sibuk = false; J.classList.remove('sibuk'); kata = ''; if (!el.isConnected) return; if (bl) masuk(bl, h, a, w, t, pw, ph); else { tulis(); roti('Gambar gagal diambil. Coba sekali lagi.', 'err'); } };
      /* Cadangan: gambar dari videonya sendiri, disimpan tanpa dikecilkan. */
      var video = function () { return bidik(c, foto ? 1 : 3).then(function (c) { var h = cari(c) || q, a = pecah(h, w, t).map(function (x) { return { c: contoh(c, x), q: x }; }); return jadiBlob(c, 1).then(function (bl) { selesai(bl, h, a); }); }); };
      /* Foto sensor penuh. Berkas aslinya disimpan apa adanya, kecuali bila rebah dan harus ditegakkan dulu. */
      var penuhi = function (bl) {
        return Gambar.bitmap(bl).then(function (b) {
          var pw = ScanOlah.lebar(b), ph = ScanOlah.tinggi(b), r, s = b; if (Math.max(pw, ph) < Math.max(w, t) || ScanKamera.ketajaman(b) < ScanKamera.ketajaman(c) * .4) { if (b.close) b.close(); return video(); }          // fotonya lebih kecil atau kabur: gambar dari video lebih baik
          r = ScanKamera.arah(b, c); if (r) { s = ScanOlah.putar(ScanOlah.kecilkan(b, 4096), r); pw = s.width; ph = s.height; if (b.close) b.close(); b = {}; } c.width = c.height = 0;
          var h = cari(s) || ScanKamera.pindah(q, w, t, pw, ph), a = pecah(h, pw, ph).map(function (x) { return { c: contoh(s, x) }; }), z = pecah(q || h, w, t); a.forEach(function (x, i) { x.q = z[i]; });          // z: letaknya di layar, untuk awal gerakannya
          if (b.close) b.close(); return (r ? jadiBlob(s, .98) : Promise.resolve(bl)).then(function (bl) { selesai(bl, h, a, pw, ph); });
        }, video);
      };
      new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { return foto ? S.ambil() : null; }).then(function (bl) { if (!el.isConnected) { sibuk = false; return null; } return bl ? penuhi(bl) : video(); }).catch(function () { selesai(null); });
    };
    /** Foto dari kamera bawaan HP (dipakai saat kamera di dalam aplikasi tidak diizinkan). */
    var bawaan = function (f) { Gambar.bitmap(f).then(function (b) { var c = ScanOlah.kecilkan(b, 2400), h, w = c.width, t = c.height, a; if (b.close) b.close(); h = cari(c); a = pecah(h, w, t).map(function (x) { return { c: contoh(c, x), q: x }; }); c.width = c.height = 0; if (el.isConnected) masuk(f, h, a, w, t); }, function () { roti('Fotonya tidak bisa dibuka.', 'err'); }); };
    var tutup = function () { if (!el.isConnected) return; no++; henti(); mata.lepas(); clearTimeout(jamKata); el.remove(); document.removeEventListener('keydown', tek, true); document.removeEventListener('visibilitychange', tampak); window.removeEventListener('pindah', tutup); if (!$('.lembar')) { document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); } if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); if (o.selesai) o.selesai(n); };
    var tampak = function () { if (document.hidden) { no++; henti(); } else if (!arus && $('.kmr-g', el).hidden) mulai(); };
    var tek = function (e) { if ($('.lembar')) return; if (e.key === 'Escape') { e.stopPropagation(); tutup(); } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('button,input')) { e.preventDefault(); jepret(); } else if (e.key === 'Tab') { var a = $$('button', el).filter(function (b) { return !b.disabled && b.offsetParent; }), i = a.indexOf(document.activeElement); if (a.length && (i < 0 || i === (e.shiftKey ? 0 : a.length - 1))) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); } } };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k; if (k === 'jepret') jepret(); else if (k === 'selesai') tutup(); else if (k === 'ulang') mulai(); else if (k === 'bawaan') lain.click(); else if (k === 'oto') { oto = !oto; simpanL('scn_oto', oto ? 1 : null); diam = 0; kabar(oto ? 'Otomatis: memotret sendiri saat kertasnya diam' : 'Otomatis dimatikan. Ketuk tombol bulat', 2400); }
      else if (k === 'satu' || k === 'dua') { dua = k === 'dua'; simpanL('scn_dua', dua ? 1 : null); kabar(dua ? 'Buku terbuka dibelah jadi dua halaman' : 'Satu foto jadi satu halaman', 2200); }
      else if (k === 'folder') o.folder.pilih(tulis);
      else if (k === 'galeri') ScanAmbil.perangkat(TERIMA_FOTO, true).then(function (f) { if (!f.length || !el.isConnected) return; n += f.length; f.forEach(function (x) { o.tambah(x, null); }); tutup(); });
      else if (k === 'senter' && arus) { senter = !senter; arus.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: senter }] }).then(function () { b.setAttribute('aria-pressed', senter); }, function () { senter = false; b.setAttribute('aria-pressed', 'false'); roti('Senter tidak bisa dinyalakan di HP ini.', 'err'); }); }
    });
    lain.addEventListener('change', function () { var f = lain.files[0]; lain.value = ''; if (f && !penuh()) bawaan(f); }); document.addEventListener('keydown', tek, true); document.addEventListener('visibilitychange', tampak); window.addEventListener('pindah', tutup); tulis(); mulai();
  }
};
