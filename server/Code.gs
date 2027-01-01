// Server ATAS di Google Apps Script. Harga dan pesanan tersimpan di Google Sheet milik Anda.
// Cara pasang ada di README.md.
const KOLOM_HARGA = ['id', 'nama', 'kelompok', 'harga per kg', 'keterangan', 'foto', 'tampil'];
const KOLOM_PESANAN = ['kode', 'masuk', 'status', 'nama', 'whatsapp', 'cara', 'jadwal', 'waktu', 'pesanan', 'total kg', 'total ayam', 'bayar', 'alamat', 'patokan', 'lokasi', 'catatan', 'ref'];
const STATUS = ['Baru', 'Diproses', 'Siap / dikirim', 'Selesai', 'Batal'];
const ASAL = 'https://dhikarsh.github.io/atas/assets/awal.json';
const ZONA = 'Asia/Jakarta';

/** Jalankan sekali. Membuat Google Sheet "ATAS: harga dan pesanan". Aman dijalankan ulang. */
function pasang() {
  const P = PropertiesService.getScriptProperties();
  if (P.getProperty('sheet')) { Logger.log('Sudah terpasang: ' + buku().getUrl()); return; }
  const awal = JSON.parse(UrlFetchApp.fetch(ASAL).getContentText());
  const b = SpreadsheetApp.create('ATAS: harga dan pesanan'); b.setSpreadsheetTimeZone(ZONA);
  const h = b.getSheets()[0].setName('Harga');
  const isi = [KOLOM_HARGA].concat(awal.produk.map(p => [p.id, p.nama, p.grup, p.harga, p.ket, p.foto, 'ya']));
  h.getRange(1, 1, isi.length, KOLOM_HARGA.length).setValues(isi); h.setFrozenRows(1);
  h.getRange('D2:D').setNumberFormat('#,##0');
  h.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['utuh', 'potongan', 'jeroan']).build());
  h.getRange('G2:G').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['ya', 'tidak']).build());
  const o = b.insertSheet('Pesanan'); o.getRange(1, 1, 1, KOLOM_PESANAN.length).setValues([KOLOM_PESANAN]); o.setFrozenRows(1);
  o.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS).build());
  const t = b.insertSheet('Toko'), s = Object.keys(awal.setelan).filter(k => k !== 'harga_per').map(k => [k, awal.setelan[k]]);
  t.getRange(1, 1, s.length + 1, 2).setNumberFormat('@').setValues([['kunci', 'isi']].concat(s)); t.setFrozenRows(1);
  P.setProperties({ sheet: b.getId(), harga_per: awal.setelan.harga_per });
  ScriptApp.newTrigger('hargaDiubah').forSpreadsheet(b).onEdit().create();
  Logger.log('Selesai. Buka: ' + b.getUrl());
}

/** Dipanggil otomatis saat sheet diedit: memperbarui tanggal harga di web. */
function hargaDiubah(e) {
  if (e.range.getSheet().getName() !== 'Harga' || e.range.getColumn() > 4 || e.range.getLastColumn() < 4) return;
  PropertiesService.getScriptProperties().setProperty('harga_per', Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd'));
}

function buku() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('sheet')); }
function gagal(pesan, kode) { const e = new Error(pesan); e.kode = kode || 400; throw e; }
function teks(v, maks) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, maks); }
// Isi dari pembeli tidak boleh dibaca Google Sheet sebagai rumus.
function sel(v) { return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v; }

function toko(b) {
  const S = {}; b.getSheetByName('Toko').getDataRange().getValues().slice(1).forEach(r => { if (r[0]) S[String(r[0]).trim()] = String(r[1]); });
  S.harga_per = PropertiesService.getScriptProperties().getProperty('harga_per') || '';
  const produk = b.getSheetByName('Harga').getDataRange().getValues().slice(1)
    .filter(r => r[0] && r[1] && Number(r[3]) >= 100 && String(r[6]).toLowerCase() !== 'tidak')
    .map(r => ({ id: Number(r[0]), nama: teks(r[1], 60), grup: ['utuh', 'potongan', 'jeroan'].indexOf(r[2]) < 0 ? 'potongan' : r[2], harga: Math.round(Number(r[3])), ket: teks(r[4], 160), foto: teks(r[5], 300) }));
  return { produk: produk, setelan: S };
}

