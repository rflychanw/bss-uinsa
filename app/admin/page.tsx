"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sesiSekarang, type Sesi } from "../../lib/auth";
import {
  admin,
  getBatchesPengepul,
  getDaftarSetoran,
  hitungRingkasanSaldoSemuaNasabah,
  hitungStatistikMonitoring,
  kg,
  rp,
  type BatchPenjualanPengepul,
  type SetoranNasabah,
} from "../../lib/bss";
import { hasSupabaseEnv } from "../../lib/supabase/client";
import { subscribeBssDataUpdated } from "../../lib/supabase/store";

export default function AdminMonitoringPage() {
  const [, setSesi] = useState<Sesi | null>(null);
  const [riwayat, setRiwayat] = useState<SetoranNasabah[]>(() =>
    getDaftarSetoran()
  );
  const [batches, setBatches] = useState<BatchPenjualanPengepul[]>(() =>
    getBatchesPengepul()
  );
  const [statistik, setStatistik] = useState(() => hitungStatistikMonitoring());

  const muatUlangData = () => {
    setSesi(sesiSekarang());
    setRiwayat(getDaftarSetoran());
    setBatches(getBatchesPengepul());
    setStatistik(hitungStatistikMonitoring());
  };

  useEffect(() => {
    muatUlangData();
    return subscribeBssDataUpdated(muatUlangData);
  }, []);

  // Data perhitungan untuk gudang & kas operasional
  const totalGudang = riwayat
    .filter((s) => s.status === "belum_terjual")
    .reduce((s, r) => s + r.beratKg, 0);

  const estimasiGudangRp = riwayat
    .filter((s) => s.status === "belum_terjual")
    .reduce((s, r) => s + r.estimasiNilai, 0);

  const kasOperasionalBss = batches.reduce(
    (sum, b) => sum + (b.selisihKasBss ?? 0),
    0
  );

  const saldoSemua = hitungRingkasanSaldoSemuaNasabah();
  const kewajibanWadiah = hasSupabaseEnv()
    ? statistik.nasabahList.reduce(
        (acc, n) => acc + (saldoSemua.get(n.nomor)?.saldoTersedia ?? 0),
        0
      )
    : admin.saldoTerutang;

  const totalBeratTerkelola = hasSupabaseEnv()
    ? riwayat.reduce((acc, s) => acc + s.beratKg, 0)
    : admin.beratBulan;

  return (
    <div className="dsh__page">
      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Pengelola Sistem BSS</span>
          <span className="dsh__dot" aria-hidden="true">
            ·
          </span>
          <span className="dsh__meta">
            Staf &amp; Keaktifan Nasabah
          </span>
        </div>
        <h1 className="dsh__h1">Ringkasan Operasional BSS UINSA</h1>
        <p className="dsh__sub">
          Pantau jumlah staf, keaktifan penyetor, saldo wadiah, dan stok sampah di gudang.
        </p>
      </header>

      {/* Ringkasan Operasional */}
      <div className="dsh__statsgrid">
        <div className="dsh__statcard dsh__statcard--primary">
          <p className="dsh__statlabel">Kewajiban Tabungan Nasabah</p>
          <p className="dsh__big dsh__big--green">{rp(kewajibanWadiah)}</p>
          <p className="dsh__statsmall">
            Saldo akad wadiah seluruh nasabah ({statistik.totalNasabah} terdaftar)
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--primary">
          <p className="dsh__statlabel">Keaktifan Penyetor</p>
          <p className="dsh__big dsh__big--green">
            {statistik.nasabahAktif} Aktif
          </p>
          <p className="dsh__statsmall">
            {statistik.nasabahTidakAktif} pasif &gt; 1 bulan · {statistik.jumlahStaff} staf ({statistik.jumlahPetugas} petugas, {statistik.jumlahBendahara} bendahara)
          </p>
        </div>

        <div className="dsh__statcard">
          <p className="dsh__statlabel">Stok Gudang Belum Terjual</p>
          <p className="dsh__big">{kg(totalGudang)}</p>
          <p className="dsh__statsmall">
            Nilai acuan {rp(estimasiGudangRp)} · Terkelola {kg(totalBeratTerkelola)}
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--accent">
          <p className="dsh__statlabel">Kas Operasional BSS</p>
          <p className="dsh__big dsh__big--amber">{rp(kasOperasionalBss)}</p>
          <p className="dsh__statsmall">Selisih penjualan pengepul · {statistik.jumlahAdmin} admin</p>
        </div>
      </div>

      {/* Menu Cepat & Batch Terakhir */}
      <div className="dsh__grid2">
        <section className="dsh__card" aria-label="Alur Pengepul Terakhir">
          <div className="dsh__cardhead">
            <div>
              <h2 className="dsh__h2">Penjualan ke Pengepul Terakhir</h2>
              <p className="dsh__carddesc">
                Bagi hasil wadiah dan kas operasional BSS per batch.
              </p>
            </div>
            <Link className="dsh__link" href="/admin/pengepul">
              Buka Alur
            </Link>
          </div>
          <div className="dsh__list">
            {batches.map((b) => (
              <div key={b.id} className="dsh__item">
                <div>
                  <strong>{b.id}</strong> · {b.tanggalJual}
                  <span className="dsh__subtext">
                    {b.namaPengepul} · {kg(b.totalBeratKg)} · Diterima{" "}
                    {rp(b.uangDiterima ?? 0)}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="dsh__chip dsh__chip--green">
                    Nasabah: +{rp(b.totalDisalurkan ?? 0)}
                  </span>
                  <span className="dsh__subtext">
                    Kas: +{rp(b.selisihKasBss ?? 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="dsh__card" aria-label="Menu Pintas Pengelola">
          <div className="dsh__cardhead">
            <div>
              <h2 className="dsh__h2">Kelola Layanan</h2>
              <p className="dsh__carddesc">
                Masuk ke halaman akun staf, harga sampah, pengepul, dan laporan kas.
              </p>
            </div>
          </div>
          <div className="dsh__quicklinks">
            <Link className="dsh__quickcard" href="/admin/nasabah">
              <strong>Data &amp; Akun Pengguna</strong>
              <span>
                Kelola akun Nasabah, Petugas (@petugas.com), Bendahara (@bendahara.com), dan Admin.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/admin/pricelist">
              <strong>Daftar Harga Sampah</strong>
              <span>
                Atur harga acuan per kg sampah terpilah (Kertas, Plastik, Logam, Kaca).
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/admin/pengepul">
              <strong>Penjualan ke Pengepul</strong>
              <span>
                Catat penjualan pengepul dan pembagian hasil nasabah.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/admin/rekap">
              <strong>Rekap &amp; Laporan Keuangan</strong>
              <span>
                Unduh rekapitulasi berkala untuk fakultas dan arsip kas.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/admin/aktivasi">
              <strong>Aktivasi Akun Nasabah</strong>
              <span>
                Periksa bukti pembayaran dan aktifkan pendaftar baru.
              </span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
