# ADR 0001: Kebijakan autentikasi dan otorisasi

- Status: diterima
- Tanggal: 2026-12-06

## Konteks

README menetapkan Better Auth, RBAC granular, isolasi organisasi/cabang, verifikasi email, reset password, dan MFA opsional, tetapi tidak menetapkan alur pendaftaran staf, grant awal, bootstrap admin, atau kewenangan pengelolaan organisasi. Pemilik proyek mengonfirmasi kebijakan berikut sebelum implementasi.

## Keputusan

- Pelanggan dapat mendaftar sendiri; akun staf hanya melalui undangan.
- Verifikasi email diperlukan untuk menggunakan sesi. Reset password dan undangan dikirim melalui Resend.
- Grant role dimulai deny-by-default; tidak ada permission domain yang otomatis diberikan.
- Scope akses bisnis berasal dari membership organisasi/cabang eksplisit. Satu pengguna boleh memegang beberapa role pada scope organisasi atau cabang yang ditetapkan.
- Platform Owner mengelola organisasi, membership, role/permission organisasi, dan cabang. Hak administratif tidak memberikan akses otomatis ke data domain medis atau finansial.
- Platform Owner membuat organisasi dan mengundang Business Owner. Business Owner hanya mendapat hak bawaan untuk mengelola membership, role, dan permission organisasinya; grant domain tetap eksplisit.
- Hanya Platform Owner yang dapat membuat, mengubah, menonaktifkan cabang, atau mengelola membership cabang.
- Administrasi akun dibatasi pada undangan dan membership yang sudah ditetapkan; tidak ada direktori global, suspend/delete akun, atau pencabutan sesi admin.
- MFA tersedia, tetapi tidak diwajibkan.
- Akun Platform Owner pertama di-bootstrap satu kali oleh operator melalui undangan ke alamat email yang dikonfigurasi; role Platform Owner tidak dapat didelegasikan dari UI.
- Undangan bootstrap Platform Owner berlaku 24 jam; undangan staf berlaku 24 jam.
- Tautan verifikasi email dan reset kata sandi berlaku 30 menit; kata sandi baru minimal 8 karakter.

## Konsekuensi

Semua pemeriksaan otorisasi berlangsung di server. Mutasi organisasi, role, permission, membership, cabang, dan undangan harus mencatat audit event. Tidak ada akses data domain yang diberikan sebagai efek samping dari peran administratif.
