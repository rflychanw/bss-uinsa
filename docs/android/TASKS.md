# Daftar Tugas — Aplikasi Android BSS FEBI UINSA (Rilis 1 / MVP)

Dokumen ini adalah instruksi kerja untuk **AI eksekutor**. Kerjakan berurutan dari atas ke bawah. Setiap tugas punya **Kriteria Selesai** yang harus terbukti (perintah dijalankan, output dicek) sebelum lanjut ke tugas berikutnya.

- Dokumen rancangan: [`RANCANGAN.md`](./RANCANGAN.md)
- Fitur yang **tidak** dikerjakan sekarang: [`ROADMAP.md`](./ROADMAP.md)
- Basis kode web saat dokumen ditulis: commit `f816933`

---

## 0. Keputusan yang Sudah Final

| # | Keputusan |
|---|---|
| 1 | **Satu aplikasi** untuk nasabah, petugas, bendahara. Menu ditentukan oleh `users.role`. **Admin tidak punya modul**: hanya layar info "gunakan dashboard web". |
| 2 | Teknologi: **React Native + Expo (TypeScript) + Expo Router**. |
| 3 | **Belum ke Play Store.** Target rilis 1 = **file APK yang bisa dipasang langsung di HP** (sideload). |
| 4 | Petugas & bendahara memakai **HP pribadi**. Akibatnya: sesi staf wajib aman, wajib ada tombol keluar, dan data staf tidak boleh tertinggal setelah logout. |
| 5 | **Kebijakan hapus akun nasabah**: bila saldo masih ada, tampilkan peringatan dengan dua pilihan: **tarik saldo dulu**, atau **donasikan saldo ke BSS**. Bila ada transaksi yang masih diproses, penghapusan ditolak sampai selesai. Riwayat transaksi **tidak dihapus** (dibutuhkan untuk pembukuan); data pribadi dianonimkan. |
| 6 | Tidak ada PWA. |
| 7 | Rilis 1 = **paritas fitur dengan web** untuk 3 peran. Fitur tambahan (QR, offline, push, biometrik, dll.) **dilarang** dikerjakan sekarang; daftar lengkapnya ada di `ROADMAP.md`. |

---

## 1. Aturan Kerja untuk AI Eksekutor

1. **Jangan merusak web.** Setelah setiap tugas yang menyentuh file di luar folder `mobile/`, jalankan `npm run build` di root dan pastikan lolos.
2. **Next.js di repo ini versi 16 dan berbeda dari data latihanmu.** Sebelum mengubah file Next.js (route handler, `proxy.ts`, dsb.), baca panduan terkait di `node_modules/next/dist/docs/` (lihat `AGENTS.md`). Ikuti pemberitahuan deprecation.
3. **Paritas, bukan kreasi.** Setiap layar mobile punya **halaman web referensi**. Baca halaman itu, tiru aturan bisnis, teks, validasi, dan urutan langkahnya. Jangan menambah fitur yang tidak ada di web, kecuali yang tertulis eksplisit di dokumen ini.
4. **Validasi angka tetap di database.** Trigger seperti `validate_penarikan_saldo` adalah sumber kebenaran. Validasi di aplikasi hanya untuk kenyamanan, dan pesan error dari database ditampilkan apa adanya ke pengguna.
5. **Dilarang** memasukkan `SUPABASE_SERVICE_ROLE_KEY` ke folder `mobile/` atau ke variabel `EXPO_PUBLIC_*`. Aplikasi hanya membawa URL Supabase dan anon key.
6. **Migrasi SQL** ditulis sebagai file baru bernomor di `database/` (mulai `008_...`), harus **idempoten** (aman dijalankan ulang: `IF NOT EXISTS`, `CREATE OR REPLACE`, `DO $$ ... $$`). File lama tidak diubah. Perbarui juga `database/schema.sql` agar tetap mencerminkan skema final.
7. **Bahasa UI: Bahasa Indonesia sederhana, tanpa emoji** (keputusan commit `0ccf0b0`). Format uang `Rp 12.500`, berat `3,25 kg`, tanggal zona WIB.
8. **Satu tugas = satu commit** dengan pesan `feat(android): ...`, `feat(db): ...`, `fix(web): ...`. Jangan push tanpa izin pengguna.
9. Bila ada hal yang ambigu atau web ternyata berperilaku berbeda dari dokumen ini, **berhenti dan tanya pengguna**. Jangan menebak.
10. Jika suatu perintah butuh akun/akses yang tidak tersedia (login Expo, akses SQL editor Supabase), **minta pengguna** melakukannya. Jangan mencari jalan pintas.

---

## 2. Prasyarat dari Pengguna

Eksekutor wajib memastikan semua ini tersedia sebelum Fase 2. Bila belum ada, minta ke pengguna.

