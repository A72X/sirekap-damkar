/* Disalin otomatis dari backend/Qr.gs oleh alat/bangun.js */
/* ==========================================================================
   Qr.gs — pembuat QR murni JavaScript (byte, koreksi M, versi 1-10) + PNG.
   Dipakai server (dokumen ber-TTD) dan disalin apa adanya untuk browser.
   ========================================================================== */
function qrMatriks_(teks) {
  var CAP = [0, 14, 26, 42, 62, 84, 106, 122, 152, 180, 213], EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
    BLOK = [0, [16], [28], [44], [32, 32], [43, 43], [27, 27, 27, 27], [31, 31, 31, 31], [38, 38, 39, 39], [36, 36, 36, 37, 37], [43, 43, 43, 43, 44]],
    ALN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var utf = unescape(encodeURIComponent(String(teks))), data = [], i, j, r, c, v = 1;
  for (i = 0; i < utf.length; i++) data.push(utf.charCodeAt(i));
  while (v <= 10 && data.length > CAP[v]) v++; if (v > 10) throw new Error('Teks QR terlalu panjang.');
  var bit = [], tulis = function (n, len) { for (var k = len - 1; k >= 0; k--) bit.push((n >> k) & 1); }, total = BLOK[v].reduce(function (a, b) { return a + b; }, 0);
  tulis(4, 4); tulis(data.length, v < 10 ? 8 : 16); data.forEach(function (b) { tulis(b, 8); }); tulis(0, Math.min(4, total * 8 - bit.length)); while (bit.length % 8) bit.push(0);
  var kode = []; for (i = 0; i < bit.length; i += 8) kode.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (i = 0; kode.length < total; i++) kode.push(i % 2 ? 17 : 236);
  var EXP = [], LOG = [], x = 1; for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } var kali = function (a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; };
  var gen = [1]; for (i = 0; i < EC[v]; i++) { var g2 = []; for (j = 0; j <= gen.length; j++) g2[j] = (gen[j] || 0) ^ kali(gen[j - 1] || 0, EXP[i]); gen = g2; }
  var blok = [], ecs = [], p = 0; BLOK[v].forEach(function (n) { var d = kode.slice(p, p + n); p += n; blok.push(d); var s = d.concat(gen.slice(1).map(function () { return 0; })); for (var a = 0; a < n; a++) { var f = s[a]; if (f) for (var b = 1; b < gen.length; b++) s[a + b] ^= kali(gen[b], f); } ecs.push(s.slice(n)); });
  var akhir = [], mx = Math.max.apply(null, BLOK[v]); for (i = 0; i < mx; i++) blok.forEach(function (b) { if (i < b.length) akhir.push(b[i]); }); for (i = 0; i < EC[v]; i++) ecs.forEach(function (b) { akhir.push(b[i]); });
  var N = v * 4 + 17, M = [], F = []; for (i = 0; i < N; i++) { M.push([]); F.push([]); for (j = 0; j < N; j++) { M[i].push(0); F[i].push(0); } } var set = function (r, c, d) { M[r][c] = d ? 1 : 0; F[r][c] = 1; };
  var finder = function (R, C) { for (var a = -1; a <= 7; a++) for (var b = -1; b <= 7; b++) { var y = R + a, z = C + b; if (y < 0 || z < 0 || y >= N || z >= N) continue; set(y, z, a >= 0 && a <= 6 && b >= 0 && b <= 6 && (a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4))); } }; finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  ALN[v].forEach(function (a) { ALN[v].forEach(function (b) { if (F[a][b] && !(a === 6 || b === 6)) return; if ((a === 6 && b === 6) || (a === 6 && b === N - 7) || (a === N - 7 && b === 6)) return; for (var q = -2; q <= 2; q++) for (var w = -2; w <= 2; w++) set(a + q, b + w, Math.max(Math.abs(q), Math.abs(w)) !== 1); }); });
  for (i = 0; i < 9; i++) { if (!F[8][i]) set(8, i, 0); if (!F[i][8]) set(i, 8, 0); if (i < 8) { set(8, N - 1 - i, 0); set(N - 1 - i, 8, 0); } } set(N - 8, 8, 1);
  if (v >= 7) { var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25); var vb = (v << 12) | rem; for (i = 0; i < 18; i++) { var bb = (vb >> i) & 1; set(Math.floor(i / 3), N - 11 + (i % 3), bb); set(N - 11 + (i % 3), Math.floor(i / 3), bb); } }
  var ib = 0, naik = true; for (c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (i = 0; i < N; i++) { r = naik ? N - 1 - i : i; for (j = 0; j < 2; j++) if (!F[r][c - j]) { M[r][c - j] = ib < akhir.length * 8 ? (akhir[ib >> 3] >> (7 - (ib & 7))) & 1 : 0; ib++; } } naik = !naik; }
  var MASK = [function (a, b) { return (a + b) % 2 === 0; }, function (a) { return a % 2 === 0; }, function (a, b) { return b % 3 === 0; }, function (a, b) { return (a + b) % 3 === 0; }, function (a, b) { return (Math.floor(a / 2) + Math.floor(b / 3)) % 2 === 0; }, function (a, b) { return (a * b) % 2 + (a * b) % 3 === 0; }, function (a, b) { return ((a * b) % 2 + (a * b) % 3) % 2 === 0; }, function (a, b) { return ((a + b) % 2 + (a * b) % 3) % 2 === 0; }];
  var terbaik = null, skorMin = 1e9;
  for (var m = 0; m < 8; m++) {
    var Q = M.map(function (b, a) { return b.map(function (d, k) { return F[a][k] ? d : d ^ (MASK[m](a, k) ? 1 : 0); }); });
    var fd = m, fr = fd; for (i = 0; i < 10; i++) fr = (fr << 1) ^ ((fr >> 9) * 0x537); var fb = ((fd << 10) | fr) ^ 0x5412;   // koreksi M = 00
    for (i = 0; i < 15; i++) { var bt = (fb >> i) & 1; if (i < 6) Q[i][8] = bt; else if (i < 8) Q[i + 1][8] = bt; else Q[N - 15 + i][8] = bt; if (i < 8) Q[8][N - 1 - i] = bt; else if (i < 9) Q[8][7] = bt; else Q[8][14 - i] = bt; }
    var s = 0, gelap = 0; for (var ar = 0; ar < 2; ar++) for (i = 0; i < N; i++) { var lari = 1; for (j = 1; j < N; j++) { var A = ar ? Q[j][i] : Q[i][j], B = ar ? Q[j - 1][i] : Q[i][j - 1]; if (A === B) { lari++; if (lari === 5) s += 3; else if (lari > 5) s++; } else lari = 1; } }
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) { gelap += Q[i][j]; if (i && j && Q[i][j] === Q[i - 1][j] && Q[i][j] === Q[i][j - 1] && Q[i][j] === Q[i - 1][j - 1]) s += 3; } s += Math.floor(Math.abs(gelap * 20 / (N * N) - 10)) * 10;
    if (s < skorMin) { skorMin = s; terbaik = Q; }
  }
  return terbaik;
}
