"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "../../../components/app/UiFeedback";
import { keluar, sesiSekarang } from "../../../lib/auth";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import { useBssRevision } from "../../../lib/supabase/store";
import { keluarSupabase } from "../../../lib/supabase/sync";

const MENU_BENDAHARA = [
  {
    href: "/bendahara/pengepul",
    title: "Penyaluran ke Pengepul",
    desc: "Kelola batch penjualan, penerimaan uang pengepul, dan pembagian hak nasabah",
  },
  {
    href: "/bendahara/pricelist",
    title: "Daftar Harga Sampah",
    desc: "Pantau katalog jenis sampah, kategori, dan harga satuan atau per kilogram",
  },
  {
    href: "/bendahara/rekap",
    title: "Rekap Keuangan & Kas",
    desc: "Laporan pemasukan penjualan pengepul, penarikan nasabah, dan mutasi kas",
  },
  {
    href: "/bendahara/tarik",
    title: "Verifikasi Penarikan Saldo",
    desc: "Proses pengajuan pencairan tunai maupun non-tunai dari nasabah",
  },
] as const;

export default function LainnyaBendaharaPage() {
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
          <span className="dsh__tagbadge">Bendahara Keuangan</span>
          <span className="dsh__dot" aria-hidden="true">·</span>
          <span className="dsh__meta">Menu Lanjutan &amp; Sesi</span>
        </div>
        <h1 className="dsh__h1">Menu Bendahara</h1>
        <p className="dsh__sub">
          Akses modul pengepul, daftar harga, rekap keuangan, dan pengaturan sesi akun Anda.
        </p>
      </header>

      <section className="dsh__wallet" aria-label="Profil Bendahara">
        <div className="dsh__wallethead">
          <div className="dsh__walletid">
            <strong>{sesi?.nama || "Bendahara BSS"}</strong>
            {sesi?.email ? (
              <>
                <span>·</span>
                <span>{sesi.email}</span>
              </>
            ) : null}
          </div>
          <span className="dsh__chip dsh__chip--green">Aktif</span>
        </div>

        <div className="dsh__walletstrip">
          <div className="dsh__walletstat">
            <span>Peran Sistem</span>
            <strong>Bendahara Keuangan</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Jabatan</span>
            <strong>{sesi?.jabatan || "Pengelola Keuangan & Kas"}</strong>
          </div>
          {sesi?.nomor ? (
            <div className="dsh__walletstat">
              <span>Kode Pengelola</span>
              <strong>{sesi.nomor}</strong>
            </div>
          ) : null}
        </div>
      </section>

      <section className="dsh__card" aria-label="Modul Operasional dan Laporan">
        <div className="dsh__cardhead">
          <h2 className="dsh__h2">Operasional &amp; Laporan</h2>
        </div>

        <div className="dsh__menulist">
          {MENU_BENDAHARA.map((item) => (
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
              Akhiri sesi pengelola apabila selesai bertugas di perangkat ini.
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
        message="Sesi bendahara di perangkat ini akan dihapus. Lanjutkan keluar?"
        confirmLabel="Keluar"
        onConfirm={eksekusiKeluar}
        onCancel={() => setKonfirmasiKeluar(false)}
      />
    </div>
  );
}
