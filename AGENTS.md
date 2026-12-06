# Panduan Agen PETORA

## Stack
- Next.js 16 App Router, TypeScript strict, Drizzle ORM, PostgreSQL, Better Auth, Zod, shadcn/ui, Tailwind CSS.
- Bahasa utama Indonesia; mata uang IDR; timezone Asia/Jakarta.

## Batasan wajib
- Otorisasi harus diperiksa di server (Server Action atau Route Handler), bukan hanya di UI.
- Nilai uang memakai `numeric`, tidak memakai floating point.
- Jurnal dan transaksi yang sudah diposting tidak dihapus; koreksi memakai reversal.
- Jangan memakai `any` tanpa komentar alasan yang spesifik.
- Jangan menaruh `TODO`, `FIXME`, `not implemented`, stub, atau file kosong di `src/`.
- Jangan membuat dokumen baru kecuali diminta atau ADR memang diperlukan.
- Sebelum menambah helper, fungsi, atau komponen, cari dahulu di `src/` dan `.agents/map.md`.

## Urutan kerja
1. Baca `STATUS.md`.
2. Jalankan `pnpm map` dan baca `.agents/map.md`.
3. Baca `SKILL.md` yang relevan di `.agents/skills/`.
4. Baca dokumentasi Next.js 16 yang relevan di `node_modules/next/dist/docs/`.

## Struktur modul
Ikuti urutan file dan batas ekspor publik yang dijelaskan di `.agents/skills/new-module/SKILL.md`.
Gunakan Server Action atau Route Handler untuk operasi yang memerlukan otorisasi.

## Definisi selesai
- Schema dan relasi tersedia; validasi Zod dan logika bisnis diterapkan.
- Otorisasi server, UI dengan state error/loading/kosong, dan audit trail untuk operasi penting tersedia.
- Unit dan integration test tersedia; E2E mencakup alur kritis.
- Keputusan domain yang belum ditentukan dicatat dalam ADR sebelum implementasi.

## Verifikasi wajib
- `pnpm lint`
- `pnpm exec tsc --noEmit`
- `pnpm vitest run`
- `pnpm check:placeholder`
- `pnpm check:dup`
- `pnpm check:unused`

Jalankan semua pemeriksaan sebelum menyatakan modul selesai.
