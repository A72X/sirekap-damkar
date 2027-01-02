/* ==========================================================================
   skp-plus.js — tambahan Centang SKP (v3.30), dimuat saat pertama dipakai:
   SkpIzin   : Admin menandai cuti, sakit, atau dinas luar. Tanggalnya tidak dihitung terlewat.
   SkpBanyak : Admin mencentang banyak anggota sekaligus.
   SkpTahun  : rekap setahun, 12 bulan dalam satu lembar per anggota, PDF dan Excel.
   ========================================================================== */
'use strict';
function tglSkp(per, d) { return per + '-' + ('0' + d).slice(-2); }

/* ============================================================ CUTI, SAKIT, DINAS LUAR */
var SkpIzin = {
  orang: function (c, id) { return c.k.orang.filter(function (o) { return o.id === id; })[0]; },
  /** Tanda bulan ini dikelompokkan: cuti 4 sampai 8 jadi satu baris. Akhir pekan di tengahnya tidak memutus kelompok. */
  kelompok: function (o, d) { var iz = o.iz || {}, a = [], z = null; for (var i = 1; i <= d.j.length; i++) { if (d.j[i - 1] !== 'K') continue; if (!iz[i]) { z = null; continue; } if (z && z.j === iz[i]) z.z = i; else a.push(z = { j: iz[i], a: i, z: i }); } return a; },
  rentang: function (per, a, z) { var b = periode(per).split(' ')[0]; return a === z ? a + ' ' + b : a + ' sampai ' + z + ' ' + b; },
  buka: function (c, id, tg) {
    var s = this, o = this.orang(c, id), d = c.k, per = d.periode, kini = d.hari, jenis = 'C', awal = tglSkp(per, tg || (per === kini.slice(0, 7) ? Number(kini.slice(8)) : 1)); if (!o) return; if (navigator.onLine === false) return roti('Tidak ada internet. Menandai cuti perlu sinyal.', 'err');
    var daftar = function () { var a = s.kelompok(s.orang(c, id) || o, d); return a.length ? '<h3 class="kth-j">Sudah ditandai di ' + periode(per) + '</h3><div class="kth-d">' + a.map(function (x) { return '<div class="kth-b"><i class="tg z iz-h">' + x.j + '</i><div class="isi-penuh"><b>' + Skp.JENIS[x.j] + '</b><small>' + s.rentang(per, x.a, x.z) + '</small></div><button type="button" class="btn garis kecil" data-hz="' + x.a + ',' + x.z + '" aria-label="Hapus tanda ' + Skp.JENIS[x.j] + ' ' + s.rentang(per, x.a, x.z) + '">' + ik('delete') + 'Hapus</button></div>'; }).join('') + '</div>' : ''; };
    lembar({ judul: 'Cuti, sakit, atau dinas luar', fokus: false, isi: '<p class="ket" style="margin-bottom:12px"><b>' + esc(o.nama) + '</b>. Hari kerja di tanggal ini tidak dihitung terlewat dan tidak muncul di Kotak Tugas.</p><div class="keping-b iz-j" role="group" aria-label="Jenis">' + Object.keys(Skp.JENIS).map(function (j) { return '<button type="button" class="keping' + (j === jenis ? ' aktif' : '') + '" data-jz="' + j + '" aria-pressed="' + (j === jenis) + '">' + Skp.JENIS[j] + '</button>'; }).join('') + '</div><div class="dua" style="margin-top:14px">' + medan({ n: 'dari', l: 'Dari tanggal', t: 'date', v: awal, wajib: 1 }) + medan({ n: 'sampai', l: 'Sampai tanggal', t: 'date', v: awal, wajib: 1 }) + '</div><div id="iz-d">' + daftar() + '</div>',
      klik: function (e, l) {
        var b = e.target.closest('[data-jz],[data-hz]'), t; if (!b) return; if (b.dataset.jz) { jenis = b.dataset.jz; $$('[data-jz]', l.badan).forEach(function (x) { var y = x === b; x.classList.toggle('aktif', y); x.setAttribute('aria-pressed', y); }); return; }
        t = b.dataset.hz.split(','); b.classList.add('sibuk'); s.simpan(c, id, '', tglSkp(per, t[0]), tglSkp(per, t[1])).then(function () { roti('Tanda dihapus.', 'ok'); if (l.el.isConnected) $('#iz-d', l.badan).innerHTML = daftar(); }, function (er) { b.classList.remove('sibuk'); roti(er.message, 'err'); });
      },
      ubah: function (e, l) { var f = nilaiForm(l.badan); if (e.target.name === 'dari' && f.sampai < f.dari) $('[name=sampai]', l.badan).value = f.dari; },
      tombol: [{ t: 'Selesai' }, { t: 'Tandai', i: 'check', k: 'utama-b', fn: function (l) {
        var f = nilaiForm(l.badan), j = jenis; return s.simpan(c, id, j, f.dari, f.sampai).then(function (r) { roti(!r.n && !r.ada ? 'Ditandai, tetapi tidak ada hari kerja di tanggal itu.' : Skp.JENIS[j] + ' ' + o.nama + ' ditandai, ' + r.n + ' hari kerja.' + (r.ada ? ' ' + r.ada + ' tanggal yang sudah dicentang tetap dihitung terisi.' : ''), 'ok'); });
      } }] });
  },
  /** Tanggal yang sudah bertanda diketuk. */
  satu: function (c, id, d) {
    var s = this, o = this.orang(c, id), per = c.k.periode, j = Skp.JENIS[o.iz[d]], t = tglSkp(per, d); lembar({ judul: d + ' ' + periode(per) + ', ' + j.toLowerCase(), isi: '<p>' + esc(o.nama) + ' ditandai ' + j.toLowerCase() + ', jadi tanggal ini tidak dihitung terlewat.</p>' + (t > c.k.hari ? '' : '<p class="ket" style="margin-top:8px">Bila hari itu tetap ada kegiatannya, centang saja. Tandanya kembali sendiri bila centangnya dilepas.</p>'),
      tombol: [{ t: 'Hapus tanda', k: 'merah-m', fn: function () { return s.simpan(c, id, '', t, t).then(function () { roti('Tanda dihapus.', 'ok'); }); } }].concat(t > c.k.hari ? [{ t: 'Tandai lagi', k: 'utama-b', fn: function () { setTimeout(function () { s.buka(c, id, d); }, 0); } }] : [{ t: 'Centang', i: 'check', k: 'hijau', fn: function () { var h = {}; h[d] = 1; Skp.centang(c, id, h); } }]) });
  },
  /** Dikirim saat itu juga, lalu kalender yang sedang tampil ikut berubah tanpa menunggu muat ulang. */
  simpan: function (c, id, jenis, dari, sampai) {
    var per = c.k.periode, o = this.orang(c, id), tulis = function (q) { var z = Object.assign({}, q.iz); for (var i = 1; i <= c.k.j.length; i++) { var t = tglSkp(per, i); if (t >= dari && t <= sampai) { if (jenis) z[i] = jenis; else delete z[i]; } } q.iz = z; };
    return T('skp.izin', { id: id, jenis: jenis, dari: dari, sampai: sampai }).then(function (r) { tulis(o); Data.tambal('skp.cek', { periode: per }, function (d) { d.orang.forEach(function (q) { if (q.id === id) tulis(q); }); }); if (!c.basi()) Skp.gambarKartu(c, id); Sesi.segarkan(true); return r; });
  }
};

