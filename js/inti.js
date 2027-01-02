/* ==========================================================================
   inti.js — utilitas, klien API, lapisan data (tampil dulu, segarkan di latar),
   sesi, penyimpanan offline (IndexedDB), gambar, dan router instan.
   ========================================================================== */
'use strict';
var VERSI = '3.33.0', CFG = window.CONFIG || {}, DEMO = !/^https:\/\//.test(CFG.GAS_URL || '');
/* ------------------------------------------------------------ utilitas */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n) { return '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function uid(p) { var a = new Uint8Array(12), s = ''; crypto.getRandomValues(a); a.forEach(function (b) { s += ('0' + b.toString(16)).slice(-2); }); return (p || '') + s; }
var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function tgl(s, panjang) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Number(m[3]) + ' ' + (panjang ? BLN[m[2] - 1] : BLN[m[2] - 1].slice(0, 3)) + ' ' + m[1] : '-'; }
function periode(p) { var m = /^(\d{4})-(\d{2})/.exec(p || ''); return m ? BLN[m[2] - 1] + ' ' + m[1] : p; }
function jamT(s) { return String(s || '').slice(11, 16); }
function hariIni() { var b = Sesi.boot; if (b && b.hari && b._t && Date.now() - b._t < 36e5) return b.hari; var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function lalu(s) { if (!s) return '-'; var d = new Date(s.replace(' ', 'T')), m = Math.round((Date.now() - d.getTime()) / 6e4); if (m < 1) return 'Baru saja'; if (m < 60) return m + ' menit yang lalu'; if (m < 1440 && s.slice(0, 10) === hariIni()) return Math.round(m / 60) + ' jam yang lalu'; if (m < 2880) return 'Kemarin, ' + jamT(s); return tgl(s) + ', ' + jamT(s); }
function angka(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function ukuranB(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function inisial(n) { var k = String(n || '?').trim().split(/\s+/); return ((k[0] || '?')[0] + (k[1] ? k[1][0] : '')).toUpperCase(); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function simpanL(k, v) { try { if (v === null) localStorage.removeItem('sd_' + k); else localStorage.setItem('sd_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function bacaL(k, d) { try { var v = JSON.parse(localStorage.getItem('sd_' + k)); return v == null ? d : v; } catch (e) { return d; } }
function perangkat() { var u = navigator.userAgent; return (/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Lainnya') + ' · ' + (/Edg/.test(u) ? 'Edge' : /Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : /Firefox/.test(u) ? 'Firefox' : 'Browser'); }
function muatSkrip(src) { muatSkrip.c = muatSkrip.c || {}; return muatSkrip.c[src] = muatSkrip.c[src] || new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete muatSkrip.c[src]; gagal(new Error('Berkas pendukung gagal dimuat. Periksa koneksi.')); }; document.head.appendChild(s); }); }
/* iPhone & iPad: situs web tidak boleh menulis ke File diam-diam. Berkas diserahkan ke menu iPhone, di sana ada "Simpan ke File". */
var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
/* Android yang memakai "Situs desktop" menyamar sebagai laptop Linux; prosesornya tetap ARM dan layarnya tetap sentuh. (v3.24.1) */
var ANDROID = /Android/.test(navigator.userAgent) || (/Linux (arm|aarch)/i.test(navigator.platform) && navigator.maxTouchPoints > 0);
/* Pemilih foto HP sudah menawarkan semua format; di laptop HEIC dan RAW perlu disebut namanya. */
var TERIMA_FOTO = IOS || ANDROID ? 'image/*' : 'image/*,.heic,.heif,.hif,.avif,.dng,.jfif';
function unduh(blob, nama) { return unduhBanyak([[blob, nama]]); }
function unduhBanyak(a) { if (IOS) return simpanIos(a); if (a.length === 1) return unduhLangsung(a[0][0], a[0][1]); return a.reduce(function (p, x, i) { return p.then(function () { unduhLangsung(x[0], x[1]); return i < a.length - 1 ? jeda(450) : null; }); }, Promise.resolve()); }
function simpanIos(a) {
  var foto = a.every(function (x) { return /^image\//.test(x[0].type); }), f = a.map(function (x) { return new File([x[0]], x[1], { type: x[0].type || 'application/octet-stream' }); }), bisa = false, tot = a.reduce(function (n, x) { return n + x[0].size; }, 0); try { bisa = !!(navigator.canShare && navigator.canShare({ files: f })); } catch (e) { }
  var langsung = function () { a.reduce(function (p, x) { return p.then(function () { unduhLangsung(x[0], x[1]); return jeda(700); }); }, Promise.resolve()); }, bagi = function () { return navigator.share({ files: f }).then(function () { simpanL('ios_simpan', 1); }); };
  var tanya = function () { lembar({ judul: foto ? 'Simpan Foto' : 'Simpan ke File', isi: '<p style="font-weight:500;overflow-wrap:anywhere">' + esc(a.length === 1 ? a[0][1] : a.length + ' foto') + '</p><p class="ket" style="margin-bottom:12px">' + ukuranB(tot) + '</p><ol class="langkah"><li>Ketuk <b>Simpan</b> di bawah.</li><li>Di menu iPhone, pilih <b>' + (foto ? 'Simpan Gambar</b> atau <b>Simpan ke File' : 'Simpan ke File') + '</b>.</li>' + (foto ? '' : '<li>Pilih folder, lalu ketuk <b>Simpan</b>.</li>') + '</ol>', tombol: [{ t: 'Cara lain', fn: function () { langsung(); } }, { t: 'Simpan', i: 'download', k: 'utama-b', fn: function () { return bagi().catch(function (e) { if (e.name !== 'AbortError') langsung(); }); } }] }); };
  if (!bisa) return langsung(); if (!bacaL('ios_simpan', 0)) return tanya();          // pertama kali: tunjukkan langkahnya; berikutnya menu iPhone langsung terbuka
  bagi().catch(function (e) { if (e.name !== 'AbortError') tanya(); });
}
function unduhLangsung(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 6e4); }
function dataKeBlob(d) { var p = d.split(','), b = atob(p[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: /data:([^;]+)/.exec(p[0])[1] }); }
function blobKeData(b) { return new Promise(function (ok, g) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = g; r.readAsDataURL(b); }); }
function salin(t) { var cadang = function () { var x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); var o = false; try { o = document.execCommand('copy'); } catch (e) { } x.remove(); return o; }; return navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t).then(function () { return true; }, cadang) : Promise.resolve(cadang()); }

/* ------------------------------------------------------------ umpan balik */
var Muat = { n: 0, el: null, mulai: function () { this.n++; this.el = this.el || $('.bilah'); if (!this.el) return; this.el.classList.add('jalan'); this.el.style.width = '35%'; var s = this; setTimeout(function () { if (s.n) s.el.style.width = '80%'; }, 260); }, selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) { var e = this.el; e.style.width = '100%'; setTimeout(function () { if (!Muat.n) { e.classList.remove('jalan'); setTimeout(function () { if (!Muat.n) e.style.width = '0'; }, 250); } }, 160); } } };
function roti(pesan, jenis, aksi) { var w = $('.roti'), d = document.createElement('div'); d.className = jenis || ''; d.setAttribute('role', jenis === 'err' ? 'alert' : 'status'); d.innerHTML = ik(jenis === 'err' ? 'warning' : jenis === 'ok' ? 'check_circle' : 'info') + '<span>' + esc(pesan) + '</span>'; if (aksi) { var b = document.createElement('button'); b.textContent = aksi.label; b.onclick = function () { d.remove(); aksi.fn(); }; d.appendChild(b); } while (w.children.length > (aksi ? 0 : 1)) w.firstChild.remove(); if (w.firstChild && (jenis === 'err' || $('.lembar'))) w.firstChild.remove(); w.appendChild(d); setTimeout(function () { d.remove(); }, jenis === 'err' || aksi ? 6000 : 3200); }
/** Lembar bawah (HP) / dialog (laptop). tombol: [{t, k:kelas, fn(el) -> false = jangan tutup, atau Promise}] */
function lembar(o) {
  var w = document.createElement('div'), sebelum = document.activeElement; w.className = 'lembar' + (o.lebar ? ' lebar' : ''); w.innerHTML = '<div role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><header><h2>' + esc(o.judul) + '</h2><button class="tbl-ik" data-tutup aria-label="Tutup">' + ik('close') + '</button></header><div class="badan">' + (o.isi || '') + '</div>' + (o.tombol && o.tombol.length ? '<footer>' + o.tombol.map(function (t, i) { return '<button class="btn ' + (t.k || '') + '" data-t="' + i + '">' + (t.i ? ik(t.i) : '') + esc(t.t) + '</button>'; }).join('') + '</footer>' : '') + '</div>';
  var api = { el: w, badan: $('.badan', w), tutup: function () { if (!w.isConnected) return; w.remove(); document.removeEventListener('keydown', tek); if (!$('.lembar')) { document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); if (Router.tunda) Router.segarkanDiam(); } if (sebelum && sebelum.focus && sebelum.isConnected) sebelum.focus({ preventScroll: true }); if (o.saatTutup) o.saatTutup(); }, isi: function (h) { this.badan.innerHTML = h; } };
  function tek(e) { if (e.key === 'Escape' && $$('.lembar').pop() === w) api.tutup(); }
  w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-tutup]')) { if (e.target === w && o.kunci) return; api.tutup(); return; } var b = e.target.closest('[data-t]'); if (!b) { if (o.klik) o.klik(e, api); return; } var h = o.tombol[b.dataset.t].fn ? o.tombol[b.dataset.t].fn(api, b) : undefined; if (h && h.then) { b.classList.add('sibuk'); h.then(function (r) { b.classList.remove('sibuk'); if (r !== false) api.tutup(); }, function (er) { b.classList.remove('sibuk'); galatForm(api.badan, er); }); } else if (h !== false) api.tutup(); });
  if (o.ubah) w.addEventListener('change', function (e) { o.ubah(e, api); }); if (o.ketik) w.addEventListener('input', function (e) { o.ketik(e, api); });
  document.addEventListener('keydown', tek); document.body.appendChild(w); document.body.style.overflow = 'hidden'; document.body.classList.add('ada-lembar'); if (o.siap) o.siap(api); var f = o.fokus !== false && matchMedia('(min-width:1024px)').matches ? $('.badan input,.badan select,.badan textarea', w) : null; (f || $('[data-tutup]', w)).focus({ preventScroll: true }); return api;
}
/** Layar penuh yang menutup seluruh aplikasi selama mengunggah: tidak ada yang bisa diklik dua kali.
    Selalu ada jalan keluar bila sinyal putus atau server lama menjawab; laporan tetap aman di HP. */
