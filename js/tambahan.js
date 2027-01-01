/* ==========================================================================
   tambahan.js — animasi pemadam, tombol ke atas, filter rentang waktu,
   pop up lonceng, menu cepat, bagikan laporan, dan lihat/unduh foto. (v3.3, v3.4)
   ========================================================================== */

/* ------------------------------------------------------------ animasi pemadam menyemprot api */
var Adegan = {
  svg: '<svg viewBox="0 0 260 120" fill="none"><path class="ad-t" d="M14 108H246" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>' +
    '<g class="ad-api"><path class="ad-l l1" d="M206 107c-19 0-29-12-29-27 0-12 8-18 12-28 3 7 6 9 9 10 0-14 6-25 17-34-1 13 3 19 10 27 7 7 11 14 11 24 0 16-12 28-30 28Z" fill="#F97316"/><path class="ad-l l2" d="M206 107c-13 0-20-8-20-18 0-9 6-13 9-20 3 5 5 6 7 7 1-9 4-15 10-21 0 8 3 12 7 17 4 5 7 10 7 17 0 11-8 18-20 18Z" fill="#FFB02E"/><path class="ad-l l3" d="M206 107c-7 0-11-5-11-11 0-6 4-9 6-13 3 4 5 5 6 3 1 0 2-3 3-6 5 5 8 9 8 15 0 7-5 12-12 12Z" fill="#FFF3C4"/></g>' +
    '<g class="ad-asap" fill="currentColor"><circle cx="190" cy="34" r="6"/><circle cx="212" cy="26" r="8"/><circle cx="228" cy="36" r="5"/></g>' +
    '<path class="ad-slang" d="M12 107C22 95 36 110 47 98S58 78 72 73" stroke="#E8590C" stroke-width="6" stroke-linecap="round"/>' +
    '<path class="ad-air a1" d="M102 58C132 40 164 50 194 84" stroke="#5ABCFF" stroke-width="7" stroke-linecap="round"/><path class="ad-air a2" d="M102 60C130 48 160 58 188 92" stroke="#CBE6FF" stroke-width="3.5" stroke-linecap="round"/><g class="ad-tetes" fill="#5ABCFF"><circle cx="110" cy="66" r="3"/><circle cx="110" cy="66" r="2.200"/></g><g class="ad-kilau" fill="#FFD27F"><path d="M176 58 179 65 186 68 179 71 176 78 173 71 166 68 173 65Z"/><path d="M212 40 214.500 46 220.500 48.500 214.500 51 212 57 209.500 51 203.500 48.500 209.500 46Z"/><path d="M236 66 238 71 243 73 238 75 236 80 234 75 229 73 234 71Z"/></g>' +
    '<g class="ad-org"><path d="M46 107V88L56 86 57 107Z" fill="#26304A"/><path d="M60 107 60 86 72 88 74 107Z" fill="#26304A"/><path d="M43 107H58V102H46Q43 103 43 107ZM60 107H77Q77 103 74 102H60Z" fill="#141C27"/><path d="M45 60C45 53 50 49 58 49H64C71 49 75 53 75 60L74 90H45Z" fill="#FFB02E"/><path d="M45 77H75V83H45Z" fill="#F8FAFC"/><path d="M45 79H75V81H45Z" fill="#94A3B8"/><path d="M57 49H63V77H57Z" fill="#E08C00"/><path d="M53 58C58 66 68 70 80 66L99 60" stroke="#F59E0B" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M83 65 88 63.5" stroke="#F8FAFC" stroke-width="10"/><circle cx="96" cy="61" r="5.5" fill="#26304A"/><path d="M90 57 106 53 108 61 92 66Z" fill="#64748B"/><path d="M104 52 110 50.500 112.500 60.500 106.500 62Z" fill="#CBD5E1"/>' +
    '<path d="M52 34H70V43C70 48 66 51 61 51S52 48 52 43Z" fill="#F2C09A"/><path d="M66 40.500V42.500" stroke="#26304A" stroke-width="2.200" stroke-linecap="round"/><path d="M64 46.500C66 47 67.500 46.500 68.500 45.500" stroke="#9A5B34" stroke-width="1.600" stroke-linecap="round"/><path d="M47 35C47 23 53 17 61 17S74 23 74 33L80 35.500Q81 38 78 38H50Q44 39 42 36Q43 34 47 35Z" fill="#DC2626"/><path d="M58 17C59 15 64 15 65 18L66 33H57Z" fill="#B91C1C"/><path d="M66 25H73V32Q69.500 35 66 32Z" fill="#FFB02E"/></g></svg>',
  html: function (k, teks, s) { if (k === 'muat' && this.ganti) s = this.ganti(); s = this.S && this.S[s] ? s : ''; return '<div class="adegan ' + (k || '') + (s ? ' ad-' + s : '') + '" aria-hidden="true">' + (s ? this.S[s] : this.svg) + (teks ? '<span>' + esc(teks) + '</span>' : '') + '</div>'; },
  /** Layar tunggu yang baru muncul bila proses lebih dari 0,25 detik. Mengembalikan fungsi penutup. */
  tunggu: function (teks) { var e = null, t = setTimeout(function () { e = document.createElement('div'); e.className = 'tunggu'; e.setAttribute('role', 'status'); e.innerHTML = '<div>' + Adegan.html('bsr') + '<b>' + esc(teks) + '</b></div>'; document.body.appendChild(e); }, 250); return function () { clearTimeout(t); if (e) e.remove(); e = null; }; }
};

/* ------------------------------------------------------------ tombol ke atas dan ke bawah: satu ketukan
   Tempatnya tetap (atas di atas, bawah di bawah), jadi ketukan kedua yang terlalu cepat tidak mengenai tombol yang lain. */
(function () {
  var w = document.createElement('div'), raf = 0, jaga = 0, d = document.documentElement; w.className = 'gulir'; w.innerHTML = '<button type="button" class="ke-atas" hidden aria-label="Ke paling atas">' + ik('up') + '</button><button type="button" class="ke-bawah" hidden aria-label="Ke paling bawah">' + ik('down') + '</button>'; document.body.appendChild(w);
  var a = w.firstChild, b = w.lastChild, ujung = function () { return Math.max(0, d.scrollHeight - innerHeight); }, cek = function () { raf = 0; a.hidden = scrollY < 420; b.hidden = ujung() - scrollY < 420; }, nanti = function () { if (!raf) raf = requestAnimationFrame(cek); }, henti = function () { clearInterval(jaga); jaga = 0; };
  window.addEventListener('scroll', nanti, { passive: true }); window.addEventListener('resize', nanti); document.addEventListener('halaman', cek); if (window.ResizeObserver) new ResizeObserver(nanti).observe(document.body);
  var ke = function (y) { var j = Math.abs(scrollY - y); window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches || j > 12000 ? 'auto' : 'smooth' }); };
  a.addEventListener('click', function () { henti(); ke(0); });
  /* Tinggi daftar panjang baru pasti setelah barisnya tampil, jadi ujungnya diperiksa lagi begitu gulirannya berhenti. */
  b.addEventListener('click', function () { henti(); ke(ujung()); var y = -1, n = 0; jaga = setInterval(function () { if (++n > 30) return henti(); if (Math.abs(scrollY - y) < 1) { if (ujung() - scrollY < 2) return henti(); window.scrollTo(0, ujung()); } y = scrollY; }, 110); });
  ['touchstart', 'wheel', 'keydown'].forEach(function (n) { window.addEventListener(n, function (e) { if (jaga && !(e.target.closest && e.target.closest('.gulir'))) henti(); }, { passive: true }); });
})();

