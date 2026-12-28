/* gen-saran.js — rekomendasi otomatis Generator SKP (v3.21), khusus Admin. Dimuat bersama gen-skp.js.
   Dihitung di perangkat ini dari isi SKP dan jumlah laporan, tanpa AI, jadi langsung tampil dan tidak memakai kuota.
   - Pendekatan: PermenPANRB 6/2022 membolehkan kuantitatif atau kualitatif. Yang disarankan mengikuti jabatan, uraian tugas, dan target RHK.
   - Jenis rencana aksi bulanan di e-Kinerja BKN: Trajectory bila jumlahnya sudah bisa ditentukan sejak awal bulan,
     Non Trajectory bila jumlahnya tidak pasti atau pekerjaannya bertahap.
   Semuanya hanya saran dan selalu bisa diganti Admin. */
var GenSaran = (function () {
  'use strict';
  var PIKET = 10;          // perkiraan hari piket sebulan untuk tiga regu yang bergantian 24 jam

  /* ------------------------------------------------------------ pendekatan */
  var UKUR = [[/[pm]adam|kebakaran/i, 'pemadaman'], [/[sy]elamat|evakuasi/i, 'penyelamatan'], [/piket|siaga|patroli/i, 'piket'], [/latih|apel/i, 'latihan'], [/[pm]eriksa|[pm]elihara|rawat/i, 'pemeriksaan alat'], [/[sy]uluh|sosialisasi|edukasi/i, 'penyuluhan'], [/mengemudi|sopir|supir|operator|pompa/i, 'mengemudi'], [/catat|rekap|arsip|surat|lapor/i, 'pencatatan'], [/inspeksi|bangunan/i, 'inspeksi bangunan']];
  var URAI = [[/oordina/i, 'koordinasi'], [/kebijakan|rumus/i, 'perumusan kebijakan'], [/analis|telaah|kaji/i, 'analisis'], [/bina|bimbing/i, 'pembinaan'], [/strateg|[kg]embang/i, 'pengembangan'], [/evaluasi/i, 'evaluasi'], [/saran|masukan|nasihat/i, 'pemberian saran']];
  var PIMPIN = /kepala (dinas|bidang|badan|bagian|seksi|sub|uptd|upt|satuan)|\bka(bid|si|dis|subbag|bag)\b|sekretaris|analis|perencana|penelaah|koordinator|widyaiswara/i;
  function terukur(t) { return /\d|%|\b(setiap|tiap|seluruh|semua|minimal|maksimal|paling|sesuai (standar|jadwal|ketentuan|rencana|batas))\b/i.test(t || ''); }
  function gabung(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1]; }
  /** Hasil: {p: 'KUANTITATIF' | 'KUALITATIF', al: alasan}. d boleh belum punya RHK. */
  function pendekatan(d) {
    var t = (d.jabatan || '') + ' ' + (d.tugas || ''), ambil = function (a) { return a.filter(function (x) { return x[0].test(t); }).map(function (x) { return x[1]; }); }, u = ambil(UKUR), r = ambil(URAI), pim = PIMPIN.test(d.jabatan || ''), n = { petugas: 2, operator: 2 }[d.kel] || 1, l = r.length + (pim ? 3 : 0), isi = (d.rhk || []).filter(function (x) { return (x.rhk || '').trim() && (x.ind || []).some(function (y) { return (y[2] || '').trim(); }); }), ada = isi.filter(function (x) { return x.ind.some(function (y) { return terukur(y[2]); }); }).length;
    n += u.length; if (isi.length) { if (ada * 2 >= isi.length) n++; else l += 3 + u.length; }
    if (l > n) return { p: 'KUALITATIF', al: isi.length && ada * 2 < isi.length ? 'Sebagian besar target RHK-nya tidak berupa angka, jadi lebih pas dijelaskan dalam satu kalimat ukuran keberhasilan.' : 'Tugasnya lebih banyak ' + (r.length ? gabung(r.slice(0, 3)) : 'memimpin dan mengarahkan') + ', jadi lebih pas dijelaskan dalam satu kalimat ukuran keberhasilan.' };
    return { p: 'KUANTITATIF', al: isi.length && ada * 2 >= isi.length ? ada + ' dari ' + isi.length + ' RHK punya target yang bisa dihitung.' : u.length ? 'Tugas ' + gabung(u.slice(0, 3)) + ' bisa dihitung jumlah, persentase, atau waktunya.' : 'Tugasnya bisa dihitung jumlah, persentase, atau waktunya.' };
  }

  /* ------------------------------------------------------------ rencana aksi bulanan
     Tiap bidang: re pencocok, j jenis, t kalimat rencana aksi, n dan s target serta satuan sebulan, al alasan.
     d = rencana aksi pendamping yang bisa dijadwalkan, supaya RHK-nya tetap punya kemajuan pada bulan tanpa kejadian. */
  var JADWAL = 'sudah terjadwal, jadi jumlahnya bisa ditentukan sejak awal bulan.';
  var BIDANG = [
    { id: 'suluh', re: /[sy]uluh|sosialisasi|edukasi|penggunaan apar|mencegah/i, j: 'T', t: 'Melaksanakan penyuluhan pencegahan kebakaran sesuai jadwal', n: 1, s: 'kegiatan', al: 'Penyuluhan ' + JADWAL },
    { id: 'kebakaran', re: /menangani[^.]*(panggilan|kebakaran)|panggilan kebakaran|memadamkan|kejadian kebakaran[^.]*tertangani|(lokasi|tempat) kejadian/i, j: 'N', t: 'Menangani setiap panggilan kebakaran selama jam tugas sesuai SOP', al: 'Jumlah kebakaran tidak bisa dipastikan sejak awal bulan.', d: { t: 'Memeriksa kesiapan alat dan APD setiap awal piket', n: PIKET, s: 'kali', al: 'Pemeriksaan ' + JADWAL } },
    { id: 'latihan', re: /\bberlatih|\blatihan|uji keterampilan|samapta|kebugaran|simulasi (kebakaran|bersama)/i, j: 'T', t: 'Mengikuti latihan teknis dan fisik bersama regu', n: 2, s: 'kali', al: 'Latihan ' + JADWAL },
    { id: 'bangunan', re: /bangunan|proteksi|inspeksi/i, j: 'T', t: 'Memeriksa proteksi kebakaran pada bangunan sasaran', n: 2, s: 'bangunan', al: 'Bangunan sasarannya sudah direncanakan, jadi jumlahnya bisa ditentukan sejak awal bulan.' },
    { id: 'alat', re: /peralatan|alat (pemadam|penyelamatan)|kesiapan alat|\bapd\b|pemeliharaan alat/i, j: 'T', t: 'Memeriksa dan merawat peralatan setiap pergantian regu', n: PIKET, s: 'kali', al: 'Pemeriksaan ' + JADWAL },
    { id: 'selamat', re: /[pm]enyelamat|evakuasi|korban/i, j: 'N', t: 'Menindaklanjuti setiap permintaan penyelamatan sampai tuntas', al: 'Permintaan penyelamatan datang sewaktu-waktu, jadi jumlahnya tidak bisa dipastikan.', d: { t: 'Berlatih teknik evakuasi dan memeriksa alat penyelamatan', n: 2, s: 'kali', al: 'Latihan ' + JADWAL } },
    { id: 'data', re: /titik rawan kebakaran dan sumber air|data (kejadian|dasar|titik)|sumber air|kerawanan|pendataan/i, j: 'T', t: 'Memperbarui data titik rawan kebakaran dan sumber air', n: 1, s: 'dokumen', al: 'Hasilnya satu dokumen data yang sudah direncanakan.' },
    { id: 'armada', re: /kendaraan|armada|laik jalan/i, j: 'T', t: 'Memeriksa kendaraan dan pompa setiap awal piket', n: PIKET, s: 'kali', al: 'Pemeriksaan ' + JADWAL },
    { id: 'regu', re: /pengarahan|regu bekerja|kekompakan|\bapel\b/i, j: 'T', t: 'Memimpin apel dan memberi pengarahan regu setiap awal piket', n: PIKET, s: 'kali', al: 'Apel dan pengarahan ' + JADWAL },
    { id: 'piket', re: /piket|patroli|siaga/i, j: 'T', t: 'Melaksanakan piket dan patroli sesuai jadwal', n: PIKET, s: 'kali', al: 'Piket ' + JADWAL },
    { id: 'rekap', re: /rekap/i, j: 'T', t: 'Menyusun rekap laporan kegiatan dan SKP anggota', n: 1, s: 'rekap', al: 'Rekap disusun tetap setiap bulan.' },
    { id: 'lapor', re: /laporan/i, j: 'T', t: 'Memeriksa kelengkapan laporan kegiatan setiap minggu', n: 4, s: 'kali', al: 'Pemeriksaan laporan dilakukan tetap setiap minggu.' },
    { id: 'surat', re: /\bsurat|arsip/i, j: 'N', t: 'Mencatat dan menyimpan setiap surat masuk dan keluar', al: 'Jumlah surat tidak bisa dipastikan sejak awal bulan.', d: { t: 'Menyusun rekap surat masuk dan keluar', n: 1, s: 'rekap', al: 'Rekap disusun tetap setiap bulan.' } },
    { id: 'stok', re: /^(memeriksa|mendata|mencatat|menghitung|memperbarui)[^.]*(persediaan|stok|inventaris)/i, j: 'T', t: '', n: 1, s: 'kali', al: 'Pemeriksaan persediaan dilakukan tetap setiap bulan.' },
    { id: 'barang', re: /perlengkapan|persediaan|permintaan|barang/i, j: 'N', t: 'Memproses setiap permintaan perlengkapan sesuai anggaran', al: 'Jumlah permintaan tidak bisa dipastikan sejak awal bulan.', d: { t: 'Memeriksa persediaan perlengkapan', n: 1, s: 'kali', al: 'Pemeriksaan persediaan dilakukan tetap setiap bulan.' } },
    { id: 'tugas', re: /kedinasan|tugas tambahan|perintah pimpinan|dari pimpinan/i, j: 'N', t: 'Melaksanakan tugas kedinasan lain dari pimpinan', al: 'Tugas dari pimpinan datang sewaktu-waktu.' },
    { id: 'belajar', re: /kompetensi|pelatihan|sertifikat|belajar/i, j: 'N', t: 'Mengikuti pelatihan yang sesuai dengan jabatan', al: 'Jadwal pelatihan biasanya belum pasti. Pilih Trajectory bila jumlah sesinya sudah diketahui.' },
    { id: 'kaji', re: /analis|kajian|kebijakan|oordinasi|merumuskan|mengembangkan|evaluasi|menyusun (rencana|konsep)/i, j: 'N', t: '', al: 'Pekerjaannya bertahap, jadi lebih pas ditandai selesai daripada dihitung jumlahnya.' },
    { id: 'kebakaran', re: /kebakar|pemadaman/i, j: 'N', t: 'Menangani setiap panggilan kebakaran selama jam tugas sesuai SOP', al: 'Jumlah kebakaran tidak bisa dipastikan sejak awal bulan.', d: { t: 'Memeriksa kesiapan alat dan APD setiap awal piket', n: PIKET, s: 'kali', al: 'Pemeriksaan ' + JADWAL } }
  ];
  function cari(t) { return t ? BIDANG.filter(function (b) { return b.re.test(t); })[0] || null : null; }
  /** Bidang satu RHK: dari kalimat RHK, lalu kelompok laporannya, lalu indikatornya. */
  function bidang(r) { return cari(r.rhk) || cari(r.gol) || cari((r.ind || []).map(function (x) { return x[1]; }).join('. ')); }
  /** Angka sebulan yang tertulis di target indikator, misalnya "Minimal 2 kali per bulan" atau "12 rekap" setahun. */
  function dariIndikator(r, bulan) {
    var h = null; (r.ind || []).some(function (x) {
      var t = String(x[2] || ''), m; if (/%/.test(t) || !/kuantitas/i.test(x[0] || 'kuantitas')) return false;
      if ((m = /(\d+)\s*([a-z]+)?\s*(?:per|tiap|setiap|\/|dalam sebulan)\s*(bulan|minggu)?/i.exec(t)) && (m[3] || /sebulan/i.test(t))) h = { n: Number(m[1]) * (/minggu/i.test(m[3] || '') ? 4 : 1), s: m[2] || '' };
      else if (/^\s*(setiap|tiap) bulan/i.test(t)) h = { n: 1, s: '' }; else if (/^\s*(setiap|tiap) minggu/i.test(t)) h = { n: 4, s: '' };
      else if ((m = /^\s*(?:minimal\s+)?(\d+)\s+([a-z]+)\s*$/i.exec(t)) && bulan > 1 && Number(m[1]) >= bulan && Number(m[1]) % bulan === 0) h = { n: Number(m[1]) / bulan, s: m[2] }; return !!h;
    }); return h && h.n > 0 && h.n < 1000 ? h : null;
  }
  var MENUNGGU = /\b(setiap|tiap|semua) (kejadian|panggilan|permintaan|laporan (warga|masyarakat)|surat)|sewaktu-waktu|(bila|jika|saat|apabila) (ada|terjadi|diminta|diperlukan)/i, TERJADWAL = /\b(setiap|tiap) (awal |akhir |pergantian )?(piket|regu|hari|minggu|pekan|bulan|triwulan)\b|sesuai jadwal|terjadwal|\b(mingguan|bulanan)\b/i;
  /** Jenis untuk satu kalimat rencana aksi: {j, al, y}. Petunjuk di kalimatnya didahulukan, lalu bidang pekerjaannya. y = saran ini punya dasar, bukan perkiraan terakhir. */
  function jenis(t, r) {
    var b = cari(t), c = b || bidang(r || {}); t = t || ''; if (b && b.d && t === b.d.t) return { j: 'T', al: b.d.al, y: 1 };
    if (MENUNGGU.test(t)) return { j: 'N', al: b && b.j === 'N' ? b.al : 'Datangnya sewaktu-waktu, jadi jumlahnya tidak bisa dipastikan.', y: 1 };
    if (TERJADWAL.test(t)) return { j: 'T', al: b && b.j === 'T' ? b.al : 'Pekerjaannya ' + JADWAL, y: 1 };
    if (/\b\d+\s*[a-z]/i.test(t)) return { j: 'T', al: 'Jumlahnya sudah ditulis, jadi bisa ditargetkan.', y: 1 };
    if (c) return { j: c.j, al: c.al, y: 1 }; if (dariIndikator(r || {}, 12)) return { j: 'T', al: 'Jumlahnya sudah ada di indikator RHK ini.', y: 1 };
    return { j: 'N', al: 'Jumlahnya belum bisa ditentukan sejak awal bulan.' };
  }
  /** Rencana aksi yang disarankan untuk satu RHK dalam satu bulan.
      o: {tulis: kalimat triwulan yang ditulis Admin atau AI, rata: rata-rata laporan per bulan, bulan: jumlah bulan SKP}. Hasil: [{t, j, n, s, dari}] */
  function rencana(r, o) {
    var b = bidang(r), t = (o.tulis || '').trim() || b && b.t || 'Melaksanakan pekerjaan untuk mencapai: ' + r.rhk, x = jenis(t, r), k = cari(t) || b || {}, i = dariIndikator(r, o.bulan), a = { t: t.slice(0, 255), j: x.j, n: '', s: '', dari: '' }, out = [a];
    if (a.j === 'T') { if (i) { a.n = String(i.n); a.s = i.s || k.s || 'kali'; a.dari = 'Targetnya dari indikator RHK ini.'; } else if (o.rata >= 3 && (k.s === 'kali' || k.id === 'suluh')) { a.n = String(Math.round(o.rata)); a.s = k.s; a.dari = 'Targetnya dari rata-rata laporan per bulan.'; } else { a.n = String(k.n || 1); a.s = k.s || 'kegiatan'; a.dari = k.n === PIKET ? 'Targetnya perkiraan. Sesuaikan dengan jadwal piket.' : 'Targetnya perkiraan, silakan sesuaikan.'; } }
    if (k.d && !(o.tulis || '').trim()) out.push({ t: k.d.t, j: 'T', n: String(k.d.n), s: k.d.s, dari: k.d.n === PIKET ? 'Targetnya perkiraan. Sesuaikan dengan jadwal piket.' : 'Targetnya perkiraan, silakan sesuaikan.' }); return out;
  }
  function nama(j) { return j === 'T' ? 'Trajectory' : 'Non Trajectory'; }

  return { pendekatan: pendekatan, jenis: jenis, rencana: rencana, bidang: bidang, nama: nama };
})();
if (typeof module !== 'undefined') module.exports = GenSaran;