var Layar = {
  el: null, kunci: false, jalur: '', cid: '',
  buka: function (o) {
    if (!this.el) { var w = this.el = document.createElement('div'); w.className = 'layar'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'layar-j'); w.tabIndex = -1; w.innerHTML = '<div class="layar-i"><div class="layar-s">' + Adegan.html() + '</div><div class="layar-c"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="70"/><circle class="mj" cx="80" cy="80" r="70" transform="rotate(-90 80 80)"/></svg><div class="layar-a"></div></div><h2 id="layar-j"></h2><p class="layar-k" role="status"></p><div class="layar-f"></div><div class="layar-t"></div></div>';
      w.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b && Layar.o.tombol[b.dataset.l]) Layar.o.tombol[b.dataset.l].fn(); });
      w.addEventListener('keydown', function (e) { if (e.key !== 'Tab') return; var t = $$('button', w); e.preventDefault(); if (t.length) t[(t.indexOf(document.activeElement) + (e.shiftKey ? t.length - 1 : 1)) % t.length].focus(); });
      $$('.lembar').forEach(function (x) { x.remove(); }); document.body.classList.remove('ada-lembar'); document.body.appendChild(w); $('#app').inert = true; document.body.style.overflow = 'hidden'; this.jalur = Router.jalur; this.kunci = true; w.focus({ preventScroll: true }); }
    this.isi(o); return this;
  },
  /** o: {persen: 0-100 atau null (berputar), judul, ket, jenis: ''|ok|jeda|err, foto:[{kecil,st}], tombol:[{t,i,k,fn}]} */
  isi: function (o) {
    if (!this.el) return; this.o = o; var w = this.el, p = o.persen, k = 2 * Math.PI * 70, m = $('.mj', w); w.className = 'layar ' + (o.jenis || '') + (p == null && !o.jenis ? ' putar' : ''); if (o.jenis === 'ok' && !w._s) { w._s = 1; Salut.pasang(w); } w.style.setProperty('--api', o.jenis === 'ok' ? 0 : p == null ? 1 : Math.max(.3, 1 - p / 140)); m.style.strokeDasharray = (p == null ? k * .28 : k * Math.min(100, p) / 100) + ' ' + k;
    $('.layar-a', w).innerHTML = o.jenis === 'ok' ? ik('check') : o.ikon ? ik(o.ikon) : o.jenis === 'jeda' ? ik('cloud_off') : o.jenis === 'err' ? ik('warning') : p == null ? ik('cloud_upload') : '<b>' + Math.round(p) + '<small>%</small></b>'; $('#layar-j').textContent = o.judul; $('.layar-k', w).textContent = o.ket || '';
    var f = (o.foto || []).map(function (x) { return '<i class="' + x.st + '"><img alt="" src="' + x.kecil + '"></i>'; }).join(''), e = $('.layar-f', w); if (e._h !== f) { e.innerHTML = e._h = f; }
    var t = (o.tombol || []).map(function (x, i) { return '<button class="btn ' + (x.k || '') + '" data-l="' + i + '">' + (x.i ? ik(x.i) : '') + esc(x.t) + '</button>'; }).join(''), g = $('.layar-t', w); if (g._h !== t) { g.innerHTML = g._h = t; if (t) $('button', g).focus({ preventScroll: true }); } if (window.Hidup && Hidup.layar) Hidup.layar(w, o);
  },
  tutup: function () { if (!this.el) return; this.el.remove(); this.el = null; this.kunci = false; this.cid = ''; $('#app').inert = false; if (!$('.lembar')) document.body.style.overflow = ''; clearTimeout(this.lama); document.removeEventListener('antrean', this.dengar); },
  /** Ikuti satu laporan di antrean sampai selesai. selesai(x) mengembalikan tombol untuk layar berhasil. */
  ikuti: function (x, selesai, perbaiki) {
    var s = this, n = x.foto.length, lama = false, tanda = ''; this.buka({ persen: 0, judul: 'Mengirim laporan', ket: 'Jangan tutup aplikasi dulu.', foto: x.foto }); this.cid = x.cid;
    var gambar = function () {
      if (!s.el || s.cid !== x.cid) return; var ok = x.foto.filter(function (f) { return f.st === 'ok'; }).length, ada = Antrean.isi.indexOf(x) > -1, foto = x.foto.map(function (f) { return { kecil: f.kecil, st: f.st }; });
      if (!ada) { clearTimeout(s.lama); document.removeEventListener('antrean', s.dengar); return s.isi({ jenis: 'ok', persen: 100, judul: 'Laporan tersimpan', ket: n ? n + ' foto masuk ke folder ' + (x.folder || Sesi.me.nama) + ' di Google Drive.' : 'Masuk ke folder ' + (x.folder || Sesi.me.nama) + '.', foto: foto, tombol: s.usai === x.cid ? s.o.tombol : (s.usai = x.cid, selesai(x)) }); }
      if (x.st === 'tolak') return s.isi({ jenis: 'err', persen: 100, judul: 'Laporan ditolak server', ket: x.galat, foto: foto, tombol: [{ t: 'Perbaiki', i: 'edit', k: 'putih', fn: function () { s.tutup(); perbaiki(x); } }] });
      if (x.st === 'izin') return s.isi({ jenis: 'jeda', ikon: 'lock', persen: 100, judul: x.minta ? Kunci.judulKirim(x) : 'Meminta izin Admin', ket: Kunci.ketKirim(x), foto: foto, tombol: [{ t: 'Mengerti', i: 'check', k: 'putih', fn: function () { s.tutup(); } }] });
      var persen = (x.isi ? 0 : 6) + (n ? 94 * x.foto.reduce(function (a, f) { return a + (f.st === 'ok' ? 100 : f.st === 'unggah' ? f.p || 0 : 0); }, 0) / n / 100 : x.isi ? 40 : 94), putus = navigator.onLine === false || API.putus || (x.coba && x.st === 'antri');
      if (putus) return s.isi({ jenis: 'jeda', persen: persen, judul: navigator.onLine === false || API.putus ? 'Sinyal terputus' : 'Belum terkirim', ket: (navigator.onLine === false || API.putus || !x.galat ? '' : x.galat + ' ') + (n - ok ? n - ok + ' foto lagi. ' : '') + 'Laporan aman di HP ini dan dikirim lagi otomatis.', foto: foto, tombol: [{ t: 'Coba lagi', i: 'refresh', k: 'putih', fn: function () { Antrean.ulangi(x.cid); } }, { t: 'Tutup, kirim nanti', k: 'tembus', fn: function () { s.tutup(); } }] });
      var t2 = ok + '|' + Math.round(persen); if (t2 !== tanda) { tanda = t2; lama = false; clearTimeout(s.lama); s.lama = setTimeout(function () { lama = true; gambar(); }, 20000); }
      s.isi({ persen: persen, judul: x.isi ? 'Mengirim laporan' : 'Mengunggah foto ' + Math.min(ok + 1, n) + ' dari ' + n, ket: lama ? 'Server agak lama menjawab. Boleh ditinggal, laporan tetap dikirim.' : 'Mohon tunggu, jangan tutup aplikasi dulu.', foto: foto, tombol: lama ? [{ t: 'Lanjutkan di latar', k: 'tembus', fn: function () { s.tutup(); } }] : [] });
    };
    document.removeEventListener('antrean', this.dengar); this.dengar = gambar; document.addEventListener('antrean', gambar); gambar();
  }
};
['online', 'offline'].forEach(function (n) { window.addEventListener(n, function () { if (Layar.cid && Layar.dengar) Layar.dengar(); }); });
function tanya(judul, isi, ya, k) { return new Promise(function (ok) { var j = false; lembar({ judul: judul, isi: '<p>' + isi + '</p>', saatTutup: function () { ok(j); }, tombol: [{ t: 'Batal' }, { t: ya || 'Ya', k: k || 'utama-b', fn: function () { j = true; } }] }); }); }
function medan(o) {
  var a = 'name="' + o.n + '"' + (o.wajib ? ' required' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.attr ? ' ' + o.attr : ''), v = o.v == null ? '' : o.v, h;
  if (o.t === 'select') h = '<select ' + a + '>' + (o.kosong !== undefined ? '<option value="">' + esc(o.kosong) + '</option>' : '') + o.op.map(function (x) { var k = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
  else if (o.t === 'area') h = '<textarea ' + a + '>' + esc(v) + '</textarea>'; else h = '<input type="' + (o.t || 'text') + '" ' + a + ' value="' + esc(v) + '">';
  if (o.i) h = '<span class="ikon-isian">' + ik(o.i) + h + '</span>'; return '<label class="medan" data-m="' + o.n + '"><span>' + esc(o.l) + (o.wajib ? ' <em>*</em>' : '') + '</span>' + h + (o.b ? '<span class="bantu">' + esc(o.b) + '</span>' : '') + '</label>';
}
function nilaiForm(r) { var o = {}; $$('input[name],select[name],textarea[name]', r).forEach(function (e) { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else if (e.type !== 'file') o[e.name] = e.value; }); return o; }
function galatForm(r, er) { $$('[data-m] .galat', r).forEach(function (x) { x.remove(); }); $$('[data-m].salah', r).forEach(function (x) { x.classList.remove('salah'); }); var f = er && er.fields, awal = null; if (f) Object.keys(f).forEach(function (k) { var m = $('[data-m="' + k + '"]', r); if (!m) return; m.classList.add('salah'); m.insertAdjacentHTML('beforeend', '<span class="galat" role="alert">' + esc(f[k]) + '</span>'); awal = awal || m; }); if (awal) awal.scrollIntoView({ block: 'center', behavior: 'smooth' }); roti(er && er.message || 'Terjadi kesalahan.', 'err'); }

/* ------------------------------------------------------------ klien API */
function GalatApi(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; } GalatApi.prototype = Object.create(Error.prototype);
var BACA = {}; 'banner.list banner.gambar bagi.orang bagi.list bagi.lap lap.salinan lonceng.list auth.boot lap.list lap.get lap.sampah galeri.list foto.kecil foto.ambil foto.banyak foto.asli foto.sering peta.data stat.data arsip.list berkas.list berkas.cek berkas.ambil sama.list sama.ambil nomor.list cari kilas.data dibaca.ringkas dibaca.siapa foto.dobel foto.belum skp.data skp.cek publik.logo rekap.data pdf.ambil ang.list notif.list log.list akses.get atur.get pesan.config pesan.perangkat pesan.antrean wa.sasaran wa.blast.list crm.list crm.detail kuis.saya kuis.list kuis.hasil rekrut.list dok.template.list dok.pejabat.list dok.list dok.get dok.unduh dok.job studio.data studio.gambar profil.foto migrasi.pindai migrasi.status publik.rekrutInfo publik.kuis publik.cek ai.list ai.katalog gen.list gen.get gen.contoh gen.data gen.laporan lap.hitung pin.status ang.terhapus scan.list scan.ambil ai.limit bukti.list bukti.tujuan bukti.buka bukti.harian bukti.ambil tahun.kunci skp.tahun'.split(' ').forEach(function (a) { BACA[a] = 1; });
var API = {
  token: '', putus: false, ms: 0, n: 0, jalan: 0,
  /** jalan = permintaan yang sedang ditunggu. Pekerjaan latar menunggu sampai angkanya nol. */
  kirim: function (isi, batas) { var s = this, p = this._kirim(isi, batas), u = function () { s.jalan--; }; this.jalan++; p.then(u, u); return p; },
  _kirim: function (isi, batas) {
    this.n++; if (DEMO) return muatSkrip('js/demo-server.js').then(function () { return jeda(CFG.LATENSI == null ? 70 : CFG.LATENSI); }).then(function () { if (navigator.onLine === false || API.paksaPutus) throw new TypeError('offline'); return JSON.parse(DemoServer.post(isi)); });
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, batas || 45000), t0 = performance.now(), tH;
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: isi, redirect: 'follow', signal: c.signal }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); tH = performance.now(); return r.text(); }).then(function (x) { clearTimeout(t); var t1 = performance.now(); try { var h = JSON.parse(x); if (window.Laju) Laju.catat(isi, x.length, t0, tH, t1, h.ms); return h; } catch (e) { throw new GalatApi('SETUP', 'Balasan server tidak dikenali. Periksa URL /exec dan akses "Anyone".'); } }, function (e) { clearTimeout(t); throw e; });
  },
  /** o: {diam, sesudah:[[aksi,isi]], lengkap, batas, ulang} — tulis memakai _rid sehingga aman diulang saat sinyal putus. */
  panggil: function (aksi, isi, o) {
    o = o || {}; var s = this, p = Object.assign({}, isi || {}), tulis = !BACA[aksi] && aksi !== 'batch'; if (tulis && !p._rid) p._rid = uid('r'); if (o.sesudah && o.sesudah.length) p._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai(); var maks = o.ulang == null ? 2 : o.ulang;
    var coba = function (n) { return s.kirim(JSON.stringify({ action: aksi, token: s.token, payload: p }), o.batas).then(function (r) { s.putus = false; Jaringan.gambar(); if (!r.ok && r.error && r.error.code === 'SERVER_BUSY' && n < 3) return jeda(500 * (n + 1) + Math.random() * 700).then(function () { return coba(n + 1); }); return r; }, function (e) { if (e instanceof GalatApi) throw e; if (n < maks && navigator.onLine !== false) return jeda(600 * (n + 1) + Math.random() * 500).then(function () { return coba(n + 1); }); s.putus = true; Jaringan.gambar(); throw new GalatApi('JARINGAN', navigator.onLine === false ? 'Anda sedang offline.' : 'Tidak dapat terhubung ke server. Periksa sinyal, lalu coba lagi.'); }); };
    return coba(0).then(function (r) {
      if (!o.diam) Muat.selesai(); if (r.tokenBaru) Sesi.gantiToken(r.tokenBaru); if (r.ms != null) s.ms = r.ms; if (r.nq > 0) kurasNotif();
      if (!r.ok) { var e = r.error || {}; if (e.message === 'Aksi tidak dikenal.') e.message = 'Server masih memakai versi lama. Perbarui berkas .gs, lalu terapkan versi baru.'; if (e.code === 'AUTH_REQUIRED' && aksi !== 'auth.login') Sesi.berakhir(e.message); if (e.code === 'WAJIB_GANTI') Router.ke('ganti-sandi'); if (e.code === 'AKSES') Sesi.segarkan(true); throw new GalatApi(e.code, e.message, e.fields); }
      if (tulis && !o.netral) Data.setelahTulis(o.sesudah, r.sesudah); return o.lengkap ? r : r.data;
    }, function (e) { if (!o.diam) Muat.selesai(); throw e; });
  },
  hangatkan: function () { if (DEMO) return; try { fetch(CFG.GAS_URL + '?w=masuk', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};
var kurasNotif = debounce(function () { API.panggil('pesan.kuras', {}, { diam: true, netral: true }).catch(function () { }); }, 800);
var Jaringan = { gambar: function () { var e = $('.jaringan'), off = navigator.onLine === false || API.putus || API.paksaPutus; if (!e) return; e.classList.toggle('buka', !!off); var t = $('.status-sistem span:last-child'); if (t) { t.textContent = off ? 'Offline · data tersimpan di HP' : DEMO ? 'Mode demo · data contoh' : 'Sistem online'; t.previousElementSibling.className = 'titik ' + (off ? 'a' : ''); } if (window.Laju) Laju.gambar(); } };
window.addEventListener('online', function () { API.putus = false; Jaringan.gambar(); Antrean.proses(); Sesi.segarkan(); }); window.addEventListener('offline', function () { Jaringan.gambar(); });

/* ------------------------------------------------------------ lapisan data: tampil dari simpanan, segarkan di latar */
var Data = {
  c: {}, jalan: {}, epoch: 0, antre: null, SEGAR: 30000,
  k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  /** o.baru: simpanan yang sudah lama tidak dipakai, tunggu data dari server (kecuali sedang offline). */
  ambil: function (a, p, o) { o = o || {}; var k = this.k(a, p), e = this.c[k]; if (e && !o.paksa && !e.tulis && !(o.baru && (e.basi || Date.now() - e.t > this.SEGAR))) { if (e.basi || Date.now() - e.t > (o.ttl == null ? this.SEGAR : o.ttl)) this._net(a, p, k, true); return Promise.resolve(e.d); } if (e && e.tulis && navigator.onLine === false) return Promise.resolve(e.d); var s = this; return this._net(a, o.paksa ? Object.assign({ _fresh: true }, p) : p, k, false).catch(function (er) { if (e && er.code === 'JARINGAN') return e.d; throw er; }); },
  punya: function (a, p) { var e = this.c[this.k(a, p)]; return e && !e.tulis ? e.d : null; },
  _net: function (a, p, k, latar, ke) {
    var s = this, ep = this.epoch, janji, usai = function () { if (s.jalan[k] === janji) delete s.jalan[k]; }; if (this.jalan[k]) return this.jalan[k];
    return janji = this.jalan[k] = this._antre(a, p, latar).then(function (d) { usai(); if (ep !== s.epoch) { if (latar) return d; if ((ke || 0) < 2) return s._net(a, p, k, false, (ke || 0) + 1); }          // ada yang disimpan selagi menunggu: isinya sudah lama, minta lagi
      var lama = s.c[k], h = hashData(d); s.c[k] = { d: d, t: Date.now(), h: h }; s.simpan(); if (latar && lama && lama.h !== h) Router.segarkanDiam(k); return d; }, function (e) { usai(); if (e.code === 'TAHUN_KUNCI' && s.c[k]) { delete s.c[k]; s.simpan(); } if (latar) return null; throw e; });          // tahunnya baru dikunci: salinannya di HP ini ikut dibuang
  },
  _antre: function (a, p, diam) { var s = this; return new Promise(function (ok, no) { if (!s.antre) { s.antre = []; setTimeout(function () { s._kirim(); }, 0); } s.antre.push({ a: a, p: p || {}, ok: ok, no: no, diam: diam }); }); },
  _kirim: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) { (function (pk) { if (pk.length === 1) { API.panggil(pk[0].a, pk[0].p, { diam: pk[0].diam }).then(pk[0].ok, pk[0].no); return; } API.panggil('batch', { calls: pk.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: pk.every(function (j) { return j.diam; }) }).then(function (h) { pk.forEach(function (j, i) { var r = h[i] || {}; if (r.tokenBaru) Sesi.gantiToken(r.tokenBaru); if (r.ok) j.ok(r.data); else { var e = r.error || {}; if (e.message === 'Aksi tidak dikenal.') e.message = 'Server masih memakai versi lama. Perbarui berkas .gs, lalu terapkan versi baru.'; if (e.code === 'AUTH_REQUIRED') Sesi.berakhir(e.message); j.no(new GalatApi(e.code, e.message, e.fields)); } }); }, function (e) { pk.forEach(function (j) { j.no(e); }); }); })(q.splice(0, 10)); }
  },
  setelahTulis: function (minta, hasil) { this.epoch++; this.jalan = {}; var c = this.c, s = this; Object.keys(c).forEach(function (k) { c[k].basi = c[k].tulis = true; }); (hasil || []).forEach(function (r, i) { if (r && r.ok && minta[i]) { s.c[s.k(minta[i][0], minta[i][1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; if (minta[i][0] === 'auth.boot') Sesi.pasang(r.data); } }); this.simpan(); },
  /** Ubah data tersimpan seketika (optimistis) sambil menunggu server. */
  tambal: function (a, p, fn) { var e = this.c[this.k(a, p)]; if (e) { fn(e.d); e.h = 0; this.simpan(); } },
  duluan: function (d, segera) { var s = this, f = function () { d.forEach(function (x) { var k = s.k(x[0], x[1]); if (!s.c[k] && !s.jalan[k]) s._net(x[0], x[1] || {}, k, true); }); }; if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2000 }); else setTimeout(f, 700); },
  /* Salinan di HP agar aplikasi terbuka seketika dan tetap terbaca saat offline. Nomor Penting selalu ikut. Dihapus saat keluar. */
  simpan: debounce(function () { if (!Sesi.id) return; var o = {}, n = 0; Object.keys(Data.c).sort(function (a, b) { return /^nomor/.test(b) - /^nomor/.test(a) || Data.c[b].t - Data.c[a].t; }).some(function (k) { if (/^(foto|studio|pdf|migrasi|atur|pesan|akses|log|ai|gen)\./.test(k)) return false; var s = JSON.stringify(Data.c[k].d); if (s.length > 700000) return false; n += s.length; if (n > 1800000) return true; o[k] = { d: Data.c[k].d, t: Data.c[k].t, h: Data.c[k].h }; return false; }); if (!simpanL('data_' + Sesi.id, o)) simpanL('data_' + Sesi.id, null); }, 900),
  pulihkan: function () { var o = bacaL('data_' + Sesi.id, {}); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); }, bersih: function () { this.c = {}; this.jalan = {}; this.epoch++; }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ------------------------------------------------------------ sesi */
var Sesi = {
  id: '', boot: null, me: null,
  /* "Ingat saya" tidak dicentang: penanda ini hilang saat browser ditutup, lalu sesinya ikut dihapus (juga di tab baru). sessionStorage = cadangan bila cookie diblokir. */
  tanda: function (pasang) { var k = 'sd_buka', ada = false; try { if (pasang) document.cookie = k + '=1; path=' + location.pathname.replace(/[^\/]*$/, '') + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); ada = document.cookie.indexOf(k + '=1') > -1; } catch (e) { } try { if (pasang) sessionStorage.setItem(k, '1'); ada = ada || sessionStorage.getItem(k) === '1'; } catch (e) { } return ada; },
  /** Laporan yang masih menunggu dikirim (IndexedDB "antrean") tidak ikut terhapus. */
  sekaliPakai: function () { if (!bacaL('sekali', 0) || !bacaL('token', '')) return; if (this.tanda()) return this.tanda(true); this.id = bacaL('uid', ''); this.hapus(); Gambar.bersih(); },
  mulai: function () { this.sekaliPakai(); API.token = bacaL('token', ''); this.id = bacaL('uid', ''); var b = API.token && this.id && bacaL('boot_' + this.id, null); if (b) { this.pasang(b, true); Data.pulihkan(); } return !!API.token; },
  /** Server sudah memakai berkas .gs v3.17 ke atas. Tombol yang butuh aksi baru disembunyikan selama servernya masih lama. */
  serverBaru: function () { return ((this.boot || {}).set || {}).WARNA_TEMA !== undefined; },
  /** Versi server sudah v atau lebih baru, misalnya versi('3.17.1'). */
  versi: function (v) { var a = String((this.boot || {}).versi || '0').split('.'), b = v.split('.'); for (var i = 0; i < 3; i++) if ((+a[i] || 0) !== +b[i]) return (+a[i] || 0) > +b[i]; return true; },
  gantiToken: function (t) { API.token = t; simpanL('token', t); },
  pasang: function (b, dariSimpanan) { this.boot = b; this.me = b.me; this.id = b.me.id; if (!dariSimpanan) { b._t = Date.now(); simpanL('uid', this.id); simpanL('boot_' + this.id, b); setTimeout(function () { if (window.PopBanner) PopBanner.coba(); }, 0); } if (Shell.siap) Shell.perbarui(); if (window.Logo && b.set) Logo.cek(b.set.LOGO_V); if (b.set) { Warna.atur(b.set.WARNA_TEMA); simpanL('hiasan', b.set.HIASAN === 'TIDAK' ? 0 : null); } if (!dariSimpanan && window.Antrean) setTimeout(function () { Antrean.cekIzin(); }, 0); },
  masuk: function (u, s, ingat) { var t = this, awal = Router.tujuanAwal(), h = Halaman[awal.id], d = h && h.muat ? h.muat(awal.q) : []; Data.bersih(); return T('auth.login', { username: u, sandi: s, ingat: ingat !== false, perangkat: perangkat(), alat: Perangkat.id(), nama_alat: Perangkat.nama, url: location.origin + location.pathname.replace(/[^\/]*$/, '') }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(d.slice(0, 4)), ulang: 1 }).then(function (r) { simpanL('ingat', ingat === false ? 0 : 1); simpanL('sekali', ingat === false ? 1 : null); if (ingat === false) t.tanda(true); t.gantiToken(r.data.token); Perangkat.catat(); var b = r.sesudah && r.sesudah[0]; if (b && b.ok) return b.data; return T('auth.boot').then(function (x) { t.pasang(x); return x; }); }).then(function (b) { if (b.me.id !== 'DARURAT') simpanL('uname', b.me.username || u); Antrean.proses(); if (window.Skp) Skp.muatTunda(); return b; }); },
  segarkan: function (paksa) { if (!API.token || (!paksa && this._t && Date.now() - this._t < 20000)) return Promise.resolve(); this._t = Date.now(); return API.panggil('auth.boot', {}, { diam: true, ulang: 0 }).then(function (b) { var ubah = hashData([b.menu, b.me, b.set, b.banner, b.sembunyi, b.scan, b.dasbor]) !== hashData(Sesi.boot ? [Sesi.boot.menu, Sesi.boot.me, Sesi.boot.set, Sesi.boot.banner, Sesi.boot.sembunyi, Sesi.boot.scan, Sesi.boot.dasbor] : 0), dibuka = b.scan && Sesi.boot && Sesi.boot.scan === false && b.me.role !== 'ADMIN', h = hashData([b.ringkas, b.skp, b.perintah]) !== hashData(Sesi.boot && [Sesi.boot.ringkas, Sesi.boot.skp, Sesi.boot.perintah]), nb = Sesi.boot ? (b.notif || 0) - (Sesi.boot.notif || 0) : 0; Sesi.pasang(b); Perangkat.lapor(); if (nb > 0) Lonceng.kabari(nb); if (dibuka) roti('Admin membuka menu Scan Dokumen untuk Anda.', 'ok'); if (ubah && Router.kini && !Sesi.boleh(Router.kini.id)) { roti(Sesi.disembunyikan(Router.kini.id) ? 'Menu ini baru saja disembunyikan Admin.' : 'Hak akses Anda berubah. Menu ini tidak tersedia lagi.', 'err'); Router.ganti('beranda'); } else if ((ubah || h) && Router.kini && Router.kini.id === 'beranda') Router.segarkanDiam(); }).catch(function () { }); },
  /** Aturan peran tiap halaman: bebas, khusus Admin, atau dari daftar menu kiriman server. Yang tidak punya aturan ditolak. */
  boleh: function (menu) { var ada = Object.prototype.hasOwnProperty, h = ada.call(Halaman, menu) && Halaman[menu], m = this.boot && this.boot.menu; if (!h || !this.me) return false; if (h.bebas) return true; if (this.disembunyikan(menu)) return false; if (h.admin) return (this.me.role === 'ADMIN' || !!(h.izin && h.izin())) && (!h.versi || this.versi(h.versi)); return !!m && ada.call(m, h.menu || menu) && !!m[h.menu || menu]; },
  /** Menu yang dimatikan Admin untuk semua orang (Pengaturan, Atur Menu). */
  disembunyikan: function (menu) { var a = this.boot && this.boot.sembunyi; return !!a && a.indexOf(menu) > -1; },
  hak: function (f, butuh) { var l = this.me && this.me.akses ? this.me.akses[f] : 'tidak'; return butuh === 'baca' ? l !== 'tidak' : l === 'crud'; },
  hapus: function () { simpanL('token', null); simpanL('cari_' + this.id, null); simpanL('boot_' + this.id, null); simpanL('data_' + this.id, null); simpanL('uid', null); simpanL('sekali', null); simpanL('gabung', null); simpanL('alat_t', null); API.token = ''; this.boot = this.me = null; this.id = ''; Data.bersih(); Shell.siap = false; if (Simpanan.daftar) delete Simpanan.daftar.pl; },
  berakhir: function (p) { if (!API.token) return; Layar.tutup(); this.hapus(); roti(p || 'Sesi berakhir. Silakan masuk lagi.', 'err'); Router.ke('masuk'); },
  keluar: function () { T('auth.keluar', { perangkat: perangkat() }, { diam: true, ulang: 0 }).catch(function () { }); this.hapus(); Gambar.bersih(); Router.ke('masuk'); }
};

