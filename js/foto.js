/* ==========================================================================
   foto.js — pembuka foto yang tidak dikenal browser. Dimuat HANYA saat dibutuhkan.
   Urutannya: (1) HEIC/HEIF Samsung & iPhone dibuka dekoder bawaan HP (cepat, tanpa internet),
   (2) bila HP tidak punya, dibuka pustaka libheif di kotak terisolasi yang tidak bisa
   menyentuh data aplikasi, (3) DNG/RAW memakai gambar JPEG yang tertanam di dalamnya.
   ========================================================================== */
var FotoLain = {
  /* heic-to 1.6.7 (LGPL-3.0, libheif). Versi dan sidik jari berkas dikunci: berkas yang berubah ditolak browser. */
  LIB: ['https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/iife/heic-to.js', 'https://unpkg.com/heic-to@1.6.7/dist/iife/heic-to.js'],
  SIDIK: 'sha256-meTRImkV21rIcLNwu9CGo0fx8BHQItSPz2vDRccmNLM=', CUKUP: 1600, cara: '',
  buka: function (f, jenis) {
    var s = this, gagal = function (t) { return new Error(t); };
    if (jenis === 'video') return Promise.reject(gagal('Berkas ini video, bukan foto.')); if (jenis === 'pdf') return Promise.reject(gagal('Berkas ini PDF, bukan foto.'));
    return this.baca(f).then(function (ab) {
      if (jenis === 'heic' || jenis === 'avif') return (jenis === 'heic' ? s.dekoderHp(ab) : Promise.reject()).catch(function () { return s.pustaka(ab); }).catch(function () { throw gagal(navigator.onLine === false ? 'Format HEIC di HP ini perlu internet sekali untuk dibuka. Coba lagi saat ada sinyal.' : 'Foto HEIC ini belum bisa dibuka. Coba lagi, atau pilih format JPG di pengaturan kamera.'); });
      return s.tertanam(ab).catch(function () { throw gagal('Format ini tidak dikenali.'); });
    });
  },
  baca: function (f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(new Error('Berkas tidak bisa dibaca.')); }; r.readAsArrayBuffer(f); }); },

  /* ------------------------------------------------------------ wadah HEIF (ISO/IEC 23008-12) */
  urai: function (ab) {
    var v = new DataView(ab), N = ab.byteLength, u8 = function (p) { return v.getUint8(p); }, u16 = function (p) { return v.getUint16(p); }, u32 = function (p) { return v.getUint32(p); }, u64 = function (p) { return u32(p) * 4294967296 + u32(p + 4); }, cc = function (p) { return String.fromCharCode(u8(p), u8(p + 1), u8(p + 2), u8(p + 3)); };
    var kotak = function (a, b) { var o = []; while (a + 8 <= b) { var n = u32(a), h = 8; if (n === 1) { n = u64(a + 8); h = 16; } else if (n === 0) n = b - a; if (n < h || a + n > b) break; o.push({ t: cc(a + 4), a: a + h, b: a + n }); a += n; } return o; }, cari = function (l, t) { return l.filter(function (x) { return x.t === t; })[0]; };
    var meta = cari(kotak(0, N), 'meta'); if (!meta) throw new Error('bukan HEIF'); var M = kotak(meta.a + 4, meta.b), p, ver, i, n, k;
    var pitm = cari(M, 'pitm'), utama = u8(pitm.a) ? u32(pitm.a + 4) : u16(pitm.a + 4), jenis = {}, iinf = cari(M, 'iinf'); kotak(iinf.a + (u8(iinf.a) ? 8 : 6), iinf.b).forEach(function (x) { var w = u8(x.a); if (x.t === 'infe' && w >= 2) jenis[w === 2 ? u16(x.a + 4) : u32(x.a + 4)] = cc(x.a + (w === 2 ? 8 : 10)); });
    var letak = {}, iloc = cari(M, 'iloc'); ver = u8(iloc.a); var so = u8(iloc.a + 4) >> 4, sl = u8(iloc.a + 4) & 15, sb = u8(iloc.a + 5) >> 4, si = ver ? u8(iloc.a + 5) & 15 : 0, ang = function (z) { var r = z === 8 ? u64(p) : z === 4 ? u32(p) : z === 2 ? u16(p) : 0; p += z; return r; };
    p = iloc.a + 6; n = ver < 2 ? ang(2) : ang(4); for (i = 0; i < n; i++) { var id = ver < 2 ? ang(2) : ang(4), cm = ver ? ang(2) & 15 : 0; p += 2; var dasar = ang(sb), e = ang(2), bg = []; for (k = 0; k < e; k++) { ang(si); var off = ang(so), len = ang(sl); bg.push([dasar + off, len]); } letak[id] = { cm: cm, bg: bg }; }
    var idat = cari(M, 'idat'), isi = function (id) { var l = letak[id], geser = l.cm === 1 ? idat.a : 0, tot = 0, o, q = 0; l.bg.forEach(function (b) { if (!b[1]) b[1] = N - b[0]; tot += b[1]; }); o = new Uint8Array(tot); l.bg.forEach(function (b) { o.set(new Uint8Array(ab, geser + b[0], b[1]), q); q += b[1]; }); return o; };
    var iprp = kotak(cari(M, 'iprp').a, cari(M, 'iprp').b), sifat = kotak(cari(iprp, 'ipco').a, cari(iprp, 'ipco').b), punya = {}; iprp.filter(function (x) { return x.t === 'ipma'; }).forEach(function (x) { var w = u8(x.a), besar = u8(x.a + 3) & 1; p = x.a + 4; var m = ang(4); while (m--) { var id2 = w < 1 ? ang(2) : ang(4), c = u8(p++), a = punya[id2] = punya[id2] || []; while (c--) { var s = besar ? ang(2) & 32767 : u8(p++) & 127; if (s && sifat[s - 1]) a.push(sifat[s - 1]); } } });
    var anak = [], iref = cari(M, 'iref'); if (iref) { var lb = u8(iref.a) ? 4 : 2; kotak(iref.a + 4, iref.b).forEach(function (x) { p = x.a; var dari = ang(lb), c = ang(2), a = []; while (c--) a.push(ang(lb)); if (x.t === 'dimg' && dari === utama) anak = a; }); }
    var ukur = function (id) { var x = cari(punya[id] || [], 'ispe'); return x ? [u32(x.a + 4), u32(x.a + 8)] : [0, 0]; }, U = ukur(utama), o = { w: U[0], h: U[1], kol: 1, bar: 1, putar: [], warna: null };
    if (jenis[utama] === 'grid') { var g = isi(utama), dg = new DataView(g.buffer), lbr = g[1] & 1; o.bar = g[2] + 1; o.kol = g[3] + 1; o.w = lbr ? dg.getUint32(4) : dg.getUint16(4); o.h = lbr ? dg.getUint32(8) : dg.getUint16(6); if (anak.length < o.bar * o.kol) throw new Error('petak kurang'); anak = anak.slice(0, o.bar * o.kol); } else if (/^h[ve][cv]1$/.test(jenis[utama])) anak = [utama]; else throw new Error('isi ' + jenis[utama]);
    var hv = cari(punya[anak[0]] || [], 'hvcC'); if (!hv) throw new Error('tanpa hvcC'); o.hvcC = new Uint8Array(ab.slice(hv.a, hv.b)); var T = ukur(anak[0]); o.tw = T[0] || o.w; o.th = T[1] || o.h; o.ubin = anak.map(isi);
    (punya[utama] || []).forEach(function (x) { if (x.t === 'irot') o.putar.push(['r', u8(x.a) & 3]); if (x.t === 'imir') o.putar.push(['m', u8(x.a) & 1]); });
    var cl = (punya[utama] || []).concat(punya[anak[0]] || []).filter(function (x) { return x.t === 'colr'; }), nc = cl.filter(function (x) { return cc(x.a) === 'nclx'; })[0], ic = cl.filter(function (x) { return /^(prof|rICC)$/.test(cc(x.a)); })[0], P3 = ic && /D\0?i\0?s\0?p\0?l\0?a\0?y\0? \0?P\0?3/.test(String.fromCharCode.apply(0, new Uint8Array(ab, ic.a, Math.min(2000, ic.b - ic.a))));
    o.warna = { fullRange: nc ? !!(u8(nc.a + 10) & 128) : true, primaries: nc && { 5: 'bt470bg', 6: 'smpte170m', 9: 'bt2020', 12: 'smpte432' }[u16(nc.a + 4)] || (P3 ? 'smpte432' : 'bt709'), transfer: nc && { 1: 'bt709', 6: 'smpte170m', 16: 'pq', 18: 'hlg' }[u16(nc.a + 6)] || 'iec61966-2-1', matrix: nc && { 1: 'bt709', 5: 'bt470bg', 9: 'bt2020-ncl' }[u16(nc.a + 8)] || 'smpte170m' };
    return o;
  },
  /** Nama codec menurut ISO/IEC 14496-15 Lampiran E, dibaca dari hvcC. */
  codec: function (h) { var r = 0, k = ((h[2] << 24) | (h[3] << 16) | (h[4] << 8) | h[5]) >>> 0, i, c = []; for (i = 0; i < 32; i++) { r = (r << 1) | (k & 1); k >>>= 1; } for (i = 6; i < 12; i++) c.push(h[i].toString(16).toUpperCase()); while (c.length && c[c.length - 1] === '0') c.pop(); return 'hvc1.' + ['', 'A', 'B', 'C'][h[1] >> 6] + (h[1] & 31) + '.' + (r >>> 0).toString(16).toUpperCase() + '.' + (h[1] & 32 ? 'H' : 'L') + h[12] + (c.length ? '.' + c.join('.') : ''); },
  dekoderHp: function (ab) {
    var s = this, D = window.VideoDecoder, o; if (!D || !window.EncodedVideoChunk) return Promise.reject(new Error('tidak ada dekoder')); try { o = this.urai(ab); } catch (e) { return Promise.reject(e); }
    var dasar = { description: o.hvcC, codedWidth: o.tw, codedHeight: o.th, optimizeForLatency: true }, coba = [[this.codec(o.hvcC), o.warna], ['hvc1.1.6.L' + o.hvcC[12] + '.B0', o.warna], [this.codec(o.hvcC), null]];
    var pilih = function (i) { if (i >= coba.length) return Promise.reject(new Error('HEVC tidak didukung')); var c = Object.assign({ codec: coba[i][0] }, dasar, coba[i][1] ? { colorSpace: coba[i][1] } : {}); return Promise.resolve().then(function () { return D.isConfigSupported(c); }).then(function (r) { return r.supported ? c : pilih(i + 1); }, function () { return pilih(i + 1); }); };
    return pilih(0).then(function (cfg) { return new Promise(function (ok, no) {
      // petak disusun pada ukuran 1/1, 1/2, atau 1/4 agar foto 50-200 MP pun hemat memori dan sambungannya rapat
      var z = 1; while (z < 8 && Math.max(o.w, o.h) / (z * 2) >= s.CUKUP && !(o.tw % (z * 2)) && !(o.th % (z * 2))) z *= 2;
      var c = document.createElement('canvas'), g, n = 0, habis = false, d, tm = setTimeout(function () { selesai(new Error('dekoder terlalu lama')); }, 15000 + o.ubin.length * 60); c.width = Math.floor(o.w / z); c.height = Math.floor(o.h / z); g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      function selesai(e) { if (habis) return; habis = true; clearTimeout(tm); try { d.close(); } catch (x) { } if (e) return no(e); if (n < o.ubin.length || s.polos(c)) return no(new Error('hasil dekoder kosong')); s.cara = 'hp'; ok(s.arah(c, o.putar)); }
      d = new D({ output: function (f) { var i = Math.round(f.timestamp / 1000); if (!habis) try { g.drawImage(f, (i % o.kol) * o.tw / z, Math.floor(i / o.kol) * o.th / z, o.tw / z, o.th / z); n++; } catch (e) { f.close(); return selesai(e); } f.close(); }, error: selesai });
      try { d.configure(cfg); o.ubin.forEach(function (u, i) { d.decode(new EncodedVideoChunk({ type: 'key', timestamp: i * 1000, data: u })); }); d.flush().then(function () { selesai(); }, selesai); } catch (e) { selesai(e); }
    }); });
  },
  /** Dekoder yang rusak kadang memberi bidang satu warna tanpa galat: anggap gagal supaya jalur berikutnya dipakai. */
  polos: function (c) { var k = document.createElement('canvas'), g = k.getContext('2d'), i, a, m = 255, x = 0; k.width = k.height = 16; g.drawImage(c, 0, 0, 16, 16); a = g.getImageData(0, 0, 16, 16).data; for (i = 0; i < a.length; i++) if (i % 4 < 3) { var w = i % 4 === 0 ? a[i] - a[0] : i % 4 === 1 ? a[i] - a[1] : a[i] - a[2]; m = Math.min(m, w); x = Math.max(x, w); } return x - m < 3; },
  arah: function (c, putar) { putar.forEach(function (p) { if (p[0] === 'r' && !p[1]) return; var k = document.createElement('canvas'), g = k.getContext('2d'), sisi = p[0] === 'r' && p[1] % 2; k.width = sisi ? c.height : c.width; k.height = sisi ? c.width : c.height; g.translate(k.width / 2, k.height / 2); if (p[0] === 'r') g.rotate(-p[1] * Math.PI / 2); else g.scale(p[1] ? -1 : 1, p[1] ? 1 : -1); g.drawImage(c, -c.width / 2, -c.height / 2); c = k; }); return c; },

  /* ------------------------------------------------------------ libheif di iframe tanpa asal: tidak bisa membaca sesi, sandi, atau data aplikasi */
  bingkai: null, no: 0, tunggu: {},
  pustaka: function (ab) {
    var s = this; if (navigator.onLine === false && !this.siapLib) return Promise.reject(new Error('offline'));
    if (!this.bingkai) this.bingkai = new Promise(function (ok, no) {
      var i = s.el = document.createElement('iframe'); i.setAttribute('sandbox', 'allow-scripts'); i.setAttribute('aria-hidden', 'true'); i.tabIndex = -1; i.style.cssText = 'position:fixed;width:1px;height:1px;left:-9px;top:-9px;border:0;opacity:0';
      s.dengar = function (e) { if (e.source !== i.contentWindow) return; var d = e.data || {}; if (d.siap) { s.siapLib = true; return ok(i); } if (d.gagal) return no(new Error(d.gagal)); var t = s.tunggu[d.no]; if (t) { delete s.tunggu[d.no]; if (d.hasil) t[0](d.hasil); else t[1](new Error(d.galat || 'gagal')); } }; window.addEventListener('message', s.dengar);
      i.srcdoc = '<!DOCTYPE html><meta charset="utf-8"><script>var L=' + JSON.stringify(s.LIB) + ',S=' + JSON.stringify(s.SIDIK) + ';function k(o,a){parent.postMessage(o,"*",a||[])}function m(n){var s=document.createElement("script");s.src=L[n];if(S)s.integrity=S;s.crossOrigin="anonymous";s.onload=function(){k({siap:1})};s.onerror=function(){n+1<L.length?m(n+1):k({gagal:"pustaka tidak termuat"})};document.head.appendChild(s)}onmessage=function(e){var d=e.data;HeicTo({blob:new Blob([d.isi],{type:"image/heic"}),type:"image/jpeg",quality:.93}).then(function(b){return new Response(b).arrayBuffer()}).then(function(a){k({no:d.no,hasil:a},[a])},function(x){k({no:d.no,galat:String(x&&x.message||x)})})};m(0)<\/script>';
      document.body.appendChild(i); setTimeout(function () { no(new Error('pustaka terlalu lama')); }, 60000);
    }).catch(function (e) { s.lepas(); throw e; });
    clearTimeout(this.tm); return this.bingkai.then(function (i) { return new Promise(function (ok, no) { var n = ++s.no; s.tunggu[n] = [ok, no]; i.contentWindow.postMessage({ no: n, isi: ab }, '*'); setTimeout(function () { if (s.tunggu[n]) { delete s.tunggu[n]; no(new Error('terlalu lama')); } }, 60000); }); }).then(function (a) { s.cara = 'pustaka'; s.tm = setTimeout(function () { s.lepas(); }, 90000); return Gambar.dariBlob(new Blob([a], { type: 'image/jpeg' })); });
  },
  lepas: function () { if (this.el) this.el.remove(); if (this.dengar) window.removeEventListener('message', this.dengar); this.el = this.bingkai = this.dengar = null; this.siapLib = false; },

  /* ------------------------------------------------------------ DNG / RAW: ambil JPEG terbesar di dalam berkas */
  tertanam: function (ab) {
    var b = new Uint8Array(ab), N = b.length, a = [], i, s = this;
    for (i = 0; i < N - 4; i++) if (b[i] === 255 && b[i + 1] === 216 && b[i + 2] === 255) { var p = i + 2, w = 0, h = 0, ok = true; while (p < N - 9 && b[p] === 255 && b[p + 1] !== 218) { var m = b[p + 1]; if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) { h = b[p + 5] << 8 | b[p + 6]; w = b[p + 7] << 8 | b[p + 8]; if (m === 195 || m > 194) ok = false; } p += 2 + (b[p + 2] << 8 | b[p + 3]); } if (b[p + 1] !== 218 || !w) continue; while (p < N - 1 && !(b[p] === 255 && b[p + 1] === 217)) p++; if (ok) a.push([w * h, i, Math.min(N, p + 2)]); i = p; }
    a.sort(function (x, y) { return y[0] - x[0]; }); var arah = this.arahTiff(ab), coba = function (n) { if (n >= a.length || n > 4) return Promise.reject(new Error('tidak ada JPEG')); return Gambar.dariBlob(new Blob([b.subarray(a[n][1], a[n][2])], { type: 'image/jpeg' })).catch(function () { return coba(n + 1); }); };
    return coba(0).then(function (g) { s.cara = 'tertanam'; if (!arah) return g; var c = document.createElement('canvas'); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); return s.arah(c, [['r', arah]]); });
  },
  arahTiff: function (ab) { try { var v = new DataView(ab), le = v.getUint16(0) === 0x4949, p = v.getUint32(4, le), n = v.getUint16(p, le); if (v.getUint16(2, le) !== 42) return 0; for (var i = 0; i < n; i++) { var q = p + 2 + i * 12; if (v.getUint16(q, le) === 0x0112) return { 3: 2, 6: 3, 8: 1 }[v.getUint16(q + 8, le)] || 0; } } catch (e) { } return 0; }
};
