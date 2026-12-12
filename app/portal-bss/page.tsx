"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AKUN_DEMO,
  beranda,
  keluar,
  masuk,
  semuaAkun,
  sesiSekarang,
  type Akun,
} from "../../lib/auth";
import { hasSupabaseEnv } from "../../lib/supabase/client";
import { useBssRevision } from "../../lib/supabase/store";
import {
  keluarSupabase,
  masukSupabase,
  sinkronkanDataSupabase,
} from "../../lib/supabase/sync";

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  bendahara: "Bendahara",
  petugas: "Petugas",
};

export default function PortalBssPage() {
  const router = useRouter();
  const rev = useBssRevision();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState("");
  const [kirim, setKirim] = useState(false);

  useEffect(() => {
    if (hasSupabaseEnv()) {
      void sinkronkanDataSupabase();
    }
  }, []);

  const sesiAktif = useMemo(
    () => (rev === 0 ? null : sesiSekarang()),
    [rev]
  );

  const akunStafDemo = useMemo(() => {
    if (hasSupabaseEnv() || rev === 0) {
      return AKUN_DEMO.filter((a) => a.role !== "nasabah");
    }
    const semua = semuaAkun();
    const pilihan: Akun[] = [];
    for (const r of ["admin", "bendahara", "petugas"] as const) {
      const perRole = semua.filter((a) => a.role === r);
      if (perRole[0]) pilihan.push(perRole[0]);
    }
    return pilihan.length > 0
      ? pilihan
      : AKUN_DEMO.filter((a) => a.role !== "nasabah");
  }, [rev]);

  const peranTerdeteksi = useMemo(() => {
    const clean = email.trim().toLowerCase();
    if (!clean.includes("@")) return "";
    if (clean.endsWith("@petugas.com") || clean === "petugas@bss.test") {
      return "Petugas Jaga";
    }
    if (clean.endsWith("@bendahara.com") || clean === "bendahara@bss.test") {
      return "Bendahara";
    }
    if (clean.endsWith("@bss.test")) {
      return "Administrator";
    }
    return "";
  }, [email]);

  const isiDemo = (akun: Akun) => {
    setEmail(akun.email);
    setSandi(akun.sandi);
    setPesan("");
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPesan("");
    setKirim(true);

    const opsi = {
      izinkanRole: ["admin" as const, "bendahara" as const, "petugas" as const],
      pesanTolakRole:
        "Akun nasabah tidak memiliki otorisasi di Portal Pengelola BSS. Silakan masuk melalui halaman masuk nasabah.",
    };

    const hasil = hasSupabaseEnv()
      ? await masukSupabase(email, sandi, opsi)
      : masuk(email, sandi, opsi);

    if (!hasil.ok) {
      setPesan(hasil.pesan);
      setKirim(false);
      return;
    }

    const next = new URLSearchParams(window.location.search).get("next");
    const berandaRole = beranda(hasil.sesi.role);
    const bolehNext =
      next &&
      (next.startsWith(berandaRole) ||
        (hasil.sesi.role === "admin" &&
          (next.startsWith("/petugas") || next.startsWith("/bendahara"))));

    router.replace(bolehNext ? next : berandaRole);
  };

  return (
    <main className="portal">
      <div className="portal__wrap">
        <div className="portal__topbar">
          <Link className="auth__back" href="/">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M13 8H4M7.5 4.5 4 8l3.5 3.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Kembali ke beranda
          </Link>
          <span className="portal__env">Akses Terbatas · Pengelola BSS UINSA</span>
        </div>

        <div className="portal__card">
          {/* Panel Kiri: Otoritas & Ruang Lingkup Internal */}
          <aside className="portal__aside">
            <Link className="portal__brand" href="/">
              <Image src="/logo-96.png" alt="" width={40} height={40} />
              <div className="portal__brandtext">
                <strong>Bank Sampah Syariah UINSA</strong>
                <span>Portal Layanan Staf BSS</span>
              </div>
            </Link>

            <div className="portal__intro">
              <h2>Portal Kerja Pengelola &amp; Pengawasan Kas</h2>
              <p>
                Halaman masuk khusus petugas piket, bendahara kas, dan pengelola laboratorium FEBI UINSA.
              </p>
            </div>

            <ul className="portal__roles" aria-label="Cakupan peran pengelola">
              <li className="portal__roleitem">
                <span className="portal__rolecode">ADMIN</span>
                <span className="portal__roledesc">
                  Keaktifan penyetor, daftar harga sampah &amp; pengelolaan akun staf
                </span>
              </li>
              <li className="portal__roleitem">
                <span className="portal__rolecode">BENDAHARA</span>
                <span className="portal__roledesc">
                  Arus penjualan pengepul, bagi hasil kas &amp; rekap mutasi
                </span>
              </li>
              <li className="portal__roleitem">
                <span className="portal__rolecode">PETUGAS</span>
                <span className="portal__roledesc">
                  Penimbangan setoran sampah &amp; verifikasi aktivasi nasabah
                </span>
              </li>
            </ul>

            <p className="portal__asidefoot">
              Laboratorium FEBI, Universitas Islam Negeri Sunan Ampel Surabaya.
              <br />
              Jl. Ahmad Yani 117, Surabaya.
            </p>
          </aside>

          {/* Panel Kanan: Formulir Autentikasi Staf */}
          <section className="portal__main" aria-labelledby="portal-judul">
            <header className="auth__head">
              <span className="auth__kicker">Autentikasi Staf Internal</span>
              <h1 className="auth__title" id="portal-judul">
                Masuk Portal Pengelola
              </h1>
              <p className="auth__sub">
                Gunakan kredensial resmi pengelola yang diterbitkan oleh
                Administrator Sistem BSS.
              </p>
            </header>

            {sesiAktif ? (
              <div className="auth__session" role="status">
                <div>
                  {sesiAktif.role === "nasabah" ? (
                    <>
                      Sesi nasabah (<strong>{sesiAktif.nama}</strong>) masih aktif di browser ini.
                    </>
                  ) : (
                    <>
                      Sesi aktif: <strong>{sesiAktif.nama}</strong> (
                      {ROLE_LABEL[sesiAktif.role] || sesiAktif.role}).
                    </>
                  )}
                </div>
                <div className="auth__sessionact">
                  {sesiAktif.role !== "nasabah" ? (
                    <button
                      type="button"
                      className="auth__sessionbtn"
                      onClick={() => router.push(beranda(sesiAktif.role))}
                    >
                      Buka dashboard
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="auth__sessionout"
                    onClick={async () => {
                      if (hasSupabaseEnv()) {
                        await keluarSupabase();
                      } else {
                        keluar();
                      }
                    }}
                  >
                    Keluar sesi
                  </button>
                </div>
              </div>
            ) : null}

            <form className="auth__fields" onSubmit={onSubmit} noValidate>
              <div className="auth__field">
                <div className="portal__labelrow">
                  <label className="auth__label" htmlFor="portal-email">
                    Email Pengelola
                  </label>
                  {peranTerdeteksi ? (
                    <span className="portal__detected">{peranTerdeteksi}</span>
                  ) : null}
                </div>
                <input
                  className="auth__input"
                  id="portal-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  placeholder="petugas@bss-uinsa.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth__field">
                <label className="auth__label" htmlFor="portal-sandi">
                  Kata Sandi
                </label>
                <span className="auth__peekwrap">
                  <input
                    className="auth__input auth__input--peek"
                    id="portal-sandi"
                    name="sandi"
                    type={lihat ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi staf"
                    value={sandi}
                    onChange={(e) => setSandi(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth__peek"
                    onClick={() => setLihat((v) => !v)}
                    aria-pressed={lihat}
                  >
                    {lihat ? "Sembunyi" : "Lihat"}
                  </button>
                </span>
              </div>

              {pesan ? (
                <p className="auth__err" role="alert">
                  {pesan}
                </p>
              ) : null}

              <button className="portal__submit" type="submit" disabled={kirim}>
                {kirim ? "Memverifikasi otorisasi…" : "Masuk Ruang Pengelola"}
              </button>
            </form>

            {!hasSupabaseEnv() ? (
              <div className="portal__ledger">
                <p className="portal__ledgertitle">
                  Kredensial Uji Pengelola (Admin · Bendahara · Petugas)
                </p>
                {akunStafDemo.map((akun) => (
                  <div className="portal__ledgerrow" key={akun.nomor + akun.email}>
                    <div className="portal__ledgerinfo">
                      <div className="portal__ledgerrole">
                        <span className="portal__tag">
                          {ROLE_LABEL[akun.role] || akun.role}
                        </span>
                        <span>{akun.nama}</span>
                      </div>
                      <div className="portal__cred">
                        <span>{akun.email}</span>
                        <span>·</span>
                        <span>{akun.sandi}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="auth__fill"
                      onClick={() => isiDemo(akun)}
                      title={`Isi kredensial ${akun.nama}`}
                    >
                      Isi
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <p className="portal__policy">
              Akses khusus personel internal. Pembuatan atau perubahan akun
              staf dilakukan melalui panel Administrator, tanpa registrasi
              mandiri.
            </p>
            <p className="auth__alt">
              Masuk sebagai nasabah tabungan sampah?{" "}
              <Link href="/masuk">Buka halaman masuk nasabah</Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
