# Panduan Agen PETORA

## Stack
- Next.js 16 App Router, TypeScript strict, Drizzle ORM, PostgreSQL, Better Auth, Zod, shadcn/ui, Tailwind CSS.
- Bahasa utama Indonesia; mata uang IDR; timezone Asia/Jakarta.

## UI & Design System
- **Apple-style modern**: clean, minimal, high contrast, generous whitespace, SF Pro / system font stack, subtle shadows, rounded corners (12–16px), smooth transitions (150–200ms), motion-reduce support.
- Komponen berbasis shadcn/ui + Tailwind; extend theme di `tailwind.config.ts` untuk warna, radius, shadow, spacing Apple-like.
- Dark mode default; light mode opsional.
- Aksesibilitas: WCAG AA, focus-visible, reduced-motion, semantic HTML.
- Ikon: Lucide React (consistent stroke 2px).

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
5. **Setelah menyelesaikan tugas: perbarui `STATUS.md`** — update domain terkait, DoD, bug, dan ringkasan progres.

## Struktur modul
Ikuti urutan file dan batas ekspor publik yang dijelaskan di `.agents/skills/new-module/SKILL.md`.
Gunakan Server Action atau Route Handler untuk operasi yang memerlukan otorisasi.

## Definisi selesai
- Schema dan relasi tersedia; validasi Zod dan logika bisnis diterapkan.
- Otorisasi server, UI dengan state error/loading/kosong, dan audit trail untuk operasi penting tersedia.
- Unit dan integration test tersedia; E2E mencakup alur kritis.
- Keputusan domain yang belum ditentukan dicatat dalam ADR sebelum implementasi.
- `STATUS.md` diperbarui mencerminkan status domain, DoD, dan bug terkini.

## Verifikasi wajib
- `pnpm lint`
- `pnpm exec tsc --noEmit`
- `pnpm vitest run`
- `pnpm check:placeholder`
- `pnpm check:dup`
- `pnpm check:unused`

Jalankan semua pemeriksaan sebelum menyatakan modul selesai.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
