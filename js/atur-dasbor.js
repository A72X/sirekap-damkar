/* ==========================================================================
   atur-dasbor.js — halaman Atur Dashboard, khusus Admin. (v3.23)
   Memilih menu dan bagian yang tampil di Dashboard, satu susunan untuk Admin dan satu untuk anggota.
   Tersimpan sendiri. Menu samping dan tombol Menu tidak ikut berubah.
   ========================================================================== */
'use strict';
var AturDasbor = {
  /* [id, nama, keterangan, ikon] */
  BAGIAN: [['tombol', 'Tombol Input Laporan Cepat', 'Tombol hijau di kartu sapaan', 'add'], ['angka', 'Angka ringkasan', 'Total laporan, foto, dan anggota', 'bar_chart'], ['tugas', 'Kotak Tugas Admin', 'Pesan anggota, SKP terlewat, dan laporan baru', 'bell'], ['skp', 'Centang SKP', 'Termasuk catatan tanggal', 'check_circle'], ['banner', 'Banner', 'Pop up saat masuk diatur di menu Banner', 'campaign'], ['laporan', 'Laporan Kejadian', 'Daftar laporan terbaru', 'assignment']],
  /** Kotak Tugas hanya ada di Dashboard Admin. */
  bagianAda: function () { var u = this.u; return this.BAGIAN.filter(function (b) { return b[0] !== 'tugas' || u === 'admin' && Sesi.versi('3.27.0'); }); },
  /* menu yang hak aksesnya mengikuti fitur lain */
  FITUR: { input: 'laporan', daftar: 'laporan', pratinjau: 'laporan', galeri: 'laporan' },
  u: 'admin', d: {}, lama: {}, tunda: {}, jalan: false, akses: null, c: null,

  gambar: function (c, akses) { this.c = c; this.akses = akses; if (c.q.u === 'anggota' || c.q.u === 'admin') { this.u = c.q.u; c.q.u = ''; } if (!this.jalan && !Object.keys(this.tunda).length) this.d = {}; this.isi(); },
  /** Pilihan yang tersimpan untuk susunan ini, atau null bila masih bawaan. */
  simpanan: function (u) { if (u in this.d) return this.d[u]; var b = Sesi.boot.dasbor || {}; return (u === 'admin' ? b.aku : b.anggota) || null; },
  nilai: function () { return Dasbor.susunan(this.u, this.simpanan(this.u)); },

  /** Siapa saja yang bisa membuka menu ini di akun anggota: null = semua, '' = belum ada, selain itu keterangannya. */
  siapa: function (id) {
    if (id === 'scan') return 'Hanya anggota yang Anda izinkan'; var a = this.akses, f = this.FITUR[id] || id; if (!a) return null;
    var punya = function (s) { return ((a.atur[s.id] || s.bawaan || {})[f] || 'tidak') !== 'tidak'; }, per = a.subjek.filter(function (s) { return s.mode === 'peran'; }), y = per.filter(function (s) { return s.id === 'PERAN:PIMPINAN' || a.mode !== 'regu' ? punya(s) : a.subjek.some(function (x) { return x.mode === 'regu' && punya(x); }); });
    return y.length === per.length ? null : y.map(function (s) { return s.nama; }).join(' dan ');
  },
  /** Semua menu yang bisa dipilih untuk susunan yang sedang dibuka. */
  semua: function () {
    var u = this.u, s = this; return Object.keys(Dasbor.KET).concat(Dasbor.LEBAR).filter(function (id) {
      var h = Halaman[id]; if (!h || h.versi && !Sesi.versi(h.versi)) return false; if (u === 'admin') return true;
      return !(h.admin && !h.izin) && s.siapa(id) !== '';
    });
  },
  ikon: function (id) { var m = MENU.concat(MODUL).filter(function (x) { return x[0] === id; })[0]; return m ? m[2] : { input: 'add_circle', pratinjau: 'pdf' }[id] || 'dashboard'; },
  ket: function (id) {
    if (Sesi.disembunyikan(id)) return '<em>Dimatikan di Pengaturan, Atur Menu</em>'; var w = this.u === 'anggota' ? this.siapa(id) : null; if (w) return esc(id === 'scan' ? w : 'Hanya ' + w);
    var k = Dasbor.KET[id]; return Dasbor.LEBAR.indexOf(id) > -1 ? 'Tombol lebar di bawah menu' : typeof k[1] === 'function' ? { daftar: 'Jumlah laporan', galeri: 'Jumlah foto', statistik: 'Jumlah bulan ini', anggota: 'Jumlah akun aktif' }[id] : esc(k[1]);
  },

  isi: function () {
    var s = this, v = this.nilai(), ada = this.semua(), lebar = function (id) { return Dasbor.LEBAR.indexOf(id) > -1; }, on = v.menu.filter(function (id) { return ada.indexOf(id) > -1; }), off = ada.filter(function (id) { return on.indexOf(id) < 0; }), ubin = on.filter(function (id) { return !lebar(id); }), lbr = on.filter(lebar);
    var baris = function (id, i, a) {
      var n = esc(Dasbor.nama(id)); return '<div class="mn-r ad-r"><span class="ik-b' + (a ? '' : ' n') + '">' + ik(s.ikon(id)) + '</span><span class="isi-penuh" id="ad-' + id + '"><b>' + n + '</b><small>' + s.ket(id) + '</small></span>' + (a && a.length > 1 ? '<span class="ad-g"><button type="button" class="tbl-ik" data-a="geser" data-m="' + id + '" data-n="-1" aria-label="Naikkan ' + n + '"' + (i ? '' : ' disabled') + '>' + ik('up') + '</button><button type="button" class="tbl-ik" data-a="geser" data-m="' + id + '" data-n="1" aria-label="Turunkan ' + n + '"' + (i < a.length - 1 ? '' : ' disabled') + '>' + ik('down') + '</button></span>' : '') + '<button type="button" class="saklar" role="switch" aria-checked="' + !!a + '" aria-label="Tampilkan ' + n + ' di Dashboard" data-a="menu" data-m="' + id + '"></button></div>';
    };
    this.c.el.innerHTML = '<div class="tab ad-tab" role="group" aria-label="Dashboard yang diatur">' + [['admin', 'Dashboard Admin'], ['anggota', 'Dashboard Anggota']].map(function (x) { return '<button type="button" data-a="untuk" data-u="' + x[0] + '" class="' + (x[0] === s.u ? 'aktif' : '') + '" aria-pressed="' + (x[0] === s.u) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ad"><aside class="ad-c"><section class="kartu"><div class="ad-hp" aria-hidden="true">' + this.mini(v, ubin, lbr) + '</div><p class="ket ad-st" role="status">' + this.status() + '</p><div class="baris lipat ad-b">' + (this.simpanan(this.u) ? '<button type="button" class="btn kecil garis" data-a="bawaan">' + ik('restore') + 'Kembalikan ke bawaan</button>' : '') + (this.u === 'admin' ? '<a class="btn kecil muda" role="link" tabindex="0" data-ke="beranda">' + ik('dashboard') + 'Lihat Dashboard</a>' : '') + '</div></section></aside>' +
      '<div class="tumpuk"><section class="kartu"><h2>Tampil di Dashboard <span class="ket">' + on.length + '</span></h2><p class="ket">' + (this.u === 'admin' ? 'Hanya untuk akun Admin.' : 'Untuk Pimpinan Regu, Anggota, dan Relawan. Tiap orang hanya melihat menu yang boleh ia buka.') + ' Menu di samping dan di tombol Menu tidak berubah.</p>' + (on.length ? ubin.map(baris).join('') + lbr.map(baris).join('') : '<p class="ket ad-0">Belum ada menu. Dashboard hanya berisi kartu sapaan dan bagian yang menyala di bawah.</p>') + '</section>' +
      (off.length ? '<section class="kartu"><h2>Tidak ditampilkan <span class="ket">' + off.length + '</span></h2><p class="ket">Nyalakan untuk menambahkannya ke Dashboard.</p>' + off.map(function (id) { return baris(id); }).join('') + '</section>' : '') +
      '<section class="kartu"><h2>Bagian lain di Dashboard</h2>' + this.bagianAda().map(function (b) { var y = v.mati.indexOf(b[0]) < 0; return '<div class="mn-r ad-r"><span class="ik-b s' + (y ? '' : ' n') + '">' + ik(b[3]) + '</span><span class="isi-penuh"><b>' + b[1] + '</b><small>' + b[2] + '</small></span><button type="button" class="saklar" role="switch" aria-checked="' + y + '" aria-label="Tampilkan ' + b[1] + ' di Dashboard" data-a="bagian" data-b="' + b[0] + '"></button></div>'; }).join('') + '</section></div></div>';
  },
  /** Gambar kecil Dashboard yang ikut berubah saat pilihannya diubah. */
  mini: function (v, ubin, lbr) {
    var y = function (b) { return v.mati.indexOf(b) < 0; }, adm = this.u === 'admin', terlihat = function (id) { return !Sesi.disembunyikan(id); }; ubin = ubin.filter(terlihat); lbr = lbr.filter(terlihat);
    return '<div class="ad-k">Dashboard</div><div class="ad-s"><p><i></i><span>Selamat bertugas,<b>' + (adm ? esc(Sesi.me.nama) : 'Nama Anggota') + '</b></span></p>' + (y('tombol') ? '<u>Input Laporan Cepat</u>' : '') + (y('angka') ? '<div><s></s><s></s><s></s></div>' : '') + '</div>' + (adm && y('tugas') && Sesi.versi('3.27.0') ? '<div class="ad-l">' + ik('bell') + 'Kotak Tugas</div>' : '') + (y('skp') ? '<div class="ad-l">' + ik('check_circle') + 'Centang SKP</div>' : '') + (y('banner') ? '<div class="ad-l bn">' + ik('campaign') + 'Banner</div>' : '') +
      (ubin.length ? '<div class="ad-u">' + ubin.map(function (id) { return '<span>' + DUO(id === 'cetak-skp' ? 'cetak' : id) + '<b>' + esc(Dasbor.nama(id)) + '</b></span>'; }).join('') + '</div>' : '') + (lbr.length ? '<div class="ad-u ad-w">' + lbr.map(function (id) { return '<span>' + ik(id === 'nomor' ? 'telepon' : 'folder_open') + '<b>' + esc(Dasbor.nama(id)) + '</b></span>'; }).join('') + '</div>' : '') + (y('laporan') ? '<div class="ad-q"><b>Laporan Kejadian</b><s></s><s></s></div>' : '');
  },

  tab: function (c, u) { this.u = u; this.c = c; this.isi(); var b = $('[data-a=untuk][data-u=' + u + ']', c.el); if (b) b.focus({ preventScroll: true }); },
  menu: function (id) { var v = this.nilai(), i = v.menu.indexOf(id); if (i < 0) v.menu.push(id); else v.menu.splice(i, 1); this.pakai(v, '[data-a=menu][data-m="' + id + '"]'); },
  bagian: function (b) { var v = this.nilai(), i = v.mati.indexOf(b); if (i < 0) v.mati.push(b); else v.mati.splice(i, 1); this.pakai(v, '[data-a=bagian][data-b="' + b + '"]'); },
  /** Bertukar tempat dengan tetangganya yang terlihat di daftar ini. */
  geser: function (id, n) {
    var v = this.nilai(), ada = this.semua(), L = Dasbor.LEBAR, sejenis = v.menu.filter(function (x) { return ada.indexOf(x) > -1 && (L.indexOf(x) > -1) === (L.indexOf(id) > -1); }), t = sejenis[sejenis.indexOf(id) + n]; if (!t) return;
    var a = v.menu.indexOf(id), b = v.menu.indexOf(t); v.menu[a] = t; v.menu[b] = id; this.pakai(v, '[data-a=geser][data-m="' + id + '"][data-n="' + n + '"]', '[data-a=geser][data-m="' + id + '"][data-n="' + -n + '"]');
  },
  bawaan: function () { var s = this; tanya('Kembalikan ke bawaan?', 'Dashboard ' + (this.u === 'admin' ? 'Admin' : 'anggota') + ' kembali seperti semula.', 'Kembalikan').then(function (y) { if (y) s.pakai(null); }); },

  pakai: function (v, fokus, cadangan) {
    var u = this.u; if (!(u in this.lama)) this.lama[u] = this.simpanan(u); this.d[u] = v; this.tunda[u] = 1; this.keBoot(); this.isi();
    var f = fokus && $(fokus, this.c.el); if (f && f.disabled && cadangan) f = $(cadangan, this.c.el); if (f) f.focus({ preventScroll: true }); var s = this; clearTimeout(this.t); this.t = setTimeout(function () { s.kirim(); }, 600);
  },
  /** Dashboard di HP ini langsung mengikuti, tanpa menunggu server. */
  keBoot: function () { var b = Sesi.boot.dasbor = Object.assign({}, Sesi.boot.dasbor), d = this.d; if ('admin' in d) b.aku = d.admin; if ('anggota' in d) b.anggota = d.anggota; },
  status: function () { return this.jalan || Object.keys(this.tunda).length ? 'Menyimpan…' : 'Tersimpan sendiri setiap kali diubah.' + (this.u === 'anggota' ? ' Di HP anggota berlaku dalam beberapa menit.' : ''); },
  tulisStatus: function () { var e = this.c && this.c.el.isConnected && $('.ad-st', this.c.el); if (e) e.textContent = this.status(); },
  kirim: function () {
    clearTimeout(this.t); var s = this, u = Object.keys(this.tunda)[0]; if (this.jalan || !u) return; delete this.tunda[u]; this.jalan = true; this.tulisStatus(); var v = this.d[u];
    T('atur.dasbor', v ? { untuk: u, menu: v.menu, mati: v.mati } : { untuk: u, bawaan: true }, { diam: true, sesudah: [['auth.boot', {}]] }).then(function () { s.jalan = false; if (!s.tunda[u]) delete s.lama[u]; if (Object.keys(s.tunda).length) { s.keBoot(); s.kirim(); } else s.d = {}; s.tulisStatus(); }, function (e) {
      s.jalan = false; if (e.code === 'AUTH_REQUIRED') { s.tunda = {}; s.d = {}; s.lama = {}; return; } delete s.tunda[u]; s.d[u] = u in s.lama ? s.lama[u] : null; delete s.lama[u]; s.keBoot(); if (!Object.keys(s.tunda).length) s.d = {}; else s.kirim();
      roti('Belum tersimpan. ' + e.message, 'err'); if (s.c && s.c.el.isConnected && Router.kini && Router.kini.id === 'atur-dasbor') s.isi();
    });
  }
};
