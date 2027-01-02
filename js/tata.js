/* tata.js — Live Preview seperti Microsoft Word (v3.28). Dimuat saat Live Preview dibuka, atau saat PDF yang memakai tambahan ini dibuat.
   Tata  : ukuran kertas, tulisan, tabel, dan garis. Satu hitungan untuk layar, PDF, JPG, dan Word, jadi hasilnya sama.
   Tulis : mengetik di kertas.   Urung : urungkan dan ulangi.   Pita : lima menu yang menempel di atas kertas.
   Laporan tanpa tambahan tetap memakai Susun (pdf.js) apa adanya: kop dan foto saja.

   Susunan laporan: {k: ukuran kertas, a: 'D' mendatar, t: tepi, j: jarak foto, no: nomor halaman, b: [isi]}
   Isi: {i: id, j: jenis, d: foto sesudahnya ('' = paling akhir), n: urutan foto itu bila fotonya sudah tidak ada, ak: 1 = tepat sesudah foto d}
     J judul, S subjudul, P paragraf: {f: huruf, z: ukuran, r: rata, s: jarak baris, x: [[teks, 'biu', '#warna']]}
     T tabel: {f, z, k: baris pertama jadi kepala, c: [[sel]]}   G garis: {t: tebal, w: warna}   H halaman baru */