| # | Kebutuhan | Dipakai di |
|---|---|---|
| P1 | URL web produksi: `https://bss-uinsa.vercel.app` (tanpa trailing slash) untuk dipanggil aplikasi sebagai API | `EXPO_PUBLIC_API_BASE_URL` |
| P2 | `NEXT_PUBLIC_SUPABASE_URL` (`https://djwbzkjxvikmrmvwneuu.supabase.co`) & `NEXT_PUBLIC_SUPABASE_ANON_KEY` (sudah ada di `.env.local`) | `mobile/.env` |
| P3 | Cara menjalankan migrasi SQL ke Supabase: pengguna menjalankan di SQL Editor project `djwbzkjxvikmrmvwneuu` (`supabase` CLI belum terpasang lokal) | Fase 1 |
| P4 | Akun Expo (gratis) dan `eas login` oleh pengguna, **atau** JDK 17 + Android SDK terpasang untuk build lokal | Fase 7 |
| P5 | Setidaknya 1 akun uji per peran (nasabah aktif, nasabah menunggu, petugas, bendahara) | Fase 7 |
| P6 | Web hasil Fase 1 sudah di-deploy ke produksi sebelum uji APK | Fase 7 |

---

## FASE 1 — Persiapan Backend & Web

### T1.1 Kecualikan folder mobile dari build web
- **Tujuan:** `next build` tidak ikut memeriksa kode React Native.
- **Langkah:**
  - Di `tsconfig.json` root, tambahkan `"mobile"` ke `exclude`.
  - Pastikan `next.config.mjs` tidak memproses folder `mobile/`.
- **Kriteria Selesai:** `npm run build` di root lolos setelah folder `mobile/` (kosong/berisi placeholder) dibuat.

### T1.2 Folder kode bersama `shared/`
- **Tujuan:** tipe dan aturan bisnis ditulis satu kali untuk web dan mobile.
- **Langkah:**
  1. Buat `shared/` di root dengan file:
     - `shared/types.ts`: pindahkan **isi** `lib/supabase/types.ts` ke sini.
     - `shared/aturan.ts`: konstanta bisnis murni dari `lib/bss.ts` (misalnya `MINIMAL_PENARIKAN_NONTUNAI_RP`, minimal tunai Rp 2.000, nomor WA bendahara, pembuat teks/URL WA penarikan).
     - `shared/format.ts`: fungsi format Rupiah, berat, tanggal WIB (`formatTanggalIndo`, `formatTanggalJamIndo` dari `lib/supabase/sync.ts`).
  2. File lama di web **mengekspor ulang** dari `shared/` (misalnya `lib/supabase/types.ts` berisi `export * from "../../shared/types";`) supaya import web yang ada tidak berubah.
  3. `shared/` **tidak boleh** mengimpor apa pun dari `next`, `react-dom`, `window`, atau paket lain. Hanya TypeScript murni.
- **Kriteria Selesai:** `npm run build` lolos dan web berperilaku sama (cek halaman masuk, beranda nasabah, pencatatan petugas di `npm run dev`).

### T1.3 Migrasi `008_mobile_support.sql`
Buat `database/008_mobile_support.sql` berisi:

**a. Nomor otomatis dari sequence** (memperbaiki risiko nomor ganda yang sudah ada di web):
- Sequence `seq_no_buku_tabungan` dimulai dari (angka terbesar di `nasabah.no_buku_tabungan` + 1, minimal 211). Default kolom: `'BSS-' || lpad(nextval(...)::text, 4, '0')`.
- Sequence `seq_no_transaksi_setoran`, default `setoran_nasabah.no_transaksi = 'ST-' || lpad(nextval(...)::text, 7, '0')`.
- Sequence `seq_no_penarikan`, default `penarikan_saldo.no_penarikan = 'TRK-' || lpad(nextval(...)::text, 7, '0')`.
- Alasan: kode web sekarang membuat nomor dari `Date.now()` (`S-xxxx`, `TRK-xxxxx`) dan dari "angka terbesar + 1" di `app/api/daftar/route.ts`. Keduanya bisa bentrok bila ada dua permintaan bersamaan.

**b. Metode `donasi` untuk kebijakan hapus akun:**
- `ALTER TYPE public.metode_penarikan_type ADD VALUE IF NOT EXISTS 'donasi';`
- Ubah constraint `chk_nominal_penarikan` menjadi: `nominal > 0 AND (metode = 'donasi' OR nominal >= 2000)`.
- Perbarui `private.validate_penarikan_saldo()`: aturan minimal Rp 2.000 / Rp 10.000 **tidak berlaku** untuk `donasi`. Cek saldo cukup **tetap berlaku**.
- Pastikan `private.recompute_nasabah_saldo_akhir` dan view `v_saldo_nasabah` menghitung `donasi` berstatus `selesai` sebagai debet. Cek definisinya; bila sudah menghitung semua metode, tidak perlu diubah.

**c. Kolom penanda akun terhapus:**
- `users.deleted_at timestamptz NULL`.
- Login akun dengan `is_active = false` harus ditolak. Cek apakah `masukSupabase` di web sudah menolaknya; bila belum, catat untuk T1.6.