/* ------------------------------------------------------------ perangkat ini
   Penanda acak yang menetap di browser ini, supaya satu perangkat bisa dikeluarkan dari akun tanpa mengganggu yang lain. Bukan IMEI atau nomor HP. */
var Perangkat = {
  nama: '', TIAP: 6 * 36e5,
  id: function () { var a = this._id || bacaL('alat', ''); if (!/^[\w-]{8,40}$/.test(a)) { a = uid().slice(0, 16); simpanL('alat', a); } return this._id = a; },
  /** "Samsung SM-A546E · Chrome". Chrome di Android menyembunyikan tipe HP di userAgent, jadi ditanyakan lewat userAgentData. */
  kenali: function () {
    var s = this, u = navigator.userAgent, d = navigator.userAgentData, m = (/Android [^;)]*; ([^;)]+?)(?: Build|[;)])/.exec(u) || [])[1] || '', app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
      br = app ? 'Aplikasi' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg/.test(u) ? 'Edge' : /OPR|Opera/.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Browser',
      susun = function (x) { x = String(x || '').trim(); if (/^K$|^wv$/.test(x)) x = ''; s.nama = (/Android/.test(u) ? (/^SM-/.test(x) ? 'Samsung ' : '') + (x || 'HP Android') : /iPad/.test(u) || (IOS && !/iPhone|iPod/.test(u)) ? 'iPad' : IOS ? 'iPhone' : /Windows/.test(u) ? 'Komputer Windows' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : 'Komputer') + ' · ' + br; };
    susun(m); if (/Android/.test(u) && d && d.getHighEntropyValues) d.getHighEntropyValues(['model']).then(function (x) { if (x.model) susun(x.model); }, function () { });
  },
  catat: function () { simpanL('alat_t', Date.now()); },
  /** Beri tahu server tiap 6 jam pemakaian, di latar: untuk "terakhir dipakai", dan menandai sesi yang masuk sebelum v3.14. */
  lapor: function () { var s = this, n = Date.now(); if (!API.token || !Sesi.me || Sesi.me.id === 'DARURAT' || n - bacaL('alat_t', 0) < this.TIAP || n - (this._coba || 0) < 6e5) return; this._coba = n; this.minta('auth.perangkat', {}).catch(function () { }); },
  minta: function (aksi, isi) { var s = this, t = API.token; return API.panggil(aksi, Object.assign({ alat: this.id(), nama_alat: this.nama, perangkat: perangkat() }, isi), { diam: true, netral: true, ulang: 1 }).then(function (r) { if (r.token && (API.token === t || isi.semua)) Sesi.gantiToken(r.token); s.catat(); return r; }); },
  waktu: function (ms) { var h = function (x) { var d = new Date(x); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }, n = h(Date.now()) - h(ms); return n < 1 ? 'hari ini' : n === 1 ? 'kemarin' : n < 14 ? n + ' hari lalu' : this.tanggal(ms); },
  tanggal: function (ms) { var d = new Date(ms); return tgl(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2)); },
  isi: function (r) {
    if (r.darurat) return '<div class="kosong">' + ik('info') + '<b>Akun darurat tidak punya daftar perangkat</b></div>'; var s = this, lain = r.rows.filter(function (x) { return !x.ini; }).length;
    return '<p class="ket" style="margin-bottom:6px">HP hilang atau dipakai orang lain? Keluarkan dari sini, lalu ganti sandi Anda.</p>' + r.rows.map(function (x) { return '<div class="baris-k alat-r"><span class="ik-b' + (x.ini ? ' h' : ' s') + '">' + ik(/^(Komputer|Mac|Chromebook)/.test(x.nama) ? 'laptop' : 'hp') + '</span><span class="isi-penuh"><b>' + esc(x.nama) + '</b><span class="ket">' + (x.ini ? 'Sedang dipakai' : 'Terakhir dipakai ' + s.waktu(x.terakhir)) + ' • masuk ' + s.tanggal(x.masuk) + '</span></span>' + (x.ini ? '<span class="pil h">Perangkat ini</span>' : '<button type="button" class="btn kecil merah-m" data-keluarkan="' + esc(x.r) + '" aria-label="Keluarkan ' + esc(x.nama) + '">Keluarkan</button>') + '</div>'; }).join('')
      + '<button type="button" class="btn penuh" style="margin-top:14px" data-keluarkan="*">' + ik('logout') + 'Keluarkan semua perangkat lain</button><p class="ket" style="margin-top:10px">' + (lain ? '' : 'Belum ada perangkat lain yang tercatat. ') + 'Perangkat yang belum dibuka lagi sejak pembaruan ini belum tampil di daftar, tetapi ikut dikeluarkan oleh tombol di atas.</p>';
  },
  buka: function () {
    var s = this, l = lembar({ judul: 'Perangkat yang masuk', fokus: false, isi: '<div class="rangka" style="height:64px;margin-bottom:10px"></div><div class="rangka" style="height:64px"></div>', klik: function (e) {
      var b = e.target.closest('[data-keluarkan]'); if (!b || b.disabled) return; var k = b.dataset.keluarkan, semua = k === '*', nm = semua ? '' : $('b', b.closest('.alat-r')).textContent;
      tanya(semua ? 'Keluarkan semua perangkat lain?' : 'Keluarkan perangkat ini?', semua ? 'Hanya perangkat yang sedang Anda pakai ini yang tetap masuk. Yang lain harus memasukkan username dan sandi lagi.' : '<b style="font-weight:500">' + esc(nm) + '</b> langsung keluar dari akun Anda dan harus memasukkan username dan sandi lagi.', 'Keluarkan', 'merah').then(function (y) { if (!y || !l.el.isConnected) return; b.disabled = true; b.classList.add('sibuk'); s.minta('auth.perangkatKeluar', semua ? { semua: true } : { r: k }).then(function (r) { l.isi(s.isi(r)); roti(semua ? 'Semua perangkat lain sudah dikeluarkan.' : 'Perangkat dikeluarkan.', 'ok'); }, function (er) { b.disabled = false; b.classList.remove('sibuk'); roti(er.message, 'err'); if (er.code === 'NOT_FOUND') muat(); }); });
    } }), muat = function () { s.minta('auth.perangkat', { daftar: true }).then(function (r) { l.isi(s.isi(r)); }, function (er) { l.isi('<div class="kosong">' + ik('warning') + '<b>' + esc(er.message) + '</b></div>'); }); }; muat();
  }
};
Perangkat.kenali();

