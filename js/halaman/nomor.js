/* ==========================================================================
   nomor.js — Nomor Penting: PLN, rumah sakit, polisi, pos damkar lain. (v3.16)
   Admin yang mengisi. Daftarnya tersimpan di HP, jadi tetap terbuka tanpa sinyal.
   ========================================================================== */
var Nomor = {
  KEL: ['Darurat', 'Rumah Sakit', 'Listrik dan Air', 'Kepolisian dan TNI', 'Pos Damkar', 'Lainnya'],
  /* nomor layanan nasional. Tidak semua daerah sudah melayaninya, jadi Admin diminta mencobanya dulu. */
  NASIONAL: [['Panggilan Darurat', '112', 'Darurat'], ['Pemadam Kebakaran', '113', 'Darurat'], ['Polisi', '110', 'Kepolisian dan TNI'], ['Ambulans', '119', 'Rumah Sakit'], ['Basarnas (SAR)', '115', 'Darurat'], ['PLN', '123', 'Listrik dan Air']],
  /** 0411123456 -> 0411 123 456. Nomor pendek seperti 113 dibiarkan. */
  rapi: function (n) { n = String(n); if (n.length < 8) return n; var a = /^(\+62|0)(\d+)$/.exec(n); if (!a) return n; var hp = /^8/.test(a[2]), k = a[1] === '0' ? '0' + a[2] : a[1] + ' ' + a[2], d = hp || a[1] === '0' ? 4 : 0; return a[1] === '0' ? k.slice(0, d) + ' ' + k.slice(d).replace(/(\d{4})(?=\d{3})/g, '$1 ') : a[1] + ' ' + a[2].replace(/(\d{3,4})(?=\d{4})/g, '$1 '); },
  /** Nomor HP untuk WhatsApp (628…), atau '' bila bukan nomor HP. */
  wa: function (n) { var m = /^(?:\+?62|0)(8\d{7,12})$/.exec(String(n)); return m ? '62' + m[1] : ''; },
  ikon: function (r) { var t = (r.nama + ' ' + r.kel).toLowerCase(); return /ambulan|rumah sakit|\brs|puskesmas|medis|pmi|klinik/.test(t) ? ['medical', 'm'] : /polisi|polres|polsek|polda|koramil|kodim|tni|satpol/.test(t) ? ['patrol', ''] : /damkar|pemadam|kebakaran/.test(t) ? ['fire', 'a'] : /pln|listrik/.test(t) ? ['kilat', 'a'] : /darurat|sar\b|basarnas|bpbd/.test(t) ? ['campaign', 'm'] : ['telepon', 's']; },
  form: function (r) {
    r = r || {}; lembar({ judul: r.id ? 'Ubah Nomor' : 'Tambah Nomor', isi: medan({ n: 'nama', l: 'Nama', v: r.nama, wajib: 1, ph: 'Contoh: IGD RSUD', attr: 'maxlength="80" autocapitalize="words"' }) + medan({ n: 'nomor', l: 'Nomor telepon', t: 'tel', v: r.no, wajib: 1, ph: 'Contoh: 0411123456 atau 119', attr: 'inputmode="tel" maxlength="24"' }) + medan({ n: 'kelompok', l: 'Kelompok', t: 'select', op: this.KEL.concat(r.kel && this.KEL.indexOf(r.kel) < 0 ? [r.kel] : []), v: r.kel || 'Lainnya' }) + medan({ n: 'keterangan', l: 'Keterangan (opsional)', v: r.ket, ph: 'Contoh: buka 24 jam', attr: 'maxlength="160"' }),
      tombol: [{ t: 'Batal' }, { t: 'Simpan', k: 'utama-b', i: 'save', fn: function (l) { return T('nomor.simpan', Object.assign({ id: r.id || '' }, nilaiForm(l.badan)), { sesudah: [['nomor.list', {}]] }).then(function () { roti('Nomor tersimpan.', 'ok'); if (Router.kini.id === 'nomor') Router._gambar(Router.kini, true); }); } }] });
  }
};
Halaman.nomor = {
  judul: 'Nomor Penting', sub: 'Sekali ketuk langsung menelepon', muat: function () { return [['nomor.list', {}]]; },
  fab: function () { return Sesi.me.role === 'ADMIN' ? { i: 'add', a: 'tambah', l: 'Tambah nomor' } : null; },
  kartu: function (r) {
    var g = Nomor.ikon(r), w = Nomor.wa(r.no), adm = Sesi.me.role === 'ADMIN'; return '<article class="kartu nmr" data-id="' + esc(r.id) + '"><span class="ik-b ' + g[1] + '">' + ik(g[0]) + '</span><div class="isi-penuh"><h3>' + esc(r.nama) + '</h3><button type="button" class="nmr-n" data-a="salin" data-id="' + esc(r.id) + '" aria-label="Salin nomor ' + esc(r.nama + ' ' + r.no) + '">' + esc(Nomor.rapi(r.no)) + ik('copy') + '</button>' + (r.ket ? '<p class="ket">' + esc(r.ket) + '</p>' : '') + '</div><div class="nmr-a' + (w ? ' dua' : '') + '">' + (w ? '<a class="tbl-ik wa" href="https://wa.me/' + w + '" target="_blank" rel="noopener" aria-label="WhatsApp ' + esc(r.nama) + '">' + ik('wa') + '</a>' : '') + '<a class="btn hijau" href="tel:' + esc(encodeURIComponent(r.no).replace(/%2B/g, '+').replace(/%2A/g, '*')) + '" aria-label="Telepon ' + esc(r.nama) + '">' + ik('telepon') + 'Telepon</a></div>' + (adm ? '<div class="nmr-b"><button class="btn kecil" data-a="ubah" data-id="' + esc(r.id) + '">' + ik('edit') + 'Ubah</button><button class="btn kecil merah-m" data-a="hapus" data-id="' + esc(r.id) + '" aria-label="Hapus ' + esc(r.nama) + '">' + ik('delete') + 'Hapus</button></div>' : '') + '</article>';
  },
  isi: function (c) {
    var s = this, k = (c.st.cari || '').toLowerCase().trim(), a = c.d.filter(function (r) { return !k || (r.nama + ' ' + r.no + ' ' + r.kel + ' ' + r.ket).toLowerCase().indexOf(k) > -1; }), kel = []; a.forEach(function (r) { if (kel.indexOf(r.kel) < 0) kel.push(r.kel); }); kel.sort(function (x, y) { var p = Nomor.KEL.indexOf(x), q = Nomor.KEL.indexOf(y); return (p < 0 ? 98 : p === 5 ? 99 : p) - (q < 0 ? 98 : q === 5 ? 99 : q); });
    return a.length ? kel.map(function (g) { return '<h2 class="hr-lap">' + esc(g) + '</h2><div class="nmr-g">' + a.filter(function (r) { return r.kel === g; }).map(s.kartu).join('') + '</div>'; }).join('') : '<div class="kartu kosong" style="margin-top:14px">' + Adegan.kosong('cari', 'search') + '<b>Tidak ada nomor yang cocok</b>Coba kata lain.</div>';
  },
  render: function (c) {
    var s = this; return Q('nomor.list', {}).then(function (d) {
      c.d = d; var adm = Sesi.me.role === 'ADMIN', kurang = Nomor.NASIONAL.filter(function (x) { return !d.some(function (r) { return r.no === x[1]; }); }).length;
      c.el.innerHTML = d.length ? '<div class="bk-alat nmr-al">' + (d.length > 6 ? '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari nomor</span><input type="search" name="cr" autocomplete="off" enterkeyhint="search" placeholder="Cari nama atau nomor" value="' + esc(c.st.cari || '') + '"></label>' : '') + (adm ? '<button class="btn hijau" data-a="tambah">' + ik('add') + 'Tambah Nomor</button>' + (kurang ? '<button class="btn garis" data-a="nasional">Isi nomor darurat nasional</button>' : '') : '') + '</div><div id="nmr-isi">' + s.isi(c) + '</div><p class="ket" style="text-align:center;margin-top:18px">Ketuk nomornya untuk menyalin. Daftar ini tersimpan di HP dan tetap terbuka tanpa sinyal.</p>'
        : '<div class="kartu kosong">' + Adegan.kosong('telepon', 'telepon') + '<b>Belum ada nomor</b>' + (adm ? 'Isi nomor PLN, rumah sakit, polisi, dan pos damkar lain. Semua anggota bisa langsung menelepon dari sini.<span class="tumpuk-t" style="margin-top:14px"><button class="btn utama-b" data-a="nasional">Isi nomor darurat nasional</button><button class="btn" data-a="tambah">' + ik('add') + 'Tambah sendiri</button></span>' : 'Nomor muncul di sini setelah diisi Admin.') + '</div>';
    });
  },
  siap: function (c) { var s = this, i = $('[name=cr]', c.el); if (i) i.addEventListener('input', function () { c.st.cari = i.value; $('#nmr-isi', c.el).innerHTML = s.isi(c); }); },
  aksi: {
    tambah: function () { Nomor.form(); }, ubah: function (b, c) { Nomor.form(c.d.filter(function (r) { return r.id === b.dataset.id; })[0]); },
    salin: function (b, c) { var r = c.d.filter(function (x) { return x.id === b.dataset.id; })[0]; salin(r.no).then(function (o) { roti(o ? 'Nomor ' + r.nama + ' disalin.' : 'Gagal menyalin. Coba lagi.', o ? 'ok' : 'err'); }); },
    hapus: function (b, c) { var r = c.d.filter(function (x) { return x.id === b.dataset.id; })[0]; tanya('Hapus nomor ini?', '<b>' + esc(r.nama) + '</b> (' + esc(Nomor.rapi(r.no)) + ') hilang dari HP semua anggota.', 'Hapus', 'merah').then(function (y) { if (y) T('nomor.hapus', { id: r.id }, { sesudah: [['nomor.list', {}]] }).then(function () { roti('Nomor dihapus.', 'ok'); if (Router.kini.id === 'nomor') Router._gambar(Router.kini, true); }, function (e) { roti(e.message, 'err'); }); }); },
    nasional: function (b, c) {
      var a = Nomor.NASIONAL.filter(function (x) { return !c.d.some(function (r) { return r.no === x[1]; }); }); tanya('Isi nomor darurat nasional?', a.map(function (x) { return esc(x[0]) + ' <b>' + x[1] + '</b>'; }).join('<br>') + '<br><br>Tidak semua daerah sudah melayani semua nomor ini. Coba telepon dulu, lalu hapus yang tidak tersambung.', 'Isi ' + a.length + ' nomor').then(function (y) { if (y) T('nomor.simpan', { rows: a.map(function (x) { return { nama: x[0], nomor: x[1], kelompok: x[2] }; }) }, { sesudah: [['nomor.list', {}]] }).then(function (r) { roti(r.length + ' nomor ditambahkan.', 'ok'); if (Router.kini.id === 'nomor') Router._gambar(Router.kini, true); }, function (e) { roti(e.message, 'err'); }); });
    }
  }
};