**d. Fungsi ringkasan untuk bendahara:**
- `public.ringkasan_bendahara()` mengembalikan `jsonb`, `SECURITY DEFINER`, `SET search_path = ''`. Di awal fungsi, tolak bila `private.current_user_role()` bukan `bendahara` atau `admin`.
- Isi angka: **samakan persis dengan yang ditampilkan di `app/bendahara/page.tsx`** (baca halaman itu dulu). Minimal: total saldo nasabah, jumlah nasabah aktif, pendaftar menunggu aktivasi, jumlah & total penarikan menunggu, jumlah & total setoran menunggu verifikasi, kas/selisih dari `penjualan_pengepul`.
- `GRANT EXECUTE ... TO authenticated;` dan `REVOKE ... FROM anon, public`.

- **Kriteria Selesai:**
  - File SQL bisa dijalankan **dua kali berturut-turut** tanpa error (minta pengguna menjalankannya, sesuai P3).
  - `INSERT` setoran/penarikan tanpa `no_transaksi`/`no_penarikan` berhasil dan nomor terisi otomatis.
  - `database/schema.sql` diperbarui.

### T1.4 Web berhenti membuat nomor sendiri
- **Langkah:**
  - `lib/supabase/sync.ts`: hapus pembuatan `no_transaksi` di `tambahBanyakSetoranSupabase` dan `no_penarikan` di `tambahPenarikanSupabase`. Ambil nomor dari hasil `insert(...).select("no_transaksi")` / `select("no_penarikan")`.
  - `app/api/daftar/route.ts`: hapus `nextBookNumber()`, biarkan default database mengisi `no_buku_tabungan`, lalu baca nilainya dari hasil insert.
  - Tambahkan label `donasi` ("Donasi ke BSS") di semua tempat web yang menampilkan metode penarikan (riwayat nasabah, bendahara tarik, rekap). Cari dengan `metode`/`ewallet`.
- **Kriteria Selesai:** `npm run build` lolos. Uji manual di dev: daftar akun baru, catat setoran 3 item, ajukan penarikan; semuanya mendapat nomor dari sequence.

### T1.5 API web menerima token Bearer
- **Tujuan:** aplikasi mobile tidak punya cookie, jadi mengirim `Authorization: Bearer <access_token>`.
- **Langkah:**
  1. Di `lib/supabase/server.ts`, tambahkan `createSupabaseClientForRequest(request: Request)`: bila header `Authorization: Bearer ...` ada, buat client `supabase-js` dengan anon key + header tersebut; bila tidak ada, pakai `createSupabaseServerClient()` (cookie) seperti sekarang.
  2. Pakai fungsi ini di `app/api/storage/signed-url/route.ts` dan endpoint baru T1.6. Pastikan pemeriksaan peran tetap berjalan (hanya staf boleh meminta signed URL bukti milik orang lain; cek logika yang ada).
  3. `app/api/daftar/route.ts` adalah endpoint publik. Tidak perlu token, tapi pastikan bisa dipanggil dari aplikasi (tanpa ketergantungan cookie).
  4. Cek `proxy.ts`: request ke `/api/*` dengan Bearer tidak boleh dialihkan ke halaman login.
- **Kriteria Selesai:** dengan `curl`/PowerShell `Invoke-RestMethod` memakai access token akun petugas, `/api/storage/signed-url` mengembalikan URL. Tanpa token → 401. Token nasabah meminta bukti nasabah lain → ditolak.

### T1.6 Endpoint hapus akun nasabah `POST /api/akun/hapus`
- **Auth:** Bearer atau cookie (T1.5). Hanya peran `nasabah` yang boleh menghapus **akunnya sendiri**.
- **Body:** `{ "pilihanSaldo"?: "donasi", "konfirmasi": "HAPUS" }`
- **Alur (pakai admin client hanya di server):**
  1. Ambil data nasabah + `v_saldo_nasabah`.
  2. Jika ada penarikan `menunggu` **atau** setoran `menunggu_verifikasi` → `409 { kode: "MASIH_DIPROSES", pesan: "Masih ada transaksi yang sedang diproses. Tunggu sampai selesai sebelum menghapus akun." }`.
  3. Jika `saldo_tersedia > 0` dan `pilihanSaldo !== "donasi"` → `409 { kode: "SALDO_MASIH_ADA", saldo }`.
  4. Jika `saldo_tersedia > 0` dan `pilihanSaldo === "donasi"` → insert `penarikan_saldo` dengan `metode = 'donasi'`, `status = 'selesai'`, `nominal = saldo_tersedia`, `tujuan_pencairan = 'Donasi ke Bank Sampah Syariah'`, `catatan = 'Donasi saldo saat penghapusan akun'`, `tanggal_validasi = now()`.
  5. **Anonimkan, jangan hapus baris:**
     - `users`: `is_active = false`, `deleted_at = now()`, `nama_lengkap = 'Nasabah Terhapus'`, `email = 'terhapus+<id>@bss.invalid'`, `username = 'terhapus_<8 karakter id>'`.
     - `nasabah`: `no_hp = null`, `rekening_pencairan = null`. Hapus file bukti dari bucket `bukti-pendaftaran`, lalu set ketiga kolom URL bukti ke `null`.
     - Auth: `admin.auth.admin.updateUserById(id, { email: <email anonim>, ban_duration: "876000h" })`.
  6. Catat ke `audit_log`.
  7. Balas `200 { ok: true, didonasikan: <nominal|0> }`.

