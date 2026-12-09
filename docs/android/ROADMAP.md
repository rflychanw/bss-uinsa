# Roadmap Fitur Lanjutan — Aplikasi Android BSS

Fitur di bawah ini **sengaja tidak dikerjakan di Rilis 1** (lihat [`TASKS.md`](./TASKS.md)). Disimpan sebagai rencana. Kerjakan hanya setelah Rilis 1 stabil dipakai dan pengguna memberi persetujuan per item.

Urutan di bawah adalah urutan yang disarankan berdasarkan dampak terhadap biaya.

---

## Rilis 2 — Mempercepat Operasional Pos Timbang

| # | Fitur | Manfaat | Kebutuhan teknis |
|---|---|---|---|
| R2.1 | **Kartu Nasabah QR** | Nasabah menunjukkan QR, petugas tidak perlu mengetik nama | `react-native-qrcode-svg`; QR berisi `no_buku_tabungan` saja (bukan token); kecerahan layar dinaikkan saat kartu dibuka |
| R2.2 | **Scan QR oleh petugas** | Pencatatan setoran < 30 detik | `expo-camera` (barcode scanner); cadangan pencarian manual tetap ada; izin kamera sudah tersedia |
| R2.3 | **Mode offline petugas** | Pencatatan tetap jalan saat sinyal hilang di pos | Kolom `client_ref uuid UNIQUE` di `setoran_nasabah` (dan `penarikan_saldo`); antrean lokal (MMKV/SQLite); kirim otomatis saat online; indikator "N setoran belum terkirim"; pricelist & daftar nasabah aktif di-cache |
| R2.4 | **Struk digital setoran** | Bukti untuk nasabah | Layar ringkasan + bagikan ke WA sebagai teks/gambar |

## Rilis 3 — Notifikasi & Realtime

| # | Fitur | Manfaat | Kebutuhan teknis |
|---|---|---|---|
| R3.1 | **Push notification** | Menggantikan kirim WA manual ke bendahara | Tabel `device_token` & `notifikasi`; Database Webhook → Supabase Edge Function → Expo Push/FCM; perlu project Firebase |
| R3.2 | Daftar peristiwa notifikasi | — | Pendaftaran baru (petugas/bendahara), akun disetujui/ditolak, setoran dicatat & terverifikasi, penarikan diajukan (bendahara), penarikan selesai/ditolak, perubahan harga (opsional) |
| R3.3 | **Kotak masuk notifikasi** di aplikasi | Riwayat pemberitahuan | Layar daftar dari tabel `notifikasi`, tandai dibaca |
| R3.4 | **Antrean realtime** bendahara & aktivasi petugas | Tidak perlu tarik-untuk-muat-ulang | Supabase Realtime pada `penarikan_saldo` (status menunggu) & `nasabah` (status menunggu) |
| R3.5 | Deep link dari notifikasi | Ketuk notifikasi → langsung ke detail | Skema `bssuinsa://` sudah disiapkan di Rilis 1 |

## Rilis 4 — Keamanan & Kenyamanan Akun

| # | Fitur | Catatan |
|---|---|---|
| R4.1 | **Kunci biometrik / PIN** | `expo-local-authentication`; disarankan wajib untuk bendahara karena HP pribadi |
| R4.2 | Logout otomatis staf setelah X hari tidak aktif | Penting karena perangkat pribadi |
| R4.3 | **Masuk dengan Google** | Enum `google` sudah ada di `auth_provider_type` |
| R4.4 | Lupa sandi via email | Supabase Auth reset password + deep link |
| R4.5 | Sembunyikan isi layar saldo di daftar aplikasi terakhir | `FLAG_SECURE`, opsional |

## Rilis 5 — Pengalaman Nasabah

| # | Fitur | Catatan |
|---|---|---|
| R5.1 | Buku tabungan **PDF** (unduh/bagikan) | `expo-print` + `expo-sharing` |
| R5.2 | **Info BSS**: jadwal buka pos, lokasi (Google Maps), kontak, panduan memilah sampah | Tabel `app_config` / konten statis |
| R5.3 | **Dampak lingkungan** ("X kg sampah terselamatkan") | Dari `total_berat_semua_kg` |
| R5.4 | Mode gelap | Token tema sudah dipisah di `mobile/ui/tema.ts` |
| R5.5 | Grafik setoran per bulan | Untuk nasabah & bendahara |

## Rilis 6 — Distribusi & Infrastruktur

| # | Item | Catatan |
|---|---|---|
| R6.1 | **Publikasi Google Play** | Akun Play Console (sebaiknya atas nama lembaga), kebijakan privasi publik, formulir Data safety, tautan web hapus akun (fitur hapus akun di aplikasi sudah ada sejak Rilis 1), closed testing sesuai aturan Google, target API terbaru, profil build `production` (AAB) sudah disiapkan |
| R6.2 | **Update OTA** (EAS Update) | Perbaikan JS tanpa memasang ulang APK |
| R6.3 | `app_config`: versi minimum & mode perbaikan | Memaksa update bila ada perubahan skema yang tidak kompatibel |
| R6.4 | **Unggah foto langsung ke Storage** (signed upload URL) | Menggantikan base64 di `/api/daftar`; lebih tahan sinyal lemah |
| R6.5 | Pindah API ke **Supabase Edge Functions** | `/api/daftar`, `/api/akun/hapus`, `/api/storage/signed-url` tidak lagi bergantung pada deploy web |
| R6.6 | Monitoring crash & error (**Sentry**) + analitik tanpa data pribadi | Ukur crash-free sessions ≥ 99,5% |
| R6.7 | Uji otomatis alur (Maestro) & uji RLS otomatis di CI | Menggantikan checklist manual |
| R6.8 | Migrasi penuh web ke `shared/` | Hapus duplikasi logika yang tersisa di `lib/bss.ts` & `lib/supabase/sync.ts` |
| R6.9 | Web: ganti `sinkronkanDataSupabase()` (muat semua data) dengan paging | Manfaat performa juga untuk web |
| R6.10 | Kolom `audit_log.sumber` (`web` / `android`) | Penelusuran asal perubahan |

## Rilis 7 — Opsional / Jangka Panjang

| # | Fitur | Catatan |
|---|---|---|
| R7.1 | Integrasi **timbangan digital Bluetooth** | Berat terbaca otomatis; tergantung model timbangan |
| R7.2 | Pecah menjadi dua build variant (Nasabah & Staf) | Hanya bila modul staf menjadi besar; kode tetap satu |
| R7.3 | Modul admin di aplikasi | Saat ini sengaja tetap di web |
| R7.4 | Ekspor rekap Excel/PDF dari aplikasi | Saat ini tersedia di web |

---

## Catatan Teknis yang Sudah Disiapkan di Rilis 1

Fondasi berikut dibuat di Rilis 1 agar fitur di atas mudah ditambahkan:
- Skema URL `bssuinsa://` (untuk deep link notifikasi)
- Folder `shared/` untuk aturan bisnis bersama
- Sequence nomor transaksi di database (aman untuk mode offline)
- Endpoint API menerima token Bearer
- Profil build `production` (AAB) di `eas.json`
