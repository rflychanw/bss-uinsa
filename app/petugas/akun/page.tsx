"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "../../../components/app/UiFeedback";
import { keluar, sesiSekarang } from "../../../lib/auth";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import { useBssRevision } from "../../../lib/supabase/store";
import { keluarSupabase } from "../../../lib/supabase/sync";

const MENU_PETUGAS = [
  {
    href: "/petugas",
    title: "Riwayat & Verifikasi Setoran",
    desc: "Pantau setoran terbaru dan konfirmasi hasil penimbangan nasabah",
  },
  {
    href: "/petugas/setoran",
    title: "Catat Setoran Sampah",
    desc: "Input penimbangan sampah nasabah secara langsung di loket piket",
  },
  {
    href: "/petugas/aktivasi",
    title: "Aktivasi Akun Nasabah",
    desc: "Konfirmasi pendaftar nasabah baru yang menunggu verifikasi akun",
  },
] as const;

export default function AkunPetugasPage() {
  const router = useRouter();
  const rev = useBssRevision();
  const mounted = rev > 0;
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const eksekusiKeluar = async () => {
    setKonfirmasiKeluar(false);
    if (hasSupabaseEnv()) {
      await keluarSupabase();
    } else {
      keluar();
    }
    router.replace("/portal-bss");
  };

  if (!mounted) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  return (
    <div className="dsh__page">
      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Petugas Piket</span>
          <span className="dsh__dot" aria-hidden="true">·</span>
          <span className="dsh__meta">Profil &amp; Pengaturan Sesi</span>
        </div>
        <h1 className="dsh__h1">Akun Petugas</h1>
        <p className="dsh__sub">
          Identitas petugas piket, pintasan modul penimbangan, serta pengelolaan sesi login.
        </p>
      </header>

      <section className="dsh__wallet" aria-label="Profil Petugas">
        <div className="dsh__wallethead">
          <div className="dsh__walletid">
            <strong>{sesi?.nama || "Petugas Piket BSS"}</strong>
            {sesi?.email ? (
              <>
                <span>·</span>
                <span>{sesi.email}</span>
              </>
            ) : null}
          </div>
          <span className="dsh__chip dsh__chip--green">Petugas Aktif</span>
        </div>

        <div className="dsh__walletstrip">
          <div className="dsh__walletstat">
            <span>Peran Sistem</span>
            <strong>Petugas Lapangan</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Jabatan</span>
            <strong>{sesi?.jabatan || "Petugas Penimbangan & Verifikasi"}</strong>
          </div>
          {sesi?.nomor ? (
            <div className="dsh__walletstat">
              <span>Kode Petugas</span>
              <strong>{sesi.nomor}</strong>
            </div>
          ) : null}
        </div>
      </section>

      <section className="dsh__card" aria-label="Pintasan Tugas Piket">
        <div className="dsh__cardhead">
          <h2 className="dsh__h2">Akses Cepat Tugas Piket</h2>
        </div>

        <div className="dsh__menulist">
          {MENU_PETUGAS.map((item) => (
            <Link key={item.href} href={item.href} className="dsh__menurow">
              <div className="dsh__menurowmain">
                <strong>{item.title}</strong>
                <span>{item.desc}</span>
              </div>
              <svg viewBox="0 0 16 16" width={16} height={16} fill="none" aria-hidden="true">
                <path
                  d="M6 3.5 10.5 8 6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          ))}
        </div>
      </section>

      <section className="dsh__card" aria-label="Sesi Akun">
        <div className="dsh__cardhead">
          <div>
            <h2 className="dsh__h2">Sesi Akun</h2>
            <p className="dsh__carddesc">
              Keluar dari akun petugas apabila perangkat akan digunakan bergantian.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="dsh__logoutbtn"
          style={{ marginTop: 0 }}
          onClick={() => setKonfirmasiKeluar(true)}
        >
          Keluar dari Akun
        </button>
      </section>

      <ConfirmDialog
        open={konfirmasiKeluar}
        title="Keluar dari Akun?"
        message="Sesi petugas di perangkat ini akan dihapus. Lanjutkan keluar?"
        confirmLabel="Keluar"
        onConfirm={eksekusiKeluar}
        onCancel={() => setKonfirmasiKeluar(false)}
      />
    </div>
  );
}
