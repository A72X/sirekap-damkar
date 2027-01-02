/* bukti-isi.js — isi Bukti Dukung SKP (v3.29), khusus Admin: nama kegiatan, kalimat, keterangan foto, saran RHK, dan pembagian berkasnya.
   Semua dikerjakan dengan aturan tetap dari judul dan tanggal laporan. Tidak memakai AI, jadi tidak ada limit. Dimuat bersama bukti.js.
   W (pekerjaan) = { keg: [{i, r: RHK, k: laporan, nama, kal, f: [{g: foto, k, n, c: keterangan}], d: [{g: berkas, n: nama, s: 0 bila terpisah}]}],
                     buang: [id], tg: {id: tanggal}, srt: {id: 1|0 satu halaman penuh}, op: {oto, yakin, mode}, rh: [RHK yang dipakai] } */
'use strict';
var BuktiIsi = (function () {
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function dua(n) { return ('0' + n).slice(-2); }
  function urai(t) { var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(t || ''); return m ? { y: +m[1], b: +m[2], h: m[3] ? +m[3] : 0 } : null; }
  function hari(t) { var m = urai(t); return m ? HARI[new Date(m.y, m.b - 1, m.h || 1).getDay()] : ''; }
  function tglP(t) { var m = urai(t); return m ? (m.h ? m.h + ' ' : '') + BULAN[m.b - 1] + ' ' + m.y : ''; }
  function tglHari(t) { return hari(t) + ', ' + tglP(t); }
  /** Judul kelompok foto: Kam, 3 Des */
  function tglS(t) { var m = urai(t); return m ? hari(t).slice(0, 3) + ', ' + m.h + ' ' + BULAN[m.b - 1].slice(0, 3) : 'Tanpa tanggal'; }
  function besar(s) { s = String(s || '').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function gabung(a) { return a.length < 2 ? a.join('') : a.length === 2 ? a.join(' dan ') : a.slice(0, -1).join(', ') + ', dan ' + a[a.length - 1]; }

  /* ------------------------------------------------------------ nama kegiatan dari bunyi RHK */
  var UBAH = { terlaksana: 'Pelaksanaan', tertata: 'Penataan', terselenggara: 'Penyelenggaraan', tersusun: 'Penyusunan', tersedia: 'Penyediaan', terpelihara: 'Pemeliharaan', terawat: 'Perawatan', terlayani: 'Pelayanan', terkelola: 'Pengelolaan', terwujud: 'Perwujudan', tercipta: 'Penciptaan', terlatih: 'Pelatihan', tertangani: 'Penanganan', terbina: 'Pembinaan', tercapai: 'Pencapaian', terpenuhi: 'Pemenuhan', terjaga: 'Penjagaan', terjamin: 'Penjaminan', tersampaikan: 'Penyampaian', terlaporkan: 'Pelaporan', terlapor: 'Pelaporan', terperiksa: 'Pemeriksaan', terbersihkan: 'Pembersihan', terpantau: 'Pemantauan', termonitor: 'Pemantauan', terlindungi: 'Perlindungan', terselamatkan: 'Penyelamatan', terpadamkan: 'Pemadaman', tercatat: 'Pencatatan', terarsip: 'Pengarsipan', terarsipkan: 'Pengarsipan', terdata: 'Pendataan', terbentuk: 'Pembentukan', terbangun: 'Pembangunan', terkendali: 'Pengendalian', tercegah: 'Pencegahan', terdistribusi: 'Pendistribusian', terdistribusikan: 'Pendistribusian', terkirim: 'Pengiriman', terdokumentasi: 'Pendokumentasian', terdokumentasikan: 'Pendokumentasian', terinventarisasi: 'Inventarisasi', terinventarisir: 'Inventarisasi', teridentifikasi: 'Identifikasi', terkoordinasi: 'Koordinasi', terkoordinasikan: 'Koordinasi', tersosialisasi: 'Sosialisasi', tersosialisasikan: 'Sosialisasi', terevaluasi: 'Evaluasi', terverifikasi: 'Verifikasi', terlengkapi: 'Kelengkapan', meningkat: 'Peningkatan', menurun: 'Penurunan', optimal: 'Optimalisasi', siap: 'Penyiapan',
    melaksanakan: 'Pelaksanaan', menyusun: 'Penyusunan', menyelenggarakan: 'Penyelenggaraan', mengelola: 'Pengelolaan', menyiapkan: 'Penyiapan', menyediakan: 'Penyediaan', memelihara: 'Pemeliharaan', merawat: 'Perawatan', melayani: 'Pelayanan', menata: 'Penataan', memeriksa: 'Pemeriksaan', memantau: 'Pemantauan', membersihkan: 'Pembersihan', menangani: 'Penanganan', memadamkan: 'Pemadaman', menyelamatkan: 'Penyelamatan', melatih: 'Pelatihan', membina: 'Pembinaan', meningkatkan: 'Peningkatan', menyampaikan: 'Penyampaian', melaporkan: 'Pelaporan', mencatat: 'Pencatatan', mendata: 'Pendataan', mengarsipkan: 'Pengarsipan', mengoordinasikan: 'Koordinasi', mengkoordinasikan: 'Koordinasi', mendokumentasikan: 'Pendokumentasian', membuat: 'Pembuatan', menjaga: 'Penjagaan', mengikuti: 'Keikutsertaan dalam', melakukan: '', mengevaluasi: 'Evaluasi', menginventarisasi: 'Inventarisasi', menyosialisasikan: 'Sosialisasi', mensosialisasikan: 'Sosialisasi', membantu: 'Bantuan' };
  function potongKata(t, n) { t = String(t || '').trim(); if (t.length <= n) return t; t = t.slice(0, n + 1).replace(/\s+\S*$/, ''); return t.replace(/[\s,;.:-]+$/, '').replace(/\s+(dan|di|ke|dari|yang|untuk|pada|dengan|dalam|serta|atau)$/i, ''); }
  function namaDari(rhk) {
    var t = String(rhk || '').replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '').trim(), m = /^([A-Za-z]+)\b\s*(.*)$/.exec(t), k, x; if (!m) return besar(t); k = m[1].toLowerCase(); x = k.replace(/nya$/, '');
    if (Object.prototype.hasOwnProperty.call(UBAH, x) && (x !== k || /^(me|di|ter)/.test(k))) t = (UBAH[x] + ' ' + m[2]).trim();          // "Terlaksananya pelatihan": kata bendanya sudah ada, cukup itu
    x = t.replace(/\s+(dengan|sesuai|secara|dalam rangka|guna|agar|sehingga|sebagaimana|berdasarkan|paling|tepat waktu)\b.*$/i, ''); if (x.split(' ').length > 1) t = x;          // ekor seperti "sesuai standar" tidak perlu ada di nama kegiatan
    t = t.replace(/^Pelaksanaan (?=(pel?|pem|pen|peng|peny|sosialisasi|simulasi|koordinasi|evaluasi|inventarisasi|kegiatan)[a-z]*(an|si)\b)/i, ''); return besar(potongKata(t, 90)) || 'Kegiatan';
  }

  /* ------------------------------------------------------------ saran RHK: kata yang sama antara laporan dan RHK */
  var SEPI = ' yang dengan untuk pada dari dalam atau oleh serta kegiatan pelaksanaan laksana terlaksana tersedia secara sesuai tahun bulan hari laporan jenis lain lainnya para setiap seluruh kota kabupaten dinas kantor tugas ';
  var KERABAT = [['bakar', 'padam', 'api'], ['selamat', 'evakuasi', 'rescue', 'tawon', 'ular', 'hewan', 'animal', 'tolong'], ['simulasi', 'latih', 'diklat', 'bimtek', 'drill'], ['sosialisasi', 'suluh', 'edukasi', 'cegah'], ['piket', 'siaga', 'jaga', 'patroli', 'pos'], ['apel', 'upacara', 'disiplin', 'senam', 'bugar', 'jasmani', 'olahraga'], ['pelihara', 'rawat', 'alat', 'kendara', 'armada', 'mobil', 'cuci', 'selang', 'apar', 'sarana', 'prasarana', 'bersih'], ['rapat', 'koordinasi', 'notulen', 'briefing'], ['surat', 'arsip', 'berkas', 'dokumen', 'administrasi', 'rekap', 'data'], ['periksa', 'inspeksi', 'gedung', 'proteksi', 'hidran', 'hydrant']];
  function pangkal(w) { var a = w; w = w.replace(/(nya|lah|kah)$/, '').replace(/^(memper|diper|keter|penye|menye|peng|meng|peny|meny|pem|mem|pen|men|per|ber|ter|pe|me|di|ke|se)(?=.{4})/, '').replace(/(kan|an|i)$/, ''); return w.length > 2 ? w : a; }
  function kata(t) {
    var ada = {}; (String(t || '').toLowerCase().replace(/non[- ]?kebakaran/g, 'penyelamatan').replace(/\bpemadam\b( kebakaran)?/g, ' ').match(/[a-z]{3,}/g) || []).forEach(function (w) { if (SEPI.indexOf(' ' + w + ' ') > -1) return; var p = pangkal(w); if (SEPI.indexOf(' ' + p + ' ') > -1) return; ada[p] = 2; KERABAT.forEach(function (g, i) { if (g.some(function (x) { return p.indexOf(x) > -1 || (x.length > 3 && w.indexOf(x) > -1); })) ada['#' + i] = 1; }); }); return ada;
  }
  /** Nomor RHK yang paling mungkin, atau -1 bila tidak ada yang cukup cocok. */
  function saran(teks, rhk) {
    var a = kata(teks), skor = rhk.map(function (r) { var b = kata(r.t), n = 0; Object.keys(b).forEach(function (k) { if (a[k]) n += b[k] === 2 ? 3 : 2; else if (k.charAt(0) !== '#' && k.length > 4 && Object.keys(a).some(function (x) { return x.length > 4 && (x.indexOf(k) === 0 || k.indexOf(x) === 0); })) n += 2; }); return n; }), m = Math.max.apply(0, skor.concat(0));
    return m > 0 && skor.filter(function (x) { return x === m; }).length === 1 ? skor.indexOf(m) : -1;
  }

  /* ------------------------------------------------------------ mengisi sendiri dari pasangan sebelumnya (v3.32)
     ingat = {milik: [[judul, jenis, id RHK, bunyi RHK, berapa kali]], umum: [...]} dari bukti.ingat, yang terbaru di atas. */
  function polos(t) { return (String(t || '').toLowerCase().replace(/\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|senin|selasa|rabu|kamis|jumat|sabtu|minggu|laporan|kegiatan|tanggal|tahun|bulan|hari)\b/g, ' ').match(/[a-z\u00c0-\u024f]+/g) || []).join(' '); }
  /** 0 sampai 1: seberapa sama kata dua judul, tanpa melihat angka dan tanggalnya. */
  function mirip(a, b) { var x = Object.keys(kata(a)).filter(function (k) { return k.charAt(0) !== '#'; }), y = kata(b), ny = Object.keys(y).filter(function (k) { return k.charAt(0) !== '#'; }).length, n; if (!x.length || !ny) return 0; n = x.filter(function (k) { return y[k]; }).length; return n / (x.length + ny - n); }
  /** Judul laporan ini dulu masuk ke RHK mana. {r: nomor RHK atau -1, dari: 'ingat' | 'umum' | 'kata' | ''} */
  function pasangan(lap, R, ingat) {
    var j = polos(lap.judul), no = {}, hasil = null, ke = function (x) { var i = no['i' + x[2]]; if (x[2] && i !== undefined && polos(R[i].t) === polos(x[3])) return i; i = no['t' + polos(x[3])]; return i === undefined ? -1 : i; };
    R.forEach(function (r, i) { if (r.lama) return; no['i' + r.i] = i; var t = 't' + polos(r.t); if (no[t] === undefined) no[t] = i; }); ingat = ingat || {};
    [['milik', 'ingat'], ['umum', 'umum']].some(function (q) {
      var a = (ingat[q[0]] || []).map(function (x) { return { x: x, r: ke(x) }; }).filter(function (o) { return o.r > -1; }), b, m = 0, js = {}, k; if (!a.length) return false;
      b = j ? a.filter(function (o) { return polos(o.x[0]) === j; }) : []; if (b.length) { if (q[0] === 'umum') b.sort(function (u, v) { return v.x[4] - u.x[4]; }); hasil = { r: b[0].r, dari: q[1] }; return true; }          // milik sendiri: yang terbaru menang; dari anggota lain: yang paling sering
      b = null; a.forEach(function (o) { var s = mirip(o.x[0], lap.judul); if (s > m) { m = s; b = o; } }); if (b && m >= .6) { hasil = { r: b.r, dari: q[1] }; return true; }
      if (q[0] === 'milik' && lap.jenis && polos(lap.jenis) !== j) { a.forEach(function (o) { if (polos(o.x[1]) === polos(lap.jenis)) js[o.r] = (js[o.r] || 0) + o.x[4]; }); k = Object.keys(js); if (k.length === 1 && js[k[0]] > 1) { hasil = { r: +k[0], dari: q[1] }; return true; } } return false;
    });
    if (hasil) return hasil; var s = saran([lap.judul, lap.jenis, lap.gol, lap.ur].join(' '), R); return { r: s, dari: s < 0 ? '' : 'kata' };
  }
  /** Semua foto dan berkas yang belum masuk RHK mana pun dimasukkan sendiri. sisa = yang tidak dikenali, dikelompokkan per laporan. */
  function otomatis(W, I, per, R, ingat) {
    var pk = dipakai(W), bu = {}, klp = {}, urut = [], h = { n: 0, ingat: 0, umum: 0, kata: 0, sisa: [] }; W.buang.forEach(function (g) { bu[g] = 1; });
    Object.keys(I).forEach(function (g) { if (pk[g] || bu[g]) return; var x = I[g], l = x.lap, k = l ? l.id : 'x' + g; if (!klp[k]) { klp[k] = { id: k, lap: l || { judul: x.n || '', jenis: '', gol: '', ur: '' }, tgl: x.tgl || '', g: [], berkas: !l }; urut.push(k); } klp[k].g.push(g); });
    urut.forEach(function (k) { var o = klp[k], p = R.length ? pasangan(o.lap, R, ingat) : { r: -1 }; if (p.r < 0) { h.sisa.push(o); return; } masuk(W, I, per, R[p.r].i, o.g); h.n += o.g.length; h[p.dari] += o.g.length; });
    h.sisa.sort(function (a, b) { return a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : 0; }); return h;
  }

  /* ------------------------------------------------------------ kalimat dan keterangan */
  /** I = {id: {tgl, yakin, ket, lap, n, e, srt}} semua foto dan berkas. per = yyyy-mm atau yyyy-mm-dd. */
  function tanggal(W, I, per, g) { var x = I[g] || {}, t = (W.tg || {})[g]; if (t) return { t: t, y: 1 }; if (!x.tgl) return { t: per.length > 7 ? per : '', y: per.length > 7 ? 1 : 0 }; return { t: x.tgl, y: x.yakin || (W.op || {}).yakin ? 1 : 0 }; }
  function penuh(W, I, g) { var s = (W.srt || {})[g]; return s === undefined ? !!(I[g] || {}).srt : !!s; }
  function namaKeg(k, I, rhk) { if (k.nama) return k.nama; var l = k.k && (k.f || []).map(function (f) { return I[f.g] && I[f.g].lap; }).filter(function (x) { return x && x.id === k.k; })[0]; return l && l.judul ? besar(potongKata(String(l.judul).replace(/\s+/g, ' ').replace(/^laporan\s+(kegiatan\s+)?/i, ''), 110)) : namaDari(rhk ? rhk.t : ''); }
  function namaDok(d, I) { return d.n || String((I[d.g] || {}).n || 'Dokumen').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function waktu(k, W, I, per) {
    var a = {}, ragu = false, l; (k.f || []).forEach(function (f) { var x = tanggal(W, I, per, f.g); if (x.y && x.t) a[x.t] = 1; else ragu = true; }); l = Object.keys(a).sort();
    if (!l.length) return per.length > 7 && !ragu ? 'pada ' + tglHari(per) : per.length > 7 && !(k.f || []).length ? 'pada ' + tglHari(per) : 'pada bulan ' + tglP(per.slice(0, 7)); if (l.length === 1) return 'pada ' + tglHari(l[0]);
    var b = l.map(function (t) { return t.slice(0, 7); }); if (b[0] !== b[b.length - 1]) return 'pada ' + tglP(l[0]) + ' sampai ' + tglP(l[l.length - 1]); if (l.length > 5) return 'pada ' + Number(l[0].slice(8)) + ' sampai ' + tglP(l[l.length - 1]);
    return 'pada tanggal ' + gabung(l.map(function (t) { return String(Number(t.slice(8))); })) + ' ' + tglP(b[0]);
  }
  function kalimat(k, W, I, per, rhk) {
    var s = 0, n = 0, b = []; (k.f || []).forEach(function (f) { if (penuh(W, I, f.g)) s++; else n++; }); if (n) b.push(n + ' foto kegiatan'); if (s) b.push(s + ' foto dokumen'); (k.d || []).slice(0, 6).forEach(function (d) { b.push('dokumen "' + namaDok(d, I) + '"'); }); if ((k.d || []).length > 6) b.push((k.d.length - 6) + ' dokumen lainnya');
    return namaKeg(k, I, rhk) + ' dilaksanakan ' + waktu(k, W, I, per) + '.' + (b.length ? ' Buktinya berupa ' + gabung(b) + '.' : '');
  }
  /** Keterangan satu foto tanpa nomornya. */
  function ketFoto(f, k, W, I, per, rhk) {
    var x = I[f.g] || {}, t = tanggal(W, I, per, f.g), w = t.y && t.t ? tglP(t.t) : tglP(per), oto = (W.op || {}).oto !== 0; if (f.c) return f.c; if (!oto) return ''; return (x.ket ? String(x.ket).replace(/[.\s]+$/, '') : namaKeg(k, I, rhk)) + ', ' + w;
  }

  /* ------------------------------------------------------------ memasukkan, memindahkan, dan merapikan */
  function idKeg(W) { var n = 1, a = {}; W.keg.forEach(function (k) { a[k.i] = 1; }); while (a['k' + n]) n++; return 'k' + n; }
  function kosong() { return { keg: [], buang: [], tg: {}, srt: {}, op: { oto: 1, yakin: 0, mode: 'rhk' }, rh: [] }; }
  /** Isi dari server atau perangkat, dipastikan bentuknya benar. */
  function rapi(o) {
    var W = kosong(), obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }, pk = {}; o = obj(o);
    (Array.isArray(o.keg) ? o.keg : []).forEach(function (k) {
      k = obj(k); if (!k.r) return; var y = { i: String(k.i || ''), r: String(k.r), k: String(k.k || ''), nama: String(k.nama || ''), kal: String(k.kal || ''), f: [], d: [] }; if (!y.i || W.keg.some(function (z) { return z.i === y.i; })) y.i = idKeg(W);
      (Array.isArray(k.f) ? k.f : []).forEach(function (f) { if (!f || !f.g || pk[f.g]) return; pk[f.g] = 1; var z = { g: String(f.g), k: String(f.k || ''), n: Number(f.n) || 0 }; if (f.c) z.c = String(f.c); y.f.push(z); });
      (Array.isArray(k.d) ? k.d : []).forEach(function (f) { if (!f || !f.g || pk[f.g]) return; pk[f.g] = 1; var z = { g: String(f.g) }; if (f.n) z.n = String(f.n); if (f.s === 0) z.s = 0; y.d.push(z); }); if (y.f.length || y.d.length) W.keg.push(y);
    });
    W.buang = (Array.isArray(o.buang) ? o.buang : []).map(String); W.tg = Object.assign({}, obj(o.tg)); W.srt = Object.assign({}, obj(o.srt)); Object.assign(W.op, obj(o.op)); W.rh = (Array.isArray(o.rh) ? o.rh : []).filter(function (r) { return r && r.i && r.t; }); return W;
  }
  function dipakai(W) { var a = {}; W.keg.forEach(function (k) { k.f.concat(k.d).forEach(function (f) { a[f.g] = k.i; }); }); return a; }
  function urutFoto(k, W, I, per) { k.f.forEach(function (f, i) { f._u = tanggal(W, I, per, f.g).t + '|' + f.k + '|' + ('000' + f.n).slice(-4) + '|' + ('0000' + i).slice(-5); }); k.f.sort(function (a, b) { return a._u < b._u ? -1 : a._u > b._u ? 1 : 0; }); k.f.forEach(function (f) { delete f._u; }); }
  /** Pilihan masuk ke satu RHK. Foto dari laporan yang sama menjadi satu kegiatan, supaya judul dan tanggalnya tepat. */
  function masuk(W, I, per, r, ids) {
    var kena = [], foto = ids.filter(function (g) { return I[g] && I[g].j === 'f'; }), dok = ids.filter(function (g) { return I[g] && I[g].j === 'd'; }), cari = function (fn) { return W.keg.filter(function (k) { return k.r === r && fn(k); }); }, baru = function (l) { var k = { i: idKeg(W), r: r, k: l, nama: '', kal: '', f: [], d: [] }; W.keg.push(k); return k; }; keluar(W, ids);
    foto.forEach(function (g) { var x = I[g], l = x.lap ? x.lap.id : '', k = cari(function (q) { return q.k === l && q.f.length; })[0] || cari(function (q) { return !q.f.length; })[0]; if (k && !k.f.length) k.k = l; k = k || baru(l); k.f.push({ g: g, k: l, n: x.no || 0 }); if (kena.indexOf(k) < 0) kena.push(k); });
    if (dok.length) { var t = kena[0] || cari(function () { return true; }).slice(-1)[0] || baru(''); dok.forEach(function (g) { t.d.push({ g: g }); }); if (kena.indexOf(t) < 0) kena.push(t); }
    kena.forEach(function (k) { urutFoto(k, W, I, per); }); return kena;
  }
  function keluar(W, ids) { W.keg.forEach(function (k) { k.f = k.f.filter(function (f) { return ids.indexOf(f.g) < 0; }); k.d = k.d.filter(function (f) { return ids.indexOf(f.g) < 0; }); }); W.keg = W.keg.filter(function (k) { return k.f.length || k.d.length; }); }
  function satukan(W, I, per, r) { var a = W.keg.filter(function (k) { return k.r === r; }), u = a[0]; if (a.length < 2) return; a.slice(1).forEach(function (k) { u.f = u.f.concat(k.f); u.d = u.d.concat(k.d); u.nama = u.nama || k.nama; u.kal = ''; }); u.k = ''; W.keg = W.keg.filter(function (k) { return k.r !== r || k === u; }); urutFoto(u, W, I, per); }
  function pisahLaporan(W, I, per, r) { var ids = []; W.keg.forEach(function (k) { if (k.r === r) ids = ids.concat(k.f.map(function (f) { return f.g; })); }); var ket = {}, dok = []; W.keg.forEach(function (k) { if (k.r !== r) return; k.f.forEach(function (f) { if (f.c) ket[f.g] = f.c; }); dok = dok.concat(k.d); }); W.keg = W.keg.filter(function (k) { return k.r !== r; }); var a = masuk(W, I, per, r, ids); a.forEach(function (k) { k.f.forEach(function (f) { if (ket[f.g]) f.c = ket[f.g]; }); }); if (a[0]) a[0].d = a[0].d.concat(dok); }
  /** Foto yang diedit di Live Preview mendapat ID baru; dikenali lagi dari laporan dan urutannya. Yang sudah dihapus dikeluarkan. */
  function cocokkan(W, I) {
    var peta = {}, pk = dipakai(W), hilang = 0; Object.keys(I).forEach(function (g) { var x = I[g]; if (x.lap) peta[x.lap.id + '|' + (x.no || 0)] = g; });
    W.keg.forEach(function (k) { k.f = k.f.filter(function (f) { if (I[f.g]) return true; var g = f.k && peta[f.k + '|' + f.n]; if (g && !pk[g]) { ['tg', 'srt'].forEach(function (o) { if (W[o][f.g] !== undefined) W[o][g] = W[o][f.g]; }); pk[g] = 1; f.g = g; return true; } hilang++; return false; }); k.d = k.d.filter(function (f) { if (I[f.g]) return true; hilang++; return false; }); }); W.keg = W.keg.filter(function (k) { return k.f.length || k.d.length; }); return hilang;
  }

  /* ------------------------------------------------------------ pembagian berkas */
  var PDFKAN = { pdf: 1, docx: 1, xls: 1, xlsx: 1 };
  function berkasNama(s) { return String(s || '').replace(/[\u0000-\u001f:"*?<>|]/g, ' ').replace(/\s*[\\\/]\s*/g, '-').replace(/\s+/g, ' ').replace(/^[.\s]+|[.\s-]+$/g, ''); }
  function labelPer(per) { return tglP(per); }
  /**
   * Daftar berkas yang akan dibuat: [{nama, ext, jenis: 'pdf'|'asli', bag: [{no, rhk, keg: [..]}], foto, dok, g: berkas asli}].
   * rhk = urutan RHK; tiap keg di sini salinan yang hanya memuat foto dan dokumen untuk berkas itu.
   */
  function rencana(W, I, per, rhk, orang) {
    var mode = (W.op || {}).mode || 'rhk', out = [], lbl = labelPer(per), pakai = {}, salin = function (k, f, d) { return { i: k.i, r: k.r, k: k.k, nama: k.nama, kal: k.kal, f: f || k.f, d: d || k.d }; };
    var tambah = function (awal, nama, akhir, bag) { var n = berkasNama(awal + potongKata(nama, 80) + akhir), j = 2, x = n; while (pakai[(x + '.pdf').toLowerCase()]) x = n + ' (' + j++ + ')'; pakai[(x + '.pdf').toLowerCase()] = 1; var f = 0, d = 0; bag.forEach(function (b) { b.keg.forEach(function (k) { f += k.f.length; d += k.d.length; }); }); out.push({ nama: x, ext: 'pdf', jenis: 'pdf', bag: bag, foto: f, dok: d, keg: bag.reduce(function (q, b) { return q + b.keg.length; }, 0) }); };
    var sendiri = function (no, k, d) { var x = I[d.g] || {}, pdf = PDFKAN[x.e], n = berkasNama(no + ' ' + potongKata(namaDok(d, I), 90)), j = 2, e = pdf ? 'pdf' : x.e || 'bin', y = n; while (pakai[(y + '.' + e).toLowerCase()]) y = n + ' (' + j++ + ')'; pakai[(y + '.' + e).toLowerCase()] = 1; out.push({ nama: y, ext: e, jenis: pdf ? 'dok' : 'asli', g: d.g, foto: 0, dok: 1, keg: 0, rhk: k.r }); };
    var satu = function (d) { return d.s !== 0 && PDFKAN[(I[d.g] || {}).e]; }, bagian = rhk.map(function (r, i) { return { no: i + 1, rhk: r, keg: W.keg.filter(function (k) { return k.r === r.i; }) }; }).filter(function (b) { return b.keg.length; }), lepas = [];
    bagian = bagian.map(function (b) { return { no: b.no, rhk: b.rhk, keg: b.keg.map(function (k) { k.d.forEach(function (d) { if (!satu(d)) lepas.push([b.no, k, d]); }); return salin(k, k.f, k.d.filter(satu)); }) }; });
    var nomor = {}, no = function (n) { nomor[n] = (nomor[n] || 0) + 1; return n + '.' + nomor[n]; }, isi = function (b) { return { no: b.no, rhk: b.rhk, keg: b.keg.filter(function (k) { return k.f.length || k.d.length; }) }; }, ada = bagian.map(isi).filter(function (b) { return b.keg.length; });
    if (mode === 'satu') { if (ada.length) tambah('Bukti Dukung SKP ', orang || '', ' ' + lbl, ada); }
    else if (mode === 'tanggal' && per.length < 8) {
      var t = {}; ada.forEach(function (b) { b.keg.forEach(function (k) { var g = {}; k.f.forEach(function (f) { var x = tanggal(W, I, per, f.g).t || '9999'; (g[x] = g[x] || []).push(f); }); var l = Object.keys(g).sort(); if (!l.length) { l = ['9999']; g['9999'] = []; } l.forEach(function (x, i) { var s = t[x] = t[x] || []; var q = s.filter(function (z) { return z.no === b.no; })[0]; if (!q) s.push(q = { no: b.no, rhk: b.rhk, keg: [] }); q.keg.push(salin(k, g[x], i ? [] : k.d)); }); }); });
      Object.keys(t).sort().forEach(function (x) { tambah(x === '9999' ? 'Tanpa tanggal ' : x + ' ', 'Bukti Dukung ' + (orang || ''), '', t[x]); out[out.length - 1].per = x === '9999' ? per : x; });
    } else if (mode === 'keg') ada.forEach(function (b) { b.keg.forEach(function (k) { tambah(no(b.no) + ' ', namaKeg(k, I, b.rhk), ' ' + lbl, [{ no: b.no, rhk: b.rhk, keg: [k] }]); }); });
    else ada.forEach(function (b) { tambah(no(b.no) + ' ', b.keg.length === 1 ? namaKeg(b.keg[0], I, b.rhk) : namaDari(b.rhk.t), ' ' + lbl, [b]); });
    lepas.forEach(function (x) { sendiri(no(x[0]), x[1], x[2]); }); return out.sort(function (a, b) { var n = function (x) { var m = /^(\d+)\.(\d+)/.exec(x.nama); return m ? m[1] * 1000 + +m[2] : -1; }, p = n(a), q = n(b); return p < 0 || q < 0 ? 0 : p - q; });
  }
  /** Pekerjaan harian digabung menjadi susunan bulanan. Yang sudah dipakai di bulanan tidak dimasukkan dua kali. */
  function gabungHarian(W, hr) { var n = 0; hr.forEach(function (h) { var D = rapi(h.isi), pk = dipakai(W); D.keg.forEach(function (k) { k.f = k.f.filter(function (f) { return !pk[f.g]; }); k.d = k.d.filter(function (f) { return !pk[f.g]; }); if (!k.f.length && !k.d.length) return; k.i = idKeg(W); W.keg.push(k); k.f.concat(k.d).forEach(function (f) { ['tg', 'srt'].forEach(function (o) { if (D[o][f.g] !== undefined && W[o][f.g] === undefined) W[o][f.g] = D[o][f.g]; }); }); n++; }); D.rh.forEach(function (r) { if (!W.rh.some(function (x) { return x.i === r.i; })) W.rh.push(r); }); }); return n; }

  return { BULAN: BULAN, tglP: tglP, tglHari: tglHari, tglS: tglS, hari: hari, dua: dua, namaDari: namaDari, saran: saran, pasangan: pasangan, otomatis: otomatis, tanggal: tanggal, penuh: penuh, namaKeg: namaKeg, namaDok: namaDok, kalimat: kalimat, ketFoto: ketFoto, kosong: kosong, rapi: rapi, dipakai: dipakai, masuk: masuk, keluar: keluar, satukan: satukan, pisahLaporan: pisahLaporan, cocokkan: cocokkan, rencana: rencana, gabungHarian: gabungHarian, labelPer: labelPer, PDFKAN: PDFKAN, idKeg: idKeg, urutFoto: urutFoto, potongKata: potongKata };
})();
if (typeof module !== 'undefined') module.exports = BuktiIsi;
