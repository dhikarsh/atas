// Server ATAS (Cloudflare Pages Functions). Data ada di D1 (binding DB), kata sandi admin ada di secret SANDI.
// Tabel dibuat sendiri saat pertama dipakai, diisi dari assets/awal.json.
const GRUP = ['utuh', 'potongan', 'jeroan'], STATUS = ['baru', 'diproses', 'siap', 'selesai', 'batal'], KUE = 'atas_admin', LAMA = 30 * 86400;
const SETELAN = { wa: 30, jam: 200, alamat: 400, maps: 600, bayar: 300, info: 300, waktu: 300, info_ongkir: 300 };
const gagal = (pesan, kode = 400) => { throw Object.assign(new Error(pesan), { kode }); };
// Gangguan sementara: tanpa kode, supaya toko tetap membuka WhatsApp.
const ganggu = pesan => { throw Object.assign(new Error(pesan), { aman: true }); };
const teks = (v, maks) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, maks);
const kini = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 19).replace('T', ' '); // WIB
const nomor = v => teks(v, 30).replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
const tautanMaps = v => /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.(com|co\.id)|(www\.)?google\.(com|co\.id)\/maps)([/?]|$)/i.test(v) ? v : '';
const hargaSah = v => Number.isInteger(v) && v >= 100 && v <= 10000000 ? v : gagal('Harga harus antara Rp100 dan Rp10.000.000.');

async function siapkan({ DB, ASSETS }, url) {
  const awal = await (await ASSETS.fetch(new URL('/assets/awal.json', url))).json(), q = (s, ...a) => DB.prepare(s).bind(...a);
  await DB.batch([
    q('CREATE TABLE IF NOT EXISTS produk (id INTEGER PRIMARY KEY, nama TEXT NOT NULL, grup TEXT NOT NULL, harga INTEGER NOT NULL, ket TEXT NOT NULL, foto TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 1)'),
    q('CREATE TABLE IF NOT EXISTS setelan (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS riwayat (id INTEGER PRIMARY KEY, waktu TEXT NOT NULL, nama TEXT NOT NULL, lama INTEGER NOT NULL, baru INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS pesanan (id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, dibuat TEXT NOT NULL, status TEXT NOT NULL, isi TEXT NOT NULL)'),
    q('CREATE INDEX IF NOT EXISTS pesanan_dibuat ON pesanan (dibuat)'),
    q('CREATE TABLE IF NOT EXISTS foto (id TEXT PRIMARY KEY, tipe TEXT NOT NULL, isi TEXT NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS laju (k TEXT PRIMARY KEY, n INTEGER NOT NULL, habis INTEGER NOT NULL)'),
    ...awal.produk.map(p => q('INSERT OR IGNORE INTO produk (id, nama, grup, harga, ket, foto) VALUES (?,?,?,?,?,?)', p.id, p.nama, p.grup, p.harga, p.ket, p.foto)),
    ...Object.entries(awal.setelan).map(([k, v]) => q('INSERT OR IGNORE INTO setelan VALUES (?,?)', k, String(v))),
  ]);
}

async function toko(DB, semua) {
  const [p, s] = await DB.batch([DB.prepare(`SELECT * FROM produk ${semua ? '' : 'WHERE aktif = 1'} ORDER BY id`), DB.prepare('SELECT k, v FROM setelan')]);
  return { produk: p.results, setelan: Object.fromEntries(s.results.map(r => [r.k, r.v])) };
}
/** Tambah satu hitungan untuk kunci k dan kembalikan jumlahnya dalam jendela `detik`. */
async function laju(DB, k, detik) {
  const t = Math.floor(Date.now() / 1000);
  return (await DB.prepare('INSERT INTO laju VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN habis < ?3 THEN 1 ELSE n + 1 END, habis = CASE WHEN habis < ?3 THEN ?2 ELSE habis END RETURNING n').bind(k, t + detik, t).first()).n;
}

