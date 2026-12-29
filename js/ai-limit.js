/* ai-limit.js — sisa limit AI di Generator SKP, khusus Admin (v3.22).
   Angkanya diminta ke server tiap 30 detik selama halamannya dilihat dan langsung setelah AI dipakai; di antaranya dihitung maju tiap detik di HP ini.
   Pakai: AiLimit.pasang(elemen, 'penuh' | 'ringkas'), AiLimit.segera() */
window.AiLimit = (function () {
  'use strict';
  var D = null, beda = 0, tiba = 0, galat = '', sibuk = null, isi = [], jam = 0, sentuh = Date.now(), SELANG = 30000, DIAM = 6e5;
  var NAMA = { permintaan: 'Permintaan', token: 'Token', kredit: 'Kredit' }, PER = { menit: 'per menit', jam: 'per jam', hari: 'hari ini', minggu: 'minggu ini', bulan: 'bulan ini' };
  var GAYA = '.al{margin-top:0!important}.al-a{display:flex;align-items:center;gap:8px}.al-a h2{font-size:calc(16px*var(--h));line-height:calc(22px*var(--h));font-weight:600}.al-a .ket{flex:1;min-width:0;display:flex;align-items:center;gap:6px}.al-a .ket i{width:8px;height:8px;border-radius:50%;background:var(--abu);flex:none}.al-a .ket.h i{background:var(--hijau);animation:al-d 2s ease-in-out infinite}.al-a .ket.a i{background:var(--amber)}@keyframes al-d{50%{opacity:.35}}'
    + '.al-d{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:10px;margin-top:10px}.al-k{background:var(--isian);border-radius:14px;padding:12px;min-width:0}.al-k>p{overflow-wrap:anywhere}.al-j{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.al-j b{font-weight:600}.al-b{margin-top:10px}.al-b>span{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 10px;font-size:calc(13px*var(--h));line-height:calc(19px*var(--h))}.al-b b{font-weight:600;font-variant-numeric:tabular-nums}.al-b small{color:var(--abu);font-size:calc(12px*var(--h));font-weight:400;font-variant-numeric:tabular-nums}'
    + '.al-g{display:block;height:8px;border-radius:9px;background:var(--rel);overflow:hidden;margin:4px 0 3px}.al-g::after{content:"";display:block;height:100%;width:var(--p);border-radius:9px;background:var(--hijau);transition:width .6s}.al-g.a::after{background:var(--amber)}.al-g.m::after{background:var(--merah)}.al-t{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px}.al-t a,.al-t button{min-height:36px;display:inline-flex;align-items:center;gap:5px;color:var(--tb);font-weight:500;font-size:calc(13px*var(--h));background:none;padding:0}.al-t .ik{width:16px;height:16px}.al-s{display:none;margin-top:10px}.al details{margin-top:8px}@media(max-width:599px){.al.kartu:not(.semua) .al-k:not(.kini){display:none}.al.kartu:not(.semua) .al-s{display:flex}}.al summary{cursor:pointer;min-height:40px;display:flex;align-items:center;color:var(--tb);font-weight:500;font-size:calc(13px*var(--h))}.al details p+p{margin-top:6px}'
    + '.al-r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;width:100%;min-height:44px;padding:8px 14px;margin-top:10px;border-radius:14px;background:var(--kartu);border:1px solid var(--garis-halus);color:var(--teks);text-align:left;font-size:calc(13px*var(--h));line-height:calc(18px*var(--h))}.al-r>.ik{width:18px;height:18px;color:var(--tb);flex:none}.al-r>span{flex:1;min-width:0}.al-r .al-g{flex:0 0 72px;margin:0;height:7px}@media(prefers-reduced-motion:reduce){.al-a .ket.h i{animation:none}.al-g::after{transition:none}}';

  function css() { if ($('#al-css')) return; var s = document.createElement('style'); s.id = 'al-css'; s.textContent = GAYA; document.head.appendChild(s); }
  function kini() { return Date.now() + beda; }
  function bisa() { return Sesi.versi('3.22.0'); }
  function lama(ms) { var d = Math.max(1, Math.ceil(ms / 1000)), j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60); return j >= 48 ? Math.round(j / 24) + ' hari' : j ? j + ' jam' + (m ? ' ' + m + ' menit' : '') : m ? m + ' menit' + (m < 10 && d % 60 ? ' ' + d % 60 + ' detik' : '') : d + ' detik'; }
  function lalu2(t) { var d = Math.max(0, Math.round((kini() - t) / 1000)); return d < 3 ? 'baru saja' : lama(d * 1000) + ' lalu'; }
  function bil(n, j) { return j === 'kredit' ? '$' + (Math.round(n * 100) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }) : n >= 1e9 ? (Math.floor(n / 1e8) / 10).toLocaleString('id-ID') + ' miliar' : n >= 1e6 ? (Math.floor(n / 1e5) / 10).toLocaleString('id-ID') + ' juta' : n >= 1e5 ? Math.floor(n / 1000).toLocaleString('id-ID') + ' ribu' : angka(Math.floor(n)); }
  /** Sisa saat ini. "alir" terisi sedikit demi sedikit sampai penuh pada waktunya, yang lain penuh sekaligus. */
  function sisa(y, o) { var k = kini(); if (!y.r || y.s >= y.b) return y.s; if (k >= y.r) return y.b; if (y.a !== 'alir' || y.r <= o.t) return y.s; return Math.min(y.b, y.s + (y.b - y.s) * Math.max(0, k - o.t) / (y.r - o.t)); }
  function warna(p) { return p <= 10 ? 'm' : p <= 30 ? 'a' : 'h'; }
  function meter(p) { p = Math.max(0, Math.min(100, p)); return '<i class="al-g ' + warna(p) + '" style="--p:' + p.toFixed(1) + '%" role="img" aria-label="Tersisa ' + Math.round(p) + ' persen"></i>'; }
  function namaBaris(y) { return NAMA[y.j] + (PER[y.p] ? ' ' + PER[y.p] : ''); }
  function baris(y, o) {
    if (!y.b && y.hitung && y.ketik) return '<div class="al-b"><span>' + namaBaris(y) + '<b>terpakai ' + angka(o.pakai) + '</b></span><small>Batasnya belum diketahui</small></div>';
    if (!y.b) return '<div class="al-b"><span>' + namaBaris(y) + '<b>tidak ada jatah gratis</b></span><small>Pilih model lain di Penyedia AI</small></div>';
    var s = sisa(y, o), sm = y.r - kini(), kt = s >= y.b ? 'Penuh' : (Math.floor(s) <= 0 ? 'Habis. ' : '') + (y.r > 0 && sm > 0 ? 'Penuh lagi dalam ' + lama(sm) : y.p === 'bulan' ? 'Penuh lagi awal bulan depan' : ''); return '<div class="al-b"><span>' + namaBaris(y) + '<b>sisa ' + bil(s, y.j) + ' <small>dari ' + bil(y.b, y.j) + '</small></b></span>' + meter(s / y.b * 100) + '<small>' + kt + '</small></div>';
  }
  /** Tulisan jujur: dari mana angkanya, dan seberapa bisa dipercaya. */
  function sumber(o) {
    if (o.galat) return 'Tidak bisa menanyakan sisa limit: ' + o.galat; if (o.asal === 'belum') return 'Belum ada angka dari ' + o.penyedia + '. Angkanya muncul setelah AI dipakai, atau tekan Periksa (memakai 1 permintaan).';
    if (o.preset === 'gemini') return 'Dihitung aplikasi, karena Google tidak memberi tahu sisanya. Pemakaian kunci yang sama di tempat lain tidak ikut terhitung.'; if (o.preset === 'openrouter') return (o.dolar != null ? 'Terpakai hari ini ' + bil(o.dolar, 'kredit') + '. ' : '') + (o.asal === 'penyedia' ? 'Ditanyakan langsung ke OpenRouter ' + lalu2(o.t) + '.' : 'Dihitung aplikasi.');
    return o.asal === 'penyedia' ? 'Angka dari ' + o.penyedia + ' pada pemakaian terakhir, ' + lalu2(o.t) + '.' : 'Dihitung aplikasi, karena ' + o.penyedia + ' tidak memberi tahu sisanya.';
  }
  function status(o) { return o.jeda > kini() ? '<span class="pil a">Jeda ' + lama(o.jeda - kini()) + '</span>' : o.kini ? '<span class="pil h">Dipakai sekarang</span>' : '<span class="pil">Cadangan</span>'; }
  function kartu(o) {
    var ketik = o.baris.some(function (y) { return y.ketik; }), ada = o.baris.some(function (y) { return y.ketik && y.b; }), t = (o.asal === 'belum' ? '<button type="button" data-al="uji" data-id="' + esc(o.id) + '">' + ik('kilat') + 'Periksa</button>' : '') + (ketik && o.asal !== 'belum' ? '<button type="button" data-al="batas" data-id="' + esc(o.id) + '">' + ik('edit') + (ada ? 'Ubah batas harian' : 'Isi batas harian') + '</button>' : '') + (o.preset === 'gemini' ? '<a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noopener">' + ik('open') + 'Angka resmi di AI Studio</a>' : '');
    return '<div class="al-k' + (o.kini ? ' kini' : '') + '" data-id="' + esc(o.id) + '"><div class="al-j"><b>' + esc(o.penyedia) + '</b>' + status(o) + '</div><p class="ket">' + esc(o.model) + '</p>' + (o.asal === 'belum' ? '' : o.baris.map(function (y) { return baris(y, o); }).join('')) + '<p class="ket" style="margin-top:8px">' + esc(sumber(o)) + '</p>' + (t ? '<div class="al-t">' + t + '</div>' : '') + '</div>';
  }
  function langsung() { return navigator.onLine === false ? ['a', 'Offline'] : galat ? ['a', galat] : sibuk ? ['h', 'Memperbarui…'] : !D ? ['', 'Memuat…'] : Date.now() - sentuh > DIAM ? ['a', 'Dijeda, sentuh layar untuk melanjutkan'] : ['h', 'Langsung, diperbarui ' + (Date.now() - tiba < 3000 ? 'baru saja' : lama(Date.now() - tiba) + ' lalu')]; }
  function penuh() {
    var s = langsung(); return '<div class="al-a"><h2>Limit AI</h2><span class="ket ' + s[0] + '"><i></i><span>' + esc(s[1]) + '</span></span><button type="button" class="tbl-ik" data-al="segar" aria-label="Perbarui sisa limit">' + ik('refresh') + '</button><button type="button" class="btn kecil" data-ke="ai">Atur</button></div>'
      + (!D ? (galat ? '' : '<div class="al-d"><div class="al-k " style="height:120px"></div></div>') : '<div class="al-d">' + D.rows.map(kartu).join('') + '</div>' + (D.rows.length > 1 ? '<button type="button" class="btn kecil penuh al-s" data-al="semua">Lihat ' + (D.rows.length - 1) + ' penyedia cadangan' + ik('down') + '</button>' : ''));
  }
  var ARTI = '<details><summary>Arti angka ini</summary><p class="ket">Permintaan: setiap kali aplikasi bertanya ke AI dihitung satu. Menyusun semua RHK sekaligus tetap satu permintaan.</p><p class="ket">Token: potongan kata yang dibaca dan ditulis AI. Batas per menit cepat penuh lagi.</p><p class="ket">Bila satu penyedia habis, aplikasi pindah sendiri ke penyedia berikutnya. Contoh RHK bawaan tidak memakai limit.</p></details>';
  /** Baris yang paling cepat habis, itulah yang perlu diketahui lebih dulu. */
  function genting(o) { return o.baris.filter(function (y) { return y.b > 0; }).map(function (y) { return { y: y, p: sisa(y, o) / y.b * 100 }; }).sort(function (a, b) { return a.p - b.p || (b.y.p === 'hari') - (a.y.p === 'hari'); }); }
  function ringkas() {
    var o = D && D.rows.filter(function (x) { return x.kini; })[0], g, t; if (!D) return ik('ai') + '<span>' + (galat ? 'Limit AI: ' + esc(galat) : 'Memuat limit AI…') + '</span>' + ik('right'); if (!o) return ik('ai') + '<span>Belum ada AI yang aktif</span>' + ik('right');
    g = genting(o); g = g.filter(function (x) { return x.p <= 30; })[0] || g.filter(function (x) { return x.y.p === 'hari'; })[0] || g[0]; t = g ? (Math.floor(sisa(g.y, o)) <= 0 ? 'habis, ' + namaBaris(g.y).toLowerCase() : 'sisa ' + bil(sisa(g.y, o), g.y.j) + ' dari ' + bil(g.y.b, g.y.j) + ' ' + namaBaris(g.y).toLowerCase()) : o.asal === 'belum' ? 'limit belum diketahui' : o.dolar != null ? 'terpakai hari ini ' + bil(o.dolar, 'kredit') : angka(o.pakai) + ' permintaan hari ini'; return ik('limit') + '<span><b style="font-weight:600">' + esc(o.penyedia) + '</b> ' + t + (o.jeda > kini() ? ' (jeda ' + lama(o.jeda - kini()) + ')' : '') + '</span>' + (g ? meter(g.p) : '') + ik('right');
  }
  /** Yang berubah saja yang digambar ulang, supaya tombol yang sedang disentuh tidak hilang. */
  function gambar() {
    isi = isi.filter(function (x) { return x.el.isConnected; }); isi.forEach(function (x) {
      var h = x.jenis === 'ringkas' ? ringkas() : penuh(), w = x.w; if (h === x.h) return; x.h = h; if (x.jenis === 'ringkas') { w.innerHTML = h; return; }
      var t = document.createElement('div'); t.innerHTML = h; var a = $$('.al-k', w), b = $$('.al-k', t), s; if (a.length && a.length === b.length && a.every(function (e, i) { return e.dataset.id === b[i].dataset.id; })) {
        s = $('.al-a .ket', t); if ($('.al-a .ket', w).outerHTML !== s.outerHTML) { $('.al-a .ket', w).className = s.className; $('.al-a .ket span', w).textContent = $('span', s).textContent; }
        a.forEach(function (e, i) { if (e.className !== b[i].className) e.className = b[i].className; if (e.innerHTML === b[i].innerHTML) return; if (e.children.length !== b[i].children.length) { e.innerHTML = b[i].innerHTML; return; } $$(':scope > *', e).forEach(function (n, j) { var m = b[i].children[j], g = $('.al-g', n), q = $('.al-g', m); if (n.outerHTML === m.outerHTML) return; if (g && q) { g.style.cssText = q.style.cssText; g.className = q.className; g.setAttribute('aria-label', q.getAttribute('aria-label')); $('span', n).innerHTML = $('span', m).innerHTML; $(':scope > small', n).textContent = $(':scope > small', m).textContent; } else n.innerHTML = m.innerHTML; }); });
      } else w.innerHTML = h;
    }); if (!isi.length) { clearInterval(jam); jam = 0; }
  }
  function ambil(segar) {
    if (sibuk || !bisa()) return sibuk || Promise.resolve(); sibuk = T('ai.limit', segar ? { segar: true } : {}, { diam: true, ulang: 0 }).then(function (d) { D = d; beda = d.waktu - Date.now(); galat = ''; }, function (e) { galat = e.code === 'JARINGAN' ? 'Sinyal terputus' : e.message; }).then(function () { tiba = Date.now(); sibuk = null; gambar(); }); gambar(); return sibuk;
  }
  function detik() { if (document.hidden) return; if (!isi.some(function (x) { return x.el.isConnected; })) return gambar(); if (navigator.onLine !== false && !sibuk && Date.now() - tiba >= SELANG && Date.now() - sentuh < DIAM) ambil(); else gambar(); }
  function batas(id) {
    var o = D.rows.filter(function (x) { return x.id === id; })[0], y = o.baris.filter(function (x) { return x.ketik; })[0] || {}; lembar({ judul: 'Batas harian ' + o.penyedia, isi: '<p class="ket" style="margin-bottom:10px">' + (o.preset === 'gemini' ? 'Buka AI Studio, lihat angka RPD (permintaan per hari) untuk ' + esc(o.model) + ', lalu tulis di sini.' : 'Lihat batas permintaan per hari di situs ' + esc(o.penyedia) + ', lalu tulis di sini.') + ' Kosongkan bila tidak tahu. Bila AI menolak karena batas, angkanya terisi sendiri.</p>' + medan({ n: 'batas_hari', l: 'Permintaan per hari', t: 'text', v: y.b || '', ph: 'Misalnya 250', attr: 'inputmode="numeric" maxlength="8"' }),
      tombol: [{ t: 'Batal' }, { t: 'Simpan', k: 'utama-b', fn: function (l) { var v = nilaiForm(l.badan).batas_hari.replace(/[.\s]/g, ''); if (/\D/.test(v)) { galatForm(l.badan, new GalatApi('VALIDATION', 'Isi angka saja.', { batas_hari: 'Angka saja, misalnya 250.' })); return false; } return T('ai.simpan', { id: id, hanyaBatas: true, batas_hari: v || 0 }, { netral: true }).then(function (r) { roti(r.pesan, 'ok'); segera(); }); } }] });
  }
  function klik(e) {
    var b = e.target.closest('[data-al]'); sentuh = Date.now(); if (!b) return; if (b.dataset.al === 'semua') return b.closest('.al').classList.add('semua'); if (b.dataset.al === 'segar') return ambil(true); if (b.dataset.al === 'batas') return batas(b.dataset.id);
    if (b.dataset.al === 'uji') { b.classList.add('sibuk'); b.disabled = true; T('ai.uji', { id: b.dataset.id }, { netral: true, diam: true, batas: 90000, ulang: 0 }).then(function (r) { roti(r.pesan, 'ok'); }, function (x) { roti(x.message, 'err'); }).then(function () { b.classList.remove('sibuk'); b.disabled = false; segera(); }); }
  }
  function buka() { lembar({ judul: 'Limit AI', lebar: true, fokus: false, isi: '<div id="al-l"></div>', siap: function (l) { pasang($('#al-l', l.badan), 'penuh'); }, tombol: [{ t: 'Tutup' }] }); }
  function pasang(el, jenis) {
    if (!el || !bisa()) return; css(); isi = isi.filter(function (x) { return x.el !== el; }); var w; el.innerHTML = '';
    if (jenis === 'ringkas') { w = document.createElement('button'); w.type = 'button'; w.className = 'al-r'; w.setAttribute('aria-label', 'Limit AI, ketuk untuk rincian'); w.onclick = buka; el.appendChild(w); }
    else { el.innerHTML = '<section class="al' + (el.id === 'al-l' ? '' : ' kartu') + '"><div class="al-w"></div>' + ARTI + '</section>'; w = $('.al-w', el); el.onclick = klik; if (el.id === 'al-l') el.addEventListener('click', function (e) { var k = e.target.closest('[data-ke]'); if (k) { var l = k.closest('.lembar'), x = l && $('footer .btn', l); if (x) x.click(); } }); }
    isi.push({ el: el, w: w, jenis: jenis, h: '' }); if (!jam) jam = setInterval(detik, 1000); gambar(); if (Date.now() - tiba > 1500) ambil();
  }
  /** AI baru saja dipakai: tanyakan sekarang juga. */
  function segera() { sentuh = Date.now(); if (sibuk) return sibuk.then(function () { return ambil(); }); return ambil(); }
  /** Kunci, model, atau urutan diganti di halaman Penyedia AI. */
  function basi() { D = null; tiba = 0; }
  ['pointerdown', 'keydown', 'scroll'].forEach(function (n) { window.addEventListener(n, function () { var d = Date.now() - sentuh > DIAM; sentuh = Date.now(); if (d && jam) detik(); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && jam) { sentuh = Date.now(); if (Date.now() - tiba > 5000) ambil(); } }); window.addEventListener('online', function () { if (jam) ambil(); });
  return { pasang: pasang, segera: segera, basi: basi, bisa: bisa, _uji: function (x) { if (x.selang) SELANG = x.selang; if (x.sentuh != null) sentuh = x.sentuh; return { D: D, jam: jam, n: isi.length }; } };
})();
