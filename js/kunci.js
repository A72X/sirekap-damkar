/* ==========================================================================
   kunci.js — lembar minta izin (anggota, Pimpinan) dan lembar pengatur kunci folder tahun (Admin). (v3.30)
   Dimuat saat pertama dipakai. Tanda gembok dan tombolnya ada di laporan.js (Kunci), aturannya di KunciTahun.gs.
   ========================================================================== */
'use strict';
var KunciMinta = {
  /** Anggota meminta izin membuka satu folder tahun. Alasannya boleh kosong. */
  buka: function (th) {
    lembar({ judul: 'Minta izin membuka folder ' + th, isi: '<p class="catatan" style="margin-bottom:14px">' + ik('lock') + '<span>Folder tahun yang sudah lewat dikunci Admin. Setelah diizinkan, Anda bisa membuka dan mengirim laporan tahun itu. Permintaan ini masuk ke lonceng dan Kotak Tugas Admin. Jawabannya masuk ke lonceng Anda.</span></p>' + medan({ n: 'alasan', l: 'Untuk keperluan apa? (boleh kosong)', t: 'area', attr: 'rows="3" maxlength="200"', ph: 'Contoh: melengkapi berkas kenaikan pangkat' }),
      tombol: [{ t: 'Batal' }, { t: 'Kirim permintaan', i: 'send', k: 'utama-b', fn: function (l) {
        return T('tahun.minta', { tahun: th, alasan: nilaiForm(l.badan).alasan }).then(function (a) { l.tutup(); Kunci.pasang(a); roti('Permintaan dikirim ke Admin.', 'ok'); return false; });
      } }] });
  }
};
var KunciAtur = {
  LAMA: [['1', 'Hari ini saja'], ['7', '7 hari'], ['30', '30 hari'], ['0', 'Tanpa batas waktu']], l: null,
  /** th dan id dari lonceng atau tombol folder: bagian itu yang disorot. */
  buka: function (th, id) {
    var s = this; if (this.l && this.l.el.isConnected) this.l.tutup(); this.d = null; this.th = th || ''; this.id = id || ''; this.beri = false;
    this.l = lembar({ judul: 'Kunci folder tahun', lebar: true, fokus: false, isi: '<div class="rangka" style="height:84px;margin-bottom:12px"></div><div class="rangka" style="height:84px"></div>', klik: function (e) { s.klik(e); }, tombol: [{ t: 'Selesai', k: 'utama-b' }] });
    var l = this.l; Q('tahun.kunci', {}, { paksa: true }).then(function (d) { if (s.l !== l) return; s.d = d; s.gambar(); var k = id && $('[data-o="' + id + '"][data-th="' + th + '"]', l.badan); if (k) { k.scrollIntoView({ block: 'nearest' }); k.classList.add('sorot'); } else if (id && !d.minta.some(function (x) { return x[0] === id && x[2] === th; })) roti('Permintaan ini sudah dijawab atau dibatalkan.'); }, function (e) { l.isi('<div class="kosong">' + ik('warning') + '<b>' + esc(e.message) + '</b></div>'); });
  },
  lama: function (v) { return '<label class="kth-l"><span>Buka selama</span><select name="hari">' + this.LAMA.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === (v || '7') ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; },
  gambar: function () {
    var s = this, d = this.d, h = ''; if (!d) return;
    if (d.minta.length) h += '<h3 class="kth-j">Permintaan anggota</h3><ul class="kt-p">' + d.minta.map(function (x) {
      return '<li data-o="' + esc(x[0]) + '" data-th="' + esc(x[2]) + '"><div class="kt-n"><b>' + esc(x[1]) + '</b><small>' + lalu(x[4]) + '</small></div><p>' + Kunci.ketMinta(x) + '</p>' + (x[3] ? '<p class="kt-q">"' + esc(x[3]) + '"</p>' : '') + s.lama() + '<div class="kt-t"><button type="button" class="btn hijau kecil" data-k="ya">' + ik('check') + 'Izinkan</button><button type="button" class="btn kecil" data-k="tidak">' + ik('close') + 'Tolak</button></div></li>'; }).join('') + '</ul>';
    h += '<h3 class="kth-j">Folder tahun</h3>' + (d.tahun.length ? '<div class="kth-d">' + d.tahun.map(function (x) { return '<div class="kth-b"' + (x.t === s.th ? ' data-pilih' : '') + '><span class="ik-b kotak ' + (x.k ? 'a' : 'h') + '">' + ik(x.k ? 'lock' : 'folder_open') + '</span><div class="isi-penuh" id="kth-' + x.t + '"><b>Folder ' + x.t + '</b><small>' + (x.k ? 'Terkunci. Anggota perlu izin Anda.' : 'Terbuka untuk semua anggota.') + '</small></div><button type="button" class="saklar" role="switch" aria-checked="' + !!x.k + '" aria-labelledby="kth-' + x.t + '" data-k="tahun" data-th="' + x.t + '"></button></div>'; }).join('') + '</div>' : '<p class="ket">Belum ada folder tahun yang sudah lewat.</p>');
    if (d.izin.length) h += '<h3 class="kth-j">Anggota yang sedang punya izin</h3><div class="kth-d">' + d.izin.map(function (x) { return '<div class="kth-b"><div class="isi-penuh"><b>' + esc(x[1]) + '</b><small>Folder ' + esc(x[2]) + ' • ' + (x[3] ? 'sampai ' + tgl(x[3]) : 'tanpa batas waktu') + '</small></div><button type="button" class="btn garis kecil" data-k="tutup" data-i="' + esc(x[0]) + '" data-th="' + esc(x[2]) + '" aria-label="Kunci lagi folder ' + esc(x[2]) + ' untuk ' + esc(x[1]) + '">' + ik('lock') + 'Kunci lagi</button></div>'; }).join('') + '</div>';
    var kunci = d.tahun.filter(function (x) { return x.k; }); if (kunci.length && d.orang.length) h += this.beri ? '<div class="kth-f"><h3 class="kth-j">Beri izin tanpa diminta</h3><div class="dua">' + medan({ n: 'id', l: 'Anggota', t: 'select', kosong: 'Pilih anggota', op: d.orang.map(function (x) { return [x[0], x[1] + (x[2] ? ' (' + x[2] + ')' : '')]; }) }) + medan({ n: 'tahun', l: 'Folder tahun', t: 'select', op: kunci.map(function (x) { return x.t; }), v: this.th }) + '</div>' + this.lama() + '<div class="kt-t"><button type="button" class="btn hijau kecil" data-k="beri-ya">' + ik('check') + 'Beri izin</button><button type="button" class="btn kecil" data-k="beri">Batal</button></div></div>' : '<button type="button" class="btn garis kecil" style="margin-top:14px" data-k="beri">' + ik('person_add') + 'Beri izin ke anggota</button>';
    h += '<div class="kth-d kth-o"><div class="kth-b"><div class="isi-penuh" id="kth-oto"><b>Kunci otomatis saat tahun berganti</b><small>' + (d.oto ? 'Setiap 1 Januari folder tahun lalu terkunci sendiri.' : 'Folder tahun lalu tetap terbuka sampai Anda menguncinya.') + '</small></div><button type="button" class="saklar" role="switch" aria-checked="' + !!d.oto + '" aria-labelledby="kth-oto" data-k="oto"></button></div></div><p class="ket" style="margin-top:12px">Kunci ini berlaku di aplikasi, untuk anggota dan Pimpinan Regu. Folder di Google Drive memakai izin Drive sendiri. Statistik, rekap, dan SKP tetap menghitung tahun yang terkunci.</p>';
    var y = this.l.badan.scrollTop; this.l.isi(h); this.l.badan.scrollTop = y;
  },
  /** Setiap tombol langsung berlaku. Jawaban server sudah berisi keadaan terbaru. */
  jalan: function (b, aksi, p, pesan) {
    var s = this, l = this.l; if (b.classList.contains('sibuk')) return; b.classList.add('sibuk'); return T(aksi, p).then(function (d) {
      s.d = d; s.beri = false; if (s.l === l && l.el.isConnected) s.gambar(); roti(pesan, 'ok'); if (/^Folder \d{4} (terbuka|dibuka)/.test(pesan)) Hidup.main('gembok', p.tahun); Kunci.pasang(s.ringkas(d)); Sesi.segarkan(true);
    }, function (e) { b.classList.remove('sibuk'); roti(e.message, 'err'); if (e.code === 'NOT_FOUND') Q('tahun.kunci', {}, { paksa: true }).then(function (d) { s.d = d; if (l.el.isConnected) s.gambar(); }, function () { }); });
  },
  ringkas: function (d) { return d.tahun.map(function (x) { var n = function (a) { return a.filter(function (y) { return y[2] === x.t; }).length; }; return { t: x.t, k: x.k, x: n(d.izin), m: n(d.minta) }; }); },
  klik: function (e) {
    var b = e.target.closest('[data-k]'), s = this, k = b && b.dataset.k, w, th = b && b.dataset.th; if (!b || !this.d) return;
    if (k === 'tahun') { var x = this.d.tahun.filter(function (y) { return y.t === th; })[0]; return this.jalan(b, 'tahun.atur', { tahun: th, kunci: x.k ? 0 : 1 }, x.k ? 'Folder ' + th + ' terbuka untuk semua anggota.' : 'Folder ' + th + ' dikunci.'); }
    if (k === 'oto') return this.jalan(b, 'tahun.atur', { otomatis: this.d.oto ? 0 : 1 }, this.d.oto ? 'Kunci otomatis dimatikan.' : 'Kunci otomatis dinyalakan.');
    if (k === 'tutup') return this.jalan(b, 'tahun.jawab', { id: b.dataset.i, tahun: th, tutup: 1 }, 'Folder ' + th + ' dikunci lagi.');
    if (k === 'beri') { this.beri = !this.beri; this.gambar(); if (this.beri) { w = $('.kth-f', this.l.badan); w.scrollIntoView({ block: 'nearest' }); $('select', w).focus({ preventScroll: true }); } return; }
    if (k === 'beri-ya') { w = b.closest('.kth-f'); var f = nilaiForm(w); if (!f.id) return galatForm(w, { fields: { id: 'Pilih anggotanya dulu.' } }); return this.jalan(b, 'tahun.jawab', { id: f.id, tahun: f.tahun, buka: 1, hari: Number(f.hari) }, 'Izin diberikan. Kabarnya masuk ke lonceng anggota.'); }
    w = b.closest('[data-o]'); var id = w.dataset.o, nm = $('b', w).textContent; th = w.dataset.th;
    if (k === 'ya') return this.jalan(b, 'tahun.jawab', { id: id, tahun: th, buka: 1, hari: Number($('select', w).value) }, 'Folder ' + th + ' dibuka untuk ' + nm + '.');
    if (k === 'tidak') lembar({ judul: 'Tolak permintaan', isi: '<p style="margin-bottom:12px">Permintaan <b>' + esc(nm) + '</b> untuk folder ' + esc(th) + ' tidak disetujui. ' + 'Anggota mendapat kabar di loncengnya dan boleh meminta lagi.</p>' + medan({ n: 'pesan', l: 'Pesan untuk anggota (boleh kosong)', attr: 'maxlength="150"', ph: 'Contoh: hubungi saya dulu' }), tombol: [{ t: 'Batal' }, { t: 'Tolak', k: 'merah-m', fn: function (l) { var p = nilaiForm(l.badan).pesan; l.tutup(); s.jalan(b, 'tahun.jawab', { id: id, tahun: th, buka: 0, pesan: p }, 'Permintaan ditolak.'); return false; } }] });
  }
};