function pesan(d) {
  const ref = teks(d.ref, 60); if (!/^[\w-]{16,60}$/.test(ref)) gagal('Muat ulang halaman, lalu kirim lagi.');
  if (teks(d.situs, 50)) gagal('Pesanan ditolak.');
  const b = buku(), t = toko(b), nama = teks(d.nama, 80), hp = teks(d.hp, 30).replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  if (t.setelan.buka === '0') gagal('Toko sedang tutup. Coba lagi saat toko buka.');
  if (nama.length < 2) gagal('Isi nama pemesan.');
  if (!/^62\d{8,13}$/.test(hp)) gagal('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.');
  const kirim = d.metode !== 'ambil', alamat = kirim ? teks(d.alamat, 400) : '';
  if (kirim && alamat.length < 8) gagal('Tulis alamat lengkap untuk pengiriman.');
  const a = Number(d.lat), g = Number(d.lng), adaTitik = d.lat !== undefined && Math.abs(a) <= 90 && Math.abs(g) <= 180;
  const lokasi = !kirim ? '' : adaTitik ? 'https://www.google.com/maps/search/?api=1&query=' + a + ',' + g : /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.|(www\.)?google\.(com|co\.id)\/maps)/i.test(teks(d.maps, 600)) ? teks(d.maps, 600) : '';
  let total = 0, berat = 0; const baris = (Array.isArray(d.item) ? d.item : []).slice(0, 60).map(i => {
    const p = t.produk.filter(x => x.id === Number(i.id))[0], kg = Math.round(Number(i.kg) * 100) / 100;
    if (!p) gagal('Ada produk yang baru saja habis. Cek lagi pesanannya.', 409);
    if (!(kg > 0 && kg <= 1000)) gagal('Berat ' + p.nama + ' belum benar.');
    const c = teks(i.catatan, 120); total += Math.round(kg * p.harga); berat += kg; return p.nama + ' ' + String(kg).replace('.', ',') + ' kg' + (c ? ' (' + c + ')' : '');
  });
  if (!baris.length) gagal('Pilih minimal satu produk.');
  if (Number(d.total) !== total) gagal('Harga baru saja berubah. Cek lagi totalnya, lalu kirim.', 409);
  const kunci = LockService.getScriptLock(); kunci.waitLock(9000);
  try {
    const o = b.getSheetByName('Pesanan'), n = o.getLastRow();
    if (n > 1 && o.getRange(2, KOLOM_PESANAN.length, n - 1, 1).getValues().some(r => r[0] === ref)) return {};
    const c = CacheService.getScriptCache(), k = 'laju' + Math.floor(Date.now() / 6e5), laju = Number(c.get(k) || 0); if (laju >= 100) gagal('Pesanan sedang ramai. Coba lagi beberapa menit lagi.'); c.put(k, String(laju + 1), 900);
    o.appendRow([teks(d.kode, 30), Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH:mm'), 'Baru', nama, hp, kirim ? 'Dikirim' : 'Diambil', teks(d.tanggal, 10), teks(d.jam, 40), baris.join('\n'), Math.round(berat * 100) / 100, total, teks(d.bayar, 60), alamat, teks(d.patokan, 200), lokasi, teks(d.catatan, 500), ref].map(sel));
  } finally { kunci.releaseLock(); }
  return {};
}

function doPost(e) {
  let r;
  try {
    const m = JSON.parse(e.postData.contents);
    if (m.a === 'toko') r = toko(buku()); else if (m.a === 'pesan') r = pesan(m.d || {}); else gagal('Permintaan tidak dikenal.');
    r.ok = true;
  } catch (g) {
    if (!g.kode) console.error(g);
    r = g.kode ? { ok: false, pesan: g.message, kode: g.kode } : { ok: false, pesan: 'Server sedang bermasalah.' };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Server ATAS aktif.'); }