> [!CAUTION]
> **Jangan** memakai `admin.auth.admin.deleteUser()` di sini. `public.users` memakai `ON DELETE CASCADE` ke `auth.users`, lalu menjalar ke `nasabah` → `setoran_nasabah` → `penarikan_saldo`. Akibatnya seluruh riwayat keuangan ikut terhapus dan rekap pengepul menjadi tidak cocok.

- **Kriteria Selesai:** uji 4 skenario dengan akun uji: (a) saldo 0 → terhapus; (b) saldo > 0 tanpa pilihan → 409; (c) saldo > 0 + donasi → donasi tercatat, saldo 0, akun dianonimkan; (d) ada penarikan menunggu → 409. Setelah terhapus, login dengan akun itu gagal. Riwayat setoran masih ada di rekap bendahara.

> [!NOTE]
> Temuan untuk dilaporkan ke pengguna (**jangan diubah tanpa izin**): fitur hapus akun di dashboard admin (`app/api/admin/akun/route.ts`, `deleteUser`) mengalami masalah cascade yang sama.

---

## FASE 2 — Fondasi Aplikasi Mobile

### T2.1 Buat proyek Expo
- Lokasi: `mobile/` di root repo. Template TypeScript + Expo Router, SDK Expo stabil terbaru. Baca dokumentasi resmi Expo untuk versi tersebut.
- `app.json`/`app.config.ts`:
  - `name: "BSS UINSA"`, `slug: "bss-uinsa"`, `scheme: "bssuinsa"`
  - `android.package: "id.ac.uinsa.febi.bss"` (konfirmasi ke pengguna bila ragu)
  - `orientation: "portrait"`, `userInterfaceStyle: "light"`
  - Ikon & splash dari aset logo di `public/` atau `assets/` web
  - Izin Android **hanya**: internet, kamera (untuk foto bukti pendaftaran). Hapus izin lain yang ditambahkan default.
- `metro.config.js`: tambahkan `watchFolders` ke `../shared`. `tsconfig.json` mobile: alias `@shared/*` → `../shared/*`.
- `.env.example` di `mobile/` berisi `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_BASE_URL`. Pastikan `mobile/.env` ada di `.gitignore`.
- **Kriteria Selesai:** `npx expo start` berjalan, layar awal tampil di emulator/Expo Go, dan impor dari `@shared/format` bekerja.

### T2.2 Paket inti
Pasang lewat `npx expo install` (bukan `npm install` biasa, agar versinya cocok dengan SDK):
- `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `expo-secure-store`, `react-native-get-random-values` + `aes-js` (atau pola penyimpanan sesi terenkripsi yang dianjurkan dokumentasi Supabase untuk Expo)
- `@tanstack/react-query`
- `expo-image-picker`, `expo-image-manipulator`
- `@shopify/flash-list`
- `react-native-safe-area-context`, `expo-linking`, `expo-constants`

**Kriteria Selesai:** `npx expo-doctor` tanpa error.

### T2.3 Klien Supabase & penyimpanan sesi
- `mobile/lib/supabase.ts`: `createClient` dengan `auth.storage` = **penyimpanan terenkripsi**. Sesi Supabase bisa melebihi batas 2 KB `expo-secure-store`, jadi pakai pola "LargeSecureStore" dari dokumentasi Supabase: kunci AES disimpan di SecureStore, data terenkripsi di AsyncStorage.
- `autoRefreshToken: true`, `persistSession: true`, `detectSessionInUrl: false`.
- Pasang listener `AppState`: `startAutoRefresh()` saat aktif, `stopAutoRefresh()` saat di latar belakang (pola resmi Supabase).
- `mobile/lib/api.ts`: fungsi `apiFetch(path, init)` yang menambahkan `Authorization: Bearer <access_token>` dan `EXPO_PUBLIC_API_BASE_URL`.
- **Kriteria Selesai:** login → tutup paksa aplikasi → buka lagi → masih login.

### T2.4 Konteks sesi & routing per peran
- `mobile/providers/SesiProvider.tsx`: menyimpan `session`, `profil` (`users` milik sendiri) dan `nasabah` (bila peran nasabah).
- Struktur Expo Router:
  ```
  app/
    _layout.tsx            # providers + redirect sesuai sesi
    (auth)/masuk.tsx
    (auth)/daftar.tsx
    (nasabah)/...          # tab nasabah
    (petugas)/...          # tab petugas
    (bendahara)/...        # tab bendahara
    admin-info.tsx
    menunggu.tsx           # nasabah status menunggu
    ditolak.tsx            # nasabah status ditolak
  ```
- Aturan redirect:
  - Belum login → `(auth)/masuk`
  - `is_active = false` → paksa logout + pesan "Akun tidak aktif"
  - `nasabah` + `menunggu` → `menunggu`; + `ditolak` → `ditolak`; + `aktif` → `(nasabah)`
  - `petugas` → `(petugas)`, `bendahara` → `(bendahara)`, `admin` → `admin-info`
- **Logout:** `supabase.auth.signOut()` + `queryClient.clear()` + hapus cache tersimpan. Wajib, karena staf memakai HP pribadi.
- **Kriteria Selesai:** masuk dengan akun tiap peran dan pastikan mendarat di grup yang benar. Grup peran lain tidak bisa diakses lewat deep link.

### T2.5 Query client & pola data
- `mobile/providers/QueryProvider.tsx`: `staleTime` 30 detik untuk data transaksi, 24 jam untuk pricelist; `retry: 2`; refetch saat aplikasi kembali aktif (`focusManager` + `AppState`).
- **Larangan:** jangan menyalin pola `sinkronkanDataSupabase()` yang memuat semua data. Setiap layar mengambil **hanya** data yang ditampilkan:
  - Daftar memakai **paging** `.range(from, to)`, 20 baris per halaman, `useInfiniteQuery`.
  - `select()` hanya kolom yang ditampilkan.
  - Angka ringkasan dari view (`v_saldo_nasabah`, `v_pricelist_aktif`) atau RPC `ringkasan_bendahara`.
- Semua query diletakkan di `mobile/features/<domain>/queries.ts`. Komponen layar tidak memanggil `supabase` langsung.
- Setelah mutasi berhasil, `invalidateQueries` pada key terkait.
- **Kriteria Selesai:** pola dipakai di semua layar Fase 3–5 (diperiksa ulang di T7.3).

### T2.6 Tema & komponen UI dasar
- Ambil token warna dari `app/globals.css` dan `app/dashboard.css` web (hijau `#2f7d3a` / `#25632d`, latar krem, warna teks), lalu tulis di `mobile/ui/tema.ts`.
- Komponen di `mobile/ui/`: `Layar` (safe area + pull-to-refresh), `Tombol` (utama/sekunder/bahaya, tinggi ≥ 48dp, status loading), `Input` (label, error, keyboard angka), `InputUang`, `InputBerat` (menerima koma desimal), `Kartu`, `Lencana` status, `Kerangka` (skeleton), `KosongState`, `ErrorState` (dengan tombol coba lagi), `Dialog` konfirmasi, `Toast`.
- Aturan: teks dasar 16sp, mendukung skala huruf sistem, tanpa emoji, ikon dari `@expo/vector-icons`.
- **Kriteria Selesai:** satu layar contoh menampilkan semua komponen dan terbaca jelas di HP layar kecil (360dp).

