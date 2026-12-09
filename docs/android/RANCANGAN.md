# Rancangan Aplikasi Android — Bank Sampah Syariah (BSS) FEBI UINSA

Dokumen ini berisi analisis dan spesifikasi aplikasi Android untuk BSS. Dasarnya adalah sistem web yang sudah berjalan di repo `banksampahsyariah`: Next.js 16 + Supabase, commit `f816933`.

---

## 1. Ringkasan Keputusan

| Pertanyaan | Rekomendasi |
|---|---|
| Satu aplikasi atau dua? | **Satu aplikasi.** Menu dan tampilan menyesuaikan peran (nasabah / petugas / bendahara) yang dibaca dari tabel `users.role`. |
| Peran admin? | **Tetap di web.** CRUD akun, monitoring sistem, dan laporan keuangan penuh lebih nyaman di layar lebar dan lebih aman bila tidak ada di ponsel. |
| Teknologi | **React Native + Expo (TypeScript)**. Bahasanya sama dengan tim web, `supabase-js` bisa dipakai langsung, dan tipe di `lib/supabase/types.ts` serta aturan bisnis di `lib/bss.ts` bisa dipakai ulang. |
| Backend | **Supabase yang sama** (database, RLS, trigger, storage). Ada sedikit tambahan tabel dan fungsi (bagian 7). |
| Fitur kunci pembeda dari web | Kartu QR nasabah + pemindai QR untuk petugas, notifikasi push, mode offline di pos timbang, unggah foto langsung dari kamera. |

---

## 2. Analisis: Satu Aplikasi vs Dua Aplikasi

### Kondisi sekarang
Sistem web sudah memakai satu basis kode untuk 4 peran: `nasabah`, `petugas`, `bendahara`, `admin`. Hak akses ditegakkan di database lewat RLS (`private.current_user_role()`, `private.current_nasabah_id()`), bukan hanya di tampilan. Ini kunci yang membuat opsi satu aplikasi aman.

### Perbandingan

| Aspek | Satu aplikasi (role-based) | Dua aplikasi (Nasabah & Staf) |
|---|---|---|
| Biaya pengembangan | Rendah: satu kode, satu build, satu rilis | ~1,5–2× lipat: dua listing Play Store, dua siklus rilis |
| Keamanan | Aman **selama RLS benar**. Menu staf yang tersembunyi tidak berarti apa-apa tanpa RLS, dan RLS sudah ada. | Sedikit lebih kecil permukaan serangannya di aplikasi nasabah |
| Ukuran aplikasi | Sedikit lebih besar (+ modul petugas/bendahara, ±1–3 MB) | Aplikasi nasabah lebih ramping |
| Pengalaman pengguna | Nasabah tidak pernah melihat menu staf | Sama |
| Staf yang juga nasabah | Cukup ganti akun di aplikasi yang sama | Harus pasang dua aplikasi |
| Perawatan | Satu tempat untuk perbaikan bug | Perbaikan bug harus diterapkan dua kali |

### Kesimpulan
**Satu aplikasi** cocok untuk skala BSS. Jumlah staf sedikit, backend sama, dan RLS sudah ketat. Jika nanti modul staf menjadi besar, kode yang sama bisa dipecah menjadi dua *build variant* (`nasabah` dan `staf`) tanpa menulis ulang.

```mermaid
flowchart TD
    A[Buka aplikasi] --> B{Sudah login?}
    B -- Belum --> C[Layar Masuk / Daftar]
    B -- Sudah --> D{Baca users.role}
    C --> D
    D -- nasabah --> N[Beranda Nasabah]
    D -- petugas --> P[Beranda Petugas]
    D -- bendahara --> K[Beranda Bendahara]
    D -- admin --> W["Info: gunakan dashboard web"]
    N --> X{status_pendaftaran}
    X -- menunggu --> Y[Layar Menunggu Verifikasi]
    X -- ditolak --> Z[Layar Ditolak + alasan + kontak]
    X -- aktif --> N2[Fitur penuh]
```

