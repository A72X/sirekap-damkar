/* ==========================================================================
   hidup.js — animasi yang mengikuti pekerjaan. (v3.32)
   Ikon menu bergerak sesuai artinya, laporan yang dihapus menjadi bola kertas,
   kartu Centang SKP terisi air, dan tarik ke bawah untuk memperbarui.
   Adegan yang lebih besar ada di adegan-kerja.js, diambil setelah halaman pertama tenang.
   Hanya memakai transform dan opacity, tidak pernah menahan ketukan, dan ikut mati
   bila animasi dimatikan di Akun Saya atau "Kurangi gerakan" aktif di HP.
   ========================================================================== */
var Hidup = {
  ringan: function () { return Masuk.ringan(); },
  /** Elemen sementara di atas halaman: tidak bisa diketuk dan dilewati pembaca layar. */
  tempel: function (kelas, r, h) { var e = document.createElement('i'); e.className = 'hdp ' + kelas; e.setAttribute('aria-hidden', 'true'); if (r) e.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; e.innerHTML = h || ''; document.body.appendChild(e); return e; },
  usai: function (a, fn) { var n = 0, f = function () { if (!n++) fn(); }; a.onfinish = a.oncancel = f; },
  /** Adegan besar. Belum terambil = dilewati, pekerjaannya tetap jalan seperti biasa. */
  main: function (nama) { if (this.ringan() || !this[nama]) return null; return this[nama].apply(this, Array.prototype.slice.call(arguments, 1)); },

  /* ------------------------------------------------------------ ikon menu */
  ARTI: { beranda: 'lompat', input: 'putar', daftar: 'buka', galeri: 'jepret', peta: 'jatuh', statistik: 'tumbuh', arsip: 'cap', berkas: 'buka', bersama: 'buka', nomor: 'getar', 'cetak-skp': 'cetak', bukti: 'cap', papan: 'tumbuh', perintah: 'cap', scan: 'pindai', anggota: 'lompat', notif: 'ayun', log: 'mundur', bantuan: 'ayun', akun: 'angguk', banner: 'ayun', pengaturan: 'putar', akses: 'angguk', migrasi: 'geser', pesan: 'angguk', kuisioner: 'cap', dokumen: 'cap', lonceng: 'ayun', 'menu-cepat': 'lompat', menu: 'geser', cari: 'angguk', sinkron: 'putar', 'perbarui-app': 'putar', versi: 'putar' },
  GERAK: {
    lompat: [{}, { transform: 'scale(1.16,.82)', offset: .2 }, { transform: 'translateY(-32%) scale(.94,1.1)', offset: .5 }, { transform: 'scale(1.1,.9)', offset: .78 }, {}], ayun: [{}, { transform: 'rotate(21deg)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(-8deg)' }, {}],
    buka: [{}, { transform: 'scale(1.06,.78) skewX(-12deg)', offset: .35 }, { transform: 'scale(1.03,1.12) skewX(3deg)', offset: .7 }, {}], jepret: [{}, { transform: 'scale(.8)', offset: .28 }, { transform: 'scale(1.15)', offset: .55 }, {}], cetak: [{}, { transform: 'translateY(-16%)', offset: .2 }, { transform: 'translateY(13%) scaleY(.92)', offset: .42 }, { transform: 'translateY(-7%)', offset: .64 }, { transform: 'translateY(7%)', offset: .82 }, {}],
    getar: [{}, { transform: 'rotate(-15deg)' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(-15deg)' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(-7deg)' }, {}], pindai: [{}, { transform: 'scale(1.14)', offset: .4 }, {}], tumbuh: [{ transform: 'scaleY(.3)' }, { transform: 'scaleY(1.2)', offset: .6 }, { transform: 'scaleY(.94)', offset: .82 }, {}],
    jatuh: [{ transform: 'translateY(-58%)' }, { transform: 'translateY(0) scale(1.14,.84)', offset: .45 }, { transform: 'translateY(-16%)', offset: .68 }, {}], cap: [{ transform: 'scale(1.55) rotate(-16deg)' }, { transform: 'scale(.86) rotate(4deg)', offset: .48 }, { transform: 'scale(1.06)', offset: .74 }, {}], putar: [{}, { transform: 'rotate(360deg)' }], mundur: [{}, { transform: 'rotate(-360deg)' }], geser: [{}, { transform: 'translateX(20%)', offset: .35 }, { transform: 'translateX(-10%)', offset: .7 }, {}], angguk: [{}, { transform: 'rotate(-12deg) scale(1.1)', offset: .3 }, { transform: 'rotate(9deg) scale(1.06)', offset: .62 }, {}]
  },
  TUMPU: { ayun: '50% 8%', buka: '50% 100%', lompat: '50% 100%', tumbuh: '50% 100%', jatuh: '50% 100%' },
  hidupkan: function (svg, arti, ms) { var k = this.GERAK[arti] || this.GERAK.lompat; svg.style.transformOrigin = this.TUMPU[arti] || '50% 50%'; svg.style.transformBox = 'border-box'; return svg.animate(k.map(function (x) { return Object.assign({ transform: 'none' }, x); }), { duration: ms || 460, easing: 'ease-in-out' }); },
  /** Menu yang langsung hilang setelah diketuk (Menu cepat, ubin Dashboard) memakai salinan ikonnya, supaya pindah halaman tidak menunggu. */
  ikon: function (b) {
    var k = b.dataset.ke ? b.dataset.ke.split('?')[0] : b.dataset.g || b.dataset.mc, arti = this.ARTI[k], s = $('svg', b), r, e, a, L = this; if (!s || !arti && !b.dataset.ke) return; arti = b.dataset.ke === 'arsip?t=arsip' ? 'mundur' : arti || 'lompat'; r = s.getBoundingClientRect(); if (!r.width) return;
    if (b.closest('#sisi,.bawah,.kepala,.kepala-besar')) { L.sisi = b.closest('#sisi') && b.dataset.ke ? [b.dataset.ke, arti, Date.now(), s] : null; return L.hidupkan(s, arti); }
    e = this.tempel('hd-ik', r, s.outerHTML + (arti === 'jepret' ? '<u></u>' : arti === 'pindai' ? '<s></s>' : '')); e.style.color = getComputedStyle(s).color; this.hidupkan($('svg', e), arti); a = e.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(1.3)', offset: .7 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 500, easing: 'ease-out', fill: 'forwards' }); this.usai(a, function () { e.remove(); });
  },

  /* ------------------------------------------------------------ dihapus: kartunya diremas, masuk tempat sampah, dan bisa diurungkan */
  BOLA: '<svg viewBox="172 232 48 50" fill="none"><path d="M176 244 190 236 206 240 216 252 214 268 202 278 184 276 174 262Z" fill="#fff" stroke="#AEB9D6" stroke-width="2.500" stroke-linejoin="round"/><path d="M182 248 196 258 210 250M196 258 192 274M176 262 190 264" stroke="#AEB9D6" stroke-width="2.500"/></svg>',
  TONG: '<svg viewBox="264 410 100 122" fill="none"><path d="M276 444H352L344 520Q343 528 335 528H293Q285 528 284 520Z" fill="#DC2626"/><path d="M298 458 301 514M314 458V514M330 458 327 514" stroke="#F87171" stroke-width="5" stroke-linecap="round"/><g class="hd-tt"><rect x="270" y="432" width="88" height="13" rx="6.500" fill="#B91C1C"/><path d="M302 432V426Q302 422 306 422H322Q326 422 326 426V432" stroke="#B91C1C" stroke-width="5"/></g></svg>',
  tong: function (ms) {
    var e = this.tempel('hd-tg', null, this.TONG), t = $('.hd-tt', e), a = e.animate([{ transform: 'translateY(160%)' }, { transform: 'none', offset: .16 }, { transform: 'none', offset: .84 }, { transform: 'translateY(160%)' }], { duration: ms, easing: 'ease-out', fill: 'both' }); this.usai(a, function () { e.remove(); });
    t.animate([{ transform: 'none', offset: 0 }, { transform: 'none', offset: .12 }, { transform: 'rotate(-64deg)', offset: .24 }, { transform: 'rotate(-64deg)', offset: .56 }, { transform: 'none', offset: .66 }, { transform: 'none', offset: 1 }], { duration: ms, easing: 'ease-in-out' }); return e;
  },
  titikTong: function (e) { var r = e.getBoundingClientRect(); return { x: innerWidth - 24 - r.width / 2, y: innerHeight - (matchMedia('(min-width:1024px)').matches ? 30 : 104) - r.height * .7 }; },
  /** el = kartu atau baris tabel yang dihapus. Dipanggil sebelum daftarnya digambar ulang. */
  buang: function (el) {
    if (!el || this.ringan()) return; var r = el.getBoundingClientRect(), L = this, k, b, t, p, x, y, dx, dy; if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
    k = el.tagName === 'TR' ? null : el.cloneNode(true); x = r.left + r.width / 2; y = r.top + r.height / 2; if (k) { k.removeAttribute('data-id'); $$('[id]', k).forEach(function (q) { q.removeAttribute('id'); }); p = this.tempel('hd-kr', r); p.appendChild(k); this.usai(p.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.5,.62) rotate(-9deg)', opacity: 1, offset: .6 }, { transform: 'scale(.16,.34) rotate(-18deg)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'both' }), function () { p.remove(); }); }
    b = this.tempel('hd-bl', { left: x - 24, top: y - 24, width: 48, height: 48 }, this.BOLA); t = this.titikTong(this.tong(1250)); dx = t.x - x; dy = t.y - y; b.firstChild.animate([{ transform: 'none' }, { transform: 'rotate(430deg)' }], { duration: 620, delay: 190, easing: 'linear', fill: 'both' });
    this.usai(b.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .18 }, { transform: 'translate(' + dx * .45 + 'px,' + (Math.min(dy * .2, 0) - 70) + 'px) scale(.92)', opacity: 1, offset: .55, easing: 'ease-in' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.6)', opacity: 1, offset: .96 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.4)', opacity: 0 }], { duration: 640, delay: 170, easing: 'ease-out', fill: 'both' }), function () { b.remove(); }); return L;
  },
  /** Urungkan: bolanya melompat keluar lagi. Kartunya muncul sendiri begitu daftarnya terisi. */
  kembali: function () {
    if (this.ringan()) return; var t = this.titikTong(this.tong(1000)), x = innerWidth / 2, y = innerHeight * .38, b = this.tempel('hd-bl', { left: t.x - 24, top: t.y - 24, width: 48, height: 48 }, this.BOLA), dx = x - t.x, dy = y - t.y; b.firstChild.animate([{ transform: 'rotate(360deg)' }, { transform: 'none' }], { duration: 600, delay: 200, fill: 'both' });
    this.usai(b.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'translate(' + dx * .15 + 'px,' + dy * .5 + 'px) scale(.8)', opacity: 1, offset: .25 }, { transform: 'translate(' + dx * .6 + 'px,' + dy * 1.1 + 'px) scale(1)', opacity: 1, offset: .65 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.5,1.1)', opacity: 0 }], { duration: 620, delay: 190, easing: 'ease-in-out', fill: 'both' }), function () { b.remove(); });
  },

  /* ------------------------------------------------------------ kartu Centang SKP di Dashboard terisi air */
  HELM: '<svg viewBox="-12 0 110 58" fill="none"><path d="M4 44C4 18 20 4 42 4S78 18 78 42L92 48Q94 55 86 55H6Q-8 56 -10 50 -8 45 4 44Z" fill="#DC2626"/><path d="M34 4C37 -1 48 -1 51 6L53 42H32Z" fill="#B91C1C"/><path d="M52 20H70V36Q61 43 52 36Z" fill="#FFB02E"/></svg>',
  OMBAK: function () { var d = 'M0 12', i; for (i = 0; i < 12; i++) d += (i ? 'T' : 'Q30 2 ') + (i ? (i + 1) * 60 : 60) + ' 12'; return d + 'V24H0Z'; },
  air: function () {
    var k = $('.sd'), i = k && $('.sd-b .rel i', k), p = i ? parseFloat(i.style.width) || 0 : 0, kn = Sesi.id + '|' + hariIni().slice(0, 7), lama = bacaL('skp_air', null), w, H, y, dari, L = this; if (!k || $('.sd-air', k) || !p || this.ringan()) { if (k && !$('.sd-air', k)) k.classList.remove('berair'); return; }
    dari = lama && lama[0] === kn ? lama[1] : 0; if (dari !== p) simpanL('skp_air', [kn, p]); w = document.createElement('div'); w.className = 'sd-air'; w.setAttribute('aria-hidden', 'true'); H = k.offsetHeight; var bc = k.getBoundingClientRect(), penuh = p >= 100;
    /* helmnya hanya mengapung di tempat yang tidak menutupi tulisan, tombol, atau tanggal; airnya boleh bergeser sedikit mengikutinya */
    var kotak = []; $$('.sd-a>*,.sd-b>*,.sd-t,.sd-l>*,.sd-k>*,.catatan,.sd-sw>*,.sd-ct', k).forEach(function (q) { var a = document.createRange(), t = q.matches('.btn,.sd-t,.ik-b,.rel,.catatan,button'); if (t) return kotak.push(q.getBoundingClientRect()); a.selectNodeContents(q); Array.prototype.push.apply(kotak, Array.prototype.slice.call(a.getClientRects(), 0, 40)); });
    var LB = 46, TG = 26, bebas = function (x, t) { return !kotak.some(function (q) { return q.width && x < q.right - bc.left + 5 && x + LB > q.left - bc.left - 5 && t < q.bottom - bc.top + 3 && t + TG > q.top - bc.top - 3; }); }, x = 0, n, s, ada = false; y = H * (1 - p / 100);
    if (penuh) { y = 0; x = Math.round(bc.width * .66); ada = true; } else for (n = 0; n < 44 && !ada; n += 4) for (s = -1; s < 2 && !ada; s += 2) { var yy = y + n * s; if (yy < 20 || yy > H - 6) continue; for (x = bc.width - LB - 16; x > 16 && !ada; x -= 14) if (bebas(x, yy - TG + 7)) { ada = true; y = yy; break; } }
    w.innerHTML = '<div class="sd-ai"><div class="sd-aa"><svg class="o2" viewBox="0 0 720 24" preserveAspectRatio="none"><path d="' + this.OMBAK() + '"/></svg><svg class="o1" viewBox="0 0 720 24" preserveAspectRatio="none"><path d="' + this.OMBAK() + '"/></svg><b></b></div></div>' + (ada ? '<div class="sd-ah" style="left:' + x + 'px"><span>' + this.HELM + '</span></div>' : ''); k.classList.add('berair'); k.insertBefore(w, k.firstChild);
    var a = $('.sd-aa', w), h = $('.sd-ah', w), naik = Math.max(0, H * (1 - dari / 100) - y), ke = 'translateY(' + Math.round(y) + 'px)'; a.style.transform = ke; if (h) h.style.transform = ke;
    if (naik > 2) [a, h].forEach(function (e) { if (e) e.animate([{ transform: 'translateY(' + Math.round(y + naik) + 'px)' }, { transform: ke }], { duration: 900, delay: 180, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'backwards' }); });
    if (penuh) { var t = $('.sd-a p', k); if (t && !$('.sd-pn', k)) { t.insertAdjacentHTML('beforeend', ' <span class="sd-pn">Lengkap</span>'); if (naik > 2) L.hidupkan($('.sd-pn', k), 'cap', 420); } }
  },

  /* ------------------------------------------------------------ tarik ke bawah untuk memperbarui (layar sentuh) */
  BOLEH: /^(beranda|daftar|galeri|arsip|notif|perintah|papan|bukti|berkas|bersama|nomor|anggota|statistik|log|scan|kuisioner|dokumen|rekrutmen|crm|banner|gen-skp)$/, AMBANG: 90, TINGGI: 112, aman: 0, t: null, el: null, sibuk: false, dengar: false,
  bisaTarik: function () { var c = Router.kini; return !!(API.token && c && this.BOLEH.test(c.id) && !c.tahan && !this.sibuk && !Layar.kunci && !$('.lembar,.mc,.pop,.lihat,.sl,.dl,.kmr,.edf,.sbs,.pb,.sck-h') && !($('#sisi') || { classList: { contains: function () { return true; } } }).classList.contains('buka')); },
  /** Pendengar yang bisa menahan gulir hanya dipasang selama layarnya di paling atas, supaya menggulir daftar tetap ringan. */
  jaga: function () { var y = scrollY <= 0 && this.BOLEH.test((Router.kini || {}).id || ''), f = this._gerak = this._gerak || this.gerak.bind(this); if (y === this.dengar) return; this.dengar = y; document.documentElement.classList.toggle('bisa-tarik', y); if (y) document.addEventListener('touchmove', f, { passive: false }); else if (!this.t || !this.t.on) document.removeEventListener('touchmove', f); },
  mulai: function (e) { var a = e.target, x; this.t = null; if (e.touches.length !== 1 || scrollY > 0 || !this.dengar || !this.bisaTarik()) return; for (x = a; x && x !== document.body; x = x.parentElement) if (x.scrollTop > 0 || /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName) || x.matches('.jln,canvas,#peta')) return; this.t = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, on: false }; },
  gerak: function (e) {
    var t = this.t, dy, dx; if (!t) return; if (e.touches.length !== 1) return this.lepas(true); dy = e.touches[0].clientY - t.y; dx = Math.abs(e.touches[0].clientX - t.x);
    if (!t.on) { if (dy < -4 || dx > 12 && dx > dy || !e.cancelable) { this.t = null; return; } if (dy < 9 || dy < dx * 1.4) return; t.on = true; t.y += 9; dy -= 9; this.pasang(); }
    if (e.cancelable) e.preventDefault(); t.d = dy <= 0 ? 0 : 150 * (1 - Math.exp(-dy / 130)); this.letak(t.d); this.tulis(t.d >= this.AMBANG ? 'Lepaskan untuk memperbarui' : 'Tarik untuk memperbarui');
  },
  /** Jalannya muncul di bawah kepala halaman. Di Dashboard kepalanya ikut turun, karena kartunya menumpang di sana. */
  pasang: function () {
    var bs = $('.utama .kepala-besar'), kp = $$('#kepala header').filter(function (x) { return x.offsetHeight; })[0], g = this.geser = bs ? $('.utama') : $('#isi'), at = bs ? 0 : kp ? kp.getBoundingClientRect().bottom : 0, kr = $('.utama').getBoundingClientRect(); if (this.el) this.el.remove(); g.style.transition = 'none';
    var e = this.el = document.createElement('div'); e.className = 'trk' + (Gerak.hemat() ? ' hemat' : ''); e.style.cssText = 'top:' + (at - (bs ? 0 : 16)) + 'px;left:' + kr.left + 'px;width:' + kr.width + 'px;height:' + (this.TINGGI + 100) + 'px;--a:' + (bs ? 0 : 16) + 'px';
    e.innerHTML = '<div class="trk-i"><i class="trk-j"></i><svg viewBox="0 0 390 112" fill="none" aria-hidden="true"><g class="trk-t"><g transform="translate(20 27) scale(.8)">' + TRUK + '</g></g><path class="trk-w" d="M138 43C186 2 258 20 300 84" stroke="#3EA8F5" stroke-width="8" stroke-linecap="round"/><g transform="translate(288 50) scale(1.05)"><g class="trk-a">' + API_K + '</g></g><g class="trk-u" fill="#fff"><circle cx="300" cy="74" r="10"/><circle cx="316" cy="66" r="13"/><circle cx="330" cy="76" r="9"/></g></svg><span role="status"></span></div>'; document.body.insertBefore(e, document.body.firstChild); document.documentElement.classList.add('ditarik'); this.aman = bs ? parseFloat(getComputedStyle(e).paddingTop) || 0 : 0;          // layar berponi: jalannya turun sedikit lebih jauh
  },
  tulis: function (t) { var s = this.el && $('span', this.el); if (s && s.textContent !== t) s.textContent = t; },
  letak: function (d) { var e = this.el, p = Math.min(1, d / this.AMBANG); if (!e) return; d += this.aman * p; this.geser.style.transform = d ? 'translateY(' + d.toFixed(1) + 'px)' : ''; $('.trk-i', e).style.transform = 'translateY(' + (d - this.TINGGI).toFixed(1) + 'px)'; if (!Gerak.hemat()) $('.trk-t', e).style.transform = 'translateX(' + (-215 + 215 * p).toFixed(1) + 'px)'; },
  lepas: function (batal) { var t = this.t; this.t = null; if (!t || !t.on) return; this.geser.style.transition = ''; if (batal || t.d < this.AMBANG) return this.naik(); this.segar(); },
  naik: function () { var s = this, e = this.el, g = this.geser; if (!e) return; e.classList.add('turun'); g.classList.add('trk-g'); this.letak(0); setTimeout(function () { g.classList.remove('trk-g'); g.style.transition = ''; e.remove(); if (s.el === e) { s.el = null; document.documentElement.classList.remove('ditarik'); } s.sibuk = false; s.jaga(); }, 260); },
  segar: function () {
    var s = this, e = this.el, c = Router.kini, t0 = Date.now(), cepat = Gerak.hemat(); this.sibuk = true; e.classList.add('turun'); this.geser.classList.add('trk-g'); this.letak(this.TINGGI); e.classList.add('semprot'); this.tulis('Memperbarui…');
    var kelar = function (teks, ok) { setTimeout(function () { if (s.el !== e) return; e.classList.remove('semprot'); e.classList.add(ok ? 'padam' : 'gagal'); s.tulis(teks); setTimeout(function () { if (s.el === e) s.naik(); }, cepat ? 500 : 620); }, Math.max(0, (cepat ? 0 : 820) - (Date.now() - t0))); };
    if (navigator.onLine === false) return kelar('Tidak ada sinyal', false); Object.keys(Data.c).forEach(function (k) { Data.c[k].basi = Data.c[k].tulis = true; }); if (Antrean.n) Antrean.ulangi();
    Promise.all([Sesi.segarkan(true), Router.kini === c ? Router._gambar(c, true) : null]).then(function () { kelar(API.putus ? 'Tidak ada sinyal' : 'Sudah terbaru', !API.putus); }, function () { kelar('Belum bisa diperbarui', false); });
  },

  /* ------------------------------------------------------------ gembok folder tahun terbuka setelah Admin mengizinkan */
  cekKunci: function () { var b = Sesi.boot && Sesi.boot.kunci, l, baru, ubah = false, s = this, h = (Router.kini || {}).id; if (!b || !Sesi.me || Sesi.me.role === 'ADMIN') return; l = bacaL('gbk_' + Sesi.id, {}); baru = Object.assign({}, l); Object.keys(b.z || {}).forEach(function (t) { var k = b.z[t][0] || ''; if (l[t] === k) return; if (k === 'BUKA' && l[t] === 'MINTA') { if (!/^(daftar|galeri|beranda)$/.test(h)) return; s.main('gembok', t); } baru[t] = k; ubah = true; }); if (ubah) simpanL('gbk_' + Sesi.id, baru); }
};

