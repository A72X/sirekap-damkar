/* papan.js — Papan Kelengkapan SKP (v3.32), khusus Admin. Diunduh hanya saat dibuka.
   Satu baris per anggota untuk satu bulan: centang hari kerja, foto kegiatan, RHK, dan PDF bukti dukungnya. Datanya dari bukti.papan. */
'use strict';
var PapanSkp = (function () {
  var KOL = [['c', 'Centang'], ['f', 'Foto'], ['r', 'RHK'], ['p', 'PDF']];
  function css() {
    if ($('#pp-css')) return; var s = document.createElement('style'); s.id = 'pp-css'; s.textContent = '.pp-w{display:flex;align-items:center;gap:6px;justify-content:space-between}.pp-w b{font-weight:600;font-size:calc(16px*var(--h));text-align:center;flex:1;min-width:0}.pp-w .tbl-ik{color:var(--tb)}.pp-w .tbl-ik:disabled{opacity:.3}.pp-m{height:12px;border-radius:99px;background:var(--isian);overflow:hidden;margin:14px 0 8px}.pp-m i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--langit),var(--hijau));transform-origin:0 50%}'
      + '.pp-u{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}.pp-u button{border-radius:14px;background:var(--isian);padding:10px 6px;text-align:center;min-width:0;min-height:64px;border:2px solid transparent}.pp-u button[aria-pressed=true]{border-color:var(--tb)}.pp-u b{display:block;font-size:calc(18px*var(--h));line-height:calc(24px*var(--h));font-weight:600;font-variant-numeric:tabular-nums}.pp-u small{display:block;font-size:calc(12px*var(--h));line-height:calc(16px*var(--h));color:var(--teks2)}.pp-u .l b{color:var(--hijau-tua)}.gelap .pp-u .l b{color:#9be58c}'
      + '.pp-l{display:grid;gap:10px;margin-top:12px}.pp-r{background:var(--kartu);border-radius:16px;box-shadow:var(--bayang);padding:12px 14px;min-width:0}.pp-n{display:flex;align-items:center;gap:10px}.pp-n .isi-penuh{min-width:0}.pp-n b{display:block;font-weight:600;overflow-wrap:anywhere}.pp-n>.ik{color:var(--hijau-tua);font-size:calc(22px*var(--h));flex:none}.gelap .pp-n>.ik{color:#9be58c}'
      + '.pp-c{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:10px}.pp-c a{display:block;border-radius:12px;padding:8px 4px;text-align:center;min-height:54px;background:var(--ambar-muda);color:#5c3900;font-size:calc(12px*var(--h));line-height:calc(16px*var(--h));overflow-wrap:anywhere}.pp-c a b{display:block;font-weight:600;font-size:calc(13px*var(--h));line-height:calc(18px*var(--h))}.pp-c a.y{background:var(--hijau-muda);color:#134d0a}.pp-c a.k{background:var(--isian);color:var(--teks2)}.gelap .pp-c a{color:#ffd596}.gelap .pp-c a.y{color:#aef09f}.gelap .pp-c a.k{color:var(--teks2)}.pp-c a:focus-visible{outline:3px solid var(--langit)}'
      + '@media(min-width:900px){.pp-l{gap:8px}.pp-r{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,2fr);align-items:center;gap:16px;padding:10px 16px}.pp-c{margin-top:0}}'; document.head.appendChild(s);
  }
  function geser(p, n) { var d = new Date(+p.slice(0, 4), +p.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function ada(r, k) { return k === 'c' ? !r.h.length : k === 'f' ? r.ft > 0 : k === 'r' ? r.rhk > 0 : !!r.jadi && !r.basi; }
  function lengkap(r) { return KOL.every(function (k) { return ada(r, k[0]); }); }
  function gambar(c) {
    css(); var p = /^\d{4}-(0[1-9]|1[0-2])$/.test(c.q.p || '') ? c.q.p : c.st.per || hariIni().slice(0, 7); c.st.per = p; if (c.st.saring === undefined) c.st.saring = 'belum';
    return API.panggil('bukti.papan', { per: p }).then(function (d) {
      c.d = d; var n = d.rows.length, l = d.rows.filter(lengkap).length, kini = d.hari.slice(0, 7);
      c.el.innerHTML = '<div class="pp"><section class="kartu"><div class="pp-w"><button type="button" class="tbl-ik" data-a="x" data-x="geser" data-v="-1" aria-label="Bulan sebelumnya">' + ik('left') + '</button><b>' + periode(p) + '</b><button type="button" class="tbl-ik" data-a="x" data-x="geser" data-v="1" aria-label="Bulan berikutnya"' + (p >= kini ? ' disabled' : '') + '>' + ik('right') + '</button></div>'
        + (n ? '<div class="pp-m" aria-hidden="true"><i style="width:' + Math.round(l / n * 100) + '%"></i></div><p class="ket" role="status"><b>' + l + ' dari ' + n + ' anggota sudah lengkap.</b>' + (p === kini ? ' Centang dihitung sampai kemarin.' : '') + '</p><div class="pp-u" role="group" aria-label="Tampilkan yang belum">' + KOL.map(function (k) { var y = d.rows.filter(function (r) { return ada(r, k[0]); }).length; return '<button type="button" data-a="x" data-x="kol" data-v="' + k[0] + '" class="' + (y === n ? 'l' : '') + '" aria-pressed="' + (c.st.saring === k[0]) + '"><b>' + y + '/' + n + '</b><small>' + k[1] + '</small></button>'; }).join('') + '</div>' : '')
        + '<a class="btn utama-b" style="margin-top:14px;width:100%" role="link" tabindex="0" data-ke="bukti-massal?p=' + p + '">' + ik('pdf') + 'Buat PDF yang belum</a></section>'
        + (n ? '<label class="cari" style="display:block;margin-top:14px">' + ik('search') + '<span class="sr">Cari anggota</span><input type="search" name="pp-c" placeholder="Cari anggota atau regu" autocomplete="off" value="' + esc(c.st.q || '') + '"></label><div class="keping-b" style="margin-top:10px" role="group" aria-label="Saring"></div><div id="pp-d"></div>' : '<div class="kartu kosong" style="margin-top:14px">' + ik('group') + '<b>Belum ada anggota</b></div>') + '</div>'; if (n) daftar(c, c.el);
    });
  }
  function saring(c) { var q = (c.st.q || '').toLowerCase(), s = c.st.saring; return c.d.rows.filter(function (r) { return (!q || (r.nama + ' ' + r.regu).toLowerCase().indexOf(q) > -1) && (s === 'semua' || (s === 'belum' ? !lengkap(r) : !ada(r, s))); }); }
  function daftar(c, el) {
    var d = c.d, a = saring(c), s = c.st.saring, kurang = function (fn) { return d.rows.filter(fn).length; }, nm = KOL.filter(function (k) { return k[0] === s; })[0], kp = [['belum', 'Belum lengkap (' + kurang(function (r) { return !lengkap(r); }) + ')'], ['semua', 'Semua (' + d.rows.length + ')']];
    if (nm) kp.push([s, (s === 'c' ? 'Centang kurang' : 'Belum ada ' + nm[1]) + ' (' + kurang(function (r) { return !ada(r, s); }) + ')']);
    $('.keping-b', el).innerHTML = kp.map(function (k) { return '<button type="button" class="keping' + (k[0] === s ? ' aktif' : '') + '" data-a="x" data-x="saring" data-v="' + k[0] + '" aria-pressed="' + (k[0] === s) + '">' + k[1] + '</button>'; }).join(''); $$('.pp-u button', el).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === s); });
    $('#pp-d', el).innerHTML = a.length ? '<div class="pp-l">' + a.map(function (r) { return baris(r, d.per); }).join('') + '</div>' : '<div class="kartu kosong" style="margin-top:12px">' + ik(c.st.q ? 'search' : 'check_circle') + '<b>' + (c.st.q ? 'Tidak ada yang cocok' : 'Semua sudah lengkap') + '</b></div>';
  }
  function kotak(k, t, b, s, ke) { return '<a class="' + k + '" role="link" tabindex="0" data-ke="' + ke + '"><b>' + b + '</b>' + s + '<span class="sr">. ' + t + '</span></a>'; }
  function baris(r, per) {
    var u = encodeURIComponent(r.id), bd = 'bukti-isi?u=' + u + '&amp;p=' + per, l = lengkap(r);
    return '<article class="pp-r" data-o="' + esc(r.id) + '"><div class="pp-n"><span class="bulat kcl">' + esc(inisial(r.nama)) + '</span><span class="isi-penuh"><b>' + esc(r.nama) + '</b><small class="ket">' + esc(r.regu || '-') + '</small></span>' + (l ? ik('check_circle') + '<span class="sr">Lengkap</span>' : '') + '</div><div class="pp-c">'
      + kotak(!r.w ? 'k' : r.h.length ? '' : 'y', 'Buka Centang SKP', r.w ? r.c + '/' + r.w : '-', r.h.length ? r.h.length + ' kosong' : 'Centang', 'arsip?t=cek&amp;orang=' + u + '&amp;per=' + per)
      + kotak(r.ft ? 'y' : '', 'Buka laporannya', r.ft ? angka(r.ft) : 'Belum', 'Foto', 'daftar?f=' + u + (window.FolderTahun && FolderTahun.bisa() ? '&amp;t=' + per.slice(0, 4) : '') + '&amp;per=' + per + '&amp;asal=papan')
      + kotak(r.rhk ? 'y' : '', 'Buka Bukti Dukung', r.rhk || 'Belum', 'RHK', bd) + kotak(r.jadi && !r.basi ? 'y' : '', 'Buka Bukti Dukung', r.jadi ? (r.basi ? 'Berubah' : 'Ada') : 'Belum', r.jadi && !r.basi ? 'PDF ' + tgl(r.jadi).replace(/ \d{4}$/, '') : 'PDF', bd) + '</div></article>';
  }
  function siap(c) { c.el.addEventListener('input', debounce(function (e) { if (e.target.name === 'pp-c') { c.st.q = e.target.value.trim(); daftar(c, c.el); } }, 120)); }
  function tekan(x, b, c) {
    var v = b.dataset.v, f; if (x === 'geser') return Router.ganti('papan?p=' + geser(c.st.per, +v)); if (x === 'kol') c.st.saring = c.st.saring === v ? 'belum' : v; else if (x === 'saring') c.st.saring = v; daftar(c, c.el);
    f = $('[data-x=' + x + '][data-v="' + v + '"]', c.el); if (f) f.focus({ preventScroll: true });
  }
  return { gambar: gambar, siap: siap, tekan: tekan };
})();
