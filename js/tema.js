/* ==========================================================================
   tema.js — mode terang dan gelap. (v3.7)
   Dimuat paling awal di <head>, sebelum apa pun digambar, supaya layar tidak
   berkedip putih saat HP memakai mode gelap.
     oto    = mengikuti pengaturan HP/laptop, berubah sendiri saat HP berubah
     terang = selalu terang
     gelap  = selalu gelap
   Pilihan disimpan di HP ini dan tetap ada setelah keluar dari akun.
   ========================================================================== */
var Tema = {
  P: [['oto', 'Otomatis', 'tema_oto'], ['terang', 'Terang', 'matahari'], ['gelap', 'Gelap', 'bulan']], KEPALA: { terang: '#0A00B4', gelap: '#130F6E' },
  hp: window.matchMedia ? matchMedia('(prefers-color-scheme:dark)') : null,
  pilihan: function () { if (this._p) return this._p; var p; try { p = JSON.parse(localStorage.getItem('sd_tema')); } catch (e) { } return this._p = p === 'terang' || p === 'gelap' ? p : 'oto'; },
  gelap: function () { var p = this.pilihan(); return p === 'gelap' || (p === 'oto' && !!this.hp && this.hp.matches); },
  pasang: function () {
    var g = this.gelap(), d = document.documentElement, m = document.querySelector('meta[name=theme-color]'), ganti = d.classList.contains('gelap') !== g;
    d.classList.toggle('gelap', g); d.style.colorScheme = g ? 'dark' : 'light'; if (m) m.content = this.KEPALA[g ? 'gelap' : 'terang']; this.tandai(); if (ganti) document.dispatchEvent(new CustomEvent('tema', { detail: g }));
  },
  atur: function (p) { this._p = p; try { if (p === 'oto') localStorage.removeItem('sd_tema'); else localStorage.setItem('sd_tema', JSON.stringify(p)); } catch (e) { } this.pasang(); },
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
Tema.pasang();
if (Tema.hp) { var ubahTema = function () { if (Tema.pilihan() === 'oto') Tema.pasang(); }; if (Tema.hp.addEventListener) Tema.hp.addEventListener('change', ubahTema); else if (Tema.hp.addListener) Tema.hp.addListener(ubahTema); }
window.addEventListener('storage', function (e) { if (e.key === 'sd_tema') { Tema._p = null; Tema.pasang(); } });                 // tab lain ikut
window.addEventListener('pageshow', function (e) { if (e.persisted) Tema.pasang(); });
window.addEventListener('beforeprint', function () { document.documentElement.classList.remove('gelap'); }); window.addEventListener('afterprint', function () { Tema.pasang(); });   // cetakan selalu terang
