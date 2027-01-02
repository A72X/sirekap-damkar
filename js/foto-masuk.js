/* ==========================================================================
   foto-masuk.js — foto yang masuk ke Input Laporan. (v3.16)
   Sidik    : ciri gambar untuk mengenali foto yang sudah dipakai di laporan lain.
   Titipan  : foto yang dikirim lewat menu Bagikan HP Android (Galeri, WhatsApp).
   TglFoto  : tanggal pengambilan foto, untuk membagi foto per tanggal. (v3.32)
   PilihFoto: menandai banyak foto di HP Android yang galerinya hanya memberi satu. (v3.24.1)
   ========================================================================== */

/* Ciri gambar: bagian tengah foto dikecilkan, lalu dicatat pola terang-gelapnya (256 bit) dan kecerahan 8 x 8 kotak.
   Hasilnya hampir sama walau foto pernah dikirim lewat WhatsApp atau diperkecil. Batas bedanya sama dengan di Laporan.gs. */
var Sidik = {
  BEDA: 14, TERANG: 48, BIT: [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4],
  /** src = canvas, bitmap, atau <img>. Mengembalikan 128 huruf, atau '' bila browser menolak membaca pikselnya. */
  hitung: function (src) {
    try {
      var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, s = Math.min(w, h), a = src, x = (w - s) / 2, y = (h - s) / 2, k, g; if (!s) return '';
      var kecil = function (lb, tg) { k = document.createElement('canvas'); k.width = lb; k.height = tg; g = k.getContext('2d', { willReadFrequently: lb < 200 }); g.fillStyle = '#fff'; g.fillRect(0, 0, lb, tg); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(a, x, y, s, s, 0, 0, lb, tg); };
      while (s > 288) { kecil(Math.round(s / 2), Math.round(s / 2)); a = k; s = k.width; x = y = 0; }          // dikecilkan bertahap: hasilnya sama di semua browser
      kecil(136, 128); var d = g.getImageData(0, 0, 136, 128).data, L = function (x0, y0, lb, tg) { var t = 0, i, j; for (j = y0; j < y0 + tg; j++) for (i = x0; i < x0 + lb; i++) { var p = (j * 136 + i) * 4; t += d[p] * .299 + d[p + 1] * .587 + d[p + 2] * .114; } return t / (lb * tg); };
      var o = '', b, n, r, c, kiri, kanan; for (r = 0; r < 16; r++) { kiri = L(0, r * 8, 8, 8); n = 0; for (c = 0; c < 16; c++) { kanan = L((c + 1) * 8, r * 8, 8, 8); b = kanan - kiri > 2 ? 1 : 0; n = n << 1 | b; if (c % 4 === 3) { o += n.toString(16); n = 0; } kiri = kanan; } }
      for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) o += Math.round(L(c * 17, r * 16, 17, 16) / 17).toString(16); return o;
    } catch (e) { return ''; }
  },
  sama: function (a, b) {
    if (!a || !b || a.length !== 128 || b.length !== 128) return false; var n = 0, i, k = 0, A = [], B = []; for (i = 0; i < 128; i++) { A.push(parseInt(a[i], 16)); B.push(parseInt(b[i], 16)); } for (i = 0; i < 64; i++) { k += this.BIT[A[i]]; n += this.BIT[A[i] ^ B[i]]; }
    k = k > 20 && k < 236; if (n > (k ? this.BEDA : 0)) return false; for (n = 0; i < 128; i++) n += Math.abs(A[i] - B[i]); return n <= (k ? this.TERANG : 0);
  },
  /** Periksa foto di formulir: sesama foto yang sedang dipilih (juga tanpa sinyal), lalu ke server. Hasil per foto di f.db. */
  periksa: function (c) {
    var s = this, a = c.foto; if (!a) return; a.forEach(function (f, i) { f.kb = 0; for (var j = 0; j < i; j++) if (s.sama(a[j].sidik, f.sidik)) { f.kb = j + 1; break; } }); this.gambar(c);
    var tanya = {}, n = 0; a.forEach(function (f) { if (f.sidik && f.db === undefined && n < 40) { tanya[f.id] = f.sidik; n++; } }); if (!n || navigator.onLine === false || this.tanpa) return;
    API.panggil('foto.dobel', { sidik: tanya, kecuali: c.lama ? c.lama.id : '' }, { diam: true, ulang: 0 }).then(function (r) { a.forEach(function (f) { if (tanya[f.id]) f.db = r[f.id] || null; }); if (!c.basi()) s.gambar(c); }, function (e) { if (/versi lama/.test(e.message)) s.tanpa = true; });
  },
  dobel: function (f) { return !!(f.kb || f.db); },
  gambar: function (c) {
    var e = $('#dobel', c.el), a = c.foto, r = a.map(function (f, i) { return { f: f, i: i }; }).filter(function (x) { return Sidik.dobel(x.f); }); if (!e) return; $$('#foto figure', c.el).forEach(function (g, i) { var y = a[i] && Sidik.dobel(a[i]), t = $('.dbl', g); if (y && !t) g.insertAdjacentHTML('beforeend', '<span class="dbl">Dobel</span>'); if (!y && t) t.remove(); });
    e.innerHTML = r.length ? '<div class="catatan a dbl-k" role="status">' + ik('copy') + '<div class="isi-penuh"><b>' + (r.length > 1 ? r.length + ' foto sepertinya dobel' : 'Foto ' + (r[0].i + 1) + ' sepertinya dobel') + '</b><ul>' + r.slice(0, 5).map(function (x) { var d = x.f.db; return '<li>Foto ' + (x.i + 1) + (x.f.kb ? ' sama dengan foto ' + x.f.kb + ' di atas.' : d.ini ? ' sudah ada di laporan ini.' : d.lain ? ' sudah dipakai di laporan anggota lain, ' + tgl(d.tgl) + '.' : ' sudah dipakai di laporan <b>' + esc(d.judul) + '</b>' + (d.nama ? ' milik ' + esc(d.nama) : '') + ', ' + tgl(d.tgl) + '. <button type="button" data-a="dobel-lihat" data-id="' + esc(d.id) + '">Lihat</button>'); }).join('') + '</ul>' + (r.length > 5 ? '<p>dan ' + (r.length - 5) + ' foto lainnya.</p>' : '') + '<p>Laporan tetap bisa dikirim.</p><button type="button" class="btn kecil" data-a="dobel-buang">Hapus foto dobel</button></div></div>' : '';
  },
  /* ---------- foto dari sebelum v3.16 belum punya ciri. Dihitung di latar dari gambar kecilnya, dicicil, hanya saat aplikasi tidak sibuk. */
  cicil: function () {
    var s = this, putaran = 0; if (this.jalan || !Sesi.hak('laporan') || Date.now() - bacaL('sidik_ok', 0) < 6048e5) return; this.jalan = true;
    var usai = function (hari) { s.jalan = false; if (hari) simpanL('sidik_ok', Date.now() - (7 - hari) * 864e5); }, lagi = function () {
      if (API.jalan) return setTimeout(lagi, 3000);          // foto yang sedang dibuka orangnya didahulukan
      if (!API.token || document.hidden || Gambar.hemat() || Layar.el) { s.jalan = false; return; }
      API.panggil('foto.belum', {}, { diam: true, ulang: 0 }).then(function (r) {
        if (!r.daftar.length) return usai(7); if (API.jalan) return setTimeout(lagi, 3000); var ada = 0; return Promise.all(r.daftar.map(function (x) { return Gambar.kecil(x[0], x[1]).then(function (v) { return v ? Gambar.img(v).then(function (i) { var h = s.hitung(i); if (h) ada++; return [x[0], x[1], h || '-']; }) : [x[0], x[1], '-']; }).catch(function () { return [x[0], x[1], '-']; }); })).then(function (isi) {
          if (!ada) return usai(1); return API.panggil('foto.sidik', { isi: isi }, { diam: true, netral: true, ulang: 0 }).then(function () { if (r.sisa <= r.daftar.length) return usai(7); if (++putaran > 9) { s.jalan = false; return; } setTimeout(lagi, 5000); });
        });
      }).catch(function (e) { usai(/versi lama/.test(e.message) ? 7 : 0); });
    }; lagi();
  }
};

