/* ==========================================================================
   tema.js — mode terang dan gelap. (v3.7)
   Dimuat paling awal di <head>, sebelum apa pun digambar, supaya layar tidak
   berkedip putih saat HP memakai mode gelap.
     oto    = mengikuti pengaturan HP/laptop, berubah sendiri saat HP berubah
     terang = selalu terang
     gelap  = selalu gelap
   Pilihan disimpan di HP ini dan tetap ada setelah keluar dari akun.
   v3.17: warna aplikasi (dipilih Admin untuk semua orang) dan ukuran tulisan (dipilih masing-masing di Akun Saya).
   ========================================================================== */
/** Warna aplikasi: [kode, nama, warna, warna kepala saat gelap]. Nilai lengkapnya di css/app.css. Yang terakhir diterima dari server disimpan di HP, jadi layar masuk langsung memakainya. */
var Warna = {
  P: [['biru', 'Biru', '#0A00B4', '#130F6E'], ['merah', 'Merah', '#B3121D', '#5A0D14'], ['oranye', 'Oranye', '#AD4407', '#57270B'], ['hijau', 'Hijau', '#17663A', '#0C3B22'], ['tosca', 'Tosca', '#0B6470', '#083C45'], ['ungu', 'Ungu', '#5B21A6', '#331066'], ['arang', 'Arang', '#27364B', '#1A2536']],
  sah: function (w) { return this.P.some(function (x) { return x[0] === w; }) ? w : 'biru'; },
  kini: function () { if (this._w) return this._w; var w; try { w = JSON.parse(localStorage.getItem('sd_warna')); } catch (e) { } return this._w = this.sah(w); },
  data: function (w) { w = w || this.kini(); return this.P.filter(function (x) { return x[0] === w; })[0]; },
  pasang: function () { var w = this.kini(), d = document.documentElement; if (w === 'biru') d.removeAttribute('data-warna'); else d.setAttribute('data-warna', w); },
  atur: function (w) { w = this.sah(w); if (w === this.kini()) return; this._w = w; try { if (w === 'biru') localStorage.removeItem('sd_warna'); else localStorage.setItem('sd_warna', JSON.stringify(w)); } catch (e) { } Tema.pasang(); }
};
/** Ukuran tulisan di HP ini. Kertas laporan dan PDF tidak ikut berubah. */
var Huruf = {
  P: [['', 'Normal', 14], ['besar', 'Besar', 17], ['sangat', 'Sangat besar', 20]],
  kini: function () { var w; try { w = JSON.parse(localStorage.getItem('sd_huruf')); } catch (e) { } return w === 'besar' || w === 'sangat' ? w : ''; },
  pasang: function () { var w = this.kini(), d = document.documentElement; if (w) d.setAttribute('data-huruf', w); else d.removeAttribute('data-huruf'); },
  atur: function (w) { try { if (w) localStorage.setItem('sd_huruf', JSON.stringify(w)); else localStorage.removeItem('sd_huruf'); } catch (e) { } this.pasang(); [].forEach.call(document.querySelectorAll('[data-g=huruf]'), function (b) { var a = b.dataset.t === w; b.classList.toggle('aktif', a); b.setAttribute('aria-pressed', a); }); },
  html: function () { var w = this.kini(); return '<div class="tab datar tema-p hrf-p" role="group" aria-label="Ukuran tulisan">' + this.P.map(function (x) { return '<button type="button" data-g="huruf" data-t="' + x[0] + '" class="' + (x[0] === w ? 'aktif' : '') + '" aria-pressed="' + (x[0] === w) + '"><i style="font-size:' + x[2] + 'px">A</i>' + x[1] + '</button>'; }).join('') + '</div>'; }
};
var Tema = {
  P: [['oto', 'Otomatis', 'tema_oto'], ['terang', 'Terang', 'matahari'], ['gelap', 'Gelap', 'bulan']],
  hp: window.matchMedia ? matchMedia('(prefers-color-scheme:dark)') : null,
  pilihan: function () { if (this._p) return this._p; var p; try { p = JSON.parse(localStorage.getItem('sd_tema')); } catch (e) { } return this._p = p === 'terang' || p === 'gelap' ? p : 'oto'; },
  gelap: function () { var p = this.pilihan(); return p === 'gelap' || (p === 'oto' && !!this.hp && this.hp.matches); },
  pasang: function () {
    var g = this.gelap(), d = document.documentElement, m = document.querySelector('meta[name=theme-color]'), ganti = d.classList.contains('gelap') !== g;
    d.classList.toggle('gelap', g); d.style.colorScheme = g ? 'dark' : 'light'; Warna.pasang(); if (m) m.content = Warna.data()[g ? 3 : 2]; this.tandai(); if (ganti) document.dispatchEvent(new CustomEvent('tema', { detail: g }));
  },
  /** nanti = pilihannya disimpan dulu, tampilannya menyusul lewat pasang() (js/hidup-dua.js). */
  atur: function (p, nanti) { this._p = p; try { if (p === 'oto') localStorage.removeItem('sd_tema'); else localStorage.setItem('sd_tema', JSON.stringify(p)); } catch (e) { } if (!nanti) this.pasang(); },
  /** Keterangan di bawah pilihan. */
  ket: function () { return this.pilihan() === 'oto' ? 'Mengikuti pengaturan HP, sekarang ' + (this.gelap() ? 'gelap' : 'terang') : 'Selalu ' + this.pilihan() + ' di HP ini'; },
  /** Semua tombol tema yang sedang tampil ikut diperbarui tanpa menggambar ulang halaman. */
  tandai: function () {
    var s = this, p = this.pilihan(), g = this.gelap(); if (!document.body) return;
    [].forEach.call(document.querySelectorAll('[data-g=tema]'), function (b) { var a = b.dataset.t === p; b.classList.toggle('aktif', a); b.setAttribute('aria-pressed', a); });
    [].forEach.call(document.querySelectorAll('[data-tema-ket]'), function (e) { e.textContent = s.ket(); });
    [].forEach.call(document.querySelectorAll('[data-g=tema-ganti]'), function (b) { b.setAttribute('aria-label', g ? 'Pakai mode terang' : 'Pakai mode gelap'); b.title = g ? 'Mode terang' : 'Mode gelap'; b.innerHTML = s.isi(b.dataset.teks); });
  },
  isi: function (teks) { var g = this.gelap(); return ik(g ? 'matahari' : 'bulan') + (teks ? '<span>' + (g ? 'Mode terang' : 'Mode gelap') + '</span>' : ''); },
  /** Tiga pilihan berdampingan (Akun Saya). */
  html: function () { var p = this.pilihan(); return '<div class="tab datar tema-p" role="group" aria-label="Tampilan">' + this.P.map(function (x) { return '<button type="button" data-g="tema" data-t="' + x[0] + '" class="' + (x[0] === p ? 'aktif' : '') + '" aria-pressed="' + (x[0] === p) + '">' + ik(x[2]) + x[1] + '</button>'; }).join('') + '</div>'; },
  /** Satu tombol untuk berganti cepat (menu, bilah kiri, halaman masuk). */
  tombol: function (kelas, teks) { var g = this.gelap(); return '<button type="button" class="' + kelas + '" data-g="tema-ganti"' + (teks ? ' data-teks="1"' : '') + ' aria-label="' + (g ? 'Pakai mode terang' : 'Pakai mode gelap') + '">' + this.isi(teks) + '</button>'; }
};
/** Logo SIREKAP saat aplikasi dibuka (v3.25). Aplikasinya dimuat di belakang selama logo tampil, jadi tidak ada yang ditahan:
    paling cepat 1,5 detik, paling lama 2,1 detik, dan satu ketukan langsung melewatinya. Muat ulang di tab yang sama tidak menampilkannya lagi.
    v3.33: logonya lahir dari api. Bara jatuh, api menyala, gelombang air memadamkannya, lalu helm (atau logo dari Admin) mendarat. */
