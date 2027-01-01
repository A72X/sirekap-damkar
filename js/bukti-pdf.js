/* bukti-pdf.js — menyusun PDF Bukti Dukung SKP di perangkat Admin (v3.29). Dimuat saat "Buat laporan" ditekan.
   Urutan tiap RHK: surat dan dokumennya dulu, lalu halaman Dokumentasi Kegiatan (identitas, RHK, kalimat, dan foto dua per baris). */
'use strict';
var BuktiPdf = (function () {
  var B = BuktiIsi, ABU = '#626b80', KUNING = '#D98A00';
  function batalkan(o) { if (o.batal && o.batal()) throw new GalatApi('BATAL', 'Dibatalkan.'); }

  /** o: {rencana, W, I, per, orang, foto(x) -> data URL, berkas(x) -> ArrayBuffer, maju(n, total), batal()} → {f: [{nama, ext, blob, ...}], catat: [pesan]} */
  function buat(o) {
    var out = [], catat = [], n = 0, t = Math.max(1, o.rencana.reduce(function (q, r) { return q + r.foto + r.dok; }, 0)), K = { o: o, catat: catat, lepas: [], langkah: function () { batalkan(o); if (o.maju) o.maju(n++, t); } };
    return Pdf.siap().then(function () {
      return o.rencana.reduce(function (p, r) { return p.then(function () { return r.jenis === 'pdf' ? satuPdf(K, r) : satuDok(K, r); }).then(function (x) { if (x) out.push(Object.assign({}, r, x)); K.lepas.splice(0).forEach(function (l) { out.push(l); }); return jeda(0); }); }, Promise.resolve());
    }).then(function () { return { f: out, catat: catat }; });
  }
  /** Dokumen yang berdiri sendiri: PDF apa adanya, Word dan Excel dijadikan PDF, sisanya berkas asli. */
  function satuDok(K, r) {
    var x = K.o.I[r.g]; K.langkah(); return K.o.berkas(x).then(function (buf) { if (r.jenis === 'asli' || x.e === 'pdf') return { blob: new Blob([buf], { type: tipe(x.e) }), ext: x.e }; return jadiPdf(K, x, buf).then(function (bl) { return { blob: bl, ext: 'pdf' }; }, function (e) { if (e && e.code === 'JARINGAN') throw e; K.catat.push(x.n + ' belum bisa dijadikan PDF, jadi disertakan sebagai berkas aslinya.'); return { blob: new Blob([buf], { type: tipe(x.e) }), ext: x.e }; }); }, function (e) { if (e.code !== 'NOT_FOUND') throw e; K.catat.push(e.message); return null; });
  }
  function tipe(e) { return { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }[e] || 'application/octet-stream'; }
  function jadiPdf(K, x, buf) { if (x.e === 'pdf') return Promise.resolve(new Blob([buf], { type: 'application/pdf' })); if (x.e === 'docx') { var A = { b: [{ buf: buf.slice(0), nama: x.n, ext: 'docx' }], op: {}, nama: x.n }; return muatAdmin('scan-wordpdf').then(function () { return WordPdf.buat(A, function () { }); }).then(function (h) { if (A.catatan) K.catat.push(x.n + ': ' + A.catatan); return h[0].blob; }); } return excel(x, buf); }

  /* ------------------------------------------------------------ satu berkas PDF */
  function satuPdf(K, r) {
    var o = K.o, per = r.per || o.per, no = 0, idx = 0;
    return Pdf.baru().then(function (d) {
      return r.bag.reduce(function (p, b, ke) {
        return p.then(function () { if (ke) idx = d.doc.getPageCount(); var dok = [], pen = []; b.keg.forEach(function (k) { k.d.forEach(function (x) { dok.push([x, k]); }); k.f.forEach(function (f) { if (B.penuh(o.W, o.I, f.g)) pen.push([f, k]); }); });
          return dok.reduce(function (q, x) { return q.then(function () { return sisipDok(K, d, o.I[x[0].g], idx, b.no, x[0]).then(function (n) { idx += n; }); }); }, Promise.resolve()).then(function () {
            return pen.reduce(function (q, x) { return q.then(function () { K.langkah(); return foto(K, d, x[0], 1700, .8).then(function (g) { if (!g) return; var h = d.hal, y = d.y; d.hal = d.doc.insertPage(idx++, [d.W, d.H]); satuHalaman(d, g, B.ketFoto(x[0], x[1], o.W, o.I, per, b.rhk)); d.hal = h; d.y = y; }); }); }, Promise.resolve());
          }).then(function () { if (ke) d.halaman(); kepala(d, o, per, b); return b.keg.reduce(function (q, k, i) { return q.then(function () { if (i) d.jarak(14); return kegiatan(K, d, k, b, per, function () { return ++no; }); }); }, Promise.resolve()); }); });
      }, Promise.resolve()).then(function () { return d.selesai(r.nama); }).then(function (bl) { return { blob: bl, hal: d.doc.getPageCount() }; });
    });
  }
  function kepala(d, o, per, b) {
    d.y -= 4; d.alinea('DOKUMENTASI KEGIATAN', 14, { b: 1 }); d.jarak(3); d.alinea(per.length > 7 ? B.tglHari(per) : B.tglP(per), 10.5, { b: 0 }); d.jarak(2);
    [['Nama', o.orang.nama], ['Jabatan', o.orang.jabatan], ['Unit kerja', o.orang.unit]].forEach(function (x) { if (x[1]) d.alinea(x[0] + ': ' + x[1], 9.5, { w: ABU }); }); d.jarak(4); d.alinea('RHK ' + b.no + '. ' + b.rhk.t, 10.5, { b: 1, w: '#0A00B4' }); d.jarak(7); d.kotak(d.M, d.y, d.L, 1.4, KUNING); d.jarak(6);
  }
  /** Foto siap tempel: dikecilkan secukupnya, jadi ukurannya ringan tetapi tetap jelas saat dicetak. */
  function foto(K, d, f, maks, q) {
    var x = K.o.I[f.g]; return K.o.foto(x).then(function (src) { return Gambar.img(src).then(function (i) { var c = Gambar.kanvas(i, maks), u = c.toDataURL('image/jpeg', q); if (/^data:image\/jpe?g;/.test(src) && src.length <= u.length && Gambar.arah(src) === 1) u = src; return d.gambar(u); }); }).catch(function (e) { if (e && /^(JARINGAN|BATAL|AUTH_REQUIRED|SERVER_BUSY)$/.test(e.code)) throw e; K.catat.push('Satu foto' + (x && x.lap ? ' dari laporan "' + x.lap.judul + '"' : '') + ' tidak bisa dibuka, jadi dilewati.'); return null; });
  }
  function satuHalaman(d, g, ket) {
    var M = 30, t = ket ? 26 : 0, w = d.W - M * 2, h = d.H - M * 2 - t, s = Math.min(w / g.width, h / g.height), lw = g.width * s, th = g.height * s, y = M + t + (h - th); d.hal.drawImage(g, { x: (d.W - lw) / 2, y: y, width: lw, height: th }); if (ket) d.bungkus(ket, w, 9, 0).slice(0, 2).forEach(function (b, i) { d.tulis(b, d.W / 2, y - 14 - i * 11, 9, { c: 1, w: ABU }); });
  }
  function kegiatan(K, d, k, b, per, nomor) {
    var o = K.o, W = o.W, kal = k.kal || ((W.op || {}).oto !== 0 ? B.kalimat(k, W, o.I, per, b.rhk) : ''), nama = B.namaKeg(k, o.I, b.rhk), biasa = k.f.filter(function (f) { return !B.penuh(W, o.I, f.g); }), w = (d.L - 12) / 2, MAKS = 215, awal = true;
    var judul = function (perlu) { var t = d.bungkus(nama, d.L, 11, 1).length * 16 + (kal ? d.bungkus(kal, d.L, 9.5, 0).length * 13.8 : 0) + 14; if (d.y - t - Math.min(perlu, 250) < d.M) d.halaman(); d.jarak(4); d.alinea(nama, 11, { b: 1 }); if (kal) { d.jarak(2); d.alinea(kal, 9.5); } d.jarak(9); };
    if (!biasa.length) { judul(0); return Promise.resolve(); } var baris = []; for (var i = 0; i < biasa.length; i += 2) baris.push(biasa.slice(i, i + 2));
    return baris.reduce(function (p, br) {
      return p.then(function () { return br.reduce(function (q, f) { return q.then(function (a) { K.langkah(); return foto(K, d, f, 1050, .76).then(function (g) { if (g) a.push([g, f]); return a; }); }); }, Promise.resolve([])); }).then(function (a) {
        if (!a.length) { if (awal) { judul(0); awal = false; } return; } var h = Math.max.apply(0, a.map(function (x) { return Math.min(MAKS, x[0].height * w / x[0].width); })), kt = a.map(function (x) { var s = B.ketFoto(x[1], k, W, o.I, per, b.rhk); return d.bungkus('Foto ' + nomor() + '.' + (s ? ' ' + s : ''), w - 2, 8, 0).slice(0, 3); }), tk = Math.max.apply(0, kt.map(function (x) { return x.length; })) * 10.5 + 12;
        if (awal) { judul(h + tk); awal = false; } if (d.y - h - tk < d.M - 6) d.halaman();
        a.forEach(function (x, j) { var g = x[0], s = Math.min(w / g.width, h / g.height), lw = g.width * s, th = g.height * s, x0 = d.M + j * (w + 12); if (lw < w - 2 || th < h - 2) d.kotak(x0, d.y - h, w, h, '#f1f4fb'); d.hal.drawImage(g, { x: x0 + (w - lw) / 2, y: d.y - h + (h - th) / 2, width: lw, height: th }); kt[j].forEach(function (s2, q) { d.tulis(s2, x0, d.y - h - 11 - q * 10.5, 8, { w: ABU }); }); }); d.y -= h + tk;
      });
    }, Promise.resolve());
  }
  /** Halaman dokumen disalin utuh ke depan. Yang terkunci sandi atau rusak disertakan terpisah, tidak hilang diam-diam. */
  function sisipDok(K, d, x, idx, no, dk) {
    K.langkah(); var asli; return K.o.berkas(x).then(function (buf) { asli = buf; return jadiPdf(K, x, buf); }).then(function (bl) { return new Response(bl).arrayBuffer(); }).then(function (b) { return PDFLib.PDFDocument.load(b); }).then(function (s) { return d.doc.copyPages(s, s.getPageIndices()); }).then(function (h) { h.forEach(function (p, i) { d.doc.insertPage(idx + i, p); }); return h.length; }, function (e) {
      if (e && /^(JARINGAN|BATAL|AUTH_REQUIRED|SERVER_BUSY)$/.test(e.code)) throw e; if (e && e.code === 'NOT_FOUND') { K.catat.push(e.message); return 0; } K.catat.push(x.n + (/encrypt/i.test(e && e.message || '') ? ' terkunci sandi' : ' tidak bisa digabung') + ', jadi disertakan sebagai berkas terpisah.');
      K.lepas.push({ nama: NamaBerkas.rapi(no + ' Lampiran ' + B.namaDok(dk, K.o.I)), ext: x.e, jenis: 'asli', foto: 0, dok: 1, keg: 0, blob: new Blob([asli], { type: tipe(x.e) }) }); return 0;
    });
  }

  /* ------------------------------------------------------------ Excel menjadi halaman PDF: tiap sheet menjadi tabel */
  function excel(x, buf) {
    return Promise.all([Pdf.siap(), muatSkrip('js/vendor/sheetjs.min.js')]).then(function () {
      var wb = XLSX.read(new Uint8Array(buf), { type: 'array', cellDates: true }), lem = []; wb.SheetNames.forEach(function (n, i) { var info = ((wb.Workbook || {}).Sheets || [])[i]; if (info && info.Hidden) return; var a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '', blankrows: false }).slice(0, 1500).map(function (r) { return r.map(function (v) { return String(v == null ? '' : v).trim(); }); }), lb = 0; a.forEach(function (r) { r.forEach(function (v, j) { if (v) lb = Math.max(lb, j + 1); }); }); lb = Math.min(lb, 24); if (lb) lem.push([n, a.map(function (r) { while (r.length < lb) r.push(''); return r.slice(0, lb); }), lb]); });
      if (!lem.length) throw new Error('Excel ini kosong.'); var lebar = lem.some(function (l) { return l[2] > 6; });
      return Pdf.baru({ lanskap: lebar }).then(function (d) { lem.forEach(function (l, i) { if (i) d.halaman(); tabel(d, l[1], l[2], lem.length > 1 ? l[0] : ''); }); return d.selesai(x.n); });
    });
  }
  function tabel(d, a, n, nama) {
    var z = n > 12 ? 6.5 : n > 8 ? 7.5 : 9, isi = [], i, w = [], tot; for (i = 0; i < n; i++) { var p = a.map(function (r) { return r.filter(Boolean).length > 1 ? r[i].length : 0; }).sort(function (x, y) { return y - x; }); w.push(Math.max(4, Math.min(46, p[Math.min(p.length - 1, Math.floor(p.length * .1))] || p[0] || 4))); }
    tot = w.reduce(function (x, y) { return x + y; }, 0); w = w.map(function (x) { return x / tot * d.L; }); if (nama) { d.alinea(nama, 11, { b: 1 }); d.jarak(6); }
    a.forEach(function (r) {
      var ada = r.filter(Boolean); if (!ada.length) { d.jarak(6); return; } if (ada.length === 1 && n > 1) { d.alinea(ada[0], z + 2, { b: 1, c: isi.length ? 0 : 1 }); d.jarak(5); return; }
      var c = r.map(function (v, j) { return d.bungkus(v, w[j] - 7, z, !isi.length).slice(0, 30); }), t = Math.max.apply(0, c.map(function (q) { return q.length; })) * z * 1.3 + 7; d.cukup(t); var X = d.M; c.forEach(function (q, j) { d.kotak(X, d.y - t, w[j], t, isi.length ? '' : '#eef1f8', '#5b6478'); q.forEach(function (s, k) { d.tulis(s, X + 3.5, d.y - z - 2.5 - k * z * 1.3, z, { b: !isi.length }); }); X += w[j]; }); d.y -= t; isi.push(1);
    });
  }
  return { buat: buat, excel: excel };
})();
