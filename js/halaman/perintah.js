/* ==========================================================================
   perintah.js — Perintah Tugas. (v3.32)
   Admin memberi tugas dengan batas waktu kepada anggota yang dipilih. Anggota melihatnya di Dashboard, lalu mengirim
   laporan dari tugas itu: formulirnya sudah terisi nama kegiatannya, dan tugasnya selesai sendiri setelah laporannya masuk.
   Tugas yang belum selesai ikut auth.boot (boot.perintah), jadi tetap terlihat tanpa sinyal.
   ========================================================================== */
'use strict';
var Perintah = {
  LIHAT: 6,
  /** Tugas saya yang belum selesai. Yang laporannya sedang menunggu sinyal di HP ini ditandai q. */
  saya: function () { var a = (Sesi.boot || {}).perintah || []; return a.map(function (t) { return Object.assign({}, t, { q: Perintah.antre(t.id) }); }); },
  antre: function (id) { return Antrean.isi.filter(function (x) { return x.uid === undefined || x.uid === Sesi.id; }).some(function (x) { return x.isi && x.isi.tugas === id; }) ? 1 : 0; },
  cari: function (id) { var d = Data.punya('perintah.list', {}); return ((Sesi.boot || {}).perintah || []).concat(d ? d.saya.filter(function (t) { return !t.kg && !t.tutup; }) : []).filter(function (t) { return t.id === id; })[0]; },
  /** Batas waktu dalam kata: [warna pil, tulisan, terlambat]. */
  batas: function (b) {
    if (!b) return ['', 'Tanpa batas waktu', 0]; var n = Math.round((new Date(b + 'T12:00:00') - new Date(hariIni() + 'T12:00:00')) / 864e5);
    return n < 0 ? ['m', 'Lewat ' + -n + ' hari', 1] : n === 0 ? ['a', 'Batasnya hari ini', 0] : n === 1 ? ['a', 'Batasnya besok', 0] : n < 7 ? ['b', n + ' hari lagi', 0] : ['', 'Batas ' + tgl(b), 0];
  },
  pil: function (b) { var x = this.batas(b); return '<span class="pil ' + x[0] + '">' + ik('clock') + x[1] + '</span>'; },
  /** Kartu di Dashboard, hanya bila ada tugas yang belum selesai. */
  kartu: function () {
    if (!Sesi.boleh('perintah')) return ''; var a = this.saya(), s = this, n = a.length; if (!n) return '';
    return '<section class="kartu kt pt" aria-label="Perintah Tugas"><div class="kt-a"><span class="ik-b ' + (a.some(function (t) { return s.batas(t.b)[2] && !t.q; }) ? 'm' : 'a') + '">' + ik('check_box') + '</span><div class="isi-penuh"><h2>Perintah Tugas</h2><p><b>' + n + ' tugas untuk Anda</b></p></div><a class="btn kecil garis" role="link" tabindex="0" data-ke="perintah" aria-label="Semua tugas">Semua</a></div><ul class="kt-p">' + a.slice(0, 3).map(function (t) { return '<li><div class="kt-n"><b>' + esc(t.j) + '</b></div><p>' + s.pil(t.b) + '</p>' + s.tombol(t) + '</li>'; }).join('') + '</ul></section>';
  },
  tombol: function (t) { return t.q ? '<p class="ket pt-q">' + ik('cloud_upload') + 'Laporannya menunggu dikirim dari HP ini.</p>' : '<div class="kt-t"><a class="btn hijau kecil" role="link" tabindex="0" data-ke="input?tugas=' + esc(t.id) + '">' + ik('add') + 'Kirim laporan</a><button type="button" class="btn kecil" data-g="tugas-kait" data-id="' + esc(t.id) + '">Sudah saya kirim</button></div>'; },

  /* ---------------- halaman */
  gambar: function (c, d) {
    var s = this, admin = Sesi.me.role === 'ADMIN' && !!d.semua, punya = d.saya.length > 0, t, h = ''; if (c.q.id && c._bk !== c.q.id) c._bk = c.st.b = c.q.id; t = c.st.t = admin ? (c.q.id && !c.st.t && !d.semua.some(function (x) { return x.id === c.q.id; }) ? 'saya' : c.st.t || 'semua') : 'saya'; c.d = d; if (!punya && admin) t = c.st.t = 'semua';
    if (admin) h += '<div class="baris antara lipat pt-k">' + (punya ? '<div class="tab datar" role="group" aria-label="Daftar tugas"><button type="button" data-a="tab" data-t="semua" class="' + (t === 'semua' ? 'aktif' : '') + '" aria-pressed="' + (t === 'semua') + '">Semua tugas</button><button type="button" data-a="tab" data-t="saya" class="' + (t === 'saya' ? 'aktif' : '') + '" aria-pressed="' + (t === 'saya') + '">Untuk saya</button></div>' : '<span></span>') + '<button type="button" class="btn utama-b" data-a="baru">' + ik('add') + 'Beri tugas</button></div>';
    c.el.innerHTML = h + (t === 'saya' ? s.milik(c, d.saya) : s.admin(c, d.semua)); var k = c.q.id && $('[data-tg="' + c.q.id + '"]', c.el); if (k) k.classList.add('lb'); if (k && c._id !== c.q.id) { c._id = c.q.id; setTimeout(function () { if (k.isConnected) k.scrollIntoView({ block: 'center' }); }, 60); } this.terbaca();
  },
  kosong: function (b, k) { return '<div class="kartu kosong">' + Adegan.siaga() + '<b>' + b + '</b>' + k + '</div>'; },
  lagi: function (c, k, a, fn) { var n = c.st['n' + k] || this.LIHAT; return a.slice(0, n).map(fn).join('') + (a.length > n ? '<button type="button" class="btn garis" data-a="lagi" data-k="' + k + '">' + ik('down') + 'Tampilkan ' + Math.min(12, a.length - n) + ' lagi</button>' : ''); },
  /** Tugas untuk saya: yang belum selesai di atas. */
  milik: function (c, a) {
    var s = this, blm = a.filter(function (t) { return !t.kg && !t.tutup; }), sdh = a.filter(function (t) { return t.kg || t.tutup; }); if (!a.length) return this.kosong('Belum ada tugas untuk Anda', 'Tugas dari Admin muncul di sini dan di Dashboard.');
    return '<section class="pt-d">' + (blm.length ? s.lagi(c, 'b', blm, function (t) { t = Object.assign({}, t, { q: s.antre(t.id) }); return '<article class="kartu pt-i" data-tg="' + esc(t.id) + '"><h3>' + esc(t.j) + '</h3><p class="pt-m">' + s.pil(t.b) + '<span class="ket">dari ' + esc(t.o) + ', ' + lalu(t.w) + '</span></p>' + (t.i ? '<p class="pt-t">' + esc(t.i) + '</p>' : '') + s.tombol(t) + '</article>'; }) : s.kosong('Semua tugas sudah selesai', 'Terima kasih. Tugas baru akan muncul di sini.')) + '</section>'
      + (sdh.length ? '<h2 class="jdl2 pt-j">Sudah selesai</h2><section class="pt-d">' + s.lagi(c, 's', sdh, function (t) { return '<article class="kartu pt-i sdh" data-tg="' + esc(t.id) + '"><h3>' + esc(t.j) + '</h3>' + (t.kg ? '<p class="pt-m"><span class="pil h">' + ik('check') + 'Selesai</span><span class="ket">' + tgl(String(t.s).slice(0, 10)) + '</span></p><div class="kt-t"><a class="btn kecil garis" role="link" tabindex="0" data-ke="daftar?buka=' + esc(t.kg) + '">' + ik('assignment') + esc(t.lt) + '</a>' + (t.tutup ? '' : '<button type="button" class="btn kecil" data-a="lepas" data-id="' + esc(t.id) + '">Bukan laporan ini</button>') + '</div>' : '<p class="pt-m"><span class="pil">Ditutup Admin</span></p>') + '</article>'; }) + '</section>' : '');
  },
  /** Semua tugas, untuk Admin: siapa yang sudah dan belum. */
  admin: function (c, a) {
    var s = this; if (!a.length) return this.kosong('Belum ada tugas', 'Tekan Beri tugas, pilih anggotanya, lalu tentukan batas waktunya.'); return '<section class="pt-d">' + s.lagi(c, 'a', a, function (t) {
      var n = t.orang.length, beres = n > 0 && t.n >= n, buka = c.st.b === t.id, blm = t.orang.filter(function (o) { return !o[3]; });
      return '<article class="kartu pt-i' + (t.tutup || beres ? ' sdh' : '') + '" data-tg="' + esc(t.id) + '"><div class="pt-h"><h3 class="isi-penuh">' + esc(t.j) + '</h3><button type="button" class="tbl-ik" data-a="menu" data-id="' + esc(t.id) + '" aria-label="Atur tugas ' + esc(t.j) + '">' + ik('more') + '</button></div><p class="pt-m">' + (t.tutup ? '<span class="pil">Ditutup</span>' : beres ? '<span class="pil h">' + ik('check') + 'Selesai semua</span>' : s.pil(t.b)) + '<span class="ket">' + lalu(t.w) + '</span></p>' + (t.i ? '<p class="pt-t">' + esc(t.i) + '</p>' : '')
        + '<div class="rel pt-r" role="img" aria-label="' + t.n + ' dari ' + n + ' anggota selesai"><i style="width:' + (n ? Math.round(t.n / n * 100) : 0) + '%"></i></div><button type="button" class="pt-b" data-a="buka" data-id="' + esc(t.id) + '" aria-expanded="' + buka + '"><b>' + t.n + ' dari ' + n + ' anggota selesai</b>' + ik(buka ? 'up' : 'down') + '</button>'
        + (buka ? '<div class="pt-o">' + t.orang.map(function (o) { return o[3] ? '<a role="link" tabindex="0" data-ke="daftar?buka=' + esc(o[3]) + '"><span class="ik-b h">' + ik('check') + '</span><span class="isi-penuh"><b>' + esc(o[1]) + '</b><small>Selesai ' + tgl(String(o[4]).slice(0, 10)) + '</small></span>' + ik('right') + '</a>' : '<div><span class="ik-b n">' + ik('clock') + '</span><span class="isi-penuh"><b>' + esc(o[1]) + '</b><small>' + (o[5] ? 'Sudah dilihat, belum selesai' : 'Belum dilihat') + '</small></span></div>'; }).join('') + (blm.length && !t.tutup ? '<button type="button" class="btn kecil garis" data-a="salin" data-id="' + esc(t.id) + '">' + ik('copy') + 'Salin nama yang belum</button>' : '') + '</div>' : '') + '</article>';
    }) + '</section>';
  },
  /** Halaman tugas sudah dilihat: titik merah di lonceng ikut hilang. */
  terbaca: function () { if (((Sesi.boot || {}).perintah || []).some(function (t) { return t.baru; })) Lonceng.baca('', '', { tugas: 'semua' }); },
  ubah: function (c, fn) { Data.tambal('perintah.list', {}, fn); if (c && !c.basi()) this.gambar(c, Data.punya('perintah.list', {}) || c.d); },

  /* ---------------- anggota: laporannya ternyata sudah terkirim */
  kait: function (id) {
    var t = this.cari(id), s = this; if (!t) return roti('Tugas ini sudah selesai atau ditutup.', 'err'); return Q('lap.list', LAP).then(function (d) {
      var a = d.rows.filter(function (r) { return r.uid === Sesi.id && !r.bagi; }).slice(0, 30); if (!a.length) return roti('Belum ada laporan Anda. Tekan Kirim laporan.', 'err');
      lembar({ judul: 'Laporan yang mana?', fokus: false, isi: '<p class="ket" style="margin-bottom:8px">Pilih laporan yang menyelesaikan tugas <b>' + esc(t.j) + '</b>.</p><div class="by-l">' + a.map(function (r) { return '<button type="button" class="baris-k" style="width:100%;text-align:left" data-kg="' + esc(r.id) + '"><span class="ik-b">' + ik('assignment') + '</span><span class="isi-penuh"><b>' + esc(r.judul) + '</b><span class="ket">' + tgl(r.tgl) + ' • ' + r.jf + ' foto</span></span></button>'; }).join('') + '</div>', klik: function (e, l) { var b = e.target.closest('[data-kg]'); if (!b || b.classList.contains('sibuk')) return; b.classList.add('sibuk'); s.pasang(id, b.dataset.kg, t).then(function () { l.tutup(); }, function (er) { b.classList.remove('sibuk'); roti(er.message, 'err'); }); } });
    }, function (e) { roti(e.message, 'err'); });
  },
  pasang: function (id, kg, t) { return T('perintah.kait', { id: id, kg: kg }, { diam: true, sesudah: [['perintah.list', {}], ['auth.boot', {}]] }).then(function () { Perintah.hilang(id); roti('Tugas "' + t.j + '" selesai.', 'ok', { label: 'Urungkan', fn: function () { Perintah.lepas(id); } }); }); },
  lepas: function (id) { return T('perintah.kait', { id: id, lepas: 1 }, { diam: true, sesudah: [['perintah.list', {}], ['auth.boot', {}]] }).then(function () { roti('Tugasnya dibuka lagi.'); Sesi.segarkan(true); Perintah.segar(); }, function (e) { roti(e.message, 'err'); }); },
  hilang: function (id) { var b = Sesi.boot; if (b && b.perintah) { b.perintah = b.perintah.filter(function (t) { return t.id !== id; }); simpanL('boot_' + Sesi.id, b); Shell.perbarui(); } this.segar(); Sesi.segarkan(true); },
  segar: function () { if (Router.kini && /^(beranda|perintah)$/.test(Router.kini.id)) Router.segarkanDiam(); },

  /* ---------------- formulir Input Laporan: laporan untuk tugas */
  /** Isi awal formulir dari ?tugas=. v = draf yang tersimpan di HP. Jawabannya tugas yang sedang dikerjakan, atau null. */
  siapkan: function (c, v, berisi) {
    var id = c.q.tugas || v.tugas, t = id && this.cari(id); if (c.q.tugas && !t) roti('Tugas ini sudah selesai atau ditutup.', 'err'); if (!t) { delete v.tugas; return null; }
    if (c.q.tugas && v.tugas !== id) { c.sisaTugas = berisi; if (!berisi) v.jenis_kegiatan = t.k || t.j; } v.tugas = id; return t;
  },
  kartuForm: function (t) { return '<div class="catatan h pt-f" id="untuk-tugas">' + ik('check_box') + '<span class="isi-penuh">Laporan untuk tugas <b>' + esc(t.j) + '</b>' + (t.b ? '. ' + this.batas(t.b)[1] + '.' : '') + '</span><input type="hidden" name="tugas" value="' + esc(t.id) + '"><button type="button" class="btn kecil" data-a="tugas-lepas">Lepas</button></div>'; },

  /* ---------------- Admin: memberi dan mengubah tugas */
  form: function (c, t) {
    var s = this; return Q('perintah.orang', {}).then(function (orang) {
      var po = {}, rg = '', cari = '', regu = [], cid = uid('ptg-'), isi = function (o) { return o[0] === Sesi.id; }; if (t) t.orang.forEach(function (o) { po[o[0]] = 1; if (!orang.some(function (x) { return x[0] === o[0]; })) orang = orang.concat([[o[0], o[1], o[2], '']]); }); orang.forEach(function (o) { if (o[2] && regu.indexOf(o[2]) < 0) regu.push(o[2]); }); regu.sort();
      var tampak = function () { var q = cari.toLowerCase().trim(); return orang.filter(function (o) { return (!rg || o[2] === rg) && (!q || (o[1] + ' ' + o[2] + ' ' + o[3]).toLowerCase().indexOf(q) > -1); }); }, pilih = function () { return orang.filter(function (o) { return po[o[0]]; }); };
      var hReg = function () { return [''].concat(regu).map(function (r) { return '<button type="button" class="keping' + (r === rg ? ' aktif' : '') + '" data-kr="' + esc(r) + '" aria-pressed="' + (r === rg) + '">' + (r ? esc(r) : 'Semua regu') + '</button>'; }).join(''); };
      var hOrg = function () { var v = tampak(), b = v.filter(function (o) { return !isi(o); }), y = b.length && b.every(function (o) { return po[o[0]]; }); if (!v.length) return '<p class="ket" style="padding:14px 0">Tidak ada anggota yang cocok.</p>'; return (b.length > 1 ? '<button type="button" class="by-o by-s" role="checkbox" aria-checked="' + !!y + '" data-ko="*"><span class="by-k">' + ik('check') + '</span><b class="isi-penuh">Pilih semua' + (rg ? ' ' + esc(rg) : '') + ' (' + b.length + ')</b></button>' : '') + v.map(function (o) { return '<button type="button" class="by-o" role="checkbox" aria-checked="' + !!po[o[0]] + '" data-ko="' + esc(o[0]) + '"><span class="by-k">' + ik('check') + '</span><span class="isi-penuh"><b>' + esc(o[1]) + (isi(o) ? ' (Anda)' : '') + '</b><small>' + esc([o[2], o[3]].filter(Boolean).join(' • ')) + '</small></span></button>'; }).join(''); };
      var kaki = function (l) { var b = $('footer .utama-b', l.el), n = pilih().length; b.lastChild.textContent = t ? 'Simpan' : n ? 'Kirim ke ' + n + ' anggota' : 'Kirim'; };
      var cepat = [[0, 'Hari ini'], [1, 'Besok'], [3, '3 hari'], [7, '7 hari']], l = lembar({ judul: t ? 'Ubah Tugas' : 'Beri Tugas', lebar: true, fokus: !t && matchMedia('(min-width:1024px)').matches,
        isi: medan({ n: 'judul', l: 'Tugas', v: t ? t.j : '', wajib: 1, ph: 'Contoh: Foto perawatan APAR pos', attr: 'maxlength="120" autocomplete="off" autocapitalize="sentences"' }) + medan({ n: 'isi', l: 'Keterangan (opsional)', t: 'area', v: t ? t.i : '', ph: 'Petunjuk singkat untuk anggota', attr: 'rows="2" maxlength="1000"' }) + medan({ n: 'batas', l: 'Batas waktu', t: 'date', v: t ? t.b : geserHari(3), attr: 'min="' + (t && t.b && t.b < hariIni() ? t.b : hariIni()) + '"', b: 'Kosongkan bila tidak ada batasnya.' }) + '<div class="keping-b pt-c" role="group" aria-label="Batas waktu cepat">' + cepat.map(function (x) { return '<button type="button" class="keping" data-kb="' + geserHari(x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + medan({ n: 'jenis', l: 'Nama kegiatan di laporannya (opsional)', v: t ? t.k : '', ph: 'Bila kosong, sama dengan nama tugas', attr: 'maxlength="150" autocomplete="off"' })
          + '<div data-m="orang"><h3 class="kth-j">Untuk siapa</h3>' + (orang.length > 6 ? '<label class="cari kb-c">' + ik('search') + '<span class="sr">Cari anggota</span><input type="search" name="kc" placeholder="Cari nama anggota" autocomplete="off" enterkeyhint="search"></label>' : '') + (regu.length > 1 ? '<div class="keping-b by-r" role="group" aria-label="Regu" id="kb-r">' + hReg() + '</div>' : '') + '<div id="by-o">' + hOrg() + '</div></div>',
        ketik: function (e, l) { if (e.target.name !== 'kc') return; cari = e.target.value; $('#by-o', l.badan).innerHTML = hOrg(); },
        klik: function (e, l) {
          var b = e.target.closest('[data-ko],[data-kr],[data-kb]'), v, k, x, y; if (!b) return; if (b.dataset.kb) { $('[name=batas]', l.badan).value = b.dataset.kb; return; } k = 'kr' in b.dataset ? 'kr' : 'ko'; v = b.dataset[k];
          if (k === 'kr') { rg = v; $('#kb-r', l.badan).innerHTML = hReg(); } else if (v === '*') { x = tampak().filter(function (o) { return !isi(o); }); y = x.every(function (o) { return po[o[0]]; }); x.forEach(function (o) { if (y) delete po[o[0]]; else po[o[0]] = 1; }); } else if (po[v]) delete po[v]; else po[v] = 1;
          $('#by-o', l.badan).innerHTML = hOrg(); kaki(l); if (pilih().length) { x = $('[data-m=orang] .galat', l.badan); if (x) { x.remove(); $('[data-m=orang]', l.badan).classList.remove('salah'); } } var f = $$('[data-' + k + ']', l.badan).filter(function (z) { return z.dataset[k] === v; })[0]; if (f) f.focus({ preventScroll: true });
        },
        tombol: [{ t: 'Batal' }, { t: t ? 'Simpan' : 'Kirim', i: t ? 'save' : 'send', k: 'utama-b', fn: function (l) {
          var v = nilaiForm(l.badan), u = pilih().map(function (o) { return o[0]; }), g = {}; v.judul = v.judul.trim(); if (!v.judul) g.judul = 'Tulis tugasnya.'; if (v.batas && v.batas < hariIni() && !(t && t.b === v.batas)) g.batas = 'Pilih hari ini atau sesudahnya.'; if (!u.length) g.orang = 'Pilih minimal satu anggota.'; var k = Object.keys(g); if (k.length) { galatForm(l.badan, { message: g[k[0]], fields: g }); return false; }
          return T('perintah.simpan', { id: t ? t.id : undefined, judul: v.judul, isi: v.isi, jenis: v.jenis, batas: v.batas, orang: u, cid: cid }, { sesudah: [['perintah.list', {}], ['auth.boot', {}]] }).then(function (r) { l.tutup(); roti(t ? 'Tugas diperbarui.' : 'Tugas dikirim ke ' + r.n + ' anggota.', 'ok'); Sesi.segarkan(true); if (!c.basi()) { c.st.t = 'semua'; Router.segarkanDiam(); } return false; }, function (e) { galatForm(l.badan, e); return false; });
        } }] }); kaki(l);
    }, function (e) { roti(e.message, 'err'); });
  },
  menu: function (c, t) {
    var s = this, baris = function (k, i, w, j, x) { return '<button type="button" class="baris-k" style="width:100%;text-align:left" data-m2="' + k + '"><span class="ik-b ' + w + '">' + ik(i) + '</span><span class="isi-penuh"><b>' + j + '</b><span class="ket">' + x + '</span></span></button>'; };
    lembar({ judul: t.j, isi: baris('ubah', 'edit', '', 'Ubah tugas', 'Ganti tulisan, batas waktu, atau anggotanya') + (t.tutup ? baris('tutup', 'refresh', 'h', 'Buka lagi', 'Tugasnya muncul lagi di Dashboard anggota') : baris('tutup', 'check_circle', 'h', 'Tutup tugas', 'Tidak ditagih lagi, laporannya tetap ada')) + baris('hapus', 'delete', 'm', 'Hapus tugas', 'Laporan anggota tidak ikut terhapus'), klik: function (e, l) {
      var b = e.target.closest('[data-m2]'), k = b && b.dataset.m2; if (!b) return; l.tutup(); if (k === 'ubah') return s.form(c, t);
      if (k === 'tutup') { var y = t.tutup ? 0 : 1; s.ubah(c, function (d) { d.semua.concat(d.saya).forEach(function (x) { if (x.id === t.id) x.tutup = y; }); }); return T('perintah.tutup', { id: t.id, buka: y ? undefined : 1 }, { diam: true, sesudah: [['perintah.list', {}], ['auth.boot', {}]] }).then(function () { roti(y ? 'Tugas ditutup.' : 'Tugas dibuka lagi.', 'ok'); Sesi.segarkan(true); }, function (er) { roti(er.message, 'err'); Data.setelahTulis(); Router.muatUlang(); }); }
      tanya('Hapus tugas ini?', 'Tugas "' + esc(t.j) + '" hilang dari daftar semua anggota dan tidak bisa dikembalikan. Laporan yang sudah mereka kirim tetap ada.', 'Hapus', 'merah').then(function (y2) { if (!y2) return; T('perintah.hapus', { id: t.id }, { sesudah: [['perintah.list', {}], ['auth.boot', {}]] }).then(function () { roti('Tugas dihapus.', 'ok'); s.ubah(c, function (d) { ['semua', 'saya'].forEach(function (q) { if (d[q]) d[q] = d[q].filter(function (x) { return x.id !== t.id; }); }); }); Sesi.segarkan(true); }, function (er) { roti(er.message, 'err'); }); });
    } });
  },
  salin: function (t) { var b = t.orang.filter(function (o) { return !o[3]; }); salin('Belum mengirim laporan untuk tugas "' + t.j + '"' + (t.b ? ' (batas ' + tgl(t.b, true) + ')' : '') + ':\n' + b.map(function (o, i) { return (i + 1) + '. ' + o[1] + (o[2] ? ' (' + o[2] + ')' : ''); }).join('\n')).then(function (o) { roti(o ? 'Daftar disalin. Tempel di grup WhatsApp.' : 'Gagal menyalin.', o ? 'ok' : 'err'); }); }
};
Umum['tugas-kait'] = function (b) { Perintah.kait(b.dataset.id); };
Halaman.perintah = {
  judul: 'Perintah Tugas', sub: 'Tugas dengan batas waktu', muat: function () { return [['perintah.list', {}]]; },
  render: function (c) { var id = c.q.id, ada = function (d) { return (d.semua || []).concat(d.saya).some(function (x) { return x.id === id; }); }; return Q('perintah.list', {}, { ttl: 15000 }).then(function (d) { return id && !ada(d) && c._cr !== id ? (c._cr = id, Q('perintah.list', {}, { paksa: true }).catch(function () { return d; })) : d; }).then(function (d) { Perintah.gambar(c, d); }); },          // dibuka dari lonceng: tugasnya mungkin lebih baru daripada daftar yang tersimpan
  siap: function (c) { if (c.dengar) return; c.dengar = debounce(function () { if (!c.basi()) Router.segarkanDiam(); }, 300); document.addEventListener('antrean', c.dengar); },
  pergi: function (c) { document.removeEventListener('antrean', c.dengar); },
  aksi: {
    tab: function (b, c) { c.st.t = b.dataset.t; Perintah.gambar(c, c.d); }, lagi: function (b, c) { var k = 'n' + b.dataset.k; c.st[k] = (c.st[k] || Perintah.LIHAT) + 12; var y = scrollY; Perintah.gambar(c, c.d); window.scrollTo(0, y); },
    baru: function (b, c) { Perintah.form(c, null); }, menu: function (b, c) { var t = c.d.semua.filter(function (x) { return x.id === b.dataset.id; })[0]; if (t) Perintah.menu(c, t); }, salin: function (b, c) { Perintah.salin(c.d.semua.filter(function (x) { return x.id === b.dataset.id; })[0]); },
    buka: function (b, c) { var id = b.dataset.id; c.st.b = b.getAttribute('aria-expanded') === 'true' ? '' : id; Perintah.gambar(c, c.d); var t = $('[data-tg="' + id + '"] .pt-b', c.el); if (t) t.focus({ preventScroll: true }); }, lepas: function (b) { b.classList.add('sibuk'); Perintah.lepas(b.dataset.id); }
  }
};