### T2.7 Penanganan error & jaringan
- `mobile/lib/pesanError.ts`: ubah error Supabase/HTTP menjadi teks Indonesia. Pesan dari `RAISE EXCEPTION` trigger diteruskan apa adanya. Error jaringan → "Tidak ada koneksi internet. Periksa jaringan lalu coba lagi."
- Banner global "Offline" memakai `@react-native-community/netinfo`. Tombol simpan dinonaktifkan saat offline (mode offline penuh ada di Roadmap).
- **Kriteria Selesai:** nyalakan mode pesawat → banner muncul, aksi simpan tidak bisa ditekan, tidak ada crash.

---

## FASE 3 — Layar Nasabah

Tab bawah: **Beranda · Riwayat · Harga · Pengepul · Akun**

| ID | Layar | Referensi web | Isi & aturan |
|---|---|---|---|
| T3.1 | **Masuk** | `app/masuk/page.tsx`, `masukSupabase` di `lib/supabase/sync.ts` | Identitas (email/username sesuai web) + sandi, tombol lihat sandi, tautan ke Daftar. Pesan sukses setelah daftar mengikuti web. |
| T3.2 | **Daftar** | `app/daftar/page.tsx`, `app/api/daftar/route.ts` | Form langkah demi langkah sesuai web. Pilih metode bayar QRIS / VA / tunai beserta info nominal & instruksinya. Unggah 3 bukti (bayar, follow IG BSS, follow IG Lab) dari **kamera atau galeri** lewat `expo-image-picker`. **Kompres** dengan `expo-image-manipulator`: sisi terpanjang 1280 px, JPEG/WebP kualitas 0,7, target < 400 KB per foto. Kirim ke `POST /api/daftar` dengan format body yang sama seperti web (data URL). Tampilkan progres dan tombol coba lagi. Halaman sukses menampilkan nomor buku dari respons. |
| T3.3 | **Menunggu / Ditolak** | Perilaku web untuk status tersebut | Penjelasan status, tombol "Muat ulang status", tombol hubungi petugas lewat WA (`expo-linking`), tombol keluar. |
| T3.4 | **Beranda** | `app/nasabah/page.tsx` | Dari `v_saldo_nasabah` (satu baris milik sendiri): saldo tersedia, menunggu verifikasi, penarikan menunggu, total berat, setoran terakhir. 5 transaksi terbaru. Tombol **Tarik Saldo**. |
| T3.5 | **Tarik Saldo** | Bagian penarikan di `app/nasabah/page.tsx` | Pilihan metode tunai/bank/e-wallet, nominal cepat sesuai web (2.000 / 5.000 / 10.000 / 20.000 / 50.000), tujuan pencairan, catatan. Validasi klien: minimal sesuai `shared/aturan.ts`, tidak melebihi saldo. Insert ke `penarikan_saldo` status `menunggu` **tanpa** mengisi `no_penarikan`. Setelah berhasil, tampilkan nomor penarikan dan tombol **"Kirim Notifikasi ke WhatsApp Bendahara"** yang membuka URL WA buatan fungsi di `shared/aturan.ts` (perilaku sama dengan web). |
| T3.6 | **Riwayat** | `app/nasabah/riwayat/page.tsx` | Dua segmen: **Setoran** dan **Penarikan**. Masing-masing `FlashList` + infinite scroll + pull-to-refresh. Filter bulan. Ketuk item → detail (nomor, tanggal, jenis, berat, harga saat setor, nilai, status). |
| T3.7 | **Harga & Kalkulator** | `app/nasabah/kalkulator/page.tsx`, `components/app/KalkulatorPintar.tsx` | Daftar harga dari `v_pricelist_aktif` dikelompokkan per kategori, ada pencarian. Kalkulator: pilih jenis + berat → estimasi nilai (logika dari `KalkulatorPintar`, dipindah ke `shared/` bila perlu). |
| T3.8 | **Alur Pengepul** | `app/nasabah/pengepul/page.tsx` | Tampilan tahapan batch (terkumpul → dijual → uang diterima → disalurkan) dan bagian milik nasabah, sesuai data yang ditampilkan web. Hanya baca. |
| T3.9 | **Akun / Buku Tabungan** | `app/nasabah/profil/page.tsx`, `components/app/LembarBukuTabungan.tsx` | Data diri, nomor buku tabungan, lembar buku tabungan (hanya tampilan, paging). Ubah data yang **boleh diubah di web** saja (cek `private.protect_nasabah_sensitive_fields`). Ganti sandi (`supabase.auth.updateUser`). Tombol **Keluar**. Tombol **Hapus Akun** (T6.1). |

