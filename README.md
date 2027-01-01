# Web ATAS Ayam Tasikmalaya

Alamat web: https://ayamatas.pages.dev/

Web ini statis dan tayang lewat Cloudflare Pages (proyek `ayamatas`), otomatis diperbarui dari cabang `main`. Pesanan dikirim pembeli ke WhatsApp admin.

## Ubah harga

Selama Google Sheet belum tersambung, harga ada di `assets/awal.json`. Buka berkasnya di GitHub, tekan ikon pensil, ganti angka `harga` dan tanggal `harga_per`, lalu tekan Commit changes. Web ikut berubah beberapa menit kemudian.

## Sambungkan Google Sheet

Setelah tersambung, harga diubah dari Google Sheet (bisa lewat HP) dan setiap pesanan dicatat otomatis di sana.

1. Buka https://script.new dengan akun Google yang akan menyimpan data.
2. Hapus isinya, tempel seluruh isi `server/Code.gs`, lalu simpan.
3. Pilih fungsi `pasang`, tekan Run, lalu izinkan aksesnya. Google Sheet "ATAS: harga dan pesanan" muncul di Google Drive.
4. Tekan Deploy, New deployment, pilih Web app. Isi Execute as: Me, dan Who has access: Anyone. Tekan Deploy.
5. Salin alamat yang berakhiran `/exec` ke `assets/server.js`.

Isi sheet:
- Harga: harga per kg, keterangan, dan kolom `tampil` (ya atau tidak). Produk baru perlu `id` angka yang belum dipakai.
- Pesanan: satu baris per pesanan, ada pilihan status. Ongkir tidak dicatat karena dibayar ke driver.
- Toko: nomor WhatsApp, alamat, jam buka, dan cara bayar. `buka` diisi 0 kalau toko tutup.
