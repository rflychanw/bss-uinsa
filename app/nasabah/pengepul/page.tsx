"use client";

import { useEffect, useState } from "react";
import {
  getBatchesPengepul,
  kg,
  type BatchPenjualanPengepul,
} from "../../../lib/bss";
import { sesiSekarang, type Sesi } from "../../../lib/auth";
import { subscribeBssDataUpdated } from "../../../lib/supabase/store";

export default function PengepulNasabah() {
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [batches, setBatches] = useState<BatchPenjualanPengepul[]>(() =>
    getBatchesPengepul()
  );

  useEffect(() => {
    const segarkan = () => {
      setSesi(sesiSekarang());
      setBatches(getBatchesPengepul());
    };
    segarkan();
    return subscribeBssDataUpdated(segarkan);
  }, []);

  return (
    <div className="dsh__page">
      <header className="dsh__head">
        <h1 className="dsh__h1">Alur Penjualan Pengepul</h1>
        <p className="dsh__sub">
          Pantau empat tahap penjualan sampah ke mitra pengepul sampai hasilnya disalurkan ke tabunganmu.
        </p>
      </header>

      <section className="dsh__card" aria-label="Visualisasi 4 Tahapan">
        <h2 className="dsh__h2">Tahapan Alur Penyaluran</h2>
        <div className="dsh__pipeline">
          <div className="dsh__pipelinestep">
            <span className="dsh__stepbadge">1</span>
            <strong>Sampah Terkumpul</strong>
          </div>
          <span className="dsh__pipelinearrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </span>
          <div className="dsh__pipelinestep">
            <span className="dsh__stepbadge">2</span>
            <strong>Dijual ke Pengepul</strong>
          </div>
          <span className="dsh__pipelinearrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </span>
          <div className="dsh__pipelinestep">
            <span className="dsh__stepbadge">3</span>
            <strong>Uang Diterima</strong>
          </div>
          <span className="dsh__pipelinearrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </span>
          <div className="dsh__pipelinestep dsh__pipelinestep--active">
            <span className="dsh__stepbadge">4</span>
            <strong>Disalurkan ke Nasabah</strong>
          </div>
        </div>
      </section>

      <section className="dsh__card" aria-label="Daftar Batch Penjualan">
        <h2 className="dsh__h2">Status Batch Penjualan</h2>
        <div className="dsh__rows">
          {batches.map((b) => (
            <div key={b.id} className="dsh__row">
              <div className="dsh__rowmain">
                <strong>{b.nomorBatch}</strong>
                <span className="dsh__meta">{b.namaPengepul} · {kg(b.totalBeratKg)}</span>
              </div>
              <div className="dsh__rowval">
                <span className={`dsh__chip ${b.tahap === "disalurkan_ke_nasabah" ? "dsh__chip--green" : "dsh__chip--amber"}`}>
                  {b.tahap === "disalurkan_ke_nasabah" ? "Disalurkan" : "Dalam Proses"}
                </span>
              </div>
            </div>
          ))}
        </div>
        <p className="dsh__subtext" style={{ marginTop: "16px" }}>
          *Data batch menunjukkan riwayat penjualan sampah kepada mitra pengepul terdaftar.
        </p>
      </section>
    </div>
  );
}
