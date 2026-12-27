/* ==========================================================================
   kilas.js — Kilas Balik Tahunan dan pintu gambar siap posting. (v3.17)
   Dibuka dari Akun Saya, Statistik, Dashboard (Desember dan Januari), dan
   hasil pencarian anggota. Penggambarnya (js/gambar.js) baru dimuat saat
   dibutuhkan, jadi Dashboard tetap ringan.
   ========================================================================== */
var Kilas = {
  boleh: function () { return !!Sesi.me && Sesi.me.id !== 'DARURAT' && Sesi.hak('laporan', 'baca'); },
  /** Desember menawarkan tahun ini, Januari tahun lalu. Bulan lain kosong. */
  musim: function () { var t = hariIni(), b = t.slice(5, 7); return b === '12' ? t.slice(0, 4) : b === '01' ? String(t.slice(0, 4) - 1) : ''; },
  kartu: function (r) { var t = this.musim(); return !t || !this.boleh() || !(r && r.total) || bacaL('kilas_t', '') === t ? '' : '<section class="kb-k"><button type="button" data-g="kilas" data-t="' + t + '"><span class="ik-b">' + ik('kilasan') + '</span><span class="isi-penuh"><b>Kilas Balik ' + t + '</b><small>Lihat kegiatan Anda setahun ini dalam satu gambar</small></span></button><button type="button" class="tbl-ik" data-g="kilas-tutup" data-t="' + t + '" aria-label="Sembunyikan kartu Kilas Balik">' + ik('close') + '</button></section>'; },
  baris: function () { return this.boleh() ? '<section class="kartu kb-s"><span class="ik-b a">' + ik('kilasan') + '</span><span class="isi-penuh"><b>Kilas Balik Tahunan</b><span class="ket">Ringkasan setahun tiap anggota, siap dibagikan</span></span><button type="button" class="btn kecil" data-g="kilas">Lihat</button></section>' : ''; },
  buka: function (id, tahun) {
    var s = this, st = { t: tahun || this.musim() || hariIni().slice(0, 4), o: id || '', foto: true, skp: false }, no = 0, c = document.createElement('canvas'), d = null, siap = null, gbr = {}; $$('.lembar').forEach(function (x) { x.remove(); });
    muatSkrip('js/gambar.js').then(function () {
      var ambil = function () { if (!d || !d.total) return null; if (!siap) roti('Tunggu sebentar, gambarnya sedang disusun.'); return siap && { bl: siap, nama: NamaBerkas.rapi('Kilas Balik ' + d.tahun + ' ' + d.orang.nama) }; };
      var l = lembar({ judul: 'Kilas Balik Tahunan', lebar: true, fokus: false, isi: '<div class="kb"><div class="kb-a"></div><div class="kb-g"></div><div class="kb-o" hidden></div></div>', tombol: KirimGambar.tombol(ambil), saatTutup: function () { no++; c.width = c.height = 0; },
        klik: function (e) { var b = e.target.closest('[data-th],.saklar'); if (!b) return; if (b.dataset.th) { st.t = b.dataset.th; return muat(); } var v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); st[b.dataset.a] = v; lukis(); }, ubah: function (e) { if (e.target.name === 'orang') { st.o = e.target.value; muat(); } } });
      var A = $('.kb-a', l.el), G = $('.kb-g', l.el), O = $('.kb-o', l.el), kaki = $('footer', l.el); c.setAttribute('role', 'img');
      var alat = function () {
        var th = d.ada.indexOf(d.tahun) < 0 ? d.ada.concat([d.tahun]).sort().reverse() : d.ada; A.innerHTML = (d.semua ? '<label class="medan"><span class="sr">Pilih anggota</span><select name="orang">' + d.semua.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === d.orang.id ? ' selected' : '') + '>' + esc(o[1]) + (o[0] === Sesi.me.id ? ' (Anda)' : '') + '</option>'; }).join('') + '</select></label>' : '') + (th.length > 1 ? '<div class="keping-b" role="group" aria-label="Tahun">' + th.map(function (t) { return '<button type="button" class="keping' + (t === d.tahun ? ' aktif' : '') + '" data-th="' + t + '" aria-pressed="' + (t === d.tahun) + '">' + t + '</button>'; }).join('') + '</div>' : '');
        O.innerHTML = (d.contoh.length ? '<div class="baris-k"><span class="isi-penuh"><b>Foto kegiatan</b></span>' + saklar('foto', st.foto, 'Foto kegiatan') + '</div>' : '') + (d.skp ? '<div class="baris-k"><span class="isi-penuh"><b>Capaian SKP</b><span class="ket">Nyalakan bila ingin ikut dibagikan</span></span>' + saklar('skp', st.skp, 'Capaian SKP') + '</div>' : '');
      };
      /* Angka dan grafiknya tampil dulu, fotonya menyusul. */
      var lukis = function () {
        var n = ++no; siap = null; var f = st.foto ? d.contoh.slice(0, 3) : [], jadi = function () { GambarKilas.lukis(c, d, { skp: st.skp, foto: f.map(function (x) { return gbr[x[0]]; }).filter(Boolean) }); }; Promise.all([Lukis.siap(), Lukis.ambilLogo()]).then(function () { if (n !== no) return; if (c.parentNode !== G) { G.innerHTML = ''; G.appendChild(c); } c.setAttribute('aria-label', GambarKilas.teks(d)); jadi(); return Promise.all(f.map(function (x) { return gbr[x[0]] || Gambar.penuh(x[0], x[1]).then(function (v) { return Gambar.img(v); }).then(function (im) { gbr[x[0]] = im; }).catch(function () { }); })); }).then(function () { if (n !== no) return; jadi(); return Lukis.jadi(c).then(function (b) { if (n === no) siap = b; }); }).catch(function (e) { if (n === no) roti(e.message, 'err'); });
      };
      var muat = function () {
        var n = ++no, p = { tahun: st.t }; siap = null; if (st.o && st.o !== Sesi.me.id) p.id_user = st.o; G.classList.add('dim'); if (!d) G.innerHTML = '<div class="rangka"></div>';
        Q('kilas.data', p).then(function (r) { if (n !== no) return; G.classList.remove('dim'); d = r; st.t = r.tahun; alat(); O.hidden = kaki.hidden = !r.total; if (r.total) return lukis(); G.innerHTML = '<div class="kosong">' + ik('kilasan') + '<b>Belum ada kegiatan pada ' + r.tahun + '</b>' + (r.orang.id === Sesi.me.id ? 'Laporan yang Anda kirim akan terangkum di sini.' : 'Pilih anggota atau tahun lain.') + '</div>'; }, function (e) { if (n !== no) return; G.classList.remove('dim'); kaki.hidden = true; G.innerHTML = '<div class="kosong">' + ik('kilasan') + '<b>Kilas Balik belum bisa dibuka</b>' + esc(e.code === 'NOT_FOUND' && !d ? 'Server masih memakai versi lama. Minta Admin memperbarui berkas .gs.' : e.message) + '</div>'; });
      }; muat();
    }, function (e) { roti(e.message, 'err'); });
  }
};
/** Pintu ke pembuat gambar siap posting. */
var Posting = {
  buka: function (o, b) { if (b) b.classList.add('sibuk'); return muatSkrip('js/gambar.js').then(function () { GambarPos.buka(o); }).catch(function (e) { roti(e.message, 'err'); }).then(function () { if (b) b.classList.remove('sibuk'); }); },
  laporan: function (r, b) { return this.buka({ judul: r.judul, tgl: tgl(r.tgl, 1), foto: r.foto.map(function (f) { return { id: f.id, k: r.id }; }) }, b); },
  /** Dari pilihan di Galeri. Judul dan tanggalnya diambil dari laporannya. */
  galeri: function (a, b) {
    if (!a.length) return; if (a.length > 9) { a = a.slice(0, 9); roti('Satu gambar paling banyak 9 foto. Dipakai 9 foto pertama.'); } var t = a.map(function (f) { return f.lap.tgl; }).sort(), dari = t[0], sampai = t[t.length - 1], jd = {}; a.forEach(function (f) { jd[f.lap.judul] = 1; }); jd = Object.keys(jd);
    return this.buka({ semua: true, judul: jd.length === 1 ? jd[0] : 'Kegiatan ' + (a[0].lap.regu && a.every(function (f) { return f.lap.regu === a[0].lap.regu; }) ? a[0].lap.regu : 'Pemadam Kebakaran'), tgl: dari === sampai ? tgl(dari, 1) : tgl(dari, 1) + ' - ' + tgl(sampai, 1), foto: a.map(function (f) { return { id: f.id, k: f.lap.id }; }) }, b);
  }
};
Umum.kilas = function (b) { Kilas.buka('', b && b.dataset.t); };
Umum['kilas-tutup'] = function (b) { simpanL('kilas_t', b.dataset.t); b.closest('.kb-k').remove(); roti('Kilas Balik tetap bisa dibuka dari Akun Saya.'); };