**Kriteria Selesai Fase 3:** dengan akun nasabah aktif, semua angka di Beranda **sama persis** dengan web untuk akun yang sama. Penarikan yang diajukan dari HP muncul di antrean bendahara web.

---

## FASE 4 — Layar Petugas

Tab bawah: **Riwayat · Tambah Setoran · Aktivasi · Akun**

| ID | Layar | Referensi web | Isi & aturan |
|---|---|---|---|
| T4.1 | **Riwayat Pencatatan** | `app/petugas/page.tsx` | Setoran yang dicatat petugas ini (`petugas_id = auth.uid()`), paging, filter tanggal (hari ini / 7 hari / bulan ini), ringkasan total kg & Rp periode terpilih. |
| T4.2 | **Tambah Setoran** | `app/petugas/setoran/page.tsx`, `tambahBanyakSetoranSupabase` | 1) **Cari nasabah**: input nama atau nomor buku, debounce 300 ms, query `v_saldo_nasabah` dengan `status_pendaftaran = 'aktif'`, limit 20. 2) **Daftar item**: pilih jenis sampah (pencarian + kategori dari `v_pricelist_aktif`), input berat, jumlah satuan bila ada; nilai = berat × harga aktif. Bisa tambah/hapus item. 3) **Ringkasan** → konfirmasi → satu `insert` berisi semua baris (tanpa `no_transaksi`). Status verifikasi mengikuti perilaku web (cek parameter `langsungVerifikasi`). 4) Sukses → tampilkan nomor transaksi, tombol "Catat nasabah lain". **Cegah kirim ganda:** tombol simpan terkunci selama request berjalan. |
| T4.3 | **Aktivasi Akun** | `app/admin/aktivasi/page.tsx` (dipakai petugas lewat `app/petugas/aktivasi`) | Daftar nasabah `status_pendaftaran = 'menunggu'` (paging). Detail: data diri, metode bayar, 3 foto bukti diambil lewat `POST /api/storage/signed-url` (T1.5), bisa diperbesar. Tombol **Setujui** / **Tolak** dengan dialog konfirmasi; isi `verified_by` & `verified_at` seperti web. |
| T4.4 | **Akun** | — | Nama, peran, tombol Keluar. |

**Kriteria Selesai Fase 4:** setoran 3 item dari HP muncul di riwayat nasabah (web & HP) dengan nilai benar. Aktivasi dari HP membuat nasabah bisa login dan masuk ke Beranda.

---

## FASE 5 — Layar Bendahara

Tab bawah: **Ringkasan · Penarikan · Setoran · Nasabah · Lainnya**

