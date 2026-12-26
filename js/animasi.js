/* ==========================================================================
   animasi.js — animasi pemadam tambahan. (v3.6)
   Semua gambar digambar sendiri (SVG), hanya memakai transform dan opacity,
   berhenti saat tidak terlihat, dan bisa dimatikan di Akun Saya.
   ========================================================================== */
var RODA = function (x) { return '<g class="tk-r"><circle cx="' + x + '" cy="80" r="12.500" fill="#141C27"/><circle cx="' + x + '" cy="80" r="6" fill="#CBD5E1"/><path d="M' + x + ' 74.500V85.500M' + (x - 5.5) + ' 80H' + (x + 5.5) + '" stroke="#64748B" stroke-width="2"/><path d="M' + (x - 9) + ' 76a10 10 0 0 1 5-5.500" stroke="#475569" stroke-width="2" stroke-linecap="round"/></g>'; };
/* Truk pemadam menghadap kanan, kotak gambar 200 x 96. */
var TRUK = '<g class="tk"><path class="tk-l" d="M193 63 232 54V84L193 71Z" fill="#FFF3C4"/>' +
  '<g stroke="#CBD5E1" stroke-width="2.600" stroke-linecap="round"><path d="M14 20H128M14 28H128"/><path d="M24 20V28M38 20V28M52 20V28M66 20V28M80 20V28M94 20V28M108 20V28"/></g><path d="M34 28V35M104 28V35" stroke="#94A3B8" stroke-width="4"/>' +
  '<path d="M122 34V25H130L142 19" stroke="#94A3B8" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M138 21 145 17.500" stroke="#F8FAFC" stroke-width="6" stroke-linecap="round"/>' +
  '<path d="M8 40Q8 34 14 34H140V80H8Z" fill="#DC2626"/><path d="M140 32H170Q177 32 180 38L190 58Q193 61 193 66V80H140Z" fill="#EF4444"/><path d="M8 40Q8 34 14 34H140V38H8Z" fill="#F87171"/>' +
  '<path d="M8 59H192V65H8Z" fill="#F8FAFC"/><path d="M8 65H193V68.500H8Z" fill="#FFB02E"/>' +
  '<g fill="#B91C1C"><rect x="15" y="42" width="27" height="14" rx="2.500"/><rect x="46" y="42" width="27" height="14" rx="2.500"/></g><path d="M18 46H39M18 50H39M49 46H70M49 50H70" stroke="#7F1D1D" stroke-opacity=".55" stroke-width="1.500"/><text x="107" y="55" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="16" fill="#fff">113</text>' +
  '<path d="M145 38H157V55H145Z" fill="#CFE9FF"/><path d="M161 38H169Q172 38 174 41L181 55H161Z" fill="#CFE9FF"/><path d="M161 55C161 48 164 45 167.500 45S174 48 174 55Z" fill="#26304A"/><path d="M162 47.500C162 43.500 164.500 42 167.500 42S173 43.500 173 47.500L175.500 48.500H160.500Z" fill="#FFB02E"/><path d="M163 38 158 55M149 38 145 50" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>' +
  '<rect x="146" y="27.500" width="24" height="5" rx="2" fill="#26304A"/><rect class="tk-s" x="147" y="21.500" width="10" height="7" rx="3.200" fill="#38BDF8"/><rect class="tk-s s2" x="159" y="21.500" width="10" height="7" rx="3.200" fill="#FF6B6B"/>' +
  '<circle cx="188" cy="71" r="3.400" fill="#FFF3C4"/><path d="M4 78H196" stroke="#26304A" stroke-width="5" stroke-linecap="round"/><path d="M28 80A16 16 0 0 1 60 80ZM146 80A16 16 0 0 1 178 80Z" fill="#26304A"/>' + RODA(44) + RODA(162) + '</g>';
