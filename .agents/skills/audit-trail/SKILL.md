# Skill: Audit trail

## Langkah yang dapat diverifikasi
1. Baca `STATUS.md`, jalankan `pnpm map`, dan temukan audit API/schema yang sudah ada sebelum menambahkan mekanisme.
2. Untuk mutasi penting, rekam aktor terverifikasi server, organisasi/cabang, aksi, entitas, waktu, dan perubahan relevan tanpa menyimpan rahasia.
3. Tulis perubahan bisnis dan audit event dalam transaksi database yang sama agar keduanya berhasil atau gagal bersama.
4. Perlakukan audit record sebagai append-only; koreksi melalui event baru, bukan mengubah riwayat.
5. Tambahkan test yang memeriksa event tercatat saat mutasi berhasil dan tidak tercatat jika transaksi gagal.
6. Jalankan semua gerbang pada `AGENTS.md`.

## Contoh kode
```ts
await db.transaction(async (tx) => {
  const updated = await updatePet(tx, petId, input);
  await appendAuditEvent(tx, {
    actorId: actor.userId,
    action: "pet.updated",
    entityId: updated.id,
    organizationId: actor.organizationId,
  });
});
```

Verifikasi contoh: test membaca perubahan pet dan event audit setelah commit, lalu memastikan rollback membatalkan keduanya.