/* ------------------------------------------------------------ IndexedDB kecil */
var Kotak = {
  db: null, buka: function () { return this.db = this.db || new Promise(function (ok, no) { if (!window.indexedDB) return no(new Error('tidak didukung')); var r = indexedDB.open('sirekap-damkar', 1); r.onupgradeneeded = function () { ['antrean', 'gambar'].forEach(function (s) { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); },
  _: function (s, mode, fn) { return this.buka().then(function (db) { return new Promise(function (ok, no) { var t = db.transaction(s, mode), q = fn(t.objectStore(s)); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { no(t.error); }; }); }); },
  ambil: function (s, k) { return this._(s, 'readonly', function (o) { return o.get(k); }); }, simpan: function (s, k, v) { return this._(s, 'readwrite', function (o) { return o.put(v, k); }); }, buang: function (s, k) { return this._(s, 'readwrite', function (o) { return o.delete(k); }); }, semua: function (s) { return this._(s, 'readonly', function (o) { return o.getAll(); }); }, kosongkan: function (s) { return this._(s, 'readwrite', function (o) { return o.clear(); }); }
};

/* ------------------------------------------------------------ gambar: kompres + simpan di HP, diminta server cukup sekali */
var Gambar = {
  m: {}, tunggu: {}, daftar: null,
  /** Buka foto apa pun: cara browser dulu, lalu foto.js untuk HEIC, HEIF, dan RAW yang tidak dikenalnya. */
  bitmap: function (f) { var s = this; return this.dariBlob(f).catch(function () { return s.jenis(f).then(function (j) { return muatSkrip('js/foto.js').then(function () { return FotoLain.buka(f, j); }); }); }); },
  dariBlob: function (f) { var s = this, url = function () { var u = URL.createObjectURL(f), lepas = function () { setTimeout(function () { URL.revokeObjectURL(u); }, 3e4); }; return s.img(u).then(function (i) { lepas(); return i; }, function (e) { lepas(); throw e; }); }, bm = function () { return window.createImageBitmap ? createImageBitmap(f, { imageOrientation: 'from-image' }) : Promise.reject(); }; return f.size > 14e6 ? url().catch(bm) : bm().catch(url); },          // foto 50-200 MP lewat <img>: browser membukanya bertahap, tidak kehabisan memori
  /** Jenis berkas dari isinya, bukan dari namanya: sebagian HP mengirim HEIC tanpa keterangan jenis. */
  jenis: function (f) { return new Promise(function (ok) { var r = new FileReader(); r.onerror = function () { ok(''); }; r.onload = function () { var a = new Uint8Array(r.result), t = String.fromCharCode.apply(0, a); ok(t.slice(4, 8) === 'ftyp' ? /avi[fs]/.test(t.slice(8)) ? 'avif' : /he[iv][cxms]|mif1|msf1/.test(t.slice(8)) ? 'heic' : /crx /.test(t.slice(8)) ? 'raw' : 'video' : /^\xff\xd8/.test(t) ? 'jpeg' : /^(II\*|MM\0\*)/.test(t) ? 'raw' : /^%PDF/.test(t) ? 'pdf' : /^\x1aE\xdf\xa3/.test(t) ? 'video' : ''); }; r.readAsArrayBuffer(f.slice(0, 48)); }); },
  /* sisi terpanjang (px) dan ukuran yang dituju (byte) untuk foto laporan; dipilih Admin di Pengaturan */
  MUTU: { hemat: [1120, 125e3], seimbang: [1440, 230e3], tajam: [1600, 480e3] },
  /** Foto laporan: diperkecil lalu ditekan sampai ukurannya pas, sekaligus membuat gambar kecil. {data, kecil} */
  foto: function (f) {
    var m = this.MUTU[(Sesi.boot && Sesi.boot.set || {}).FOTO_MUTU] || this.MUTU.seimbang, s = this; return this.bitmap(f).then(function (b) {
      var c = s.kanvas(b, m[0]), q = .78, d = c.toDataURL('image/jpeg', q), isi = function () { return d.length * .75; }; while (isi() > m[1] && q > .58) { q -= .07; d = c.toDataURL('image/jpeg', q); } if (isi() > m[1] * 1.3) { c = s.kanvas(c, Math.max(900, Math.round(m[0] * .82))); d = c.toDataURL('image/jpeg', q); }
      if (b.close) b.close(); return { data: d, kecil: s.versiKecil(c), sidik: Sidik.hitung(c) };
    });
  },
  /** Gambar kecil dengan bentuk yang sama seperti fotonya, jadi tempatnya di kertas langsung pas. (Sebelum v3.15 selalu dipotong persegi 160 x 160.) */
  versiKecil: function (c) { return this.kanvas(c, 320).toDataURL('image/jpeg', .7); },
  kanvas: function (b, maks, bening) { var w = b.naturalWidth || b.width, h = b.naturalHeight || b.height, s = Math.min(1, maks / Math.max(w, h)), c = document.createElement('canvas'), g; c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); g = c.getContext('2d'); if (!bening) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); return c; },
  img: function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('Gambar tidak bisa dibaca.')); }; i.src = src; }); },
  kompres: function (f, maks, q, jenis) { var s = this; return this.bitmap(f).then(function (b) { var c = s.kanvas(b, maks, jenis === 'image/png'); if (b.close) b.close(); return c.toDataURL(jenis || 'image/jpeg', q || .8); }); },
  /* Foto besar di HP dibatasi 120 yang terakhir dilihat; yang lebih lama diambil lagi dari Drive bila dibuka. */
  BATAS: 120, pakai: function (f) { var s = this, a = this.urut = this.urut || bacaL('foto_p', []), i = a.indexOf(f); if (i > -1) a.splice(i, 1); a.push(f); if (a.length > 40) delete this.m['p_' + a[a.length - 41]]; while (a.length > this.BATAS) { var x = a.shift(); delete s.m['p_' + x]; Kotak.buang('gambar', 'p_' + x).catch(function () { }); } this.catat(); }, catat: debounce(function () { simpanL('foto_p', Gambar.urut || []); }, 800),
  /** Gambar kecil: minta berkelompok, simpan permanen di HP. Yang tidak dipakai lagi dilepas dari memori, bukan dari HP. */
  kecil: function (f, k) { var key = 'k_' + f, s = this; if (this.m[key]) return Promise.resolve(this.m[key]); return this.tunggu[key] = this.tunggu[key] || Kotak.ambil('gambar', key).catch(function () { }).then(function (v) { return v || Promise.resolve(s.kg[k]).then(function () { return s.m[key] || new Promise(function (ok) { if (!s.daftar) { s.daftar = []; setTimeout(function () { s._kelompok(); }, 30); } s.daftar.push([f, k, ok]); }); }); }).then(function (v) { delete s.tunggu[key]; if (v) { s.m[key] = v; s.longgar(); } return v; }); },
  longgar: function () { if ((this.nk = (this.nk || 0) + 1) < 100) return; this.nk = 0; var a = Object.keys(this.m).filter(function (x) { return /^k_/.test(x); }), i; for (i = 0; i < a.length - 500; i++) delete this.m[a[i]]; },
  _kelompok: function () { var q = this.daftar; this.daftar = null; while (q && q.length) (function (p) { API.panggil('foto.kecil', { daftar: p.map(function (x) { return [x[0], x[1]]; }) }, { diam: true, ulang: 1 }).then(function (r) { p.forEach(function (x) { var v = r[x[0]] || ''; x[2](v); if (v) Kotak.simpan('gambar', 'k_' + x[0], v).catch(function () { }); }); }, function () { p.forEach(function (x) { x[2](''); }); }); })(q.splice(0, q.length > 36 ? 24 : 12)); },
  /** Laporan yang belum pernah dibuka di HP ini: gambar kecilnya diminta bersamaan dengan isinya, jadi tidak saling menunggu. kg[id] = permintaan yang berjalan. */
  kg: {}, laporan: function (ids) {
    var s = this, a = ids.filter(function (id) { return id && !s.kg[id] && !Data.punya('lap.get', { id: id }); }), p; if (!a.length || !API.token || navigator.onLine === false) return;
    p = API.panggil('foto.kecil', { kg: a }, { diam: true, ulang: 0 }).then(function (r) { Object.keys(r || {}).forEach(function (f) { if (r[f]) s.simpanLokal(f, r[f]); }); }, function () { }); a.forEach(function (id) { s.kg[id] = p; });
  },
  /* Foto besar: yang diperlukan bersamaan dibagi ke paling banyak 4 permintaan, masing-masing sampai 6 foto. Server lama yang belum mengenal foto.banyak dilayani satu per satu.
     nanti = disiapkan di latar: hanya berjalan saat tidak ada foto lain yang ditunggu. */
  antri: [], jalan: 0, satu: false, segera: {},
  _besar: function (f, k, nanti) { var s = this; return new Promise(function (ok, no) { s.antri.push({ f: f, k: k, ok: ok, no: no, nanti: nanti }); s._jadwal(); }); },
  _jadwal: function () { var s = this; if (!this.jt) this.jt = setTimeout(function () { s.jt = 0; s._ambil(); }, 20); },
  _ambil: function () {
    var s = this, maks = this.satu ? 8 : 4, q = this.antri.filter(function (x) { return !x.nanti || s.segera[x.f]; }), latar = !q.length, p, usai = function () { s.jalan--; s._ambil(); }; if (latar) { if (this.jalan) return; q = this.antri.slice(0, 4); }
    while (q.length && this.jalan < maks) { p = q.splice(0, this.satu ? 1 : latar ? 4 : Math.min(6, Math.ceil(q.length / (maks - this.jalan)))); this.antri = this.antri.filter(function (x) { return p.indexOf(x) < 0; }); this.jalan++; this._minta(p).then(usai, usai); if (latar) break; }
  },
  _minta: function (p) {
    var s = this, satu = function (x) { return API.panggil('foto.ambil', { id_foto: x.f, id_kegiatan: x.k }, { diam: true }).then(x.ok, x.no); }; if (p.length < 2) return satu(p[0]);
    return API.panggil('foto.banyak', { daftar: p.map(function (x) { return [x.f, x.k]; }) }, { diam: true, batas: 60000 }).then(function (r) { return Promise.all(p.filter(function (x) { if (r[x.f]) x.ok(r[x.f]); return !r[x.f]; }).map(satu)); }, function (e) { if (e.code === 'JARINGAN' || e.code === 'AUTH_REQUIRED') return p.forEach(function (x) { x.no(e); }); if (/versi lama/.test(e.message)) s.satu = true; return Promise.all(p.map(satu)); });
  },
  /** Hemat data, 2G, atau offline: tidak mengambil apa pun yang belum diminta. */
  hemat: function () { var n = navigator.connection || {}; return navigator.onLine === false || API.putus || !!n.saveData || /2g/.test(n.effectiveType || ''); },
  /** Laporan teratas di layar disiapkan di latar: isi dan gambar kecil 6 laporan, lalu foto besar 3 laporan pertama. Saat ditekan sudah ada. */
  depan: {}, duluan: function (rows) {
    var s = this, a = rows.slice(0, 6).filter(function (r) { return r.jf && !s.depan[r.id]; }), b; if (!a.length || document.hidden || !API.token || this.hemat()) return; a.forEach(function (r) { s.depan[r.id] = 1; }); b = a.map(function (r) { return r.id; }); this.laporan(b);
    b.map(function (id) { var p = { id: id }, d = Data.punya('lap.get', p); return d ? Promise.resolve(d) : Data._net('lap.get', p, Data.k('lap.get', p), true); }).slice(0, 3).forEach(function (p) { p.then(function (d) { if (d) s.siapkan(d); }, function () { }); });
  },
  /** Foto besar pertama dari laporan yang sedang dibuka, supaya langsung tajam saat diketuk atau dibuka di Live Preview. */
  siapkan: function (d) { var s = this; if (!d || !d.foto || this.hemat()) return; d.foto.filter(function (f) { return f.aktif; }).slice(0, 4).forEach(function (f) { s.penuh(f.id, d.id, true).catch(function () { }); }); },
  penuh: function (f, k, nanti) { var key = 'p_' + f, s = this; if (this.m[key]) return Promise.resolve(this.m[key]); if (!nanti) { this.segera[f] = 1; if (this.antri.length) this._jadwal(); } return this.tunggu[key] = this.tunggu[key] || Kotak.ambil('gambar', key).catch(function () { }).then(function (v) { return v || s._besar(f, k, nanti).then(function (d) { Kotak.simpan('gambar', key, d).catch(function () { }); return d; }); }).then(function (v) { delete s.tunggu[key]; s.m[key] = v; s.pakai(f); return v; }, function (e) { delete s.tunggu[key]; throw e; }); },
  /** Arah foto menurut EXIF (1 = sudah tegak). Foto dari aplikasi ini selalu 1; foto hasil migrasi bisa masih mentah dari kamera HP. */
  arah: function (d) {
    var i = d.indexOf(','), s, p, j; if (!/jpe?g/.test(d.slice(0, i))) return 1; try { s = atob(d.slice(i + 1, i + 1 + 87384)); } catch (e) { return 1; } var u = function (o, kc) { var a = s.charCodeAt(o), b = s.charCodeAt(o + 1); return kc ? b << 8 | a : a << 8 | b; };
    for (p = 2; p < s.length - 12 && s.charCodeAt(p) === 255;) { var t = s.charCodeAt(p + 1); if (t === 218) return 1; if (t === 225 && s.substr(p + 4, 4) === 'Exif') { var o = p + 10, kc = s.substr(o, 2) === 'II', q = o + (kc ? u(o + 4, 1) : u(o + 6, 0)), n = u(q, kc); for (j = 0; j < n && j < 60; j++) if (u(q + 2 + j * 12, kc) === 274) { var v = u(q + 10 + j * 12, kc); return v > 0 && v < 9 ? v : 1; } return 1; } p += 2 + u(p + 2, 0); } return 1;
  },
  simpanLokal: function (f, kecil, penuh) { this.m['k_' + f] = kecil; Kotak.simpan('gambar', 'k_' + f, kecil).catch(function () { }); if (penuh) { Kotak.simpan('gambar', 'p_' + f, penuh).catch(function () { }); this.pakai(f); } },
  profil: function (id, foto) { if (!foto) return Promise.resolve(''); var key = 'u_' + foto, s = this; if (this.m[key]) return Promise.resolve(this.m[key]); return this.tunggu[key] = this.tunggu[key] || Kotak.ambil('gambar', key).catch(function () { }).then(function (v) { return v || API.panggil('profil.foto', { uid: id }, { diam: true }).then(function (d) { if (d) Kotak.simpan('gambar', key, d).catch(function () { }); return d; }); }).then(function (v) { delete s.tunggu[key]; s.m[key] = v; return v; }, function () { delete s.tunggu[key]; return ''; }); },
  /** Isi semua <… data-foto="id|kegiatan"> / data-profil="id|foto" yang terlihat. */
  pasang: function (r) { $$('[data-foto]', r).forEach(function (e) { var p = e.dataset.foto.split('|'); e.removeAttribute('data-foto'); if (!p[0]) return; Gambar.kecil(p[0], p[1]).then(function (v) { if (v) e.innerHTML = '<img alt="" src="' + v + '">'; }); }); $$('[data-profil]', r).forEach(function (e) { var p = e.dataset.profil.split('|'); e.removeAttribute('data-profil'); if (!p[1]) return; Gambar.profil(p[0], p[1]).then(function (v) { if (v) e.innerHTML = '<img alt="" src="' + v + '">'; }); }); },
  bersih: function () { this.m = {}; this.urut = []; this.kg = {}; this.depan = {}; this.segera = {}; this.satu = false; simpanL('foto_p', null); Kotak.kosongkan('gambar').catch(function () { }); }
};
function avatar(u, k) { var g = u.foto && Gambar.m['u_' + u.foto]; if (g) return '<span class="bulat ' + (k || '') + '"><img alt="" src="' + g + '"></span>'; return '<span class="bulat ' + (k || '') + '" data-profil="' + esc((u.id || '') + '|' + (u.foto || '')) + '">' + esc(inisial(u.nama)) + '</span>'; }