/* ---------- masuk ---------- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function tanda(sandi, isi) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('atas-sesi:' + sandi), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(isi)));
}
function sama(a, b) { let x = a.length ^ b.length; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return x === 0; }
async function sudahMasuk(req, sandi) {
  if (!sandi) return false;
  const c = (req.headers.get('Cookie') || '').split(/;\s*/).find(x => x.startsWith(KUE + '='))?.slice(KUE.length + 1) || '', [habis, t] = c.split('.');
  return !!t && Number(habis) > Date.now() / 1000 && sama(t, await tanda(sandi, habis));
}
const kue = (v, umur) => `${KUE}=${v}; Path=/; Max-Age=${umur}; HttpOnly; Secure; SameSite=Strict`;

/* ---------- untuk pembeli ---------- */
async function pesan(DB, d, ip) {
  const ref = teks(d.ref, 60); if (!/^[\w-]{16,60}$/.test(ref)) gagal('Muat ulang halaman, lalu kirim lagi.');
  if (teks(d.situs, 50)) gagal('Pesanan ditolak.');
  const t = await toko(DB), nama = teks(d.nama, 80), hp = nomor(d.hp);
  if (t.setelan.buka === '0') gagal('Toko sedang tutup. Coba lagi saat toko buka.');
  if (nama.length < 2) gagal('Isi nama pemesan.');
  if (!/^62\d{8,13}$/.test(hp)) gagal('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.');
  const kirim = d.metode !== 'ambil', alamat = kirim ? teks(d.alamat, 400) : '';
  if (kirim && alamat.length < 8) gagal('Tulis alamat lengkap untuk pengiriman.');
  const a = Number(d.lat), g = Number(d.lng), titik = d.lat != null && d.lat !== '' && Math.abs(a) <= 90 && Math.abs(g) <= 180;
  const item = (Array.isArray(d.item) ? d.item : []).slice(0, 60).map(i => {
    const p = t.produk.find(x => x.id === Number(i?.id)), kg = Math.round(Number(i?.kg) * 100) / 100;
    if (!p) gagal('Ada produk yang baru saja habis. Cek lagi pesanannya.', 409);
    if (!(kg > 0 && kg <= 1000)) gagal(`Berat ${p.nama} belum benar.`);
    return { nama: p.nama, kg, harga: p.harga, jumlah: Math.round(kg * p.harga), catatan: teks(i.catatan, 120) };
  });
  if (!item.length) gagal('Pilih minimal satu produk.');
  const subtotal = item.reduce((x, i) => x + i.jumlah, 0);
  if (Number(d.total) !== subtotal) gagal('Harga baru saja berubah. Cek lagi totalnya, lalu kirim.', 409);
  if (await DB.prepare('SELECT 1 FROM pesanan WHERE ref = ?').bind(ref).first()) return {};
  if (await laju(DB, 'pesan:' + ip, 600) > 20 || await laju(DB, 'pesan', 600) > 200) ganggu('Pencatatan sedang ramai.');
  const tanggal = teks(d.tanggal, 10), isi = { kode: teks(d.kode, 30), nama, hp, metode: kirim ? 'kirim' : 'ambil', alamat, patokan: kirim ? teks(d.patokan, 200) : '',
    maps: !kirim ? '' : titik ? `https://www.google.com/maps/search/?api=1&query=${a},${g}` : tautanMaps(teks(d.maps, 600)),
    tanggal: /^\d{4}-\d\d-\d\d$/.test(tanggal) ? tanggal : kini().slice(0, 10), jam: teks(d.jam, 40), bayar: teks(d.bayar, 60), catatan: teks(d.catatan, 500), item, subtotal };
  await DB.prepare('INSERT OR IGNORE INTO pesanan (ref, dibuat, status, isi) VALUES (?,?,?,?)').bind(ref, kini(), 'baru', JSON.stringify(isi)).run();
  return {};
}

