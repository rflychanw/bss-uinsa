# DESIGN — Bank Sampah Syariah (BSS) FEBI UINSA

Dokumen acuan tunggal arah visual dan konsistensi Web Next.js serta Aplikasi Android Expo.

## Identitas & Dial

- **Produk:** Sistem tabungan sampah kampus (nasabah, petugas pos timbang, bendahara, pengelola) milik Laboratorium FEBI UIN Sunan Ampel Surabaya.
- **Karakter:** Tenang, membumi, transparan, dan editorial seperti buku catatan kertas kasir/pos timbang.
- **Dial Aplikasi (Web Dashboard & Mobile):** `ENERGY 1 / RHYTHM 2 / MOTION 1` (fokus pada keterbacaan angka, aksi cepat tanpa hiasan, transisi ringkas).
- **Dial Halaman Publik (Landing & Auth):** `ENERGY 2 / RHYTHM 2 / MOTION 1` (hangat, kontras jelas, motif lingkaran setoran satu arah).
- **Motif Identitas:** Lingkaran daur ulang satu arah (empat fase Pilah, Setor, Timbang, Saldo), warna kertas hangat, dan angka buku tabungan rata kanan (`tabular-nums`).

## Palet Warna Terverifikasi WCAG AA

Setiap warna teks di atas permukaan kerjanya wajib memenuhi rasio minimal `4.5:1` untuk teks normal dan `3.0:1` untuk teks besar/batas kontrol.

| Token | Hex | Peran & Bukti Kontras |
|---|---|---|
| `paper` | `#ecebe7` | Latar dasar kertas hangat (permukaan utama) |
| `paper2` | `#dfddd7` | Permukaan panel sekunder, sidebar, bar atas |
| `card` | `#f8f8f6` | Permukaan kartu utama, berjarak nada lembut dari `paper` |
| `border` | `#dedad0` | Garis pemisah tipis yang tenang |
| `ink` | `#17140f` | Teks primer & kontras fokus utama |
| `inkSoft` | `#4a4436` | Teks sekunder (8.11:1 di atas `paper`) |
| `inkMuted` | `#5c5648` | Teks keterangan & ikon netral (5.37:1 di `paper2`, 6.11:1 di `paper`) |
| `green` / `greenDeep` | `#25632d` | Aksen primer BSS untuk tombol utama, tautan aktif, dan saldo valid (6.07:1 di `paper`, 7.24:1 dengan teks putih) |
| `greenSoft` | `#edf6ee` | Latar kartu sorotan tabungan & status aktif |
| `amber` | `#de9f36` | Aksen emas emblem UINSA untuk tombol sorotan berteks `ink` (7.97:1) |
| `amberDeep` | `#8a5608` | Teks & penanda status menunggu (5.15:1 di `paper`, 5.71:1 di `amberSoft`) |
| `amberSoft` | `#fdf6e6` | Latar status menunggu verifikasi |
| `blue` | `#0e668a` | Penanda fokus keyboard & status tahap penerimaan dana pengepul (5.76:1 di `blueSoft`, 6.39:1 di putih) |
| `blueSoft` | `#eaf5fa` | Latar badge tahap proses |
| `red` | `#991b1b` / `#b91c1c` | Aksi destruktif & peringatan offline/kesalahan |

## Tipografi & Media

- **Web:** `Roundo` (400, 500, 600, 700) disajikan lokal melalui `next/font/local` ([app/fonts/](file:///c:/Users/LENOVO/banksampahsyariah/app/fonts/)) tanpa ketergantungan CDN eksternal (`fontshare.com`), dengan fallback sistem yang bersih; gunakan `sentence case` alami pada label, tombol, dan penanda status (hindari kapital ber-tracking lebar, kode internal SRS/BR, dan monospace dekoratif).
- **Mobile:** Sans-serif sistem bawaan Android/iOS dengan bobot 500 sampai 700, tanpa miring dekoratif.
- **Angka:** Semua nominal Rupiah, berat (kg), dan kolom tabel wajib memakai `tabular-nums`.
- **Media:** Foto halaman utama web dikompresi ke WebP dan dimuat lewat `next/image` ([public/img/](file:///c:/Users/LENOVO/banksampahsyariah/public/img/)); aset ikon Android hanya menyimpan berkas aktif yang dirujuk `app.json`.
- **Tanda Baca:** Tidak memakai em dash di copy UI; gunakan elipsis tipografis (`…`) untuk status memuat dan placeholder pencarian.

## Hierarki Radius, Spasi & Gerak

- **Skala Spasi:** Berbasis kelipatan `4px` (`4, 8, 12, 16, 20, 24`).
- **Target Sentuh:** Minimal `44x44px` di web sentuh dan `48dp` untuk tombol utama di mobile, serta ukuran input minimal `16px` pada layar sentuh agar browser mobile tidak melakukan auto-zoom.
- **Hierarki Radius:**
  - Badge status (`Lencana`, tag): `6px` (`radius.sm` / datar, bukan pil).
  - Input form, kartu, tombol sekunder/aksi daftar: `8px` (`sm`) dan `12px` (`md`).
  - Pil penuh (`999px`): dicadangkan untuk tombol aksi utama (`Tombol` varian utama / CTA primer) agar hierarki aksi tetap terbaca jelas.
- **Gerak & Aksesibilitas:** Transisi menyebut properti eksplisit (`background-color`, `border-color`, `color`, `transform`) dengan kurva `--ease` (150ms sampai 260ms), tombol mobile memberi skala tekan halus `0.97`, seluruh `:hover` web dibungkus `@media (hover: hover) and (pointer: fine)`, dialog modal menutup dengan `Escape`, dan animasi non-esensial berhenti di `prefers-reduced-motion: reduce`.
