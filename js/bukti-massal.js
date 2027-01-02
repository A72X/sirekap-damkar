/* bukti-massal.js — Bukti Dukung SKP beberapa anggota sekaligus (v3.32), khusus Admin. Diunduh hanya saat dibuka.
   Foto tiap anggota dimasukkan ke RHK-nya menurut pekerjaan bulan-bulan sebelumnya (bukti.ingat), lalu PDF semua anggota yang dipilih
   dibuat di perangkat ini dan disimpan ke folder Drive masing-masing. Susunan yang sudah dikerjakan Admin tidak diubah, hanya ditambah. */
'use strict';
var BuktiMassal = (function () {
  var B = BuktiIsi, A = BuktiSkp.alat, M = null, JALUR = 3;
  function css() {
    if ($('#bm-css')) return; var s = document.createElement('style'); s.id = 'bm-css'; s.textContent = '.bm-g{display:grid;gap:10px;margin-top:12px}@media(min-width:900px){.bm-g{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}.bm-r{background:var(--kartu);border-radius:16px;box-shadow:var(--bayang);padding:12px 14px;min-width:0}.bm-r.y{box-shadow:0 0 0 2px var(--tb),var(--bayang)}.bm-p{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:44px}.bm-p .isi-penuh{min-width:0}.bm-p b{display:block;font-weight:600;overflow-wrap:anywhere}.bm-r.t .bm-p{cursor:default;opacity:.75}'
      + '.bm-k{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.bm-k span{display:inline-flex;align-items:center;gap:5px;border-radius:99px;padding:3px 10px;font-size:calc(12px*var(--h));line-height:calc(18px*var(--h));font-weight:500;background:var(--isian);color:var(--teks2)}.bm-k .ik{font-size:calc(14px*var(--h))}.bm-k .h{background:var(--hijau-muda);color:#134d0a}.bm-k .a{background:var(--ambar-muda);color:#5c3900}.bm-k .m{background:var(--merah-muda);color:#7a0a0a}.gelap .bm-k .h{color:#aef09f}.gelap .bm-k .a{color:#ffd596}.gelap .bm-k .m{color:#ffc1bc}'
      + '.bm-s{border-top:1px solid var(--garis);margin-top:10px;padding-top:8px}.bm-s label{display:block;padding:6px 0}.bm-s label span{display:block;font-size:calc(13px*var(--h));line-height:calc(18px*var(--h));margin-bottom:5px;overflow-wrap:anywhere}.bm-s small{color:var(--abu)}.bm-s .isian{min-height:44px;width:100%;padding:8px 34px 8px 12px;font-size:calc(16px*var(--h));text-overflow:ellipsis}@media(min-width:700px){.bm-s .isian{font-size:calc(14px*var(--h))}}.bm-t{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:6px}.bm-j{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 14px;margin-top:16px}.bm-j b{font-weight:600}'; document.head.appendChild(s);
  }
  function per() { return M.per; }
  function hr() { return M.per.length > 7; }
  function baru(r) { return { id: r.id, nama: r.nama, regu: r.regu, jab: r.jab, ft: r.ft + (r.tt || 0), rhk: r.rhk, n: r.n || 0, jadi: r.jadi || '', st: '', pilih: false }; }
  function bisa(r) { return !!r.ft || !!r.n; }
  function buka(c) {
    css(); A.css(); var p = A.sahPer(c.q.p) || A.sahPer(bacaL('bukti_per', '')) || hariIni().slice(0, 7); pergi();
    return API.panggil('bukti.list', { per: p }).then(function (d) {
      M = { per: p, rows: d.rows.map(baru), mode: '', batal: false, ingat: null, antre: [], jalan: 0, el: c.el, mati: false }; M.rows.sort(function (a, b) { return bisa(b) - bisa(a) || a.nama.localeCompare(b.nama); });
      M.rows.forEach(function (r) { r.pilih = bisa(r) && !!r.rhk && !r.jadi; });
      c.el.innerHTML = '<div class="bd bm"><section class="kartu"><p class="ket" style="margin-bottom:12px">Foto tiap anggota dimasukkan ke RHK-nya menurut pekerjaan sebelumnya. Periksa sebentar, lalu simpan semuanya sekali tekan.</p>' + A.perIsian(p) + '</section><div class="bm-j"><b id="bm-n" role="status"></b><button type="button" class="bd-t" data-a="x" data-x="semua"></button></div><div class="bm-g" id="bm-g">' + M.rows.map(function (r) { return '<article class="bm-r" data-o="' + esc(r.id) + '"></article>'; }).join('') + '</div><div class="bd-p" id="bm-p" role="region" aria-label="Simpan PDF"></div></div>'; M.rows.forEach(gambar);
    });
  }
  function siap(c) { if (!M) return; M.el = c.el; hitung(); c.el.addEventListener('change', ganti); M.rows.forEach(function (r) { if (r.pilih) antre(r); }); }
  function pergi() { if (M) { M.mati = true; M.batal = true; } M = null; document.documentElement.classList.remove('bd-on'); }
  function cari(id) { return M.rows.filter(function (r) { return r.id === id; })[0]; }

  /* ------------------------------------------------------------ menyiapkan satu anggota */
  function antre(r) { if (r.st || M.antre.indexOf(r) > -1) return; r.st = 'tunggu'; M.antre.push(r); gambar(r); lagi(); }
  function lagi() {
    var m = M; if (!m || m.mati) return; while (m.jalan < JALUR && m.antre.length) (function (r) { m.jalan++; siapkan(r, m).then(function () { m.jalan--; if (M !== m) return; gambar(r); hitung(); lagi(); }); })(m.antre.shift());
  }
  /** Pasangan kegiatan dan RHK diminta sekali untuk semua anggota. */
  function ingatan(m) { return m.ingat = m.ingat || API.panggil('bukti.ingat', { uid: m.rows.filter(bisa).map(function (r) { return r.id; }), per: m.per }, { diam: true }).catch(function (e) { m.ingat = null; throw e; }); }
  function siapkan(r, m) {
    return Promise.all([API.panggil('bukti.buka', { uid: r.id, per: m.per }, { diam: true }), A.semuaFoto(r.id, m.per), ingatan(m)]).then(function (a) {
      var d = a[0], I = {}, lok, W; A.barangGaleri(a[1], I); if (d.titip) A.barangGaleri([d.titip], I, 1); d.berkas.forEach(function (b) { I[b.id] = A.barangBerkas(b); });
      var x = { uid: r.id, per: m.per, orang: d.orang, rhk: d.rhk, I: I, ubah: d.kerja ? d.kerja.ubah : '', R: [] }; W = B.rapi(d.kerja ? d.kerja.isi : null); lok = bacaL(A.kunciL(x), null); if (lok && lok.isi) { if (lok.ubah !== x.ubah) { r.st = 'bentrok'; r.D = null; return; } W = B.rapi(lok.isi); x.kotor = 1; } x.W = W;
      r.gen = !d.rhk && d.gen[0] ? d.gen[0] : null; r.D = x; r.jadi = d.kerja ? d.kerja.jadi : ''; if (!d.rhk) { r.st = 'rhk'; return; }
      A.rhk(x); B.cocokkan(W, I); isi(r, a[2]); r.st = 'siap';
    }, function (e) { r.st = 'gagal'; r.ket = e.message; });
  }
  function isi(r, ing) { var x = r.D; r.h = B.otomatis(x.W, x.I, x.per, x.R, { milik: ing.orang[r.id] || [], umum: ing.umum }); if (r.h.n) x.kotor = 1; r.h.sisa.forEach(function (s) { s.ke = ''; }); }
  function jumlah(r) { var f = 0, d = 0, rk = {}; r.D.W.keg.forEach(function (k) { f += k.f.length; d += k.d.length; rk[k.r] = 1; }); return { f: f, d: d, r: Object.keys(rk).length }; }
  function siapSimpan(r) { return r.pilih && r.st === 'siap' && r.D.W.keg.length > 0; }

  /* ------------------------------------------------------------ menggambar */
  function kp(t, k, i) { return '<span class="' + (k || '') + '">' + (i ? ik(i) : '') + esc(t) + '</span>'; }
  function gambar(r) {
    var w = M && $('[data-o="' + r.id + '"]', M.el), k = [], s = '', t = [], j, ke = 'bukti-isi?u=' + encodeURIComponent(r.id) + '&amp;p=' + per(); if (!w) return; w.className = 'bm-r' + (r.pilih ? ' y' : '') + (bisa(r) ? '' : ' t');
    if (r.hasil) k.push(r.hasil === 'ok' ? kp(r.nf + ' PDF tersimpan di Drive', 'h', 'cloud_done') : kp('Gagal: ' + r.hasil, 'm', 'warning'));
    if (!bisa(r)) k.push(kp('Belum ada foto')); else if (!r.st) { k.push(kp(r.ft ? angka(r.ft) + ' foto' : 'Ada susunan')); if (!r.rhk) k.push(kp('RHK belum diisi', 'a')); } else if (r.st === 'tunggu') k.push(kp('Memeriksa foto…', '', 'sync')); else if (r.st === 'gagal') { k.push(kp(r.ket, 'm', 'warning')); t.push('<button type="button" class="bd-t" data-a="x" data-x="lagi">Coba lagi</button>'); }
    else if (r.st === 'bentrok') k.push(kp('Ada perubahan yang belum tersimpan. Buka dulu pekerjaannya.', 'a', 'warning'));
    else if (r.st === 'rhk') { k.push(kp('RHK belum diisi', 'a', 'warning')); if (r.gen) t.push('<button type="button" class="bd-t" data-a="x" data-x="gen">Pakai ' + r.gen.rhk.length + ' RHK dari Generator SKP</button>'); }
    else {
      j = jumlah(r); k.push(j.f + j.d ? kp([j.f ? j.f + ' foto' : '', j.d ? j.d + ' dokumen' : ''].filter(Boolean).join(' dan ') + ' di ' + j.r + ' RHK', 'h', 'check') : kp('Belum ada yang masuk RHK', 'a')); var b = r.h.sisa.filter(function (x) { return !x.ke; }); if (b.length) k.push(kp(b.length + ' kegiatan belum dikenali', 'a'));
      if (r.h.sisa.length) s = '<div class="bm-s">' + (r.buka ? r.h.sisa.map(function (x, i) { return '<label><span>' + esc(x.lap.judul || 'Tanpa judul') + ' <small>' + [x.tgl ? tgl(x.tgl) : '', x.g.length + (x.berkas && r.D.I[x.g[0]].j === 'd' ? ' berkas' : ' foto')].filter(Boolean).join(' • ') + '</small></span><select class="isian" data-i="ke" data-n="' + i + '" aria-label="RHK untuk ' + esc(x.lap.judul || 'kegiatan ini') + '"><option value="">Tidak ikut</option>' + r.D.R.map(function (q, n) { return q.lama ? '' : '<option value="' + q.i + '"' + (q.i === x.ke ? ' selected' : '') + '>' + (n + 1) + '. ' + esc(B.potongKata(q.t, 90)) + '</option>'; }).join('') + '</select></label>'; }).join('') : '') + '<button type="button" class="bd-t" data-a="x" data-x="sisa" aria-expanded="' + !!r.buka + '">' + (r.buka ? 'Tutup' : 'Pilih RHK untuk ' + r.h.sisa.length + ' kegiatan') + '</button></div>';
    }
    if (r.jadi && r.hasil !== 'ok') k.push(kp('Sudah dikirim ' + tgl(r.jadi))); t.push('<a class="bd-t" role="link" tabindex="0" data-ke="' + ke + '">' + (r.st === 'rhk' || (!r.st && !r.rhk) ? 'Isi RHK' : 'Buka dan atur') + '</a>');
    w.innerHTML = '<label class="bm-p"><input type="checkbox" class="cek" data-i="pilih"' + (r.pilih ? ' checked' : '') + (bisa(r) ? '' : ' disabled') + '><span class="bulat kcl">' + esc(inisial(r.nama)) + '</span><span class="isi-penuh"><b>' + esc(r.nama) + '</b><small class="ket">' + esc([r.regu, r.jab].filter(Boolean).join(' • ')) + '</small></span></label><div class="bm-k">' + k.join('') + '</div>' + s + (bisa(r) ? '<div class="bm-t">' + t.join('') + '</div>' : '');
  }
  function hitung() {
    if (!M) return; var a = M.rows.filter(bisa), y = a.filter(function (r) { return r.pilih; }), s = y.filter(siapSimpan), t = y.filter(function (r) { return r.st === 'tunggu'; }).length, e = $('#bm-n', M.el), b = $('[data-x=semua]', M.el), w = $('#bm-p', M.el); if (!e) return;
    e.textContent = a.length ? y.length + ' dari ' + a.length + ' anggota dipilih' : 'Belum ada foto ' + (hr() ? 'pada tanggal ini' : 'di bulan ini'); b.hidden = !a.length; b.textContent = y.length === a.length ? 'Kosongkan pilihan' : 'Pilih semua'; w.hidden = !a.length; document.documentElement.classList.toggle('bd-on', !w.hidden);
    var lain = y.length - s.length - t, op = [['', 'Seperti biasanya'], ['rhk', '1 file per RHK'], ['keg', '1 file per kegiatan'], ['satu', '1 file saja']]; w.innerHTML = '<div class="bd-pb"><span class="bd-psn" role="status"><b>' + (t ? 'Memeriksa ' + t + ' anggota…' : s.length ? s.length + ' anggota siap disimpan.' : y.length ? 'Belum ada yang siap.' : 'Pilih anggotanya dulu.') + '</b>' + (lain ? ' ' + lain + ' anggota perlu dilengkapi, jadi dilewati.' : '') + '</span>' + (s.length ? '<label>Tiap anggota <select class="isian" data-i="mode" aria-label="Pembagian file">' + op.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === M.mode ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' : '') + '</div><button type="button" class="btn utama-b b" data-a="x" data-x="simpan"' + (s.length && !t ? '' : ' disabled') + '>' + ik('cloud_upload') + 'Simpan PDF ' + (s.length ? s.length + ' anggota' : '') + ' ke Drive</button>';
  }

  /* ------------------------------------------------------------ tekan dan ganti */
  function baris(e) { var w = e.closest('[data-o]'); return w && cari(w.dataset.o); }
  function pindah(p) { if (p === per()) return; simpanL('bukti_per', p); (Simpanan.bukti = Simpanan.bukti || {}).per = p; Router.ganti('bukti-massal?p=' + p); }
  function tekan(x, b) {
    if (!M) return; var r = baris(b), v = b.dataset.v, a;
    if (x === 'mode') return pindah(v === 'h' ? (hr() ? per() : per() === hariIni().slice(0, 7) ? hariIni() : per() + '-01') : per().slice(0, 7)); if (x === 'geser') return pindah(A.geser(per(), Number(v)));
    if (x === 'semua') { a = M.rows.filter(bisa); var y = !a.every(function (q) { return q.pilih; }); a.forEach(function (q) { q.pilih = y; if (y) antre(q); gambar(q); }); return hitung(); }
    if (x === 'sisa') { r.buka = !r.buka; gambar(r); return $('[data-x=sisa]', $('[data-o="' + r.id + '"]', M.el)).focus({ preventScroll: true }); } if (x === 'lagi') { r.st = ''; antre(r); return hitung(); } if (x === 'gen') return pakaiGen(r, b); if (x === 'simpan') return simpan(M.rows.filter(siapSimpan));
  }
  function ganti(e) {
    if (!M) return; var t = e.target, r = baris(t); if (t.closest('.bd-per')) return pindah(A.bacaPer(e, per())); if (t.dataset.i === 'mode') { M.mode = t.value; return; }
    if (t.dataset.i === 'pilih') { r.pilih = t.checked; if (r.pilih) antre(r); gambar(r); hitung(); var c = $('[data-i=pilih]', $('[data-o="' + r.id + '"]', M.el)); if (c) c.focus({ preventScroll: true }); return; }
    if (t.dataset.i === 'ke') { var s = r.h.sisa[t.dataset.n], x = r.D; s.ke = t.value; if (s.ke) B.masuk(x.W, x.I, x.per, s.ke, s.g); else B.keluar(x.W, s.g); x.kotor = 1; gambar(r); hitung(); var q = $('[data-n="' + t.dataset.n + '"]', $('[data-o="' + r.id + '"]', M.el)); if (q) q.focus({ preventScroll: true }); }
  }
  function pakaiGen(r, b) {
    var m = M, g = r.gen, o = r.D.orang; b.classList.add('sibuk'); T('bukti.rhk', { uid: r.id, nama: o.nama, jabatan: o.jabatan || g.jabatan, unit: g.unit, rhk: g.rhk.map(function (t) { return { i: '', t: t }; }) }, { netral: true }).then(function (x) { return ingatan(m).then(function (ing) { if (M !== m) return; r.D.rhk = x; r.rhk = x.rhk.length; r.gen = null; A.rhk(r.D); isi(r, ing); r.st = 'siap'; r.pilih = true; gambar(r); hitung(); }); }).catch(function (e) { b.classList.remove('sibuk'); roti(e.message, 'err'); });
  }

  /* ------------------------------------------------------------ PDF semua anggota, satu per satu */
  /** Foto surat dicetak satu halaman penuh, jadi harus dikenali dulu seperti di halaman satu anggota. */
  function kenali(x) { var a = []; x.W.keg.forEach(function (k) { k.f.forEach(function (f) { var y = x.I[f.g]; if (y && y.srt === undefined) a.push([f.g, y]); }); }); var lagi = function () { if (!a.length) return Promise.resolve(); return Promise.all(a.splice(0, 12).map(function (q) { return (q[1].lap ? Gambar.kecil(q[0], q[1].k) : A.penuh(q[1])).then(function (v) { return v ? BuktiSkp.suratkah(v) : 0; }).then(function (s) { q[1].srt = s; }, function () { q[1].srt = 0; }); })).then(lagi); }; return lagi(); }
  function susunan(r) { var x = r.D; x.W.rh = x.R.filter(function (q) { return x.W.keg.some(function (k) { return k.r === q.i; }); }).map(function (q) { return { i: q.i, t: q.t }; }); if (M.mode && x.W.op.mode !== M.mode) { x.W.op.mode = M.mode; x.kotor = 1; } if (!x.kotor && x.ubah) return Promise.resolve(); return API.panggil('bukti.simpan', { uid: x.uid, per: x.per, isi: x.W, ubah: x.ubah }, { diam: true, netral: true }).then(function (h) { x.ubah = h.ubah; x.kotor = 0; simpanL(A.kunciL(x), null); }); }
  function satu(r, m, maju) {
    var x = r.D, kir = uid('k'), batal = function () { return m.batal; }, h, i = 0, henti = function () { if (m.batal) throw new GalatApi('BATAL', 'Dihentikan.'); };
    return susunan(r).then(function () { henti(); return kenali(x); }).then(function () { henti(); return BuktiPdf.buat({ rencana: B.rencana(x.W, x.I, x.per, x.R, x.rhk.nama), W: x.W, I: x.I, per: x.per, orang: { nama: x.rhk.nama, jabatan: x.rhk.jabatan, unit: x.rhk.unit }, foto: A.penuh, berkas: A.isiBerkas, batal: batal, maju: function (n, t) { maju(n / t * .6, 'Menyusun foto ' + Math.min(n + 1, t) + ' dari ' + t); } }); }).then(function (o) {
      h = o.f; if (!h.length) throw new GalatApi('VALIDATION', 'tidak ada yang bisa dijadikan PDF'); var besar = h.filter(function (f) { return f.blob.size > A.TAHAN; })[0]; if (besar) throw new GalatApi('VALIDATION', 'PDF lebih dari 20 MB, pilih 1 file per kegiatan');
      var kirim = function () { henti(); if (i >= h.length) return null; var f = h[i], id = uid('hsl-'); maju(.6 + .4 * i / h.length, 'Menyimpan PDF ' + (i + 1) + ' dari ' + h.length); return A.unggah('bukti.kirim', id, f.blob, { uid: x.uid, per: x.per, nama: f.nama + '.' + f.ext, kiriman: kir, akhir: i === h.length - 1 ? 1 : 0 }, function (p) { maju(.6 + .4 * (i + p) / h.length, 'Menyimpan PDF ' + (i + 1) + ' dari ' + h.length); }).then(function (q) { r.jadi = q.jadi || r.jadi; f.blob = null; i++; return kirim(); }); }; return kirim();
    }).then(function () { r.nf = h.length; r.hasil = 'ok'; r.pilih = false; }, function (e) { if (e && e.code === 'BATAL') throw e; if (!(e instanceof GalatApi)) console.warn(e); r.hasil = e.code === 'BENTROK' ? 'sedang diubah di perangkat lain' : e.message || 'PDF belum bisa dibuat'; if (e.code === 'BENTROK') r.st = ''; if (e.code === 'JARINGAN') throw e; });
  }
  function simpan(a) {
    var m = M, n = a.length, i = 0, mulai = Date.now(), jaga = null, putus = ''; if (!n) return; if (navigator.onLine === false) return roti('Anda sedang offline. PDF baru bisa disimpan setelah ada sinyal.', 'err'); m.batal = false; a.forEach(function (r) { r.hasil = ''; });
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (k) { jaga = k; }, function () { }); } catch (e) { }          // layar HP tidak mati di tengah jalan
    var tulis = function (p, ket) { if (!a[i]) return; Layar.isi({ persen: (i + p) / n * 100, lembar: 1, judul: a[i].nama, ket: 'Anggota ' + (i + 1) + ' dari ' + n + '. ' + ket + '.', tombol: [{ t: m.batal ? 'Menghentikan…' : 'Berhenti', k: 'tembus', fn: function () { m.batal = true; tulis(p, ket); } }] }); };
    var lagi = function () { if (i >= n || m.batal) return Promise.resolve(); tulis(0, 'Menyiapkan'); return satu(a[i], m, tulis).then(function () { i++; return lagi(); }); };
    Layar.buka({ persen: 0, lembar: 1, judul: 'Menyiapkan PDF', ket: 'Mohon tunggu.' }); muatAdmin('bukti-pdf').then(lagi).catch(function (e) { putus = e.code === 'BATAL' ? '' : e.message; }).then(function () {
      if (jaga) jaga.release().catch(function () { }); var ok = a.filter(function (r) { return r.hasil === 'ok'; }).length, gg = a.filter(function (r) { return r.hasil && r.hasil !== 'ok'; }), belum = n - ok - gg.length; m.batal = false; if (M !== m) return Layar.tutup(); m.rows.forEach(gambar); hitung(); if (m.rows.some(function (r) { return !r.st && r.pilih; })) m.rows.forEach(function (r) { if (!r.st && r.pilih) antre(r); });
      if (ok === n) return Layar.isi({ jenis: 'ok', persen: 100, judul: n + ' anggota selesai', ket: 'PDF bukti dukung masuk ke folder masing-masing di Google Drive, dalam ' + lama(Date.now() - mulai) + '.', tombol: [{ t: 'Selesai', i: 'check', k: 'putih', fn: function () { Layar.tutup(); } }] });
      Layar.isi({ jenis: 'jeda', ikon: ok ? 'check' : 'warning', persen: ok / n * 100, judul: ok + ' dari ' + n + ' anggota selesai', ket: putus ? putus + ' Yang sudah selesai tetap tersimpan.' : gg.length ? gg.length + ' anggota gagal: ' + gg.slice(0, 3).map(function (r) { return r.nama + ' (' + r.hasil + ')'; }).join(', ') + '.' : 'Dihentikan. Yang sudah selesai tetap tersimpan.', tombol: [{ t: 'Lanjutkan ' + (belum + gg.length) + ' anggota', i: 'refresh', k: 'putih', fn: function () { Layar.tutup(); var s = a.filter(siapSimpan); if (s.length) simpan(s); } }, { t: 'Tutup', k: 'tembus', fn: function () { Layar.tutup(); } }] });
    });
  }
  function lama(ms) { var d = Math.max(1, Math.round(ms / 1000)); return d < 60 ? d + ' detik' : Math.round(d / 60) + ' menit'; }
  return { buka: buka, siap: siap, pergi: pergi, tekan: tekan, _uji: function () { return M; } };
})();