/* ------------------------------------------------------------ rentang waktu */
var Rentang = {
  P: [['', 'Semua'], ['hari', 'Hari ini'], ['7', '7 hari'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['tahun', 'Tahun ini']],
  /** Di dalam folder tahun (th): tahun berjalan memakai pilihan yang sama, tahun lama memakai nama bulan. */
  pilihan: function (th) {
    var h = hariIni(); if (!th) return this.P; if (th === h.slice(0, 4)) return this.P.filter(function (p) { return p[0] !== 'tahun' && (p[0] !== 'lalu' || h.slice(5, 7) !== '01'); });
    return [['', 'Semua']].concat(BLN.map(function (b, i) { return [th + '-' + ('0' + (i + 1)).slice(-2), b.slice(0, 3)]; }));
  },
  batas: function (th) { var h = hariIni(); return th ? 'min="' + th + '-01-01" max="' + (th + '-12-31' < h ? th + '-12-31' : h) + '"' : ''; },
  hitung: function (k) { if (/^\d{4}-\d\d$/.test(k)) return { dari: k + '-01', sampai: k + '-' + new Date(Number(k.slice(0, 4)), Number(k.slice(5)), 0).getDate() }; var h = hariIni(), y = Number(h.slice(0, 4)), m = Number(h.slice(5, 7)), dua = function (n) { return ('0' + n).slice(-2); }; if (k === 'hari') return { dari: h, sampai: h }; if (k === '7') return { dari: geserHari(-6), sampai: h }; if (k === 'bulan') return { dari: h.slice(0, 8) + '01', sampai: h }; if (k === 'lalu') { if (--m < 1) { m = 12; y--; } return { dari: y + '-' + dua(m) + '-01', sampai: y + '-' + dua(m) + '-' + dua(new Date(y, m, 0).getDate()) }; } if (k === 'tahun') return { dari: y + '-01-01', sampai: h }; return { dari: '', sampai: '' }; },
  kunci: function (f, th) { if (!f || (!f.dari && !f.sampai)) return ''; var s = this, k = this.pilihan(th).slice(1).filter(function (p) { var x = s.hitung(p[0]); return x.dari === f.dari && x.sampai === f.sampai; })[0]; return k ? k[0] : 'atur'; },
  teks: function (f) { return f.dari && f.sampai ? f.dari === f.sampai ? tgl(f.dari) : (f.dari.slice(0, 4) === f.sampai.slice(0, 4) ? tgl(f.dari).slice(0, -5) : tgl(f.dari)) + ' – ' + tgl(f.sampai) : f.dari ? 'Sejak ' + tgl(f.dari) : 'Sampai ' + tgl(f.sampai); },
  html: function (f, th) { var k = this.kunci(f, th); return '<div class="keping-b rentang" role="group" aria-label="Rentang waktu">' + this.pilihan(th).map(function (p) { return '<button class="keping' + (p[0] === k ? ' aktif' : '') + '" data-a="rentang" data-r="' + p[0] + '" aria-pressed="' + (p[0] === k) + '">' + p[1] + '</button>'; }).join('') + this.tombol(k === 'atur' ? f : null) + '</div>'; },
  tombol: function (f) { return '<button class="keping tgl' + (f ? ' aktif' : '') + '" data-a="rentang" data-r="atur" aria-pressed="' + !!f + '">' + ik('calendar') + (f ? this.teks(f) : 'Pilih tanggal') + '</button>'; },
  /** Dipanggil aksi 'rentang' halaman. ok({dari, sampai}) menerapkan pilihan. */
  klik: function (b, f, ok, th) { if (b.dataset.r === 'atur') this.pilih(f, ok, th); else ok(this.hitung(b.dataset.r)); },
  pilih: function (f, ok, th) { f = f || {}; var mx = this.batas(th) || 'max="' + hariIni() + '"'; lembar({ judul: 'Rentang Waktu', isi: '<div class="dua">' + medan({ n: 'dari', l: 'Dari tanggal', t: 'date', v: f.dari, attr: mx }) + medan({ n: 'sampai', l: 'Sampai tanggal', t: 'date', v: f.sampai || (th && th < hariIni().slice(0, 4) ? th + '-12-31' : hariIni()), attr: mx }) + '</div>', tombol: [{ t: 'Batal' }, { t: 'Terapkan', k: 'utama-b', fn: function (l) { var v = nilaiForm(l.badan), x; if (!v.dari) { galatForm(l.badan, { message: 'Isi tanggal awal.', fields: { dari: 'Wajib diisi.' } }); return false; } v.sampai = v.sampai || (th && th < hariIni().slice(0, 4) ? th + '-12-31' : hariIni()); if (v.dari > v.sampai) { x = v.dari; v.dari = v.sampai; v.sampai = x; } ok({ dari: v.dari, sampai: v.sampai }); } }] }); },
  /** Pilihan yang aktif digeser ke tengah baris, tanpa menggeser halaman. */
  siap: function (r) { $$('.rentang', r).forEach(function (w) { var a = $('.aktif', w); if (a) w.scrollLeft = a.offsetLeft - w.offsetLeft - (w.clientWidth - a.offsetWidth) / 2; }); }
};

/* ------------------------------------------------------------ lonceng pop up */
var Lonceng = {
  el: null, G: { DIBAGIKAN: ['share', 'h'], DISALIN: ['copy', 'h'], SKP_LAPOR: ['fact_check', 'a'], SKP_DICENTANG: ['check_circle', 'h'], SKP_DIBALAS: ['chat', 'a'], IZIN_DIBUKA: ['folder_open', 'h'], IZIN_DITOLAK: ['lock', 'a'] },
  buka: function (b) {
    if (this.el) return this.tutup(); var s = this, r = b.getBoundingClientRect(), w = this.el = document.createElement('div'); this.b = b; w.className = 'pop'; w.innerHTML = '<div class="pop-i" role="dialog" aria-label="Notifikasi" tabindex="-1"><i class="pop-p"></i><header><h2>Notifikasi</h2><button class="btn kecil" data-l="baca" hidden>' + ik('done_all') + 'Tandai dibaca</button><button class="tbl-ik" data-l="tutup" aria-label="Tutup">' + ik('close') + '</button></header><div class="pop-b"></div>' + (Sesi.boleh('notif') ? '<footer><a role="link" tabindex="0" data-ke="notif">Lihat semua notifikasi</a></footer>' : '') + '</div>';
    document.body.appendChild(w); var i = $('.pop-i', w), lebar = i.offsetWidth, kiri = Math.max(12, Math.min(innerWidth - lebar - 12, r.right - lebar + 12)); i.style.left = kiri + 'px'; i.style.top = r.bottom + 12 + 'px'; i.style.maxHeight = Math.max(240, innerHeight - r.bottom - 40) + 'px'; $('.pop-p', w).style.left = r.left + r.width / 2 - kiri - 9 + 'px'; b.setAttribute('aria-expanded', 'true');
    w.addEventListener('click', function (e) { var k = e.target.closest('[data-l]'), a = e.target.closest('a'); if (a) { e.preventDefault(); if (a.dataset.bagi) s.baca(a.dataset.bagi); else if (a.dataset.skp) s.baca('', a.dataset.skp); else if (a.dataset.balas) s.baca('', '', { balas: a.dataset.balas }); else if (a.dataset.izin) s.baca('', '', { izin: a.dataset.izin }); else if (a.dataset.n) s.baca('', '', { notif: a.dataset.n }); s.tutup(); Router.ke(a.dataset.ke); return; } if (e.target === w || (k && k.dataset.l === 'tutup')) return s.tutup(); if (k && k.dataset.l === 'baca') s.baca(); });
    this.tek = function (e) { if (e.key === 'Escape') s.tutup(); }; document.addEventListener('keydown', this.tek); this.lepas = function () { s.tutup(); }; window.addEventListener('pindah', this.lepas); window.addEventListener('resize', this.lepas); i.focus({ preventScroll: true });
    var d = Data.punya('lonceng.list', {}); if (d) this.isi(d); else $('.pop-b', w).innerHTML = '<div class="rangka" style="height:62px;margin:0 6px 8px"></div><div class="rangka" style="height:62px;margin:0 6px"></div>'; var e = Data.c[Data.k('lonceng.list', {})];
    Q('lonceng.list', {}, { paksa: !!e && Date.now() - e.t > 4000 }).then(function (x) { if (s.el === w) s.isi(x); }, function (er) { if (s.el === w && !d) $('.pop-b', w).innerHTML = '<div class="kosong">' + ik('warning') + '<b>' + esc(er.message) + '</b></div>'; });
  },
  isi: function (d) { var br = d.some(function (x) { return x.baru; }), s = this; $('[data-l=baca]', this.el).hidden = !br; $('.pop-b', this.el).innerHTML = d.length ? d.map(function (x) { var g = s.G[x.jenis] || NTF[x.jenis] || NTF.LAPORAN_BARU, p = (/^(DIBAGIKAN|DISALIN)$/.test(x.jenis) || (x.baru && s.bisa())) && /(?:buka|id)=(KGT-.+)$/.exec(x.tautan); return '<a class="pop-n' + (x.baru ? ' baru' : '') + '" role="link" tabindex="0" data-ke="' + esc(x.tautan || 'beranda') + '"' + (p ? ' data-bagi="' + esc(p[1]) + '"' : '') + (x.jenis === 'SKP_DICENTANG' && x.baru ? ' data-skp="' + esc(String(x.id).slice(1)) + '"' : '') + (x.baru && x.jenis === 'SKP_DIBALAS' ? ' data-balas="' + esc(String(x.id).slice(1)) + '"' : '') + (x.baru && /^IZIN_DI/.test(x.jenis) ? ' data-izin="' + esc(String(x.id).slice(1)) + '"' : '') + s.tanda(x) + '><span class="ik-b ' + g[1] + '">' + ik(g[0]) + '</span><span class="isi-penuh"><b>' + esc(x.judul) + '</b><span class="tx">' + esc(x.pesan) + '</span><small>' + lalu(x.waktu) + '</small></span>' + (x.baru ? '<i class="titik m"></i>' : '') + '</a>'; }).join('') : '<div class="kosong">' + Adegan.siaga('tidur') + '<b>Belum ada notifikasi</b>Laporan yang dibagikan kepada Anda muncul di sini.</div>'; },
  /** Tanda "sudah dibaca" satu per satu butuh server v3.18. */
  bisa: function () { return Sesi.versi('3.18.0'); },
  tanda: function (x) { return x.baru && this.bisa() && /^NTF/.test(x.id) ? ' data-n="' + esc(x.id) + '"' : ''; },
  /** id = satu laporan: semua kabar tentang laporan itu. skp = kabar centang satu bulan. x = {notif: satu pemberitahuan} {balas: balasan Admin satu bulan}, atau {izin: jawaban Admin untuk folder satu tahun}.
      Tanpa semuanya = semua. Titik merah dan angkanya berubah seketika, server menyusul. */
  baca: function (id, skp, x) {
    var n = 0, b = Sesi.boot, semua = !id && !skp && !x, bisa = this.bisa(), kena = function (r) { return semua || (skp ? r.id === 'S' + skp : x ? r.id === (x.notif || (x.izin ? 'K' + x.izin : 'R' + x.balas)) : r.id === 'B' + id || r.id === 'C' + id || (bisa && (r.tautan || '').slice(-id.length) === id)); };
    Data.tambal('lonceng.list', {}, function (d) { d.forEach(function (r) { if (r.baru && kena(r)) { r.baru = false; n++; } }); }); Data.tambal('notif.list', {}, function (d) { d.rows.forEach(function (r) { if (r.baru && kena(r)) { r.baru = false; if (x) n = n || 1; } }); });
    if (id || semua) { Data.tambal('bagi.list', {}, function (d) { d.forEach(function (r) { if (semua || r.id === id) r.bagi.baru = false; }); }); Data.tambal('lap.list', LAP, function (d) { (d.bagi || []).forEach(function (r) { if (semua || r[0] === id) r[5] = 0; }); }); }
    if (b) { if (b.belum) { var sisa = semua ? [] : b.belum.filter(function (r) { return r !== id; }); if (id) n = Math.max(n, b.belum.length - sisa.length); b.belum = sisa; } b.notif = semua ? 0 : Math.max(0, (b.notif || 0) - n); simpanL('boot_' + Sesi.id, b); } Shell.perbarui(); if (this.el && semua) this.isi(Data.punya('lonceng.list', {}) || []);
    T('lonceng.baca', skp ? { skp: skp } : x || (id ? { id: id } : {}), { diam: true, netral: true }).catch(function () { });
  },
  /** Pemberitahuan di halaman Notifikasi diketuk. Yang menuju laporan ditandai lewat laporannya, supaya tidak terhitung dua kali. */
  ketuk: function (a) { var x = /=(KGT-[\w-]+)$/.exec(a.dataset.ke); if (x) this.baca(x[1]); else this.baca('', '', { notif: a.dataset.n }); },
  /** Sebuah laporan sedang dilihat, dari mana pun dibukanya: kabarnya di lonceng ikut terbaca. */
  dibuka: function (id) { if (id && this.bisa() && Sesi.boot && (Sesi.boot.belum || []).indexOf(id) > -1) this.baca(id); },
  /** Ada notifikasi baru selagi aplikasi terbuka: beri tahu, tanpa menutupi pekerjaan. */
  kabari: function (n) { var e = Data.c[Data.k('lonceng.list', {})]; if (e) e.t = 0; if (this.el || Layar.kunci || !this.tombol()) return; roti(n === 1 ? 'Ada 1 notifikasi baru.' : 'Ada ' + n + ' notifikasi baru.', '', { label: 'Lihat', fn: function () { var b = Lonceng.tombol(); if (b) Lonceng.buka(b); } }); },
  tombol: function () { return $$('[data-bel]').filter(function (b) { return b.offsetParent; })[0]; },
  tutup: function () { if (!this.el) return; this.el.remove(); this.el = null; document.removeEventListener('keydown', this.tek); window.removeEventListener('pindah', this.lepas); window.removeEventListener('resize', this.lepas); if (this.b && this.b.isConnected) { this.b.setAttribute('aria-expanded', 'false'); this.b.focus({ preventScroll: true }); } }
};
Umum.lonceng = function (b) { Lonceng.buka(b); };

/* ------------------------------------------------------------ menu cepat: pop up dari tombol Menu di kanan bawah */
var MenuCepat = {
  el: null,
  /* [hak menu, nama, ikon, alamat]. Yang tidak boleh dibuka peran ini tidak ditampilkan. */
  UTAMA: [['beranda', 'Dashboard', 'dashboard', 'beranda'], ['input', 'Input Laporan', 'add_circle', 'input'], ['daftar', 'Daftar Laporan', 'folder_open', 'daftar'], ['pratinjau', 'Live Preview', 'pdf', 'pratinjau'], ['galeri', 'Galeri Foto', 'galeri', 'galeri'], ['arsip', 'Arsip PDF', 'clock', 'arsip?t=arsip'], ['arsip', 'Centang SKP', 'check_circle', 'arsip?t=cek'], ['cetak-skp', 'Cetak SKP', 'print', 'cetak-skp'], ['bukti', 'Bukti Dukung', 'paste', 'bukti'], ['berkas', 'Arsip Dokumen', 'archive', 'berkas'], ['bersama', 'Dokumen Bersama', 'folder_open', 'bersama'], ['nomor', 'Nomor Penting', 'telepon', 'nomor'], ['scan', 'Scan Dokumen', 'scan', 'scan'], ['anggota', 'Kelola Anggota', 'group', 'anggota'], ['statistik', 'Statistik', 'bar_chart', 'statistik'], ['peta', 'Peta Lokasi', 'map', 'peta'], ['log', 'Log Aktivitas', 'history', 'log'], ['akun', 'Akun Saya', 'person', 'akun']],
  PENDEK: { 'gen-skp': 'Generator SKP', banner: 'Banner', dokumen: 'Surat', studio: 'Studio', rekrutmen: 'Rekrutmen', crm: 'CRM', pesan: 'WhatsApp' },
  kini: function () { var k = Router.kini || {}; return k.id === 'arsip' ? 'arsip?t=' + (k.st.t || 'cek') : k.id; },
  ubin: function (m) { var n = lencanaMenu(m[0]), a = this.kini() === m[3]; return '<a role="link" tabindex="0" data-ke="' + m[3] + '"' + (a ? ' class="aktif" aria-current="page"' : '') + '><span>' + ik(m[2]) + '</span><b>' + esc(m[1]) + '</b>' + (n ? '<i class="lencana">' + n + '</i>' : '') + '</a>'; },
  buka: function (b) {
    if (this.el || !Sesi.me) return; var s = this, me = Sesi.me, w = this.el = document.createElement('div'), relawan = me.role === 'RELAWAN', mod = MODUL.filter(function (m) { return m[0] !== 'atur-dasbor' && m[0] !== 'bukti' && Sesi.boleh(m[0]); }), utama = this.UTAMA.filter(function (m) { return Sesi.boleh(m[0]) && !(relawan && m[3] === 'arsip?t=cek'); }); this.b = b; w.className = 'mc'; var vr = window.Versi && Versi.baru ? '<button class="btn hijau penuh vb-m" data-mc="versi">' + ik('perbarui') + '<span>Perbarui ke versi ' + Versi.baru + '</span></button>' : '', vu = window.Versi ? '<a role="button" tabindex="0" data-mc="versi"><span>' + ik('perbarui') + '</span><b>Perbarui Aplikasi</b></a>' : '';
    w.innerHTML = '<i class="mc-l"></i><div class="mc-i" role="dialog" aria-modal="true" aria-label="Menu cepat" tabindex="-1"><header class="pola"><a role="link" tabindex="0" data-ke="akun">' + avatar(me) + '<span class="isi-penuh"><b>' + esc(me.nama) + '</b><small>' + esc(Sesi.boot.peran ? Sesi.boot.peran[me.role] : me.role) + ' • Pilih Menu Cepat</small></span></a>' + Tema.tombol('tbl-ik') + '<button class="tbl-ik" data-mc="tutup" aria-label="Tutup menu">' + ik('close') + '</button></header><nav class="mc-b" aria-label="Menu cepat"><button type="button" class="cr-t1" data-mc="cari">' + ik('search') + '<span>Cari laporan, dokumen, anggota, nomor</span></button>' + vr + '<div class="mc-g' + (utama.length + (vu ? 1 : 0) > 12 ? ' padat' : '') + '">' + utama.map(function (m) { return s.ubin(m); }).join('') + vu + '</div>' + (mod.length ? '<h3>Modul tambahan</h3><div class="mc-g kcl">' + mod.map(function (m) { return s.ubin([m[0], s.PENDEK[m[0]] || m[1], m[2], m[0]]); }).join('') + '</div>' : '') + (Pasang.bisa ? '<button class="btn garis penuh" style="margin:14px 0 4px" data-mc="pasang">' + ik('install') + 'Pasang aplikasi di layar utama HP</button>' : '') + '</nav><footer>' + (Sesi.boleh('arsip') ? '<a class="btn hijau" role="link" tabindex="0" data-ke="arsip?t=skp">' + ik('bar_chart') + 'Portal SKP</a>' : '') + '<button class="btn merah-m" data-mc="keluar">' + ik('logout') + 'Keluar</button></footer></div>';
    w.addEventListener('click', function (e) { var a = e.target.closest('a'), k = e.target.closest('[data-mc]'); if (a && !k) { if (Router.jalur === a.dataset.ke) { e.preventDefault(); window.scrollTo(0, 0); } return s.tutup(); } if (k) { s.tutup(); if (k.dataset.mc === 'cari') Cari.buka(); if (k.dataset.mc === 'keluar') Umum.keluar(); if (k.dataset.mc === 'pasang') Pasang.jalan(); if (k.dataset.mc === 'versi') Versi.tekan(null); return; } if (!e.target.closest('.mc-i')) s.tutup(); });
    this.tek = function (e) { if (e.key === 'Escape') s.tutup(); else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('a[data-mc]')) { e.preventDefault(); e.target.click(); } }; this.lepas = function () { s.tutup(); }; document.addEventListener('keydown', this.tek); window.addEventListener('pindah', this.lepas);
    document.body.appendChild(w); Gambar.pasang(w); document.body.style.overflow = 'hidden'; $('#app').inert = true; if (b) { b.classList.add('aktif'); b.setAttribute('aria-expanded', 'true'); } $('.mc-i', w).focus({ preventScroll: true });
  },
  tutup: function () { if (!this.el) return; this.el.remove(); this.el = null; document.removeEventListener('keydown', this.tek); window.removeEventListener('pindah', this.lepas); if (!Layar.kunci) $('#app').inert = false; if (!$('.lembar') && !Layar.kunci) document.body.style.overflow = ''; if (this.b && this.b.isConnected) { this.b.classList.remove('aktif'); this.b.setAttribute('aria-expanded', 'false'); this.b.focus({ preventScroll: true }); } }
};
Umum['menu-cepat'] = function (b) { MenuCepat.buka(b); };