/* ---------- untuk admin ---------- */
const catat = (DB, nama, lama, baru) => DB.prepare('INSERT INTO riwayat (waktu, nama, lama, baru) VALUES (?,?,?,?)').bind(kini(), nama, lama, baru);
const tanggalHarga = DB => DB.prepare("INSERT OR REPLACE INTO setelan VALUES ('harga_per', ?)").bind(kini().slice(0, 10));
const admin = {
  async data(DB) { return { ...await toko(DB, true), riwayat: (await DB.prepare('SELECT waktu, nama, lama, baru FROM riwayat ORDER BY id DESC LIMIT 30').all()).results }; },
  async harga(DB, d) {
    const { produk } = await toko(DB, true), q = [];
    for (const [id, n] of Object.entries(d.harga || {})) {
      const p = produk.find(x => x.id === Number(id)); if (!p) gagal('Produk tidak ditemukan. Muat ulang halaman.'); hargaSah(n);
      if (n !== p.harga) q.push(DB.prepare('UPDATE produk SET harga = ? WHERE id = ?').bind(n, p.id), catat(DB, p.nama, p.harga, n));
    }
    await DB.batch([...q, tanggalHarga(DB)]); return {};
  },
  async produk(DB, d) {
    const nama = teks(d.nama, 60), grup = GRUP.includes(d.grup) ? d.grup : 'potongan', ket = teks(d.ket, 160), aktif = d.aktif ? 1 : 0;
    if (nama.length < 2) gagal('Isi nama produk.');
    const lama = d.id ? await DB.prepare('SELECT * FROM produk WHERE id = ?').bind(Number(d.id)).first() : null;
    if (d.id && !lama) gagal('Produk tidak ditemukan. Muat ulang halaman.');
    if (!lama) hargaSah(d.harga);
    let foto = lama?.foto || ''; const q = [];
    if (d.gambar) {
      const m = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/]+=*)$/.exec(d.gambar); if (!m) gagal('Format foto belum didukung. Pakai JPG, PNG, atau WEBP.');
      if (m[2].length > 1400000) gagal('Foto terlalu besar. Pakai foto di bawah 1 MB.');
      const id = crypto.randomUUID(); q.push(DB.prepare('INSERT INTO foto VALUES (?,?,?)').bind(id, m[1], m[2]));
      if (foto.startsWith('/foto/')) q.push(DB.prepare('DELETE FROM foto WHERE id = ?').bind(foto.slice(6)));
      foto = '/foto/' + id;
    }
    q.push(lama ? DB.prepare('UPDATE produk SET nama = ?, grup = ?, ket = ?, foto = ?, aktif = ? WHERE id = ?').bind(nama, grup, ket, foto, aktif, lama.id)
      : DB.prepare('INSERT INTO produk (nama, grup, harga, ket, foto, aktif) VALUES (?,?,?,?,?,?)').bind(nama, grup, d.harga, ket, foto, aktif));
    await DB.batch(q); return {};
  },
  async hapus_produk(DB, d) {
    const p = await DB.prepare('SELECT foto FROM produk WHERE id = ?').bind(Number(d.id) || 0).first(); if (!p) return {};
    await DB.batch([DB.prepare('DELETE FROM produk WHERE id = ?').bind(Number(d.id)), DB.prepare('DELETE FROM foto WHERE id = ?').bind(p.foto.startsWith('/foto/') ? p.foto.slice(6) : '')]); return {};
  },
  async pesanan(DB, d) {
    const dari = /^\d{4}-\d\d-\d\d$/.test(d.dari) ? d.dari : '', [o, b] = await DB.batch([
      DB.prepare('SELECT id, dibuat, status, isi FROM pesanan WHERE dibuat >= ? ORDER BY id DESC LIMIT 2000').bind(dari), DB.prepare("SELECT COUNT(*) AS n FROM pesanan WHERE status = 'baru'")]);
    return { pesanan: o.results.map(({ isi, ...r }) => ({ ...JSON.parse(isi), ...r })), baru: b.results[0].n, hari: kini().slice(0, 10) };
  },
  async status(DB, d) {
    if (!STATUS.includes(d.status)) gagal('Status tidak dikenal.');
    await DB.prepare('UPDATE pesanan SET status = ? WHERE id = ?').bind(d.status, Number(d.id) || 0).run(); return {};
  },
  async setelan(DB, d) {
    const s = Object.fromEntries(Object.entries(SETELAN).map(([k, n]) => [k, teks(d[k], n)])); s.wa = nomor(s.wa); s.buka = d.buka ? '1' : '0';
    if (!/^62\d{8,13}$/.test(s.wa)) gagal('Nomor WhatsApp admin belum benar. Contoh: 0812 3456 7890.');
    if (s.maps && !tautanMaps(s.maps)) gagal('Link Google Maps belum benar.');
    if (!s.bayar) gagal('Isi minimal satu cara bayar.'); if (!s.waktu) gagal('Isi minimal satu pilihan waktu.');
    await DB.batch(Object.entries(s).map(([k, v]) => DB.prepare('INSERT OR REPLACE INTO setelan VALUES (?,?)').bind(k, v))); return {};
  },
};