/* Tanggal pengambilan foto, dibaca dari berkas aslinya sebelum dikecilkan (sesudah itu keterangannya hilang). */
var TglFoto = {
  /** Promise {t: 'yyyy-mm-dd' atau '', y: 1 = tanggal diambil, 0 = hanya tanggal diterima (WhatsApp)}. */
  baca: function (f) {
    var s = this, n = this.dariNama(f.name || ''), heic = /hei[cf]|hif/i.test(f.type + ' ' + f.name); return new Promise(function (ok) { var r = new FileReader(); r.onerror = function () { ok(''); }; r.onload = function () { ok(s.exif(new Uint8Array(r.result))); }; r.readAsArrayBuffer(f.slice(0, heic ? 6291456 : 393216)); })
      .then(function (e) { return e && s.sah(e) ? { t: e, y: 1 } : n && s.sah(n.t) ? n : { t: '', y: 0 }; }, function () { return { t: '', y: 0 }; });
  },
  /** Jam kamera yang salah (masa depan atau terlalu lama) dianggap tidak bertanggal. */
  sah: function (t) { var h = hariIni(); return t <= h && Number(t.slice(0, 4)) >= Number(h.slice(0, 4)) - 5; },
  dariNama: function (n) { var m = /(?:^|\D)(20\d\d)[-_. ]?(0[1-9]|1[0-2])[-_. ]?(0[1-9]|[12]\d|3[01])(?!\d{5}|\d?$)/.exec(n.replace(/\.[a-z0-9]{2,5}$/i, ' ')); return m ? { t: m[1] + '-' + m[2] + '-' + m[3], y: /wa\d|whatsapp/i.test(n) ? 0 : 1 } : null; },
  /** Bagian Exif dicari langsung di isi berkas, jadi JPG dan HEIC (iPhone, Samsung) dibaca dengan cara yang sama. */
  exif: function (a) {
    var i, n = a.length - 24, b, le, z = this; for (i = 0; i < n; i++) {
      if (a[i] !== 69 || a[i + 1] !== 120 || a[i + 2] !== 105 || a[i + 3] !== 102 || a[i + 4] || a[i + 5]) continue; b = i + 6; le = a[b] === 73 && a[b + 1] === 73; if (!le && !(a[b] === 77 && a[b + 1] === 77)) continue;
      var t = z._tiff(a, b, le); if (t) return t;
    } return '';
  },
  _tiff: function (a, b, le) {
    var u2 = function (o) { o += b; return le ? a[o] | a[o + 1] << 8 : a[o] << 8 | a[o + 1]; }, u4 = function (o) { return le ? u2(o) + u2(o + 2) * 65536 : u2(o) * 65536 + u2(o + 2); }, cari = function (o, tag) { for (var i = 0, n = Math.min(u2(o), 200); i < n; i++) if (u2(o + 2 + i * 12) === tag) return o + 2 + i * 12; return 0; };
    var tgl = function (q) { var o = q && u4(q + 8), s = '', i, r; if (!q || b + o + 10 > a.length) return ''; for (i = 0; i < 10; i++) s += String.fromCharCode(a[b + o + i]); r = /^(20\d\d):(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])$/.exec(s); return r ? r[1] + '-' + r[2] + '-' + r[3] : ''; }, o = u4(4), e;
    if (o < 8 || b + o > a.length) return ''; e = cari(o, 0x8769); e = e ? u4(e + 8) : 0; return (e && b + e < a.length && (tgl(cari(e, 0x9003)) || tgl(cari(e, 0x9004)))) || tgl(cari(o, 0x0132)) || '';
  }
};