/* ------------------------------------------------------------ bagikan laporan ke anggota lain */
/** Laporan baru saja dikirim ke folder anggota. Satu penerima: foldernya langsung terbuka dan laporannya ditandai di paling atas.
    Beberapa penerima: daftar foldernya, tinggal diketuk. a = [[id anggota, nama, id laporan]] */
function keFolder(a, isi) {
  var ke = function (x) { Router.ke('daftar', { f: x[0], baru: x[2] }); }; if (!a.length) return;
  if (a.length === 1) { ke(a[0]); if (isi) roti(isi, 'ok'); return; }
  lembar({ judul: 'Sudah masuk ke ' + a.length + ' folder', fokus: false, isi: (isi ? '<p style="margin-bottom:8px">' + esc(isi) + '</p>' : '') + a.map(function (x, i) { return '<button type="button" class="baris-k" style="width:100%;text-align:left" data-ke-f="' + i + '"><span class="ik-b h">' + ik('folder_open') + '</span><span class="isi-penuh"><b>' + esc(x[1]) + '</b><span class="ket">Buka foldernya</span></span>' + ik('right') + '</button>'; }).join(''), klik: function (e, l) { var b = e.target.closest('[data-ke-f]'); if (b) { l.tutup(); ke(a[b.dataset.keF]); } }, tombol: [{ t: 'Tutup' }] });
}
function bolehBagi(r) { return Sesi.hak('laporan') && !r.bagi && (Sesi.me.penuh || r.uid === Sesi.id); }
/** Daftar anggota yang bisa dicentang, dipakai Bagikan dan Salin ke anggota.
    o: {kata: tulisan tombolnya, tanda(orang) -> {ket, tambah: tombol di kanan, mati: tidak bisa dipilih}} */
