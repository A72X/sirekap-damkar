/* ==========================================================================
   hiasan.js — hiasan hari besar di Dashboard dan layar masuk. (v3.17)
   Muncul dan hilang sendiri menurut tanggal di HP. Admin bisa mematikannya
   atau melihat contohnya dari menu Pengaturan. Tidak memakai gambar unduhan.
   ========================================================================== */
var Hiasan = {
  /* [kode, dari, sampai (bulan-tanggal), nama, judul(tahun), angka besar(tahun), pesan, warna bendera] */
  HARI: [
    ['tahun', '12-31', '01-01', 'Tahun Baru', function (y) { return 'Selamat Tahun Baru ' + y; }, function (y) { return y; }, 'Semoga setiap tugas berjalan aman dan semua pulang dengan selamat.', ['#FFD166', '#7CC6FF', '#FF8FA3', '#9BE7A8']],
    ['damkar', '03-01', '03-03', 'HUT Damkar', function (y) { return 'HUT Pemadam Kebakaran ke-' + (y - 1919); }, function (y) { return y - 1919; }, 'Pantang pulang sebelum padam. Terima kasih atas pengabdian Anda.', ['#FFC23C', '#FF7A2F', '#FFF1C9', '#E23B1F']],
    ['ri', '08-14', '08-18', 'HUT RI', function (y) { return 'Dirgahayu Republik Indonesia ke-' + (y - 1945); }, function (y) { return y - 1945; }, 'Merdeka! Selamat bertugas menjaga sesama.', ['#E11D2E', '#FFFFFF']],
    ['pahlawan', '11-10', '11-10', 'Hari Pahlawan', function () { return 'Selamat Hari Pahlawan'; }, function () { return '10'; }, 'Teruskan semangat para pahlawan di setiap tugas.', ['#E11D2E', '#FFFFFF']]
  ],
  paksa: '',
  /** Hari besar yang berlangsung hari ini, atau null. Tahun Baru yang dimulai 31 Desember memakai angka tahun berikutnya. */
  kini: function (t) {
    t = t || hariIni(); if (!this.paksa && bacaL('hiasan', 1) === 0) return null; var md = t.slice(5), y = Number(t.slice(0, 4)), s = this, h = this.HARI.filter(function (x) { return s.paksa ? x[0] === s.paksa : x[1] <= x[2] ? md >= x[1] && md <= x[2] : md >= x[1] || md <= x[2]; })[0]; if (!h) return null;
    if (h[0] === 'tahun' && (md >= '12-01' || s.paksa)) y++; return { k: h[0], judul: h[4](y), angka: h[5](y), pesan: h[6], w: h[7], y: y };
  },
  /** Untaian bendera kecil di tepi atas. Lebarnya mengikuti layar karena polanya diulang. */
  untai: function () {
    var h = this.kini(); if (!h) return ''; var n = 8, l = 176, i, s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + l + '" height="26" viewBox="0 0 ' + l + ' 26"><path d="M0 2Q' + l / 2 + ' 13 ' + l + ' 2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>';
    for (i = 0; i < n; i++) { var x = (i + .5) * l / n, t = (x / l), y = 2 + 22 * t * (1 - t), w = h.w[i % h.w.length]; s += h.k === 'tahun' ? '<circle cx="' + x + '" cy="' + (y + 5) + '" r="3.6" fill="' + w + '"/><circle cx="' + x + '" cy="' + (y + 5) + '" r="6.5" fill="' + w + '" fill-opacity=".25"/>' : '<path d="M' + (x - 7) + ' ' + y.toFixed(1) + 'h14l-7 14z" fill="' + w + '" stroke="#000" stroke-opacity=".12" stroke-width=".6"/>'; }
    return '<i class="hs-u" aria-hidden="true" style="background-image:url(&quot;data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '&quot;)"></i>';
  },
  /** Ucapan di Dashboard. Bisa ditutup; besok (atau tahun depan) muncul lagi bila masih harinya. */
  kartu: function () { var h = this.kini(); if (!h || (!this.paksa && bacaL('hiasan_t', '') === h.k + hariIni())) return ''; return '<section class="hs hs-' + h.k + '" data-g="hiasan" aria-label="' + esc(h.judul) + '">' + this.untai() + '<b class="hs-a" aria-hidden="true">' + h.angka + '</b><h2>' + esc(h.judul) + '</h2><p>' + esc(h.pesan) + '</p><button type="button" class="tbl-ik" data-g="hiasan-tutup" aria-label="Tutup ucapan">' + ik('close') + '</button></section>'; },
  /** Ucapan diketuk: kertas warna-warni beterbangan sebentar. */
  tabur: function (el) {
    var h = this.kini(); if (!h || Gerak.hemat() || $('.hs-t', el)) return; var w = document.createElement('div'), i, s = ''; w.className = 'hs-t'; w.setAttribute('aria-hidden', 'true');
    for (i = 0; i < 28; i++) s += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + h.w[i % h.w.length] + ';animation-delay:' + (Math.random() * .5).toFixed(2) + 's;animation-duration:' + (1.1 + Math.random() * .9).toFixed(2) + 's;--g:' + Math.round(Math.random() * 60 - 30) + 'px"></i>'; w.innerHTML = s; el.appendChild(w); setTimeout(function () { w.remove(); }, 2600);
  }
};
Umum.hiasan = function (b) { Hiasan.tabur(b); };
Umum['hiasan-tutup'] = function (b) { var h = Hiasan.kini(); if (Hiasan.paksa) { Hiasan.paksa = ''; $$('.kepala-besar .hs-u').forEach(function (e) { e.remove(); }); } else if (h) simpanL('hiasan_t', h.k + hariIni()); b.closest('.hs').remove(); };