/* Foto yang dibagikan ke SIREKAP diterima sw.js, disimpan di sini sampai formulirnya terbuka (juga bila harus masuk dulu). */
var Titipan = {
  NAMA: 'sirekap-titipan', jalan: false,
  /** Di bingkai tertutup (pratinjau, situs yang ditempel) browser menolak penyimpanan ini dengan galat, bukan dengan kosong. */
  gudang: function () { try { return window.isSecureContext && window.caches || null; } catch (e) { return null; } },
  ambil: function () {
    var n = this.NAMA, G = this.gudang(); if (!G) return Promise.resolve([]);
    return G.has(n).then(function (y) { return !y ? [] : G.open(n).then(function (c) { return c.keys().then(function (k) { return Promise.all(k.map(function (q) { return c.match(q).then(function (r) { var t = Number(r.headers.get('x-waktu')) || 0; if (Date.now() - t > 864e5) return null; return r.blob().then(function (b) { return new File([b], decodeURIComponent(r.headers.get('x-nama') || 'foto'), { type: r.headers.get('content-type') || b.type }); }); }); })); }); }).then(function (a) { return a.filter(Boolean); }); }).catch(function () { return []; });
  },
  kosongkan: function () { var G = this.gudang(); return G ? G.delete(this.NAMA).catch(function () { }) : Promise.resolve(); },
  /** Dipanggil saat formulir laporan baru terbuka. Titipan baru dibuang setelah fotonya tersimpan di draf. */
  terima: function (c) {
    var s = this; if (c.q.titipan === 'gagal') { roti('Foto yang dibagikan tidak terbaca. Pilih fotonya dari tombol tambah foto.', 'err'); } if (c.q.titipan) Router.tulis('input', true); if (this.jalan || c.lama) return; this.jalan = true;
    this.ambil().then(function (f) { if (!f.length || c.basi()) return; roti(f.length + ' foto diterima dari HP. Isi kegiatannya, lalu kirim.', 'ok'); return Halaman.input.terima(c, f).then(function tunggu() { return c.sd ? new Promise(function (o) { setTimeout(o, 60); }).then(tunggu) : s.kosongkan(); }); }).catch(function () { }).then(function () { s.jalan = false; });
  },
  /** Petunjuk hanya di HP Android yang aplikasinya sudah dipasang di layar utama; di luar itu menu Bagikan belum menampilkan SIREKAP. */
  petunjuk: function () { return /Android/.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches ? '<p class="ket ttp">' + ik('share') + '<span>Bisa juga dari Galeri atau WhatsApp: pilih fotonya, tekan <b>Bagikan</b>, lalu pilih <b>SIREKAP</b>.</span></p>' : ''; }
};