/* ============================================================ CENTANG BANYAK ANGGOTA */
var SkpBanyak = {
  buka: function (c) {
    var d = c.k, per = d.periode, kini = per === d.hari.slice(0, 7) ? Number(d.hari.slice(8)) : per < d.hari.slice(0, 7) ? 99 : 0, hari = [], ph = {}, po = {}, rg = '', regu = [], s = this; for (var i = 1; i <= d.j.length && i <= kini; i++) if (d.j[i - 1] === 'K') hari.push(i);
    if (!hari.length) return roti('Belum ada hari kerja yang bisa dicentang di ' + periode(per) + '. Tekan panah kiri untuk bulan sebelumnya.'); if (hari[hari.length - 1] === kini) ph[kini] = 1; d.orang.forEach(function (o) { if (o.regu && regu.indexOf(o.regu) < 0) regu.push(o.regu); }); regu.sort(); if (c.st.regu) rg = c.st.regu;
    var tampak = function () { return d.orang.filter(function (o) { return !rg || o.regu === rg; }); }, sisa = function (o) { return Object.keys(ph).map(Number).filter(function (t) { return o.cek.indexOf(t) < 0 && !(o.iz || {})[t]; }); }, hitung = function () { var n = 0, m = 0; d.orang.forEach(function (o) { var x = po[o.id] ? sisa(o).length : 0; n += x; if (x) m++; }); return [n, m]; };
    var hTgl = function () { var y = hari.every(function (t) { return ph[t]; }); return '<div class="sd-g">' + hari.map(function (t) { var p = !!ph[t]; return '<button type="button" class="sd-t pilih' + (p ? ' ya' : '') + '" data-bt="' + t + '" aria-pressed="' + p + '" aria-label="' + HR[hariKe(per, t)] + ' ' + t + ' ' + periode(per) + '"><small>' + HR[hariKe(per, t)] + '</small><b>' + t + '</b>' + (p ? ik('check') : '') + '</button>'; }).join('') + '</div>' + (hari.length > 1 ? '<button type="button" class="btn kecil" style="margin-top:8px" data-bt="semua">' + (y ? 'Lepas semua tanggal' : 'Pilih semua tanggal') + '</button>' : ''); };
    var hOrg = function () {
      var a = tampak(), y = a.length && a.every(function (o) { return po[o.id]; }); return (regu.length > 1 ? '<div class="keping-b by-r" role="group" aria-label="Regu">' + [''].concat(regu).map(function (r) { return '<button type="button" class="keping' + (r === rg ? ' aktif' : '') + '" data-br="' + esc(r) + '" aria-pressed="' + (r === rg) + '">' + (r ? esc(r) : 'Semua regu') + '</button>'; }).join('') + '</div>' : '') +
        '<button type="button" class="by-o by-s" role="checkbox" aria-checked="' + !!y + '" data-bo="*"><span class="by-k">' + ik('check') + '</span><b class="isi-penuh">Pilih semua' + (rg ? ' ' + esc(rg) : '') + ' (' + a.length + ')</b></button>' +
        a.map(function (o) { var q = sisa(o).length, n = Object.keys(ph).length, iz = Object.keys(ph).filter(function (t) { return (o.iz || {})[t] && o.cek.indexOf(Number(t)) < 0; }), k = !n ? '' : q ? q === n ? '' : q + ' dari ' + n + ' tanggal belum' : iz.length ? Skp.JENIS[o.iz[iz[0]]] : 'Sudah dicentang'; return '<button type="button" class="by-o" role="checkbox" aria-checked="' + !!po[o.id] + '" data-bo="' + esc(o.id) + '"><span class="by-k">' + ik('check') + '</span><span class="isi-penuh"><b>' + esc(o.nama) + '</b><small>' + esc([o.regu, k].filter(Boolean).join(' • ')) + '</small></span></button>'; }).join('');
    };
    var kaki = function (l) { var b = $('footer .utama-b', l.el), n = hitung(); b.disabled = !n[0]; b.lastChild.textContent = n[0] ? 'Centang ' + n[1] + ' anggota (' + n[0] + ')' : 'Centang'; };
    var l = lembar({ judul: 'Centang banyak, ' + periode(per), lebar: true, fokus: false, isi: '<h3 class="kth-j">Tanggal</h3><div id="by-t">' + hTgl() + '</div><h3 class="kth-j">Anggota</h3><div id="by-o">' + hOrg() + '</div><p class="ket" style="margin-top:12px">Yang sudah dicentang, cuti, sakit, atau dinas luar dilewati.</p>',
      klik: function (e, l) {
        var b = e.target.closest('[data-bt],[data-bo],[data-br]'), k, v, a, y; if (!b) return; k = 'bt' in b.dataset ? 'bt' : 'bo' in b.dataset ? 'bo' : 'br'; v = b.dataset[k];
        if (k === 'bt') { if (v === 'semua') { y = hari.every(function (t) { return ph[t]; }); ph = {}; if (!y) hari.forEach(function (t) { ph[t] = 1; }); } else if (ph[v]) delete ph[v]; else ph[v] = 1; $('#by-t', l.badan).innerHTML = hTgl(); }
        else if (k === 'br') rg = v; else if (v === '*') { a = tampak(); y = a.every(function (o) { return po[o.id]; }); a.forEach(function (o) { if (y) delete po[o.id]; else po[o.id] = 1; }); } else if (po[v]) delete po[v]; else po[v] = 1;
        $('#by-o', l.badan).innerHTML = hOrg(); kaki(l); var f = $$('[data-' + k + ']', l.badan).filter(function (x) { return x.dataset[k] === v; })[0]; if (f) f.focus({ preventScroll: true });
      },
      tombol: [{ t: 'Batal' }, { t: 'Centang', i: 'done_all', k: 'utama-b', fn: function () {
        var u = {}, n = hitung(), balik; if (!n[0]) return false; if (c.basi()) return; d.orang.forEach(function (o) { var h = {}; if (!po[o.id]) return; sisa(o).forEach(function (t) { h[t] = 1; }); if (Object.keys(h).length) u[o.id] = { hari: h }; }); balik = Skp.banyak(c, u);
        roti(n[0] + ' centang untuk ' + n[1] + ' anggota.', 'ok', { label: 'Urungkan', fn: function () { if (!c.basi() && c.k.periode === per) { Skp.banyak(c, balik); roti('Centang banyak dibatalkan.'); } else s.urung(per, balik); } });
      } }] }); kaki(l);
  },
  /** Urungkan setelah pindah halaman atau bulan: langsung masuk antrean kirim. */
  urung: function (per, u) { var b = {}; Object.keys(u).forEach(function (id) { b[id + '|' + per] = { id_user: id, periode: per, hari: u[id].hari, ct: u[id].ct }; }); Skp.tunda = Skp.satukan(Skp.tunda, b); Skp.catatTunda(); Skp.nanti(); if (Router.kini && /^(arsip|daftar)$/.test(Router.kini.id)) Router._gambar(Router.kini, true); roti('Centang banyak dibatalkan.'); }
};

