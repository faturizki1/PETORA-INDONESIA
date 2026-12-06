# ADR 0002: Akses data profil dan kesehatan hewan

- Status: diterima
- Tanggal: 2026-12-06

## Konteks

README memasukkan alergi, kondisi khusus, berat badan, pola makan, perilaku, dan catatan pemilik pada profil hewan, tetapi belum menetapkan apakah staf cabang boleh mengaksesnya. Pemilik proyek mengonfirmasi kebijakan sebelum implementasi.

## Keputusan

- Informasi kesehatan pada profil hewan merupakan informasi yang dilaporkan pelanggan, bukan diagnosis atau rekam medis klinis.
- Pelanggan dapat membaca dan mengubah profil serta informasi kesehatannya sendiri.
- Pelanggan harus membagikan hewan secara eksplisit ke cabang sebelum anggota cabang dapat mengaksesnya. Pelanggan dapat mencabut pembagian kapan saja.
- Staf harus menjadi anggota cabang aktif dan memiliki grant `pets:read` untuk membaca atau `pets:update` untuk mengubah data hewan yang dibagikan ke cabang tersebut.
- Perubahan data oleh staf dan perubahan pembagian dicatat dalam audit trail.
- Tautan profil publik, QR publik, dan ringkasan medis publik tidak termasuk cakupan.

## Konsekuensi

Data hewan disimpan terpusat dan pemiliknya ditentukan dari sesi terautentikasi. Relasi ke cabang hanya diberikan melalui persetujuan eksplisit pelanggan. Data diagnosis, perawatan, vaksinasi, dan rekam medis tetap menjadi cakupan modul medis berikutnya.
