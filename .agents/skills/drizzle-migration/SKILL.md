# Skill: Migrasi Drizzle

## Langkah yang dapat diverifikasi
1. Baca `STATUS.md`, jalankan `pnpm map`, lalu baca schema/relasi domain terkait sebelum mengubah schema.
2. Gunakan tipe PostgreSQL yang tepat; nilai uang harus memakai `numeric`, bukan tipe floating point.
3. Buat migration: `pnpm exec drizzle-kit generate --name <perubahan>`.
4. Periksa SQL migration yang dihasilkan dan pastikan constraint/index serta arah perubahan sesuai schema.
5. Terapkan pada database pengembangan: `pnpm exec drizzle-kit migrate`.
6. Verifikasi schema/migration dengan test integrasi dan semua gerbang pada `AGENTS.md`.

## Contoh kode
```ts
import { numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const servicePrices = pgTable("service_prices", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
});
```

Verifikasi contoh: hasil migration memiliki kolom `amount numeric(12, 2) NOT NULL`.