var Tata = (function () {
  'use strict';
  var KERTAS = { A4: [595.28, 841.89, 'A4', '21 × 29,7 cm'], F4: [609.45, 935.43, 'F4 / Folio', '21,5 × 33 cm'], LT: [612, 792, 'Letter', '21,6 × 27,9 cm'] }, TEPI = { S: 22, N: 36, L: 64 }, WARNA = '#141c27',
    HURUF = { A: ['Arial', 'Arial,Helvetica,sans-serif'], T: ['Times New Roman', '"Times New Roman",Times,serif'], C: ['Courier New', '"Courier New",Courier,monospace'] },
    NAMA = { J: 'Judul', S: 'Subjudul', P: 'Paragraf', T: 'Tabel', G: 'Garis', H: 'Halaman baru' }, GAYA = { J: { z: 14, r: 'C', b: 1 }, S: { z: 12, r: 'L', b: 1 }, P: { z: 11, r: 'L', b: 0 } },
    UKURAN = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36], SPASI = [100, 115, 150, 200], MAKS = { BLOK: 60, HURUF: 4000, SEL: 300, BARIS: 60, KOLOM: 8 };
  /* Lebar huruf PDF per 1000, dua angka basis 36 per huruf mulai dari spasi. Tidak diukur browser: huruf tiap HP berbeda, padahal pergantian barisnya harus sama dengan PDF. */
  var LB = {
    A: '7q7q9vfgfgopij5b9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg7q7qg8g8g8fgs7ijijk2k2ijgzlmk27qdwijfgn5k2lmijlmk2ijgzk2ijq8ijijgz7q7q7qd1fg99fgfgdwfgfg7qfgfg6666dw66n5fgfgfgfg99dw7qfgdwk2dwdwdw9a789ag8',
    Ab: '7q99d6fgfgopk26m9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg9999g8g8g8gzr3k2k2k2k2ijgzlmk27qfgk2gzn5k2lmijlmk2ijgzk2ijq8ijijgz997q99g8fg99fggzfggzfg99gzgz7q7qfg7qopgzgzgzgzatfg99gzfglmfgfgdwat7satg8',
    T: '6y99bcdwdwn5lm509999dwfo6y996y7qdwdwdwdwdwdwdwdwdwdw7q7qfofofoccplk2ijijk2gzfgk2k299atk2gzopk2k2fgk2ijfggzk2k2q8k2k2gz997q99d1dw99ccdwccdwcc99dwdw7q7qdw7qlmdwdwdwdw99at7qdwdwk2dwdwccdc5kdcf1',
    Tb: '6y99ffdwdwrsn57q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwpuk2ijk2k2ijgzlmlmatdwlmijq8k2lmgzlmk2fgijk2k2rsk2k2ij997q99g5dw99dwfgccfgcc99dwfg7q99fg7qn5fgdwfgfgccat99fgdwk2dwdwccay64ayeg',
    Ti: '6y99bodwdwn5lm5y9999dwir6y996y7qdwdwdwdwdwdwdwdwdwdw9999iririrdwpkgzgzijk2gzgzk2k299ccijfgn5ijk2gzk2gzdwfgk2gzn5gzfgfgat7qatbqdw99dwdwccdwcc7qdwdw7q7qcc7qk2dwdwdwdwatat7qdwccijccccatb47nb4f1',
    Tbi: '6yatffdwdwn5lm7q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwn4ijijijk2ijijk2lmatdwijgzopk2k2gzk2ijfggzk2ijopijgzgz997q99fudw99dwdwccdwcc99dwfg7q7qdw7qlmfgdwdwdwatat7qfgccijdwccat9o649ofu' },
    KHUSUS = { '\u2013': [556, 500], '\u2014': [1000, 1000], '\u2022': [350, 350], '\u2026': [1000, 1000], '\u20ac': [556, 500], '°': [400, 400], '½': [834, 750], '×': [584, 564], '²': [333, 300] }, tabel = {};
  function lebar(t, f, g, z) {
    if (f === 'C') return t.length * .6 * z; var k = f + (/b/.test(g) ? 'b' : '') + (f === 'T' && /i/.test(g) ? 'i' : ''), a = tabel[k] || (tabel[k] = LB[k].match(/../g).map(function (x) { return parseInt(x, 36); })), n = 0, i, h, c;
    for (i = 0; i < t.length; i++) { h = t.charAt(i); c = t.charCodeAt(i); if (c > 126) { if (KHUSUS[h]) { n += KHUSUS[h][f === 'T' ? 1 : 0]; continue; } c = h.normalize ? h.normalize('NFD').charCodeAt(0) : 97; } n += a[c - 32] || 556; } return n * z / 1000;
  }
  function idBaru() { return uid('t').slice(0, 13); }
  function pilih(v, a, d) { return a.indexOf(v) > -1 ? v : d; }
  function warna(w) { return /^#[0-9a-f]{6}$/i.test(w || '') && w.toLowerCase() !== WARNA ? w.toLowerCase() : ''; }
  function teks(t) { return Pdf.aman(String(t == null ? '' : t).replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n')); }

  /* ---------------------------------------------------------- bentuk baku. Yang tidak dikenal dibuang: isinya bisa ditulis anggota lain. */
  function rapiIsi(x) {
    var sisa = MAKS.HURUF, o = []; (Array.isArray(x) ? x : []).forEach(function (r) { if (!Array.isArray(r)) return; var t = teks(r[0]).slice(0, sisa), g = ['b', 'i', 'u'].filter(function (k) { return String(r[1] || '').indexOf(k) > -1; }).join(''), w = warna(r[2]), z = o[o.length - 1]; sisa -= t.length; if (!t) return; if (z && (z[1] || '') === g && (z[2] || '') === w) z[0] += t; else o.push(w ? [t, g, w] : g ? [t, g] : [t]); }); return o;
  }
  function rapiBlok(b) {
    if (!b || !NAMA[b.j]) return null; var o = { i: String(b.i || '').replace(/[^\w-]/g, '').slice(0, 24) || idBaru(), j: b.j, d: /^[\w-]{1,60}$/.test(b.d || '') ? b.d : '', n: Math.max(0, Math.min(999, Math.round(Number(b.n) || 0))) }, g = GAYA[b.j]; if (b.ak && o.d) o.ak = 1;
    if (g || b.j === 'T') { o.f = HURUF[b.f] ? b.f : 'A'; o.z = Math.max(6, Math.min(48, Math.round(Number(b.z) * 2) / 2 || (g ? g.z : 10))); }
    if (g) { o.r = pilih(b.r, ['L', 'C', 'R'], g.r); o.s = pilih(Number(b.s), SPASI, 115); o.x = rapiIsi(b.x); }
    if (b.j === 'T') { o.k = b.k ? 1 : 0; var c = (Array.isArray(b.c) ? b.c : []).filter(Array.isArray).slice(0, MAKS.BARIS), n = Math.min(MAKS.KOLOM, c.reduce(function (m, r) { return Math.max(m, r.length); }, 0)); if (!c.length || !n) return null; o.c = c.map(function (r) { r = r.slice(0, n).map(function (v) { return teks(v).slice(0, MAKS.SEL); }); while (r.length < n) r.push(''); return r; }); }
    if (b.j === 'G') { o.t = pilih(Number(b.t), [.75, 1.5, 3], 1.5); var w = warna(b.w); if (w) o.w = w; } return o;
  }
  /** Susunan dalam bentuk baku, atau null bila sama dengan bawaan. */
  function rapi(t) {
    if (!t || typeof t !== 'object') return null; var o = {}; if (KERTAS[t.k] && t.k !== 'A4') o.k = t.k; if (t.a === 'D') o.a = 'D'; if (t.t === 'S' || t.t === 'L') o.t = t.t; if (t.j === 'G') o.j = 'G'; if (t.no) o.no = 1;
    o.b = (Array.isArray(t.b) ? t.b : []).slice(0, MAKS.BLOK).map(rapiBlok).filter(Boolean); return o.b.length || Object.keys(o).length > 1 ? o : null;
  }
  /** Ukuran kertas dan tepinya. Tanpa pengaturan = Susun biasa. */
  function susun(t) {
    if (!t || !(t.k || t.a || t.t || t.j || t.no)) return Susun; var u = KERTAS[t.k] || KERTAS.A4, m = TEPI[t.t] || TEPI.N, S = Object.create(Susun); S.W = u[t.a === 'D' ? 1 : 0]; S.H = u[t.a === 'D' ? 0 : 1]; S.M = m; S.G = t.j === 'G' ? 18 : Susun.G; S.GARIS = { y: m + 23, t: Susun.GARIS.t }; S.no = t.no ? 1 : 0; S.X = S.no ? Math.max(0, 32 - m) : 0; return S;
  }

  /* ---------------------------------------------------------- tulisan menjadi baris */
  /** x: [[teks, gaya, warna]] selebar w -> [{l: lebar, s: [{t, g, w, x, l}]}]. Kata yang lebih panjang dari w dipotong per huruf. */
  function bungkus(x, f, z, w) {
    var out = [], kini = [], lb = 0, kata = [], lk = 0, spasi = [], ls = 0, jml = function (a) { return a.reduce(function (n, p) { return n + p.l; }, 0); };
    var tutup = function () { var s = []; kini.forEach(function (p) { var q = s[s.length - 1]; if (q && q.g === p.g && q.w === p.w) { q.t += p.t; q.l += p.l; } else s.push({ t: p.t, g: p.g, w: p.w, l: p.l }); }); var n = 0; s.forEach(function (q) { q.x = n; n += q.l; }); out.push({ l: n, s: s }); kini = []; lb = 0; spasi = []; ls = 0; };
    var pasang = function () {
      if (!kata.length) return; if (kini.length && lb + ls + lk > w + .01) tutup(); else if (spasi.length) { kini = kini.concat(spasi); lb += ls; } spasi = []; ls = 0;
      if (lb + lk > w + .01) kata.forEach(function (p) { p.t.split('').forEach(function (h) { var l = lebar(h, f, p.g, z); if (lb + l > w + .01 && kini.length) tutup(); kini.push({ t: h, g: p.g, w: p.w, l: l }); lb += l; }); }); else { kini = kini.concat(kata); lb += lk; } kata = []; lk = 0;
    };
    (x || []).forEach(function (r) { var g = r[1] || '', c = r[2] || ''; (r[0].match(/\n| +|[^ \n]+/g) || []).forEach(function (t) { if (t === '\n') { pasang(); tutup(); return; } var p = { t: t, g: g, w: c, l: lebar(t, f, g, z) }; if (t.charAt(0) === ' ') { pasang(); spasi.push(p); ls = jml(spasi); } else { kata.push(p); lk = jml(kata); } }); });
    pasang(); tutup(); return out;
  }
  function tinggiBaris(z, s) { return z * 1.15 * s / 100; }
  /** Coretan satu baris: tulisan dan garis bawahnya. y = tepi atas baris, x0..x0+w = tempatnya. */
  function coretBaris(l, f, z, lh, x0, w, r, y) {
    var x = x0 + (r === 'C' ? (w - l.l) / 2 : r === 'R' ? w - l.l : 0), ys = y + (lh - z * 1.15) / 2 + z * .93, o = []; l.s.forEach(function (q) { o.push({ t: q.t, x: x + q.x, y: ys, f: f, g: q.g, z: z, w: q.w || WARNA, l: q.l }); if (/u/.test(q.g)) o.push({ k: 1, x: x + q.x, y: ys + z * .1, w: q.l, h: z * .06, c: q.w || WARNA }); }); return o;
  }
  /** Lebar kolom menurut isinya; kolom nomor selalu sempit. */
  function kolom(b, L) { var n = b.c[0].map(function (v, i) { if (/^no\.?$/i.test(v.trim())) return .55; return Math.min(4, Math.max(1.2, b.c.reduce(function (m, r) { return Math.max(m, Math.min(60, r[i].length)); }, 0) / 9)); }), j = n.reduce(function (a, x) { return a + x; }, 0); return n.map(function (x) { return x / j * L; }); }
  /** Isi menjadi ruas setinggi f: satu baris tulisan, satu baris tabel, atau satu garis. Ruas boleh terbagi ke halaman berikutnya. p = coretannya, y dari tepi atas ruas. */
  function ruas(b, S, rapat) {
    var L = S.W - S.M * 2, x0 = S.M, g = rapat ? 5 : 8;
    if (GAYA[b.j]) { var lh = tinggiBaris(b.z, b.s); return bungkus(b.x, b.f, b.z, L).map(function (l, i) { return { f: lh, g: i ? 0 : g, b: b, p: coretBaris(l, b.f, b.z, lh, x0, L, b.r, 0) }; }); }
    if (b.j === 'T') {
      var W = kolom(b, L), t = tinggiBaris(b.z, 110), G = .6; return b.c.map(function (r, i) {
        var kep = b.k && !i, sel = r.map(function (v, k) { return bungkus([[v, kep ? 'b' : '']], b.f, b.z, W[k] - 9); }), h = Math.max.apply(0, sel.map(function (a) { return a.length; })) * t + 6, x = x0, p = kep ? [{ k: 1, x: x0, y: 0, w: L, h: h, c: '#e8eefb' }] : [];
        sel.forEach(function (a, k) { a.forEach(function (l, j) { p = p.concat(coretBaris(l, b.f, b.z, t, x + 4.5, W[k] - 9, /^no\.?$/i.test(b.c[0][k].trim()) ? 'C' : 'L', 3 + j * t)); }); p.push({ k: 1, x: x - G / 2, y: -G / 2, w: G, h: h + G, c: '#333333' }); x += W[k]; });
        p.push({ k: 1, x: x - G / 2, y: -G / 2, w: G, h: h + G, c: '#333333' }, { k: 1, x: x0 - G / 2, y: -G / 2, w: L + G, h: G, c: '#333333' }, { k: 1, x: x0 - G / 2, y: h - G / 2, w: L + G, h: G, c: '#333333' }); return { f: h, g: i ? 0 : g, b: b, p: p };
      });
    }
    if (b.j === 'G') return [{ f: b.t, g: 10, b: b, p: [{ k: 1, x: x0, y: 0, w: L, h: b.t, c: b.w || '#000000' }] }]; return [{ f: 0, putus: true, nol: true, b: b, p: [] }];
  }
  /** Tempat tiap isi di antara foto yang dicetak. semua: foto laporan berurutan; ak: foto yang dicetak. */
  function sisip(t, semua, ak, S) {
    var id = semua.map(function (f) { return f.id; }), no = {}, n = id.length, akhir = null; ak.forEach(function (f, i) { no[f.id] = i; });
    return t.b.map(function (b) {
      var p = b.d ? id.indexOf(b.d) : n, d = b.ak ? 0 : ak.length, i; if (p < 0) p = Math.min(b.n, n); if (b.ak) { for (i = Math.min(p, n - 1); i >= 0; i--) if (no[id[i]] !== undefined) { d = no[id[i]] + 1; break; } } else for (i = p; i < n; i++) if (no[id[i]] !== undefined) { d = no[id[i]]; break; }
      var kunci = d + (b.ak ? 'a' : ''), rpt = akhir && akhir[0] === kunci && GAYA[akhir[1]] && GAYA[b.j]; akhir = [kunci, b.j]; return { d: d, ak: b.ak, u: ruas(b, S, rpt) };
    });
  }
  /** Semua coretan di satu halaman, letaknya dari tepi kiri atas kertas. Dipakai PDF dan JPG. */
  function coret(isi, S, n, jml) {
    var o = []; isi.forEach(function (k) { if (k.u) k.u.p.forEach(function (c) { o.push(Object.assign({}, c, { y: c.y + k.y })); }); }); return S.no ? o.concat(nomor(S, n, jml)) : o;
  }
  function nomor(S, n, jml) { var t = 'Halaman ' + (n + 1) + ' dari ' + jml, l = lebar(t, 'A', '', 9); return [{ t: t, x: (S.W - l) / 2, y: S.H - Math.max(15, S.M / 2 - 3), f: 'A', g: '', z: 9, w: WARNA, l: l }]; }

  /* ---------------------------------------------------------- ke layar, PDF, dan kanvas */
  function svg(c) {
    if (c.k) return '<rect x="' + c.x.toFixed(2) + '" y="' + c.y.toFixed(2) + '" width="' + c.w.toFixed(2) + '" height="' + c.h.toFixed(2) + '" fill="' + c.c + '"/>';
    return '<text x="' + c.x.toFixed(2) + '" y="' + c.y.toFixed(2) + '" font-family="' + esc(HURUF[c.f][1]) + '" font-size="' + c.z + '"' + (/b/.test(c.g) ? ' font-weight="700"' : '') + (/i/.test(c.g) ? ' font-style="italic"' : '') + ' fill="' + c.w + '" textLength="' + c.l.toFixed(2) + '" lengthAdjust="spacingAndGlyphs">' + esc(c.t) + '</text>';
  }
  function hurufPdf(d, t) {
    var L = PDFLib, F = L.StandardFonts, N = { A: 'Helvetica', Ab: 'HelveticaBold', Ai: 'HelveticaOblique', Abi: 'HelveticaBoldOblique', T: 'TimesRoman', Tb: 'TimesRomanBold', Ti: 'TimesRomanItalic', Tbi: 'TimesRomanBoldItalic', C: 'Courier', Cb: 'CourierBold', Ci: 'CourierOblique', Cbi: 'CourierBoldOblique' }, pakai = { A: 1 }, jadi = {}, kunci = function (f, g) { return f + (/b/.test(g) ? 'b' : '') + (/i/.test(g) ? 'i' : ''); };
    t.b.forEach(function (b) { (b.x || []).forEach(function (r) { pakai[kunci(b.f, r[1] || '')] = 1; }); if (b.c) { pakai[b.f] = 1; if (b.k) pakai[b.f + 'b'] = 1; } });
    return Promise.all(Object.keys(pakai).map(function (k) { return d.doc.embedFont(F[N[k]]).then(function (f) { jadi[k] = f; }); })).then(function () {
      var rgb = function (h) { var n = parseInt(h.slice(1), 16); return L.rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
      return function (c) { if (c.k) d.hal.drawRectangle({ x: c.x, y: d.H - c.y - c.h, width: c.w, height: c.h, color: rgb(c.c) }); else d.hal.drawText(c.t, { x: c.x, y: d.H - c.y, size: c.z, font: jadi[kunci(c.f, c.g)], color: rgb(c.w) }); };
    });
  }
  function kanvas(x, c) {
    if (c.k) { x.fillStyle = c.c; x.fillRect(c.x, c.y, c.w, c.h); return; } x.save(); x.fillStyle = c.w; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = (/i/.test(c.g) ? 'italic ' : '') + (/b/.test(c.g) ? 'bold ' : '') + c.z + 'px ' + HURUF[c.f][1]; var m = x.measureText(c.t).width || 1; x.translate(c.x, c.y); x.scale(c.l / m, 1); x.fillText(c.t, 0, 0); x.restore();
  }
  function polos(b) { return b.x ? b.x.map(function (r) { return r[0]; }).join('') : b.c ? b.c.map(function (r) { return r.join(', '); }).join('; ') : ''; }

  /* ---------------------------------------------------------- di kertas */
  /** Isi tambahan satu halaman untuk Live Preview. Satu isi = satu kotak yang bisa diketuk. */
  function html(c, isi, S, n, jml) {
    var o = [], h = '', ps = function (v, t) { return (v / t * 100).toFixed(4) + '%'; }; isi.forEach(function (k) { if (!k.u) return; var z = o[o.length - 1]; if (z && z.b === k.u.b) { z.p = z.p.concat(geser(k)); z.h = k.y + k.h - z.y; } else o.push({ b: k.u.b, y: k.y, h: k.h, p: geser(k) }); });
    o.forEach(function (k) {
      var b = k.b, L = S.W - S.M * 2, t = polos(b), ksg = GAYA[b.j] && !t.trim(), lbl = NAMA[b.j] + (t.trim() ? ': ' + t.trim().slice(0, 120) : ''); if (!c.hak && (b.j === 'H' || ksg)) return; if (b.j === 'H') { h += '<div class="tt tt-H' + (c.pb === b.i ? ' aktif' : '') + '" role="button" tabindex="0" data-b="' + b.i + '" aria-label="Halaman baru" style="left:' + ps(S.M, S.W) + ';width:' + ps(L, S.W) + ';top:' + ps(k.y - Math.min(S.M, 20), S.H) + '"><span>' + Pita.ik('baru') + 'Halaman baru</span></div>'; return; }
      h += '<div class="tt tt-' + b.j + (c.pb === b.i ? ' aktif' : '') + (ksg ? ' kosong-t' : '') + (c.ed && c.ed.id === b.i ? ' tulis' : '') + '" data-b="' + b.i + '"' + (c.hak ? ' role="button" tabindex="0"' : ' role="group"') + ' aria-label="' + esc(lbl) + '" style="left:' + ps(S.M, S.W) + ';top:' + ps(k.y, S.H) + ';width:' + ps(L, S.W) + ';height:' + ps(Math.max(k.h, .5), S.H) + '"><svg viewBox="' + S.M + ' ' + k.y.toFixed(3) + ' ' + L + ' ' + Math.max(k.h, .5).toFixed(3) + '" preserveAspectRatio="none" aria-hidden="true">' + k.p.map(svg).join('') + '</svg>' + (ksg && !(c.ed && c.ed.id === b.i) ? '<i>Ketuk untuk menulis ' + NAMA[b.j].toLowerCase() + '</i>' : '') + '</div>';
    });
    if (S.no) { var z = nomor(S, n, jml)[0]; h += '<svg class="tt-no" viewBox="0 ' + (S.H - 30) + ' ' + S.W + ' 30" style="height:' + ps(30, S.H) + '" role="img" aria-label="' + z.t + '">' + svg(z) + '</svg>'; } return h;
  }
  function geser(k) { return k.u.p.map(function (c) { return Object.assign({}, c, { y: c.y + k.y }); }); }
  /** Urutan di kertas: [{b: id isi} | {f: [foto sebaris]}]. */
  function alur(hal, ak) { var o = [], y = null; hal.forEach(function (isi, h) { isi.forEach(function (k) { var z = o[o.length - 1]; if (k.u) { if (!z || z.b !== k.u.b.i) o.push({ b: k.u.b.i }); y = null; } else if (z && z.f && y === h + '|' + k.y) z.f.push(ak[k.i].id); else { o.push({ f: [ak[k.i].id] }); y = h + '|' + k.y; } }); }); return o; }

  /* ---------------------------------------------------------- mengubah isi */
  function cari(c, id) { return c.tata.b.filter(function (b) { return b.i === id; })[0]; }
  function ubah(c) { c.tataU = 1; if (c.gab) c.gab.tata = c.tata; Halaman.pratinjau.ubah(c); }
  /** Letakkan isi di urutan ke-i. ikut: isi sebelumnya dipakai sebagai patokan (misalnya saat disisipkan tepat di bawahnya). */
  function taruh(c, b, i, ikut) {
    var a = c.alur, s = a[i - 1], n = a[i], p = ikut && s && s.b ? cari(c, s.b) : n && n.b ? cari(c, n.b) : null, d; delete b.ak; if (p) { b.d = p.d; b.n = p.n; if (p.ak) b.ak = 1; } else { d = n ? n.f[0] : ''; b.d = d; b.n = d ? c.foto.map(function (f) { return f.id; }).indexOf(d) : c.foto.length; }
    a.splice(i, 0, { b: b.i }); var m = {}; c.tata.b.forEach(function (x) { m[x.i] = x; }); m[b.i] = b; c.tata.b = a.filter(function (x) { return x.b && m[x.b]; }).map(function (x) { return m[x.b]; });
  }
  function letak(c, id) { for (var i = 0; i < c.alur.length; i++) if (c.alur[i].b === id) return i; return -1; }
  /** Isi baru: di bawah isi yang dipilih, di atas foto yang dipilih, atau di tempat yang wajar: judul dan tulisan di atas foto, sisanya di akhir. */
  function tambah(c, b) {
    if (c.tata.b.length >= MAKS.BLOK) { roti('Paling banyak ' + MAKS.BLOK + ' tambahan dalam satu laporan.', 'err'); return null; }
    b = rapiBlok(Object.assign({ i: idBaru() }, b)); var a = c.alur, i = c.pb ? letak(c, c.pb) + 1 : 0, ikut = !!i; if (!i && c.pilih) a.some(function (x, j) { if (x.f && x.f.indexOf(c.pilih) > -1) { i = j; return ikut = true; } });
    if (!ikut) { i = a.length; if (b.j === 'J') i = 0; else if (GAYA[b.j]) a.some(function (x, j) { if (x.f) { i = j; return true; } }); taruh(c, b, i, GAYA[b.j] && b.j !== 'J'); } else taruh(c, b, i, !!c.pb); c.pb = b.i; c.pilih = ''; Halaman.pratinjau.gerakkan(c, function () { ubah(c); }); tampak(c, b.i); return b;
  }
  function pindah(c, id, arah) {
    var a = c.alur, i = letak(c, id), b = cari(c, id), j = i + arah; if (i < 0 || !b || j < 0 || j >= a.length) return; a.splice(i, 1); taruh(c, b, j, arah > 0); Halaman.pratinjau.gerakkan(c, function () { Halaman.pratinjau.tetap(c, function () { ubah(c); }); });
  }
  function buang(c, id, diam) {
    var b = cari(c, id), lama = JSON.stringify(c.tata.b); if (!b) return; c.tata.b = c.tata.b.filter(function (x) { return x !== b; }); if (c.pb === id) c.pb = ''; Halaman.pratinjau.gerakkan(c, function () { ubah(c); }); if (!diam) roti(NAMA[b.j] + ' dihapus.', 'ok', { label: 'Urungkan', fn: function () { if (c.basi()) return; c.tata.b = JSON.parse(lama); ubah(c); } });
  }
  function tampak(c, id) { var e = $('#kertas .tt[data-b="' + id + '"]', c.el); if (!e) return; var r = e.getBoundingClientRect(), at = (c.wdT || 0) + 80, bw = innerHeight - (matchMedia('(min-width:1024px)').matches ? 40 : 190); if (r.top < at || r.bottom > bw) window.scrollBy({ top: r.top - Math.max(at, Math.min(innerHeight * .4, bw - r.height)), behavior: 'auto' }); }
  /** Deretan tombol di atas isi yang dipilih, sama tempatnya dengan pengaturan foto. */
  function bar(c) {
    var b = cari(c, c.pb), i = letak(c, c.pb); if (!b) return ''; var t = function (a, l, i2, x) { return '<button class="tbl-ik" data-a="' + a + '" aria-label="' + l + '" title="' + l + '"' + (x || '') + '>' + ik(i2) + '</button>'; };
    return '<div class="bar-foto bar-tt" role="group" aria-label="Pengaturan ' + NAMA[b.j].toLowerCase() + '"><b>' + NAMA[b.j] + '</b>' + (b.j === 'G' ? '<span class="tab datar" role="group" aria-label="Tebal garis">' + [[.75, 'Tipis'], [1.5, 'Sedang'], [3, 'Tebal']].map(function (x) { return '<button data-a="tt-tebal" data-n="' + x[0] + '" class="' + (b.t === x[0] ? 'aktif' : '') + '" aria-pressed="' + (b.t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</span>' : GAYA[b.j] || b.j === 'T' ? '<button class="btn kecil" data-a="tt-isi">' + ik('edit') + (b.j === 'T' ? 'Ubah isi' : 'Tulis') + '</button>' : '') + '<span class="bf-t">' + t('tt-naik', 'Pindah ke atas', 'arrow_up', i > 0 ? '' : ' disabled') + t('tt-turun', 'Pindah ke bawah', 'arrow_down', i < c.alur.length - 1 ? '' : ' disabled') + '<button class="tbl-ik" style="color:var(--tm)" data-a="tt-buang" aria-label="Hapus ' + NAMA[b.j].toLowerCase() + '" title="Hapus">' + ik('delete') + '</button>' + t('tt-lepas', 'Selesai', 'close') + '</span></div>';
  }
  return { KERTAS: KERTAS, HURUF: HURUF, NAMA: NAMA, GAYA: GAYA, UKURAN: UKURAN, SPASI: SPASI, MAKS: MAKS, WARNA: WARNA, rapi: rapi, susun: susun, sisip: sisip, coret: coret, hurufPdf: hurufPdf, kanvas: kanvas, html: html, alur: alur, lebar: lebar, kolom: kolom, tinggiBaris: tinggiBaris, cari: cari, ubah: ubah, tambah: tambah, pindah: pindah, buang: buang, tampak: tampak, bar: bar, polos: polos };
})();

/* ============================================================ URUNGKAN DAN ULANGI
   Keadaan kertas (isi tambahan, urutan, lebar, tanda cetak, dan keterangan foto) dicatat setiap kali berubah. Foto yang sudah dihapus permanen tidak kembali. */
var Urung = {
  MAKS: 60,
  potret: function (c) { return JSON.stringify([Tata.rapi(c.tata), c.ket ? 1 : 0, c.foto.map(function (f) { return [f.id, f.ukuran, f.aktif ? 1 : 0, f.ket || '', f.g]; }), c.gab && c.gab.pisah ? 1 : 0]); },
  /** Dipanggil setiap kertas digambar ulang. Selama mengetik tidak dicatat; seluruh ketikan menjadi satu langkah. */
  cek: function (c) { if (!c.hak || c.ed || c.ke) return; var k = this.potret(c), r = c.rw; if (!r) { c.rw = { a: [], b: [], k: k }; return; } if (k === r.k) return; r.a.push(r.k); if (r.a.length > this.MAKS) r.a.shift(); r.b = []; r.k = k; },
  gantiId: function (c, lama, baru) { var r = c.rw, g = function (s) { return s.split('"' + lama + '"').join('"' + baru + '"'); }; if (r) { r.a = r.a.map(g); r.b = r.b.map(g); r.k = g(r.k); } if (c.tata) c.tata.b.forEach(function (b) { if (b.d === lama) { b.d = baru; c.tataU = c.kotor = true; } }); },
  jalan: function (c, maju) {
    Tulis.tutup(c); Ket.tutup(c); var r = c.rw, dari = r && (maju ? r.b : r.a); if (!dari || !dari.length) return; (maju ? r.a : r.b).push(r.k); var k = dari.pop(), x = JSON.parse(k), no = {}, P = Halaman.pratinjau; r.k = k;
    x[2].forEach(function (f, i) { no[f[0]] = i; }); c.foto.forEach(function (f, i) { f._u = no[f.id] === undefined ? 1e4 + i : no[f.id]; var y = x[2][no[f.id]]; if (!y) return; f.ukuran = y[1]; f.aktif = !!y[2]; if (f.ket !== undefined && (f.ket || '') !== y[3] || y[3] && !f.ket) { f.ket = y[3]; Ket.catat(c, f); } if (c.gab && y[4]) f.g = y[4]; }); c.foto.sort(function (a, b) { return a._u - b._u; }); c.foto.forEach(function (f) { delete f._u; });
    if (!!x[1] !== !!c.ket) { c.ket = !!x[1]; if (c.gab) { c.gab.ket = c.ket; c.gab.ketS = 1; } else c.ketU = 1; } if (c.gab) c.gab.pisah = !!x[3]; if (!c.foto.some(function (f) { return f.id === c.pilih && f.aktif; })) c.pilih = '';
    c.tata = x[0] || { b: [] }; if (c.pb && !Tata.cari(c, c.pb)) c.pb = ''; P.gerakkan(c, function () { Tata.ubah(c); }); r.k = this.potret(c);
  }
};

/* ============================================================ MENULIS DI KERTAS
   Di layar lebar diketik langsung di tempatnya. Di HP diketik di kotak tepat di bawahnya, karena huruf kertas di HP terlalu kecil. */
var Tulis = {
  buka: function (c, id, e) {
    var b = Tata.cari(c, id), s = this; if (!b || !c.hak) return; if (b.j === 'T') return TabelTata.buka(c, b); if (!Tata.GAYA[b.j]) return; if (c.ed && c.ed.id === id) return; this.tutup(c); Ket.tutup(c); c.pb = id; c.pilih = ''; c.ed = { id: id, awal: JSON.stringify(b.x), dasar: Tata.GAYA[b.j].b }; if (c.wt !== 'huruf') Pita.buka(c, 'huruf', 1);
    var a = $('#atur-tulis', c.el), T = function (k, l, i) { return '<button type="button" class="wd-i" data-a="' + k[0] + '" data-v="' + k[1] + '" aria-label="' + l + '">' + Pita.ik(i) + '</button>'; }; if (!a) return;
    a.innerHTML = '<div class="tt-e" role="group" aria-label="Menulis ' + Tata.NAMA[b.j].toLowerCase() + '"><div class="tt-i" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Tulis ' + Tata.NAMA[b.j].toLowerCase() + '" spellcheck="false" autocapitalize="sentences"></div><div class="tt-m"><span class="tt-g">' + T(['tt-gaya', 'b'], 'Tebal', 'b') + T(['tt-gaya', 'i'], 'Miring', 'i') + T(['tt-gaya', 'u'], 'Garis bawah', 'u') + T(['tt-rata', 'L'], 'Rata kiri', 'kiri') + T(['tt-rata', 'C'], 'Rata tengah', 'tengah') + T(['tt-rata', 'R'], 'Rata kanan', 'kanan') + Pita.WARNA.slice(0, 5).map(function (w) { return '<button type="button" class="wd-i" data-a="tt-warna" data-v="' + w[0] + '" aria-label="Warna ' + w[1] + '"><i style="background:' + w[0] + '"></i></button>'; }).join('') + '</span><button type="button" class="btn kecil utama-b" data-a="tt-ok">Selesai</button></div></div>';
    var k = a.firstChild, t = k.firstChild; this.pasang(c, t, b); Halaman.pratinjau.gambar(c); t.focus({ preventScroll: true }); this.kursor(t, e); this.ingat(c, t);
    t.addEventListener('input', function () { s.ketik(c); }); t.addEventListener('beforeinput', function (ev) { if (/^insertParagraph$/.test(ev.inputType)) { ev.preventDefault(); document.execCommand('insertLineBreak'); } else if (/^format(?!Bold|Italic|Underline)/.test(ev.inputType)) ev.preventDefault(); });
    t.addEventListener('paste', function (ev) { ev.preventDefault(); var x = (ev.clipboardData || window.clipboardData).getData('text/plain'); if (x) document.execCommand('insertText', false, x.replace(/\r\n?/g, '\n').slice(0, Tata.MAKS.HURUF)); }); t.addEventListener('drop', function (ev) { ev.preventDefault(); });
    t.addEventListener('keydown', function (ev) { if (ev.isComposing) return; if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); s.tutup(c); } }); k.addEventListener('mousedown', function (ev) { if (!t.contains(ev.target)) ev.preventDefault(); });
    c.ed.pilih = function () { s.ingat(c, t); }; document.addEventListener('selectionchange', c.ed.pilih);
    k.addEventListener('focusout', function () { setTimeout(function () { var f = document.activeElement; if (c.ed && c.ed.id === id && k.isConnected && !k.contains(f) && !(f && f.closest('.wd'))) s.tutup(c); }, 200); }); this.tampak(c);
  },
  /** Isi kotak tulis: gaya tiap potongan ditulis bila berbeda dari gaya dasarnya. */
  pasang: function (c, t, b) { var d = Tata.GAYA[b.j].b; c.ed.dasar = d; t.innerHTML = b.x.map(function (r) { var g = r[1] || '', s = (/b/.test(g) ? 1 : 0) !== d ? 'font-weight:' + (d ? 400 : 700) + ';' : ''; if (/i/.test(g)) s += 'font-style:italic;'; if (r[2]) s += 'color:' + r[2] + ';'; var h = esc(r[0]).replace(/\n/g, '<br>'); if (s) h = '<span style="' + s + '">' + h + '</span>'; return /u/.test(g) ? '<u>' + h + '</u>' : h; }).join('') + (/\n$/.test(Tata.polos(b)) ? '<br>' : ''); this.gaya(c, t, b); },
  gaya: function (c, t, b) { t.style.fontFamily = Tata.HURUF[b.f][1]; t.style.fontWeight = c.ed.dasar ? 700 : 400; t.style.textAlign = { L: 'left', C: 'center', R: 'right' }[b.r]; },
  kursor: function (t, e) { var s = getSelection(), r = null; if (e && e.clientX) { if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(e.clientX, e.clientY); if (p && t.contains(p.offsetNode)) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); } } else if (document.caretRangeFromPoint) { r = document.caretRangeFromPoint(e.clientX, e.clientY); if (r && !t.contains(r.startContainer)) r = null; } } if (!r) { r = document.createRange(); r.selectNodeContents(t); r.collapse(false); } s.removeAllRanges(); s.addRange(r); },
  ingat: function (c, t) { var s = getSelection(); if (!c.ed || !s.rangeCount || !t.contains(s.anchorNode)) return; c.ed.r = s.getRangeAt(0).cloneRange(); Pita.segar(c); },
  /** Gaya tulisan di tempat kursor: {b, i, u, w}. */
  dari: function (n, t) { if (n.nodeType === 3) n = n.parentNode; if (!n || !t.contains(n)) n = t; var s = getComputedStyle(n), u = false, m = n, w = (s.color.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(function (v) { return ('0' + Number(v).toString(16)).slice(-2); }).join(''); while (m && m !== t) { if (m.nodeName === 'U' || /underline/.test(m.style && m.style.textDecoration || '')) { u = true; break; } m = m.parentNode; } return { b: Number(s.fontWeight) >= 600 || s.fontWeight === 'bold', i: s.fontStyle === 'italic', u: u, w: '#' + w }; },
  kini: function (c) {
    var t = c.ed && $('#atur-tulis .tt-i', c.el); if (t) { var q = function (k) { try { return document.queryCommandState(k); } catch (e) { return false; } }, s = getSelection(), g = this.dari(c.ed.r ? c.ed.r.startContainer : t, t); if (s.rangeCount && t.contains(s.anchorNode)) { g.b = q('bold'); g.i = q('italic'); g.u = q('underline'); } return g; }
    var b = c.pb && Tata.cari(c, c.pb), x = b && b.x || [], ada = function (k) { return x.length > 0 && x.every(function (r) { return !r[0].trim() || (r[1] || '').indexOf(k) > -1; }); }; return { b: ada('b'), i: ada('i'), u: ada('u'), w: b && b.w || x[0] && x[0][2] || Tata.WARNA };
  },
  baca: function (t) {
    var s = this, o = [], tambah = function (x, g) { if (!x) return; var z = o[o.length - 1]; if (z && z[1] === g[1] && z[2] === g[2]) z[0] += x; else o.push([x, g[1], g[2]]); }, akhir = function () { return o.length ? o[o.length - 1][0].slice(-1) : '\n'; }, br = false;
    (function jalan(n) { [].forEach.call(n.childNodes, function (k) { if (k.nodeType === 3) { var x = k.nodeValue.replace(/[\u200b\ufeff]/g, '').replace(/\u00a0/g, ' '), g = s.dari(k, t); if (x) { tambah(x, ['', (g.b ? 'b' : '') + (g.i ? 'i' : '') + (g.u ? 'u' : ''), g.w === Tata.WARNA ? '' : g.w]); br = false; } } else if (k.nodeName === 'BR') { tambah('\n', o[o.length - 1] || ['', '', '']); br = true; } else if (k.nodeType === 1) { if (/^(DIV|P|LI|H\d|TR|UL|OL)$/.test(k.nodeName) && o.length && akhir() !== '\n') tambah('\n', o[o.length - 1]); jalan(k); } }); })(t);
    if (br && akhir() === '\n') { var z = o[o.length - 1]; z[0] = z[0].slice(0, -1); } return Tata.rapi({ b: [{ j: 'P', i: 'x', x: o }] }).b[0].x;
  },
  ketik: function (c) { var b = c.ed && Tata.cari(c, c.ed.id), t = $('#atur-tulis .tt-i', c.el); if (!b || !t) return; b.x = this.baca(t); if (Tata.polos(b).length >= Tata.MAKS.HURUF && !c.ed.penuh) { c.ed.penuh = 1; roti('Satu tulisan paling banyak ' + Tata.MAKS.HURUF + ' huruf. Tambahkan paragraf baru untuk sambungannya.', 'err'); } c.ed.ubah = 1; c.tataU = 1; c.kotor = true; if (c.gab) c.gab.tata = c.tata; Halaman.pratinjau.gambar(c); if (c.gab) Halaman.pratinjau.kirimAtur(c); else Ket.nanti(c); Pita.segar(c); this.ingat(c, t); },
  /** Tebal, miring, garis bawah, atau warna: untuk tulisan yang diblok, atau seluruh kotak bila tidak sedang menulis. */
  perintah: function (c, k, w) {
    var t = c.ed && $('#atur-tulis .tt-i', c.el), b = c.pb && Tata.cari(c, c.pb); if (!b) return;
    if (t) { t.focus({ preventScroll: true }); if (c.ed.r) { var s = getSelection(); s.removeAllRanges(); s.addRange(c.ed.r); } try { document.execCommand('styleWithCSS', false, false); } catch (e) { } document.execCommand({ b: 'bold', i: 'italic', u: 'underline', w: 'foreColor' }[k], false, w || null); return this.ketik(c); }
    if (k === 'w') { if (b.j === 'G') b.w = w; else if (b.x) b.x = b.x.map(function (r) { return [r[0], r[1] || '', w]; }); } else if (b.x) { var ada = this.kini(c)[k]; b.x = b.x.map(function (r) { var g = (r[1] || '').replace(k, ''); return [r[0], ada ? g : g + k, r[2] || '']; }); } c.tata = Tata.rapi(c.tata) || { b: [] }; Tata.ubah(c);
  },
  /** Huruf, ukuran, rata, jarak baris, atau gaya seluruh kotak. */
  atur: function (c, o) {
    var b = c.pb && Tata.cari(c, c.pb), t = c.ed && $('#atur-tulis .tt-i', c.el); if (!b) return; if (t) b.x = this.baca(t); if (o.j && b.x) { if (o.j === b.j) return; var g = Tata.GAYA[o.j]; o = { j: o.j, z: g.z, r: g.r, x: b.x.map(function (r) { return [r[0], (g.b ? 'b' : '') + (r[1] || '').replace('b', ''), r[2] || '']; }) }; }
    Object.assign(b, o); if (t) { if (o.j) { this.pasang(c, t, b); this.kursor(t); } else this.gaya(c, t, b); } Halaman.pratinjau.tetap(c, function () { Tata.ubah(c); }); if (t && document.activeElement !== t) { t.focus({ preventScroll: true }); if (c.ed.r && t.contains(c.ed.r.startContainer)) { var s = getSelection(); s.removeAllRanges(); s.addRange(c.ed.r); } }
  },
  tutup: function (c) {
    var k = c.ed, a = $('#atur-tulis', c.el), t = a && $('.tt-i', a), b = k && Tata.cari(c, k.id); if (!k) return; var mentah = t ? t.textContent : ''; if (b && t) { b.x = this.baca(t); var z = b.x[b.x.length - 1]; while (z && !z[0].replace(/\s+$/, '')) { b.x.pop(); z = b.x[b.x.length - 1]; } if (z) z[0] = z[0].replace(/\s+$/, ''); } document.removeEventListener('selectionchange', k.pilih); c.ed = null; if (a) a.innerHTML = ''; if (!b) return;
    if (!Tata.polos(b).trim()) { c.tata.b = c.tata.b.filter(function (x) { return x !== b; }); c.pb = ''; } if (JSON.stringify(b.x) !== k.awal || k.ubah) { if (/[^\n\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u200b-\u200f\ufe0f\t]/.test(mentah)) roti('Emoji dan simbol khusus dihapus karena tidak bisa dicetak di PDF.'); Tata.ubah(c); } else if (!c.basi()) Halaman.pratinjau.gambar(c);
  },
  tempel: function (c) {
    var k = $('#atur-tulis .tt-e', c.el), s = c.ed && $('#kertas .tt.tulis', c.el), b = c.ed && Tata.cari(c, c.ed.id); if (!k || !s || !b) return; var t = k.firstChild, l = k.parentNode.parentNode.getBoundingClientRect(), r = s.getBoundingClientRect(), w = $('#kertas', c.el).getBoundingClientRect(), pt = $('#kertas .kertas', c.el).getBoundingClientRect().width / c.S.W, z = pt * b.z, lgs = matchMedia('(pointer:fine)').matches && z >= 10.5 && r.left >= w.left - 1 && r.right <= w.right + 1, lb = lgs ? r.width : Math.min(460, l.width), x = Math.max(0, Math.min((r.left + r.right) / 2 - l.left - lb / 2, l.width - lb));
    c.ed.lgs = lgs; k.classList.toggle('langsung', lgs); s.classList.toggle('hilang', lgs); k.style.width = lb + 'px'; k.style.left = (lgs ? r.left - l.left : x) + 'px'; k.style.top = (lgs ? r.top - l.top : r.bottom - l.top + 10) + 'px'; t.style.fontSize = lgs ? z + 'px' : ''; t.style.lineHeight = lgs ? pt * Tata.tinggiBaris(b.z, b.s) + 'px' : ''; t.style.minHeight = lgs ? r.height + 'px' : '';
  },
  tampak: function (c) { var k = $('#atur-tulis .tt-e', c.el); if (!k) return; var r = k.getBoundingClientRect(), v = window.visualViewport, tb = (v ? v.height : innerHeight) - (matchMedia('(min-width:1024px)').matches ? 20 : 96), at = (c.wdT || 0) + 70; if (r.bottom > tb) window.scrollBy(0, Math.min(r.bottom - tb, r.top - at)); else if (r.top < at) window.scrollBy(0, r.top - at); }
};

/* ============================================================ ISI TABEL */
var TabelTata = {
  buka: function (c, b) {
    var baru = !b, m = baru ? [['No', 'Uraian', 'Keterangan'], ['1', '', ''], ['2', '', '']] : b.c.map(function (r) { return r.slice(); }), kep = baru || !!b.k, X = Tata.MAKS, l;
    var baca = function () { $$('[data-sel]', l.badan).forEach(function (i) { var p = i.dataset.sel.split(','); m[p[0]][p[1]] = i.value; }); kep = $('#tb-k', l.badan).getAttribute('aria-checked') === 'true'; };
    var isi = function () { var n = m[0].length; return '<p class="ket">Geser ke samping bila kolomnya banyak. Lebar kolom menyesuaikan isinya.</p><div class="tb-w"><table class="tb-t"><thead><tr>' + m[0].map(function (_, i) { return '<th>' + (n > 1 ? '<button type="button" class="tbl-ik" data-hk="' + i + '" aria-label="Hapus kolom ' + (i + 1) + '">' + ik('close') + '</button>' : '') + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + m.map(function (r, y) { return '<tr' + (kep && !y ? ' class="tb-kp"' : '') + '>' + r.map(function (v, x) { return '<td><textarea rows="1" maxlength="' + X.SEL + '" data-sel="' + y + ',' + x + '" aria-label="Baris ' + (y + 1) + ' kolom ' + (x + 1) + '">' + esc(v) + '</textarea></td>'; }).join('') + '<td>' + (m.length > 1 ? '<button type="button" class="tbl-ik" data-hb="' + y + '" aria-label="Hapus baris ' + (y + 1) + '">' + ik('delete') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="baris lipat" style="gap:8px;margin-top:10px"><button type="button" class="btn garis kecil" data-tb="b"' + (m.length >= X.BARIS ? ' disabled' : '') + '>' + ik('add') + 'Baris</button><button type="button" class="btn garis kecil" data-tb="k"' + (n >= X.KOLOM ? ' disabled' : '') + '>' + ik('add') + 'Kolom</button></div><div class="baris antara" style="margin-top:14px"><span id="l-tbk">Baris pertama jadi judul kolom</span><button type="button" class="saklar" id="tb-k" role="switch" aria-checked="' + kep + '" aria-labelledby="l-tbk"></button></div>'; };
    var tinggi = function () { $$('.tb-t textarea', l.badan).forEach(function (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }); }, ulang = function (y, x) { l.isi(isi()); tinggi(); var e = $('[data-sel="' + y + ',' + x + '"]', l.badan); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
    l = lembar({ judul: baru ? 'Sisipkan tabel' : 'Ubah isi tabel', lebar: true, kunci: true, isi: isi(), siap: function (x) { l = x; tinggi(); }, ketik: function (e) { if (e.target.dataset.sel) { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; } },
      klik: function (e) { var k = e.target.closest('[data-tb],[data-hk],[data-hb],#tb-k'); if (!k) return; baca(); if (k.id) { kep = !kep; k.setAttribute('aria-checked', kep); $('.tb-t tbody tr', l.badan).classList.toggle('tb-kp', kep); return; } if (k.dataset.tb === 'b') { var z = m[m.length - 1], no = /^\d+$/.test(z[0].trim()) ? String(Number(z[0]) + 1) : ''; m.push(m[0].map(function (_, i) { return i ? '' : no; })); return ulang(m.length - 1, no ? 1 : 0); } if (k.dataset.tb === 'k') { m.forEach(function (r) { r.push(''); }); return ulang(0, m[0].length - 1); } if (k.dataset.hk) m.forEach(function (r) { r.splice(Number(k.dataset.hk), 1); }); else m.splice(Number(k.dataset.hb), 1); ulang(0, 0); },
      tombol: [{ t: 'Batal' }, { t: baru ? 'Sisipkan' : 'Simpan', k: 'utama-b', fn: function () { baca(); var a = m; if (!a.some(function (r) { return r.some(function (v) { return v.trim(); }); })) { roti('Tabelnya masih kosong.', 'err'); return false; } if (baru) Tata.tambah(c, { j: 'T', z: 10, k: kep, c: a }); else { b.c = a; b.k = kep ? 1 : 0; c.tata = Tata.rapi(c.tata) || { b: [] }; Halaman.pratinjau.tetap(c, function () { Tata.ubah(c); }); } } }] });
  }
};

/* ============================================================ PITA MENU
   Berkas, Huruf, Sisipkan, Tata Letak, Tampilan. Menempel di atas saat kertas digulir, jadi Unduh selalu terjangkau.
   Semua tombolnya memakai data-a, dikerjakan oleh Halaman.pratinjau.aksi. Yang butuh server v3.28 tidak tampil bila servernya masih lama. */
var Pita = {
  WARNA: [['#141c27', 'hitam'], ['#dc2626', 'merah'], ['#0a00b4', 'biru'], ['#1f7a12', 'hijau'], ['#b36b00', 'cokelat'], ['#6b21a8', 'ungu'], ['#0e7490', 'biru laut'], ['#626b80', 'abu-abu']],
  IKON: { b: '<path d="M7.5 5h5.2a3.4 3.4 0 010 6.8H7.5zM7.5 11.8h6a3.6 3.6 0 010 7.2h-6z" stroke-width="2.6"/>', i: '<path d="M10.5 5H18M6 19h7.5M14.5 5l-5 14"/>', u: '<path d="M7 4.5v6.8a5 5 0 0010 0V4.5M5.5 20h13"/>', kiri: '<path d="M4 6h16M4 12h10M4 18h13"/>', tengah: '<path d="M4 6h16M7 12h10M5.5 18h13"/>', kanan: '<path d="M4 6h16M10 12h10M7 18h13"/>', J: '<path d="M6 5h12M12 5v14" stroke-width="2.6"/>', P: '<path d="M4 6h16M4 10.5h16M4 15h16M4 19.5h9"/>', T: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/>', G: '<path d="M3 12h18" stroke-width="2.6"/>', no: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M10 17.5h4"/>', baru: '<path d="M6 3h8l4 4v5M6 3v9M6 16v5h12v-5M3 14h3m3 0h2m3 0h2m3 0h2"/>', tegak: '<rect x="6.5" y="3.5" width="11" height="17" rx="1.5"/>', datar: '<rect x="3.5" y="6.5" width="17" height="11" rx="1.5"/>', tepiS: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M6.8 3.5v17M17.2 3.5v17" stroke-width="1.4" stroke-dasharray="2 2"/>', tepiN: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M8 3.5v17M16 3.5v17" stroke-width="1.4" stroke-dasharray="2 2"/>', tepiL: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M9.5 3.5v17M14.5 3.5v17" stroke-width="1.4" stroke-dasharray="2 2"/>', rapat: '<rect x="3.5" y="6" width="7.8" height="12" rx="1"/><rect x="12.7" y="6" width="7.8" height="12" rx="1"/>', renggang: '<rect x="2.5" y="6" width="6.5" height="12" rx="1"/><rect x="15" y="6" width="6.5" height="12" rx="1"/><path d="M12 5v14" stroke-width="1.4" stroke-dasharray="2 2"/>', dua: '<rect x="2.5" y="5" width="8.5" height="14" rx="1"/><rect x="13" y="5" width="8.5" height="14" rx="1"/>', satu: '<rect x="6" y="3.5" width="12" height="17" rx="1"/>', lebar: '<path d="M3 5v14M21 5v14M7 12h10M9.5 9L7 12l2.5 3M14.5 9l2.5 3-2.5 3"/>', kop: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M8 8h8M6.5 11h11"/>', warna: '<path d="M7 15l5-11 5 11M8.8 11h6.4"/>', urung: '<path d="M8 6L4 10l4 4M4.5 10H14a5.5 5.5 0 010 11h-3"/>', ulang: '<path d="M16 6l4 4-4 4M19.5 10H10a5.5 5.5 0 000 11h3"/>', lipat: '<path d="M6 15l6-6 6 6"/>' },
  ik: function (n) { return this.IKON[n] ? '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round">' + this.IKON[n] + '</svg>' : ik(n); },
  bisa: function (c) { return !!(c.hak && (c.gab || Sesi.versi('3.28.0'))); },
  bolehDrive: function (c) { return !(c.gab ? c.gab.luar : c.r.milik === false); },
  tab: function (c) { return (this.bisa(c) ? [['huruf', 'Huruf']] : []).concat(c.hak ? [['sisip', 'Sisipkan'], ['tata', 'Tata Letak']] : [], [['tampil', 'Tampilan']]); },
  html: function (c) {
    var s = this, B = this.bisa(c), T = this.tab(c), simpan = bacaL('wd_tab', 'sisip'); c.wt = T.some(function (x) { return x[0] === c.wt; }) ? c.wt : T.some(function (x) { return x[0] === simpan; }) ? simpan : T[0][0]; if (c.wt === 'huruf' && !c.pb) c.wt = c.hak ? 'sisip' : 'tampil'; c.wl = c.wl === undefined ? !!bacaL('wd_lipat', 0) : c.wl;
    var K = function (t, x, k) { return x ? '<div class="wd-g' + (k ? ' ' + k : '') + '"><div>' + x + '</div><small>' + t + '</small></div>' : ''; }, O = function (a, i, t, x) { return '<button type="button" class="wd-o" data-a="' + a + '"' + (x || '') + '><i>' + s.ik(i) + '</i><span>' + t + '</span></button>'; }, I = function (a, v, i, l) { return '<button type="button" class="wd-i" data-a="' + a + '" data-v="' + v + '" aria-label="' + l + '" title="' + l + '" aria-pressed="false">' + s.ik(i) + '</button>'; }, V = function (v) { return ' data-v="' + v + '" aria-pressed="false"'; },
      P = function (n, l, a, w) { return '<select class="wd-p" data-wd="' + n + '" aria-label="' + l + '" title="' + l + '" style="width:' + w + 'px">' + a.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select>'; }, ID = esc(c.gab ? '' : c.r.id);
    var isi = {
      huruf: function () { return K('Huruf', '<div class="wd-b2">' + P('f', 'Jenis huruf', Object.keys(Tata.HURUF).map(function (k) { return [k, Tata.HURUF[k][0]]; }), 128) + P('z', 'Ukuran huruf', Tata.UKURAN.map(function (z) { return [z, z]; }), 70) + '</div><div class="wd-b2">' + I('tt-gaya', 'b', 'b', 'Tebal') + I('tt-gaya', 'i', 'i', 'Miring') + I('tt-gaya', 'u', 'u', 'Garis bawah') + '<button type="button" class="wd-i" data-a="wd-warna" aria-label="Warna" title="Warna" aria-haspopup="true" aria-expanded="false">' + s.ik('warna') + '<em></em></button></div>', 'dua')
        + K('Paragraf', '<div class="wd-b2">' + I('tt-rata', 'L', 'kiri', 'Rata kiri') + I('tt-rata', 'C', 'tengah', 'Rata tengah') + I('tt-rata', 'R', 'kanan', 'Rata kanan') + '</div><div class="wd-b2">' + P('s', 'Jarak baris', [[100, 'Jarak 1'], [115, 'Jarak 1,15'], [150, 'Jarak 1,5'], [200, 'Jarak 2']], 116) + '</div>', 'dua')
        + K('Gaya siap pakai', [['J', 'Judul'], ['S', 'Subjudul'], ['P', 'Isi']].map(function (x) { return '<button type="button" class="wd-o wd-y" data-a="tt-jenis"' + V(x[0]) + '><i class="y' + x[0] + '">' + (x[0] === 'P' ? 'Isi teks' : x[1]) + '</i><span>' + x[1] + '</span></button>'; }).join('')) + K('Kotak terpilih', O('tt-naik', 'arrow_up', 'Naik') + O('tt-turun', 'arrow_down', 'Turun') + O('tt-buang', 'delete', 'Hapus')); },
      sisip: function () { return K('Tulisan', (B ? O('wd-tulis', 'J', 'Judul', ' data-v="J"') + O('wd-tulis', 'P', 'Paragraf', ' data-v="P"') : '') + (Sesi.me.role === 'ADMIN' ? O('kop', 'kop', 'Teks kop') : '')) + K('Foto', (c.gab ? '' : '<a class="wd-o" role="link" tabindex="0" data-ke="input?id=' + ID + '"><i>' + ik('add_photo') + '</i><span>Tambah foto</span></a>') + O('tandai-buka', 'check_box', 'Pilih foto') + O('semua-mati', 'eye_off', 'Sembunyikan<br>semua') + O('semua-nyala', 'done_all', 'Tampilkan<br>semua') + O('ket-sw', 'chat', 'Keterangan<br>foto', ' role="switch" aria-checked="' + !!c.ket + '"')) + (B ? K('Bentuk', O('wd-tabel', 'T', 'Tabel') + O('wd-garis', 'G', 'Garis')) + K('Halaman', O('wd-nomor', 'no', 'Nomor<br>halaman', V(1)) + O('wd-hal', 'baru', 'Halaman<br>baru')) : ''); },
      tata: function () { return (B ? K('Ukuran kertas', '<div>' + P('k', 'Ukuran kertas', Object.keys(Tata.KERTAS).map(function (k) { return [k, Tata.KERTAS[k][2] + ' (' + Tata.KERTAS[k][3] + ')']; }), 200) + '</div>') + K('Arah', O('wd-arah', 'tegak', 'Tegak', V('')) + O('wd-arah', 'datar', 'Mendatar', V('D'))) + K('Tepi kertas', O('wd-tepi', 'tepiS', 'Sempit', V('S')) + O('wd-tepi', 'tepiN', 'Normal', V('')) + O('wd-tepi', 'tepiL', 'Lebar', V('L'))) : '') + K('Foto per baris', '<span class="tab datar" role="group" aria-label="Foto per baris" id="pb">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-a="semua" data-n="' + n + '">' + n + '</button>'; }).join('') + '</span>') + (B ? K('Jarak foto', O('wd-jarak', 'rapat', 'Rapat', V('')) + O('wd-jarak', 'renggang', 'Renggang', V('G'))) : '') + (c.gab ? K('Pergantian laporan', '<span class="tab datar" role="group" aria-label="Pergantian laporan" id="ps">' + [[0, 'Sambung terus'], [1, 'Halaman baru']].map(function (x) { return '<button type="button" data-a="pisah" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span>') : ''); },
      tampil: function () { return K('Perbesar', '<button type="button" class="wd-i" data-a="zm" data-d="-10" aria-label="Perkecil" title="Perkecil">' + ik('minus') + '</button><span class="pil b" id="zm">100%</span><button type="button" class="wd-i" data-a="zm" data-d="10" aria-label="Perbesar" title="Perbesar">' + ik('add') + '</button>') + K('Ukuran di layar', O('wd-lihat', 'lebar', 'Selebar<br>layar', V('L')) + O('wd-lihat', 'satu', 'Satu<br>halaman', V('S')) + O('wd-lihat', 'dua', 'Dua<br>halaman', V('D')), 'lb') + K('Layar', O('wd-penuh', 'layar_penuh', 'Layar<br>penuh', V(1))); }
    };
    return '<section class="wd" id="wd" aria-label="Menu Live Preview"><div class="wd-t"><button type="button" class="wd-f" data-a="wd-berkas" aria-haspopup="true" aria-expanded="false">Berkas</button><div class="wd-r" role="tablist" aria-label="Menu">' + T.map(function (x) { return '<button type="button" role="tab" class="wd-tb" id="wdt-' + x[0] + '" aria-controls="wd-' + x[0] + '" data-a="wd-tab" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' + (c.hak ? '<span class="wd-s" role="status"></span>' : '<span class="wd-s"></span>') + '<button type="button" class="wd-i wd-c" data-a="wd-lipat" aria-label="Lipat menu" title="Lipat menu">' + this.ik('lipat') + '</button><button type="button" class="btn kecil hijau wd-u" data-a="cetak" aria-label="Unduh">' + ik('download') + '<span>Unduh</span></button></div><div class="wd-b">' + (c.hak ? '<div class="wd-g wd-un"><div><button type="button" class="wd-i" data-a="wd-urung" aria-label="Urungkan" title="Urungkan (Ctrl+Z)">' + this.ik('urung') + '</button><button type="button" class="wd-i" data-a="wd-ulang" aria-label="Ulangi" title="Ulangi (Ctrl+Y)">' + this.ik('ulang') + '</button></div><small>Urungkan, ulangi</small></div>' : '') + '<div class="wd-j">' + T.map(function (x) { return '<div class="wd-l" role="tabpanel" id="wd-' + x[0] + '" aria-labelledby="wdt-' + x[0] + '">' + isi[x[0]]() + '</div>'; }).join('') + '</div></div><div class="wd-m" id="wd-m" hidden></div></section>';
  },
  siap: function (c) {
    var s = this, w = $('#wd', c.el); if (!w) return; w.addEventListener('mousedown', function (e) { if (c.ed && !e.target.closest('select')) e.preventDefault(); });
    w.addEventListener('change', function (e) { var n = e.target.dataset.wd, v = e.target.value; if (!n) return; if (n === 'k') return s.kertas(c, { k: v === 'A4' ? '' : v }); var o = {}; o[n] = n === 'f' ? v : Number(v); Tulis.atur(c, o); });
    var ukur = function () { c.wdT = Math.round(w.getBoundingClientRect().height) + 6; c.el.style.setProperty('--wd', c.wdT + 'px'); s.panah(c); Halaman.pratinjau.tempel(c); }; if (window.ResizeObserver) { if (c.wro) c.wro.disconnect(); c.wro = new ResizeObserver(ukur); c.wro.observe(w); } ukur(); $('.wd-j', w).addEventListener('scroll', function () { s.panah(c); }, { passive: true });
    $$('.wd-l,.wd-r', w).forEach(function (x) { x.addEventListener('scroll', function () { s.panah(c); }, { passive: true }); });
    if (!c.wkl) { c.wkl = function (e) { var m = $('#wd-m', c.el); if (!m || m.hidden) return; if (e.target.closest('#wd-m [data-a]')) setTimeout(function () { s.tutupMenu(c); }, 0); else if (!e.target.closest('#wd-m,[data-a=wd-berkas],[data-a=wd-warna]')) s.tutupMenu(c); }; document.addEventListener('click', c.wkl, true); c.wtk = function (e) {
      if (c.basi() || $('.lembar')) return; var m = $('#wd-m', c.el); if (e.key === 'Escape' && m && !m.hidden) { e.preventDefault(); return s.tutupMenu(c); } if (!c.hak || !(e.ctrlKey || e.metaKey) || c.ed || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; var k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); Urung.jalan(c, k === 'y' || e.shiftKey); } else if (/^[biu]$/.test(k) && c.pb && Tata.cari(c, c.pb) && Tata.cari(c, c.pb).x) { e.preventDefault(); Tulis.perintah(c, k); } }; document.addEventListener('keydown', c.wtk); }
    c.wfs = c.wfs || function () { if (!document.fullscreenElement && document.documentElement.classList.contains('wd-penuh')) s.penuh(c, false); }; document.addEventListener('fullscreenchange', c.wfs); this.segar(c); this.tengah(c);
  },
  pergi: function (c) { if (c.wro) c.wro.disconnect(); document.removeEventListener('click', c.wkl, true); document.removeEventListener('keydown', c.wtk); document.removeEventListener('fullscreenchange', c.wfs); this.penuh(c, false); },
  /** Bayangan kecil di tepi deretan tombol menandakan masih ada tombol di samping. */
  panah: function (c) { $$('#wd .wd-l,#wd .wd-r', c.el).forEach(function (x) { x.classList.toggle('sisa', x.scrollWidth - x.clientWidth - x.scrollLeft > 6); x.classList.toggle('lalu', x.scrollLeft > 6); }); },
  buka: function (c, t, diam) { c.wt = t; if (!diam && t !== 'huruf') simpanL('wd_tab', t); this.segar(c); this.tengah(c); },
  /** Tab yang terbuka selalu terlihat utuh di HP. */
  tengah: function (c) { var r = $('#wd .wd-r', c.el), x = r && $('.wd-tb.on', r); if (x) r.scrollLeft = x.offsetLeft - r.offsetLeft - (r.clientWidth - x.offsetWidth) / 2; },
  lipat: function (c, v) { c.wl = v; simpanL('wd_lipat', v ? 1 : null); this.segar(c); },
  segar: function (c) {
    var w = $('#wd', c.el), b = c.pb && Tata.cari(c, c.pb), g, t = c.tata || {}, N = function (q, fn) { $$(q, w).forEach(fn); }, aktif = function (e, y) { e.classList.toggle('on', y); if (e.hasAttribute('aria-pressed')) e.setAttribute('aria-pressed', y); }; if (!w) return; w.classList.toggle('lipat', !!c.wl);
    N('.wd-tb', function (x) { var y = x.dataset.v === c.wt; x.classList.toggle('on', y); x.setAttribute('aria-selected', y); }); N('.wd-l', function (x) { x.hidden = x.id !== 'wd-' + c.wt; }); var lp = $('[data-a=wd-lipat]', w); lp.setAttribute('aria-label', c.wl ? 'Buka menu' : 'Lipat menu'); lp.title = c.wl ? 'Buka menu' : 'Lipat menu';
    N('[data-a=ket-sw]', function (x) { x.setAttribute('aria-checked', !!c.ket); x.classList.toggle('on', !!c.ket); }); var ny = c.foto.filter(function (f) { return f.aktif; }).length; N('[data-a=semua-mati]', function (x) { x.hidden = !ny; }); N('[data-a=semua-nyala]', function (x) { x.hidden = ny === c.foto.length; }); N('[data-a=tandai-buka]', function (x) { x.hidden = c.foto.length < 2; x.classList.toggle('on', !!c.tb); x.setAttribute('aria-expanded', !!c.tb); });
    N('#ps button', function (x) { var y = x.dataset.p === (c.gab.pisah ? '1' : '0'); x.classList.toggle('aktif', y); x.setAttribute('aria-pressed', y); }); N('[data-a=wd-nomor]', function (x) { aktif(x, !!t.no); }); N('[data-a=wd-arah]', function (x) { aktif(x, x.dataset.v === (t.a || '')); }); N('[data-a=wd-tepi]', function (x) { aktif(x, x.dataset.v === (t.t || '')); }); N('[data-a=wd-jarak]', function (x) { aktif(x, x.dataset.v === (t.j || '')); }); N('[data-wd=k]', function (x) { x.value = t.k || 'A4'; }); N('[data-a=wd-lihat]', function (x) { aktif(x, x.dataset.v === (c.lihat || '')); }); N('[data-a=wd-penuh]', function (x) { aktif(x, document.documentElement.classList.contains('wd-penuh')); });
    N('[data-a=wd-urung]', function (x) { x.disabled = !(c.rw && c.rw.a.length || c.ed && c.ed.ubah); }); N('[data-a=wd-ulang]', function (x) { x.disabled = !(c.rw && c.rw.b.length) || !!c.ed; });
    if ($('#wd-huruf', w)) { g = b ? Tulis.kini(c) : {}; var tx = !!(b && b.x), hr = !!(b && b.f); N('#wd-huruf .wd-p', function (x) { var n = x.dataset.wd; x.disabled = n === 's' ? !tx : !hr; if (!x.disabled) { if (n === 'z' && !$('option[value="' + b.z + '"]', x)) x.insertAdjacentHTML('beforeend', '<option value="' + b.z + '">' + b.z + '</option>'); x.value = b[n]; } }); N('#wd-huruf [data-a=tt-gaya]', function (x) { x.disabled = !tx; aktif(x, tx && !!g[x.dataset.v]); }); N('#wd-huruf [data-a=tt-rata]', function (x) { x.disabled = !tx; aktif(x, tx && b.r === x.dataset.v); }); N('[data-a=tt-jenis]', function (x) { x.disabled = !tx; aktif(x, tx && b.j === x.dataset.v); }); N('[data-a=wd-warna]', function (x) { x.disabled = !(tx || b && b.j === 'G'); $('em', x).style.background = b && g.w || Tata.WARNA; }); var i = -1; if (b) c.alur.some(function (x, n) { if (x.b === b.i) { i = n; return true; } }); N('#wd-huruf [data-a=tt-naik]', function (x) { x.disabled = i < 1; }); N('#wd-huruf [data-a=tt-turun]', function (x) { x.disabled = i < 0 || i >= c.alur.length - 1; }); N('#wd-huruf [data-a=tt-buang]', function (x) { x.disabled = !b; }); }
    $$('#atur-tulis .wd-i', c.el).forEach(function (x) { var a = x.dataset.a, v = x.dataset.v; if (!b || !g) return; aktif(x, a === 'tt-gaya' ? !!g[v] : a === 'tt-rata' ? b.r === v : g.w === v); }); this.status(c); this.panah(c);
  },
  status: function (c, t) { var e = $('#wd .wd-s', c.el); if (!e || !c.hak) return; var y = t || (c.gagal ? 'gagal' : c.antar || c.kotor ? 'kirim' : 'ok'); if (e._y === y) return; e._y = y; e.className = 'wd-s ' + y; e.innerHTML = y === 'gagal' ? ik('cloud_off') + '<b>Belum tersimpan</b>' : y === 'kirim' ? ik('sync') + '<b>Menyimpan…</b>' : ik('cloud_done') + '<b>' + (c.gab ? 'Tersimpan di perangkat ini' : 'Tersimpan') + '</b>'; e.title = e.textContent; },
  kertas: function (c, o) { Tulis.tutup(c); Object.keys(o).forEach(function (k) { if (o[k]) c.tata[k] = o[k]; else delete c.tata[k]; }); Halaman.pratinjau.gerakkan(c, function () { Tata.ubah(c); }); },

  /* ---------------------------------------------------------- menu Berkas dan warna */
  BERKAS: [['', 'Unduh'], ['cetak', 'PDF', 'Unduh PDF', 'Kecil untuk WhatsApp, atau Tajam untuk cetak'], ['word', 'W', 'Unduh Word (.docx)', 'Tulisan dan fotonya bisa diedit lagi di Word'], ['jpg', 'JPG', 'Unduh gambar JPG', 'Satu gambar untuk setiap halaman'], ['', 'Cetak dan kirim'], ['cetak-langsung', 'print', 'Cetak', 'Langsung ke printer'], ['wa', 'wa', 'Kirim ke WhatsApp', 'PDF ikut terlampir'], ['drive', 'cloud_upload', 'Kirim ke Drive', 'Masuk ke folder laporan'], ['', 'Susunan'], ['wd-awal', 'restore', 'Kembali ke susunan awal', 'Hanya kop dan foto, tanpa tambahan']],
  isiBerkas: function (c) { var s = this, a = this.BERKAS.filter(function (x) { return x[0] === 'drive' ? s.bolehDrive(c) : x[0] === 'wd-awal' || x[1] === 'Susunan' ? s.bisa(c) && Tata.rapi(c.tata) : true; }); return a.map(function (x) { return x[0] ? '<button type="button" class="wd-n" data-a="' + x[0] + '">' + (/^(PDF|W|JPG)$/.test(x[1]) ? '<b class="wd-k k' + x[1] + '">' + x[1] + '</b>' : '<i>' + ik(x[1]) + '</i>') + '<span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>' : '<h4>' + x[1] + '</h4>'; }).join(''); },
  menu: function (c, tb, isi, k) { var m = $('#wd-m', c.el), w = $('#wd', c.el).getBoundingClientRect(), r = tb.getBoundingClientRect(); if (!m.hidden && m._k === k) return this.tutupMenu(c); m._k = k; m.className = 'wd-m ' + k; m.innerHTML = isi; m.hidden = false; tb.setAttribute('aria-expanded', true); m.style.left = Math.max(8, Math.min(r.left - w.left, w.width - m.offsetWidth - 8)) + 'px'; m.style.top = r.bottom - w.top + 6 + 'px'; m.style.maxHeight = Math.max(220, innerHeight - r.bottom - 20) + 'px'; },
  tutupMenu: function (c) { var m = $('#wd-m', c.el); if (m) m.hidden = true; $$('#wd [aria-haspopup]', c.el).forEach(function (x) { x.setAttribute('aria-expanded', false); }); },
  berkas: function (c, b) {
    Tulis.tutup(c); if (matchMedia('(min-width:700px)').matches) return this.menu(c, b, this.isiBerkas(c), 'wd-mb'); lembar({ judul: 'Berkas', fokus: false, isi: '<div class="wd-bk">' + this.isiBerkas(c) + '</div>', klik: function (e, l) { var x = e.target.closest('[data-a]'); if (!x) return; l.tutup(); Halaman.pratinjau.aksi[x.dataset.a]($('#wd .wd-f', c.el), c, e); } });
  },
  penuh: function (c, y) { var h = document.documentElement; if (h.classList.contains('wd-penuh') === !!y) return; h.classList.toggle('wd-penuh', !!y); try { if (y && h.requestFullscreen) Promise.resolve(h.requestFullscreen()).then(function () { if (!h.classList.contains('wd-penuh') && document.fullscreenElement) return document.exitFullscreen(); }).catch(function () { }); else if (!y && document.fullscreenElement) Promise.resolve(document.exitFullscreen()).catch(function () { }); } catch (e) { } if (y) window.scrollTo(0, 0); if (!c.basi()) { Halaman.pratinjau.skala(c); this.segar(c); } },
  /** Lebar kertas di layar. Biasa = paling lebar 820px; L selebar layar, S satu halaman utuh, D dua halaman berdampingan. */
  lebar: function (c, w) { var S = c.S || Susun, n = w.clientWidth - 32, maks = S.W > S.H ? 1040 : 820; if (c.lihat === 'L') return n; if (c.lihat === 'S') return Math.max(200, Math.min(n, (innerHeight - (c.wdT || 120) - (matchMedia('(min-width:1024px)').matches ? 30 : 100)) * S.W / S.H)); if (c.lihat === 'D') return (n - 18) / 2; return Math.min(maks, n) * c.zoom / 100; },

  aksi: {
    'wd-berkas': function (b, c) { Pita.berkas(c, b); }, 'wd-tab': function (b, c) { var v = b.dataset.v; if (c.wl) { Pita.lipat(c, false); Pita.buka(c, v); } else if (c.wt === v) Pita.lipat(c, true); else Pita.buka(c, v); }, 'wd-lipat': function (b, c) { Pita.lipat(c, !c.wl); },
    'wd-urung': function (b, c) { Urung.jalan(c); }, 'wd-ulang': function (b, c) { Urung.jalan(c, true); },
    'wd-tulis': function (b, c) { Tulis.tutup(c); Ket.tutup(c); var x = Tata.tambah(c, { j: b.dataset.v }); if (x) Tulis.buka(c, x.i); }, 'wd-tabel': function (b, c) { Tulis.tutup(c); Ket.tutup(c); TabelTata.buka(c); }, 'wd-garis': function (b, c) { Tulis.tutup(c); Ket.tutup(c); Tata.tambah(c, { j: 'G' }); }, 'wd-hal': function (b, c) { Tulis.tutup(c); Ket.tutup(c); Tata.tambah(c, { j: 'H' }); }, 'wd-nomor': function (b, c) { Pita.kertas(c, { no: c.tata.no ? 0 : 1 }); roti(c.tata.no ? 'Nomor halaman tampil di bagian bawah setiap halaman.' : 'Nomor halaman dihilangkan.', 'ok'); },
    'wd-arah': function (b, c) { Pita.kertas(c, { a: b.dataset.v }); }, 'wd-tepi': function (b, c) { Pita.kertas(c, { t: b.dataset.v }); }, 'wd-jarak': function (b, c) { Pita.kertas(c, { j: b.dataset.v }); },
    'wd-lihat': function (b, c) { c.lihat = c.lihat === b.dataset.v ? '' : b.dataset.v; Halaman.pratinjau.skala(c); Pita.segar(c); }, 'wd-penuh': function (b, c) { Pita.penuh(c, !document.documentElement.classList.contains('wd-penuh')); },
    'wd-warna': function (b, c) { var w = (c.pb && Tulis.kini(c).w) || Tata.WARNA; Pita.menu(c, b, Pita.WARNA.map(function (x) { return '<button type="button" class="wd-i' + (x[0] === w ? ' on' : '') + '" data-a="tt-warna" data-v="' + x[0] + '" aria-label="Warna ' + x[1] + '" title="' + x[1].charAt(0).toUpperCase() + x[1].slice(1) + '"><i style="background:' + x[0] + '"></i></button>'; }).join(''), 'wd-mw'); },
    'wd-awal': function (b, c) { Pita.tutupMenu(c); Tulis.tutup(c); tanya('Kembali ke susunan awal?', 'Semua tulisan, tabel, garis, nomor halaman, dan ukuran kertas yang ditambahkan di Live Preview dihapus. Foto dan keterangannya tidak berubah. Masih bisa diurungkan selama halaman ini terbuka.', 'Kembalikan').then(function (y) { if (!y || c.basi()) return; c.tata = { b: [] }; c.pb = ''; Halaman.pratinjau.gerakkan(c, function () { Tata.ubah(c); }); roti('Kertas kembali hanya berisi kop dan foto.', 'ok', { label: 'Urungkan', fn: function () { if (!c.basi()) Urung.jalan(c); } }); }); },
    'tt-isi': function (b, c) { Tulis.buka(c, c.pb); }, 'tt-ok': function (b, c) { Tulis.tutup(c); }, 'tt-gaya': function (b, c) { Tulis.perintah(c, b.dataset.v); }, 'tt-warna': function (b, c) { Pita.tutupMenu(c); Tulis.perintah(c, 'w', b.dataset.v); }, 'tt-rata': function (b, c) { Tulis.atur(c, { r: b.dataset.v }); }, 'tt-jenis': function (b, c) { Tulis.atur(c, { j: b.dataset.v }); }, 'tt-tebal': function (b, c) { Tulis.atur(c, { t: Number(b.dataset.n) }); },
    'tt-naik': function (b, c) { Tulis.tutup(c); if (c.pb) Tata.pindah(c, c.pb, -1); }, 'tt-turun': function (b, c) { Tulis.tutup(c); if (c.pb) Tata.pindah(c, c.pb, 1); }, 'tt-buang': function (b, c) { var id = c.pb; if (c.ed) { document.removeEventListener('selectionchange', c.ed.pilih); c.ed = null; $('#atur-tulis', c.el).innerHTML = ''; } Tata.buang(c, id); }, 'tt-lepas': function (b, c) { Tulis.tutup(c); c.pb = ''; Halaman.pratinjau.tandai(c); },
    word: function (b, c) { Pita.unduh(c, 'word', b); }, jpg: function (b, c) { Pita.unduh(c, 'jpg', b); },
    /* Di HP, cetak harus dimulai dari ketukan langsung, jadi lewat lembar "PDF siap". */
    'cetak-langsung': function (b, c) { Pita.tutupMenu(c); Tulis.tutup(c); if (KirimWa.HP) return Halaman.pratinjau.aksi.cetak(b, c); Layar.buka({ persen: null, lembar: 1, judul: 'Menyiapkan cetakan', ket: 'Mohon tunggu.' }); Halaman.pratinjau.buat(c, false, true).then(function (bl) { Layar.tutup(); Pdf.cetak(bl); }, function (e) { Layar.tutup(); roti(e.message, 'err'); }); }
  },
  unduh: function (c, j) { this.tutupMenu(c); Tulis.tutup(c); Ket.tutup(c); muatSkrip('js/tata-unduh.js?v=' + VERSI).then(function () { return TataUnduh[j](c); }).catch(function (e) { Layar.tutup(); roti(e.message, 'err'); }); }
};
Object.assign(Halaman.pratinjau.aksi, Pita.aksi);
