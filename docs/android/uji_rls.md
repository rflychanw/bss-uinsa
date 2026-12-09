# Hasil Uji Keamanan RLS — Aplikasi Android BSS

Tanggal uji: 6 Desember 2026
Project Supabase: `djwbzkjxvikmrmvwneuu` (`BankSampahSyariah`)
Metode: skrip otomatis Node (`@supabase/supabase-js` anon key) dengan 3 akun uji terisolasi (Nasabah A, Nasabah B, Petugas). Seluruh data uji dibersihkan kembali setelah selesai.

| # | Skenario Uji | Ekspektasi | Hasil Teramati | Status |
|---|---|---|---|---|
| 1 | Nasabah A membaca `setoran_nasabah` milik Nasabah B | 0 baris | `0 baris` | Lolos |
| 2 | Nasabah A membaca `penarikan_saldo` milik Nasabah B | 0 baris | `0 baris` | Lolos |
| 3 | Nasabah A membaca `nasabah` milik Nasabah B | 0 baris | `0 baris` | Lolos |
| 4 | Nasabah A melakukan `INSERT` ke `setoran_nasabah` | Ditolak | Ditolak: `new row violates row-level security policy for table "setoran_nasabah"` | Lolos |
| 5 | Nasabah A melakukan `UPDATE` `penarikan_saldo` milik Nasabah B ke status `selesai` | Ditolak / 0 baris terdampak | `0 baris terdampak` (tidak ada baris yang berubah) | Lolos |
| 6 | Nasabah A memanggil RPC `ringkasan_bendahara()` | Ditolak | Ditolak: `Akses ditolak: hanya bendahara atau admin yang dapat mengakses ringkasan keuangan.` | Lolos |
| 7 | Petugas melakukan `UPDATE` `penarikan_saldo` menjadi `selesai` | Sesuai kebijakan `penarikan_update_bendahara_petugas` | **Berhasil** mengubah status menjadi `selesai` | Catatan |

## Catatan untuk Pengelola Sistem
- Pada uji #7, akun dengan peran `petugas` diizinkan oleh kebijakan RLS `penarikan_update_bendahara_petugas` di [database/schema.sql](../../database/schema.sql) untuk memperbarui `penarikan_saldo` (`'bendahara', 'petugas', 'admin'`).
- Sesuai aturan kerja, kebijakan RLS tersebut **tidak diubah**. Jika secara operasional validasi penarikan seharusnya hanya boleh dilakukan oleh `bendahara` dan `admin`, beri tahu agar kebijakan `penarikan_update_bendahara_petugas` dapat diperketat pada migrasi berikutnya.
