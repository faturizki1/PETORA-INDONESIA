# ADR 0003: Kebijakan keuangan dan akuntansi

- Status: diterima
- Tanggal: 2026-12-06

## Keputusan

- Jurnal double-entry harus seimbang pada debit dan kredit sebelum diposting.
- Jurnal dengan status posted bersifat immutable. Koreksi hanya melalui jurnal reversal baru.
- Periode akuntansi bulanan memiliki status open atau closed. Posting ke periode closed ditolak.
- Payroll pada implementasi awal menyimpan periode dan total gross/net, tanpa kalkulasi pajak otomatis.
- Receiving dan invoice supplier bersifat operasional; tidak otomatis membuat jurnal.
- Supplier tidak boleh mengganti data transaksi yang sudah diposting; koreksi memakai reversal atau adjustment tercatat.

## Konsekuensi

Seluruh nilai uang disimpan sebagai `numeric`. Semua posting dan reversal terjadi dalam transaksi database yang juga mencatat audit append-only.