/* ============================================================ REKAP SETAHUN */
var SkpTahun = {
  PER: 20,
  ambil: function (th) { return Q('skp.tahun', { tahun: th }).then(function (d) { var u = Skp.satukan(Skp.kirimkan, Skp.tunda); return Object.assign({}, d, { orang: d.orang.map(function (o) { var c = Object.assign({}, o.c); Object.keys(u).forEach(function (k) { var x = u[k]; if (x.id_user !== o.id || x.periode.slice(0, 4) !== d.tahun) return; var q = { cek: (c[x.periode] || []).slice(), ct: {} }; Skp.terapkan(q, { hari: x.hari, ct: {} }); c[x.periode] = q.cek; }); return Object.assign({}, o, { c: c }); }) }); }); },
  /** 12 baris satu anggota. st: '' dihitung, 'x' sebelum akunnya dibuat, 'n' belum tiba. */
  hitung: function (d, o) {
    var t = { isi: 0, kerja: 0, lewat: 0, C: 0, S: 0, D: 0 }, kini = d.hari.slice(0, 7), b = d.bulan.map(function (m) {
      var cek = o.c[m.p] || [], iz = o.z[m.p] || {}, h = Skp.hitung({ cek: cek, iz: iz }, { periode: m.p, hari: d.hari, j: m.j }), n = { C: 0, S: 0, D: 0 }, x; Object.keys(h.izin).forEach(function (j) { n[j] = h.izin[j].length; }); x = { p: m.p, j: m.j, h: h, iz: iz, n: n, st: m.p > kini ? 'n' : o.sejak && m.p < o.sejak && !cek.length && !Object.keys(iz).length ? 'x' : '' };
      if (!x.st) { t.isi += h.isi; t.kerja += h.kerja; t.lewat += h.lewat; } if (x.st !== 'x') ['C', 'S', 'D'].forEach(function (j) { t[j] += n[j]; }); return x; });
    t.persen = t.kerja ? Math.round(t.isi / t.kerja * 100) : 0; return { b: b, t: t };
  },
  pilih: function (d, st) { return d.orang.filter(function (o) { return (!st.tRegu || o.regu === st.tRegu) && (!st.tCari || (o.nama + ' ' + (o.nrp || '')).toLowerCase().indexOf(st.tCari.toLowerCase().trim()) > -1); }); },
  render: function (c, tab) {
    var s = this, st = c.st, pn = Sesi.me.penuh; st.th = /^20\d\d$/.test(c.q.th || '') ? c.q.th : st.th || hariIni().slice(0, 4); delete c.q.th; st.tKertas = st.tKertas || bacaL('kertas', 'A4'); st.tHal = st.tHal || 1;
    return this.ambil(st.th).then(function (d) {
      c.t = d; var regu = []; d.orang.forEach(function (o) { if (o.regu && regu.indexOf(o.regu) < 0) regu.push(o.regu); }); if (st.tRegu && regu.indexOf(st.tRegu) < 0) st.tRegu = ''; if (d.orang.length === 1 || !pn) st.tBuka = (d.orang[0] || {}).id; var bl = Number(d.tahun) >= Number(d.hari.slice(0, 4));
      c.el.innerHTML = '<div class="baris lipat antara">' + tab + '</div><div class="kartu skp-a st-a"><div class="baris skp-bl"><button class="tbl-ik" data-a="st-tahun" data-n="-1" aria-label="Tahun sebelumnya">' + ik('left') + '</button><b>Tahun ' + d.tahun + '</b><button class="tbl-ik" data-a="st-tahun" data-n="1" aria-label="Tahun berikutnya"' + (bl ? ' disabled' : '') + '>' + ik('right') + '</button></div>' + (pn && regu.length > 1 ? '<select class="isian" name="tRegu" aria-label="Pilih regu"><option value="">Semua regu</option>' + regu.map(function (r) { return '<option' + (r === st.tRegu ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>' : '') + (pn && d.orang.length > 5 ? '<input class="isian" type="search" name="tCari" placeholder="Cari nama" aria-label="Cari nama anggota" autocomplete="off" value="' + esc(st.tCari || '') + '">' : '') +
        '<div class="st-u"><select class="isian" name="tKertas" aria-label="Ukuran kertas"><option value="A4"' + (st.tKertas === 'A4' ? ' selected' : '') + '>A4</option><option value="F4"' + (st.tKertas === 'F4' ? ' selected' : '') + '>F4</option></select><button class="btn garis pdf kecil" data-a="st-pdf">' + ik('pdf') + '<span>PDF</span></button><button class="btn garis kecil" data-a="st-excel">' + ik('table') + '<span>Excel</span></button></div></div><div id="st-isi"></div>'; s.isi(c);
    });
  },
  isi: function (c) {
    var s = this, st = c.st, d = c.t, a = this.pilih(d, st), n = Math.min(a.length, st.tHal * this.PER), e = $('#st-isi', c.el), pn = Sesi.me.penuh; if (st.tBuka === undefined && a.length) st.tBuka = a[0].id;
    e.innerHTML = '<div class="baris lipat antara skp-i">' + (pn ? '<span class="ket">' + a.length + ' anggota, satu lembar per anggota</span>' : '<span class="ket">Diisi oleh Admin</span>') + '<span class="skp-lg st-lg"><i class="tg ok"></i>Terisi<i class="tg lewat"></i>Terlewat<i class="tg z"></i>Izin<i class="tg m"></i>Libur</span></div>' + (a.length ? a.slice(0, n).map(function (o, i) { return '<section class="kartu skp-k st-k" data-o="' + esc(o.id) + '">' + s.kartu(c, o, i + 1) + '</section>'; }).join('') + (n < a.length ? '<button class="btn garis penuh" style="margin-top:14px" data-a="st-lagi">Tampilkan ' + Math.min(this.PER, a.length - n) + ' anggota lagi</button>' : '') : '<div class="kartu kosong" style="margin-top:14px">' + ik('group') + '<b>Tidak ada anggota yang cocok</b></div>');
  },
  ringkas: function (t) { return !t.kerja && !t.C && !t.S && !t.D ? '<span class="ket">Belum ada hari yang dihitung di tahun ini.</span>' : '<span class="pil h">Terisi: ' + t.isi + '/' + t.kerja + '</span>' + (t.lewat ? '<span class="pil m">Terlewat: ' + t.lewat + '</span>' : '') + ['C', 'S', 'D'].filter(function (j) { return t[j]; }).map(function (j) { return '<span class="pil st-z">' + Skp.JENIS[j] + ': ' + t[j] + '</span>'; }).join('') + '<span class="ket">' + t.persen + '%</span>'; },
  /** Peta 12 x 31 kotak kecil. Ketuk bulannya untuk membuka kalender bulan itu. */
  kartu: function (c, o, no) {
    var h = this.hitung(c.t, o), pn = Sesi.me.penuh, buka = c.st.tBuka === o.id, s = this; return '<div class="skp-h">' + (pn ? '<span class="no">' + no + '</span>' : avatar(Sesi.me, 'kcl')) + '<div class="isi-penuh"><b>' + esc(o.nama) + '</b>' + (o.regu ? '<span class="pil">' + esc(o.regu) + '</span>' : '') + '<p>' + labelNip(o.nrp) + ': ' + esc(o.nrp || '-') + '</p></div>' + (pn ? '<button class="tbl-ik" data-a="st-orang" aria-expanded="' + buka + '" aria-label="' + (buka ? 'Tutup' : 'Buka') + ' rekap ' + esc(o.nama) + '">' + ik(buka ? 'up' : 'down') + '</button>' : '') + '</div><div class="baris lipat skp-r" style="gap:7px">' + this.ringkas(h.t) + '</div>' +
      (!buka ? '' : (window.Medali ? Medali.rak(h.b, c.t.tahun, pn && o.nama) : '') + '<div class="st-g">' + h.b.map(function (b) { return s.baris(b); }).join('') + '</div>' + (h.b.some(function (b) { return b.st === 'x'; }) ? '<p class="ket" style="margin-top:8px">Bulan sebelum akunnya dibuat tidak dihitung.</p>' : ''));
  },
  baris: function (b) {
    var nm = periode(b.p).split(' ')[0], t = b.st === 'x' ? 'belum ada akun' : b.st === 'n' ? 'belum tiba' : b.h.isi + ' dari ' + b.h.kerja + ' terisi' + (b.h.lewat ? ', ' + b.h.lewat + ' terlewat' : ''), z = Skp.teksIzin(b.h), k = ''; for (var i = 1; i <= 31; i++) k += i > b.j.length ? '<i class="ko"></i>' : '<i class="' + (b.st === 'x' ? 'nanti' : b.h.hari[i - 1]) + '"></i>';
    return '<button type="button" class="st-b" data-a="st-bulan" data-p="' + b.p + '" aria-label="' + esc(nm + ', ' + t + (z ? ', ' + z : '') + '. Buka kalendernya') + '"><span>' + nm.slice(0, 3) + '</span><span class="st-h" aria-hidden="true">' + k + '</span><b>' + (b.st ? '-' : b.h.isi + '/' + b.h.kerja) + '</b></button>';
  },
  siap: function (c) { var s = this; $$('.st-a [name]', c.el).forEach(function (e) { e.addEventListener(e.name === 'tCari' ? 'input' : 'change', function () { c.st[e.name] = e.value; if (e.name === 'tKertas') return simpanL('kertas', e.value); c.st.tHal = 1; delete c.st.tBuka; s.isi(c); }); }); },
  tekan: function (b, c) {
    var s = this, k = b.dataset.a, st = c.st, id, a; if (k === 'st-tahun') { st.th = String(Number(st.th) + Number(b.dataset.n)); st.tHal = 1; return Router._gambar(c, true); }
    if (k === 'st-lagi') { st.tHal++; return this.isi(c); } id = (b.closest('[data-o]') || { dataset: {} }).dataset.o;
    if (k === 'st-orang') { st.tBuka = st.tBuka === id ? '' : id; this.isi(c); var f = $('[data-o="' + id + '"] [data-a=st-orang]', c.el); if (f) f.focus({ preventScroll: true }); return; }
    if (k === 'st-bulan') { c.q.t = 'cek'; st.t = 'cek'; st.per = b.dataset.p; st.buka = st.tuju = id; st.regu = ''; return Router._gambar(c, true); }
    a = this.pilih(c.t, st); if (!a.length) return roti('Tidak ada anggota yang cocok.', 'err'); var n = namaBerkas('Rekap SKP ' + c.t.tahun + ' - ' + (a.length === 1 ? a[0].nama : st.tRegu || 'Semua Anggota')); b.classList.add('sibuk');
    jeda(30).then(function () { if (k === 'st-excel') { Xlsx.unduh(s.excel(c.t, a, st.tKertas), n + '.xlsx'); return roti('Excel ' + a.length + ' anggota diunduh.', 'ok'); } return LembarSkp.pdf(s.susun(c.t, a, st.tKertas), n).then(function (bl) { unduhPdf(bl, n); }); }).catch(function (e) { roti(e.message, 'err'); }).then(function () { b.classList.remove('sibuk'); });
  },
  KOL: [['TERISI', 44, function (b) { return b.h ? b.h.isi + '/' + b.h.kerja : b.isi + '/' + b.kerja; }], ['LEWAT', 36, function (b) { return b.h ? b.h.lewat : b.lewat; }], ['CUTI', 29, function (b) { return b.n ? b.n.C : b.C; }], ['SAKIT', 31, function (b) { return b.n ? b.n.S : b.S; }], ['DINAS', 31, function (b) { return b.n ? b.n.D : b.D; }], ['%', 28, function (b) { return (b.h ? b.h.persen : b.persen) + '%'; }]],
  WARNA: { m: '#f1f5f9', l: '#f3e8ff', lewat: '#fee2e2', z: '#e0f2fe' },
  /** Satu halaman lanskap per anggota, memakai bentuk yang sama dengan lembar bulanan. */
  susun: function (d, a, kertas) {
    var s = this, U = LembarSkp.KERTAS[kertas] || LembarSkp.KERTAS.A4, W = U[0], H = U[1], M = 30, L = W - M * 2, p = d.cetak || {}, wb = 62, we = this.KOL.reduce(function (n, k) { return n + k[1]; }, 0), wh = (L - wb - we) / 31, hal = [];
    a.forEach(function (o) {
      var h = [], y = M, r = s.hitung(d, o), kotak = function (x, y, w, t, isi) { h.push({ k: 'r', x: x, y: y, w: w, h: t, isi: isi, garis: '#1e293b' }); }, teks = function (v, x, y, z, k) { k = k || {}; v = Pdf.aman(String(v)); h.push({ k: 't', s: v, x: x, y: y, z: z, b: k.b, c: k.c || '#0f172a', a: k.a || 'c', w: HELV(v, z, k.b) }); }, pas = function (v, z, b, w) { while (z > 5 && HELV(Pdf.aman(String(v || '')), z, b) > w) z -= .25; return z; };
      [[p.SKP_KOP1, 9.5, 1], [p.SKP_KOP2, 12, 1], ['REKAP SKP TAHUN ' + d.tahun, 9.4, 1]].forEach(function (k) { if (!k[0]) return; var z = pas(k[0], k[1], k[2], L); y += z * 1.12; teks(k[0], W / 2, y, z, { b: k[2] }); y += z * .42; }); y += 4; h.push({ k: 'g', x: M, y: y, x2: W - M, y2: y, t: 1.4, c: '#0f172a' }); y += 16;
      [[['Nama', o.nama], ['Jabatan', o.jabatan || '-']], [[labelNip(o.nrp), o.nrp || '-'], ['Regu', o.regu || '-']]].forEach(function (b) { b.forEach(function (q, i) { var x = M + i * L / 2; teks(q[0], x, y, 8.6, { a: 'l' }); teks(':', x + 46, y, 8.6, { a: 'l' }); teks(q[1], x + 53, y, pas(q[1], 8.6, 1, L / 2 - 60), { b: 1, a: 'l' }); }); y += 13; }); y -= 3;
      var x = M, TB = 22, HB = 20; kotak(x, y, wb, HB, '#dbeafe'); teks('BULAN', x + wb / 2, y + 12.6, 7.4, { b: 1 }); x += wb; for (var i = 1; i <= 31; i++) { kotak(x, y, wh, HB, '#dbeafe'); teks(i, x + wh / 2, y + 12.6, 7.4, { b: 1 }); x += wh; } s.KOL.forEach(function (k) { kotak(x, y, k[1], HB, '#dbeafe'); teks(k[0], x + k[1] / 2, y + 12.6, pas(k[0], 7.4, 1, k[1] - 4), { b: 1 }); x += k[1]; }); y += HB;
      r.b.forEach(function (b) {
        var ty = y + TB / 2; x = M; kotak(x, y, wb, TB); teks(periode(b.p).split(' ')[0], x + 5, ty + 2.7, 7.8, { b: 1, a: 'l' }); x += wb;
        for (var i = 1; i <= 31; i++, x += wh) { var k = i > b.j.length ? '-' : b.st && b.h.hari[i - 1] !== 'm' && b.h.hari[i - 1] !== 'l' && b.h.hari[i - 1] !== 'z' ? '' : b.h.hari[i - 1], m = x + wh / 2; if (b.st === 'x' && k === 'z') k = ''; kotak(x, y, wh, TB, k === '-' ? '#cbd5e1' : s.WARNA[k]); if (k === 'ok') h.push({ k: 'v', x: m, y: ty, z: 6.8, c: '#15803d' }); else if (k === 'lewat') h.push({ k: 's', x: m, y: ty, z: 5, c: '#b91c1c' }); else if (k === 'z') teks(b.iz[i], m, ty + 2.6, 7.6, { b: 1, c: '#075985' }); else if (k === 'm' || k === 'l') teks('x', m, ty + 2.2, 7, { c: k === 'l' ? '#7e22ce' : '#64748b' }); }
        s.KOL.forEach(function (k, n) { kotak(x, y, k[1], TB); teks(b.st && (n < 2 || n > 4) ? '-' : k[2](b), x + k[1] / 2, ty + 2.7, 7.6, { b: 1, c: n === 1 && !b.st ? b.h.lewat ? '#b91c1c' : '#15803d' : undefined }); x += k[1]; }); y += TB;
      });
      x = M + wb + wh * 31; kotak(M, y, wb + wh * 31, TB, '#eef2ff'); teks('JUMLAH SETAHUN', M + wb + wh * 31 - 6 - HELV('JUMLAH SETAHUN', 7.8, 1) / 2, y + TB / 2 + 2.7, 7.8, { b: 1 }); s.KOL.forEach(function (k) { kotak(x, y, k[1], TB, '#eef2ff'); teks(k[2](r.t), x + k[1] / 2, y + TB / 2 + 2.7, 7.6, { b: 1 }); x += k[1]; }); y += TB + 12;
      teks('C = cuti, S = sakit, D = dinas luar (tidak dihitung sebagai hari yang harus diisi), x = akhir pekan atau libur.' + (r.b.some(function (b) { return b.st === 'x'; }) ? ' Bulan sebelum akun dibuat tidak dihitung.' : ''), M, y, 6.8, { a: 'l', c: '#334155' });
      var cx = W - M - 95; y += 16; if (p.SKP_TTD_ATAS) teks(p.SKP_TTD_ATAS, cx, y, 8.4); y += 12; if (p.SKP_TTD_JABATAN) teks(p.SKP_TTD_JABATAN, cx, y, pas(p.SKP_TTD_JABATAN, 8.4, 1, 190), { b: 1 }); y += Math.min(46, H - M - y - 14); teks(p.SKP_TTD_NAMA || '(........................................)', cx, y, pas(p.SKP_TTD_NAMA || '', 8.6, 1, 190), { b: 1 }); y += 11; teks('NIP. ' + (p.SKP_TTD_NIP || '...................................'), cx, y, 8); hal.push(h);
    });
    return { w: W, h: H, hal: hal };
  },
  /** Lembar pertama ringkasan semua anggota, lalu satu lembar per anggota. */
  excel: function (d, a, kertas) {
    var s = this, p = d.cetak || {}, f4 = kertas === 'F4' ? 14 : 9, isi = function (v, g) { return { v: v, g: g }; }, kp = { b: 1, bg: 'DBEAFE', garis: 1, al: 'center', z: 10, wrap: 1 }, T = { al: 'center', garis: 1, z: 10 }, Tb = { al: 'center', garis: 1, z: 10, b: 1 }, W = { ok: ['✓', { al: 'center', garis: 1, z: 10, b: 1, c: '15803D' }], lewat: ['✗', { al: 'center', garis: 1, z: 10, b: 1, c: 'B91C1C', bg: 'FEE2E2' }], m: ['x', { al: 'center', garis: 1, z: 9, c: '475569', bg: 'F1F5F9' }], l: ['x', { al: 'center', garis: 1, z: 9, c: '7E22CE', bg: 'F3E8FF' }] }, hs = a.map(function (o) { return s.hitung(d, o); });
    var kepala = function (K, judul) { var br = [], gb = []; [[p.SKP_KOP1 || '', { b: 1, z: 12, al: 'center' }], [p.SKP_KOP2 || '', { b: 1, z: 14, al: 'center' }], [judul, { b: 1, z: 11, al: 'center' }]].forEach(function (x) { var r = [isi(x[0], x[1])]; for (var i = 1; i < K; i++) r.push(null); br.push(r); gb.push([br.length, 1, br.length, K]); }); br.push([]); return { br: br, gb: gb }; };
    var ang = function (t, kosong) { return [kosong ? isi('-', T) : isi(t.isi, Tb), kosong ? isi('-', T) : isi(t.kerja, T), kosong ? isi('-', T) : isi(t.lewat, { al: 'center', garis: 1, z: 10, b: 1, c: t.lewat ? 'B91C1C' : '15803D' }), isi(t.C, T), isi(t.S, T), isi(t.D, T), kosong ? isi('-', T) : isi(t.persen / 100, { al: 'center', garis: 1, z: 10, b: 1, fmt: 9 })]; }, KA = ['TERISI', 'HARI KERJA', 'LEWAT', 'CUTI', 'SAKIT', 'DINAS LUAR', '%'];
    var R = kepala(23, 'REKAP SKP TAHUN ' + d.tahun + ' (' + a.length + ' ANGGOTA)'); R.br.push(['NO', 'NAMA', 'NIP', 'REGU'].concat(KA, BLN.map(function (b) { return b.slice(0, 3).toUpperCase(); })).map(function (t) { return isi(t, kp); })); a.forEach(function (o, i) { var h = hs[i]; R.br.push([isi(i + 1, T), isi(o.nama, { b: 1, garis: 1, z: 10, wrap: 1 }), isi(o.nrp || '-', T), isi(o.regu || '-', T)].concat(ang(h.t), h.b.map(function (b) { return isi(b.st ? '-' : b.h.isi + '/' + b.h.kerja, T); }))); });
    return [{ nama: 'Ringkasan ' + d.tahun, sel: R.br, gabung: R.gb, lebar: [5, 30, 22, 12, 9, 9, 9, 8, 8, 9, 8].concat(BLN.map(function () { return 8; })), tinggi: { 5: 30 }, beku: [5, 2], ulang: [5, 5], kertas: f4 }].concat(a.map(function (o, i) {
      var K = 39, h = hs[i], X = kepala(K, 'REKAP SKP TAHUN ' + d.tahun), br = X.br, gb = X.gb; [['Nama', o.nama, 'Jabatan', o.jabatan || '-'], [labelNip(o.nrp), o.nrp || '-', 'Regu', o.regu || '-']].forEach(function (q) { var r = [isi(q[0], { z: 10 }), isi(': ' + q[1], { b: 1, z: 10 })]; for (var k = 2; k < 16; k++) r.push(null); r.push(isi(q[2], { z: 10 }), null, null, isi(': ' + q[3], { b: 1, z: 10 })); br.push(r); }); br.push([]);
      var j = [isi('BULAN', kp)]; for (var n = 1; n <= 31; n++) j.push(isi(n, kp)); br.push(j.concat(KA.map(function (t) { return isi(t, kp); }))); var yb = br.length;
      h.b.forEach(function (b) { var r = [isi(periode(b.p).split(' ')[0], { b: 1, garis: 1, z: 10 })]; for (var n = 1; n <= 31; n++) { var k = n > b.j.length ? '-' : b.h.hari[n - 1]; if (b.st === 'x' ? k !== 'm' && k !== 'l' && k !== '-' : b.st && k === 'nanti') k = ''; r.push(k === '-' ? isi('', { garis: 1, bg: 'CBD5E1' }) : k === 'z' ? isi(b.iz[n], { al: 'center', garis: 1, z: 10, b: 1, c: '075985', bg: 'E0F2FE' }) : W[k] ? isi(W[k][0], W[k][1]) : isi('', { garis: 1 })); } br.push(r.concat(ang({ isi: b.h.isi, kerja: b.h.kerja, lewat: b.h.lewat, C: b.n.C, S: b.n.S, D: b.n.D, persen: b.h.persen }, !!b.st))); });
      var jm = [isi('JUMLAH SETAHUN', { b: 1, garis: 1, z: 10, al: 'right', bg: 'EEF2FF' })]; for (n = 1; n <= 31; n++) jm.push(isi('', { garis: 1, bg: 'EEF2FF' })); br.push(jm.concat(ang(h.t))); gb.push([br.length, 1, br.length, 32]); br.push([isi('C = cuti, S = sakit, D = dinas luar (tidak dihitung sebagai hari yang harus diisi), x = akhir pekan atau libur.', { z: 9 })]);
      [[p.SKP_TTD_ATAS, 0], [p.SKP_TTD_JABATAN, 1], ['', 0], ['', 0], ['', 0], [p.SKP_TTD_NAMA || '(........................................)', 1], ['NIP. ' + (p.SKP_TTD_NIP || '...................................'), 0]].forEach(function (t) { var r = []; for (var n = 1; n < 28; n++) r.push(null); r.push(isi(t[0] || '', { al: 'center', z: 10, b: t[1] })); br.push(r); gb.push([br.length, 28, br.length, K]); });
      var lb = [14]; for (n = 0; n < 31; n++) lb.push(3.8); return { nama: o.nama, sel: br, gabung: gb, lebar: lb.concat([8, 8, 8, 7, 7, 8, 7]), tinggi: (function () { var t = {}; t[yb] = 30; return t; })(), beku: [yb, 1], ulang: [yb, yb], kertas: f4 }; }));
  }
};
