/* ==========================================================================
   dibaca.js — tanda sudah dibaca untuk Dokumen Bersama dan banner. (v3.17)
   Anggota: ditandai sendiri saat dokumennya dibuka atau diunduh, dan saat
   bannernya terlihat 3 detik di layar. Admin: melihat siapa yang belum.
   ========================================================================== */
var Dibaca = {
  antre: [], mati: false,
  /** Yang sudah pernah ditandai dari HP ini. 1 = sudah sampai server, 0 = menunggu sinyal. */
  buku: function () { return bacaL('dib_' + Sesi.id, {}); },
  tulis: function (b) { var k = Object.keys(b); if (k.length > 400) k.slice(0, k.length - 400).forEach(function (x) { delete b[x]; }); simpanL('dib_' + Sesi.id, b); },
  perlu: function () { return !!Sesi.me && Sesi.me.role !== 'ADMIN' && Sesi.id !== 'DARURAT'; },
  tandai: function (ref) {
    if (!this.perlu() || !/^(sma|BNR)-/.test(ref || '')) return; var b = this.buku(); if (b[ref] !== undefined) return; b[ref] = 0; this.tulis(b);
    Data.tambal('sama.list', {}, function (d) { d.rows.forEach(function (r) { if (r.id === ref && r.b === 0) r.b = 1; }); }); $$('[data-blm="' + ref + '"]').forEach(function (e) { e.remove(); }); this.kirim();
  },
  /** Dikirim bergabung. Tanpa sinyal: dicoba lagi saat halaman berikutnya dibuka. */
  kirim: debounce(function () {
    var s = Dibaca, b, a; if (!s.perlu() || s.mati || s.jalan || navigator.onLine === false) return; b = s.buku(); a = Object.keys(b).filter(function (k) { return !b[k]; }).slice(0, 40); if (!a.length) return; s.jalan = true;
    T('dibaca.tandai', { ref: a }, { diam: true, netral: true }).then(function () { s.jalan = false; b = s.buku(); a.forEach(function (k) { b[k] = 1; }); s.tulis(b); }, function (e) { s.jalan = false; if (e.code !== 'JARINGAN' && e.code !== 'SERVER_BUSY') s.mati = true; });          // server lama: berhenti sampai aplikasi dibuka lagi
  }, 900),
  /** Banner dianggap dibaca bila sebagian besarnya terlihat 3 detik. */
  pantau: function (w) {
    if (this.lihat) { this.lihat.disconnect(); this.lihat = null; } if (!w || !this.perlu() || !window.IntersectionObserver) return; var jam = {}, a = Banner.milik();
    var o = this.lihat = new IntersectionObserver(function (e) { e.forEach(function (x) { var b = a[x.target.dataset.i]; if (!b) return; clearTimeout(jam[b.id]); if (x.isIntersecting && x.intersectionRatio >= .6) jam[b.id] = setTimeout(function () { if (x.target.isConnected && !document.hidden) Dibaca.tandai(b.id); }, 3000); }); }, { threshold: [0, .6] }); $$('.bn-k[data-i]', w).forEach(function (k) { o.observe(k); });
  },
  /* ---------------- Admin */
  /** Tombol kecil di tiap baris; angkanya diisi setelah daftar tampil. */
  tombol: function (id, judul) { return '<button type="button" class="pil dib" data-g="dibaca" data-id="' + esc(id) + '" data-j="' + esc(judul) + '" hidden></button>'; },
  isi: function (jenis, el) {
    if (Sesi.me.role !== 'ADMIN' || !$('.dib', el)) return; var s = this, lama = Data.punya('dibaca.ringkas', { jenis: jenis }), f = function (d) { $$('.dib', el).forEach(function (b) { var n = d[b.dataset.id]; if (!n || !n[1]) return; b.hidden = false; b.className = 'pil dib ' + (n[0] >= n[1] ? 'h' : n[0] ? 'b' : 'a'); b.innerHTML = ik(n[0] >= n[1] ? 'done_all' : 'eye') + (jenis === 'banner' ? 'Dilihat ' : 'Dibaca ') + n[0] + ' dari ' + n[1]; b.setAttribute('aria-label', b.textContent + ' orang, ' + b.dataset.j + '. Lihat siapa yang belum'); }); };
    if (lama) f(lama); if (s._j === jenis && Date.now() - (s._t || 0) < 8000 && lama) return; s._j = jenis; s._t = Date.now(); Q('dibaca.ringkas', { jenis: jenis }, { paksa: !!lama }).then(function (d) { if (el.isConnected) f(d); }, function () { });
  },
  siapa: function (id, judul) {
    var d = null, tab = 'belum', ban = /^BNR-/.test(id), l = lembar({ judul: ban ? 'Siapa yang sudah melihat' : 'Siapa yang sudah membaca', isi: '<div class="rangka" style="height:180px"></div>', tombol: [{ t: 'Salin daftar', i: 'copy', fn: function () { var a = d ? d[tab] : []; if (a.length) salin((tab === 'belum' ? 'Belum ' : 'Sudah ') + (ban ? 'melihat' : 'membaca') + ' "' + judul + '":\n' + a.map(function (o, i) { return (i + 1) + '. ' + o.nama + (o.regu ? ' (' + o.regu + ')' : ''); }).join('\n')).then(function (o) { roti(o ? 'Daftar disalin. Tempel di grup WhatsApp.' : 'Gagal menyalin.', o ? 'ok' : 'err'); }); return false; } }, { t: 'Tutup', k: 'utama-b' }], klik: function (e) { var b = e.target.closest('[data-tb]'); if (b) { tab = b.dataset.tb; gambar(); } } });
    T('dibaca.siapa', { ref: id }, { diam: true }).then(function (x) { d = x; if (!d.belum.length) tab = 'sudah'; gambar(); }, function (e) { l.isi('<div class="kosong">' + ik('warning') + '<b>' + esc(e.message) + '</b></div>'); });
    function gambar() {
      var a = d[tab]; l.isi('<p style="font-weight:600;overflow-wrap:anywhere;margin-bottom:10px">' + esc(judul) + '</p><div class="tab datar tema-p" role="group" aria-label="Daftar">' + [['belum', 'Belum (' + d.belum.length + ')'], ['sudah', 'Sudah (' + d.sudah.length + ')']].map(function (t) { return '<button type="button" data-tb="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div class="dib-d">' + (a.length ? a.map(function (o) { var w = Nomor.wa(o.hp); return '<div class="baris-k">' + avatar(o, 'kcl') + '<span class="isi-penuh"><b>' + esc(o.nama) + '</b><span class="ket">' + esc(o.regu || '-') + (o.w ? ' • ' + lalu(o.w) : '') + '</span></span>' + (tab === 'belum' && w ? '<a class="tbl-ik wa" href="https://wa.me/' + w + '?text=' + encodeURIComponent('Mohon dibuka di SIREKAP DAMKAR: ' + judul) + '" target="_blank" rel="noopener" aria-label="Ingatkan ' + esc(o.nama) + ' lewat WhatsApp">' + ik('wa') + '</a>' : '') + '</div>'; }).join('') : '<div class="kosong">' + ik(tab === 'belum' ? 'done_all' : 'eye') + '<b>' + (tab === 'belum' ? 'Semua sudah ' + (ban ? 'melihat' : 'membaca') : 'Belum ada yang ' + (ban ? 'melihat' : 'membaca')) + '</b></div>') + '</div>'); Gambar.pasang(l.badan);
    }
  }
};
Umum.dibaca = function (b) { Dibaca.siapa(b.dataset.id, b.dataset.j); };
document.addEventListener('halaman', function () { if (Sesi.me && !Dibaca.mati) Dibaca.kirim(); });