| ID | Layar | Referensi web | Isi & aturan |
|---|---|---|---|
| T5.1 | **Ringkasan** | `app/bendahara/page.tsx` | Kartu angka dari RPC `ringkasan_bendahara()`. Pull-to-refresh. Ketuk kartu → layar terkait. |
| T5.2 | **Penarikan** | `app/admin/tarik/page.tsx` (`app/bendahara/tarik`) | Segmen **Menunggu** (antrean, terlama di atas) dan **Riwayat**. Detail: nasabah, nominal, metode, tujuan. Aksi **Selesaikan** / **Tolak** sesuai web, dengan dialog konfirmasi. Jika web punya fitur tarik tunai langsung oleh bendahara (status langsung `selesai`), tiru juga. Lencana jumlah antrean di tab. |
| T5.3 | **Verifikasi Setoran** | Bagian verifikasi di web (`verifikasiSetoranSupabase`) | Daftar `menunggu_verifikasi` (paging), verifikasi per item. Verifikasi massal hanya bila web punya. |
| T5.4 | **Tabungan Nasabah** | `app/bendahara/nasabah/page.tsx` | Cari nasabah → detail saldo (`v_saldo_nasabah`) + riwayat setoran/penarikan (paging). |
| T5.5 | **Lainnya → Alur Pengepul** | `app/admin/pengepul/page.tsx` | Daftar batch + detail tahapan. Aksi perbarui tahapan sesuai `updateTahapPengepulSupabase` (termasuk update `setoran_nasabah`, `penyaluran_nasabah`, `riwayat_tahapan_penjualan`). Logika perhitungan dipindah ke `shared/` agar identik dengan web. |
| T5.6 | **Lainnya → Pricelist** | `app/admin/pricelist/page.tsx` | Daftar harga aktif; ubah harga + tanggal berlaku (`updateHargaPricelistSupabase`); tambah jenis sampah (`tambahJenisSampahSupabase`). Validasi sama dengan web. |
| T5.7 | **Lainnya → Rekap** | `app/admin/rekap/page.tsx` | **Hanya ringkasan** per periode (total setoran kg/Rp, penarikan, donasi). Teks: "Ekspor lengkap tersedia di dashboard web" + tombol buka web. Tidak ada ekspor file di aplikasi. |
| T5.8 | **Lainnya → Akun** | — | Nama, peran, Keluar. |

**Kriteria Selesai Fase 5:** penarikan yang diselesaikan dari HP mengubah saldo nasabah (dicek di web). Perubahan harga dari HP langsung terpakai di kalkulator nasabah dan form setoran petugas.

---

## FASE 6 — Hapus Akun & Info Admin

### T6.1 Alur hapus akun (nasabah)
Diakses dari Akun → **Hapus Akun**.

```mermaid
flowchart TD
    A[Ketuk Hapus Akun] --> B[Layar penjelasan: apa yang dihapus & apa yang disimpan]
    B --> C{Cek data terbaru}
    C -- Ada transaksi diproses --> D["Info: tunggu sampai selesai"]
    C -- Saldo = 0 --> F[Ketik HAPUS untuk konfirmasi]
    C -- Saldo > 0 --> E{"Peringatan: saldo masih Rp X"}
    E -- Tarik saldo dulu --> G[Buka layar Tarik Saldo, isi nominal = saldo]
    E -- Donasikan ke BSS --> H["Konfirmasi: Rp X didonasikan, tidak bisa dibatalkan"]
    E -- Batal --> Z[Kembali]
    H --> F
    F --> I["POST /api/akun/hapus"]
    I -- 200 --> J[Logout + layar 'Akun telah dihapus']
    I -- 409 --> C
```

- Teks penjelasan harus menyebut: data pribadi (nama, email, no HP, rekening, foto bukti) dihapus; riwayat transaksi tetap disimpan secara anonim untuk pembukuan BSS; tindakan tidak bisa dibatalkan.
- Peringatan saldo menampilkan nominal dengan jelas. Tombol **Donasikan** memakai gaya "bahaya" dan butuh konfirmasi kedua.
- Untuk "Tarik saldo dulu", ingatkan bahwa penarikan non-tunai minimal Rp 10.000; bila saldo di bawahnya, sarankan tarik tunai.
- **Kriteria Selesai:** 4 skenario di T1.6 berhasil dijalankan **dari aplikasi**.

### T6.2 Layar info admin
- Teks: "Peran admin dikelola melalui dashboard web." Tombol **Buka Dashboard Web** (`EXPO_PUBLIC_API_BASE_URL` + `/admin`) dan tombol **Keluar**.

---

## FASE 7 — Build APK & Pengujian

### T7.1 Konfigurasi build
- `mobile/eas.json` dengan profil:
  - `preview`: `android.buildType: "apk"`, env produksi. Inilah **APK untuk dipasang di HP**.
  - `production`: `android.buildType: "app-bundle"`. Disiapkan untuk Play Store nanti, belum dipakai.
- `version` / `android.versionCode` dimulai `1.0.0` / `1`.
- Bila pengguna memilih build lokal (P4): `npx expo prebuild -p android`, lalu `cd android; .\gradlew assembleRelease`, dengan keystore release dibuat dan **disimpan di luar repo** (catat lokasinya untuk pengguna; kehilangan keystore = tidak bisa update aplikasi).
- **Kriteria Selesai:** file `.apk` terbentuk dan tautan/lokasinya diberikan ke pengguna.

