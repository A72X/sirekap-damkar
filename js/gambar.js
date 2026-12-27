/* ==========================================================================
   gambar.js — gambar siap posting: kolase foto kegiatan dan Kilas Balik Tahunan. (v3.17)
   Dimuat saat pertama dipakai. Gambarnya disusun di HP ini, tidak ada yang dikirim ke server.
   ========================================================================== */
'use strict';
/** Alat gambar bersama. Semua ukuran dalam piksel gambar jadi. */
var Lukis = {
  HURUF: 'Poppins, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  siap: function () { var f = document.fonts, s = this; if (!f || !f.load) return Promise.resolve(); return Promise.race([Promise.all(['400', '500', '700'].map(function (b) { return f.load(b + ' 40px Poppins'); })), jeda(2500)]).catch(function () { }).then(function () { return s; }); },
  huruf: function (g, tebal, px) { g.font = tebal + ' ' + px + 'px ' + this.HURUF; },
  kotak: function (g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
  /** Foto memenuhi kotaknya. gx dan gy menggeser potongannya, -1 sampai 1. */
  foto: function (g, im, k, r, gx, gy) { var iw = im.width, ih = im.height, z = Math.max(k.w / iw, k.h / ih), sw = k.w / z, sh = k.h / z; g.save(); this.kotak(g, k.x, k.y, k.w, k.h, r); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(im, (iw - sw) / 2 * (1 + (gx || 0)), (ih - sh) / 2 * (1 + (gy || 0)), sw, sh, k.x, k.y, k.w, k.h); g.restore(); },
  /** Teks dipecah menjadi baris. Kata yang terlalu panjang ikut dipotong, sisanya diakhiri titik tiga. */
  baris: function (g, t, lebar, maks) {
    var a = [], b = ''; String(t).replace(/\s+/g, ' ').trim().split(' ').forEach(function (k) { while (g.measureText(k).width > lebar && k.length > 1) { var n = k.length; while (n > 1 && g.measureText((b ? b + ' ' : '') + k.slice(0, n)).width > lebar) n--; if (n < 2 && b) { a.push(b); b = ''; continue; } a.push((b ? b + ' ' : '') + k.slice(0, n)); b = ''; k = k.slice(n); } var c = b ? b + ' ' + k : k; if (g.measureText(c).width > lebar) { a.push(b); b = k; } else b = c; }); if (b) a.push(b);
    if (a.length > maks) { a.length = maks; b = a[maks - 1]; while (b && g.measureText(b + '…').width > lebar) b = b.slice(0, -1); a[maks - 1] = b.replace(/[\s,.;:-]+$/, '') + '…'; } return a;
  },
  /** Ukuran huruf terbesar yang muat dalam sejumlah baris. */
  pas: function (g, t, lebar, maks, besar, kecil, tebal) { var px = besar, a; for (; ; px -= 2) { this.huruf(g, tebal || 700, px); a = this.baris(g, t, lebar, 99); if (a.length <= maks || px <= kecil) break; } return { px: px, a: this.baris(g, t, lebar, maks) }; },
  /** Logo aplikasi. Bila Admin memasang logo sendiri, itulah yang dipakai. */
  ambilLogo: function () { var s = this, u = Logo.d ? Logo.d.k : ($('link[rel=apple-touch-icon]') || $('link[rel=icon]') || {}).href || 'img/ikon-192.png'; if (this._lu === u) return Promise.resolve(this._l); return Gambar.img(u).catch(function () { return null; }).then(function (im) { s._lu = u; return s._l = im; }); },
  logo: function (g, x, y, d) { var im = this._l; g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + d / 2, y + d / 2, d / 2, 0, 7); g.fill(); if (im) { var asli = !!Logo.d, p = asli ? d * .1 : 0, r = d - p * 2, z = Math.min(r / im.width, r / im.height); g.beginPath(); g.arc(x + d / 2, y + d / 2, d / 2 - 1, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(im, x + d / 2 - im.width * z / 2, y + d / 2 - im.height * z / 2, im.width * z, im.height * z); } g.restore(); },
  /** Latar berwarna dengan bidang miring, sama dengan kepala aplikasi. */
  latar: function (g, W, H, a, b, putih) { var q = g.createLinearGradient(0, 0, W * .4, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = putih ? 'rgba(20,28,39,.035)' : 'rgba(255,255,255,.055)'; [[.45, .15], [1.05, .62]].forEach(function (p) { g.beginPath(); g.moveTo(W * p[0], 0); g.lineTo(W * (p[0] + .42), 0); g.lineTo(W * (p[1] + .1), H); g.lineTo(W * (p[1] - .32), H); g.fill(); }); },
  instansi: function () { return ((Sesi.boot || {}).set || {}).NAMA_INSTANSI || APP.nama; },
  jadi: function (c) { return new Promise(function (ok, gagal) { c.toBlob(function (b) { if (b) ok(b); else gagal(new Error('Gambar gagal dibuat. Coba lagi.')); }, 'image/jpeg', .92); }); }
};

/** Membagikan gambar lewat menu HP (WhatsApp, Instagram, Facebook). Di komputer gambarnya diunduh. */
var KirimGambar = {
  berkas: function (bl, nama) { return new File([bl], nama + '.jpg', { type: 'image/jpeg' }); },
  bisa: function () { try { return !!(KirimWa.HP && navigator.share && navigator.canShare && navigator.canShare({ files: [this.berkas(new Blob(['x']), 'x')] })); } catch (e) { return false; } },
  kirim: function (bl, nama) { return navigator.share({ files: [this.berkas(bl, nama)] }).catch(function (e) { if (e.name === 'AbortError') return; unduh(bl, nama + '.jpg'); roti('Gambarnya diunduh. Bagikan dari galeri HP Anda.'); }); },
  /** Tombol di kaki lembar. ambil() menjawab {bl, nama} yang sudah jadi, supaya menu berbagi terbuka tepat saat diketuk. */
  tombol: function (ambil) {
    var u = { t: 'Unduh', i: 'download', fn: function () { var h = ambil(); if (h) { unduh(h.bl, h.nama + '.jpg'); roti('Gambar tersimpan di folder unduhan.', 'ok'); } return false; } }; if (!this.bisa()) { u.k = 'utama-b'; u.t = 'Unduh gambar'; return [u]; }
    return [u, { t: 'Bagikan', i: 'share', k: 'utama-b', fn: function () { var h = ambil(); if (h) KirimGambar.kirim(h.bl, h.nama); return false; } }];
  }
};

/* ============================================================ GAMBAR SIAP POSTING */
var GambarPos = {
  MAKS: 9, BENTUK: [['persegi', 'Persegi', 1080, 1080, 'Instagram, Facebook'], ['potret', 'Potret', 1080, 1350, 'Instagram'], ['status', 'Status', 1080, 1920, 'Status WhatsApp, Story']],
  /* Susunan baris. "|" = kolom, "1*1.5" = satu foto dengan tinggi 1,5 kali. */
  SUSUN: { 1: ['1'], 2: ['1,1', '|1,1'], 3: ['1*1.5,2', '|1*1.4,2', '2,1*1.2', '1,1,1', '|1,1,1'], 4: ['2,2', '1*2,3', '|1*2,3', '1,2,1'], 5: ['2*1.2,3', '1*1.6,2,2', '|2,3', '1*2,4'], 6: ['2,2,2', '3,3', '1*1.8,2,3', '|1*1.8,2,3'], 7: ['2,3,2', '1*1.6,3,3', '3,4', '1*1.5,2,2,2'], 8: ['2,3,3', '3,2,3', '2,2,2,2', '1*1.6,3,4'], 9: ['3,3,3', '2,3,4', '1*1.6,2,3,3', '1*1.6,4,4'] },
  kotak: function (pola, k, sela) {
    var kol = pola.charAt(0) === '|', a = pola.replace('|', '').split(',').map(function (x) { var p = x.split('*'); return [Number(p[0]), Number(p[1] || 1)]; }), jml = a.reduce(function (t, x) { return t + x[1]; }, 0), P = kol ? k.w : k.h, L = kol ? k.h : k.w, u = (P - sela * (a.length - 1)) / jml, p = 0, out = [];
    a.forEach(function (x) { var t = u * x[1], l = (L - sela * (x[0] - 1)) / x[0]; for (var i = 0; i < x[0]; i++) out.push(kol ? { x: k.x + p, y: k.y + i * (l + sela), w: t, h: l } : { x: k.x + i * (l + sela), y: k.y + p, w: l, h: t }); p += t + sela; }); return out;
  },
  /** Susunan untuk foto-foto ini, yang paling sedikit memotong foto lebih dulu. */
  urutan: function (im, k) { var s = this; return this.SUSUN[im.length].map(function (p) { return { p: p, n: s.kotak(p, k, 12).reduce(function (t, q, i) { return t + Math.abs(Math.log(q.w / q.h / (im[i].width / im[i].height))) * Math.sqrt(q.w * q.h); }, 0) }; }).sort(function (a, b) { return a.n - b.n; }).map(function (x) { return x.p; }); },
  WARNA: function () { var w = Warna.data(), a = [['tema', 'Warna aplikasi', w[2], w[3]], ['merah', 'Merah', '#B3121D', '#6E0B12'], ['gelap', 'Hitam', '#1D2636', '#0B1020'], ['putih', 'Putih', '#FFFFFF', '#EEF3FC']]; return w[0] === 'merah' ? a.filter(function (x) { return x[0] !== 'merah'; }) : a; },
  /** o: {judul, tgl, foto: [{id, k: id laporan, kecil}]} */
  buka: function (o) {
    var s = this, foto = o.foto.map(function (f, i) { return { id: f.id, k: f.k, pakai: i < (o.semua ? s.MAKS : 4), gx: 0, gy: 0 }; }), st = { b: bacaL('pos_b', 'persegi'), s: 0, w: bacaL('pos_w', 'tema'), logo: true, tgl: true, judul: o.judul }, c = document.createElement('canvas'), siap = null, jam = 0, no = 0, kt = [], tarik = null, nama = NamaBerkas.rapi('Foto ' + o.judul + (o.tgl ? ' - ' + o.tgl : ''));
    var ambil = function () { if (!siap) roti('Tunggu sebentar, gambarnya sedang disusun.'); return siap && { bl: siap, nama: nama }; }, terpakai = function () { return foto.filter(function (f) { return f.pakai; }); };
    var l = lembar({ judul: 'Gambar siap posting', lebar: true, fokus: false, isi: '<div class="gp"><div class="gp-k"><div class="gp-c"></div><p class="ket">Geser fotonya untuk mengatur bagian yang terlihat.</p></div><div class="gp-s"><div class="keping-b" role="group" aria-label="Bentuk gambar">' + this.BENTUK.map(function (b) { return '<button type="button" class="keping" data-b="' + b[0] + '" title="' + b[4] + '">' + b[1] + '</button>'; }).join('') + '<button type="button" class="keping" data-p="susun">' + ik('acak') + 'Ganti susunan</button></div><p class="ket" data-ket></p>' + medan({ n: 'judul', l: 'Judul', t: 'area', v: o.judul, attr: 'maxlength="120" rows="2"' }) + (foto.length > 1 ? '<h3 class="gp-h">Foto yang dipakai <span class="ket" data-n></span></h3><div class="gp-f">' + foto.map(function (f, i) { return '<button type="button" data-f="' + i + '" aria-label="Foto ' + (i + 1) + '"><figure data-foto="' + esc(f.id + '|' + f.k) + '"></figure></button>'; }).join('') + '</div>' : '') + '<div class="gp-w"><span>Warna</span>' + this.WARNA().map(function (w) { return '<button type="button" data-w="' + w[0] + '" style="--c:' + w[2] + '" aria-label="' + w[1] + '"></button>'; }).join('') + '</div><div class="baris-k"><span class="isi-penuh"><b>Logo dan nama instansi</b></span>' + saklar('logo', true, 'Logo dan nama instansi') + '</div>' + (o.tgl ? '<div class="baris-k"><span class="isi-penuh"><b>Tanggal</b></span>' + saklar('tgl', true, 'Tanggal') + '</div>' : '') + '</div></div>',
      tombol: KirimGambar.tombol(ambil), saatTutup: function () { no++; clearTimeout(jam); c.width = c.height = 0; },
      ketik: function (e) { if (e.target.name === 'judul') { st.judul = e.target.value; ulang(150); } },
      klik: function (e) {
        var b = e.target.closest('[data-b],[data-p],[data-f],[data-w],.saklar'); if (!b) return; if (b.dataset.b) { st.b = b.dataset.b; st.s = 0; simpanL('pos_b', st.b); } else if (b.dataset.p) st.s++; else if (b.dataset.w) { st.w = b.dataset.w; simpanL('pos_w', st.w); }
        else if (b.dataset.f) { var f = foto[b.dataset.f], n = terpakai().length; if (f.pakai && n === 1) return roti('Pakai minimal satu foto.'); if (!f.pakai && n >= s.MAKS) return roti('Paling banyak ' + s.MAKS + ' foto dalam satu gambar.', 'err'); f.pakai = !f.pakai; st.s = 0; } else { var v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); st[b.dataset.a] = v; } ulang();
      } });
    var w = $('.gp-c', l.el); w.appendChild(c); c.setAttribute('role', 'img'); Gambar.pasang(l.badan);
    var tandai = function () { var n = terpakai().length, b = s.BENTUK.filter(function (x) { return x[0] === st.b; })[0], t = $('[data-n]', l.el); $$('[data-b]', l.el).forEach(function (x) { var a = x.dataset.b === st.b; x.classList.toggle('aktif', a); x.setAttribute('aria-pressed', a); }); $$('[data-w]', l.el).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.w === st.w); }); $$('[data-f]', l.el).forEach(function (x) { x.setAttribute('aria-pressed', foto[x.dataset.f].pakai); }); $('[data-ket]', l.el).textContent = 'Cocok untuk ' + b[4].replace(/, ([^,]*)$/, ' dan $1') + '.'; if (t) t.textContent = n + ' dari ' + foto.length; $('[data-p=susun]', l.el).disabled = s.SUSUN[n].length < 2; c.setAttribute('aria-label', 'Gambar ' + n + ' foto dengan judul ' + st.judul); };
    /** Foto penuhnya diambil sekali, lalu dipakai terus selama lembar ini terbuka. */
    var ulang = function (tunda) {
      var n = ++no; siap = null; tandai(); clearTimeout(jam); jam = setTimeout(function () {
        var a = terpakai(); if (a.some(function (f) { return !f.im; })) w.classList.add('muat'); Promise.all([Lukis.siap(), Lukis.ambilLogo()].concat(a.map(function (f) { return f.im || Gambar.penuh(f.id, f.k).then(function (d) { return Gambar.img(d); }).then(function (im) { f.im = im; }); }))).then(function () { if (n !== no) return; w.classList.remove('muat'); s.lukis(c, st, a, o.tgl, kt); if (!tarik) return Lukis.jadi(c).then(function (b) { if (n === no) siap = b; }); }).catch(function (e) { if (n !== no) return; w.classList.remove('muat'); roti(e.message, 'err'); });
      }, tunda || 0);
    };
    var titik = function (e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };
    c.addEventListener('pointerdown', function (e) { var p = titik(e), a = terpakai(), i; for (i = 0; i < kt.length; i++) if (a[i] && a[i].im && p[0] >= kt[i].x && p[0] <= kt[i].x + kt[i].w && p[1] >= kt[i].y && p[1] <= kt[i].y + kt[i].h) { tarik = { f: a[i], k: kt[i], p: p, gx: a[i].gx, gy: a[i].gy }; try { c.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); return; } });
    c.addEventListener('pointermove', function (e) { if (!tarik) return; var p = titik(e), k = tarik.k, f = tarik.f, z = Math.max(k.w / f.im.width, k.h / f.im.height), lx = f.im.width * z - k.w, ly = f.im.height * z - k.h, bt = function (v) { return Math.max(-1, Math.min(1, v)); }; if (lx > 1) f.gx = bt(tarik.gx - (p[0] - tarik.p[0]) / lx * 2); if (ly > 1) f.gy = bt(tarik.gy - (p[1] - tarik.p[1]) / ly * 2); siap = null; s.lukis(c, st, terpakai(), o.tgl, kt); });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { if (tarik) { tarik = null; ulang(80); } }); }); ulang();
  },
  lukis: function (c, st, a, tanggal, kt) {
    var B = this.BENTUK.filter(function (x) { return x[0] === st.b; })[0] || this.BENTUK[0], W = B[2], H = B[3], g = c.getContext('2d'), w = this.WARNA().filter(function (x) { return x[0] === st.w; })[0] || this.WARNA()[0], putih = w[0] === 'putih', p = 44, atas = st.b === 'status' ? 150 : p, bawah = st.b === 'status' ? 190 : p, teks = putih ? '#141C27' : '#fff', redup = putih ? '#4A5266' : 'rgba(255,255,255,.86)';
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } Lukis.latar(g, W, H, w[2], w[3], putih);
    var j = String(st.judul || '').trim(), T = j ? Lukis.pas(g, j, W - p * 2, 3, st.b === 'status' ? 66 : 56, 38) : null, tt = T ? T.a.length * T.px * 1.2 : 0, info = (st.logo ? 1 : 0) + (st.tgl && tanggal ? 1 : 0), ti = st.logo ? 84 : info ? 40 : 0, blok = (T ? 34 + tt : 0) + (info ? 26 + ti : 0), area = { x: p, y: atas, w: W - p * 2, h: H - atas - bawah - blok };
    var im = a.map(function (f) { return f.im; }), pola = this.urutan(im, area), k = this.kotak(pola[st.s % pola.length], area, 12); kt.length = 0; k.forEach(function (q, i) { kt.push(q); Lukis.foto(g, im[i], q, 26, a[i].gx, a[i].gy); });
    var y = area.y + area.h; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; if (T) { y += 34; Lukis.huruf(g, 700, T.px); g.fillStyle = teks; T.a.forEach(function (b, i) { g.fillText(b, p, y + T.px * (.92 + i * 1.2)); }); y += tt; }
    if (!info) return; y += 26; var x = p; if (st.logo) { Lukis.logo(g, p, y, 84); x += 106; var n = Lukis.pas(g, Lukis.instansi(), W - x - p, 1, 30, 22); g.fillStyle = teks; Lukis.huruf(g, 700, n.px); g.fillText(n.a[0], x, y + (st.tgl && tanggal ? 35 : 52)); }
    if (st.tgl && tanggal) { Lukis.huruf(g, 500, 27); g.fillStyle = redup; g.fillText(tanggal, x, y + (st.logo ? 71 : 30)); }
  }
};

