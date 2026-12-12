"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "../../components/app/AuthShell";
import BuktiDropzone from "../../components/daftar/BuktiDropzone";
import KartuPembayaranDaftar, {
  type MetodeBayarDaftar,
} from "../../components/daftar/KartuPembayaranDaftar";
import { beranda, daftar, sesiSekarang } from "../../lib/auth";
import type { HasilKonversiWebp } from "../../lib/imageUtils";
import { hasSupabaseEnv } from "../../lib/supabase/client";
import {
  daftarSupabase,
  sinkronkanDataSupabase,
} from "../../lib/supabase/sync";

type Sukses = {
  nama: string;
  email: string;
  nomor: string;
  metode: MetodeBayarDaftar;
  namaFileBayar?: string;
  namaFileBss?: string;
  namaFileLab?: string;
};

export default function DaftarPage() {
  const router = useRouter();

  const [tahap, setTahap] = useState<"formulir" | "pembayaran" | "berhasil">("formulir");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulangi, setUlangi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState("");

  const [metode, setMetode] = useState<MetodeBayarDaftar>("qris");
  const [buktiBayar, setBuktiBayar] = useState<HasilKonversiWebp | null>(null);
  const [buktiBss, setBuktiBss] = useState<HasilKonversiWebp | null>(null);
  const [buktiLab, setBuktiLab] = useState<HasilKonversiWebp | null>(null);

  const [pesanBayar, setPesanBayar] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sukses, setSukses] = useState<Sukses | null>(null);

  useEffect(() => {
    if (hasSupabaseEnv()) {
      sinkronkanDataSupabase().then((sesi) => {
        if (sesi) router.replace(beranda(sesi.role));
      });
      return;
    }
    const sesi = sesiSekarang();
    if (sesi) router.replace(beranda(sesi.role));
  }, [router]);

  const onLanjutPembayaran = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPesan("");

    if (!nama.trim()) {
      setPesan("Nama lengkap wajib diisi.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setPesan("Email tidak valid.");
      return;
    }
    if (sandi.length < 8) {
      setPesan("Kata sandi minimal 8 karakter.");
      return;
    }
    if (sandi !== ulangi) {
      setPesan("Ulangi kata sandi belum sama.");
      return;
    }

    setTahap("pembayaran");
  };

  const onKonfirmasiPembayaran = async () => {
    if (isSubmitting) return;
    setPesanBayar("");

    if (metode !== "tunai" && !buktiBayar) {
      setPesanBayar(
        "Harap unggah bukti pembayaran / struk transfer sebelum melanjutkan."
      );
      return;
    }
    if (!buktiBss) {
      setPesanBayar(
        "Harap unggah screenshot bukti follow Instagram Bank Sampah Syariah (@bss_uinsa)."
      );
      return;
    }
    if (!buktiLab) {
      setPesanBayar(
        "Harap unggah screenshot bukti follow Instagram Laboratorium FEBI UINSA."
      );
      return;
    }

    setIsSubmitting(true);
    const payload = {
      nama,
      email,
      sandi,
      kategori: "umum" as const,
      fakultas: "Umum",
      buktiBayar: buktiBayar?.dataUrl || buktiBss.dataUrl,
      namaFileBukti: buktiBayar?.namaFile || buktiBss.namaFile,
      buktiFollowBss: buktiBss.dataUrl,
      namaFileBuktiBss: buktiBss.namaFile,
      buktiFollowLab: buktiLab.dataUrl,
      namaFileBuktiLab: buktiLab.namaFile,
      tanggalUploadBukti: buktiBayar?.tanggalUpload || buktiBss.tanggalUpload,
      metodeBayar: metode,
      statusVerifikasi: "menunggu" as const,
    };

    const hasil = hasSupabaseEnv()
      ? await daftarSupabase(payload)
      : daftar(payload);
    setIsSubmitting(false);

    if (!hasil.ok) {
      setPesan(hasil.pesan);
      setTahap("formulir");
      return;
    }

    setSukses({
      nama,
      email,
      nomor: hasil.nomor,
      metode,
      namaFileBayar: buktiBayar?.namaFile,
      namaFileBss: buktiBss.namaFile,
      namaFileLab: buktiLab.namaFile,
    });

    router.push(
      `/masuk?verifikasi=sukses&nomor=${encodeURIComponent(
        hasil.nomor
      )}&email=${encodeURIComponent(hasil.email)}`
    );
  };

  if (tahap === "berhasil" && sukses) {
    const labelMetode =
      sukses.metode === "qris"
        ? "QRIS BSS UINSA"
        : sukses.metode === "va"
        ? "Virtual Account BSI"
        : "Tunai di Meja Timbang";

    return (
      <AuthShell
        judul="Pendaftaran Berhasil Dikirim"
        sub="Bukti pembayaran dan screenshot follow Instagram BSS & Lab FEBI telah diterima dan terkirim ke antrean verifikasi petugas."
        catatan="Status keanggotaan aktif seumur hidup setelah disetujui oleh sekretariat BSS UINSA."
      >
        <div className="auth__done">
          <div
            style={{
              padding: "12px 16px",
              background: "#edf7ee",
              border: "1px solid #c2e2c5",
              borderRadius: "6px",
              marginBottom: "16px",
              fontSize: "13px",
              color: "#27632e",
              fontWeight: 600,
            }}
          >
            Bukti pendaftaran & pembayaran berhasil dikirim
          </div>

          <dl className="auth__donelist">
            <div>
              <dt>Nama Lengkap</dt>
              <dd>{sukses.nama}</dd>
            </div>
            <div>
              <dt>Nomor Nasabah</dt>
              <dd>
                <b>{sukses.nomor}</b>
              </dd>
            </div>
            <div>
              <dt>Email Akun</dt>
              <dd>{sukses.email}</dd>
            </div>
            <div>
              <dt>Metode Bayar</dt>
              <dd>{labelMetode}</dd>
            </div>
            {sukses.namaFileBayar && (
              <div>
                <dt>Bukti Bayar</dt>
                <dd>
                  <span style={{ color: "#25632d", fontWeight: 600 }}>
                    {sukses.namaFileBayar}
                  </span>
                </dd>
              </div>
            )}
            <div>
              <dt>Follow IG BSS</dt>
              <dd>
                <span style={{ color: "#25632d", fontWeight: 600 }}>
                  {sukses.namaFileBss}
                </span>
              </dd>
            </div>
            <div>
              <dt>Follow IG Lab FEBI</dt>
              <dd>
                <span style={{ color: "#25632d", fontWeight: 600 }}>
                  {sukses.namaFileLab}
                </span>
              </dd>
            </div>
            <div>
              <dt>Status Aktivasi</dt>
              <dd>
                <span
                  style={{
                    background: "#fdf6e6",
                    color: "#614007",
                    padding: "2px 8px",
                    borderRadius: "4px",
                    fontWeight: 600,
                  }}
                >
                  Menunggu Verifikasi Admin
                </span>
              </dd>
            </div>
          </dl>

          <Link className="auth__btn" href="/masuk">
            Ke Halaman Masuk Akun
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (tahap === "pembayaran") {
    return (
      <AuthShell
        judul="Bukti Pembayaran & Syarat Pendaftaran"
        sub="Pilih metode pembayaran administrasi Rp 10.000, lampirkan bukti pembayaran serta screenshot follow Instagram Bank Sampah Syariah & Lab FEBI."
        catatan="Status keanggotaan aktif seumur hidup untuk pembukuan rekening wadiah digital."
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#fbfaf7",
              border: "1px solid #dedad0",
              borderRadius: "8px",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--ink-muted)",
                  display: "block",
                  marginBottom: "2px",
                }}
              >
                Tagihan Aktivasi Nasabah
              </span>
              <strong style={{ fontSize: "14px", color: "var(--ink)", display: "block" }}>
                {nama}
              </strong>
              <span style={{ fontSize: "12px", color: "var(--ink-soft)", display: "block" }}>
                {email} · Nasabah Wadiah
              </span>
            </div>
            <div style={{ textAlign: "right" }}>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#25632d",
                  fontVariantNumeric: "tabular-nums",
                  display: "block",
                }}
              >
                Rp 10.000
              </span>
              <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                Biaya Sekali Bayar
              </span>
            </div>
          </div>

          <KartuPembayaranDaftar metode={metode} onChangeMetode={setMetode} />

          <BuktiDropzone
            id="input-bukti-bayar"
            label="1. Bukti Pembayaran / Struk Transfer"
            wajib={metode !== "tunai"}
            labelOpsional="(Opsional untuk Tunai)"
            formatInfo="JPG, PNG, atau WEBP"
            prefixFile="bukti-bayar"
            promptJudul="Pilih struk transfer / bukti bayar QRIS / VA"
            promptSub={
              metode === "tunai"
                ? "Lampirkan tanda terima jika ada titipan uang muka"
                : "Wajib lampirkan screenshot struk transfer yang berhasil"
            }
            altPreview="Preview Bukti Bayar"
            formatErrorPesan="Format bukti pembayaran harus berupa gambar (JPG, PNG, atau WEBP)."
            gagalErrorPesan="Gagal memproses gambar bukti bayar."
            value={buktiBayar}
            onChange={setBuktiBayar}
            onError={setPesanBayar}
            onClearError={() => setPesanBayar("")}
            ikon="struk"
          />

          <div
            style={{
              background: "#faf9f5",
              border: "1px solid #dedad0",
              borderRadius: "8px",
              padding: "14px 16px",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--ink-muted)",
                display: "block",
                marginBottom: "8px",
              }}
            >
              Langkah Tambahan: Follow Akun Instagram Resmi
            </span>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: "10px",
              }}
            >
              {(
                [
                  ["https://www.instagram.com/bss_uinsa/", "@bss_uinsa"],
                  [
                    "https://www.instagram.com/febi_uinsa_official/",
                    "Lab FEBI UINSA",
                  ],
                ] as const
              ).map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    background: "#ffffff",
                    border: "1px solid #dedad0",
                    color: "var(--ink)",
                    fontSize: "12px",
                    fontWeight: 600,
                    textDecoration: "none",
                    textAlign: "center",
                    transition: "background-color 0.15s ease",
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={14}
                    height={14}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>

          <BuktiDropzone
            id="input-follow-bss"
            label="2. Bukti Screenshot Follow IG Bank Sampah Syariah (@bss_uinsa)"
            prefixFile="follow-bss"
            promptJudul="Pilih screenshot follow @bss_uinsa"
            promptSub="Lampirkan tangkapan layar akun yang sudah memfollow @bss_uinsa"
            altPreview="Preview Follow @bss_uinsa"
            formatErrorPesan="Format screenshot follow BSS harus berupa gambar (JPG, PNG, atau WEBP)."
            gagalErrorPesan="Gagal memproses gambar follow BSS."
            value={buktiBss}
            onChange={setBuktiBss}
            onError={setPesanBayar}
            onClearError={() => setPesanBayar("")}
            ikon="gambar"
          />

          <BuktiDropzone
            id="input-follow-lab"
            label="3. Bukti Screenshot Follow IG Laboratorium FEBI UINSA"
            prefixFile="follow-lab-febi"
            promptJudul="Pilih screenshot follow Lab FEBI UINSA"
            promptSub="Lampirkan tangkapan layar akun yang sudah memfollow Lab FEBI"
            altPreview="Preview Lab FEBI"
            formatErrorPesan="Format screenshot follow Lab FEBI harus berupa gambar (JPG, PNG, atau WEBP)."
            gagalErrorPesan="Gagal memproses gambar follow Lab FEBI."
            value={buktiLab}
            onChange={setBuktiLab}
            onError={setPesanBayar}
            onClearError={() => setPesanBayar("")}
            ikon="gambar"
          />

          {pesanBayar && (
            <p className="auth__err" role="alert" style={{ margin: "2px 0 0 0" }}>
              {pesanBayar}
            </p>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <button
              type="button"
              className="auth__btn"
              onClick={onKonfirmasiPembayaran}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Mengunggah Bukti & Menyimpan Pendaftaran…"
                : "Kirim Bukti & Selesaikan Pendaftaran"}
            </button>
            <p
              style={{
                fontSize: "12px",
                color: "var(--ink-muted)",
                textAlign: "center",
                margin: "-2px 0 2px 0",
                lineHeight: 1.4,
              }}
            >
              Setelah dikirim, akun menunggu verifikasi admin/petugas di
              sekretariat BSS FEBI UINSA.
            </p>
            <button
              type="button"
              onClick={() => setTahap("formulir")}
              style={{
                background: "transparent",
                border: "none",
                fontSize: "13px",
                color: "var(--ink-muted)",
                cursor: "pointer",
                padding: "6px",
              }}
            >
              Kembali Ubah Data Identitas
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      judul="Daftar Nasabah Baru"
      sub="Buka buku tabungan syariah digital. Aktivasi membutuhkan bukti pembayaran serta screenshot follow Instagram Bank Sampah Syariah (@bss_uinsa) dan Lab FEBI."
      catatan={
        hasSupabaseEnv()
          ? "Akun pengelola diterbitkan oleh sekretariat Bank Sampah Syariah UINSA."
          : "Mode pratinjau lokal: data tersimpan di browser ini. Akun pengelola diterbitkan sekretariat BSS."
      }
    >
      <form className="auth__fields" onSubmit={onLanjutPembayaran} noValidate>
        <div
          style={{
            padding: "12px 14px",
            background: "#edf7ee",
            border: "1px solid #bce1bf",
            borderRadius: "6px",
            fontSize: "12px",
            color: "#1c5625",
            lineHeight: 1.5,
          }}
        >
          <strong>Syarat Pendaftaran:</strong> Menyiapkan bukti pembayaran serta
          screenshot follow Instagram <b>@bss_uinsa</b> dan <b>Lab FEBI</b> pada
          langkah selanjutnya.
        </div>

        <div className="auth__field">
          <label className="auth__label" htmlFor="nama">
            Nama lengkap
          </label>
          <input
            className="auth__input"
            id="nama"
            name="nama"
            type="text"
            autoComplete="name"
            placeholder="Nama lengkap sesuai KTP"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />
        </div>

        <div className="auth__field">
          <label className="auth__label" htmlFor="email">
            Email
          </label>
          <input
            className="auth__input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth__field">
          <label className="auth__label" htmlFor="sandi">
            Kata sandi
          </label>
          <span className="auth__peekwrap">
            <input
              className="auth__input auth__input--peek"
              id="sandi"
              name="sandi"
              type={lihat ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              required
            />
            <button
              type="button"
              className="auth__peek"
              onClick={() => setLihat(!lihat)}
              aria-label={lihat ? "Sembunyikan sandi" : "Lihat sandi"}
            >
              {lihat ? "Tutup" : "Lihat"}
            </button>
          </span>
        </div>

        <div className="auth__field">
          <label className="auth__label" htmlFor="ulangi">
            Ulangi kata sandi
          </label>
          <input
            className="auth__input"
            id="ulangi"
            name="ulangi"
            type={lihat ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ketik ulang sandi"
            value={ulangi}
            onChange={(e) => setUlangi(e.target.value)}
            required
          />
        </div>

        {pesan && (
          <p className="auth__err" role="alert">
            {pesan}
          </p>
        )}

        <button className="auth__btn" type="submit">
          Lanjut ke Pembayaran
        </button>

        <p className="auth__alt">
          Sudah punya akun? <Link href="/masuk">Masuk</Link>
        </p>
      </form>
    </AuthShell>
  );
}