/* Tombol tambah foto sudah meminta banyak foto, tetapi yang membuka fotonya adalah aplikasi galeri di HP, dan sebagian galeri hanya
   mengembalikan satu. Jalan kedua ini membuka layar File bawaan Android, bukan galeri, yang bisa menandai banyak dengan tekan lama. */
var PilihFoto = {
  JENIS: [{ description: 'Foto', accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/heic': ['.heic'], 'image/heif': ['.heif'] } }], jalan: false,
  /** Browser di dalam Facebook, Instagram, Telegram, dan sejenisnya: pemilih fotonya paling terbatas. */
  dalam: function () { return /; wv\)|FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly/i.test(navigator.userAgent); },
  tombol: function () { return ANDROID ? '<button type="button" class="btn penuh kmr-t pf-t" data-a="banyak">' + ik('susun') + '<span>Pilih banyak foto<small>Bila galeri HP hanya bisa menandai satu</small></span></button>' : ''; },
  /** Setelah satu foto saja yang masuk lewat tombol biasa: tunjukkan jalan keduanya tanpa menghalangi layar. */
  saran: function (c) { var b = $('.pf-t', c.el); if (!b || b.classList.contains('sorot')) return; b.classList.add('sorot'); $('small', b).textContent = 'Baru 1 foto yang masuk? Tekan di sini untuk menandai banyak'; },
  /** Promise [File]. Kosong bila dibatalkan. Browser lama dan bingkai tertutup (demo) memakai pemilih berkas biasa. */
  buka: function () {
    var s = this; if (!window.showOpenFilePicker) return s.biasa(); var p; try { p = window.showOpenFilePicker({ multiple: true, types: s.JENIS }); } catch (e) { return s.biasa(); }
    return p.then(function (a) { return Promise.all(a.map(function (h) { return h.getFile().catch(function () { return null; }); })).then(function (f) { var b = f.filter(Boolean); if (b.length < f.length) roti(f.length - b.length + ' foto tidak bisa dibaca dari HP.', 'err'); return b; }); }, function (e) { return e && e.name === 'AbortError' ? [] : s.biasa(); });
  },
  /** Jenis kedua di accept bukan gambar: dengan begitu Chrome menawarkan aplikasi File, bukan hanya galeri. */
  biasa: function () { return new Promise(function (ok) { var i = document.createElement('input'), usai = function (a) { i.remove(); ok(a); }; i.type = 'file'; i.accept = 'image/*,android/allowCamera'; i.multiple = true; i.className = 'sr pf-i'; document.body.appendChild(i); i.addEventListener('change', function () { usai(Array.prototype.slice.call(i.files)); }); i.addEventListener('cancel', function () { usai([]); }); i.click(); }); },
  sisa: function (c) { return MAKS_FOTO - c.foto.length - (c.proses || 0); },
  /** Pertama kali: petunjuk dulu. Setelah pernah berhasil menandai banyak di HP ini, layar File langsung terbuka. */
  mulai: function (c) { if (this.sisa(c) < 1) return roti('Maksimal ' + MAKS_FOTO + ' foto per laporan.', 'err'); if (bacaL('pilih_banyak', 0)) this.ambil(c, null); else this.lembar(c, 0); },
  ambil: function (c, l) {
    var s = this; if (s.jalan) return; s.jalan = true;
    return s.buka().then(function (f) {
      s.jalan = false; if (!f.length || c.basi()) return; if (f.length > 1) { simpanL('pilih_banyak', 1); if (l) l.tutup(); return Halaman.input.terima(c, f).then(function (a) { if (a.length && !c.basi()) roti(a.length + ' foto masuk. Jumlahnya sekarang ' + c.foto.length + '.', 'ok'); }); }
      var t = Halaman.input.terima(c, f); if (l && l.el.isConnected) s.isi(c, l, 1); else l = s.lembar(c, 1); return t.then(function (a) { if (l.el.isConnected) s.isi(c, l, a.length); });
    }).catch(function (e) { s.jalan = false; roti(e.message || 'Foto tidak bisa dibuka.', 'err'); });
  },
  lembar: function (c, n) {
    var s = this; return lembar({ judul: 'Pilih Banyak Foto', fokus: false, isi: '<div class="pf"></div>', tombol: [{ t: 'Selesai' }, { t: 'Buka foto HP', i: 'add_photo', k: 'utama-b', fn: function (l) { s.ambil(c, l); return false; } }], siap: function (l) { s.isi(c, l, n); },
      klik: function (e) { if (e.target.closest('[data-pf=salin]')) salin(location.href.split('#')[0]).then(function (y) { roti(y ? 'Tautan disalin. Tempel di Chrome.' : 'Tautannya belum bisa disalin.', y ? 'ok' : 'err'); }); } });
  },
  isi: function (c, l, n) {
    var j = c.foto.length, sisa = this.sisa(c), b = $('footer .utama-b', l.el);
    $('.pf', l.badan).innerHTML = (n || j ? '<div class="pf-j" role="status"><b>' + (j + (c.proses || 0)) + ' foto</b><span>' + (sisa > 0 ? 'sudah masuk, masih muat ' + sisa + ' lagi' : 'sudah masuk, laporannya penuh') + '</span></div><div class="pf-f">' + c.foto.slice(-8).map(function (f) { return '<img alt="" src="' + f.kecil + '">'; }).join('') + (c.proses ? '<i class="rangka"></i>' : '') + '</div>' : '')
      + (this.dalam() ? '<div class="catatan a" style="margin-bottom:14px">' + ik('info') + '<div class="isi-penuh"><b>Buka lewat Chrome</b><p>SIREKAP sedang dibuka dari dalam aplikasi lain. Di sini HP sering hanya memberi satu foto.</p><button type="button" class="btn kecil" data-pf="salin" style="margin-top:8px">' + ik('copy') + 'Salin tautan</button></div></div>' : '')
      + '<ol class="langkah"><li>Tekan <b>' + (j || n ? 'Tambah foto lagi' : 'Buka foto HP') + '</b>. Bila HP menanyakan aplikasi, pilih <b>File</b>, bukan Galeri.</li><li><b>Tekan lama</b> foto pertama sampai muncul tanda centang.</li><li>Ketuk foto lainnya, lalu tekan <b>Pilih</b> atau <b>Buka</b> di bagian atas.</li></ol>'
      + '<p class="ket pf-k">Tetap hanya bisa satu? Tekan <b>Tambah foto lagi</b> berulang kali. Foto yang sudah masuk tidak hilang.</p>' + (Titipan.gudang() ? '<p class="ket pf-k">Cara lain: tandai fotonya di aplikasi Galeri, tekan <b>Bagikan</b>, lalu pilih <b>SIREKAP</b>. Cara ini memerlukan SIREKAP terpasang di layar utama HP.</p>' : '');
    b.disabled = sisa < 1; b.lastChild.textContent = j || n ? 'Tambah foto lagi' : 'Buka foto HP';
  }
};