---

## 3. Pilihan Teknologi

| Opsi | Kelebihan | Kekurangan | Penilaian |
|---|---|---|---|
| **PWA / TWA** (bungkus web yang ada) | Paling cepat (1–2 minggu), tanpa kode baru | Push & kamera terbatas, offline lemah, terasa seperti web | Bagus sebagai **jembatan sementara** |
| **Capacitor** membungkus Next.js | Pakai ulang UI web | Next.js 16 memakai route server & `proxy.ts`, sehingga harus diubah ke static export. UI dashboard web tidak dirancang untuk sentuhan. | Kurang cocok |
| **React Native + Expo** | TypeScript sama, `supabase-js` jalan, kamera/QR/push/secure storage tersedia, build cloud (EAS), update OTA tanpa rilis ulang | Perlu menulis UI baru | **Direkomendasikan** |
| Flutter / Kotlin native | Performa tertinggi | Bahasa baru bagi tim, tidak ada kode yang bisa dipakai ulang | Berlebihan untuk kebutuhan ini |

### Stack yang direkomendasikan
- **Expo SDK terbaru** + Expo Router (navigasi berbasis file, mirip App Router di Next.js)
- **@supabase/supabase-js**, sesi disimpan di `expo-secure-store` (terenkripsi, bukan AsyncStorage biasa)
- **TanStack Query** untuk cache, retry, dan sinkron ulang otomatis, dengan cache disimpan ke penyimpanan lokal agar terbuka instan
- **expo-camera** (scan QR), **expo-image-manipulator** (kompres foto), **expo-notifications** (push)
- **expo-local-authentication** (buka dengan sidik jari/PIN)
- **MMKV** atau **expo-sqlite** untuk antrean offline petugas
- **EAS Build & EAS Update** untuk build APK/AAB dan update cepat

### Kode yang bisa dipakai ulang dari repo web
| File | Yang bisa dipakai |
|---|---|
| `lib/supabase/types.ts` | Seluruh tipe tabel & enum |
| `lib/bss.ts` | Konstanta bisnis (`MINIMAL_PENARIKAN_NONTUNAI_RP`), format Rupiah, perhitungan kalkulator |
| `lib/supabase/sync.ts` | Logika query (perlu dipecah, lihat bagian 6.1) |
| `components/app/KalkulatorPintar.tsx` | Logika, bukan tampilan |

> [!TIP]
> Pindahkan kode bersama ke folder `shared/` (monorepo sederhana: `apps/web`, `apps/mobile`, `shared/`). Dengan begitu aturan bisnis tidak tertulis dua kali dan tidak saling menyimpang.

---

## 4. Fitur per Peran

Prioritas: **P0** = wajib di rilis pertama, **P1** = rilis kedua, **P2** = nanti.

### 4.1 Nasabah (pengguna mayoritas)

