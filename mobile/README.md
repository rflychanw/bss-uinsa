# Aplikasi Android BSS FEBI UINSA

Aplikasi Android resmi Bank Sampah Syariah FEBI UINSA berbasis React Native + Expo SDK 58 + Expo Router. Satu aplikasi melayani **Nasabah**, **Petugas Jaga**, dan **Bendahara** berdasarkan `users.role` di Supabase.

## Variabel Lingkungan (`mobile/.env`)

Salin `.env.example` menjadi `.env` di dalam folder `mobile/`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://djwbzkjxvikmrmvwneuu.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<isi-anon-key>
EXPO_PUBLIC_API_BASE_URL=https://bss-uinsa.vercel.app
```

> **Penting:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di folder `mobile/` atau variabel `EXPO_PUBLIC_*`.

## Menjalankan Development

```powershell
cd mobile
npm install
npx expo start
```

## Pemeriksaan Kode

```powershell
cd mobile
npx tsc --noEmit
npx expo-doctor
```

## Build APK

### 1. Build Lokal (JDK 21 + Android SDK)
Keystore rilis disimpan di luar repo pada:
`C:\Users\LENOVO\.bss-android-keystore\bss-uinsa-release.jks` (alias: `bss-uinsa-key`).

> **Peringatan Keystore:** Simpan file `.jks` dan kata sandinya di tempat aman di luar Git. Jika keystore hilang, pembaruan APK tidak akan bisa dipasang menimpa versi sebelumnya.

Langkah build lokal:
```powershell
cd mobile
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx expo prebuild -p android
# Catatan Windows (jika CMake/Ninja gagal karena batas path 260 karakter):
# 1) Di mobile/android/build.gradle arahkan buildStagingDirectory library ke C:/b/${project.name}
# 2) Di mobile/android/app/build.gradle arahkan buildStagingDirectory ke C:/b/app,
#    tambahkan arguments "-DCMAKE_OBJECT_PATH_MAX=230", dan pasang signingConfigs.release
# 3) Di mobile/android/gradle.properties pakai reactNativeArchitectures=armeabi-v7a,arm64-v8a
cd android
.\gradlew.bat assembleRelease
```
Hasil APK berada di: `mobile/android/app/build/outputs/apk/release/app-release.apk`.

### 2. Build Cloud (EAS Build)
Jika ingin build lewat Expo cloud:
```powershell
cd mobile
npx eas login
npx eas build -p android --profile preview
```

## Menaikkan Versi Rilis
Perbarui kedua nilai berikut di `mobile/app.json` sebelum build baru:
- `expo.version`: misalnya `"1.0.1"`
- `expo.android.versionCode`: naikkan integer (`2`, `3`, dst.)
