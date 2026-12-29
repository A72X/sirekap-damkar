/* ==========================================================================
   bersama.js — Dokumen Bersama: SOP, SK, formulir, dan panduan untuk semua anggota. (v3.16)
   Admin mengunggah, semua bisa melihat dan mengunduh. Cara mengunggah, melihat isi, dan mengunduhnya
   memakai yang sama dengan Arsip Dokumen (berkas.js). ID-nya berawalan "sma-".
   ========================================================================== */
var Bersama = {
  KEL: ['SOP', 'SK', 'Formulir', 'Panduan', 'Lainnya'],
  milik: function (id) { return /^sma-/.test(id || ''); },
  dok: function (id) { var d = Data.punya('sama.list', {}) || (Router.kini && Router.kini.id === 'bersama' && Router.kini.d) || { rows: [] }; return d.rows.filter(function (r) { return r.id === id; })[0]; },
  /** Isian kelompok: pilihan yang ada bisa dipakai, kelompok baru bisa diketik. */
  medan: function (v) { var a = this.KEL.slice(), d = Data.punya('sama.list', {}); (d ? d.rows : []).forEach(function (r) { if (a.indexOf(r.k) < 0) a.push(r.k); }); return medan({ n: 'kelompok', l: 'Kelompok', v: v || '', ph: 'Contoh: SOP', attr: 'maxlength="40" autocomplete="off" list="l-kel"', b: 'Untuk mengelompokkan di daftar. Boleh menulis kelompok baru.' }) + '<datalist id="l-kel">' + a.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' + '<div class="keping-b" style="margin:-6px 0 14px">' + a.slice(0, 8).map(function (x) { return '<button type="button" class="keping" data-kel="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; },
  /** Keping kelompok di dalam formulir mengisi kotaknya. */
  pasang: function (r) { var i = $('[name=kelompok]', r), t = function () { $$('[data-kel]', r).forEach(function (b) { b.classList.toggle('aktif', b.dataset.kel === i.value.trim()); }); }; if (!i) return; r.addEventListener('click', function (e) { var b = e.target.closest('[data-kel]'); if (b) { i.value = b.dataset.kel; t(); } }); i.addEventListener('input', t); t(); }
};
Halaman.bersama = {
  judul: 'Dokumen Bersama', sub: 'SOP, SK, formulir, dan panduan', PER: 24, muat: function () { return [['sama.list', {}]]; },
  fab: function () { return Sesi.me.role === 'ADMIN' ? { i: 'upload_file', l: 'Unggah dokumen', a: 'unggah' } : null; },
  pergi: function () { LihatDok.tutup(true); },
  baris: function (r) {
    var j = ArsipDok.JENIS[r.e] || ArsipDok.JENIS.pdf, p = ArsipDok.jalanUnduh[r.id], adm = Sesi.me.role === 'ADMIN', id = esc(r.id);
    return '<article class="bk' + (p != null ? ' unduh' : '') + (LihatDok.el && LihatDok.id === r.id ? ' aktif' : '') + '" data-bk="' + id + '"><span class="ik-b kotak ' + j[2] + '">' + ik(j[1]) + '</span><div class="bk-t" data-a="lihat" data-id="' + id + '"><h3>' + esc(r.j) + (r.b === 0 ? ' <span class="bk-baru" data-blm="' + id + '">Belum dibuka</span>' : '') + '</h3><p class="ket">' + esc(r.k) + ' • ' + j[0] + ' • ' + ukuranB(r.u) + ' • ' + tgl(r.t) + '</p><p class="bk-p" role="status"' + (p == null ? ' hidden' : '') + '>' + (p ? 'Mengunduh ' + p + '%' : 'Mengunduh…') + '</p>' + (adm ? Dibaca.tombol(r.id, r.j) : '') + '</div><div class="bk-a"><button class="btn kecil muda" data-a="lihat" data-id="' + id + '" aria-label="Lihat ' + esc(r.j) + '">' + ik('eye') + '<span>Lihat</span></button><button class="btn kecil garis' + (p != null ? ' sibuk' : '') + '" data-a="unduh" data-id="' + id + '" aria-label="Unduh ' + esc(r.j) + '">' + ik('download') + '<span>Unduh</span></button>' + (adm ? '<button class="tbl-ik" data-a="ubah" data-id="' + id + '" aria-label="Ubah judul ' + esc(r.j) + '">' + ik('edit') + '</button><button class="tbl-ik" data-a="hapus" data-id="' + id + '" aria-label="Hapus ' + esc(r.j) + '">' + ik('delete') + '</button>' : '') + '</div></article>';
  },
  isi: function (c) {
    var s = this, st = c.st, kata = (st.cari || '').toLowerCase().trim().split(/\s+/), a = c.d.rows.filter(function (r) { var t = (r.j + ' ' + r.n + ' ' + r.k).toLowerCase(); return (!st.kel || r.k === st.kel) && kata.every(function (w) { return t.indexOf(w) > -1; }); }), n = st.n || s.PER; c.tampil = a;
    if (!a.length) return '<div class="kartu kosong" style="margin-top:14px">' + Adegan.kosong(c.d.rows.length ? 'cari' : 'map', 'folder_open') + (c.d.rows.length ? '<b>Tidak ada dokumen yang cocok</b>Ganti kata pencarian atau kelompoknya.' : '<b>Belum ada dokumen bersama</b>' + (Sesi.me.role === 'ADMIN' ? 'Unggah SOP, SK, atau formulir. Semua anggota langsung bisa membuka dan mengunduhnya.' : 'Dokumen muncul di sini setelah diunggah Admin.')) + '</div>';
    return '<div class="bk-g">' + a.slice(0, n).map(s.baris).join('') + '</div>' + (a.length > n ? '<div class="lagi-b"><button class="btn garis" data-a="lagi">' + ik('down') + 'Tampilkan ' + Math.min(s.PER, a.length - n) + ' lagi</button></div>' : '');
  },
  render: function (c) {
    var s = this; return Q('sama.list', {}).then(function (d) {
      c.d = d; var kel = {}, k, st = c.st; d.rows.forEach(function (r) { kel[r.k] = (kel[r.k] || 0) + 1; }); k = Object.keys(kel).sort(function (x, y) { var p = Bersama.KEL.indexOf(x), q = Bersama.KEL.indexOf(y); return (p < 0 ? 3.5 : p) - (q < 0 ? 3.5 : q) || x.localeCompare(y, 'id'); }); if (st.kel && !kel[st.kel]) st.kel = '';
      c.el.innerHTML = '<div class="bk-alat">' + (d.rows.length ? '<label class="cari dalam">' + ik('search') + '<span class="sr">Cari dokumen</span><input type="search" name="cr" enterkeyhint="search" autocomplete="off" placeholder="Cari judul dokumen" value="' + esc(st.cari || '') + '"></label>' : '') + (Sesi.me.role === 'ADMIN' ? '<button class="btn hijau" data-a="unggah">' + ik('upload_file') + 'Unggah Dokumen</button>' : '') + '</div>' + (k.length > 1 ? '<div class="keping-b" role="group" aria-label="Kelompok dokumen" style="margin-top:12px">' + [''].concat(k).map(function (x) { return '<button class="keping' + (x === (st.kel || '') ? ' aktif' : '') + '" data-a="kel" data-k="' + esc(x) + '" aria-pressed="' + (x === (st.kel || '')) + '">' + (x ? esc(x) + ' (' + kel[x] + ')' : 'Semua (' + d.rows.length + ')') + '</button>'; }).join('') + '</div>' : '') + '<div id="bk-isi">' + s.isi(c) + '</div>';
    });
  },
  siap: function (c) { var s = this, i = $('[name=cr]', c.el); if (i) i.addEventListener('input', function () { c.st.cari = i.value; c.st.n = 0; $('#bk-isi', c.el).innerHTML = s.isi(c); LihatDok.tandaiBaris(); Dibaca.isi('sama', c.el); }); Dibaca.isi('sama', c.el); if (LihatDok.el) { LihatDok.urut = c.tampil.map(function (r) { return r.id; }); LihatDok.judul(); LihatDok.tandaiBaris(); } },
  aksi: {
    lihat: function (b, c) { LihatDok.buka(b.dataset.id, c.tampil.map(function (r) { return r.id; })); }, unduh: function (b) { ArsipDok.unduh(b.dataset.id); }, unggah: function (b, c) { ArsipDok.form({ sama: { kelompok: c.st.kel || '' } }); },
    kel: function (b, c) { c.st.kel = b.dataset.k; c.st.n = 0; Router._gambar(c, true); }, lagi: function (b, c) { c.st.n = (c.st.n || Halaman.bersama.PER) + Halaman.bersama.PER; $('#bk-isi', c.el).innerHTML = Halaman.bersama.isi(c); Dibaca.isi('sama', c.el); },
    ubah: function (b) { var r = Bersama.dok(b.dataset.id); if (!r) return; lembar({ judul: 'Ubah Dokumen', isi: medan({ n: 'judul', l: 'Judul dokumen', wajib: 1, v: r.j, attr: 'maxlength="120" autocomplete="off"' }) + Bersama.medan(r.k), siap: function (l) { Bersama.pasang(l.badan); }, tombol: [{ t: 'Batal' }, { t: 'Simpan', k: 'utama-b', i: 'save', fn: function (l) { return T('sama.ubah', Object.assign({ id: r.id }, nilaiForm(l.badan)), { sesudah: [['sama.list', {}]] }).then(function () { roti('Dokumen diperbarui.', 'ok'); if (Router.kini.id === 'bersama') Router._gambar(Router.kini, true); }); } }] }); },
    hapus: function (b) { var r = Bersama.dok(b.dataset.id); if (!r) return; tanya('Hapus dokumen?', '<b>' + esc(r.j) + '</b> tidak bisa dibuka lagi oleh semua anggota.', 'Hapus', 'merah').then(function (y) { if (y) T('sama.hapus', { id: r.id }, { sesudah: [['sama.list', {}]] }).then(function () { roti('Dokumen dihapus.', 'ok'); if (LihatDok.id === r.id) LihatDok.tutup(); if (Router.kini.id === 'bersama') Router._gambar(Router.kini, true); }, function (e) { roti(e.message, 'err'); }); }); }
  }
};