| Fitur | Detail | Prioritas |
|---|---|---|
| Daftar akun | Form + pilih metode bayar (QRIS/VA/tunai) + **foto bukti langsung dari kamera** (bukti bayar, follow IG BSS, follow IG Lab). Foto dikompres di HP sebelum diunggah. | P0 |
| Masuk | Email/username + sandi; opsi **Masuk dengan Google** (enum `google` sudah ada di `auth_provider_type`) | P0 / P1 |
| Status pendaftaran | Layar khusus "menunggu verifikasi" / "ditolak" + tombol hubungi petugas | P0 |
| Beranda saldo | Saldo tersedia, saldo menunggu verifikasi, total berat disetor, setoran terakhir | P0 |
| **Kartu Nasabah QR** | QR berisi `no_buku_tabungan`, untuk ditunjukkan ke petugas saat setor. Tampilkan kecerahan layar maksimal. | P0 |
| Riwayat transaksi | Setoran & penarikan, filter bulan/jenis, **dimuat bertahap** (paging) | P0 |
| Buku tabungan digital | Tampilan seperti buku fisik (`LembarBukuTabungan`), bisa diunduh PDF / dibagikan | P1 |
| Ajukan penarikan | Tunai (min Rp 2.000) / bank / e-wallet (min Rp 10.000). Validasi di HP **dan** tetap di trigger DB. | P0 |
| Status penarikan | Menunggu → selesai/ditolak, dengan notifikasi push | P0 |
| Daftar harga sampah | Dari `v_pricelist_aktif`, bisa dibuka **tanpa login** dan saat offline (cache) | P0 |
| Kalkulator setoran | Estimasi nilai dari berat × harga | P0 |
| Alur penjualan pengepul | Transparansi: terkumpul → dijual → uang diterima → disalurkan | P1 |
| Info BSS | Jadwal buka pos timbang, lokasi (buka Google Maps), kontak WA, panduan memilah sampah | P1 |
| Dampak lingkungan | "Kamu sudah menyelamatkan X kg sampah" (dari `total_berat_semua_kg`) | P2 |
| Profil & keamanan | Ubah no HP, rekening pencairan, sandi, kunci biometrik | P0 / P1 |
| **Hapus akun** | Wajib oleh Google Play (lihat bagian 9) | P0 |

### 4.2 Petugas (di pos timbang)

| Fitur | Detail | Prioritas |
|---|---|---|
| **Scan QR nasabah** | Buka kamera, scan kartu, langsung masuk form setoran nasabah tersebut. Ada cadangan pencarian manual (nama / no buku). | P0 |
| Input setoran multi-item | Pilih jenis sampah (tombol besar + pencarian), input berat dengan keyboard angka, total dihitung otomatis. Satu transaksi bisa banyak item (`tambahBanyakSetoranSupabase`). | P0 |
| **Mode offline** | Setoran disimpan di antrean lokal saat sinyal hilang, lalu dikirim otomatis saat online. Tiap item punya `client_ref` (UUID) agar **tidak tercatat ganda**. | P0 |
| Indikator sinkron | Tanda "3 setoran belum terkirim" yang selalu terlihat | P0 |
| Aktivasi akun nasabah | Lihat bukti foto (signed URL), setujui/tolak + alasan | P0 |
| Riwayat pencatatan | Hari ini / minggu ini, total kg & Rp | P0 |
| Struk digital | Ringkasan setoran ke nasabah (push notif + bisa dibagikan via WA) | P1 |
| Timbangan Bluetooth | Berat terbaca otomatis dari timbangan digital BLE | P2 |

### 4.3 Bendahara

| Fitur | Detail | Prioritas |
|---|---|---|
| Ringkasan keuangan | Kas, total saldo nasabah, penarikan menunggu, selisih kas BSS | P0 |
| **Antrean validasi penarikan** | Daftar realtime; geser/ketuk untuk selesai/tolak; notifikasi push saat ada pengajuan baru (menggantikan kirim WA manual) | P0 |
| Verifikasi setoran | Setujui massal setoran `menunggu_verifikasi` | P0 |
| Alur pengepul | Buat batch, perbarui tahapan, catat uang diterima | P1 |
| Tabungan nasabah | Cari nasabah, lihat saldo & riwayat | P0 |
| Master pricelist | Ubah harga + tanggal berlaku | P1 |
| Rekap & ekspor | Ringkasan di HP; ekspor Excel/PDF lengkap tetap di web | P1 |

### 4.4 Admin
Tidak ada modul di aplikasi. Saat admin masuk, tampilkan pesan dan tombol untuk membuka dashboard web.

---

## 5. Rancangan UX & Navigasi

### Navigasi bawah (maksimal 5 tab)

| Nasabah | Petugas | Bendahara |
|---|---|---|
| Beranda | Beranda | Beranda |
| Riwayat | **Scan** (tombol tengah, menonjol) | Penarikan (dengan lencana jumlah) |
| **Kartu QR** (tombol tengah) | Riwayat | Setoran |
| Harga | Aktivasi | Nasabah |
| Akun | Akun | Akun |

