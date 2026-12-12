"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sesiSekarang, type Sesi } from "../../lib/auth";
import {
  admin,
  formatMetodePenarikan,
  getBatchesPengepul,
  getDaftarPenarikan,
  getDaftarSetoran,
  hitungRingkasanSaldoSemuaNasabah,
  hitungStatistikMonitoring,
  kg,
  rp,
  type BatchPenjualanPengepul,
  type PenarikanUang,
  type SetoranNasabah,
} from "../../lib/bss";
import { hasSupabaseEnv } from "../../lib/supabase/client";
import { subscribeBssDataUpdated } from "../../lib/supabase/store";

export default function BendaharaDashboardPage() {
  const [, setSesi] = useState<Sesi | null>(null);
  const [riwayat, setRiwayat] = useState<SetoranNasabah[]>([]);
  const [penarikan, setPenarikan] = useState<PenarikanUang[]>([]);
  const [batches, setBatches] = useState<BatchPenjualanPengepul[]>([]);
  const [statistik, setStatistik] = useState<
    ReturnType<typeof hitungStatistikMonitoring> | null
  >(null);

  const muatUlang = () => {
    setSesi(sesiSekarang());
    setRiwayat(getDaftarSetoran());
    setPenarikan(getDaftarPenarikan());
    setBatches(getBatchesPengepul());
    setStatistik(hitungStatistikMonitoring());
  };

  useEffect(() => {
    muatUlang();
    return subscribeBssDataUpdated(muatUlang);
  }, []);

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
    ? (statistik?.nasabahList || []).reduce(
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
          <span className="dsh__tagbadge">Bendahara Keuangan BSS</span>
          <span className="dsh__dot" aria-hidden="true">
            •
          </span>
          <span className="dsh__meta">Keuangan, Wadiah &amp; Alur Pengepul</span>
        </div>
        <h1 className="dsh__h1">Ringkasan Keuangan Bendahara</h1>
        <p className="dsh__sub">
          Pantau saldo tabungan nasabah, stok gudang belum terjual, penjualan ke pengepul, dan kas operasional syariah.
        </p>
      </header>

      {/* Ringkasan Keuangan & Gudang */}
      <div className="dsh__statsgrid">
        <div className="dsh__statcard dsh__statcard--primary">
          <p className="dsh__statlabel">Kewajiban Tabungan Nasabah</p>
          <p className="dsh__big dsh__big--green">{rp(kewajibanWadiah)}</p>
          <p className="dsh__statsmall">
            Saldo akad wadiah milik {statistik?.totalNasabah ?? 0} nasabah terdaftar
          </p>
        </div>

        <div className="dsh__statcard">
          <p className="dsh__statlabel">Stok Gudang Belum Terjual</p>
          <p className="dsh__big">{kg(totalGudang)}</p>
          <p className="dsh__statsmall">
            Nilai acuan {rp(estimasiGudangRp)}
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--accent">
          <p className="dsh__statlabel">Kas Operasional BSS</p>
          <p className="dsh__big dsh__big--amber">{rp(kasOperasionalBss)}</p>
          <p className="dsh__statsmall">Selisih penjualan pengepul</p>
        </div>

        <div className="dsh__statcard">
          <p className="dsh__statlabel">Total Sampah Terkelola</p>
          <p className="dsh__big">{kg(totalBeratTerkelola)}</p>
          <p className="dsh__statsmall">Terhimpun di BSS FEBI</p>
        </div>
      </div>

      {/* Penjualan Pengepul & Pintasan */}
      <div className="dsh__grid2">
        <section className="dsh__card" aria-label="Alur Pengepul Terakhir">
          <div className="dsh__cardhead">
            <div>
              <h2 className="dsh__h2">Penjualan ke Pengepul Terakhir</h2>
              <p className="dsh__carddesc">
                Bagi hasil wadiah dan kas operasional BSS per batch.
              </p>
            </div>
            <Link className="dsh__link" href="/bendahara/pengepul">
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

        <section className="dsh__card" aria-label="Menu Pintas Bendahara">
          <div className="dsh__cardhead">
            <div>
              <h2 className="dsh__h2">Pintasan Layanan Kas</h2>
              <p className="dsh__carddesc">
                Akses halaman penjualan pengepul, rekap, tarik tunai, dan daftar harga.
              </p>
            </div>
          </div>
          <div className="dsh__quicklinks">
            <Link className="dsh__quickcard" href="/bendahara/pengepul">
              <strong>Penjualan ke Pengepul</strong>
              <span>
                Catat penerimaan dana pengepul dan salurkan hak nasabah.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/bendahara/rekap">
              <strong>Rekap &amp; Ekspor Laporan</strong>
              <span>
                Unduh rekapitulasi bulanan, triwulan, dan buku kas syariah.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/bendahara/tarik">
              <strong>Riwayat Tarik Tunai</strong>
              <span>
                Pencairan saldo tabungan nasabah di meja layanan bendahara.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/bendahara/nasabah">
              <strong>Tabungan &amp; Saldo Nasabah</strong>
              <span>
                Lihat daftar buku tabungan dan saldo aktif warga kampus.
              </span>
            </Link>
            <Link className="dsh__quickcard" href="/bendahara/pricelist">
              <strong>Daftar Harga Sampah</strong>
              <span>
                Atur acuan harga beli dan jual sampah terpilah.
              </span>
            </Link>
          </div>
        </section>
      </div>

      {/* Rangkuman Tarik Tunai Terakhir */}
      <section className="dsh__card" style={{ marginTop: "24px" }} aria-label="Penarikan Terakhir">
        <div className="dsh__cardhead">
          <div>
            <h2 className="dsh__h2">Riwayat Pencairan &amp; Tarik Tunai Terakhir</h2>
            <p className="dsh__carddesc">
              Daftar transaksi penarikan saldo wadiah yang telah dilayani di loket bendahara.
            </p>
          </div>
          <Link className="dsh__link" href="/bendahara/tarik">
            Kelola Tarik Tunai
          </Link>
        </div>
        <div className="dsh__tablewrap">
          <table className="dsh__table">
            <thead>
              <tr>
                <th scope="col">ID &amp; Tanggal</th>
                <th scope="col">Nasabah</th>
                <th scope="col">Nominal</th>
                <th scope="col">Metode</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {penarikan.slice(0, 5).map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.id}</strong>
                    <span className="dsh__subtext">{p.tanggal}</span>
                  </td>
                  <td>
                    <strong>{p.namaNasabah}</strong>
                    <span className="dsh__subtext">{p.nomorNasabah}</span>
                  </td>
                  <td>
                    <strong style={{ color: "#b91c1c" }}>-{rp(p.nominal)}</strong>
                  </td>
                  <td>
                    <span className="dsh__chip">{formatMetodePenarikan(p.metode)}</span>
                  </td>
                  <td>
                    <span
                      className={`dsh__chip ${
                        p.status === "selesai" ? "dsh__chip--green" : "dsh__chip--amber"
                      }`}
                    >
                      {p.status === "selesai" ? "Selesai Dicairkan" : "Menunggu"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

