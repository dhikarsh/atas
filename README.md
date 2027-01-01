# Web ATAS Ayam Tasikmalaya

- Toko: https://ayamatas.pages.dev/
- Admin: https://ayamatas.pages.dev/admin

Web tayang lewat Cloudflare Pages (proyek `ayamatas`) dan diperbarui otomatis dari cabang `main`. Pesanan dikirim pembeli ke WhatsApp admin dan dicatat di halaman admin.

## Ubah harga

Buka halaman admin, masuk, pilih Harga, ganti angkanya, lalu tekan Simpan harga. Produk, foto, jam buka, dan nomor WhatsApp juga diatur di sana.

## Pemasangan di Cloudflare (sekali saja)

1. Buka D1 SQL database, tekan Create Database, beri nama `atas`, lalu Create.
2. Buka Workers & Pages, pilih `ayamatas`, lalu Settings.
3. Di Bindings, tekan Add, pilih D1 database bindings. Isi Variable name dengan `DB` dan pilih database `atas`.
4. Di Variables and Secrets, tekan Add. Isi nama `SANDI`, isi nilainya dengan kata sandi admin (minimal 10 karakter), pilih Type Secret, lalu Save.
5. Deploy ulang. Tabel dan daftar harga awal dibuat otomatis.

Ganti kata sandi: ubah nilai `SANDI`, lalu deploy ulang. Semua perangkat akan keluar dan perlu masuk lagi.

## Isi berkas

- `assets/awal.json`: harga awal, dan cadangan kalau server sedang mati. Setelah halaman admin terpasang, harga di sini tidak lagi dipakai toko.
- `functions/api.js`: server untuk harga, pesanan, dan masuk admin.
- Kalau server mati, pesanan tetap terbuka di WhatsApp, tetapi tidak tercatat.