function PilihAnggota(o) {
  var s = { l: null, orang: [], pilih: {}, cari: '', bisa: function (x) { return !(o.tanda(x) || {}).mati; }, terpilih: function () { return s.orang.filter(function (x) { return s.pilih[x.id]; }); } }, regu = function (g) { return s.orang.filter(function (x) { return (!g || x.regu === g) && s.bisa(x); }); };
  s.html = function () { var rg = {}; s.orang.forEach(function (x) { if (x.regu) rg[x.regu] = 1; }); rg = Object.keys(rg).sort(); return '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari anggota</span><input type="search" name="cr" placeholder="Cari anggota"></label><div class="keping-b" style="margin:10px 0 2px"><button type="button" class="keping" data-regu="">Semua anggota</button>' + (rg.length > 1 ? rg.map(function (g) { return '<button type="button" class="keping" data-regu="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') : '') + '</div><div class="bagi-d"></div>'; };
  s.hitung = function () { var n = s.terpilih().length, b = $('footer .utama-b', s.l.el); if (b) b.lastChild.textContent = n ? o.kata + ' (' + n + ')' : o.kata; $$('[data-regu]', s.l.badan).forEach(function (k) { var a = regu(k.dataset.regu); k.classList.toggle('aktif', !!a.length && a.every(function (x) { return s.pilih[x.id]; })); }); };
  s.daftar = function () {
    var w = $('.bagi-d', s.l.badan), a = s.orang.filter(function (x) { return !s.cari || (x.nama + ' ' + x.regu).toLowerCase().indexOf(s.cari) > -1; }); if (!w) return;
    w.innerHTML = a.map(function (x) { var t = o.tanda(x) || {}; return '<label class="bagi-o' + (t.mati ? ' mati' : '') + '"><input type="checkbox" class="cek" data-uid="' + esc(x.id) + '"' + (s.pilih[x.id] ? ' checked' : '') + (t.mati ? ' disabled' : '') + '>' + avatar(x, 'kcl') + '<span class="isi-penuh"><b>' + esc(x.nama) + '</b><span class="ket">' + esc(t.ket || x.regu || '-') + '</span></span>' + (t.tambah || '') + '</label>'; }).join('') || '<p class="ket" style="padding:14px 0">Tidak ada anggota yang cocok.</p>'; Gambar.pasang(w); s.hitung();
  };
  s.klik = function (e) { var k = e.target.closest('[data-regu]'); if (!k) return; var a = regu(k.dataset.regu), penuh = a.every(function (x) { return s.pilih[x.id]; }); a.forEach(function (x) { if (penuh) delete s.pilih[x.id]; else s.pilih[x.id] = 1; }); s.daftar(); };
  s.ubah = function (e) { var i = e.target; if (i.dataset.uid) { if (i.checked) s.pilih[i.dataset.uid] = 1; else delete s.pilih[i.dataset.uid]; s.hitung(); } }; s.ketik = function (e) { if (e.target.name === 'cr') { s.cari = e.target.value.toLowerCase().trim(); s.daftar(); } }; return s;
}
/** Judul laporan dan deretan fotonya, supaya jelas foto mana yang ikut. d = isi lap.get. */
function fotoIkut(d, kata) { var n = d.foto.length, tunda = Math.max(0, (d.ft || 0) - n); return '<b class="ftr-j">' + esc(d.judul) + '</b>' + (n ? '<div class="ftr" aria-hidden="true">' + d.foto.map(function (f) { return '<figure data-foto="' + f.id + '|' + d.id + '"></figure>'; }).join('') + '</div>' : '') + '<p class="ket ftr-k">' + (n ? '<b>' + n + ' foto dokumentasi ikut ' + kata + '.</b> ' : 'Laporan ini tidak punya foto. ') + (tunda ? tunda + ' foto lain masih menunggu dikirim dari HP pemiliknya, jadi belum ikut. ' : ''); }
function bagikanLaporan(r) {
  var sudah = {}, hp = KirimWa.HP, P = PilihAnggota({ kata: 'Bagikan', tanda: function (o) { var s = sudah[o.id]; return s && { ket: s.dibaca ? 'Sudah dilihat' : 'Sudah dibagikan, belum dilihat', tambah: '<button type="button" class="btn kecil" data-batal="' + esc(o.id) + '">Batalkan</button>' }; } });
  var l = P.l = lembar({ judul: 'Bagikan Laporan', fokus: false, isi: '<div class="rangka" style="height:180px"></div>', tombol: [{ t: hp ? 'WhatsApp / lainnya' : 'WhatsApp', i: 'chat', fn: function () { kirimKeLuar(r.id); return false; } }, { t: 'Bagikan', i: 'share', k: 'utama-b', fn: function (l) {
    var a = P.terpilih().map(function (o) { return o.id; }); if (!a.length) { roti('Pilih anggota yang akan menerima.', 'err'); return false; }
    return T('bagi.kirim', { id: r.id, untuk: a, pesan: ($('[name=pesan]', l.badan) || {}).value || '' }, { netral: true, diam: true }).then(function (n) { delete Data.c[Data.k('bagi.lap', { id: r.id })]; var f = Sesi.me.penuh && Sesi.versi('3.18.0'), o = P.orang.filter(function (x) { return a.indexOf(x.id) > -1; }); if (Sesi.me.penuh) Data.setelahTulis(); var isi = 'Laporan' + (r.jf ? ' dan ' + r.jf + ' fotonya' : '') + ' dibagikan ke ' + (f && a.length === 1 ? 'folder ' + o[0].nama : n + ' anggota') + '.'; if (f) keFolder(o.map(function (x) { return [x.id, x.nama, r.id]; }), isi); else roti(isi, 'ok'); });
  } }], klik: function (e) {
    var b = e.target.closest('[data-batal]'); if (!b) return P.klik(e); e.preventDefault(); var u = b.dataset.batal; delete sudah[u]; P.daftar(); T('bagi.batal', { id: r.id, untuk: u }, { netral: true, diam: true }).then(function () { delete Data.c[Data.k('bagi.lap', { id: r.id })]; if (Sesi.me.penuh) Data.setelahTulis(); roti('Tidak lagi dibagikan.', 'ok'); }, function (er) { roti(er.message, 'err'); });
  }, ubah: P.ubah, ketik: P.ketik });
  Promise.all([Q('bagi.orang', {}), Q('bagi.lap', { id: r.id }, { ttl: 5000 }), Q('lap.get', { id: r.id })]).then(function (h) {
    P.orang = h[0].filter(function (o) { return o.id !== r.uid; }); h[1].forEach(function (x) { sudah[x.uid] = x; }); Gambar.siapkan(h[2]);
    l.isi(fotoIkut(h[2], 'dibagikan') + 'Penerima bisa melihat dan mengunduh, tidak bisa mengubah.</p>' + (P.orang.length ? P.html() + medan({ n: 'pesan', l: 'Pesan (opsional)', ph: 'Contoh: mohon dicek', attr: 'maxlength="300"' }) : '<div class="kosong">' + ik('group') + '<b>Belum ada anggota lain</b>Laporan tetap bisa dikirim lewat WhatsApp.</div>')); Gambar.pasang(l.badan); P.daftar();
  }, function (e) { l.isi('<div class="kosong">' + ik('warning') + '<b>' + esc(e.message) + '</b></div>'); });
}

/* ------------------------------------------------------------ salin ke anggota (Admin dan Pimpinan)
   Tiap penerima mendapat laporan miliknya sendiri. Foto disalin di dalam Google Drive, jadi tidak memakai kuota internet HP. */
function bolehSalinKe() { return !!Sesi.me && Sesi.me.penuh && Sesi.hak('laporan') && Sesi.serverBaru(); }
function salinKeAnggota(id) {
  var sudah = {}, d = null, P = PilihAnggota({ kata: 'Salin', tanda: function (o) { return sudah[o.id] && { ket: 'Sudah punya salinannya', mati: 1, tambah: Sesi.versi('3.18.0') ? '<button type="button" class="btn kecil" data-buka="' + esc(o.id) + '">Lihat</button>' : '' }; } });
  var l = P.l = lembar({ judul: 'Salin ke Anggota', fokus: false, isi: '<div class="rangka" style="height:180px"></div>', tombol: [{ t: 'Batal' }, { t: 'Salin', i: 'copy', k: 'utama-b', fn: function () { var a = P.terpilih(); if (!d) return false; if (!a.length) { roti('Pilih anggota yang akan mendapat salinannya.', 'err'); return false; } if (navigator.onLine === false) { roti('Tidak ada internet. Menyalin ke anggota perlu sinyal.', 'err'); return false; } SalinKe.mulai(d, a); } }], klik: function (e, l) { var b = e.target.closest('[data-buka]'); if (!b) return P.klik(e); e.preventDefault(); l.tutup(); keFolder([[b.dataset.buka, '', sudah[b.dataset.buka].id]]); }, ubah: P.ubah, ketik: P.ketik });
  Promise.all([Q('lap.get', { id: id }), Q('bagi.orang', {}), T('lap.salinan', { id: id }, { diam: true })]).then(function (h) {
    d = h[0]; P.orang = h[1].filter(function (o) { return o.id !== d.uid; }); h[2].forEach(function (x) { sudah[x.uid] = x; });
    l.isi(fotoIkut(d, 'disalin') + 'Tiap anggota mendapat laporan sendiri dengan tanggal ' + tgl(d.tgl, 1) + ', masuk ke folder dan hitungan SKP-nya, dan boleh ia ubah.' + (d.idpdf && Sesi.versi('3.17.1') ? ' PDF-nya ikut disalin.' : '') + '</p>' + (P.orang.length ? P.html() : '<div class="kosong">' + ik('group') + '<b>Belum ada anggota lain</b></div>')); Gambar.pasang(l.badan); P.daftar();
  }, function (e) { l.isi('<div class="kosong">' + ik('warning') + '<b>' + esc(e.message) + '</b></div>'); });
}
var SalinKe = {
  JALUR: 2,          // dua anggota sekaligus; lebih dari itu Google mulai membatasi
  mulai: function (d, orang) {
    var s = this, n = orang.length, antre = orang.slice(), maju = {}, gagal = [], ok = 0, foto = 0, pdf = 0, hilang = 0, baru = [], henti = '', stop = false;
    var gambar = function (nama) { var p = ok + gagal.length; orang.forEach(function (o) { p += maju[o.id] || 0; }); Layar.isi({ persen: Math.min(99, p / n * 100), judul: stop ? 'Menghentikan' : 'Menyalin untuk ' + nama, ket: ok + ' dari ' + n + ' anggota selesai. Jangan tutup aplikasi dulu.', tombol: stop ? [] : [{ t: 'Hentikan', k: 'tembus', fn: function () { stop = true; gambar(nama); } }] }); };
    var satu = function (o) { return T('lap.salinke', { id: d.id, untuk: o.id }, { diam: true, netral: true, batas: 90000 }).then(function (r) { if (r.selesai) { maju[o.id] = 0; ok++; baru.push([o.id, o.nama, r.id]); pdf = Math.max(pdf, r.pdf || 0); foto = Math.max(foto, r.foto || 0); hilang = Math.max(hilang, r.hilang || 0); return; } maju[o.id] = r.dari ? r.foto / r.dari : maju[o.id]; if (Layar.el) gambar(o.nama); return jeda(r.tunggu ? 3000 : 100).then(function () { return satu(o); }); }); };
    var lanjut = function () {
      var o = antre.shift(); if (!o) return Promise.resolve(); if (stop || henti) { gagal.push([o, henti || 'Dihentikan.']); return lanjut(); } gambar(o.nama);
      return satu(o).catch(function (e) { maju[o.id] = 0; gagal.push([o, e.message]); if (/^(JARINGAN|AUTH_REQUIRED|AKSES|FORBIDDEN|NOT_FOUND)$/.test(e.code) || /penuh/.test(e.message)) henti = e.message; }).then(lanjut);
    };
    Layar.buka({ persen: 0, judul: 'Menyalin laporan', ket: 'Mohon tunggu.' }); var jalur = []; for (var i = 0; i < Math.min(this.JALUR, n); i++) jalur.push(lanjut());
    return Promise.all(jalur).then(function () {
      Layar.tutup(); if (ok) { Data.setelahTulis(); Router.segarkanDiam(); } var isi = 'Laporan' + (foto ? pdf ? ', ' + foto + ' foto, dan PDF-nya' : ' dan ' + foto + ' fotonya' : '') + ' disalin ke ' + (n === 1 ? 'folder ' + orang[0].nama : ok + ' anggota') + '.' + (hilang ? ' ' + hilang + ' foto tidak ikut karena berkasnya sudah tidak ada di Google Drive.' : '');
      if (!gagal.length) return hilang ? lembar({ judul: 'Laporan disalin', isi: '<p>' + isi + '</p>', tombol: [{ t: 'Tutup' }, { t: n === 1 ? 'Buka folder' : 'Lihat folder', k: 'utama-b', fn: function () { keFolder(baru); } }] }) : keFolder(baru, isi);
      gagal = gagal.filter(function (g, i) { return gagal.map(function (x) { return x[0].id; }).indexOf(g[0].id) === i; }); var sebab = {}; gagal.forEach(function (g) { (sebab[g[1]] = sebab[g[1]] || []).push(g[0].nama); });
      lembar({ judul: gagal.length + ' anggota belum mendapat salinan', fokus: false, isi: (ok ? '<p style="margin-bottom:10px">' + isi + '</p>' : '') + Object.keys(sebab).map(function (k) { return '<p class="catatan a" style="margin-bottom:8px">' + ik('warning') + '<span><b>' + esc(sebab[k].join(', ')) + '</b><br>' + esc(k) + '</span></p>'; }).join('') + '<p class="ket">Yang sudah selesai tidak akan disalin dua kali.</p>', tombol: [{ t: 'Tutup' }, { t: 'Lanjutkan', i: 'refresh', k: 'utama-b', fn: function () { s.mulai(d, gagal.map(function (g) { return g[0]; })); } }] });
    });
  }
};
/** Teks laporan beserta fotonya ke WhatsApp atau aplikasi lain. Tidak memuat tautan ke data aplikasi. */
function kirimKeLuar(id) {
  Q('lap.get', { id: id }).then(function (r) {
    var t = teksLaporan(r), a = r.foto.filter(function (f) { return f.aktif; }), wa = function () { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }, teks = function () { if (KirimWa.HP && navigator.share) navigator.share({ title: r.judul, text: t }).catch(function (e) { if (e.name !== 'AbortError') wa(); }); else wa(); };
    if (!a.length) return teks(); var d = Object.assign({}, r, { foto: a }), nama = NamaBerkas.laporan(r);
    if (KirimWa.bisa(new File(['x'], 'x.jpg', { type: 'image/jpeg' }))) return Foto.siapkan(d).then(function (o) { if (o.length) KirimWa.foto(o, t, 0); });
    teks(); lembar({ judul: 'Lampirkan fotonya', fokus: false, isi: '<p>' + (KirimWa.HP ? 'Browser ini belum bisa melampirkan foto langsung ke WhatsApp.' : 'Teks laporan sudah dibuka di WhatsApp. Di komputer, foto tidak bisa dilampirkan otomatis.') + ' Tambahkan sendiri dengan cara ini:</p><ol class="lgk"><li>Ketuk <b>Unduh ' + a.length + ' foto</b> di bawah.</li><li>Di WhatsApp, tekan tombol lampiran, lalu pilih <b>Foto dan Video</b>.</li><li>Pilih foto <b>' + esc(nama) + '</b> di folder unduhan.</li></ol>', tombol: [{ t: 'Tutup' }, { t: 'Unduh ' + a.length + ' foto', i: 'download', k: 'utama-b', fn: function () { Foto.siapkan(d).then(function (o) { if (o.length) unduhBanyak(o); }); } }] });
  }, function (e) { roti(e.message, 'err'); });
}

/* ------------------------------------------------------------ nama berkas: terisi otomatis, bisa diubah sebelum mengunduh */
var NamaBerkas = {
  /** Laporan + nama kegiatan + nama pelapor. */
  laporan: function (r) { var k = String(r.judul || r.jenis || '').trim(); if (k.length > 90) k = k.slice(0, 90).replace(/\s+\S*$/, ''); return this.rapi((/^laporan\b/i.test(k) ? '' : 'Laporan ') + k + ' - ' + (r.nama || '')); },
  /** Buang huruf yang ditolak Windows, Android, atau iPhone. */
  rapi: function (s) { return namaBerkas(String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/(\d):(\d)/g, '$1.$2').replace(/[:"*?<>|]/g, ' ').replace(/\s*[\\\/]\s*/g, '-')).replace(/\s+/g, ' ').replace(/^[.\s]+|[.\s-]+$/g, '').slice(0, 140).trim(); },
  medan: function (v, ext, bantu) { return '<label class="medan" data-m="nb"><span>Nama berkas</span><span class="nb"><textarea name="nb" rows="2" maxlength="140" autocomplete="off" spellcheck="false" enterkeyhint="done">' + esc(v) + '</textarea>' + (ext ? '<i>.' + esc(ext) + '</i>' : '') + '</span>' + (bantu ? '<span class="bantu">' + esc(bantu) + '</span>' : '') + '</label>'; },
  baca: function (r, cadang, ext) { var i = $('[name=nb]', r), v = i ? i.value : ''; if (ext) v = v.replace(new RegExp('\\.' + ext + '\\s*$', 'i'), ''); return this.rapi(v) || this.rapi(cadang) || 'Laporan'; },
  /** o: {judul, nama, ext, ket, tombol, lain:[tombol lain], tetap, fn(nama lengkap)} */
  tanya: function (o) { var s = this; return lembar({ judul: o.judul || 'Unduh', isi: this.medan(this.rapi(o.nama), o.ext) + (o.sisip || '') + (o.ket ? '<p class="ket">' + esc(o.ket) + '</p>' : ''), siap: function (l) { if (o.siap) o.siap(l); $('[name=nb]', l.el).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('footer .utama-b', l.el).click(); } }); }, tombol: (o.lain || [{ t: 'Batal' }]).concat([{ t: o.tombol || 'Unduh', i: 'download', k: 'utama-b', fn: function (l) { o.fn(s.baca(l.badan, o.nama, o.ext) + '.' + o.ext); } }]) }); }
};
/** Hasil Live Preview: pilih ukurannya, lalu cetak, kirim ke WhatsApp, atau unduh.
    o: {nama, ket, buat(kecil) -> Promise PDF, bl: PDF yang sudah jadi, kecil: ukuran PDF itu} */
var PdfSiap = {
  kecil: function () { return !!bacaL('pdf_kecil', 0); },
  buka: function (o) {
    var jadi = {}, kini = !!o.kecil, l, nm = function () { return NamaBerkas.baca(l.badan, o.nama, 'pdf') + '.pdf'; }, urut = 0; jadi[kini] = o.bl;
    var gambar = function (teks) { $$('[data-mutu]', l.badan).forEach(function (b) { var y = (b.dataset.mutu === '1') === kini; b.classList.toggle('aktif', y); b.setAttribute('aria-pressed', y); }); $('[data-ukr]', l.badan).textContent = teks || (kini ? 'Untuk WhatsApp dan email. ' : 'Untuk dicetak. ') + 'Ukurannya ' + ukuranB(jadi[kini].size) + '.'; $$('footer .btn', l.el).forEach(function (b) { b.disabled = !!teks; }); };
    NamaBerkas.tanya({ judul: 'PDF siap', nama: o.nama, ext: 'pdf', ket: o.ket, tombol: 'Unduh PDF', sisip: '<div class="ukr"><span id="l-ukr">Ukuran PDF</span><span class="tab datar" role="group" aria-labelledby="l-ukr"><button type="button" data-mutu="1">Kecil</button><button type="button" data-mutu="0">Tajam</button></span></div><p class="ket" data-ukr role="status"></p>',
      lain: [{ t: 'Cetak', i: 'print', fn: function () { Pdf.cetak(jadi[kini]); } }, { t: 'WhatsApp', i: 'wa', k: 'hijau', fn: function () { KirimWa.kirim(jadi[kini], nm()); } }], fn: function (n) { unduh(jadi[kini], n); },
      siap: function (x) { l = x; gambar(); $('.ukr', l.badan).addEventListener('click', function (e) {
        var b = e.target.closest('[data-mutu]'), k = b && b.dataset.mutu === '1'; if (!b || k === kini) return; var dulu = kini, no = ++urut; kini = k; simpanL('pdf_kecil', k ? 1 : null); if (jadi[k]) return gambar(); gambar('Menyusun PDF ukuran ' + (k ? 'Kecil' : 'Tajam') + '…');
        o.buat(k).then(function (bl) { jadi[k] = bl; if (no === urut && l.el.isConnected) gambar(); }, function (er) { if (no !== urut || !l.el.isConnected) return; kini = dulu; if (jadi[kini]) gambar(); roti(er.message, 'err'); }); }); } });
  }
};
/** PDF ke WhatsApp. Di HP lewat menu Bagikan (kontak atau grup dipilih di WhatsApp, PDF sudah terlampir).
    Komputer tidak bisa melampirkan sendiri, jadi PDF diunduh dulu. */
var KirimWa = {
  HP: IOS || /Android/.test(navigator.userAgent),
  berkas: function (bl, nama) { return new File([bl], nama, { type: 'application/pdf' }); },
  bisa: function (f) { try { return !!(this.HP && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } },
  /** Dipanggil langsung dari ketukan. Bila HP meminta ketukan baru (PDF-nya lama disusun), muncul tombol kirimnya. */
  kirim: function (bl, nama, ulang) {
    var s = this, f = this.berkas(bl, nama); if (!this.bisa(f)) return this.unduhDulu(bl, nama);
    return navigator.share({ files: [f] }).catch(function (e) { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError' && !ulang) return s.siap(bl, nama); s.unduhDulu(bl, nama); });
  },
  /** Foto laporan dan teksnya. o = [[blob, nama]]. Android menerima paling banyak 10 berkas sekali kirim, sisanya menyusul dengan ketukan berikutnya. */
  foto: function (o, t, mulai, ulang) {
    var s = this, n = IOS ? 30 : 10, d = { files: o.slice(mulai, mulai + n).map(function (x) { return new File([x[0]], x[1], { type: x[0].type }); }) }; if (!mulai) { d.text = t; salin(t); }
    return navigator.share(d).then(function () { if (mulai + n < o.length) return s.fotoSiap(o, t, mulai + n); roti('Bila teksnya tidak ikut, tempel saja. Teks laporan sudah disalin.'); }, function (e) { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError' && !ulang) return s.fotoSiap(o, t, mulai); unduhBanyak(o.slice(mulai)); roti('Fotonya diunduh. Lampirkan dari galeri HP Anda.'); });
  },
  fotoSiap: function (o, t, mulai) { var s = this, n = IOS ? 30 : 10, akhir = Math.min(o.length, mulai + n), b = o.length > n; lembar({ judul: mulai ? 'Kirim foto berikutnya' : 'Laporan siap dikirim', fokus: false, isi: '<p>Ketuk <b style="font-weight:500">Kirim ke WhatsApp</b>, pilih WhatsApp, lalu pilih ' + (mulai ? 'kontak yang sama.' : 'kontak atau grupnya.') + '</p><p class="ket" style="margin-top:8px">' + (b ? 'Foto ' + (mulai + 1) + ' sampai ' + akhir + ' dari ' + o.length + '. HP ini mengirim paling banyak ' + n + ' foto sekali kirim.' : o.length + ' foto' + (mulai ? '' : ' beserta teks laporannya') + '.') + '</p>', tombol: [{ t: 'Unduh saja', fn: function () { unduhBanyak(o.slice(mulai)); } }, { t: 'Kirim ke WhatsApp', i: 'wa', k: 'hijau', fn: function () { s.foto(o, t, mulai, true); } }] }); },
  siap: function (bl, nama) { var s = this; lembar({ judul: 'PDF siap dikirim', fokus: false, isi: '<p>Ketuk <b style="font-weight:500">Kirim ke WhatsApp</b>, pilih WhatsApp, lalu pilih kontak atau grupnya.</p><p class="ket" style="margin-top:8px;overflow-wrap:anywhere">' + esc(nama) + ', ' + ukuranB(bl.size) + '</p>', tombol: [{ t: 'Unduh saja', fn: function () { unduh(bl, nama); } }, { t: 'Kirim ke WhatsApp', i: 'wa', k: 'hijau', fn: function () { s.kirim(bl, nama, true); } }] }); },
  unduhDulu: function (bl, nama) { unduh(bl, nama); lembar({ judul: 'PDF diunduh dulu', fokus: false, isi: '<p>' + (this.HP ? 'Browser ini belum bisa melampirkan berkas langsung ke WhatsApp.' : 'Di komputer, PDF tidak bisa dilampirkan otomatis ke WhatsApp.') + ' Lampirkan sendiri dengan cara ini:</p><ol class="lgk"><li>Buka WhatsApp, lalu pilih kontak atau grup.</li><li>Tekan tombol lampiran, lalu pilih <b>Dokumen</b>.</li><li>Pilih <b>' + esc(nama) + '</b> di folder unduhan.</li></ol>', tombol: [{ t: 'Tutup' }].concat(this.HP ? [] : [{ t: 'Buka WhatsApp Web', i: 'wa', k: 'hijau', fn: function () { window.open('https://web.whatsapp.com/', '_blank', 'noopener'); } }]) }); }
};
/** Pintu semua unduhan PDF: nama terisi otomatis dan bisa diubah dulu. */
function unduhPdf(blob, nama, judul) { nama = String(nama || '').replace(/\.pdf$/i, ''); NamaBerkas.tanya({ judul: judul || 'Unduh PDF', nama: nama, ext: 'pdf', ket: ukuranB(blob.size), fn: function (n) { unduh(blob, n); } }); }

/* ------------------------------------------------------------ foto: lihat penuh & unduh */
var Foto = {
  /** Laporan + kegiatan + pelapor, ditambah nomor urut bila fotonya lebih dari satu. */
  nama: function (r, i, dasar) { return (dasar || NamaBerkas.laporan(r)) + (r.foto.length > 1 ? ' ' + ('0' + (i + 1)).slice(-2) : ''); },
  satu: function (r, f, i) { if (f.lap) { i = f.n; r = Object.assign({}, f.lap, { foto: { length: f.lap.jf } }); } return Gambar.penuh(f.id, r.id).then(function (d) { var b = dataKeBlob(d); NamaBerkas.tanya({ judul: 'Unduh Foto', nama: Foto.nama(r, i), ext: 'jpg', ket: ukuranB(b.size), fn: function (n) { unduh(b, n); } }); }, function (e) { roti(e.message, 'err'); }); },
  /** Ambil semua foto dengan layar progres, lalu simpan. */
  siapkan: function (r, dasar) { var n = 0, a = r.foto; Layar.buka({ persen: 0, judul: 'Menyiapkan foto', ket: 'Mohon tunggu.' }); return Promise.all(a.map(function (f, i) { return Gambar.penuh(f.id, r.id).then(function (d) { n++; Layar.isi({ persen: n / a.length * 100, judul: 'Menyiapkan foto ' + n + ' dari ' + a.length, ket: 'Mohon tunggu.' }); return [dataKeBlob(d), Foto.nama(r, i, dasar) + '.jpg']; }); })).then(function (o) { Layar.tutup(); return o; }, function (e) { Layar.tutup(); roti(e.message, 'err'); return []; }); },
  semua: function (r) {
    if (r.foto.length === 1) return this.satu(r, r.foto[0], 0); var zip = function (o, n) { if (!o.length) return; Promise.all(o.map(function (x) { return new Response(x[0]).arrayBuffer().then(function (b) { return [x[1], new Uint8Array(b)]; }); })).then(function (b) { unduh(new Blob([Xlsx.zip(b)], { type: 'application/zip' }), n + '.zip'); }); };
    lembar({ judul: 'Unduh ' + r.foto.length + ' Foto', fokus: false, isi: NamaBerkas.medan(NamaBerkas.laporan(r), '', 'Nomor urut 01, 02, dan seterusnya ditambahkan otomatis.') + '<button class="baris-k" style="width:100%;text-align:left" data-u="jpg"><span class="ik-b">' + ik('image') + '</span><span class="isi-penuh"><b>Simpan sebagai foto</b><span class="ket">' + (IOS ? 'Masuk ke aplikasi Foto atau File' : 'Satu berkas JPG untuk tiap foto') + '</span></span></button><button class="baris-k" style="width:100%;text-align:left" data-u="zip"><span class="ik-b a">' + ik('folder_zip') + '</span><span class="isi-penuh"><b>Satu berkas ZIP</b><span class="ket">Paling ringkas untuk dikirim lewat komputer</span></span></button>', klik: function (e, l) { var b = e.target.closest('[data-u]'); if (!b) return; var n = NamaBerkas.baca(l.badan, NamaBerkas.laporan(r)); l.tutup(); Foto.siapkan(r, n).then(function (o) { if (b.dataset.u === 'zip') return zip(o, n); if (o.length) return unduhBanyak(o); }); } });
  },
  /** r.foto = foto yang bisa digeser. Di Galeri tiap foto membawa laporannya sendiri (f.lap); o = {total, lagi() -> Promise, buka(laporan)}. */
  lihat: function (r, i, o) {
    o = o || {}; var w = document.createElement('div'), a = r.foto, x0 = null; w.className = 'lihat'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Foto laporan'); w.tabIndex = -1; w.innerHTML = '<header><span class="n"></span><button class="tbl-ik" data-l="unduh" aria-label="Unduh foto ini">' + ik('download') + '</button><button class="tbl-ik" data-l="tutup" aria-label="Tutup">' + ik('close') + '</button></header><div class="g"></div>' + (a.length > 1 ? '<button class="tbl-ik ki" data-l="-1" aria-label="Foto sebelumnya">' + ik('left') + '</button><button class="tbl-ik ka" data-l="1" aria-label="Foto berikutnya">' + ik('right') + '</button>' : '') + (o.buka ? '<footer class="lh-k"></footer>' : '');
    var g = $('.g', w), idk = function (f) { return f.lap ? f.lap.id : r.id; }, total = function () { return Math.max(o.total || 0, a.length); };
    var pasang = function () {
      var f = a[i], k = Gambar.m['k_' + f.id], ada = Gambar.m['p_' + f.id], L = f.lap, jadi = !!ada, kini = function () { return a[i] === f; }; $('.n', w).textContent = 'Foto ' + (i + 1) + ' dari ' + total();
      if (L && o.buka) $('.lh-k', w).innerHTML = '<span class="isi-penuh"><b>' + esc(L.judul) + '</b><span>' + esc([tgl(L.tgl, 1), L.nama, L.regu].filter(String).join(' • ')) + '</span>' + (f.ket ? '<span class="kt">' + esc(f.ket) + '</span>' : '') + '</span><button class="btn putih kecil" data-l="buka">' + ik('assignment') + 'Buka laporan</button>';
      g.innerHTML = ada ? '<img alt="Foto ' + (i + 1) + '" src="' + ada + '">' : k ? '<img alt="" class="buram" src="' + k + '">' : Adegan.html('', 'Memuat foto…');
      if (!k && !ada) Gambar.kecil(f.id, idk(f)).then(function (v) { if (v && !jadi && kini()) g.innerHTML = '<img alt="" class="buram" src="' + v + '">'; });
      Gambar.penuh(f.id, idk(f)).then(function (d) { jadi = true; if (!ada && kini()) g.innerHTML = '<img alt="Foto ' + (i + 1) + '" src="' + d + '">'; }, function (e) { jadi = true; if (kini()) g.innerHTML = '<p>' + esc(e.message) + '</p>'; });
      if (a[i + 1]) Gambar.penuh(a[i + 1].id, idk(a[i + 1])).catch(function () { }); if (o.lagi && i > a.length - 5) o.lagi().catch(function () { });
    }, geser = function (d) { if (total() > a.length && (i + d < 0 || i + d >= a.length)) return; i = (i + d + a.length) % a.length; pasang(); };
    var tutup = function () { w.remove(); document.removeEventListener('keydown', tek, true); window.removeEventListener('pindah', tutup); }, tek = function (e) { if ($('.lihat ~ .lembar')) return; if (e.key === 'Escape') { e.stopPropagation(); tutup(); } else if (e.key === 'ArrowLeft' && a.length > 1) geser(-1); else if (e.key === 'ArrowRight' && a.length > 1) geser(1); };
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; var k = b.dataset.l; if (k === 'tutup') tutup(); else if (k === 'buka') { var L = a[i].lap; tutup(); o.buka(L); } else if (k === 'unduh') Foto.satu(r, a[i], i); else geser(Number(k)); }); g.addEventListener('pointerdown', function (e) { x0 = e.clientX; }); g.addEventListener('pointerup', function (e) { var d = x0 == null ? 0 : e.clientX - x0; x0 = null; if (a.length > 1 && Math.abs(d) > 50) geser(d < 0 ? 1 : -1); });
    document.addEventListener('keydown', tek, true); window.addEventListener('pindah', tutup); document.body.appendChild(w); pasang(); w.focus({ preventScroll: true });
  }
};
