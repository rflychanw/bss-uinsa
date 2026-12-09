# Hasil Pengujian Aplikasi Android BSS (Rilis 1)

## A. Verifikasi Otomatis & Build (Sudah Dijalankan)

| Pemeriksaan | Hasil | Keterangan |
|---|---|---|
| TypeScript (`mobile`: `npx tsc --noEmit`) | Lolos | 0 error |
| ESLint & React Compiler (`mobile`: `npx expo lint`) | Lolos | 0 error, 0 warning |
| Bundle Android (`npx expo export --platform android`) | Lolos | 1593 modul ter-bundle ke Hermes (`.hbc` 4,5 MB) |
| Kesehatan proyek (`npx expo-doctor`) | Lolos | 20/20 pemeriksaan tanpa masalah |
| Build web (`npm run build` di root) | Lolos | Semua halaman & route `/api/akun/hapus` ter-build |
| Build release APK lokal (`gradlew assembleRelease`) | Lolos | `mobile/android/app/build/outputs/apk/release/BSS-UINSA-v1.0.0.apk` (**52,79 MB** / 55.350.957 byte, arsitektur `armeabi-v7a` + `arm64-v8a`), tanda tangan rilis V2 terverifikasi `apksigner` (`CN=BSS FEBI UINSA`) |
| Pemeriksaan kunci rahasia di `mobile/` | Lolos | Tidak ada `service_role` di kode maupun `.env` |
| Uji RLS database (`docs/android/uji_rls.md`) | Lolos | 6/6 pembatasan nasabah lolos; perilaku petugas tercatat |
| Uji API Fase 1 (`verify_fase1.mjs`) | Lolos | 10/10 skenario (`/api/daftar`, `/api/storage/signed-url`, 4 kasus `/api/akun/hapus`) |

## B. Daftar Uji Perangkat Fisik (Menunggu Deploy Web & Instalasi di HP)

> [!IMPORTANT]
> Sebelum menjalankan skenario U1, U3, U11 pada perangkat fisik, pastikan perubahan web Fase 1 (`POST /api/akun/hapus`, Bearer auth pada `/api/storage/signed-url`, dan nomor sequence di `/api/daftar`) sudah di-deploy ke `https://bss-uinsa.vercel.app`.

| # | Skenario | Hasil yang Diharapkan | Status | Catatan Perangkat |
|---|---|---|---|---|
| U1 | Daftar akun baru dengan 3 foto dari kamera | Berhasil, nomor buku `BSS-xxxx` dari sequence, foto terlihat di aktivasi | Menunggu uji fisik | — |
| U2 | Login nasabah status menunggu | Masuk layar Menunggu Verifikasi | Menunggu uji fisik | — |
| U3 | Petugas mengaktifkan akun U1 dari HP | Nasabah bisa login & masuk ke Beranda | Menunggu uji fisik | — |
| U4 | Petugas mencatat 3 item untuk nasabah U1 | Nomor `ST-xxxxxxx`, muncul di riwayat nasabah | Menunggu uji fisik | — |
| U5 | Bendahara memverifikasi setoran U4 | Saldo nasabah bertambah, sama di web & HP | Menunggu uji fisik | — |
| U6 | Nasabah tarik e-wallet Rp 5.000 | Ditolak dengan pesan minimal Rp 10.000 | Menunggu uji fisik | — |
| U7 | Nasabah tarik lebih dari saldo | Ditolak dengan pesan "Saldo tidak mencukupi..." | Menunggu uji fisik | — |
| U8 | Nasabah tarik tunai valid + tombol WA | Tersimpan `menunggu`, WhatsApp terbuka berisi rincian | Menunggu uji fisik | — |
| U9 | Bendahara menyelesaikan penarikan U8 | Saldo nasabah berkurang | Menunggu uji fisik | — |
| U10 | Ubah harga dari HP bendahara | Kalkulator nasabah & form petugas memakai harga baru | Menunggu uji fisik | — |
| U11 | Hapus akun (4 skenario T1.6) | Sesuai harapan; riwayat tetap ada di rekap web | Menunggu uji fisik | — |
| U12 | Logout staf lalu login nasabah di HP yang sama | Tidak ada data staf tersisa | Menunggu uji fisik | — |
| U13 | Nasabah mencoba buka rute petugas via `bssuinsa://` | Ditolak / dialihkan ke grup nasabah | Menunggu uji fisik | — |
| U14 | Mode pesawat di tengah aplikasi | Banner offline muncul, aksi simpan terkunci, pulih saat online | Menunggu uji fisik | — |
| U15 | Tutup paksa & buka ulang | Sesi tetap login, mendarat sesuai peran | Menunggu uji fisik | — |
| U16 | Admin login | Menampilkan layar info dashboard web | Menunggu uji fisik | — |