### Prinsip tampilan
- **Mengikuti identitas web**: warna hijau `#2f7d3a` / `#25632d`, latar krem. Tanpa emoji di UI, sesuai keputusan di commit `0ccf0b0`.
- **Area sentuh minimal 48dp**, teks dasar 16sp, mendukung ukuran huruf besar dari pengaturan Android.
- **Bahasa Indonesia sederhana**: "Saldo kamu", "Tarik saldo", bukan istilah teknis seperti "kredit valid" atau "debet".
- **Format angka Indonesia**: `Rp 12.500`, `3,25 kg`. Keyboard angka mendukung koma desimal.
- **Skeleton loading**, bukan spinner layar penuh. Pull-to-refresh di semua daftar.
- **Pesan error yang bisa ditindaklanjuti**: tampilkan pesan dari trigger DB apa adanya (sudah dalam Bahasa Indonesia, misalnya "Saldo tidak mencukupi…").
- **Mode gelap** mengikuti sistem.
- Petugas bekerja dengan tangan kotor/basah: tombol besar, langkah sesedikit mungkin (scan → pilih jenis → ketik berat → simpan).

---

## 6. Optimasi (Teknis)

### 6.1 Pengambilan data — perubahan terpenting

> [!WARNING]
> Saat ini `sinkronkanDataSupabase()` di `lib/supabase/sync.ts` memuat **seluruh** data (semua akun, setoran, penarikan, batch) ke memori sekaligus. Di web masih tertahan, tapi di HP Android kelas bawah dengan kuota terbatas ini akan lambat, boros data, dan makin parah seiring data bertambah.

Perbaikan untuk aplikasi (dan sebaiknya juga di web):

| Masalah | Solusi |
|---|---|
| Muat semua baris | **Paging**: 20 baris per halaman (`.range()`), scroll tak terbatas |
| Hitung saldo di klien | Gunakan view `v_saldo_nasabah` / kolom `saldo_akhir` (sudah ada lewat trigger) |
| Ringkasan bendahara dihitung dari semua baris | Buat **fungsi RPC** `ringkasan_bendahara()` yang mengembalikan angka jadi |
| Kolom berlebih | `select()` hanya kolom yang ditampilkan |
| Data dimuat ulang tiap buka layar | TanStack Query: `staleTime` 30–60 detik, cache disimpan ke disk |
| Pricelist jarang berubah | Cache 24 jam + muat ulang saat pull-to-refresh |
| Antrean bendahara/petugas | **Supabase Realtime**, hanya pada tabel `penarikan_saldo` (status `menunggu`) dan `nasabah` (status `menunggu`) |

### 6.2 Unggah foto
Sekarang `/api/daftar` menerima foto sebagai **base64 di dalam JSON** (maks 5 MB). Base64 menambah ukuran ±33%, dan satu permintaan berisi 3 foto rentan gagal di sinyal lemah.

Untuk aplikasi:
1. Kompres di HP: sisi terpanjang 1280 px, WebP/JPEG kualitas 0,7. Hasilnya sekitar 150–300 KB per foto.
2. Unggah **langsung ke Supabase Storage** memakai *signed upload URL*, satu per satu, dengan progress bar dan coba ulang per foto.
3. Endpoint pendaftaran hanya menerima *path* file.

### 6.3 Mode offline petugas
```mermaid
sequenceDiagram
    participant P as Petugas (HP)
    participant Q as Antrean lokal
    participant S as Supabase
    P->>Q: Simpan setoran (client_ref = UUID)
    Q-->>P: Tampil "tersimpan, menunggu kirim"
    loop Saat online
        Q->>S: insert setoran (client_ref)
        alt Berhasil / sudah ada (unique)
            S-->>Q: OK → hapus dari antrean
        else Error validasi
            S-->>Q: Error → tandai, tampilkan ke petugas
        end
    end
```
Kunci keamanannya adalah kolom `client_ref` yang **unik** di database. Pengiriman ulang tidak akan pernah menggandakan setoran.

