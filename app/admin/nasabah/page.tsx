"use client";

import { useEffect, useState } from "react";
import { hitungStatistikMonitoring } from "../../../lib/bss";
import ManajemenAkunCrud from "../../../components/app/ManajemenAkunCrud";
import { subscribeBssDataUpdated } from "../../../lib/supabase/store";

export default function NasabahAdmin() {
  const [statistik, setStatistik] = useState(() => hitungStatistikMonitoring());

  const muatData = () => {
    setStatistik(hitungStatistikMonitoring());
  };

  useEffect(() => {
    muatData();
    return subscribeBssDataUpdated(muatData);
  }, []);

  return (
    <div className="dsh__page">
      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Pengelola Akun</span>
          <span className="dsh__dot" aria-hidden="true">
            ·
          </span>
          <span className="dsh__meta">Bank Sampah Syariah UINSA</span>
        </div>
        <h1 className="dsh__h1">Data &amp; Kelola Akun Pengguna</h1>
        <p className="dsh__sub">
          Kelola pembuatan dan pembaruan akun Petugas (<code>nama@petugas.com</code>), Bendahara (<code>nama@bendahara.com</code>), serta daftar rekening Nasabah.
        </p>
      </header>

      {/* Ringkasan Statistik Staf & Keaktifan Nasabah */}
      <div className="dsh__statsgrid">
        <div className="dsh__statcard dsh__statcard--primary">
          <p className="dsh__statlabel">Jumlah Staf (Petugas &amp; Bendahara)</p>
          <p className="dsh__big dsh__big--green">{statistik.jumlahStaff} Staf</p>
          <p className="dsh__statsmall">
            <strong>{statistik.jumlahPetugas} Petugas</strong> &amp;{" "}
            <strong>{statistik.jumlahBendahara} Bendahara</strong>
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--primary">
          <span className="dsh__statbadge dsh__statbadge--ok">
            Setor ≤ 1 Bulan
          </span>
          <p className="dsh__statlabel">Nasabah Aktif</p>
          <p className="dsh__big dsh__big--green">{statistik.nasabahAktif} Nasabah</p>
          <p className="dsh__statsmall">
            Menyetor sampah dalam ≤ 1 bulan terakhir
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--accent">
          <span className="dsh__statbadge">Pasif &gt; 1 Bulan</span>
          <p className="dsh__statlabel">Nasabah Tidak Aktif</p>
          <p className="dsh__big dsh__big--amber">
            {statistik.nasabahTidakAktif} Nasabah
          </p>
          <p className="dsh__statsmall">
            Aktif kembali jika menyetor sampah
          </p>
        </div>

        <div className="dsh__statcard">
          <p className="dsh__statlabel">Total Akun Terkelola</p>
          <p className="dsh__big">
            {statistik.totalNasabah + statistik.jumlahStaff} Akun
          </p>
          <p className="dsh__statsmall">
            {statistik.totalNasabah} Nasabah · {statistik.jumlahStaff} Staf
          </p>
        </div>
      </div>

      {/* Pendaftaran akun staf & tabel pengguna */}
      <ManajemenAkunCrud onDataChange={muatData} />
    </div>
  );
}
