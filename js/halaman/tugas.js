/* ==========================================================================
   tugas.js — Kotak Tugas Admin di Dashboard, khusus Admin. (v3.27)
   Satu kartu berisi semua yang menunggu Admin: pesan "Beri tahu Admin" yang belum dibalas, SKP yang terlewat dan
   yang belum dicentang hari ini, laporan baru, dokumen yang menunggu tanda tangan, dan pendaftar relawan.
   Datanya ikut auth.boot (ringkas.tugas), jadi langsung tampil, juga tanpa sinyal.
   ========================================================================== */
'use strict';
var KotakTugas = {
  PESAN: 2, NAMA: 12, lap: {}, _t: null,
  bisa: function () { return !!Sesi.me && Sesi.me.role === 'ADMIN' && !!((Sesi.boot || {}).ringkas || {}).tugas; },
  /** Isi kotak, dikurangi yang baru saja dicentang atau dibalas dari HP ini tetapi belum ikut di data server. */
  isi: function () {
    var b = Sesi.boot, t = b.ringkas.tugas, s = this, u, sudah; if (t !== this._t) { this._t = t; this.lap = {}; } u = Skp.satukan(Skp.kirimkan, Skp.tunda);
    sudah = function (id, per, d, jwb) { var k = id + '|' + per, x = u[k] && u[k].hari[d], l = s.lap[k]; if (x === undefined && l) x = l.hari[d]; return !!x || !!(jwb && l && l.jwb[d]); };
    var sisa = function (id, per, h, jwb) { return h.filter(function (d) { return !sudah(id, per, d, jwb); }); }, hr = hariIni(), kini = hr.slice(0, 7), unik = {}, o = { tanya: [], baris: [] };
    t.tanya.forEach(function (x) { var h = sisa(x[0], x[2], x[3], true); if (h.length) o.tanya.push({ id: x[0], nama: x[1], per: x[2], h: h, p: x[4], w: x[5] }); });
    if (t.kini && b.hari === hr) { var a = t.kini[1].filter(function (id) { return !sudah(id, kini, Number(hr.slice(8))); }).length; if (a && Sesi.boleh('arsip')) o.baris.push({ i: 'clock', w: 'a', ke: 'arsip?t=cek', b: a === t.kini[0] ? 'SKP hari ini belum dicentang' : a + ' anggota belum dicentang hari ini', k: HR[hariKe(kini, Number(hr.slice(8)))] + ', ' + tgl(hr) + ' • ' + (t.kini[0] - a) + ' dari ' + t.kini[0] + ' anggota sudah' }); }
    if (Sesi.boleh('arsip')) t.kosong.forEach(function (g) {
      var org = g.a.map(function (x) { return [x[0], x[1], sisa(x[0], g.p, x[2]).length]; }).filter(function (x) { return x[2]; }), n = g.n - (g.a.length - org.length), j = org.reduce(function (z, x) { return z + x[2]; }, 0);
      if (org.length) o.baris.push({ i: 'fact_check', w: 'm', buka: g.p, org: org, n: n, b: n + ' anggota punya SKP terlewat', k: periode(g.p) + ' • ' + (n > org.length ? 'lebih dari ' : '') + angka(j) + ' tanggal belum dicentang' });
    });
    (b.belum || []).forEach(function (id) { unik[id] = 1; }); var br = Object.keys(unik).length; if (br && Sesi.boleh('notif')) o.baris.push({ i: 'assignment', w: '', ke: 'notif', b: (br >= 200 ? '200 lebih' : br) + ' laporan baru belum dibuka', k: 'Lihat daftarnya di lonceng' });
    if (b.ttd && Sesi.boleh('dokumen')) o.baris.push({ i: 'draw', w: 's', ke: 'dokumen', b: b.ttd + ' dokumen menunggu tanda tangan Anda', k: 'Surat & Dokumen' });
    if (t.daftar && Sesi.boleh('rekrutmen')) o.baris.push({ i: 'person_add', w: 'h', ke: 'rekrutmen', b: t.daftar + ' pendaftar relawan menunggu keputusan', k: 'Rekrutmen Relawan' });
    if (Sesi.boleh('perintah')) { var tg = (t.perintah || []).filter(function (x) { return x[2] && x[2] <= hr; }), lw = tg.filter(function (x) { return x[2] < hr; }).length; if (tg.length) o.baris.push({ i: 'check_box', w: lw ? 'm' : 'a', ke: 'perintah' + (tg.length === 1 ? '?id=' + esc(tg[0][0]) : ''), b: tg.length === 1 ? 'Tugas belum selesai: ' + esc(tg[0][1]) : tg.length + ' tugas belum selesai', k: tg.length === 1 ? tg[0][3] + ' dari ' + tg[0][4] + ' anggota sudah • ' + (lw ? 'batasnya ' + tgl(tg[0][2]) : 'batasnya hari ini') : [lw ? lw + ' lewat batas' : '', tg.length > lw ? (tg.length - lw) + ' batasnya hari ini' : ''].filter(Boolean).join(' • ') }); }          // Perintah Tugas (v3.32): hanya yang sudah sampai batasnya
    o.izin = (t.izin || []).filter(function (x) { return !s.lap['izin|' + x[0] + '|' + x[2]]; }); o.n = o.tanya.length + o.izin.length + o.baris.length; return o;
  },
  mini: function () { return !!bacaL('kt_mini_' + Sesi.id, 0); },
  html: function (st) {
    if (!this.bisa() || Dasbor.mati('tugas')) return ''; var s = this, o = this.isi(), kc = this.mini(), n = o.n;
    var h = '<section class="kartu kt" aria-label="Kotak Tugas Admin"><div class="kt-a"><span class="ik-b ' + (n ? 'a' : 'h') + '">' + ik(n ? 'bell' : 'check_circle') + '</span><div class="isi-penuh"><h2>Kotak Tugas Admin</h2><p><b>' + (n ? n + ' tugas menunggu Anda' : 'Semua sudah beres') + '</b></p></div>' + (n ? '<button type="button" class="tbl-ik" data-a="kt-mini" aria-expanded="' + !kc + '" aria-label="' + (kc ? 'Tampilkan' : 'Kecilkan') + ' isi Kotak Tugas">' + ik(kc ? 'down' : 'up') + '</button>' : '') + '</div>'; if (!n || kc) return h + '</section>';
    var buka = st.ktPesan, a = buka ? o.tanya : o.tanya.slice(0, this.PESAN);
    if (a.length) h += '<ul class="kt-p">' + a.map(function (x) { return s.pesan(x); }).join('') + '</ul>' + (o.tanya.length > this.PESAN ? '<button type="button" class="btn kecil" data-a="kt-pesan" aria-expanded="' + !!buka + '">' + (buka ? 'Ringkas' : 'Lihat ' + (o.tanya.length - this.PESAN) + ' pesan lagi') + '</button>' : '');
    if (o.izin.length) h += '<ul class="kt-p">' + o.izin.slice(0, 4).map(function (x) { return s.izin(x); }).join('') + '</ul>' + (o.izin.length > 4 ? '<button type="button" class="btn kecil" data-g="kunci-atur">Lihat semua ' + o.izin.length + ' permintaan</button>' : '');
    return h + (o.baris.length ? '<div class="kt-g">' + o.baris.map(function (r) { return s.baris(r, st); }).join('') + '</div>' : '') + '</section>';
  },
  /** Satu pesan "Beri tahu Admin": langsung dicentang atau dibalas dari sini. Folder laporannya bisa dilihat dulu. */
  pesan: function (x) {
    var f = Sesi.boleh('daftar') ? '<a class="btn kecil garis" role="link" tabindex="0" data-ke="daftar?f=' + esc(x.id) + (FolderTahun.bisa() ? '&amp;t=' + x.per.slice(0, 4) : '') + '&amp;per=' + x.per + '&amp;asal=beranda" aria-label="Folder laporan ' + esc(x.nama) + '">' + ik('folder_open') + 'Laporan</a>' : '';
    return '<li data-o="' + esc(x.id) + '" data-per="' + x.per + '" data-h="' + x.h.join() + '"><div class="kt-n"><b>' + esc(x.nama) + '</b><small>' + lalu(x.w) + '</small></div><p>Menunggu centang tanggal ' + deretHari(x.h) + ' ' + periode(x.per) + '</p>' + (x.p ? '<p class="kt-q">"' + esc(x.p) + '"</p>' : '') +
      '<div class="kt-t"><button type="button" class="btn hijau kecil" data-a="kt-centang" aria-label="Centang SKP ' + esc(x.nama) + '">' + ik('check') + 'Centang</button><button type="button" class="btn kecil" data-a="kt-balas" aria-label="Balas ' + esc(x.nama) + '">' + ik('chat') + 'Balas</button>' + f + '</div></li>';
  },
  /** Anggota minta izin membuka folder tahun yang sudah lewat (v3.30). */
  izin: function (x) {
    return '<li data-o="' + esc(x[0]) + '" data-t="' + esc(x[2]) + '"><div class="kt-n"><b>' + esc(x[1]) + '</b><small>' + lalu(x[4]) + '</small></div><p>' + Kunci.ketMinta(x) + '</p>' + (x[3] ? '<p class="kt-q">"' + esc(x[3]) + '"</p>' : '') + '<div class="kt-t"><button type="button" class="btn hijau kecil" data-a="kt-izin" aria-label="Izinkan ' + esc(x[1]) + ' 7 hari">' + ik('check') + 'Izinkan 7 hari</button><button type="button" class="btn kecil" data-a="kt-izin-lain" aria-label="Pilihan lain untuk ' + esc(x[1]) + '">Pilihan lain</button></div></li>';
  },
  baris: function (r, st) {
    var is = '<span class="ik-b ' + r.w + '">' + ik(r.i) + '</span><span class="isi-penuh"><b>' + r.b + '</b><small>' + r.k + '</small></span>'; if (!r.buka) return '<a class="kt-b" role="link" tabindex="0" data-ke="' + r.ke + '">' + is + ik('right') + '</a>';
    var y = st.ktBuka === r.buka; return '<button type="button" class="kt-b" data-a="kt-buka" data-k="' + r.buka + '" aria-expanded="' + y + '">' + is + ik(y ? 'up' : 'down') + '</button>' + (y ? '<div class="kt-o">' + r.org.slice(0, this.NAMA).map(function (x) { return '<a class="keping" role="link" tabindex="0" data-ke="arsip?t=cek&amp;orang=' + esc(x[0]) + '&amp;per=' + r.buka + '">' + esc(x[1]) + '<b>' + x[2] + '</b></a>'; }).join('') + '<a class="btn kecil garis" role="link" tabindex="0" data-ke="arsip?t=cek&amp;per=' + r.buka + '">' + (r.n > this.NAMA ? 'Lihat semua ' + r.n + ' anggota' : 'Buka Centang SKP') + '</a></div>' : '');
  },
  /** Gambar ulang kartu ini saja, dengan tombol yang sama tetap terpilih. */
  ulang: function (c, fokus) { var w = $('.kt'), t; if (!w || !c || c.basi && c.basi()) return; t = document.createElement('div'); t.innerHTML = this.html(c.st); if (t.firstChild) w.replaceWith(t.firstChild); else w.remove(); if (fokus && (fokus = $('.kt ' + fokus))) fokus.focus({ preventScroll: true }); },
  catat: function (k, f) { var l = this.lap[k] = this.lap[k] || { hari: {}, jwb: {} }; f(l); },
  /** Centang sudah sampai server: tetap dikurangi sampai ringkasan Dashboard yang baru datang. */
  sudah: function (u) { if (!this.bisa()) return; var s = this; this.isi(); Object.keys(u).forEach(function (k) { s.catat(k, function (l) { Object.assign(l.hari, u[k].hari); }); }); if (Router.kini && Router.kini.id === 'beranda') { this.ulang(Router.kini); Sesi.segarkan(true); } },
  /** Konteks tiruan halaman Centang SKP, supaya centang, urungkan, dan balasannya sama persis dengan yang di sana. */
  konteks: function (c, per) { var s = this; return Skp.data(per).then(function (d) { return { k: d, st: { per: per }, no: {}, ubahSkp: true, basi: c.basi, gambar: function (id) { var o = d.orang.filter(function (x) { return x.id === id; })[0]; ((o && o.lp && o.lp.b) || []).forEach(function (b) { s.catat(id + '|' + per, function (l) { b.h.forEach(function (i) { l.jwb[i] = 1; }); }); }); s.ulang(c); } }; }); },
  jalan: function (b, c, fn) {
    var w = b.closest('[data-o]'), id = w.dataset.o, per = w.dataset.per, h = w.dataset.h.split(',').map(Number); if (b.classList.contains('sibuk')) return; b.classList.add('sibuk');
    this.konteks(c, per).then(function (x) { var o = x.k.orang.filter(function (y) { return y.id === id; })[0]; b.classList.remove('sibuk'); if (c.basi()) return; if (!o) return Router.ke('arsip?t=cek&orang=' + id + '&per=' + per); fn(x, o, h); }, function (e) { b.classList.remove('sibuk'); roti(e.message, 'err'); });
  }
};
Object.assign(Halaman.beranda.aksi, {
  'kt-mini': function (b, c) { simpanL('kt_mini_' + Sesi.id, KotakTugas.mini() ? null : 1); KotakTugas.ulang(c, '[data-a=kt-mini]'); },
  'kt-pesan': function (b, c) { c.st.ktPesan = !c.st.ktPesan; KotakTugas.ulang(c, '[data-a=kt-pesan]'); },
  'kt-buka': function (b, c) { var k = b.dataset.k; c.st.ktBuka = c.st.ktBuka === k ? '' : k; KotakTugas.ulang(c, '[data-a=kt-buka][data-k="' + k + '"]'); },
  'kt-centang': function (b, c) { KotakTugas.jalan(b, c, function (x, o, h) { var u = {}; h.forEach(function (d) { u[d] = 1; }); Skp.centang(x, o.id, u, 'Dicentang. ' + o.nama + ' mendapat kabar di loncengnya.', true); }); },
  'kt-izin': function (b, c) { var w = b.closest('[data-o]'), id = w.dataset.o, th = w.dataset.t, nm = $('b', w).textContent; b.classList.add('sibuk'); T('tahun.jawab', { id: id, tahun: th, buka: 1, hari: 7 }).then(function () { KotakTugas.lap['izin|' + id + '|' + th] = 1; KotakTugas.ulang(c); roti('Folder ' + th + ' dibuka 7 hari untuk ' + nm + '. Kabarnya masuk ke loncengnya.', 'ok'); Sesi.segarkan(true); }, function (e) { b.classList.remove('sibuk'); roti(e.message, 'err'); }); },
  'kt-izin-lain': function (b) { var w = b.closest('[data-o]'); Kunci.atur(w.dataset.t, w.dataset.o, b); },
  'kt-balas': function (b, c) { KotakTugas.jalan(b, c, function (x, o) { if (Skp.tungguHari(o).length) Skp.balas(x, o.id); else Sesi.segarkan(true); }); }
});