var Pembuka = {
  LAMA: 1500, BATAS: 2100, el: null,
  siap: function () {
    var s = this, e = document.getElementById('pembuka'), l; if (!e) return; try { if (sessionStorage.getItem('sd_pembuka')) return e.remove(); sessionStorage.setItem('sd_pembuka', '1'); } catch (x) { } this.el = e; this.t = Date.now();
    try { l = JSON.parse(localStorage.getItem('sd_logo')); if (l && /^data:image\//.test(l.k)) { var g = new Image(); g.alt = ''; g.src = l.k; e.querySelector('.pb-l>span').replaceChildren(g); e.classList.add('gbr'); } if (JSON.parse(localStorage.getItem('sd_tanpa_gerak')) || matchMedia('(prefers-reduced-motion:reduce)').matches) { e.classList.add('diam'); this.LAMA = 1000; this.BATAS = 1800; } } catch (x) { }
    e.addEventListener('click', function () { s.tutup(); }); setTimeout(function () { s.tutup(); }, this.BATAS);
  },
  /** Halaman pertama sudah tergambar. */
  selesai: function () { var s = this; if (this.el) setTimeout(function () { s.tutup(); }, Math.max(0, this.LAMA - Date.now() + this.t)); },
  tutup: function () { var e = this.el; if (!e) return; this.el = null; e.classList.add('tutup'); setTimeout(function () { e.remove(); }, 420); }
};
Tema.pasang(); Huruf.pasang();
if (Tema.hp) { var ubahTema = function () { if (Tema.pilihan() === 'oto') Tema.pasang(); }; if (Tema.hp.addEventListener) Tema.hp.addEventListener('change', ubahTema); else if (Tema.hp.addListener) Tema.hp.addListener(ubahTema); }
window.addEventListener('storage', function (e) { if (e.key === 'sd_tema' || e.key === 'sd_warna') { Tema._p = Warna._w = null; Tema.pasang(); } if (e.key === 'sd_huruf') Huruf.pasang(); });                 // tab lain ikut
window.addEventListener('pageshow', function (e) { if (e.persisted) Tema.pasang(); });
window.addEventListener('beforeprint', function () { document.documentElement.classList.remove('gelap'); }); window.addEventListener('afterprint', function () { Tema.pasang(); });   // cetakan selalu terang
