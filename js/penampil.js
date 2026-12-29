/* ==========================================================================
   penampil.js — melihat isi PDF, Word, dan Excel di dalam aplikasi.
   Dimuat hanya saat dokumen pertama dibuka, begitu juga pustakanya di js/vendor.
   Berkas dibaca di perangkat ini: tidak dikirim ke situs lain, dan skrip atau
   makro di dalam dokumen tidak pernah dijalankan.
   ========================================================================== */
var Penampil = {
  /** Mengisi wadah w dengan isi berkas. o: {info(teks), tab([nama], fn), catatan(teks)}.
      Mengembalikan Promise {zoom(z), buang()}; z = 1 berarti pas selebar layar. */
  buka: function (w, buf, ext, o) {
    var u = new Uint8Array(buf), j = this.jenis(u, ext); if (!j) return Promise.reject(this.galat()); var s = this;
    return s[j](w, u, o).catch(function (e) { if (e instanceof GalatApi) throw e; console.warn('Pratinjau: ' + (e && e.message || e)); throw /password|encrypted/i.test((e && e.name || '') + (e && e.message || '')) ? s.galat('Berkas ini diberi sandi, jadi isinya tidak bisa ditampilkan di sini. Unduh, lalu buka dengan sandinya.') : /gagal dimuat|dynamically imported|Importing a module/i.test(e && e.message || '') ? new GalatApi('JARINGAN', 'Penampil belum termuat. Periksa sinyal, lalu coba lagi.') : s.galat(); });
  },
  galat: function (t) { return new GalatApi('PRATINJAU', t || 'Isi berkas ini tidak bisa ditampilkan di sini. Unduh untuk membukanya.'); },
  latin: function (u, a, b) { var s = ''; for (var i = Math.max(0, a); i < Math.min(b, u.length); i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, Math.min(i + 4096, b, u.length))); return s; },
  /** Ditentukan dari isinya, bukan namanya: .doc yang sebenarnya .docx tetap terbuka. */
  jenis: function (u, ext) {
    var a = this.latin(u, 0, 1200), word = ext.charAt(0) === 'd'; if (ext === 'pdf') return 'pdf';
    if (a.slice(0, 4) === 'PK\x03\x04') { var d = this.latin(u, u.length - 204800, u.length); return /word\//.test(d) ? 'docx' : /xl\//.test(d) ? 'xls' : word ? 'docx' : 'xls'; }
    if (a.slice(0, 4) === '\xD0\xCF\x11\xE0') return word ? 'doc' : 'xls';
    if (/^(\xEF\xBB\xBF)?\s*\{\\rtf/.test(a)) return 'rtf'; return !word ? 'xls' : /^(\xEF\xBB\xBF|\xFF\xFE)?\s*(<|MIME)/i.test(a) ? 'html' : '';
  },
  zip: function () { return muatSkrip('js/vendor/jszip.min.js'); },
  excel: function () { return muatSkrip('js/vendor/sheetjs.min.js'); },
  /** Lebar isi yang tersedia di wadah. */
  lebar: function (w) { return Math.max(200, w.clientWidth - (matchMedia('(min-width:700px)').matches ? 40 : 16)); },

  /* ---------------------------------------------------------- PDF: tiap halaman digambar saat akan terlihat */
  pdfjs: function () { var s = this; return this._pdfjs = this._pdfjs || import('./vendor/pdfjs.min.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = new URL('js/vendor/pdfjs.worker.min.js', document.baseURI).href; return m; }).catch(function (e) { s._pdfjs = null; throw e; }); },
  /** Dokumen PDF.js dari isi berkas. Dipakai juga oleh menu Scan Dokumen dan alat PDF. */
  dokPdf: function (u) {
    return this.pdfjs().then(function (m) {
      // isEvalSupported dimatikan: PDF tidak boleh menjalankan kode. Huruf cadangan dipakai bila PDF tidak menyertakan hurufnya.
      return m.getDocument({ data: u.slice(), isEvalSupported: false, enableXfa: false, useSystemFonts: !/Android|Linux/.test(navigator.userAgent), standardFontDataUrl: new URL('js/vendor/pdfjs-font/', document.baseURI).href }).promise;
    });
  },
  pdf: function (w, u, o) {
    var s = this, hal = [], dok = null, z = 1, mati = false, antre = [], jalan = null, mata = null, tunda = 0, kini = 0;
    var ukur = function (h) { var l = Math.round(Math.min(s.lebar(w), 980) * z); h.el.style.width = l + 'px'; h.el.style.height = Math.round(l * h.r) + 'px'; h.l = l; };
    var gambar = function () {
      if (jalan || mati) return; antre = antre.filter(function (h) { return h.tampak && h.jadi !== h.l; }); if (!antre.length) return;
      antre.sort(function (a, b) { return Math.abs(a.n - kini) - Math.abs(b.n - kini); }); var h = antre.shift(), l = h.l;
      jalan = dok.getPage(h.n).then(function (p) {
        if (mati) return; var v = p.getViewport({ scale: 1 }), r = v.height / v.width; if (Math.abs(r - h.r) > .001) { h.r = r; ukur(h); }
        // batas piksel menjaga memori HP: kanvas terlalu besar membuat Safari iPhone mengosongkannya
        var sk = l * Math.min(window.devicePixelRatio || 1, 3) / v.width, maks = 8e6; if (v.width * v.height * sk * sk > maks) sk = Math.sqrt(maks / (v.width * v.height)); var vp = p.getViewport({ scale: sk }), c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        h.tugas = p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp });
        return h.tugas.promise.then(function () { if (mati) return; lepas(h); h.el.appendChild(c); h.el.classList.add('siap'); h.jadi = l; p.cleanup(); });
      }).catch(function (e) { if (!e || e.name !== 'RenderingCancelledException') { h.jadi = l; h.el.classList.add('siap'); if (!h.el.firstChild) h.el.innerHTML = '<p>Halaman ini tidak bisa ditampilkan.</p>'; } }).then(function () { h.tugas = null; jalan = null; gambar(); });
    };
    var lepas = function (h) { var c = h.el.querySelector('canvas'); if (c) { c.width = c.height = 0; } h.el.textContent = ''; h.jadi = 0; h.el.classList.remove('siap'); };
    var posisi = function () { if (mati || !hal.length) return; var y = w.scrollTop + w.clientHeight * .4, n = 1; for (var i = 0; i < hal.length && hal[i].el.offsetTop <= y; i++) n = i + 1; if (n !== kini) { kini = n; o.info('Hal. ' + n + ' dari ' + hal.length); } };
    return this.dokPdf(u).then(function (d) { dok = d; return d.getPage(1); }).then(function (p1) {
      if (!w.isConnected) { dok.destroy(); throw s.galat(); } var v = p1.getViewport({ scale: 1 }), r = v.height / v.width, isi = document.createElement('div'); isi.className = 'pt-pdf';
      for (var i = 1; i <= dok.numPages; i++) { var e = document.createElement('div'); e.className = 'pt-hal'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Halaman ' + i); isi.appendChild(e); hal.push({ n: i, el: e, r: r, l: 0, jadi: 0, tampak: false }); }
      hal.forEach(ukur); w.replaceChildren(isi); posisi();
      mata = new IntersectionObserver(function (a) { a.forEach(function (x) { var h = hal[Array.prototype.indexOf.call(isi.children, x.target)]; if (!h) return; h.tampak = x.isIntersecting; if (h.tampak) antre.push(h); else { if (h.tugas) h.tugas.cancel(); lepas(h); } }); gambar(); }, { root: w, rootMargin: '900px 0px' });
      hal.forEach(function (h) { mata.observe(h.el); }); w.addEventListener('scroll', posisi, { passive: true });
      return {
        zoom: function (n) { z = n; hal.forEach(ukur); clearTimeout(tunda); tunda = setTimeout(function () { antre = hal.filter(function (h) { return h.tampak; }); gambar(); }, 160); posisi(); },
        buang: function () { mati = true; clearTimeout(tunda); if (mata) mata.disconnect(); w.removeEventListener('scroll', posisi); hal.forEach(function (h) { if (h.tugas) h.tugas.cancel(); lepas(h); }); dok.destroy(); }
      };
    });
  },

  /* ---------------------------------------------------------- Word .docx */
  /** Dokumen Word yang sudah digambar dan dibersihkan, belum dipasang di halaman. -> {asli, isi, S, url}. Dipakai juga oleh Word ke PDF. */
  docxSusun: function (u, cetak) {
    var s = this, url = [];
    return s.zip().then(function () { return Promise.all([muatSkrip('js/vendor/docx-preview.min.js'), muatSkrip('js/word-baca.js?v=' + VERSI)]); }).then(function () { return WordBaca.siapkan(u.slice().buffer, cetak).catch(function (e) { if (cetak) throw e; console.warn('Word: ' + e.message); return { buf: u.slice() }; }); }).then(function (S) {
      var gaya = document.createElement('div'), isi = document.createElement('div');          // dirakit di luar halaman, dibersihkan, baru ditampilkan
      return docx.renderAsync(S.buf.buffer, isi, gaya, { className: 'dx', inWrapper: false, ignoreLastRenderedPageBreak: false, renderAltChunks: false, renderComments: false, renderChanges: false }).then(function () {
        s.bersihkan(isi); s.gayaTabel(isi); s.simbol(gaya, isi); (gaya.innerHTML + isi.innerHTML).replace(/blob:[^"')\s&]+/g, function (b) { url.push(b); });
        var asli = document.createElement('div'); asli.className = 'a'; asli.append(gaya, isi); return { asli: asli, isi: isi, S: S, url: url };
      });
    });
  },
  docx: function (w, u, o) {
    var s = this;
    return s.docxSusun(u).then(function (d) {
        var S = d.S, isi = d.isi, url = d.url, asli = d.asli, bungkus = document.createElement('div'), akar = bungkus.attachShadow({ mode: 'open' }), st = document.createElement('style');          // gaya dokumen tidak boleh mengubah tampilan aplikasi
        st.textContent = ':host{display:block;margin:0 auto;overflow:hidden}.a{transform-origin:0 0;width:max-content;color:#000;font:11pt/1.2 Calibri,Carlito,Arial,sans-serif;text-align:left}section.dx{background:#fff;box-shadow:0 2px 14px rgba(10,20,60,.18);margin:0 0 14px;overflow:hidden;position:relative;hyphens:manual;-webkit-hyphens:manual}.dx{text-underline-position:auto!important}img{max-width:none}a{color:#0563c1}';
        akar.append(st, asli); w.replaceChildren(bungkus);
        // nomor daftar, tab, dan jarak baris dirapikan setelah tampil, karena letaknya harus diukur
        if (S.info) try { WordBaca.rapikan(isi, S, asli.offsetWidth ? asli.getBoundingClientRect().width / asli.offsetWidth * 4 / 3 : 4 / 3); } catch (e) { console.warn('Word: ' + e.message); }
        var z = 1, L = Math.max(200, asli.scrollWidth), pasang = function () { var sk = Math.min(1.25, s.lebar(w) / L) * z; asli.style.transform = 'scale(' + sk + ')'; bungkus.style.width = Math.round(L * sk) + 'px'; bungkus.style.height = Math.ceil(asli.offsetHeight * sk) + 'px'; }, ro = window.ResizeObserver ? new ResizeObserver(pasang) : null; pasang(); if (ro) ro.observe(asli);
        akar.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && (a.getAttribute('href') || '').charAt(0) === '#') { e.preventDefault(); var t = akar.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ block: 'center' }); } });
        var n = isi.querySelectorAll('section.dx').length; o.info(n > 1 ? n + ' halaman' : '');
        return { zoom: function (n) { z = n; pasang(); }, buang: function () { if (ro) ro.disconnect(); url.forEach(function (b) { URL.revokeObjectURL(b); }); } };
    });
  },
  /** Baris judul dan selang-seling warna tabel. Word menulis penandanya sendiri, aplikasi lain (WPS, Google Docs) belum tentu. */
  gayaTabel: function (r) {
    r.querySelectorAll('table').forEach(function (t) {
      var b = Array.prototype.slice.call(t.rows), ada = function (k) { return t.classList.contains(k); }; if (!b.length || b.some(function (x) { return /-row/.test(x.className); })) return; var awal = ada('first-row') ? 1 : 0, kiri = ada('first-col') ? 1 : 0;
      b.forEach(function (x, i) { var tr = x.classList, akhir = ada('last-row') && i === b.length - 1; if (awal && !i) tr.add('first-row'); else if (akhir) tr.add('last-row'); else if (!ada('no-hband')) tr.add((i - awal) % 2 ? 'even-row' : 'odd-row'); Array.prototype.forEach.call(x.cells, function (c, k) { if (kiri && !k) c.classList.add('first-col'); else if (ada('last-col') && k === x.cells.length - 1) c.classList.add('last-col'); else if (!ada('no-vband')) c.classList.add((k - kiri) % 2 ? 'even-col' : 'odd-col'); }); });
    });
  },
  /** Bulatan dan tanda centang Word memakai huruf Symbol/Wingdings, yang tidak ada di HP. */
  SIMBOL: { B7: '•', A7: '▪', D8: '➢', FC: '✓', FB: '✗', FE: '☑', FD: '☒', A8: '◻', '6F': '◻', '71': '❑', '76': '❖', E0: '→', DF: '←', '2D': '-', '6C': '●', '6E': '■' },
  simbol: function (gaya, isi) {
    var s = this, ganti = function (t) { return t.replace(/[\uF000-\uF0FF]/g, function (c) { return s.SIMBOL[(c.charCodeAt(0) & 255).toString(16).toUpperCase()] || '•'; }); };
    gaya.querySelectorAll('style').forEach(function (e) { if (/[\uF000-\uF0FF]/.test(e.textContent)) e.textContent = ganti(e.textContent).replace(/font-family:\s*["']?(Symbol|Wingdings[ 23]*|Webdings)["']?;/g, 'font-family:Arial,sans-serif;'); });
    var w = document.createTreeWalker(isi, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) if (/[\uF000-\uF0FF]/.test(n.data)) { n.data = ganti(n.data); if (n.parentNode.style) n.parentNode.style.fontFamily = 'Arial,sans-serif'; }
  },
  /** Yang bisa menjalankan kode dibuang; tautan hanya ke web, email, atau bagian lain dokumen. */
  bersihkan: function (r) {
    r.querySelectorAll('script,iframe,object,embed,form,meta,link,base').forEach(function (e) { e.remove(); });
    r.querySelectorAll('*').forEach(function (e) {
      Array.prototype.slice.call(e.attributes).forEach(function (a) { if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text)/i.test(a.value.replace(/[\u0000-\u0020]/g, '')))) e.removeAttribute(a.name); });
      if (e.tagName === 'A') { var h = e.getAttribute('href') || ''; if (/^https?:|^mailto:/i.test(h)) { e.target = '_blank'; e.rel = 'noopener noreferrer'; } else if (h.charAt(0) !== '#') e.removeAttribute('href'); }
      if (e.tagName === 'IMG' && !/^(blob:|data:image\/)/i.test(e.getAttribute('src') || '')) e.removeAttribute('src');          // gambar dari internet tidak diambil
    });
  },

  /* ---------------------------------------------------------- Word lama (.doc) dan RTF: teksnya saja */
  teks: function (w, t, o, catatan) {
    t = t.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000E-\u001F]/g, '').replace(/\n{4,}/g, '\n\n\n').trim(); if (!t) throw this.galat('Tidak ada teks yang bisa ditampilkan dari berkas ini. Unduh untuk membukanya.');
    var e = document.createElement('div'); e.className = 'pt-teks'; e.textContent = t; w.replaceChildren(e); o.info(''); o.catatan(catatan);
    return { zoom: function (z) { e.style.fontSize = 15 * z + 'px'; }, buang: function () { } };
  },
  doc: function (w, u, o) {
    var s = this;
    return s.excel().then(function () {
      var c = XLSX.CFB.read(u, { type: 'array' }), ada = function (n) { var f = XLSX.CFB.find(c, n); return f && f.content && f.content.length ? new Uint8Array(f.content) : null; };
      if (ada('EncryptedPackage')) throw new Error('password'); var d = ada('WordDocument'); if (!d) throw s.galat();
      var v = new DataView(d.buffer, d.byteOffset, d.length), f = v.getUint16(10, true); if (f & 0x100) throw new Error('password'); if (v.getUint16(0, true) !== 0xA5EC || v.getUint16(2, true) < 193) throw s.galat();
      var t = ada(f & 0x200 ? '1Table' : '0Table'); if (!t) throw s.galat(); var x = new DataView(t.buffer, t.byteOffset, t.length), p = v.getUint32(0x1A2, true), akhir = p + v.getUint32(0x1A6, true), sisa = v.getUint32(0x4C, true), h = '';
      while (p < akhir && t[p] === 1) p += 3 + x.getUint16(p + 1, true); if (t[p] !== 2) throw s.galat();          // tabel potongan teks (piece table)
      var n = (x.getUint32(p + 1, true) - 4) / 12, a = p + 5, lat = new TextDecoder('windows-1252'), uni = new TextDecoder('utf-16le');
      for (var i = 0; i < n && sisa > 0; i++) { var k = Math.min(sisa, x.getUint32(a + 4 * (i + 1), true) - x.getUint32(a + 4 * i, true)), fc = x.getUint32(a + 4 * (n + 1) + 8 * i + 2, true), rapat = fc & 0x40000000; fc = rapat ? (fc & 0x3FFFFFFF) / 2 : fc; h += (rapat ? lat : uni).decode(d.subarray(fc, fc + k * (rapat ? 1 : 2))); sisa -= k; }
      h = h.replace(/\x13[^\x13\x14\x15]*\x14([^\x13\x15]*)\x15/g, '$1').replace(/\x13[^\x13\x15]*\x15/g, '').replace(/\x07\x07/g, '\n').replace(/\x07/g, '\t').replace(/\x0B/g, '\n').replace(/\x0C/g, '\n\n').replace(/\x1E/g, '-');
      return s.teks(w, h, o, 'Format Word lama (.doc): yang tampil hanya teksnya. Unduh untuk melihat tata letak dan gambarnya.');
    });
  },
  rtf: function (w, u, o) {
    var t = this.latin(u, 0, u.length), h = '', tumpuk = [], buang = false, lewat = 0, uc = 1, lat = new TextDecoder('windows-1252'), re = /\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|([^\\{}\r\n]+)|[\r\n]+/gi, m;
    while ((m = re.exec(t))) {
      if (m[5] === '{') tumpuk.push([buang, uc]); else if (m[5] === '}') { var b = tumpuk.pop(); if (b) { buang = b[0]; uc = b[1]; } }
      else if (m[4]) { if (m[4] === '*') buang = true; else if (!buang) h += m[4] === '~' ? ' ' : /[\\{}]/.test(m[4]) ? m[4] : ''; }
      else if (m[1]) { var k = m[1]; if (/^(fonttbl|colortbl|stylesheet|info|pict|object|header|footer|headerl|headerr|footerl|footerr|themedata|datastore|listtable|listoverridetable|rsidtbl|generator|fldinst)$/.test(k)) buang = true; else if (k === 'uc') uc = Number(m[2]); else if (!buang) { if (k === 'u') { h += String.fromCharCode((Number(m[2]) + 65536) % 65536); lewat = uc; } else h += /^(par|line|sect|page|row)$/.test(k) ? '\n' : /^(tab|cell)$/.test(k) ? '\t' : ''; } }
      else if (!buang && (m[3] || m[6])) { var q = m[3] ? lat.decode(new Uint8Array([parseInt(m[3], 16)])) : m[6]; if (lewat) { var l = Math.min(lewat, q.length); q = q.slice(l); lewat -= l; } h += q; }
    }
    var s = this; return Promise.resolve().then(function () { return s.teks(w, h, o, 'Yang tampil hanya teksnya. Unduh untuk melihat tata letak dan gambarnya.'); });
  },
  html: function (w, u, o) {
    var s = this; return Promise.resolve().then(function () { var t = new TextDecoder(u[0] === 0xFF && u[1] === 0xFE ? 'utf-16le' : 'utf-8').decode(u); if (/^\s*MIME/i.test(t)) throw s.galat(); var d = new DOMParser().parseFromString(t.replace(/<\/(p|div|tr|h\d|li)>|<br[^>]*>/gi, '$&\n').replace(/<\/t[dh]>/gi, '$&\t'), 'text/html'); d.querySelectorAll('script,style,title').forEach(function (e) { e.remove(); }); return s.teks(w, d.body.textContent.replace(/[ \t]*\n[ \t\n]*/g, '\n'), o, 'Yang tampil hanya teksnya. Unduh untuk melihat tata letak dan gambarnya.'); });
  },

  /* ---------------------------------------------------------- Excel: satu tabel per sheet */
  BARIS: 5000, KOLOM: 120, CICIL: 200,
  xls: function (w, u, o) {
    var s = this, zipnya = u[0] === 0x50 && u[1] === 0x4B, z = w.clientWidth < 700 ? .92 : 1, z0 = z, kini = null;
    return s.excel().then(function () { return zipnya ? s.zip().then(function () { return JSZip.loadAsync(u); }) : null; }).then(function (zip) {
      var wb = XLSX.read(u, { type: 'array', cellStyles: true, cellFormula: true, cellNF: true, cellHTML: false, sheetRows: s.BARIS + 1, bookVBA: false }), sem = (wb.Workbook || {}).Sheets || [], nama = wb.SheetNames.filter(function (n, i) { var h = wb.Sheets[n]; return h && h['!type'] !== 'chart' && !(sem[i] || {}).Hidden; }); if (!nama.length) throw s.galat();
      var benda = zip && Object.keys(zip.files).some(function (f) { return /^xl\/(charts|media)\/./.test(f); });
      return (zip ? s.gayaXlsx(zip).catch(function () { return {}; }) : Promise.resolve({})).then(function (gaya) {
        var pilih = function (i) { var n = nama[i], t; if (kini) kini.lepas(); return (gaya.sheet ? gaya.sheet(n) : Promise.resolve(null)).catch(function () { return null; }).then(function (g) { t = s.lembarXls(w, wb.Sheets[n], g); kini = t; t.el.style.fontSize = 13 * z + 'px'; w.replaceChildren(t.bungkus); w.scrollTop = w.scrollLeft = 0; o.info(t.jml ? angka(t.jml) + ' baris' : 'Sheet kosong'); o.catatan((t.potong ? 'Yang tampil ' + angka(s.BARIS) + ' baris pertama. ' : '') + (benda ? 'Grafik dan gambar tidak ditampilkan. ' : '') + (t.potong || benda ? 'Unduh untuk melihat semuanya.' : '')); }); };
        return pilih(0).then(function () { o.tab(nama, pilih); return { zoom: function (n) { z = z0 * n; if (kini) kini.el.style.fontSize = 13 * z + 'px'; }, buang: function () { if (kini) kini.lepas(); } }; });
      });
    });
  },
  /** Tebal, miring, perataan, dan warna huruf dibaca langsung dari berkas .xlsx, karena SheetJS hanya memberi warna latar. */
  gayaXlsx: function (zip) {
    var baca = function (f) { var x = zip.file(f); return x ? x.async('string') : Promise.resolve(''); }, dom = function (t) { return new DOMParser().parseFromString(t, 'text/xml'); }, anak = function (e, n) { return e ? Array.prototype.filter.call(e.children, function (c) { return c.localName === n; }) : []; };
    return Promise.all([baca('xl/styles.xml'), baca('xl/workbook.xml'), baca('xl/_rels/workbook.xml.rels')]).then(function (a) {
      if (!a[0]) return {}; var st = dom(a[0]).documentElement, benar = function (e, n) { var x = anak(e, n)[0]; return !!x && x.getAttribute('val') !== '0' && x.getAttribute('val') !== 'false'; };
      var huruf = anak(anak(st, 'fonts')[0], 'font').map(function (f) { var c = anak(f, 'color')[0], rgb = c && c.getAttribute('rgb'), k = Number((anak(f, 'sz')[0] || { getAttribute: function () { return 11; } }).getAttribute('val')) || 11; return (benar(f, 'b') ? 'font-weight:600;' : '') + (benar(f, 'i') ? 'font-style:italic;' : '') + (rgb && /^[0-9a-f]{8}$/i.test(rgb) ? 'color:#' + rgb.slice(2) + ';' : c && c.getAttribute('theme') === '0' ? 'color:#fff;' : '') + (k > 12 || k < 10 ? 'font-size:' + (Math.min(k, 28) / 11).toFixed(2) + 'em;' : ''); });
      var xf = anak(anak(st, 'cellXfs')[0], 'xf').map(function (x) { var l = anak(x, 'alignment')[0], h = l && l.getAttribute('horizontal'), v = l && l.getAttribute('vertical'); return { css: (huruf[Number(x.getAttribute('fontId')) || 0] || '') + (/^(center|right|left|justify)$/.test(h || '') ? 'text-align:' + h + ';' : h === 'centerContinuous' ? 'text-align:center;' : '') + (v === 'center' ? 'vertical-align:middle;' : v === 'top' ? 'vertical-align:top;' : ''), lipat: !!l && l.getAttribute('wrapText') === '1' }; });
      var tuju = {}, rel = {}; anak(dom(a[2]).documentElement, 'Relationship').forEach(function (r) { rel[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); }); anak(anak(dom(a[1]).documentElement, 'sheets')[0], 'sheet').forEach(function (x) { tuju[x.getAttribute('name')] = rel[x.getAttribute('r:id') || x.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')]; });
      return { sheet: function (n) { return baca(tuju[n] || '-').then(function (t) { if (!t || t.length > 2e7) return null; var h = {}, re = /<(?:x:)?c\b([^>]*)>/g, m, r, x; while ((m = re.exec(t))) { r = /\br="([A-Z]+\d+)"/.exec(m[1]); x = /\bs="(\d+)"/.exec(m[1]); if (r && x && xf[x[1]]) h[r[1]] = xf[x[1]]; } return h; }); } };
    });
  },
  lembarXls: function (w, ws, gaya) {
    var s = this, U = XLSX.utils, sel = Object.keys(ws).filter(function (k) { return k.charAt(0) !== '!'; }), R = -1, C = -1, kolom = ws['!cols'] || [], baris = ws['!rows'] || [], gabung = {}, tutup = {};
    sel.forEach(function (k) { var c = ws[k]; if ((c.v == null || c.v === '') && !c.f && !(c.s && c.s.patternType === 'solid')) return; var a = U.decode_cell(k); if (a.r > R) R = a.r; if (a.c > C) C = a.c; });
    (ws['!merges'] || []).forEach(function (m) { if (m.s.r > R || m.s.c > C) return; gabung[m.s.r + '_' + m.s.c] = m; }); C = Math.min(C, s.KOLOM - 1); var penuh = ws['!fullref'] ? U.decode_range(ws['!fullref']).e.r : R, potong = R >= s.BARIS - 1 && penuh > R; R = Math.min(R, s.BARIS - 1);
    var kol = [], i; for (i = 0; i <= C; i++) if (!(kolom[i] || {}).hidden) kol.push(i);
    // tanpa lebar bawaan (misalnya ekspor sistem lain), lebar kolom mengikuti isinya
    var lebar = kol.map(function (c) { var k = kolom[c]; if (k && (k.wpx || k.width)) return Math.min(420, Math.max(14, k.wpx || k.width * 7 + 5)); if (kolom.length) return 64; var n = 6; for (var r = 0; r <= Math.min(R, 120); r++) { var x = ws[U.encode_cell({ r: r, c: c })], t = x && !gabung[r + '_' + c] ? String(x.w || x.v || '') : ''; n = Math.max(n, Math.min(42, t.length)); } return n * 7.2 + 14; });
    var nomor = Math.max(30, String(R + 1).length * 8 + 14), em = function (p) { return (p / 13).toFixed(3) + 'em'; }, t = document.createElement('table'); t.className = 'pt-xls'; t.style.width = em(lebar.reduce(function (a, b) { return a + b; }, nomor));
    t.innerHTML = '<colgroup><col style="width:' + em(nomor) + '">' + lebar.map(function (l) { return '<col style="width:' + em(l) + '">'; }).join('') + '</colgroup><thead><tr><th></th>' + kol.map(function (c) { return '<th scope="col">' + U.encode_col(c) + '</th>'; }).join('') + '</tr></thead><tbody></tbody>';
    var kosong = function (r, c) { if (c > C) return true; var x = ws[U.encode_cell({ r: r, c: c })]; return !tutup[r + '_' + c] && (!x || ((x.v == null || x.v === '') && !x.f)); };
    var satu = function (r) {
      var b = baris[r] || {}; var h = '<tr' + (b.hidden ? ' hidden' : '') + (b.hpx > 22 ? ' style="height:' + em(Math.min(b.hpx, 409)) + '"' : '') + '><th scope="row">' + (r + 1) + '</th>';
      kol.forEach(function (c) {
        if (tutup[r + '_' + c]) return; var al = U.encode_cell({ r: r, c: c }), x = ws[al], m = gabung[r + '_' + c], g = gaya && gaya[al], css = g ? g.css : '', kl = [], at = '', isi = '';
        if (m) { var cs = kol.filter(function (k) { return k >= m.s.c && k <= m.e.c; }).length, er = Math.min(m.e.r, R); for (var a = m.s.r; a <= er; a++) for (var d = m.s.c; d <= Math.min(m.e.c, C); d++) if (a !== r || d !== c) tutup[a + '_' + d] = 1; at = (cs > 1 ? ' colspan="' + cs + '"' : '') + (er > r ? ' rowspan="' + (er - r + 1) + '"' : ''); }
        if (x) {
          var hampa = x.f && (x.t === 'z' || x.v == null); isi = hampa ? '=' + x.f : x.w != null ? x.w : x.v != null ? String(x.v) : '';          // rumus yang belum pernah dihitung ditulis rumusnya, bukan angka 0
          if (hampa) kl.push('f'); else if (x.t === 'n' || x.t === 'd') { kl.push('n'); if (!XLSX.SSF.is_date(x.z || 'General')) isi = isi.replace(/\d[\d.,]*\d/g, function (a) { return a.replace(/[.,]/g, function (q) { return q === ',' ? '.' : ','; }); }); } else if (x.t === 'b' || x.t === 'e') kl.push('c');          // 1,250.50 ditulis 1.250,50
          var fg = x.s && x.s.patternType === 'solid' && x.s.fgColor && x.s.fgColor.rgb; if (fg && /^[0-9a-f]{6,8}$/i.test(fg)) { fg = fg.slice(-6); css += 'background:#' + fg + ';'; if (css.indexOf('color:#') !== 0 && css.indexOf(';color:#') < 0 && parseInt(fg.slice(0, 2), 16) * .3 + parseInt(fg.slice(2, 4), 16) * .59 + parseInt(fg.slice(4), 16) * .11 < 110) css += 'color:#fff;'; }
        }
        if ((g && g.lipat) || /\n/.test(isi)) kl.push('lp'); else if (isi && !m && kl.indexOf('n') < 0 && kosong(r, c + 1)) kl.push('lb');          // teks panjang meluber ke sel kosong di kanannya, seperti di Excel
        h += '<td' + at + (kl.length ? ' class="' + kl.join(' ') + '"' : '') + (css ? ' style="' + css + '"' : '') + '>' + esc(isi) + '</td>';
      }); return h + '</tr>';
    };
    var y = 0, tb = t.tBodies[0], lagi = function () { var h = ''; for (var n = 0; n < s.CICIL && y <= R; n++) h += satu(y++); tb.insertAdjacentHTML('beforeend', h); if (y > R && mata) { mata.disconnect(); ekor.remove(); } }, bungkus = document.createElement('div'), ekor = document.createElement('div'), mata = new IntersectionObserver(function (a) { if (a[0].isIntersecting) { lagi(); if (y <= R) { mata.unobserve(ekor); mata.observe(ekor); } } }, { root: w, rootMargin: '1200px 0px' });
    bungkus.className = 'pt-xls-b'; ekor.style.height = '1px'; bungkus.append(t, ekor); lagi(); if (y <= R) mata.observe(ekor);
    return { el: t, bungkus: bungkus, jml: R + 1, potong: potong, lepas: function () { mata.disconnect(); } };
  }
};