### 6.4 Performa & ukuran
- Gunakan Hermes (default Expo) dan aktifkan *new architecture*.
- Target: **cold start < 2 detik** di HP 3 GB RAM, ukuran unduhan **< 30 MB** (format AAB, Play Store memecah per perangkat).
- Daftar panjang memakai `FlashList`, bukan `ScrollView`.
- Gambar dan ikon dalam format SVG/WebP, tanpa font berlebih (cukup satu keluarga, 2–3 bobot).
- Minimum Android 7.0 (API 24). Target API mengikuti batas terbaru yang diwajibkan Google Play.

### 6.5 Notifikasi push (pengganti WA manual)
Sekarang notifikasi ke bendahara memakai tautan `wa.me` yang harus ditekan nasabah. Di aplikasi, notifikasi dikirim otomatis:

| Peristiwa | Penerima |
|---|---|
| Pendaftaran baru masuk | Petugas & bendahara |
| Akun disetujui / ditolak | Nasabah |
| Setoran dicatat | Nasabah (dengan ringkasan kg & Rp) |
| Setoran terverifikasi | Nasabah |
| Penarikan diajukan | Bendahara |
| Penarikan selesai / ditolak | Nasabah |
| Harga sampah berubah | Semua nasabah (opsional, topik) |

Alurnya: trigger DB menulis ke tabel `notifikasi`, lalu *Database Webhook* memanggil Supabase Edge Function, yang mengirim ke Expo Push (FCM). Tombol WA tetap disediakan sebagai cadangan.

---

## 7. Perubahan Backend yang Dibutuhkan

### 7.1 Tabel & kolom baru
```sql
-- Token perangkat untuk push notification
CREATE TABLE public.device_token (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expo_token text NOT NULL UNIQUE,
  platform text NOT NULL DEFAULT 'android',
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

-- Kotak masuk notifikasi (juga ditampilkan di dalam aplikasi)
CREATE TABLE public.notifikasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  judul text NOT NULL,
  isi text NOT NULL,
  tautan text,               -- deep link, mis. bss://riwayat/<id>
  dibaca_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Anti duplikat untuk mode offline
ALTER TABLE public.setoran_nasabah ADD COLUMN client_ref uuid UNIQUE;
ALTER TABLE public.penarikan_saldo ADD COLUMN client_ref uuid UNIQUE;

-- Konfigurasi aplikasi: versi minimum, mode perbaikan, jadwal pos
CREATE TABLE public.app_config (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
```
Semua tabel baru wajib diberi RLS: pengguna hanya bisa membaca/menulis miliknya sendiri, dan `app_config` hanya bisa dibaca.

### 7.2 Perbaikan yang sebaiknya dilakukan sekalian
| Temuan | Risiko | Perbaikan |
|---|---|---|
| `nextBookNumber()` di `app/api/daftar/route.ts` mencari angka terbesar lalu +1 | Dua pendaftaran bersamaan bisa mendapat **nomor buku sama** | Pakai `SEQUENCE` di database |
| API Next.js (`/api/daftar`, `/api/admin/akun`, `/api/storage/signed-url`) bergantung pada cookie sesi web | Aplikasi mengirim token, bukan cookie | Terima header `Authorization: Bearer <token>`, atau pindahkan ke **Supabase Edge Functions** (lebih rapi untuk dua klien) |
| Ringkasan dihitung di klien | Lambat & boros | Fungsi RPC ringkasan |
| `audit_log` | Belum mencatat sumber | Tambah kolom `sumber` (`web`/`android`) untuk penelusuran |

> [!CAUTION]
> **Service role key Supabase tidak boleh masuk ke aplikasi Android.** APK mudah dibongkar. Aplikasi hanya membawa `anon key`. Semua operasi istimewa (buat akun staf, pendaftaran dengan unggah bukti) harus lewat Edge Function / API server.

---

## 8. Keamanan