### T7.2 Uji fungsi (checklist)
Jalankan di **HP fisik** dengan APK hasil T7.1, terhubung ke Supabase produksi dan web yang sudah di-deploy (P6). Catat hasil di `docs/android/HASIL_UJI.md`.

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| U1 | Daftar akun baru dengan 3 foto dari kamera | Berhasil, nomor buku `BSS-xxxx` dari sequence, foto terlihat di layar aktivasi |
| U2 | Login nasabah status menunggu | Masuk layar Menunggu |
| U3 | Petugas mengaktifkan akun U1 dari HP | Nasabah bisa masuk ke Beranda |
| U4 | Petugas mencatat 3 item untuk nasabah U1 | Nomor `ST-...`, muncul di riwayat nasabah |
| U5 | Bendahara memverifikasi setoran U4 | Saldo nasabah bertambah, sama di web & HP |
| U6 | Nasabah tarik e-wallet Rp 5.000 | Ditolak dengan pesan minimal Rp 10.000 |
| U7 | Nasabah tarik lebih dari saldo | Ditolak dengan pesan "Saldo tidak mencukupi..." |
| U8 | Nasabah tarik tunai valid + tombol WA | Tersimpan `menunggu`, WhatsApp terbuka berisi teks yang benar |
| U9 | Bendahara menyelesaikan penarikan U8 | Saldo berkurang |
| U10 | Ubah harga dari HP bendahara | Kalkulator nasabah & form petugas memakai harga baru |
| U11 | Hapus akun, 4 skenario T1.6 | Sesuai harapan; riwayat tetap ada di rekap web |
| U12 | Logout staf lalu login nasabah di HP yang sama | Tidak ada data staf tersisa |
| U13 | Nasabah mencoba membuka rute petugas via deep link `bssuinsa://...` | Ditolak / dialihkan |
| U14 | Mode pesawat di tengah aplikasi | Banner offline, tidak crash, pulih saat online |
| U15 | Tutup paksa & buka ulang | Sesi tetap, layar terakhir sesuai peran |
| U16 | Admin login | Layar info admin |

### T7.3 Uji kualitas & performa
- Pasang di **1 HP kelas bawah** (RAM 2–3 GB, Android 8–10) dan 1 HP baru.
- Target: buka aplikasi sampai Beranda < 3 detik (HP kelas bawah, setelah login); scroll riwayat 200+ baris tanpa patah-patah; ukuran APK dicatat (target < 60 MB untuk APK universal).
- Periksa ulang tidak ada layar yang memuat seluruh tabel (cari `select(` tanpa `.range`/`.limit`/`.eq` di `mobile/features`).
- Periksa `mobile/` tidak memuat service role key: `Select-String -Path mobile -Pattern "service_role|SERVICE_ROLE" -Recurse` harus kosong (abaikan `node_modules`).
- `npx tsc --noEmit` di `mobile/` lolos tanpa error. `npm run build` di root lolos.

### T7.4 Uji keamanan RLS (wajib sebelum APK dibagikan)
Buat `docs/android/uji_rls.md` berisi langkah dan hasil. Dengan token nasabah A (lewat aplikasi atau `supabase-js` di skrip Node terpisah):
- Membaca `setoran_nasabah` / `penarikan_saldo` / `nasabah` milik nasabah B → harus 0 baris.
- Insert `setoran_nasabah` → harus ditolak.
- Update `penarikan_saldo` menjadi `selesai` → harus ditolak.
- Memanggil `ringkasan_bendahara()` → harus ditolak.

Dengan token petugas: update `penarikan_saldo` sesuai kebijakan RLS yang ada (`penarikan_update_bendahara_petugas`). Catat perilakunya dan laporkan ke pengguna; jangan mengubah kebijakan tanpa izin.

---

## FASE 8 — Dokumentasi & Serah Terima

### T8.1 `mobile/README.md`
Cara menjalankan dev, variabel env, cara build APK (EAS & lokal), lokasi keystore, cara menaikkan versi.

### T8.2 Panduan pasang APK untuk pengguna akhir
`docs/android/PANDUAN_PASANG.md`, bahasa awam, untuk dibagikan ke nasabah & staf: unduh APK → izinkan "Instal aplikasi tak dikenal" → pasang → masuk. Sertakan peringatan untuk hanya mengunduh dari tautan resmi BSS.

### T8.3 Laporan akhir ke pengguna
Ringkas: apa yang selesai, hasil uji (tautan ke `HASIL_UJI.md` & `uji_rls.md`), temuan yang butuh keputusan (misalnya hapus akun di admin web), lokasi APK & keystore.

---

## Ringkasan Urutan & Ketergantungan

```mermaid
flowchart LR
    T11[T1.1 exclude] --> T12[T1.2 shared]
    T12 --> T13[T1.3 migrasi 008]
    T13 --> T14[T1.4 web pakai sequence]
    T13 --> T15[T1.5 Bearer API]
    T15 --> T16[T1.6 hapus akun API]
    T12 --> F2[Fase 2 fondasi mobile]
    T15 --> F2
    F2 --> F3[Fase 3 nasabah]
    F2 --> F4[Fase 4 petugas]
    F2 --> F5[Fase 5 bendahara]
    T16 --> F6[Fase 6 hapus akun]
    F3 --> F6
    F3 & F4 & F5 & F6 --> F7[Fase 7 build & uji]
    F7 --> F8[Fase 8 dokumentasi]
```
