/* bagi-tanggal.js — foto dari banyak tanggal dibagi otomatis menjadi satu draf laporan tiap tanggal (v3.32).
   Tanggalnya dibaca TglFoto (foto-masuk.js) dari isi berkas sebelum fotonya dikecilkan. Semua draf disimpan di HP ini (Kotak 'gambar':
   'bagi' = susunannya, 'bagi_<id>' = foto ukuran kirim), jadi aman bila aplikasi tertutup, dan dikirim lewat Antrean seperti laporan biasa. */
'use strict';
var BagiTanggal = (function () {
  var MAKS = 150, S = null, orang = null;
  function css() {
    if ($('#bf-css')) return; var s = document.createElement('style'); s.id = 'bf-css'; s.textContent = '.bf-g{display:grid;gap:14px;margin-top:14px}@media(min-width:900px){.bf-g{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}.bf-g>.bf-k{min-width:0;margin:0}.bf-k textarea{min-height:64px}.bf-k header{display:flex;align-items:center;gap:10px;margin-bottom:10px}.bf-k header b{font-weight:600;font-size:calc(16px*var(--h));display:block}.bf-k header .isi-penuh{min-width:0}.bf-k header .tbl-ik{color:var(--tm)}.bf-k .medan{margin-bottom:12px}.bf-k .foto-g{grid-template-columns:repeat(auto-fill,minmax(72px,1fr));margin:0 0 12px}.bf-k .foto-g .pd{position:absolute;inset:0;width:100%;height:100%;padding:0}.bf-k .catatan{margin-bottom:12px}.bf-k.siap header .ik-b{background:var(--hijau-muda);color:var(--hijau-tua)}'
      + '.bf-s{color:var(--tb);font-weight:600;font-size:calc(13px*var(--h));text-decoration:underline;text-underline-offset:3px;min-height:40px;text-align:left;margin:-6px 0 8px}.bf-a{position:sticky;bottom:calc(var(--nav) + 34px + var(--aman));z-index:20;background:var(--kartu);border-radius:18px;box-shadow:0 8px 30px rgba(var(--rgb),.22),0 0 0 1px var(--garis);padding:12px 14px;margin-top:16px}@media(min-width:1024px){.bf-a{bottom:20px}}.bf-a p{margin-bottom:8px}.bf-a .btn:disabled{opacity:.5}.bf-on .gulir{display:none}.bf-pi{max-height:40vh;margin:0 auto 14px;border-radius:12px}'; document.head.appendChild(s);
  }
  function kosong() { return { uid: Sesi.id, untuk: Sesi.id, g: [] }; }
  function semua() { return S.g.reduce(function (n, g) { return n + g.foto.length; }, 0); }
  function grup(id) { return S.g.filter(function (g) { return g.id === id; })[0]; }
  function urut() { S.g.sort(function (a, b) { return (a.tgl || '9') < (b.tgl || '9') ? -1 : (a.tgl || '9') > (b.tgl || '9') ? 1 : 0; }); }
  /** Susunannya ditulis sebentar setelah perubahan terakhir; fotonya sendiri sudah tersimpan sejak diolah. */
  var simpan = debounce(function () { if (S) langsung(S); }, 500);
  function langsung(s) { return Kotak.simpan('gambar', 'bagi', { uid: s.uid, untuk: s.untuk, g: s.g.map(function (g) { return { id: g.id, tgl: g.tgl, kira: g.kira, judul: g.judul, ur: g.ur, foto: g.foto.map(function (f) { var x = { id: f.id, kecil: f.kecil, sidik: f.sidik, tg: f.tg }; if (f.ram) x.data = f.data; return x; }) }; }) }).catch(function () { }); }
  ['pagehide', 'visibilitychange'].forEach(function (n) { (n === 'pagehide' ? window : document).addEventListener(n, function () { if (S && (n === 'pagehide' || document.hidden)) langsung(S); }); });          // pindah ke aplikasi lain: jangan menunggu jeda di atas
  function buangData(a) { a.forEach(function (f) { Kotak.buang('gambar', 'bagi_' + f.id).catch(function () { }); }); }

  /* ------------------------------------------------------------ memasukkan foto ke draf tanggalnya */
  function taruh(f, tg) { var t = tg.t || '', g = S.g.filter(function (x) { return x.asal === t && x.foto.length < MAKS_FOTO; })[0] || S.g.filter(function (x) { return t && x.tgl === t && x.foto.length < MAKS_FOTO; })[0]; if (!g) { g = { id: uid('b'), asal: t, tgl: t, kira: 0, judul: '', ur: '', foto: [] }; S.g.push(g); urut(); } f.tg = tg; if (t && !tg.y) g.kira = 1; g.foto.push(f); return g; }
  function masukkan(f, tg, data) { f.data = data; return Kotak.simpan('gambar', 'bagi_' + f.id, data).then(function () { f.data = ''; }, function () { f.ram = 1; }).then(function () { taruh(f, tg); simpan(); }); }          // penyimpanan HP penuh: fotonya ditahan di memori
  function terima(daftar) {
    var s = S, a = Array.prototype.filter.call(daftar || [], function (f) { return !/^(video|audio|text)\/|pdf$/.test(f.type); }), sisa = MAKS - semua() - s.proses, kem = 0, salah = 0; if (a.length < (daftar || []).length) roti('Video dan dokumen dilewati.', 'err'); if (a.length > sisa) { roti('Paling banyak ' + MAKS + ' foto sekali bagi.', 'err'); a = a.slice(0, Math.max(0, sisa)); } if (!a.length) return Promise.resolve(); s.proses += a.length; s.jadi = s.jadi || 0; s.dari = (s.dari || 0) + a.length; tulis();
    return a.reduce(function (p, f) { return p.then(function () { if (S !== s) return; return Promise.all([TglFoto.baca(f), Gambar.foto(f)]).then(function (r) { var d = r[1]; if (S !== s) return; if (d.sidik && s.g.some(function (g) { return g.foto.some(function (x) { return x.sidik === d.sidik; }); })) { kem++; return; } return masukkan({ id: uid('f'), kecil: d.kecil, sidik: d.sidik }, r[0], d.data); }).catch(function () { salah++; }).then(function () { s.proses--; s.jadi++; if (S === s) { if (s.proses % 4 === 0 || s.proses < 3) gambar(); else tulis(); } }); }); }, Promise.resolve()).then(function () { if (S !== s || s.proses) return; s.dari = s.jadi = 0; langsung(s); gambar(); if (kem || salah) roti([kem ? kem + ' foto kembar dilewati.' : '', salah ? salah + ' foto tidak bisa dibaca.' : ''].filter(Boolean).join(' '), salah ? 'err' : ''); });
  }
  /** Dari Input Laporan: foto yang sudah terpilih di sana dipindahkan ke sini. Judul yang sudah ditulis ikut ke draf bertanggal sama. */
  function pindahan(foto, v) {
    css(); return siapkan().then(function () { return foto.reduce(function (p, f) { return p.then(function () { return masukkan({ id: f.id, kecil: f.kecil, sidik: f.sidik }, f.tg || { t: '', y: 0 }, f.data); }); }, Promise.resolve()); }).then(function () {
      if (v && v.untuk) S.untuk = v.untuk; var g = v && v.jenis_kegiatan && (S.g.filter(function (x) { return x.tgl === v.tanggal && !x.judul; })[0] || S.g.filter(function (x) { return !x.judul; })[0]); if (g) { g.judul = v.jenis_kegiatan; g.ur = v.uraian || ''; } return langsung(S);
    });
  }
  function siapkan() { return Kotak.ambil('gambar', 'bagi').catch(function () { return null; }).then(function (d) { S = d && d.uid === Sesi.id ? d : kosong(); S.g = (S.g || []).filter(function (g) { return g.foto.length; }); S.g.forEach(function (g) { g.asal = g.tgl; }); S.proses = 0; S.dari = S.jadi = 0; }); }

  /* ------------------------------------------------------------ menggambar */
  function render(c) {
    css(); var admin = Sesi.me.role === 'ADMIN'; return Promise.all([siapkan(), admin ? Q('bagi.orang', {}).catch(function () { return null; }) : null]).then(function (r) {
      orang = r[1]; var op = orang && [[Sesi.id, 'Saya sendiri (' + Sesi.me.nama + ')']].concat(orang.map(function (x) { return [x.id, x.nama + (x.regu ? ' (' + x.regu + ')' : '')]; })); if (!op || !op.some(function (x) { return x[0] === S.untuk; })) S.untuk = Sesi.id; S.el = c.el;
      c.el.innerHTML = '<div class="bf"><section class="kartu"><p class="ket" style="margin-bottom:12px">Pilih semua fotonya sekaligus. Aplikasi membaca tanggal tiap foto, lalu menyiapkan satu laporan untuk tiap tanggal.</p>' + (op ? medan({ n: 'untuk', l: 'Laporan milik', t: 'select', op: op, v: S.untuk }) : '') + '<label class="jatuh" tabindex="0">' + ik('add_photo') + '<span style="display:block">Ketuk atau seret untuk memilih foto</span><small>Sampai ' + MAKS + ' foto dari tanggal mana saja</small><input type="file" accept="' + TERIMA_FOTO + '" multiple class="sr" id="bf-pilih"></label>' + PilihFoto.tombol() + '<p class="ket" id="bf-st" role="status" style="margin-top:10px"></p></section><div class="bf-g" id="bf-g"></div><div class="bf-a" id="bf-a"></div></div>';
    });
  }
  function siap(c) {
    if (!S) return; S.el = c.el; gambar(); var el = c.el, j = $('.jatuh', el), i = $('#bf-pilih', el); i.addEventListener('change', function () { terima(this.files); this.value = ''; }); j.addEventListener('keydown', function (e) { if (e.key === 'Enter') i.click(); });
    ['dragover', 'dragleave', 'drop'].forEach(function (n) { j.addEventListener(n, function (e) { e.preventDefault(); j.classList.toggle('di-atas', n === 'dragover'); if (n === 'drop') terima(e.dataTransfer.files); }); });
    el.addEventListener('input', function (e) { var w = e.target.closest('.bf-k'), g = w && grup(w.dataset.g), n = e.target.name; if (!g || (n !== 'judul' && n !== 'ur')) return; g[n] = e.target.value; simpan(); tanda(w, g); tulis(); });
    el.addEventListener('change', function (e) { var w = e.target.closest('.bf-k'), g = w && grup(w.dataset.g); if (e.target.name === 'untuk') { S.untuk = e.target.value; simpan(); return tulis(); } if (!g || e.target.name !== 'tgl') return; g.tgl = e.target.value; g.kira = 0; urut(); simpan(); gambar(); var t = $('[data-g="' + g.id + '"] [name=tgl]', S.el); if (t) t.focus({ preventScroll: true }); });
  }
  function pergi() { if (S) langsung(S); S = null; document.documentElement.classList.remove('bf-on'); }
  function salahTgl(g) { return !g.tgl ? 'Isi tanggal kegiatannya.' : g.tgl > hariIni() ? 'Tanggal tidak boleh di masa depan.' : ''; }
  function lengkap(g) { return !!g.judul.trim() && !salahTgl(g) && g.foto.length > 0; }
  function kosongLain(g) { return S.g.some(function (x) { return x !== g && !x.judul.trim(); }); }
  function tanda(w, g) { w.classList.toggle('siap', lengkap(g)); var b = $('.bf-s', w); if (b) b.hidden = !g.judul.trim() || !kosongLain(g); }
  function gambar() {
    if (!S || !S.el || !$('#bf-g', S.el)) return; var a = document.activeElement, w = a && a.closest && a.closest('.bf-k'), fok = w && a.name ? [w.dataset.g, a.name, a.selectionStart] : null;
    $('#bf-g', S.el).innerHTML = S.g.map(function (g) {
      var k = g.tgl ? Kunci.keadaan(g.tgl.slice(0, 4)) : {}, m = salahTgl(g); return '<section class="kartu bf-k' + (lengkap(g) ? ' siap' : '') + '" data-g="' + g.id + '"><header><span class="ik-b">' + ik('calendar') + '</span><span class="isi-penuh"><b>' + (g.tgl ? HR[new Date(g.tgl + 'T12:00:00').getDay()] + ', ' + tgl(g.tgl, true) : 'Tanggal belum diketahui') + '</b><span class="ket">' + g.foto.length + ' foto</span></span><button type="button" class="tbl-ik" data-a="x" data-x="hapus" aria-label="Hapus draf ini">' + ik('delete') + '</button></header>'
        + (!g.tgl ? '<p class="catatan a">' + ik('info') + '<span>Foto ini tidak menyimpan tanggalnya. Isi tanggalnya, atau pindahkan fotonya ke draf lain.</span></p>' : g.kira ? '<p class="catatan">' + ik('info') + '<span>Ada foto WhatsApp. Yang diketahui hanya tanggal diterimanya, jadi periksa dulu.</span></p>' : '') + (k.k ? '<p class="catatan a">' + ik('lock') + '<span>Folder ' + g.tgl.slice(0, 4) + ' terkunci. Laporan ini terkirim setelah Admin mengizinkan.</span></p>' : '')
        + '<div class="foto-g">' + g.foto.map(function (f, i) { return '<figure><img alt="Foto ' + (i + 1) + '" src="' + f.kecil + '"><button type="button" class="pd" data-a="x" data-x="foto" data-f="' + f.id + '" aria-label="Pindahkan atau hapus foto ' + (i + 1) + '"></button></figure>'; }).join('') + '</div>'
        + medan({ n: 'judul', l: 'Kegiatan', v: g.judul, wajib: 1, ph: 'Contoh: Apel pagi dan perawatan unit', attr: 'maxlength="150" autocomplete="off" autocapitalize="sentences"' }) + '<button type="button" class="bf-s" data-a="x" data-x="samakan"' + (g.judul.trim() && kosongLain(g) ? '' : ' hidden') + '>Pakai judul ini untuk semua yang masih kosong</button>' + medan({ n: 'tgl', l: 'Tanggal', t: 'date', v: g.tgl, attr: 'max="' + hariIni() + '"', b: m && g.tgl ? m : '' }) + medan({ n: 'ur', l: 'Uraian (opsional)', t: 'area', v: g.ur, ph: 'Boleh dikosongkan', attr: 'rows="2"' }) + '</section>';
    }).join(''); tulis(); if (fok) { w = $('[data-g="' + fok[0] + '"] [name=' + fok[1] + ']', S.el); if (w) { w.focus({ preventScroll: true }); try { w.setSelectionRange(fok[2], fok[2]); } catch (e) { } } }
  }
  function tulis() {
    if (!S || !S.el) return; var s = $('#bf-st', S.el), a = $('#bf-a', S.el), n = S.g.length, y = S.g.filter(lengkap).length, tgls = {}; if (!s) return; S.g.forEach(function (g) { if (g.tgl) tgls[g.tgl] = 1; });
    s.textContent = S.proses ? 'Membaca foto ' + Math.min(S.jadi + 1, S.dari) + ' dari ' + S.dari + '…' : n ? semua() + ' foto dari ' + Object.keys(tgls).length + ' tanggal. Draf ini tersimpan di HP.' : ''; a.hidden = !n; document.documentElement.classList.toggle('bf-on', !!n); if (!n) return;
    var nm = S.untuk !== Sesi.id && orang ? orang.filter(function (x) { return x.id === S.untuk; })[0] : null, t = y < n ? '<p class="ket">' + (n - y) + ' draf belum lengkap' + (y ? ', jadi tetap di sini.' : '. Isi kegiatannya dulu.') + '</p>' : '', h = t + '<button type="button" class="btn utama-b penuh" data-a="x" data-x="kirim"' + (y && !S.proses ? '' : ' disabled') + '>' + ik('send') + '<span>Kirim ' + (y || '') + ' laporan' + (nm ? ' untuk ' + esc(nm.nama) : '') + '</span></button>'; if (a._h !== h) a.innerHTML = a._h = h;
  }

  /* ------------------------------------------------------------ tekan */
  function tekan(x, b) {
    var w = b.closest('.bf-k'), g = w && grup(w.dataset.g); if (!S) return;
    if (x === 'samakan') { S.g.forEach(function (q) { if (!q.judul.trim()) q.judul = g.judul; }); simpan(); gambar(); return roti('Judulnya dipakai di semua draf.', 'ok'); }
    if (x === 'hapus') return tanya('Hapus draf ini?', g.foto.length + ' foto ' + (g.tgl ? tgl(g.tgl) : 'tanpa tanggal') + ' dikeluarkan dari sini. Foto di galeri HP tidak berubah.', 'Hapus', 'merah-m').then(function (y) { if (!y || !S) return; buangData(g.foto); S.g = S.g.filter(function (q) { return q !== g; }); simpan(); gambar(); });
    if (x === 'foto') return aturFoto(g, g.foto.filter(function (f) { return f.id === b.dataset.f; })[0]); if (x === 'kirim') return kirim();
  }
  function aturFoto(g, f) {
    if (!f) return; var op = [['', g.tgl ? tgl(g.tgl) + ' (sekarang)' : 'Tanpa tanggal (sekarang)']].concat(S.g.filter(function (q) { return q !== g && q.foto.length < MAKS_FOTO; }).map(function (q) { return [q.id, (q.tgl ? tgl(q.tgl) : 'Tanpa tanggal') + (q.judul ? ', ' + q.judul : '')]; }), [['baru', 'Draf laporan baru']]), lepas = function () { g.foto = g.foto.filter(function (x) { return x !== f; }); S.g = S.g.filter(function (q) { return q.foto.length; }); };
    lembar({ judul: 'Foto ini', isi: '<img class="bf-pi" alt="" src="' + f.kecil + '">' + medan({ n: 'ke', l: 'Pindahkan ke', t: 'select', op: op, v: '' }), tombol: [{ t: 'Hapus foto', k: 'merah-m', fn: function () { lepas(); buangData([f]); simpan(); gambar(); } }, { t: 'Simpan', k: 'utama-b', fn: function (l) { var v = nilaiForm(l.badan).ke, q; if (!v) return; lepas(); if (v === 'baru') { q = { id: uid('b'), asal: '-', tgl: g.tgl, kira: 0, judul: '', ur: '', foto: [] }; S.g.push(q); } else q = grup(v); q.foto.push(f); urut(); simpan(); gambar(); } }] });
  }

  /* ------------------------------------------------------------ mengirim: satu laporan tiap tanggal, lewat antrean biasa */
  function kirim() {
    var s = S, a = s.g.filter(lengkap), x = [], nm = s.untuk !== Sesi.id && orang ? orang.filter(function (q) { return q.id === s.untuk; })[0] : null; if (!a.length || s.proses) return;
    Layar.buka({ persen: 0, tangki: 1, judul: 'Menyiapkan ' + a.length + ' laporan', ket: 'Mohon tunggu.' });
    a.reduce(function (p, g) {
      return p.then(function () { return Promise.all(g.foto.map(function (f) { return f.ram ? f.data : Kotak.ambil('gambar', 'bagi_' + f.id); })); }).then(function (d) {
        var foto = g.foto.map(function (f, i) { return { id: f.id, data: d[i], kecil: f.kecil, sidik: f.sidik, ket: '', st: 'antri', p: 0 }; }).filter(function (f) { return f.data; }); if (!foto.length) return;
        var j = g.judul.trim(), isi = { tanggal: g.tgl, jenis_kegiatan: j, uraian: g.ur || '' }, y = { cid: uid('lap-'), idk: null, isi: isi, judul: j, jenis: j, mulaiUrut: 0, foto: foto }; if (nm) { isi.untuk = s.untuk; y.untuk = s.untuk; y.folder = nm.nama; }
        return Antrean.tambah(y).then(function () { x.push(y); s.g = s.g.filter(function (q) { return q !== g; }); return langsung(s); }).then(function () { buangData(g.foto); });
      });
    }, Promise.resolve()).then(function () { ikuti(x, s, nm); }, function (e) { Layar.tutup(); roti(e.message || 'Laporan belum bisa dikirim.', 'err'); gambar(); });
  }
  /** Satu layar untuk semua laporan yang baru dikirim. */
  function ikuti(x, s, nm) {
    var tot = x.reduce(function (n, y) { return n + y.foto.length; }, 0), usai = false, cid = Layar.cid = 'bagi-' + x[0].cid, tutup = function () { document.removeEventListener('antrean', lihat); Layar.tutup(); }, beranda = function () { if (!Layar.el || Layar.cid !== cid) return; tutup(); var sisa = s.g.length; if (sisa) { gambar(); return roti(x.length + ' laporan tersimpan. ' + sisa + ' draf masih menunggu diisi.', 'ok'); } if (nm) return keFolder([[s.untuk, nm.nama, x[0].idk]], x.length + ' laporan tersimpan di folder ' + nm.nama + '.'); Router.ke('beranda'); roti(x.length + ' laporan tersimpan bersama ' + tot + ' foto.', 'ok'); };
    var lihat = function () {
      if (!Layar.el || Layar.cid !== cid || usai) return; var sisa = x.filter(function (y) { return Antrean.isi.indexOf(y) > -1; }), tolak = sisa.filter(function (y) { return y.st === 'tolak'; }), izin = sisa.filter(function (y) { return y.st === 'izin'; }), ok = x.length - sisa.length, jln = sisa.filter(function (y) { return y.st === 'kirim'; })[0] || sisa[0], p = x.reduce(function (n, y) { return n + y.foto.reduce(function (m, f) { return m + (f.st === 'ok' ? 100 : f.st === 'unggah' ? f.p || 0 : 0); }, 0); }, 0) / tot, putus = navigator.onLine === false || API.putus;
      if (!sisa.length) { usai = true; Promise.all([jeda(1300), Promise.race([Q('lap.list', LAP).catch(function () { }), jeda(4000)])]).then(beranda); return Layar.isi({ jenis: 'ok', persen: 100, judul: x.length + ' laporan tersimpan', ket: tot + ' foto masuk ke folder ' + (nm ? nm.nama : Sesi.me.nama) + ' di Google Drive.', tombol: [{ t: 'Ke Dashboard', i: 'home', k: 'putih', fn: beranda }] }); }
      if (tolak.length + izin.length === sisa.length) return Layar.isi({ jenis: 'jeda', ikon: izin.length ? 'lock' : 'warning', persen: 100, judul: ok + ' dari ' + x.length + ' laporan tersimpan', ket: [izin.length ? izin.length + ' laporan menunggu izin Admin karena folder tahunnya terkunci.' : '', tolak.length ? tolak.length + ' laporan perlu diperbaiki: ' + tolak[0].galat : ''].filter(Boolean).join(' '), tombol: [{ t: 'Buka Input Laporan', i: 'edit', k: 'putih', fn: function () { tutup(); Router.ke('input'); } }, { t: 'Tutup', k: 'tembus', fn: function () { tutup(); gambar(); } }] });
      if (putus) return Layar.isi({ jenis: 'jeda', persen: p, judul: 'Sinyal terputus', ket: sisa.length + ' laporan aman di HP ini dan dikirim sendiri setelah ada sinyal.', tombol: [{ t: 'Coba lagi', i: 'refresh', k: 'putih', fn: function () { Antrean.ulangi(); } }, { t: 'Tutup, kirim nanti', k: 'tembus', fn: function () { tutup(); Router.ke('beranda'); } }] });
      Layar.isi({ persen: p, tangki: 1, judul: 'Mengirim laporan ' + Math.min(ok + 1, x.length) + ' dari ' + x.length, ket: jln.judul + (jln.isi && jln.isi.tanggal ? ', ' + tgl(jln.isi.tanggal) : '') + '. Jangan tutup aplikasi dulu.', foto: jln.foto.slice(0, 12).map(function (f) { return { kecil: f.kecil, st: f.st }; }), tombol: [{ t: 'Lanjutkan di latar', k: 'tembus', fn: function () { tutup(); Router.ke('beranda'); } }] });
    };
    document.addEventListener('antrean', lihat); lihat();
  }
  return { render: render, siap: siap, pergi: pergi, tekan: tekan, terima: terima, pindahan: pindahan, _uji: function () { return S; } };
})();
