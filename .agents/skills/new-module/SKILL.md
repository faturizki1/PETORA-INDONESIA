# Skill: Membuat modul

## Langkah yang dapat diverifikasi
1. Baca `STATUS.md`, jalankan `pnpm map`, dan cari nama/domain terkait pada `.agents/map.md` serta `src/`.
2. Buat satu folder `src/modules/<domain>/`; jangan menambah file kosong.
3. Isi urutan berikut sesuai kebutuhan domain: `schemas/<entity>.ts` (Drizzle), `validations/<entity>.ts` (Zod), `services/<entity>.ts` (aturan bisnis), `actions/<verb>.ts` (otorisasi dan mutasi server), `components/<entity>-form.tsx` (error/loading/empty), lalu test unit/integrasi.
4. Ekspor kontrak publik dari `index.ts`; simpan detail implementasi internal di `internal/`.
5. Catat dependensi modul lewat ekspor publik, tambahkan audit trail untuk mutasi penting, lalu jalankan semua gerbang pada `AGENTS.md`.
6. Tandai modul selesai di `STATUS.md` hanya setelah semua gerbang lulus.

## Contoh kode
```ts
import { z } from "zod";

export const createPetSchema = z.object({
  name: z.string().trim().min(1),
  organizationId: z.string().uuid(),
});
```

Verifikasi contoh: `pnpm exec tsc --noEmit` dan test validasi menerima nama valid serta menolak nama kosong.