- **RLS adalah pertahanan utama.** Sebelum rilis, uji tiap peran: nasabah A tidak bisa membaca data nasabah B, dan petugas tidak bisa memvalidasi penarikan.
- Token sesi di `expo-secure-store` (Android Keystore).
- Opsi kunci biometrik/PIN saat aplikasi dibuka (wajib untuk bendahara, opsional untuk nasabah).
- Sembunyikan isi layar di daftar aplikasi terakhir untuk layar saldo (`FLAG_SECURE`, opsional).
- Logout otomatis setelah X hari tidak aktif untuk akun staf.
- Validasi angka tetap di trigger DB (sudah ada: minimal penarikan, cek saldo, status final tidak bisa diubah). Validasi di aplikasi hanya untuk kenyamanan.
- QR kartu nasabah hanya berisi nomor buku, bukan token. Petugas tetap harus login untuk mencatat.
- Batasi percobaan login (Supabase Auth rate limit) dan percobaan pendaftaran.
- Bukti foto di bucket privat, akses lewat signed URL berumur pendek (sudah diterapkan).

---

## 9. Syarat Google Play

| Syarat | Keterangan |
|---|---|
| Akun Google Play Console | Biaya sekali bayar; sebaiknya atas nama lembaga (FEBI/UINSA) dan bisa didaftarkan sebagai akun organisasi |
| Kebijakan privasi | Halaman publik (bisa di web BSS) yang menjelaskan data yang dikumpulkan: nama, email, no HP, rekening, foto bukti |
| Formulir *Data safety* | Diisi sesuai data di atas |
| **Penghapusan akun** | Wajib ada **di dalam aplikasi** dan lewat **tautan web**. Perlu kebijakan: saldo tersisa harus dicairkan dulu, dan riwayat transaksi disimpan sesuai kebutuhan audit. |
| Target API level | Mengikuti batas terbaru Google Play |
| Pengujian tertutup | Akun pengembang pribadi baru wajib menjalankan *closed testing* dengan sejumlah penguji selama periode tertentu sebelum bisa rilis produksi. Rencanakan waktu ini. |
| Izin aplikasi | Hanya: kamera, notifikasi, internet. Hindari izin penyimpanan luas. |

---

## 10. Struktur Proyek

```
banksampahsyariah/
├── apps/
│   ├── web/                 # Next.js yang sekarang
│   └── mobile/              # Expo
│       ├── app/
│       │   ├── (auth)/masuk.tsx, daftar.tsx
│       │   ├── (nasabah)/beranda, riwayat, kartu, harga, akun
│       │   ├── (petugas)/beranda, scan, setoran/[nasabah], aktivasi
│       │   └── (bendahara)/beranda, penarikan, setoran, nasabah
│       ├── features/        # hooks query per domain
│       ├── offline/         # antrean setoran
│       └── ui/              # komponen dasar
├── shared/                  # types.ts, aturan bisnis, format
└── supabase/
    ├── migrations/          # dari folder database/
    └── functions/           # edge functions: daftar, kirim-push, akun-admin
```

---

## 11. Rencana Pengerjaan

```mermaid
flowchart LR
    F0["Fase 0 · 1 minggu<br/>Persiapan backend"] --> F1["Fase 1 · 4–5 minggu<br/>MVP Nasabah"]
    F1 --> F2["Fase 2 · 3–4 minggu<br/>Petugas + offline"]
    F2 --> F3["Fase 3 · 2–3 minggu<br/>Bendahara + push"]
    F3 --> F4["Fase 4 · 2 minggu<br/>Uji tertutup & rilis"]
```