async function layani(a, d, req, env) {
  const { DB } = env, sandi = String(env.SANDI || ''), ip = req.headers.get('CF-Connecting-IP') || '-';
  if (a === 'toko') return [await toko(DB)];
  if (a === 'pesan') return [await pesan(DB, d, ip)];
  if (a === 'keluar') return [{}, kue('', 0)];
  if (a === 'cek') return [{ masuk: await sudahMasuk(req, sandi) }];
  if (a === 'masuk') {
    if (sandi.length < 10) gagal('Kata sandi admin belum dipasang di Cloudflare. Isi secret SANDI minimal 10 karakter, lalu deploy ulang.', 503);
    if (await laju(DB, 'masuk:' + ip, 900) > 10) gagal('Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429);
    if (!sama(await tanda('cek', String(d.sandi ?? '')), await tanda('cek', sandi))) gagal('Kata sandi salah.', 403);
    await DB.prepare('DELETE FROM laju WHERE k = ? OR habis < ?').bind('masuk:' + ip, Math.floor(Date.now() / 1000)).run();
    const habis = String(Math.floor(Date.now() / 1000) + LAMA); return [{}, kue(habis + '.' + await tanda(sandi, habis), LAMA)];
  }
  if (!Object.hasOwn(admin, a)) gagal('Permintaan tidak dikenal.', 404);
  if (!await sudahMasuk(req, sandi)) gagal('Silakan masuk lagi.', 401);
  return [await admin[a](DB, d)];
}

export async function onRequestPost({ request: req, env }) {
  const balas = (isi, status = 200, k) => Response.json(isi, { status, headers: { 'Cache-Control': 'no-store', ...(k && { 'Set-Cookie': k }) } });
  try {
    const asal = req.headers.get('Origin'); if (asal && asal !== new URL(req.url).origin) gagal('Permintaan ditolak.', 403);
    if (!env.DB) return balas({ ok: false, pesan: 'Database belum dipasang di Cloudflare. Tambahkan D1 binding bernama DB, lalu deploy ulang.' }, 503);
    if (Number(req.headers.get('Content-Length')) > 2e6) gagal('Data terlalu besar.', 413);
    let m; try { m = await req.json(); } catch { gagal('Permintaan tidak bisa dibaca.'); }
    const a = String(m?.a), d = m?.d && typeof m.d === 'object' ? m.d : {}; let r;
    try { r = await layani(a, d, req, env); }
    catch (e) { if (!/no such table/i.test(e.message)) throw e; await siapkan(env, req.url); r = await layani(a, d, req, env); }
    return balas({ ...r[0], ok: true }, 200, r[1]);
  } catch (e) {
    if (e.kode) return balas({ ok: false, pesan: e.message, kode: e.kode }, e.kode);
    if (!e.aman) console.error(e);
    return balas({ ok: false, pesan: e.aman ? e.message : 'Server sedang bermasalah. Coba lagi sebentar.' }, 503);
  }
}