/* ------------------------------------------------------------ router: klik terasa seketika
   Halaman yang sedang dibuka disimpan di riwayat browser (history.state), bukan di alamat. Address bar hanya
   menampilkan alamat situs; tombol Kembali, Maju, dan muat ulang tetap bekerja.
   Semua perpindahan melewati jaga(). Ini pengaman tampilan; datanya dijaga server di setiap permintaan (Core.gs). */
var Halaman = {}, Simpanan = {};
var Router = {
  kini: null, seq: 0, gulir: {}, jalur: 'beranda',
  /* Dipakai tautan WhatsApp/Email dan pintasan HP. Hanya halaman ini yang bisa dibuka dari address bar, dan perannya tetap diperiksa. */
  LUAR: ['input', 'daftar', 'pratinjau', 'arsip', 'dokumen', 'kuisioner'],
  pecah: function (s) { s = String(s || '').replace(/^#?\/?/, ''); var i = s.indexOf('?'), q = {}; if (i > -1) new URLSearchParams(s.slice(i + 1)).forEach(function (v, k) { q[k] = v; }); return { id: (i > -1 ? s.slice(0, i) : s) || 'beranda', q: q }; },
  urai: function () { return this.pecah(this.jalur); },
  tujuanAwal: function () { var r = this.urai(); return r.id === 'masuk' || r.id === 'ganti-sandi' || !Halaman[r.id] ? { id: 'beranda', q: {} } : r; },
  tulis: function (s, ganti) { this.jalur = s; try { history[ganti ? 'replaceState' : 'pushState']({ r: s }, '', location.href.split('#')[0]); } catch (e) { } },   // iPhone membatasi 100 catatan riwayat per 30 detik; halamannya tetap dibuka
  /** Pindah halaman: ke('daftar'), ke('input', {id: 1}), atau ke('daftar?f=bagi'). */
  ke: function (id, q) { var s = (id.replace(/^#?\/?/, '') || 'beranda') + (q && Object.keys(q).length ? '?' + new URLSearchParams(q) : ''); if (this.jalur === s) return this.tampil(); this.tulis(s); this.nanti(); },
  ganti: function (s) { this.tulis(s, true); this.pindah(); },
  nanti: function () { this.balik = true; clearTimeout(this._n); this._n = setTimeout(function () { Router.pindah(); }, 0); },
  pindah: function () { this.tampil(); window.dispatchEvent(new CustomEvent('pindah')); },
  mulai: function () {
    var st = history.state, i = location.href.indexOf('#'), h = i < 0 ? '' : location.href.slice(i); if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; window.addEventListener('popstate', function (e) { Router.datang(e.state); });
    this.tulis(h ? this.dariLuar(h) || 'beranda' : st && typeof st.r === 'string' ? st.r : 'beranda', true); this.tampil(); if (h) this.kabarTolak(h);
  },
  dariLuar: function (h) { return /^#\/./.test(h) && this.LUAR.indexOf(this.pecah(h).id) > -1 ? h.slice(2) : ''; },
  kabarTolak: function (h) { if (API.token && /^#\/./.test(h) && !this.dariLuar(h) && !/^(beranda|masuk)$/.test(this.pecah(h).id)) roti('Halaman hanya bisa dibuka lewat menu.', 'err'); },
  /** Tombol Kembali/Maju, atau alamat yang diketik saat aplikasi terbuka. Ketikan langsung dibersihkan dan halaman tidak berpindah. */
  datang: function (st) {
    var i = location.href.indexOf('#'), h = i < 0 ? '' : location.href.slice(i), t; if (h) { t = this.dariLuar(h); if (t && t !== this.jalur && !Layar.kunci) { this.tulis(t, true); return this.nanti(); } this.tulis(this.jalur, true); return this.kabarTolak(h); }
    if (!st || typeof st.r !== 'string' || st.r === this.jalur) return; this.jalur = st.r; this.nanti();
  },
  /** Penjaga halaman. '' = boleh; selain itu nama halaman pengganti. Dipanggil sebelum kode halaman dan datanya disentuh. */
  jaga: function (id) {
    if (!API.token) return id === 'masuk' ? '' : 'masuk';
    if (Sesi.me && Sesi.me.wajibGanti) return id === 'ganti-sandi' ? '' : 'ganti-sandi';
    return id !== 'masuk' && Sesi.boleh(id) ? '' : 'beranda';
  },
  /** Peran belum diketahui (data sesi di HP ini terhapus): tanyakan ke server dulu, jangan menebak. */
  tanyaPeran: function () {
    var s = this; if (this._tp) return; this._tp = true; API.panggil('auth.boot', {}, { ulang: 1 }).then(function (b) { s._tp = false; Sesi.pasang(b); s.tampil(); }, function (e) { s._tp = false; if (!API.token) return; Shell.siap = false; $('#app').className = ''; $('#app').innerHTML = '<div class="kartu kosong" style="margin:24px">' + ik('warning') + '<b>' + esc(e.message) + '</b><button class="btn utama-b" data-g="ulang">' + ik('refresh') + 'Coba lagi</button></div>'; });
  },
  tampil: function () {
    if (Layar.kunci) { if (this.jalur !== Layar.jalur) this.tulis(Layar.jalur); return; }   // tombol kembali tidak membatalkan unggahan
    if (API.token && !Sesi.boot) return this.tanyaPeran();
    var r = this.urai(), h = Halaman[r.id], lain = this.jaga(r.id);
    if (lain) { if (lain === 'masuk') this.sesudahMasuk = this.jalur; else if (lain === 'beranda' && r.id !== 'masuk') roti(Sesi.disembunyikan(r.id) ? 'Menu ini sedang disembunyikan Admin.' : 'Menu ini tidak tersedia untuk peran Anda.', 'err'); return this.ganti(lain); }
    $$('.lembar').forEach(function (x) { x.remove(); }); document.body.style.overflow = ''; document.body.classList.remove('ada-lembar'); if (this.kini) { this.gulir[this.kini.id] = scrollY; if (this.kini.h.pergi) this.kini.h.pergi(this.kini); }
    var c = this.kini = { id: r.id, q: r.q, h: h, seq: ++this.seq, st: Simpanan[r.id] = Simpanan[r.id] || {}, basi: function () { return c.seq !== Router.seq; } }; Shell.tutupMenu(); if (h.penuh) { Shell.siap = false; $('#app').className = ''; $('#app').innerHTML = ''; } else Shell.pasang(c); this._gambar(c, false);
  },
  _gambar: function (c, diam) {
    c = c._asli || c; var tuju = c.h.penuh ? $('#app') : $('#isi'), el = document.createElement('div'), selesai = false, n = c.gb = (c.gb || 0) + 1, usang = function () { return c.basi() || c.gb !== n; }; el.className = 'hal'; var gk = window.Masuk && !c.h.penuh;
    // tiap gambar menulis ke elemennya sendiri; gambar yang sudah disusul gambar lebih baru dibuang (ketukan cepat antar tab)
    var cx = new Proxy(c, { get: function (t, k) { return k === 'el' ? el : k === '_asli' ? t : t[k]; }, set: function (t, k, v) { if (k !== 'el' && !usang()) t[k] = v; return true; } });
    var tk = !diam && setTimeout(function () { if (!selesai && !usang()) { tuju.innerHTML = '<div class="hal rgk">' + Adegan.html('muat', 'Memuat data…') + '<div class="rangka" style="height:88px;margin-bottom:14px"></div><div class="rangka" style="height:180px;margin-bottom:14px"></div><div class="rangka" style="height:120px"></div></div>'; } }, 90);
    var pr; try { pr = Promise.resolve(c.h.render(cx)); } catch (e) { pr = Promise.reject(e); }
    return pr.then(function () { selesai = true; clearTimeout(tk); if (usang()) return; c.el = el; var y = scrollY, blk = Router.balik, lm = gk && diam ? Masuk.potret() : null; tuju.classList.remove('dim'); tuju.replaceChildren(el); Gambar.pasang(el); if (c.h.siap) c.h.siap(c); if (diam) window.scrollTo(0, y); else window.scrollTo(0, Router.balik ? Router.gulir[c.id] || 0 : 0); Router.balik = false; if (gk) { if (diam) Masuk.susul(el, lm); else Masuk.hal(el, blk); if (c.id === 'beranda') Masuk.skp(el); } document.dispatchEvent(new CustomEvent('halaman', { detail: c.id })); }, function (e) { selesai = true; clearTimeout(tk); if (usang()) return; tuju.classList.remove('dim'); if (e.code === 'AUTH_REQUIRED') return; if (!(e instanceof GalatApi)) console.error(e); tuju.innerHTML = e.code === 'TAHUN_KUNCI' ? Kunci.kartu(e) : '<div class="kartu kosong">' + (e.code === 'JARINGAN' ? Adegan.html('ksg jeda', '', 'radio') : ik('warning')) + '<b>' + esc(e.message) + '</b><button class="btn utama-b" data-g="ulang">' + ik('refresh') + 'Coba lagi</button></div>'; });
  },
  segarkanDiam: debounce(function () { var c = Router.kini; Router.tunda = false; if (c && $('.lembar')) { Router.tunda = true; return; } if (!c || c.h.penuh || c.tahan || (typeof c.h.tanpaSegar === 'function' ? c.h.tanpaSegar(c) : c.h.tanpaSegar)) return; var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('#isi') && $('#isi').contains(a)) return; Router._gambar(c, true); }, 120),
  muatUlang: function () { var c = this.kini; if (!c) return Promise.resolve(); var i = $('#isi'); if (i) i.classList.add('dim'); return this._gambar(c, true); }
};
/* niat: jari/kursor menyentuh tautan -> data halaman diambil lebih dulu */
var niat = {}; ['pointerover', 'pointerdown', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('[data-ke]'); if (!a || !API.token) return; var hs = a.dataset.ke; if (Date.now() - (niat[hs] || 0) < 20000) return; niat[hs] = Date.now(); var r = Router.pecah(hs), h = Halaman[r.id]; if (Sesi.boleh(r.id) && h.muat) Data.duluan(h.muat(r.q), true); }, { passive: true }); });
/* satu pendengar untuk seluruh aplikasi: data-a = aksi halaman, data-g = aksi umum */
document.addEventListener('click', function (e) { var g = e.target.closest('[data-g]'); if (g && Umum[g.dataset.g]) { e.preventDefault(); Umum[g.dataset.g](g, e); return; } var a = e.target.closest('[data-a]'), c = Router.kini; if (!a || !c || a.closest('.lembar') || !c.h.aksi || !c.h.aksi[a.dataset.a]) return; if (a.tagName !== 'A') e.preventDefault(); c.h.aksi[a.dataset.a](a, c, e); });
/* data-ke = pindah halaman. Bukan href, supaya alamat halaman tidak muncul di address bar maupun saat kursor diarahkan ke menu. Di window: paling akhir, sesudah pendengar lain sempat membatalkannya. */
window.addEventListener('click', function (e) { var a = !e.defaultPrevented && e.target.closest && e.target.closest('[data-ke]'); if (a) Router.ke(a.dataset.ke); });
document.addEventListener('keydown', function (e) { var t = e.target; if (t.matches && ((e.key === 'Enter' && t.matches('[data-ke]')) || ((e.key === 'Enter' || e.key === ' ') && t.matches('[data-a][tabindex]')))) { e.preventDefault(); t.click(); } });
var Umum = { ulang: function () { Router.tampil(); }, menu: function () { Shell.bukaMenu(); }, 'tutup-menu': function () { Shell.tutupMenu(); }, kembali: function () { if (Router.seq > 1 && history.length > 1) history.back(); else Router.ke('beranda'); }, sinkron: function () { Sinkron.jalan(); }, tema: function (b) { Tema.atur(b.dataset.t); }, huruf: function (b) { Huruf.atur(b.dataset.t); }, 'tema-ganti': function () { Tema.atur(Tema.gelap() ? 'terang' : 'gelap'); roti('Mode ' + Tema.pilihan() + ' aktif di HP ini.', 'ok', { label: 'Ikuti HP', fn: function () { Tema.atur('oto'); roti('Tampilan mengikuti pengaturan HP.', 'ok'); } }); }, keluar: function () { tanya('Keluar dari aplikasi?', Antrean.n ? '<b>' + Antrean.n + ' laporan masih menunggu dikirim.</b> Laporan itu tetap tersimpan di HP ini dan dikirim setelah Anda masuk lagi.' : 'Data di HP ini akan dibersihkan.', 'Keluar').then(function (y) { if (y) (window.GenSkp ? GenSkp.tutup() : Promise.resolve()).then(function () { Sesi.keluar(); }); }); } };