var API_K = '<path class="ad-l l1" d="M20 46C9 46 3 39 3 30 3 23 8 19 10 13 12 17 14 18 15 19 15 11 18 5 25 0 24 8 27 11 31 16 35 20 37 24 37 30 37 39 31 46 20 46Z" fill="#F97316"/><path class="ad-l l2" d="M20 46C13 46 9 41 9 35 9 30 12 28 14 24 16 27 17 28 18 28 18 23 20 19 24 16 24 21 26 23 28 26 30 29 32 32 32 36 32 42 27 46 20 46Z" fill="#FFB02E"/><path class="ad-l l3" d="M20 46C16 46 14 43 14 40 14 37 16 35 17 33 19 35 20 36 21 34 22 34 22 32 23 31 26 34 27 36 27 39 27 43 25 46 20 46Z" fill="#FFF3C4"/>';

/* ------------------------------------------------------------ adegan lain, bergantian dengan pemadam yang menyemprot */
Adegan.S = {
  /* truk melaju menuju lokasi */
  truk: '<svg viewBox="0 0 260 120" fill="none"><g class="tj-k" fill="currentColor" fill-opacity=".1"><path d="M0 108V70H26V52H52V108ZM60 108V62H84V108ZM92 108V44H112V36H122V44H140V108ZM150 108V66H176V108ZM184 108V54H214V108ZM222 108V74H260V108ZM260 108V70H286V52H312V108ZM320 108V62H344V108ZM352 108V44H372V36H382V44H400V108ZM410 108V66H436V108ZM444 108V54H474V108ZM482 108V74H520V108Z"/></g>' +
    '<path d="M4 109H256" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/><path class="tj-g" d="M-40 116H300" stroke="currentColor" stroke-opacity=".3" stroke-width="2.500" stroke-dasharray="16 14"/><path class="tj-a" d="M8 44H26M2 62H22M10 80H24" stroke="currentColor" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/><g transform="translate(34 13.500)">' + TRUK + '</g></svg>',
  /* helikopter menjatuhkan air */
  heli: '<svg viewBox="0 0 260 120" fill="none"><path d="M14 108H246" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/><g fill="#2D9420"><path d="M30 107 44 76 58 107ZM210 107 222 82 234 107Z" fill-opacity=".85"/></g><g class="hl-api" transform="translate(107 58) scale(1.08)">' + API_K + '</g><g class="hl-api2" transform="translate(152 76) scale(.68)">' + API_K + '</g>' +
    '<g class="hl"><path d="M126 47V57" stroke="#94A3B8" stroke-width="2"/><path d="M116 57H138L134 68H120Z" fill="#FFB02E"/><path d="M116 57H138" stroke="#B45309" stroke-width="2.500" stroke-linecap="round"/>' +
    '<path d="M36 27H92V34L36 31Z" fill="#B91C1C"/><path d="M34 17 42 27H34Z" fill="#DC2626"/><path d="M84 24Q88 16 104 16H132Q156 18 162 34Q162 42 150 42H100Q88 42 84 32Z" fill="#DC2626"/><path d="M134 20Q150 22 156 34H134Z" fill="#CFE9FF"/><path d="M112 21H128V34H112Z" fill="#CFE9FF"/><path d="M86 34H161" stroke="#F8FAFC" stroke-width="3"/><path d="M98 42 94 48M146 42 150 48M88 49H158" stroke="#475569" stroke-width="2.600" stroke-linecap="round"/><path d="M122 16V9" stroke="#475569" stroke-width="4"/><g class="hl-b"><path d="M62 9H182" stroke="currentColor" stroke-opacity=".75" stroke-width="3.500" stroke-linecap="round"/></g><g class="hl-e"><path d="M35 13V33M25 23H45" stroke="currentColor" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round"/></g></g>' +
    '<g class="hl-t" fill="#5ABCFF"><path d="M120 70q-3 6 0 8t4-2-4-6ZM128 72q-3 6 0 8t4-2-4-6ZM135 70q-3 6 0 8t4-2-4-6ZM124 84q-3 6 0 8t4-2-4-6ZM132 86q-3 6 0 8t4-2-4-6ZM140 82q-3 6 0 8t4-2-4-6Z"/></g></svg>',
  /* menaiki tangga ke jendela yang terbakar */
  tangga: '<svg viewBox="0 0 260 120" fill="none"><path d="M14 108H246" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/><path d="M146 8H228V108H146Z" fill="#94A3B8"/><path d="M140 6H234V14H140Z" fill="#64748B"/><g fill="#E2E8F0"><path d="M198 26H216V44H198ZM198 56H216V74H198ZM158 58H176V76H158Z"/></g><path d="M198 86H216V108H198Z" fill="#475569"/><path d="M156 22H178V46H156Z" fill="#26304A"/><g transform="translate(152.600 13) scale(.72)">' + API_K + '</g><g class="tg-asap" fill="currentColor"><circle cx="164" cy="2" r="5"/><circle cx="174" cy="-2" r="7"/></g>' +
    '<path d="M76 108 148 28M90 112 160 34" stroke="#E08C00" stroke-width="4" stroke-linecap="round"/><path d="M87 96 100 101M98 84 111 89M109 72 121 77M120 60 132 64M131 47 143 51M141 36 153 40" stroke="#FFB02E" stroke-width="3" stroke-linecap="round"/>' +
    '<g class="tg-o"><path d="M88 74 100 90M95 72 111 80" stroke="#26304A" stroke-width="8" stroke-linecap="round"/><path d="M86 48Q88 40 97 42L107 47Q111 50 109 57L103 77 83 70Z" fill="#FFB02E"/><path d="M84.500 60 106 67" stroke="#F8FAFC" stroke-width="4"/><path d="M102 52 116 57 122 48" stroke="#F59E0B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="123" cy="47" r="4.200" fill="#26304A"/><path d="M98 24H112V34Q110 40 104 40T97 34Z" fill="#F2C09A"/><path d="M108.500 31.500V33.500" stroke="#26304A" stroke-width="2" stroke-linecap="round"/><path d="M105.500 36.500Q108 37.300 109.800 35.500" stroke="#9A5B34" stroke-width="1.500" stroke-linecap="round"/><path d="M93 27C93 17 98 12 105 12S116 17 116 26L121 29Q121 31 118 31H95Q90 31 89 29 90 27 93 27Z" fill="#DC2626"/><path d="M110 19H116V26Q113 28 110 26Z" fill="#FFB02E"/><path d="M82 46Q76 50 77 60L82 70 88 66V46Z" fill="#475569"/></g></svg>',
  /* pos siaga: pintu garasi dan truk yang menunggu (keadaan kosong) */
  pos: '<svg viewBox="0 0 260 120" fill="none"><path d="M10 110H250" stroke="currentColor" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/><path d="M34 32H226V110H34Z" fill="#E1E0FF"/><path d="M26 24H234V34H26Z" fill="#0A00B4"/><path d="M106 6H154V26H106Z" fill="#DC2626"/><text x="130" y="21" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="13" fill="#fff">SIAGA</text><path d="M54 46H206V110H54Z" fill="#26304A"/><g class="ps-t"><g transform="translate(62 45.500) scale(.68)">' + TRUK + '</g></g>' +
    '<path class="ps-p" d="M54 46H206V62H54ZM54 54H206" fill="#94A3B8" stroke="#64748B" stroke-width="1.500"/><path d="M50 42H210V48H50Z" fill="#4449DC"/><path class="ps-l" d="M40 44a5 5 0 0 1 10 0Z" fill="#FFB02E"/><path class="ps-l l2" d="M210 44a5 5 0 0 1 10 0Z" fill="#FFB02E"/></svg>'
};
Adegan.urut = ['truk', '', 'heli', 'tangga']; Adegan.ke = Math.floor(Math.random() * 4);
/** Setiap kali menunggu, adegannya berganti. */
Adegan.ganti = function () { return this.urut[this.ke++ % this.urut.length]; };
/** Isi untuk halaman yang belum punya data. */
Adegan.siaga = function () { return this.html('ksg', '', 'pos'); };

