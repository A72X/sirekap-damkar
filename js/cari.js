/* ==========================================================================
   cari.js — satu kotak pencarian untuk semua menu. (v3.17)
   Yang tersimpan di HP langsung tampil saat mengetik, lalu dilengkapi hasil
   dari server. Tanpa sinyal tetap bisa mencari yang tersimpan di HP.
   Dibuka dari ikon kaca pembesar, pop up Menu, menu samping, atau Ctrl+K.
   ========================================================================== */
var Cari = {
  l: null, q: '', no: 0,
  LAIN: [['ganti-sandi', 'Ganti sandi', 'lock_reset', 'password kata sandi'], ['akun', 'Ukuran tulisan', 'huruf', 'besar huruf font akun'], ['akun', 'Mode gelap atau terang', 'bulan', 'tema tampilan dark akun'], ['akun', 'Perangkat yang masuk', 'hp', 'keluarkan hp hilang akun'], ['input', 'Input Laporan', 'add_circle', 'tambah buat kirim laporan foto kamera'], ['pratinjau', 'Live Preview', 'pdf', 'pdf kop cetak'], ['ai', 'Penyedia AI', 'ai', 'kunci api gemini groq openrouter mistral model kecerdasan buatan'], ['gen-skp', 'Generator RHK', 'ai', 'skp ekinerja e-kinerja rhk indikator rencana aksi umpan balik']],
  buka: function () {
    if (this.l || !Sesi.me) return; var s = this, lama = bacaL('cari_' + Sesi.id, []); this.q = ''; $$('.lembar').forEach(function (x) { x.remove(); });
    var l = this.l = lembar({ judul: 'Cari di semua menu', fokus: false, isi: '<label class="cari dalam cr-i">' + ik('search') + '<span class="sr">Kata yang dicari</span><input type="search" name="q" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Laporan, dokumen, anggota, nomor" maxlength="80"></label><div class="cr-h" role="region" aria-live="polite" aria-label="Hasil"></div>', saatTutup: function () { s.l = null; clearTimeout(s.jam); },
      ketik: function (e) { if (e.target.name === 'q') s.ketik(e.target.value); }, klik: function (e) { var t = e.target; if (t.closest('a[href]')) return s.ingat(); var b = t.closest('[data-c]'); if (b) { e.preventDefault(); s.pilih(b); } } });
    l.el.classList.add('cr-l'); var i = $('[name=q]', l.el); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var a = $('.cr-h [data-c]', l.el); if (matchMedia('(min-width:1024px)').matches && a && s.q) a.click(); else i.blur(); } if (e.key === 'ArrowDown') { var b = $('.cr-h [data-c]', l.el); if (b) { e.preventDefault(); b.focus(); } } });
    $('.cr-h', l.el).addEventListener('keydown', function (e) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; var a = $$('.cr-h [data-c]', l.el), n = a.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); if (n < 0) i.focus(); else if (a[n]) a[n].focus(); });
    this.awal(lama); i.focus({ preventScroll: true });
  },
  awal: function (lama) { $('.cr-h', this.l.el).innerHTML = (lama.length ? '<h3>Terakhir dicari</h3><div class="keping-b cr-k">' + lama.map(function (x) { return '<button type="button" class="keping" data-c="kata" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' : '') + '<div class="kosong">' + ik('search') + '<b>Ketik minimal 2 huruf</b>Contoh: nama lokasi, judul SOP, nama anggota, atau nomor PLN.</div>'; },
  ingat: function () { var q = this.q.trim(); if (q.length < 2) return; var a = bacaL('cari_' + Sesi.id, []).filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); a.unshift(q); simpanL('cari_' + Sesi.id, a.slice(0, 6)); },
  ketik: function (v) {
    var s = this, q = this.q = v.trim(), n = ++this.no; clearTimeout(this.jam); if (q.length < 2) return this.awal(bacaL('cari_' + Sesi.id, [])); this.h = this.lokal(q); this.tunggu = navigator.onLine !== false; this.gambar();
    if (this.tunggu) this.jam = setTimeout(function () { Q('cari', { q: q.toLowerCase() }, { ttl: 6e4 }).then(function (r) { if (n !== s.no || !s.l) return; s.h = Object.assign({ menu: s.h.menu }, r); s.tunggu = false; s.gambar(); }, function (e) { if (n !== s.no || !s.l) return; s.tunggu = false; s.galat = e.code === 'JARINGAN' ? '' : e.message; s.gambar(); }); }, 320); else this.galat = '';
  },
  /** Mencari di data yang sudah tersimpan di HP. Bentuknya sama dengan jawaban server. */
  lokal: function (q) {
    var kata = q.toLowerCase().split(/\s+/), cocok = function (a) { var t = a.join(' ').toLowerCase(); return kata.every(function (w) { return t.indexOf(w) > -1; }); }, sun = function (a) { return { n: a.length, rows: a.slice(0, 6) }; }, P = function (a, p) { return Data.punya(a, p || {}); }, o = {}, lihat = {}, d;
    var m = MenuCepat.UTAMA.filter(function (x) { return !(Sesi.me.role === 'RELAWAN' && x[3] === 'arsip?t=cek'); }).map(function (x) { return [x[0], x[1], x[2], '', x[3]]; }).concat(MODUL, this.LAIN); o.menu = sun(m.filter(function (x) { if (!(x[0] === 'ganti-sandi' || Sesi.boleh(x[0])) || lihat[x[1]] || !cocok([x[1], typeof x[3] === 'string' && x.length < 5 ? x[3] : ''])) return false; return lihat[x[1]] = 1; }).map(function (x) { return { ke: x[4] || x[0], nama: x[1], i: x[2] }; }));
    if (d = P('lap.list', LAP)) o.laporan = sun(d.rows.filter(function (r) { return cocok([r.judul, r.jenis, r.ur, r.lok, r.nama, r.regu, r.no, tgl(r.tgl, 1)]); }));
    var dk = []; if (Sesi.boleh('berkas') && (d = P('berkas.list'))) d.rows.forEach(function (r) { if (cocok([r.j, r.n, r.nm])) dk.push({ j: 'berkas', id: r.id, judul: r.j, e: r.e, t: r.t, ket: r.nm && Sesi.me.role === 'ADMIN' ? r.nm : 'Arsip Dokumen', uid: r.uid }); }); if (Sesi.boleh('bersama') && (d = P('sama.list'))) d.rows.forEach(function (r) { if (cocok([r.j, r.n, r.k])) dk.push({ j: 'bersama', id: r.id, judul: r.j, e: r.e, t: r.t, ket: r.k }); }); if (Sesi.boleh('arsip') && (d = P('arsip.list'))) d.forEach(function (r) { if (cocok([r.judul, r.nama])) dk.push({ j: 'arsip', id: r.id, judul: r.judul, e: 'pdf', t: r.dibuat, ket: 'Arsip PDF' }); }); o.dokumen = sun(dk);
    if (Sesi.boleh('anggota') && (d = P('ang.list'))) o.anggota = sun(d.filter(function (u) { return cocok([u.nama, u.nrp, u.regu, u.jabatan, u.username, u.no_wa]); }).map(function (u) { return { id: u.id, nama: u.nama, regu: u.regu, jabatan: u.jabatan, peran: Sesi.boot.peran[u.role], foto: u.foto, hp: u.no_wa, aktif: u.aktif }; }));
    if (Sesi.boleh('nomor') && (d = P('nomor.list'))) o.nomor = sun(d.filter(function (r) { return cocok([r.nama, r.no, r.kel, r.ket]); }).map(function (r) { return { id: r.id, nama: r.nama, nomor: r.no, k: r.kel, ket: r.ket }; })); return o;
  },
  /** Kata yang cocok ditebalkan. */
  tebal: function (t) { var h = esc(t); this.q.split(/\s+/).filter(function (w) { return w.length > 1; }).forEach(function (w) { h = h.replace(new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)(?![^&]{0,6};)', 'ig'), '<mark>$1</mark>'); }); return h; },
  baris: function (jenis, r, i) {
    var s = this, B = function (ikon, warna, judul, ket, kanan) { return '<div class="cr-b"><button type="button" data-c="' + jenis + '" data-i="' + i + '">' + (ikon.charAt(0) === '<' ? ikon : '<span class="ik-b ' + warna + '">' + ik(ikon) + '</span>') + '<span class="isi-penuh"><b>' + s.tebal(judul) + '</b><small>' + ket + '</small></span></button>' + (kanan || '') + '</div>'; };
    if (jenis === 'menu') return B(r.i, 'n', r.nama, 'Buka menu'); if (jenis === 'laporan') return B(thumb(r), '', r.judul, esc([tgl(r.tgl), r.judul !== r.jenis ? r.jenis : '', Sesi.me.penuh ? r.nama : r.lok].filter(Boolean).join(' • ')));
    if (jenis === 'dokumen') { var j = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf; return B(j[1], 'kotak ' + j[2], r.judul, esc(r.ket) + ' • ' + tgl(r.t)); }
    if (jenis === 'anggota') return B(avatar(r, 'kcl'), '', r.nama, esc([r.regu, r.jabatan || r.peran].filter(Boolean).join(' • ')) + (r.aktif ? '' : ' • Nonaktif'));
    var g = Nomor.ikon({ nama: r.nama, kel: r.k }); return B(g[0], g[1], r.nama, esc(Nomor.rapi(r.nomor)) + (r.ket ? ' • ' + esc(r.ket) : ''), '<a class="tbl-ik tlp" href="tel:' + esc(encodeURIComponent(r.nomor).replace(/%2B/g, '+').replace(/%2A/g, '*')) + '" aria-label="Telepon ' + esc(r.nama) + '">' + ik('telepon') + '</a>');
  },
  URUT: [['menu', 'Menu'], ['laporan', 'Laporan', 'daftar'], ['dokumen', 'Dokumen'], ['anggota', 'Anggota', 'anggota'], ['nomor', 'Nomor Penting', 'nomor']],
  gambar: function () {
    var s = this, h = this.h, w = $('.cr-h', this.l.el), ada = false, x = this.URUT.map(function (u) { var g = h[u[0]]; if (!g || !g.rows.length) return ''; ada = true; return '<section><h3>' + u[1] + (g.n > g.rows.length ? ' <span class="ket">' + g.rows.length + ' dari ' + angka(g.n) + '</span>' : '') + (g.n > g.rows.length && u[2] ? '<button type="button" class="btn kecil garis" data-c="semua" data-m="' + u[2] + '">Lihat semua</button>' : '') + '</h3>' + g.rows.map(function (r, i) { return s.baris(u[0], r, i); }).join('') + '</section>'; }).join('');
    w.innerHTML = x + (this.tunggu ? '<p class="ket cr-t"><i></i>Mencari di server…</p>' : ada ? '' : '<div class="kosong">' + ik('search') + '<b>Tidak ditemukan</b>' + (this.galat ? esc(this.galat) : 'Coba kata yang lebih pendek atau ejaan lain.') + '</div>') + (navigator.onLine === false || (!this.tunggu && API.putus) ? '<p class="ket cr-t">Tanpa internet: hanya mencari yang tersimpan di HP ini.</p>' : ''); Gambar.pasang(w);
  },
  pilih: function (b) {
    var k = b.dataset.c, s = this, r = this.h && this.h[k] && this.h[k].rows[b.dataset.i], i; if (k === 'kata') { i = $('[name=q]', this.l.el); i.value = b.dataset.v; return this.ketik(b.dataset.v); }
    this.ingat(); if (k === 'dokumen' && r.j === 'arsip') return Halaman.arsip.aksi.buka({ dataset: { id: r.id }, classList: b.classList });
    var q = this.q; this.l.tutup(); if (k === 'semua') { var st = Simpanan[b.dataset.m] = Simpanan[b.dataset.m] || {}; st.cari = q; return Router.ke(b.dataset.m); } if (k === 'menu') return Router.ke(r.ke); if (k === 'laporan') return bukaLaporan(r);
    if (k === 'nomor') { (Simpanan.nomor = Simpanan.nomor || {}).cari = r.nama; return Router.ke('nomor'); } if (k === 'dokumen') return this.dokumen(r); if (k === 'anggota') return this.orang(r);
  },
  /** Membuka halaman dokumennya, lalu isi dokumennya. */
  dokumen: function (r) {
    var hal = r.j === 'berkas' ? 'berkas' : 'bersama', ke = hal === 'berkas' && ArsipDok.admin() && r.uid ? 'berkas?f=' + encodeURIComponent(r.uid) : hal, sudah = false; (Simpanan[hal] = Simpanan[hal] || {}).cari = ''; if (hal === 'bersama') Simpanan[hal].kel = '';
    var f = function (e) { if (sudah || e.detail !== hal) return; sudah = true; document.removeEventListener('halaman', f); LihatDok.buka(r.id, Router.kini.tampil ? Router.kini.tampil.map(function (x) { return x.id; }) : [r.id]); }; document.addEventListener('halaman', f); setTimeout(function () { document.removeEventListener('halaman', f); }, 15000); Router.ke(ke);
  },
  orang: function (r) {
    var w = Nomor.wa(r.hp), b = function (ke, i, t, k) { return '<button type="button" class="baris-k" style="width:100%;text-align:left" data-kee="' + esc(ke) + '"><span class="ik-b">' + ik(i) + '</span><span class="isi-penuh"><b>' + t + '</b><span class="ket">' + k + '</span></span>' + ik('right') + '</button>'; };
    lembar({ judul: r.nama, isi: '<div class="baris" style="gap:14px;margin-bottom:12px">' + avatar(r) + '<div class="isi-penuh"><b style="font-weight:600">' + esc([r.regu, r.jabatan].filter(Boolean).join(' • ') || r.peran) + '</b><p class="ket">' + esc(r.peran) + (r.hp ? ' • ' + esc(r.hp) : '') + (r.aktif ? '' : ' • Nonaktif') + '</p></div></div>' + (r.hp ? '<div class="aksi-l" style="margin-bottom:6px"><a class="btn hijau" href="tel:' + esc(r.hp) + '">' + ik('telepon') + 'Telepon</a>' + (w ? '<a class="btn" href="https://wa.me/' + w + '" target="_blank" rel="noopener">' + ik('wa') + 'WhatsApp</a>' : '') + '</div>' : '') +
      (Sesi.boleh('daftar') && Sesi.me.penuh ? b('daftar', 'assignment', 'Laporannya', 'Semua laporan dari ' + esc(r.nama)) : '') + (Sesi.boleh('arsip') && Sesi.me.penuh && r.peran !== Sesi.boot.peran.RELAWAN ? b('arsip?t=cek&orang=' + r.id, 'fact_check', 'Kalender SKP', 'Hari yang sudah dan belum dicentang') : '') + (Sesi.me.penuh && Sesi.hak('laporan', 'baca') ? b('kilas', 'kilasan', 'Kilas Balik Tahunan', 'Jumlah kegiatan dan foto setahun') : '') + (Sesi.boleh('anggota') ? b('anggota', 'manage', 'Data anggota', 'Buka di Kelola Anggota') : ''),
      klik: function (e, l) { var t = e.target.closest('[data-kee]'), k = t && t.dataset.kee; if (!k) return; l.tutup(); if (k === 'kilas') return Kilas.buka(r.id); if (k === 'daftar' || k === 'anggota') (Simpanan[k] = Simpanan[k] || {}).cari = r.nama; Router.ke(k); }, siap: function (l) { Gambar.pasang(l.badan); } });
  }
};
Umum.cari = function () { Cari.buka(); };
document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'k' && Sesi.me && !Layar.el && !$('.edf,.kmr')) { e.preventDefault(); if (Cari.l) $('[name=q]', Cari.l.el).focus(); else Cari.buka(); } });
