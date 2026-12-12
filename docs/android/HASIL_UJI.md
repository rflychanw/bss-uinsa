# Hasil Pengujian Aplikasi Android BSS (Rilis 1)

## A. Verifikasi Otomatis & Build (Sudah Dijalankan)

| Pemeriksaan | Hasil | Keterangan |
|---|---|---|
| TypeScript (`mobile`: `npx tsc --noEmit`) | Lolos | 0 error |
| ESLint & React Compiler (`mobile`: `npx expo lint`) | Lolos | 0 error, 0 warning |
| ESLint Web (`npm run lint`) | Lolos | `eslint .` (`eslint-config-next@16.4.6`) 0 error, 0 warning |
| Bundle Android (`npx expo export --platform android`) | Lolos | 1593 modul ter-bundle ke Hermes (`.hbc` 4,5 MB) |
| Kesehatan proyek (`npx expo-doctor`) | 19/20 lolos | 1 peringatan versi patch SDK 58 terbaru di npm sengaja tidak di-upgrade agar cocok dengan hasil uji emulator |
| Build web (`npm run build` di root) | Lolos | 33 halaman & route API (`/api/admin/akun`, `/api/akun/hapus`, `/api/daftar`, `/api/storage/signed-url`, `/api/supabase/health`) ter-build dan font `Roundo` serta aset `.webp` lokal disajikan lewat `next start` (HTTP 200) |
| Build release APK lokal (`gradlew assembleRelease`) | Lolos | `mobile/android/app/build/outputs/apk/release/BSS-UINSA-v1.0.0.apk` (**52,7 MiB** / 55.208.273 byte, arsitektur `armeabi-v7a` + `arm64-v8a`), tanda tangan rilis V2 terverifikasi `apksigner` (`CN=BSS FEBI UINSA`, SHA-256 `ac43e7e9075e3b0710e81aaf36b9fd2099fffa81b1b9f6710628378ad1e624d2`) |
| Pemeriksaan kunci rahasia di `mobile/` | Lolos | Tidak ada `service_role` di kode maupun `.env` |
| Uji RLS database (`docs/android/uji_rls.md`) | Lolos | 6/6 pembatasan nasabah lolos; perilaku petugas tercatat |
| Uji API Fase 1 (`verify_fase1.mjs`) | Lolos | 10/10 skenario (`/api/daftar`, `/api/storage/signed-url`, 4 kasus `/api/akun/hapus`) |
| Uji E2E live produksi (`e2e_live_test.mjs`) | Lolos | 14/14 skenario alur data end-to-end ke `https://bss-uinsa.vercel.app` & Supabase produksi |

## B. Hasil Uji Emulator Android 14 (`bss_pixel`) & Server Produksi

Diuji pada **Android Emulator API 34 (`bss_pixel`, RAM `2560 MB`, GPU SwiftShader)** memakai build rilis `x86_64` dari kode & konfigurasi yang sama (karena `SoLoader` dengan `extractNativeLibs=false` pada APK universal ARM membutuhkan `lib/x86_64` saat berjalan di host emulator `x86_64`), terhubung langsung ke `https://bss-uinsa.vercel.app` dan Supabase produksi, lalu seluruh data uji dibersihkan kembali.

> [!NOTE]
> **Bug navigasi ditemukan & diperbaiki saat uji emulator:** pada `expo-router ~58.0.34`, menandai rute dengan `options={{ href: null }}` di dalam `<Tabs>` memicu redirect otomatis kembali ke tab pertama (`Ringkasan`/`Beranda`). Arsitektur `(bendahara)` dan `(nasabah)` sudah diperbarui memakai `<Stack>` membungkus `(tabs)` sehingga `Alur Penjualan Pengepul`, `Daftar Harga Sampah`, `Rekap Keuangan`, dan `Hapus Akun` terbuka normal beserta dukungan tombol Back Android.
>
> **Penyempurnaan navigasi Nasabah (Opsi B) & Pass 2–4 Anti-Slop + Optimasi:** tab bawah ke-4 Nasabah kini didedikasikan untuk **`Tabungan`** (*Buku Tabungan Digital* dengan ringkasan kredit/debet & mutasi urut nomor), sementara **`Alur Penjualan Pengepul`** dipindah ke rute `<Stack>` yang dibuka dari kartu di `Beranda` maupun menu `Akun`. Setelah pass ke-4 (pembersihan timer clipboard `salinVaTimerRef` saat unmount di layar `Daftar`, token `--ink-muted`, sinkronisasi `useBssRevision()` bebas `set-state-in-effect`, serta konfigurasi `eslint-config-next@16.4.6`), `npx tsc --noEmit` (0 error), `npx expo lint` (0 error, 0 warning), build `x86_64` APK (`18m36s`), dan uji ulang penuh `emu_test_opsib.mjs` di emulator `bss_pixel` (`5m3s`, Nasabah `BSS-0235`) lolos menyeluruh (`Beranda` -> `Tabungan` -> `Riwayat` -> `Pengepul` Stack -> `Akun` + `Hapus Akun` Stack + `Daftar Salin VA` dengan `FINAL LOGCAT ERRORS: NONE`), seluruh 3 akun uji sementara dibersihkan, dan APK ARM final [BSS-UINSA-v1.0.0.apk](../../mobile/android/app/build/outputs/apk/release/BSS-UINSA-v1.0.0.apk) (`23m33s`, `55.208.273` byte / `52,7 MiB`) selesai dibangun serta lolos `apksigner`.