/* ============================================================ KILAS BALIK TAHUNAN */
var GambarKilas = {
  W: 1080, H: 1920,
  kalimat: function (d) { return d.sibuk ? 'Bulan tersibuk ' + BLN[d.sibuk.b] + ', ' + angka(d.sibuk.n) + ' kegiatan' : ''; },
  /** o: {foto: [gambar], skp: true/false} */
  lukis: function (c, d, o) {
    var W = this.W, H = this.H, g = c.getContext('2d'), w = Warna.data(), p = 64, L = W - p * 2, emas = '#FFD166', redup = 'rgba(255,255,255,.84)', y; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    Lukis.latar(g, W, H, w[2], w[3]); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    var panel = function (x, y, l, t) { Lukis.kotak(g, x, y, l, t, 32); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }, tulis = function (t, x, y, tebal, px, warna, rata) { Lukis.huruf(g, tebal, px); g.fillStyle = warna || '#fff'; g.textAlign = rata || 'left'; g.fillText(t, x, y); g.textAlign = 'left'; }, muat = function (t, l, px) { Lukis.huruf(g, 700, px); return Lukis.baris(g, t, l, 1)[0] || ''; };
    var foto = (o.foto || []).slice(0, 3), skp = o.skp && d.skp ? Math.round(d.skp.isi / d.skp.kerja * 100) : null;
    Lukis.logo(g, p, 92, 92); var n = Lukis.pas(g, Lukis.instansi(), L - 116, 1, 30, 22); tulis(n.a[0], p + 116, 132, 700, n.px); tulis(APP.nama, p + 116, 170, 500, 26, redup);
    tulis('Kilas Balik', p, 296, 700, 62, emas); tulis(d.tahun, p - 8, 486, 700, 220); if (d.jalan) tulis('sampai ' + tgl(d.hari, 1), W - p, 296, 500, 27, redup, 'right');
    var nm = Lukis.pas(g, d.orang.nama, L, 1, 58, 36); tulis(nm.a[0], p, 582, 700, nm.px); var jb = [d.orang.regu, d.orang.jabatan].filter(Boolean).join(' • '); if (jb) { Lukis.huruf(g, 500, 30); tulis(Lukis.baris(g, jb, L, 1)[0], p, 628, 500, 30, redup); }
    /* tiga atau empat angka */
    var A = [[d.total, 'kegiatan'], [d.foto, 'foto'], [d.aktif, 'hari bertugas']].concat(skp === null ? [] : [[skp + '%', 'SKP terisi']]), s = 20, l = (L - s * (A.length - 1)) / A.length; y = 668; A.forEach(function (a, i) { var x = p + i * (l + s), t = typeof a[0] === 'number' ? angka(a[0]) : a[0], z = Lukis.pas(g, t, l - 32, 1, 78, 40); panel(x, y, l, 172); tulis(z.a[0], x + l / 2, y + 92, 700, z.px, '#fff', 'center'); tulis(a[1], x + l / 2, y + 138, 500, A.length > 3 ? 25 : 28, redup, 'center'); });
    /* batang 12 bulan */
    y = 868; var th = foto.length ? 356 : 470, mx = Math.max.apply(0, d.bulan.concat([1])), lb = (L - 72) / 12, dasar = y + th - 60, tg = th - 172; panel(p, y, L, th); tulis(this.kalimat(d), p + 36, y + 56, 700, 32); d.bulan.forEach(function (v, i) { var x = p + 36 + i * lb, h = v ? Math.max(10, v / mx * tg) : 5, puncak = d.sibuk && i === d.sibuk.b; Lukis.kotak(g, x + 8, dasar - h, lb - 16, h, 10); g.fillStyle = puncak ? emas : v ? 'rgba(255,255,255,.78)' : 'rgba(255,255,255,.26)'; g.fill(); if (v) tulis(String(v), x + lb / 2, dasar - h - 10, 700, 23, puncak ? emas : '#fff', 'center'); tulis(BLN[i].slice(0, 3), x + lb / 2, dasar + 36, 500, 22, redup, 'center'); });
    y += th + 24; if (foto.length) { var lf = (L - 16 * (foto.length - 1)) / foto.length; foto.forEach(function (im, i) { Lukis.foto(g, im, { x: p + i * (lf + 16), y: y, w: lf, h: 268 }, 26); }); y += 292; }
    /* jenis kegiatan terbanyak */
    var jn = d.jenis.slice(0, foto.length ? 3 : 4), tj = 78 + jn.length * 52, mj = jn.length ? jn[0][1] : 1; if (jn.length) { panel(p, y, L, tj); tulis('Paling sering', p + 36, y + 52, 700, 30, emas); jn.forEach(function (j, i) { var b = y + 98 + i * 52; tulis(muat(j[0], 400, 28), p + 36, b, 500, 28); Lukis.kotak(g, p + 460, b - 20, L - 460 - 130, 20, 10); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); Lukis.kotak(g, p + 460, b - 20, Math.max(20, (L - 590) * j[1] / mj), 20, 10); g.fillStyle = '#fff'; g.fill(); tulis(angka(j[1]), W - p - 36, b + 1, 700, 28, '#fff', 'right'); }); y += tj + 24; }
    var lebih = d.lalu && d.total > d.lalu ? angka(d.total - d.lalu) + ' kegiatan lebih banyak dari ' + (d.tahun - 1) : d.ramai ? 'Hari terpadat ' + tgl(d.ramai.t, 1) + ', ' + d.ramai.n + ' kegiatan' : d.pertama ? 'Dimulai ' + tgl(d.pertama.t, 1) : ''; var ak = H - 84; if (lebih && y + 70 < ak - 30) { tulis(lebih, p, Math.min(y + 48, ak - 56), 500, 30, '#fff'); } tulis('Pantang pulang sebelum padam', p, ak, 700, 32, emas);
  },
  teks: function (d) { return 'Kilas Balik ' + d.tahun + ' ' + d.orang.nama + ': ' + angka(d.total) + ' kegiatan, ' + angka(d.foto) + ' foto, ' + angka(d.aktif) + ' hari bertugas. ' + this.kalimat(d) + '.'; }
};