| Fase | Isi | Hasil |
|---|---|---|
| **0. Persiapan** | Monorepo + `shared/`, migrasi tabel baru, sequence nomor buku, API menerima Bearer token / Edge Functions, RPC ringkasan | Backend siap untuk dua klien |
| **1. MVP Nasabah** | Masuk/daftar (kamera + kompres), status pendaftaran, beranda saldo, kartu QR, riwayat (paging), ajukan penarikan, harga & kalkulator, hapus akun | Nasabah bisa memakai aplikasi sehari-hari |
| **2. Petugas** | Scan QR, input setoran multi-item, antrean offline + `client_ref`, aktivasi akun, riwayat pencatatan | Pos timbang tanpa laptop |
| **3. Bendahara** | Antrean penarikan realtime, verifikasi setoran, ringkasan, alur pengepul; notifikasi push untuk semua peran | WA manual tidak lagi wajib |
| **4. Rilis** | Uji tertutup dengan petugas & 20+ nasabah, perbaikan, kebijakan privasi, listing Play Store | Rilis produksi |

Perkiraan untuk **1 pengembang**: ±12–15 minggu. Dengan 2 pengembang, ±8–10 minggu.

> [!TIP]
> **Jalan pintas sambil menunggu:** buat web yang sekarang menjadi PWA (manifest + ikon + service worker untuk cache pricelist). Nasabah bisa "Tambahkan ke layar utama" dalam hitungan hari, tanpa Play Store.

---

## 12. Pengujian

| Jenis | Cakupan |
|---|---|
| Uji RLS | Skrip SQL/otomatis: tiap peran mencoba membaca & menulis data yang bukan haknya, semuanya harus ditolak |
| Uji unit | Aturan bisnis di `shared/` (minimal penarikan, kalkulator, format) |
| Uji alur (Maestro) | Daftar → disetujui → setor → saldo bertambah → tarik → selesai |
| Uji offline | Mode pesawat saat input setoran, nyalakan lagi, pastikan tanpa duplikat |
| Uji perangkat | Minimal 1 HP kelas bawah (2–3 GB RAM, Android 8–9) dan 1 HP baru |
| Uji jaringan | Simulasi 3G lambat untuk unggah foto pendaftaran |

---

## 13. Ukuran Keberhasilan

| Indikator | Target awal |
|---|---|
| Nasabah aktif memakai aplikasi | ≥ 60% nasabah aktif dalam 3 bulan |
| Waktu pencatatan satu setoran oleh petugas | < 30 detik (scan sampai simpan) |
| Waktu validasi penarikan | < 24 jam |
| Crash-free sessions | ≥ 99,5% |
| Setoran ganda akibat offline | 0 |

Pantau dengan **Sentry** (error & crash) dan analitik sederhana (PostHog / Firebase Analytics) tanpa mengirim data pribadi.

---

## 14. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Petugas kembali ke cara lama karena aplikasi lambat | Fokuskan desain alur scan → simpan; uji langsung di pos timbang |
| Sinyal buruk di lokasi pos | Mode offline + antrean (bagian 6.3) |
| Nasabah tidak punya ruang penyimpanan HP | Ukuran < 30 MB; PWA sebagai alternatif |
| Data web & aplikasi tidak konsisten | Satu database, aturan di trigger DB, kode bersama di `shared/` |
| Kebocoran kunci | Hanya `anon key` di aplikasi; operasi istimewa lewat server |
| Penolakan Play Store | Siapkan kebijakan privasi, hapus akun, Data safety sejak Fase 0 |

---

## 15. Keputusan (Final, 6 Desember 2026)

| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Satu aplikasi, admin tetap di web | **Setuju** |
| 2 | React Native + Expo | **Setuju** |
| 3 | Google Play Console | **Ditunda.** Rilis 1 cukup berupa APK yang dipasang langsung di HP |
| 4 | Perangkat petugas | **HP pribadi** |
| 5 | Hapus akun bila saldo masih ada | Peringatan dengan pilihan **tarik saldo dulu** atau **donasikan ke BSS**; riwayat transaksi disimpan secara anonim |
| 6 | PWA | **Tidak** |

Rilis 1 dibatasi pada paritas fitur dengan web. Daftar tugas ada di [`TASKS.md`](./TASKS.md); fitur tambahan (QR, offline, push, dll.) ada di [`ROADMAP.md`](./ROADMAP.md). Bagian 4–11 di atas tetap berlaku sebagai gambaran jangka panjang.