/* ------------------------------------------------------------ jalur truk: datang, memadamkan api kecil, lalu berangkat lagi */
var Jalur = {
  html: function (k) {
    var j = new Date().getHours(), malam = j < 5 || j >= 18, q = Router.seq; if (this.q !== q) { this.q = q; this.t0 = Date.now(); }          // digambar ulang diam-diam: truknya melanjutkan, tidak mulai lagi
    return '<div class="jln ' + (k || '') + (malam ? ' malam' : '') + '" style="--t:-' + (Date.now() - this.t0) % 16000 + 'ms" aria-hidden="true"><i class="jln-k"></i><svg class="jln-c" viewBox="0 0 60 30">' + (malam ? '<path d="M17 4a10 10 0 1 0 9 14A9 9 0 0 1 17 4Z" fill="#FFF3C4"/><g class="jln-b" fill="#fff"><circle cx="36" cy="8" r="1.300"/><circle cx="48" cy="16" r="1"/><circle cx="43" cy="4" r=".9"/></g>' : '<circle cx="17" cy="14" r="8" fill="#FFD27F"/><path class="jln-a" d="M30 22a5 5 0 0 1 3-9 7 7 0 0 1 13 1 4.500 4.500 0 0 1 2 8Z" fill="#fff" fill-opacity=".55"/>') + '</svg>' +
      '<div class="jln-api jln-n"><svg viewBox="0 0 40 46">' + API_K + '</svg></div><svg class="jln-u" viewBox="0 0 40 46" fill="#fff"><circle cx="13" cy="32" r="5"/><circle cx="23" cy="26" r="7"/><circle cx="31" cy="34" r="4.500"/></svg>' +
      '<div class="jln-t"><svg viewBox="0 0 200 96" fill="none">' + TRUK + '<g class="jln-air"><path class="ad-air a1" d="M147 16C190 -14 250 6 286 66" stroke="#8ED2FF" stroke-width="7" stroke-linecap="round"/><path class="ad-air a2" d="M147 17C188 -6 244 12 276 70" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></g></svg></div><i class="jln-g"></i></div>';
  },
  /** Berhenti bergerak saat tergulir keluar layar, dan beristirahat setelah 4 putaran (sekitar 1 menit), supaya baterai HP awet. */
  siap: function (r) { clearTimeout(this.j); this.j = setTimeout(function () { $$('.jln', r).forEach(function (e) { e.classList.add('rehat'); }); }, Math.max(0, this.t0 + 69200 - Date.now())); if (!window.IntersectionObserver) return; $$('.jln,.adegan.ksg', r).forEach(function (e) { new IntersectionObserver(function (a) { e.classList.toggle('diam', !a[a.length - 1].isIntersecting); }).observe(e); }); }
};

