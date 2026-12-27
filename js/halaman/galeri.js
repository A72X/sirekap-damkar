/* ==========================================================================
   galeri.js — Galeri Foto: semua foto dari semua laporan dalam satu menu,
   terbaru dulu, dikelompokkan per tanggal. (v3.15)
   Yang terlihat sama dengan Daftar Laporan: Admin dan Pimpinan melihat semua
   foto, peran lain hanya foto dari laporannya sendiri. Server yang menjaganya.
   ========================================================================== */
Halaman.galeri = {
  judul: 'Galeri Foto', PER: 60,
  kepala: function () { return { sub: Sesi.me.penuh ? 'Semua foto dari laporan anggota' : 'Semua foto dari laporan Anda' }; },
  muat: function () { return [['galeri.list', this.isian({}, 1)]]; },
  /** Permintaan untuk satu halaman galeri. st = {cari, f: {dari, sampai, id_user}}. */
  isian: function (st, hal) { var p = { per: this.PER }, f = st.f || {}; ['dari', 'sampai', 'id_user'].forEach(function (k) { if (f[k]) p[k] = f[k]; }); if (st.cari) p.cari = st.cari; if (hal > 1) p.halaman = hal; return p; },
  /** Foto yang sedang dibuka penuh jangan diganti dari bawahnya. */
  tanpaSegar: function () { return !!$('.lihat'); },
  disaring: function (c) { var f = c.st.f || {}; return !!(c.st.cari || f.dari || f.sampai || f.id_user); },

  render: function (c) {
    var s = this, st = c.st; st.f = st.f || {}; st.hal = st.hal || 1; return this.ambil(c).then(function (a) {
      s.olah(c, a); var org = a[0].orang || [], f = st.f; if (f.id_user && !org.some(function (o) { return o[0] === f.id_user; })) org = org.concat([[f.id_user, 'Anggota terpilih', 0]]);
      c.el.innerHTML = '<div class="gl-alat"><label class="cari">' + ik('search') + '<span class="sr">Cari foto</span><input type="search" name="gc" placeholder="Cari kegiatan atau ' + (Sesi.me.penuh ? 'anggota' : 'keterangan') + '" value="' + esc(st.cari || '') + '" autocomplete="off" enterkeyhint="search"></label>'
        + (org.length > 1 ? '<label class="medan gl-o"><span class="sr">Pilih anggota</span><select name="go"><option value="">Semua anggota</option>' + org.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === f.id_user ? ' selected' : '') + '>' + esc(o[1]) + (o[2] ? ' (' + angka(o[2]) + ')' : '') + '</option>'; }).join('') + '</select></label>' : '') + '</div>' + Rentang.html(f) + '<div id="gl-isi">' + s.isi(c) + '</div>';
    });
  },
  /** Semua halaman yang sudah pernah digulir, supaya galeri tidak meloncat saat datanya diperbarui. */
  ambil: function (c) { var a = [], i; for (i = 1; i <= c.st.hal; i++) a.push(Q('galeri.list', this.isian(c.st, i))); return Promise.all(a); },
  olah: function (c, a) { c.fo = []; c.ada = {}; this.tambah(c, a); c.lapor = a[0].laporan; },
  /** Foto yang sama tidak masuk dua kali bila ada laporan baru di antara dua halaman. */
  tambah: function (c, a) { var n = c.fo.length; a.forEach(function (d) { c.total = d.total; d.rows.forEach(function (r) { if (c.ada[r.id] || !d.lap[r.k]) return; c.ada[r.id] = 1; c.fo.push({ id: r.id, n: r.n, ket: r.ket || '', lap: d.lap[r.k] }); }); }); c.habis = c.st.hal * this.PER >= c.total; return n; },
  hari: function (t) { return t === hariIni() ? 'Hari ini' : t === geserHari(-1) ? 'Kemarin' : tgl(t, 1); },
  sel: function (f, i) { return '<button type="button" class="gl" data-a="lihat" data-i="' + i + '" aria-label="' + esc('Foto ' + f.lap.judul + ', ' + tgl(f.lap.tgl) + (Sesi.me.penuh ? ', ' + f.lap.nama : '')) + '">' + ik('image') + '</button>'; },
  isi: function (c) {
    if (!c.fo.length) return '<div class="kartu kosong" style="margin-top:14px">' + Adegan.html('ksg', '', 'kamera') + (this.disaring(c) ? '<b>Tidak ada foto yang cocok</b>Ganti kata pencarian atau rentang waktunya.<button class="btn garis" style="margin-top:12px" data-a="bersih">Tampilkan semua foto</button>' : '<b>Belum ada foto</b>Foto dari laporan yang dikirim langsung terkumpul di sini.' + (Sesi.hak('laporan') ? '<a class="btn utama-b" style="margin-top:12px" role="link" tabindex="0" data-ke="input">' + ik('add_photo') + 'Input laporan</a>' : '')) + '</div>';
    return '<p class="ket gl-n" role="status"><b>' + angka(c.total) + ' foto</b> dari ' + angka(c.lapor) + ' laporan</p><div id="gl-d">' + this.kelompok(c, 0) + '</div>' + this.kaki(c);
  },
  kelompok: function (c, dari) { var s = this, h = '', hr = ''; c.fo.slice(dari).forEach(function (f, i) { var t = f.lap.tgl; if (t !== hr) { h += (hr ? '</div>' : '') + '<h3 class="hr-lap">' + s.hari(t) + '</h3><div class="gl-g" data-t="' + esc(t) + '">'; hr = t; } h += s.sel(f, dari + i); }); return h + (hr ? '</div>' : ''); },
  kaki: function (c) { return '<div class="gl-l">' + (c.habis ? '<p class="ket">' + (c.total > this.PER ? 'Semua foto sudah ditampilkan.' : '') + '</p>' : '<button class="btn garis" data-a="lagi">' + ik('down') + 'Tampilkan foto lainnya</button>') + '</div>'; },

  siap: function (c) {
    var s = this, i = $('[name=gc]', c.el), o = $('[name=go]', c.el), ganti = function () { s.mulai(c); s.saring(c); }; Rentang.siap(c.el); this.amati(c);
    i.addEventListener('input', debounce(function () { var v = i.value.trim(); if (c.basi() || v === (c.st.cari || '')) return; c.st.cari = v; ganti(); }, 260)); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') i.blur(); });
    if (o) o.addEventListener('change', function () { c.st.f.id_user = o.value; ganti(); });
  },
  /** Pencarian atau rentang baru: kembali ke halaman pertama. ns menandai jawaban lama yang harus dibuang. */
  mulai: function (c) { c.st.hal = 1; c.ns = (c.ns || 0) + 1; c.jl = null; },
  /** Hanya fotonya yang diganti, jadi tulisan di kotak cari tidak terputus. Jawaban yang sudah disusul pencarian baru dibuang. */
  saring: function (c) {
    var s = this, w = $('#gl-isi', c.el), n = c.ns, t = setTimeout(function () { w.classList.add('dim'); }, 120);
    this.ambil(c).then(function (a) { clearTimeout(t); if (c.basi() || n !== c.ns || !w.isConnected) return; w.classList.remove('dim'); s.olah(c, a); w.innerHTML = s.isi(c); s.amati(c); }, function (e) { clearTimeout(t); w.classList.remove('dim'); if (n === c.ns && !c.basi()) roti(e.message, 'err'); });
  },
  /** Gambar kecil dimuat saat hampir terlihat dan dilepas lagi setelah jauh, supaya ribuan foto pun ringan di HP. */
  amati: function (c) {
    var s = this, w = $('#gl-isi', c.el), kaki = $('.gl-l', w); if (c.io) c.io.disconnect(); if (c.io2) c.io2.disconnect(); c.io = c.io2 = null; if (!w) return;
    if (window.IntersectionObserver) {
      c.io = new IntersectionObserver(function (a) { a.forEach(function (x) { if (x.isIntersecting) s.muatSel(c, x.target); else s.lepasSel(x.target); }); }, { rootMargin: '700px 0px' });
      c.io2 = new IntersectionObserver(function (a) { if (a.some(function (x) { return x.isIntersecting; }) && !c.habis) s.lagi(c).catch(function () { }); }, { rootMargin: '900px 0px' }); if (kaki && !c.habis) c.io2.observe(kaki);
    }
    this.pantau(c, $$('.gl', w));
  },
  pantau: function (c, a) { var s = this; a.forEach(function (b) { if (Gambar.m['k_' + c.fo[b.dataset.i].id] || !c.io) s.muatSel(c, b); if (c.io) c.io.observe(b); }); },
  muatSel: function (c, b) { var f = c.fo[b.dataset.i]; if (!f || b._f === f.id) return; b._f = f.id; Gambar.kecil(f.id, f.lap.id).then(function (v) { if (b._f !== f.id) return; if (!v) { b._f = ''; return; } b.innerHTML = '<img alt="" src="' + v + '">'; b.classList.add('ada'); }); },
  lepasSel: function (b) { if (!b._f) return; b._f = ''; b.classList.remove('ada'); b.innerHTML = ik('image'); },
  /** Halaman berikutnya. Dipanggil saat bawah galeri hampir terlihat, dari tombolnya, dan dari foto yang sedang dibuka penuh. */
  lagi: function (c) {
    var s = this; if (c.habis) return Promise.resolve(); if (c.jl) return c.jl; var n = c.ns; c.st.hal++; return c.jl = Q('galeri.list', this.isian(c.st, c.st.hal)).then(function (d) {
      if (n !== c.ns) return; c.jl = null; if (c.basi()) return; var dari = s.tambah(c, [d]), w = $('#gl-d', c.el), t = document.createElement('div'), ak = w && w.lastElementChild, a; if (!w) return; t.innerHTML = s.kelompok(c, dari); a = $$('.gl', t);
      if (ak && t.children[1] && ak.dataset.t === t.children[1].dataset.t) { t.children[0].remove(); while (t.firstChild.firstChild) ak.appendChild(t.firstChild.firstChild); t.firstChild.remove(); } while (t.firstChild) w.appendChild(t.firstChild);          // tanggal yang sama disambung, bukan diulang judulnya
      var k = $('.gl-l', c.el); k.insertAdjacentHTML('beforebegin', s.kaki(c)); k.remove(); if (c.io2) { c.io2.disconnect(); if (!c.habis) c.io2.observe($('.gl-l', c.el)); } s.pantau(c, a);
    }, function (e) { if (n === c.ns) { c.jl = null; c.st.hal--; } throw e; });
  },
  pergi: function (c) { if (c.io) c.io.disconnect(); if (c.io2) c.io2.disconnect(); },
  aksi: {
    lihat: function (b, c) { var a = c.fo; Foto.lihat({ foto: a }, Number(b.dataset.i), { total: c.total, buka: function (r) { bukaLaporan(r); }, lagi: function () { return Halaman.galeri.lagi(c).then(function () { for (var j = a.length; j < c.fo.length; j++) a.push(c.fo[j]); }); } }); },
    lagi: function (b, c) { b.classList.add('sibuk'); Halaman.galeri.lagi(c).catch(function (e) { b.classList.remove('sibuk'); roti(e.message, 'err'); }); },
    rentang: function (b, c) { Rentang.klik(b, c.st.f, function (v) { c.st.f = Object.assign({}, c.st.f, v); Halaman.galeri.mulai(c); Router._gambar(c, true); }); },
    bersih: function (b, c) { c.st.f = {}; c.st.cari = ''; Halaman.galeri.mulai(c); Router._gambar(c, true); }
  }
};
