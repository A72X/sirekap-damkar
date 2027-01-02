/* ==========================================================================
   kirim-bukti.js — Galeri Foto: kirim foto pilihan ke Bukti Dukung SKP anggota yang dipilih. (v3.31, khusus Admin)
   Dimuat saat pertama dipakai. Fotonya tidak disalin; server hanya mencatat bahwa foto itu juga bukti untuk anggota lain
   (BuktiDukung.gs: bukti.tujuan, bukti.titip, bukti.tarik).
   ========================================================================== */
'use strict';
var KirimBukti = {
  /** a = foto dari Halaman.galeri.terpilih. usai dipanggil setelah terkirim. */
  buka: function (a, usai) {
    var s = this, foto = a.map(function (f) { return [f.id, f.lap.id]; }); return API.panggil('bukti.tujuan', { foto: foto }).then(function (d) {
      var po = {}, rg = '', cari = '', regu = []; d.orang.forEach(function (o) { if (o[2] && regu.indexOf(o[2]) < 0) regu.push(o[2]); }); regu.sort();
      var penuh = function (o) { return o[4] >= d.n; }, tampak = function () { var q = cari.toLowerCase().trim(); return d.orang.filter(function (o) { return (!rg || o[2] === rg) && (!q || (o[1] + ' ' + o[2] + ' ' + o[3]).toLowerCase().indexOf(q) > -1); }); }, pilih = function () { return d.orang.filter(function (o) { return po[o[0]]; }); };
      var hReg = function () { return [''].concat(regu).map(function (r) { return '<button type="button" class="keping' + (r === rg ? ' aktif' : '') + '" data-kr="' + esc(r) + '" aria-pressed="' + (r === rg) + '">' + (r ? esc(r) : 'Semua regu') + '</button>'; }).join(''); };
      var hOrg = function () {
        var v = tampak(), b = v.filter(function (o) { return !penuh(o); }), y = b.length && b.every(function (o) { return po[o[0]]; }); if (!v.length) return '<p class="ket" style="padding:14px 0">Tidak ada anggota yang cocok.</p>';
        return (b.length > 1 ? '<button type="button" class="by-o by-s" role="checkbox" aria-checked="' + !!y + '" data-ko="*"><span class="by-k">' + ik('check') + '</span><b class="isi-penuh">Pilih semua' + (rg ? ' ' + esc(rg) : '') + ' (' + b.length + ')</b></button>' : '') + v.map(function (o) {
          var k = penuh(o) ? 'Fotonya sudah ada' : o[4] ? o[4] + ' dari ' + d.n + ' foto sudah ada' : ''; return '<button type="button" class="by-o" role="checkbox" aria-checked="' + !!po[o[0]] + '" data-ko="' + esc(o[0]) + '"' + (penuh(o) ? ' disabled' : '') + '><span class="by-k">' + ik('check') + '</span><span class="isi-penuh"><b>' + esc(o[1]) + '</b><small>' + esc([o[2], k || o[3]].filter(Boolean).join(' • ')) + '</small></span></button>'; }).join('');
      };
      var kaki = function (l) { var b = $('footer .utama-b', l.el), n = pilih().length; b.disabled = !n; b.lastChild.textContent = n ? 'Kirim ke ' + n + ' anggota' : 'Kirim'; };
      var l = lembar({ judul: 'Kirim ke Bukti Dukung SKP', lebar: true, fokus: false,
        isi: '<div class="kb-f" aria-hidden="true">' + a.slice(0, 7).map(function (f, i) { return '<span data-kf="' + i + '">' + ik('image') + '</span>'; }).join('') + (a.length > 7 ? '<b>+' + (a.length - 7) + '</b>' : '') + '</div><p class="ket"><b>' + d.n + ' foto</b> dari ' + d.laporan + ' laporan. Masuk ke Bukti Dukung SKP bulan kegiatannya: ' + d.bulan.map(periode).join(', ') + '. Foto di laporan asalnya tetap.</p>'
          + '<h3 class="kth-j">Pilih anggota penerima</h3>' + (d.orang.length > 6 ? '<label class="cari kb-c">' + ik('search') + '<span class="sr">Cari anggota</span><input type="search" name="kc" placeholder="Cari nama anggota" autocomplete="off" enterkeyhint="search"></label>' : '') + (regu.length > 1 ? '<div class="keping-b by-r" role="group" aria-label="Regu" id="kb-r">' + hReg() + '</div>' : '') + '<div id="by-o">' + hOrg() + '</div>',
        ketik: function (e, l) { if (e.target.name !== 'kc') return; cari = e.target.value; $('#by-o', l.badan).innerHTML = hOrg(); },
        klik: function (e, l) {
          var b = e.target.closest('[data-ko],[data-kr]'), v, k, x, y; if (!b || b.disabled) return; k = 'kr' in b.dataset ? 'kr' : 'ko'; v = b.dataset[k];
          if (k === 'kr') { rg = v; $('#kb-r', l.badan).innerHTML = hReg(); } else if (v === '*') { x = tampak().filter(function (o) { return !penuh(o); }); y = x.every(function (o) { return po[o[0]]; }); x.forEach(function (o) { if (y) delete po[o[0]]; else po[o[0]] = 1; }); } else if (po[v]) delete po[v]; else po[v] = 1;
          $('#by-o', l.badan).innerHTML = hOrg(); kaki(l); var f = $$('[data-' + k + ']', l.badan).filter(function (z) { return z.dataset[k] === v; })[0]; if (f) f.focus({ preventScroll: true });
        },
        tombol: [{ t: 'Batal' }, { t: 'Kirim', i: 'send', k: 'utama-b', fn: function (l) {
          var u = pilih().map(function (o) { return o[0]; }); if (!u.length) return false; return API.panggil('bukti.titip', { uid: u, foto: foto }).then(function (r) { var tb = $$('[data-kf] img', l.el).map(function (m) { return { src: m.src, r: m.getBoundingClientRect() }; }); l.tutup(); if (!r.n) { roti('Foto ini sudah ada di bukti dukung mereka.'); return false; } if (usai) usai(); s.hasil(r, u, foto, d.n); Hidup.main('terbang', tb, $$('.kb-h .kb-m')); return false; });
        } }] }); kaki(l);
      a.slice(0, 7).forEach(function (f, i) { Gambar.kecil(f.id, f.lap.id).then(function (v) { var e = $('[data-kf="' + i + '"]', l.el); if (v && e) e.innerHTML = '<img alt="" src="' + v + '">'; }); });
    });
  },
  /** Setelah terkirim: pintasan ke bukti dukung tiap penerima, dan Urungkan. */
  hasil: function (r, uid, foto, n) {
    var masuk = r.orang.filter(function (o) { return o[3]; }); lembar({ judul: 'Foto sudah terkirim', lebar: true, fokus: false,
      isi: '<p class="catatan h">' + ik('check_circle') + '<span><b>' + n + ' foto</b> masuk ke Bukti Dukung SKP ' + (masuk.length === 1 ? esc(masuk[0][1]) : masuk.length + ' anggota') + '. Buka bulannya untuk memasukkan foto itu ke RHK.</span></p><div class="kth-d">' + masuk.map(function (o) { return '<div class="kth-b kb-h"><span class="kb-w"><span class="ik-b kotak h kb-m">' + ik('folder_open') + '</span><i class="kb-l">' + o[3] + '</i></span><div class="isi-penuh"><b>' + esc(o[1]) + '</b><small>' + o[3] + ' foto baru</small></div><span class="baris lipat">' + o[2].map(function (p) { return '<button type="button" class="btn garis kecil" data-ku="' + esc(o[0]) + '" data-kp="' + p + '" aria-label="Buka bukti dukung ' + esc(o[1]) + ' ' + periode(p) + '">' + periode(p) + ik('right') + '</button>'; }).join('') + '</span></div>'; }).join('') + '</div>',
      klik: function (e, l) { var b = e.target.closest('[data-ku]'); if (!b) return; l.tutup(); Router.ke('bukti-isi?u=' + encodeURIComponent(b.dataset.ku) + '&p=' + b.dataset.kp); },
      tombol: [{ t: 'Urungkan', fn: function (l) { return API.panggil('bukti.tarik', { uid: uid, foto: foto, lama: r.lama }).then(function () { l.tutup(); roti('Kiriman dibatalkan.'); return false; }); } }, { t: 'Selesai', k: 'utama-b' }] });
  }
};