| # | Skenario | Hasil yang Diharapkan | Status | Catatan Emulator / Perangkat |
|---|---|---|---|---|
| U1 | Daftar akun baru dengan 3 foto | Berhasil, nomor buku `BSS-xxxx` dari sequence, foto terlihat di aktivasi | Lolos (Emulator + Live) | Kamera emulator (`16 KB`) & Photo Picker Galeri (`75 KB`) -> nomor sequence `BSS-0218` |
| U2 | Login nasabah status menunggu | Masuk layar Menunggu Verifikasi | Lolos (Emulator) | Layar *Pendaftaran Sedang Diperiksa* tampil; status `ditolak` juga diuji tampil normal |
| U3 | Petugas mengaktifkan akun U1 | Nasabah bisa login & masuk ke Beranda | Lolos (Emulator + Live) | 3 bukti diambil via `/api/storage/signed-url` Bearer; diaktifkan menjadi `aktif` |
| U4 | Petugas mencatat 3 item setoran | Nomor `ST-xxxxxxx`, muncul di riwayat nasabah | Lolos (Emulator + Live) | `6,5 kg` / `Rp 9.700` -> `ST-0095778`, `ST-0095779`, `ST-0095780` |
| U5 | Bendahara memverifikasi setoran U4 | Saldo nasabah bertambah, sama di web & HP | Lolos (Emulator + Live) | Ringkasan RPC tampil; 3 setoran diverifikasi -> saldo nasabah `Rp 9.700` |
| U6 | Nasabah tarik e-wallet Rp 5.000 | Ditolak dengan pesan minimal Rp 10.000 | Lolos (Emulator) | Muncul alert *"Minimal penarikan via E-Wallet adalah Rp 10.000..."* |
| U7 | Nasabah tarik lebih dari saldo | Ditolak dengan pesan "Saldo tidak mencukupi..." | Lolos (Emulator) | Tarik `Rp 50.000` ditolak: *"Saldo tidak mencukupi. Saldo tersedia: Rp 9.700."* |
| U8 | Nasabah tarik tunai valid + tombol WA | Tersimpan `menunggu`, link WA bendahara terbuka | Lolos (Emulator, tanpa app WA) | `TRK-0098806` (`Rp 2.000`) tercatat; tombol WA memicu intent URL eksternal (emulator tidak memasang WhatsApp) |
| U9 | Bendahara menyelesaikan penarikan U8 | Saldo nasabah berkurang | Lolos (Emulator + Live) | Saldo berkurang `Rp 2.000` menjadi `Rp 7.700` |
| U10 | Layar pricelist bendahara | Master Pricelist terbuka & kalkulator sinkron | Sebagian (Baca Saja) | Layar *Master Pricelist* & *Kalkulator Setoran* teruji tampil; perubahan harga tidak ditulis ke DB produksi |
| U11 | Hapus akun (4 skenario T1.6) | Sesuai harapan; riwayat tetap ada di rekap web | Lolos (Emulator + Live) | Teruji penuh `MASIH_DIPROSES`, `SALDO_MASIH_ADA` (`Rp 7.700`), dan `Donasi` -> `"Akun Anda Telah Dihapus"`; saldo `0` teruji di E2E API |
| U12 | Logout staf lalu login nasabah | Tidak ada data staf tersisa | Lolos (Emulator) | Logout Petugas & Bendahara membersihkan sesi; login Nasabah langsung masuk grup Nasabah |
| U13 | Nasabah buka rute petugas via `bssuinsa://` | Ditolak / dialihkan ke grup nasabah | Lolos (Emulator) | `bssuinsa://(petugas)/setoran` tetap bertahan di grup Nasabah |
| U14 | Mode pesawat di tengah aplikasi | Banner offline muncul, aksi simpan terkunci, pulih saat online | Lolos (Emulator) | Banner merah *"Offline: tidak ada koneksi internet. Aksi simpan dinonaktifkan."* muncul & pulih saat online |
| U15 | Tutup paksa & buka ulang | Sesi tetap login, mendarat sesuai peran | Lolos (Emulator) | `am force-stop` + buka ulang tetap login di Beranda (`TotalTime` cold start `2872 ms`, reopen `4595 ms`) |
| U16 | Admin login | Menampilkan layar info dashboard web | Lolos (Emulator) | Tampil kartu *Peran Admin — Gunakan Dashboard Web* + tombol keluar |