/* ------------------------------------------------------------ nyala/mati per HP, dan percikan air saat tombol utama ditekan */
var Gerak = {
  mati: function () { return !!bacaL('tanpa_gerak', 0); }, pasang: function () { document.documentElement.classList.toggle('tanpa-gerak', this.mati()); },
  atur: function (nyala) { simpanL('tanpa_gerak', nyala ? null : 1); this.pasang(); },
  hemat: function () { return this.mati() || matchMedia('(prefers-reduced-motion:reduce)').matches; }
};
Gerak.pasang();
document.addEventListener('click', function (e) {
  if (!e.detail) return; var b = e.target.closest && e.target.closest('.fab,.btn.hijau,.btn.utama-b,.sapa .btn'); if (!b || b.disabled || b.classList.contains('sibuk') || Gerak.hemat()) return;
  var w = document.createElement('span'), h = ''; w.className = 'percik'; w.style.left = e.clientX + 'px'; w.style.top = e.clientY + 'px'; for (var i = 0; i < 8; i++) { var s = i / 8 * 2 * Math.PI + .3, r = 30 + i % 3 * 9; h += '<i style="--x:' + Math.round(Math.cos(s) * r) + 'px;--y:' + Math.round(Math.sin(s) * r - 10) + 'px"></i>'; }
  w.innerHTML = h; document.body.appendChild(w); setTimeout(function () { w.remove(); }, 520);
}, { passive: true, capture: true });
