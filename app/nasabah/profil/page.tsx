"use client";

import Link from "next/link";
import { useMemo } from "react";
import { sesiSekarang } from "../../../lib/auth";
import {
  getDaftarNasabahMaster,
  hitungRingkasanSaldoNasabah,
  kg,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  NASABAH_DEMO,
  rp,
} from "../../../lib/bss";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import LembarBukuTabungan from "../../../components/app/LembarBukuTabungan";
import { useBssRevision } from "../../../lib/supabase/store";

export default function ProfilNasabah() {
  const rev = useBssRevision();
  const mounted = rev > 0;
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);
  const nasabahList = useMemo(
    () => (rev === 0 ? [] : getDaftarNasabahMaster()),
    [rev]
  );

  const nomor = useMemo(() => {
    if (!mounted) return "";
    if (sesi && sesi.role === "nasabah") return sesi.nomor;
    return !hasSupabaseEnv() ? NASABAH_DEMO.nomor : "";
  }, [mounted, sesi]);

  const master = nasabahList.find((n) => n.nomor === nomor) || nasabahList[0];

  const nama =
    sesi && sesi.role === "nasabah"
      ? sesi.nama
      : !hasSupabaseEnv()
      ? NASABAH_DEMO.nama
      : "";
  const email =
    sesi && sesi.role === "nasabah"
      ? sesi.email
      : !hasSupabaseEnv()
      ? NASABAH_DEMO.email
      : "";
  const tanggalDaftar =
    sesi && sesi.role === "nasabah"
      ? sesi.tanggalDaftar || ""
      : !hasSupabaseEnv()
      ? NASABAH_DEMO.terdaftarSejak
      : "";
  const prodiFakultas =
    sesi?.fakultas
      ? sesi.kategori === "umum"
        ? "Masyarakat Umum"
        : `${sesi.fakultas}${sesi.prodi ? ` (${sesi.prodi})` : ""}`
      : master?.fakultas || NASABAH_DEMO.prodiFakultas;

  if (!mounted || !nomor) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  const ringkasan = hitungRingkasanSaldoNasabah(nomor);

  return (
    <div className="dsh__page">
      {/* HEADER HALAMAN BUKU TABUNGAN */}
      <header className="dsh__head dsh__head--split no-print">
        <div>
          <h1 className="dsh__h1">Buku Tabungan Nasabah</h1>
          <p className="dsh__sub">
            Lembar Catatan Tabungan Wadiah Bank Sampah Syariah UIN Sunan Ampel Surabaya.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Link href="/nasabah/akun" className="dsh__btnoutline">
            Pengaturan Akun
          </Link>
          <button
            type="button"
            className="dsh__btnoutline"
            onClick={() => window.print()}
          >
            Cetak Buku
          </button>
          <Link href="/nasabah/riwayat?tab=penarikan" className="dsh__btn">
            Tarik Saldo
          </Link>
        </div>
      </header>

      {/* STRIP RINGKASAN SALDO & AKUN */}
      <section className="dsh__wallet no-print" aria-label="Rekening Tabungan Wadiah">
        <div className="dsh__wallethead">
          <div className="dsh__walletid">
            <span>Buku Tabungan Wadiah</span>
            <span>·</span>
            <strong>{nomor}</strong>
            <span>·</span>
            <span>{nama}</span>
          </div>
          <span className="dsh__chip dsh__chip--green">Aktif &amp; Terverifikasi</span>
        </div>

        <div className="dsh__walletmain">
          <div>
            <div className="dsh__walletlabel">Saldo Aktif Tercatat di Buku</div>
            <div className="dsh__walletamount">{rp(ringkasan.saldoTersedia)}</div>
            <div className="dsh__walletmeta">
              <span>{nama}</span>
              <span>·</span>
              <span>Nasabah Umum</span>
              <span>·</span>
              <span>
                Min. Tarik Tunai {rp(MINIMAL_PENARIKAN_RP)} · Bank/E-Wallet{" "}
                {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}
              </span>
            </div>
          </div>

          <div className="dsh__walletactions">
            <Link
              href="/nasabah/riwayat?tab=penarikan"
              className="dsh__walletbtn dsh__walletbtn--primary"
            >
              Cairkan Saldo
            </Link>
            <Link
              href="/nasabah/riwayat"
              className="dsh__walletbtn dsh__walletbtn--ghost"
            >
              Lihat Riwayat Lengkap
            </Link>
          </div>
        </div>

        <div className="dsh__walletstrip">
          <div className="dsh__walletstat">
            <span>Total Kredit (Setor Valid)</span>
            <strong>
              {rp(ringkasan.totalSaldoTerverifikasi)} ({kg(ringkasan.totalBeratTerverifikasiKg)})
            </strong>
          </div>
          <div className="dsh__walletstat">
            <span>Total Debet (Ditarik)</span>
            <strong>{rp(ringkasan.totalDitarikSelesai)}</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Menunggu Verifikasi Meja</span>
            <strong>{rp(ringkasan.totalMenungguVerifikasiRp)}</strong>
          </div>
        </div>
      </section>

      {/* Lembar Tabungan Nasabah */}
      <section aria-label="Lembar Tabungan Nasabah">
        <LembarBukuTabungan
          nomorNasabahProp={nomor}
          namaNasabahProp={nama}
          prodiFakultasProp={prodiFakultas}
          showToolbar={true}
        />
      </section>

      {/* INFORMASI REKENING / IDENTITAS */}
      <section className="dsh__card no-print" aria-label="Identitas Rekening" style={{ marginTop: "12px" }}>
        <div className="dsh__cardhead">
          <div>
            <h2 className="dsh__h2">Identitas Pemilik Buku Tabungan</h2>
            <p className="dsh__carddesc" style={{ margin: "2px 0 0" }}>
              Data pendaftaran civitas akademika pemegang rekening tabungan syariah.
            </p>
          </div>
          <span className="dsh__meta">
            Terdaftar Sejak {tanggalDaftar || "-"}
          </span>
        </div>

        <dl className="dsh__ledger">
          <div className="dsh__ledgeritem">
            <dt>Nomor Buku / Rekening</dt>
            <dd>{nomor}</dd>
          </div>
          <div className="dsh__ledgeritem">
            <dt>Nama Lengkap Nasabah</dt>
            <dd>{nama}</dd>
          </div>
          <div className="dsh__ledgeritem">
            <dt>Email Nasabah</dt>
            <dd>{email}</dd>
          </div>
          <div className="dsh__ledgeritem">
            <dt>Kategori</dt>
            <dd>Nasabah Umum</dd>
          </div>
          <div className="dsh__ledgeritem">
            <dt>Skema Akad</dt>
            <dd>Wadiah Yad Dhamanah (Titipan Bergaransi Amanah)</dd>
          </div>
          <div className="dsh__ledgeritem">
            <dt>Ketentuan Pencairan</dt>
            <dd>
              Tunai bebas admin (min. {rp(MINIMAL_PENARIKAN_RP)}) · Bank &amp; E-Wallet
              min. {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)} (biaya &amp; pajak admin)
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