document.addEventListener('click', function (e) {
  if (!e.detail || Hidup.ringan()) return; var q = e.target.closest, b = q && e.target.closest('#sisi a[data-ke],#sisi [data-g=sinkron],#sisi [data-g=perbarui-app],.bawah .k,.bawah .n,.ubin,.mc-g a,.pintas a,.kepala [data-g],.kepala-besar [data-g]'); if (b) return Hidup.ikon(b);
  b = q && e.target.closest('[data-g=kunci-minta]'); if (b) { b = b.closest('.kth-b,.kartu'); b = b && $('.ik-b .ik,.ik', b); if (b) Hidup.hidupkan(b, 'getar', 420); }          // folder yang masih terkunci: gemboknya menggeleng
}, { passive: true, capture: true });
document.addEventListener('touchstart', function (e) { Hidup.mulai(e); }, { passive: true }); document.addEventListener('touchend', function () { Hidup.lepas(); }, { passive: true }); document.addEventListener('touchcancel', function () { Hidup.lepas(true); }, { passive: true });
window.addEventListener('scroll', function () { if ((scrollY <= 0) !== Hidup.dengar) Hidup.jaga(); }, { passive: true });
document.addEventListener('halaman', function (e) { Hidup.jaga(); if (e.detail === 'beranda') Hidup.air(); Hidup.cekKunci(); });
window.addEventListener('pindah', function () {
  if (Hidup.el && !Hidup.sibuk) Hidup.naik(); var s = Hidup.sisi, v; Hidup.sisi = null; if (!s || s[3].isConnected || Date.now() - s[2] > 400) return;          // menu di sisi kiri digambar ulang saat pindah halaman: gerakan ikonnya dilanjutkan
  v = $$('#sisi [data-ke]').filter(function (x) { return x.dataset.ke === s[0]; })[0]; v = v && $('svg', v); if (v) Hidup.hidupkan(v, s[1]).currentTime = Date.now() - s[2];
});
window.addEventListener('online', function () { if (Antrean.milik().length && !Layar.kunci) Hidup.main('sinyal'); });
