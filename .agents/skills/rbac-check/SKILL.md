# Skill: Pemeriksaan RBAC

## Langkah yang dapat diverifikasi
1. Baca `STATUS.md`, jalankan `pnpm map`, dan baca peta ekspor serta kontrak permission yang sudah tersedia.
2. Terapkan pemeriksaan identitas dan permission di setiap Server Action/Route Handler sebelum membaca atau mengubah data.
3. Periksa scope organisasi/cabang dari identitas server; jangan percaya ID aktor, role, atau scope dari form.
4. Tolak akses dengan error eksplisit; jangan mengandalkan tombol tersembunyi di UI.
5. Tambahkan test untuk aktor tanpa sesi, tanpa permission, lintas organisasi/cabang, dan akses yang diizinkan.
6. Jalankan semua gerbang pada `AGENTS.md`.

## Contoh pola
```ts
"use server";

export async function updateBranchSettings(input: unknown) {
  const actor = await requirePermission("branches:update");
  const parsed = updateBranchSettingsSchema.parse(input);
  return saveSettings({
    organizationId: actor.organizationId,
    branchId: actor.branchId,
    settings: parsed,
  });
}
```

Verifikasi contoh: test memastikan `requirePermission` berjalan sebelum `saveSettings` dan menolak aktor tanpa izin.
