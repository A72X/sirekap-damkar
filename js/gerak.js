/* ==========================================================================
   gerak.js — gerakan saat halaman dibuka, daftar berubah, angka bertambah,
   lonceng berbunyi, dan SKP lengkap, juga lalu lintas di jalan truk. (v3.24)
   v3.25: cap SKP, catatan yang tersapu, dan foto di Live Preview.
   Hanya memakai transform dan opacity, paling lama setengah detik, tidak pernah
   menahan ketukan, dan ikut mati bila animasi dimatikan di Akun Saya.
   ========================================================================== */
var Masuk = {
  /* baris yang masuk satu per satu; sisanya masuk per kartu */
  BARIS: '.daftar>*,.nmr-g>*,.gl-g>*,.notif,.folder-g>*,.ringkas>*,.stat4>*,.rekap3>*,.bn-l>*,.pintas>*,.ubin-g:not(.muncul)>*,.gen-g>*',
  ringan: function () { return Gerak.hemat() || !document.body.animate || document.hidden; },
  gerak: function (e, dari, ms, tunda, lain) { return e.animate(dari, Object.assign({ duration: ms, delay: tunda || 0, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }, lain)); },
  /** Halaman baru dibuka: kartu dan baris yang terlihat naik ke tempatnya. balik = lewat tombol kembali, turun dari atas. */
  hal: function (el, balik) {
    this.angka(el); if (this.ringan() || !el.children.length) return; var s = this, T = innerHeight, w = el, n = 0, br = [], y = balik ? -9 : 14; while (w.children.length === 1 && w.firstElementChild.children.length) w = w.firstElementChild;
    var tampak = function (e) { var r = e.getBoundingClientRect(); return r.height && r.height < 1700 && r.bottom > 0 && r.top < T; };
    br = $$(this.BARIS, el).slice(0, 40).filter(tampak).slice(0, 14); Array.prototype.forEach.call(w.children, function (k) { if (n > 6 || k.matches(s.BARIS) || $(s.BARIS, k) || !tampak(k)) return; s.gerak(k, { transform: 'translateY(' + y + 'px)', opacity: .3 }, 260, 26 * n++); });
    br.forEach(function (e, i) { s.gerak(e, { transform: 'translateY(' + (balik ? -7 : 16) + 'px) scale(.985)', opacity: .25 }, 270, 26 * Math.min(i, 9)); }); this.grafik(el);
  },
  /** Batang tumbuh dari bawah, bilah memanjang, dan cincin terisi. */
  grafik: function (el) {
    var s = this; $$('.batang i', el).slice(0, 24).forEach(function (e, i) { e.style.transformOrigin = '50% 100%'; s.gerak(e, { transform: 'scaleY(0)' }, 520, 60 + i * 38, { easing: 'cubic-bezier(.2,.9,.3,1.15)' }); }); $$('.rel i', el).slice(0, 16).forEach(function (e, i) { e.style.transformOrigin = '0 50%'; s.gerak(e, { transform: 'scaleX(0)' }, 560, 80 + i * 30); });
    $$('.donat g circle[stroke-dasharray],.cincin circle[stroke-dasharray]', el).slice(0, 12).forEach(function (e, i) { var d = e.getAttribute('stroke-dasharray').split(' '); s.gerak(e, { strokeDasharray: '0 ' + (Number(d[0]) + Number(d[1])) }, 620, 60 + i * 55); });
  },
  /** Angka ringkasan bergulir naik per digit. Isinya tetap angka biasa, juga bagi pembaca layar. */
  lama: {}, ANGKA: '.sp-s b,.stat4 b,.ringkas b.n',
  angka: function (el, diam) {
    var s = this, h = Router.kini ? Router.kini.id : '', r = this.ringan(); $$(this.ANGKA, el).slice(0, 12).forEach(function (b, i) {
      var t = b.textContent, k = h + '|' + i, l = s.lama[k]; s.lama[k] = t; if (r || !/^[\d.,]+%?$/.test(t) || (diam && (l === undefined || l === t))) return; var naik = !l || Number(t.replace(/\D/g, '')) >= Number(l.replace(/\D/g, '')); b.innerHTML = t.split('').map(function (c) { return '<span class="agk">' + c + '</span>'; }).join('');
      var a = $$('.agk', b), akhir; a.forEach(function (x, j) { akhir = s.gerak(x, { transform: 'translateY(' + (naik ? '' : '-') + '80%)', opacity: 0 }, 330, (diam ? 0 : 90) + i * 50 + j * 45, { easing: 'cubic-bezier(.2,.9,.3,1.25)' }); }); akhir.onfinish = akhir.oncancel = function () { if (b.isConnected && b.textContent === t) b.textContent = t; };
    });
  },
  /** Daftar digambar ulang diam-diam: baris yang pindah bergeser ke tempat barunya, yang baru muncul. */
  potret: function () { if (this.ringan()) return null; var T = innerHeight, m = {}, n = 0; $$('#isi .lap[data-id]').some(function (e) { var r = e.getBoundingClientRect(); if (r.top > T) return n > 0; if (r.bottom > 0) { m[e.dataset.id] = [r.left, r.top]; n++; } return n > 30; }); return n ? m : null; },
  susul: function (el, m) {
    this.angka(el, true); if (!m || this.ringan()) return; var s = this, T = innerHeight, n = 0, ada = {}; $$('.lap[data-id]', el).some(function (e) {
      var r = e.getBoundingClientRect(), a = m[e.dataset.id]; if (r.top > T) return n > 0; if (r.bottom <= 0 || ada[e.dataset.id]) return false; ada[e.dataset.id] = 1;
      if (!a) s.gerak(e, { transform: 'translateY(10px) scale(.96)', opacity: 0 }, 260, 24 * Math.min(n, 8)); else if (Math.abs(a[0] - r.left) + Math.abs(a[1] - r.top) > 3) s.gerak(e, { transform: 'translate(' + (a[0] - r.left) + 'px,' + (a[1] - r.top) + 'px)' }, 280); return ++n > 30; });
  },
  /** Lonceng berayun saat ada kabar baru, juga sekali saat aplikasi dibuka bila masih ada yang belum dibaca. */
  nb: 0, bel: function (n) { var naik = n > this.nb; this.nb = n; if (!naik || this.ringan()) return; $$('[data-bel] .ik').forEach(function (e) { e.style.transformOrigin = '50% 12%'; e.animate([0, 17, -15, 12, -9, 6, -3, 0].map(function (d) { return { transform: 'rotate(' + d + 'deg)' }; }), { duration: 900, delay: 260, easing: 'ease-in-out' }); }); $$('[data-bel] i').forEach(function (e) { Masuk.gerak(e, { transform: 'scale(0)' }, 380, 200, { easing: 'cubic-bezier(.3,.8,.4,1.6)' }); }); },
  /** Semua hari kerja sudah dicentang: kertas warna-warni di kartunya, sekali sehari. */
  skp: function (el) { var k = $('.sd.beres', el), t = hariIni(); if (!k || this.ringan() || !$('.rel i', k) || $('.rel i', k).style.width !== '100%' || bacaL('skp_rayakan', '') === t) return; simpanL('skp_rayakan', t); setTimeout(function () { if (k.isConnected) Masuk.tabur(k, 26); }, 420); var m = $('.sd-a .ik-b', k); if (m) m.animate([{ transform: 'none' }, { transform: 'scale(1.3) rotate(-14deg)' }, { transform: 'scale(.94) rotate(6deg)' }, { transform: 'none' }], { duration: 700, delay: 420, easing: 'ease-in-out' }); },
  /** Tanggal SKP dicentang: kotaknya seperti dicap satu per satu, dan catatannya tersapu semprotan air. hari = {tanggal: 1|0}, ct = catatan yang terhapus. */
  cap: function (id, hari, ct) {
    if (this.ringan()) return; var s = this, n = 0, w = $('#isi [data-o="' + id + '"]'), f = !w && $('#isi [data-sk="' + id + '"]'); if (f) { f = $('.fd-ck.ya', f.closest('.folder-w')); if (f) s.tera(f, 0); Object.keys(ct).slice(0, 1).forEach(function (d) { if (f) s.tersapu(f.getBoundingClientRect(), ct[d], 120); }); return; } if (!w) return;
    Object.keys(hari).forEach(function (d) { var b = hari[d] && n < 14 && $('.tg.ok[data-d="' + d + '"]', w), r; if (!b) return; r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return; s.tera(b, n * 45); if (ct[d]) s.tersapu(r, ct[d], 120 + n * 45); n++; });
  },
  tera: function (b, tunda) { b.animate([{ transform: 'scale(1.6) rotate(-16deg)', opacity: .15 }, { transform: 'scale(.9) rotate(3deg)', opacity: 1, offset: .62 }, { transform: 'none' }], { duration: 300, delay: tunda, easing: 'cubic-bezier(.4,0,.4,1)', fill: 'backwards' }); },
  tersapu: function (r, teks, tunda) {
    var e = document.createElement('div'), x = Math.max(96, Math.min(innerWidth - 96, r.left + r.width / 2)); e.className = 'sp-g'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = ik('edit_note') + '<span>' + esc(teks) + '</span><i></i>'; e.style.left = x + 'px'; e.style.top = Math.max(60, r.top) + 'px'; e.style.setProperty('--t', tunda + 'ms'); document.body.appendChild(e);
    var a = e.animate([{ transform: 'translate(-50%,0) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-40px)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-40px)', opacity: 1, offset: .52 }, { transform: 'translate(calc(-50% + 130px),-66px) rotate(16deg)', opacity: 0 }], { duration: 950, delay: tunda, easing: 'ease-in-out', fill: 'both' }); a.onfinish = a.oncancel = function () { e.remove(); };
  },
  /** Live Preview: tempat tiap foto sebelum susunannya berubah. Hanya yang terlihat, jadi ratusan foto pun tetap ringan. */
  potretFoto: function (el) { if (this.ringan()) return null; var m = {}, n = 0; $$('#kertas figure[data-id]', el).some(function (f) { var r = f.getBoundingClientRect(), g = $('img', f); if (r.top > innerHeight) return true; if (r.bottom > 0) { m[f.dataset.id] = [r, g && g.src]; n++; } return n > 24; }); return m; },
  susulFoto: function (el, m) {
    var s = this, n = 0, ada = {}, k = 0; $$('#kertas figure[data-id]', el).some(function (f) {
      var r = f.getBoundingClientRect(), a = m[f.dataset.id]; ada[f.dataset.id] = 1; if (r.top > innerHeight) return false; if (r.bottom <= 0 || n > 24) return false; n++;
      if (!a) s.gerak(f, { transform: 'scale(.55) rotate(-5deg)', opacity: 0 }, 300, 0, { easing: 'cubic-bezier(.2,.9,.3,1.3)' }); else if (Math.abs(a[0].left - r.left) + Math.abs(a[0].top - r.top) > 3) f.animate([{ transform: 'translate(' + (a[0].left - r.left) + 'px,' + (a[0].top - r.top) + 'px) scale(' + (a[0].width / r.width).toFixed(3) + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }); return false; });
    Object.keys(m).forEach(function (id) { var r = m[id][0], e; if (ada[id] || !m[id][1] || k > 11) return; e = new Image(); e.className = 'ft-h'; e.alt = ''; e.src = m[id][1]; e.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; document.body.appendChild(e); var a = e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(34px) scale(.45) rotate(9deg)', opacity: 0 }], { duration: 320, delay: 28 * k++, easing: 'ease-in', fill: 'both' }); a.onfinish = a.oncancel = function () { e.remove(); }; });
  },
  WARNA: ['#FFB02E', '#5ABCFF', '#EF4444', '#5ED14B', '#B48CFF', '#FF8FA3'],
  tabur: function (k, n) { var w = document.createElement('span'), i, h = '', W = this.WARNA; w.className = 'tbr'; w.setAttribute('aria-hidden', 'true'); for (i = 0; i < n; i++) h += '<i style="left:' + (4 + i * 92 / n + i % 3 * 2).toFixed(1) + '%;background:' + W[i % W.length] + ';--g:' + (i % 5 - 2) * 14 + 'px;--r:' + (300 + i % 4 * 130) + 'deg;animation-delay:' + (i * 7 % 10 * .05).toFixed(2) + 's"></i>'; w.innerHTML = h; k.appendChild(w); setTimeout(function () { w.remove(); }, 2700); }
};

/* ------------------------------------------------------------ ketukan kecil: centang memantul, tanggal SKP memercikkan air */
document.addEventListener('change', function (e) { if (e.target.type === 'checkbox' && !Masuk.ringan()) e.target.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); }, { passive: true });
document.addEventListener('click', function (e) {
  if (!e.detail || Masuk.ringan()) return; var t = e.target.closest && e.target.closest('.kal button.tg:not([data-lb]),.skf-s button.tg,.fd-ck,[data-g=tema-ganti],.saklar'); if (!t) return;
  if (t.matches('.tg,.fd-ck')) { var w = document.createElement('span'), r = t.getBoundingClientRect(); w.className = 'riak'; w.style.left = r.left + r.width / 2 + 'px'; w.style.top = r.top + r.height / 2 + 'px'; w.innerHTML = '<i></i><i></i>'; document.body.appendChild(w); setTimeout(function () { w.remove(); }, 620); }
  else if (t.dataset.g) setTimeout(function () { $$('[data-g=tema-ganti] .ik').forEach(function (i) { Masuk.gerak(i, { transform: 'rotate(-160deg) scale(.3)', opacity: 0 }, 420); }); }, 0);
  else Masuk.gerak(t, { transform: 'scale(.92)' }, 200);
}, { passive: true });

/* ------------------------------------------------------------ jalan truk: kendaraan lain dari arah sebaliknya, burung, dan bintang jatuh */
(function () {
  var roda = function (x, y, r) { return '<g class="tk-r"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#141C27"/><circle cx="' + x + '" cy="' + y + '" r="' + r * .45 + '" fill="#CBD5E1"/><path d="M' + x + ' ' + (y - r * .45) + 'V' + (y + r * .45) + '" stroke="#64748B" stroke-width="1.500"/></g>'; };
  /* semuanya menghadap kiri, kotak 100 x 56, rodanya menyentuh y = 54 */
  Jalur.LAIN = [
    /* ambulans */ '<path d="M6 30Q7 26 11 25L20 13Q22 10 26 10H92Q96 10 96 14V46H4V34Q4 31 6 30Z" fill="#F8FAFC"/><path d="M4 33H96V38H4Z" fill="#DC2626"/><path d="M14 25 22 14H34V25Z" fill="#9BD3FF"/><path d="M40 16H56V28H40Z" fill="#CFE9FF"/><path d="M74 16H80V20H84V26H80V30H74V26H70V20H74Z" fill="#2D9420"/><rect class="tk-s" x="42" y="5" width="8" height="6" rx="2.500" fill="#38BDF8"/><rect class="tk-s s2" x="51" y="5" width="8" height="6" rx="2.500" fill="#FF6B6B"/><path d="M4 45H96" stroke="#94A3B8" stroke-width="3"/>' + roda(22, 46, 8) + roda(78, 46, 8),
    /* motor pemadam */ '<path d="M30 45 40 30H62L74 45" stroke="#26304A" stroke-width="4" stroke-linejoin="round"/><path d="M30 45 36 22" stroke="#94A3B8" stroke-width="3.500" stroke-linecap="round"/><path d="M36 28Q46 22 56 30H76L70 38H40Z" fill="#DC2626"/><path d="M66 18H84V31H66Z" fill="#B91C1C"/><path d="M66 23H84V26H66Z" fill="#FFB02E"/><path d="M33 20H42" stroke="#26304A" stroke-width="3" stroke-linecap="round"/><path d="M50 31 46 42H40" stroke="#26304A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M47 14Q56 12 59 20L60 32H48Z" fill="#FFB02E"/><path d="M50 18 41 22" stroke="#F59E0B" stroke-width="4.500" stroke-linecap="round"/><circle cx="50" cy="8" r="7" fill="#DC2626"/><path d="M43.500 7H49V11H44.500Z" fill="#CFE9FF"/><rect class="tk-s" x="80" y="12" width="5" height="6" rx="2" fill="#38BDF8"/>' + roda(28, 45, 9) + roda(76, 45, 9),
    /* mobil komando */ '<path d="M4 32Q4 28 9 27L24 25 33 13Q35 11 39 11H60Q64 11 65 14V27H96V46H4Z" fill="#DC2626"/><path d="M28 25 35 15H46V25ZM50 15H61V25H50Z" fill="#CFE9FF"/><path d="M4 35H96V39H4Z" fill="#F8FAFC"/><path d="M70 20H92V27H70Z" fill="#64748B"/><path d="M74 20V15H88V20" stroke="#94A3B8" stroke-width="2.500"/><rect class="tk-s" x="42" y="6" width="8" height="6" rx="2.500" fill="#38BDF8"/><rect class="tk-s s2" x="51" y="6" width="8" height="6" rx="2.500" fill="#FFB02E"/><path d="M3 45H97" stroke="#26304A" stroke-width="4"/>' + roda(23, 46, 8) + roda(77, 46, 8),
    /* truk tangki */ '<path d="M4 30Q4 26 8 25L12 14Q13 11 17 11H34V46H4Z" fill="#EF4444"/><path d="M11 25 15 15H28V25Z" fill="#CFE9FF"/><path d="M38 14H90Q97 14 97 27T90 41H38Z" fill="#CBD5E1"/><path d="M38 14H90Q93 14 95 18H38Z" fill="#F8FAFC"/><path d="M52 14V41M78 14V41" stroke="#94A3B8" stroke-width="2.500"/><text x="65" y="32" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="11" fill="#1D4ED8">AIR</text><rect class="tk-s" x="18" y="6" width="9" height="6" rx="2.500" fill="#38BDF8"/><path d="M4 44H96" stroke="#26304A" stroke-width="4.500"/>' + roda(19, 46, 8) + roda(60, 46, 8) + roda(80, 46, 8)
  ];
  Jalur.lalu = 0;
  /** Bagian langit dan jalur seberang. Digambar di belakang truk utama. */
  Jalur.tambah = function (malam, kota) { var b = '<path d="M0 6Q4 0 8 6 12 0 16 6" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/>'; return (malam ? '<i class="jln-bj"></i>' + (kota ? '' : '<i class="jln-j"></i>') : '<svg class="jln-br" viewBox="0 0 60 26" aria-hidden="true"><g>' + b + '</g><g transform="translate(24 9) scale(.8)">' + b + '</g><g transform="translate(42 1) scale(.62)">' + b + '</g></svg>') + '<div class="jln-l"><svg viewBox="0 0 100 56" fill="none">' + this.LAIN[this.lalu % this.LAIN.length] + '</svg></div>'; };
  document.addEventListener('animationiteration', function (e) { if (e.animationName !== 'seberang') return; var s = $('svg', e.target); if (s) s.innerHTML = Jalur.LAIN[++Jalur.lalu % Jalur.LAIN.length]; }, { passive: true });
})();

/* ------------------------------------------------------------ saat tersimpan: semburan air, kembang api, dan konvoi bergantian */
(function () {
  var air = Salut.pasang, bungkus = function (w, k, h, ms) { var e = document.createElement('i'); e.className = 'salut ' + k; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; w.insertBefore(e, w.firstChild); setTimeout(function () { e.remove(); }, ms); };
  Salut.JENIS = [function (w) { air.call(Salut, w); },
    function (w) { var h = '', i, k, W = Masuk.WARNA; [[24, 24, 0], [74, 18, .42], [50, 34, .84], [84, 44, 1.2], [14, 48, 1.42]].forEach(function (p, n) { h += '<b style="left:' + p[0] + '%;top:' + p[1] + '%;--d:' + p[2] + 's">'; for (i = 0; i < 18; i++) { k = i / 18 * 2 * Math.PI; h += '<u style="--x:' + Math.round(Math.cos(k) * (56 + i % 2 * 42)) + 'px;--y:' + Math.round(Math.sin(k) * (56 + i % 2 * 42)) + 'px;background:' + W[(n + i % 2 * 2) % W.length] + '"></u>'; } h += '</b>'; }); bungkus(w, 'kbg', h, 2900); },
    function (w) { bungkus(w, 'knv', '<span class="knv-j"><svg viewBox="0 0 200 96" fill="none">' + TRUK + '</svg><svg class="b" viewBox="0 0 100 56" fill="none"><g transform="translate(100 0) scale(-1 1)">' + Jalur.LAIN[2] + '</g></svg><svg class="b" viewBox="0 0 100 56" fill="none"><g transform="translate(100 0) scale(-1 1)">' + Jalur.LAIN[1] + '</g></svg></span>', 3600); Masuk.tabur($('.salut', w), 34); }];
  Salut.ke = 0; Salut.pasang = function (w) { if (Gerak.hemat()) return; this.JENIS[this.ke++ % this.JENIS.length](w); };
})();

/* ------------------------------------------------------------ petugas di halaman masuk: menyapa sesuai jam, matanya mengikuti tetikus */
(function () {
  var asli = Maskot.siap; Maskot.siap = function (f) {
    asli.call(this, f); var s = this, e = this.el, j = new Date().getHours(), raf = 0; if (!e || Gerak.hemat()) return; setTimeout(function () { if (e.isConnected && !e.matches('.tunggu,.tutup')) { s.kata(j < 4 ? 'Masih siaga, ya?' : j < 11 ? 'Selamat pagi!' : j < 15 ? 'Selamat siang!' : j < 18 ? 'Selamat sore!' : 'Selamat malam!'); s.raut('hai', 1500); } }, 1100);
    if (matchMedia('(pointer:fine)').matches) f.parentNode.addEventListener('pointermove', function (x) { if (raf || (document.activeElement && f.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) return; raf = requestAnimationFrame(function () { raf = 0; var r = e.getBoundingClientRect(), dx = x.clientX - r.left - r.width / 2, dy = x.clientY - r.top - r.height * .55, p = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, p / 90); e.style.setProperty('--mx', (dx / p * 2.6 * k).toFixed(1) + 'px'); e.style.setProperty('--my', (dy / p * 2.2 * k).toFixed(1) + 'px'); }); }, { passive: true });
  };
})();

/* ------------------------------------------------------------ adegan tambahan diambil setelah halaman pertama tenang, supaya pembukaan tetap cepat */
Adegan.ambil = function () { return this._a = this._a || muatSkrip('js/adegan.js?v=' + VERSI).then(function () { return window.Hidup ? Promise.all([muatSkrip('js/adegan-kerja.js?v=' + VERSI), muatSkrip('js/hidup-dua.js?v=' + VERSI)]) : null; }).catch(function () { Adegan._a = null; }); };
document.addEventListener('halaman', function mulai() { document.removeEventListener('halaman', mulai); setTimeout(function () { if (!Gerak.hemat()) Adegan.ambil(); }, 1400); });
Umum['lihat-gerak'] = function () {
  Adegan.ambil().then(function () { var a = [['', 'Menyemprot api'], ['truk', 'Meluncur ke lokasi'], ['heli', 'Helikopter air'], ['tangga', 'Naik tangga'], ['apar', 'Memakai APAR'], ['hidran', 'Hidran riang'], ['kapal', 'Kapal pemadam'], ['kucing', 'Menolong kucing'], ['kamera', 'Memotret kegiatan'], ['pos', 'Pos siaga']].concat(Adegan.BARU || [], Adegan.KERJA || [], Adegan.DUA || []);
    lembar({ judul: 'Animasi pemadam', lebar: 1, fokus: false, isi: '<p class="ket" style="margin-bottom:12px">' + a.length + ' adegan ini bergantian saat aplikasi memuat data atau saat halaman masih kosong.</p><div class="ag-g">' + a.map(function (x) { return '<figure>' + Adegan.html('ksg', '', x[0]) + '<figcaption>' + x[1] + '</figcaption></figure>'; }).join('') + '</div>', siap: function (l) { if (!window.IntersectionObserver) return; var o = new IntersectionObserver(function (r) { r.forEach(function (x) { x.target.classList.toggle('diam', !x.isIntersecting); }); }, { root: l.badan }); $$('.ag-g figure', l.badan).forEach(function (f) { o.observe(f); }); } }); });
};
