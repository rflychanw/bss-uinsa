"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import {
  formatMetodePenarikan,
  getDaftarNasabahMaster,
  getDaftarPenarikan,
  hitungRingkasanSaldoNasabah,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  minimalPenarikanUntukMetode,
  rp,
  tambahPenarikan,
  validasiPenarikanTunai,
  type MetodePenarikan,
  type PenarikanUang,
} from "../../../lib/bss";
import { beranda, sesiSekarang, type Sesi } from "../../../lib/auth";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import { subscribeBssDataUpdated } from "../../../lib/supabase/store";
import {
  sinkronkanDataSupabase,
  tambahPenarikanSupabase,
  validasiPenarikanSupabase,
} from "../../../lib/supabase/sync";
import { ScreenAlert, useNotifikasi } from "../../../components/app/UiFeedback";

export default function TarikTunaiAdminPage() {
  const router = useRouter();
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [siap, setSiap] = useState<boolean>(false);
  const [daftar, setDaftar] = useState<PenarikanUang[]>([]);
  const [daftarNasabah, setDaftarNasabah] = useState(() =>
    getDaftarNasabahMaster()
  );
  const [cari, setCari] = useState<string>("");
  const [nasabahNomor, setNasabahNomor] = useState<string>(
    () => getDaftarNasabahMaster()[0]?.nomor || ""
  );
  const [nominal, setNominal] = useState<number>(10000);
  const [metode, setMetode] = useState<MetodePenarikan>("tunai");
  const [tujuan, setTujuan] = useState<string>("Tunai di Loket Bendahara");
  const [catatan, setCatatan] = useState<string>(
    "Pencairan saldo tabungan di loket petugas"
  );
  const [notif, setNotif] = useState<string>("");
  const { notif: errorNotif, tampilkanNotif, tutupNotif } = useNotifikasi();
  const [tampilSemua, setTampilSemua] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<"semua" | "menunggu" | "selesai">("semua");

  const idSelectNasabah = useId();
  const idNominal = useId();
  const idMetode = useId();
  const idTujuan = useId();
  const idCatatan = useId();

  const minNominal = minimalPenarikanUntukMetode(metode);

  /* Halaman kas & penarikan saldo dibuka untuk Bendahara & Admin. */
  useEffect(() => {
    let aktif = true;
    const segarkan = () => {
      const s = sesiSekarang();
      if (!s) return;
      setSesi(s);
      setDaftar(getDaftarPenarikan());
      const master = getDaftarNasabahMaster();
      setDaftarNasabah(master);
      setNasabahNomor((prev) =>
        master.some((n) => n.nomor === prev) ? prev : master[0]?.nomor || ""
      );
    };

    const init = async () => {
      const s = hasSupabaseEnv()
        ? await sinkronkanDataSupabase()
        : sesiSekarang();
      if (!aktif) return;
      if (!s || (s.role !== "bendahara" && s.role !== "admin")) {
        router.replace(s ? beranda(s.role) : "/portal-bss");
        return;
      }
      segarkan();
      setSiap(true);
    };

    init();
    const unsub = subscribeBssDataUpdated(segarkan);
    return () => {
      aktif = false;
      unsub();
    };
  }, [router]);

  const nasabahTerpilih =
    daftarNasabah.find((n) => n.nomor === nasabahNomor) || daftarNasabah[0];

  const ringkasanNasabahTerpilih = useMemo(() => {
    return nasabahNomor
      ? hitungRingkasanSaldoNasabah(nasabahNomor)
      : { saldoTersedia: 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nasabahNomor, daftar, daftarNasabah]);

  const totalDitarikSelesai = useMemo(() => {
    return daftar
      .filter((d) => d.status === "selesai")
      .reduce((acc, curr) => acc + curr.nominal, 0);
  }, [daftar]);

  const totalMenungguValidasi = useMemo(() => {
    return daftar.filter((d) => d.status === "menunggu");
  }, [daftar]);

  const totalTunai = useMemo(() => {
    return daftar
      .filter((d) => d.metode === "tunai" && d.status === "selesai")
      .reduce((acc, curr) => acc + curr.nominal, 0);
  }, [daftar]);

  const totalNonTunai = useMemo(() => {
    return daftar
      .filter(
        (d) =>
          d.metode !== "tunai" &&
          d.metode !== "donasi" &&
          d.status === "selesai"
      )
      .reduce((acc, curr) => acc + curr.nominal, 0);
  }, [daftar]);

  const filtered = useMemo(() => {
    let list = daftar;
    if (filterStatus !== "semua") {
      list = list.filter((d) => d.status === filterStatus);
    }
    if (!cari.trim()) return list;
    const q = cari.toLowerCase();
    return list.filter(
      (d) =>
        d.id.toLowerCase().includes(q) ||
        d.namaNasabah.toLowerCase().includes(q) ||
        d.nomorNasabah.toLowerCase().includes(q) ||
        d.metode.toLowerCase().includes(q) ||
        (d.tujuan && d.tujuan.toLowerCase().includes(q)) ||
        (d.catatan && d.catatan.toLowerCase().includes(q))
    );
  }, [daftar, cari, filterStatus]);

  const handleValidasi = async (item: PenarikanUang) => {
    if (hasSupabaseEnv()) {
      const res = await validasiPenarikanSupabase(item.id);
      if (!res.ok) {
        tampilkanNotif(res.pesan, "error");
        return;
      }
      setDaftar(getDaftarPenarikan());
    } else {
      const namaBendahara = sesi?.nama || "Siti Nurhaliza (Bendahara)";
      const updated = validasiPenarikanTunai(item.id, namaBendahara);
      setDaftar(updated);
    }
    setNotif(
      `Penarikan ${item.id} sebesar ${rp(item.nominal)} (${formatMetodePenarikan(item.metode)}) untuk ${item.namaNasabah} (${item.nomorNasabah}) berhasil DIVALIDASI oleh Bendahara.`
    );
    setTimeout(() => setNotif(""), 6000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nasabahTerpilih) {
      tampilkanNotif("Belum ada nasabah yang dipilih.", "error");
      return;
    }
    if (nominal < minNominal) {
      tampilkanNotif(
        metode === "tunai"
          ? `Minimal penarikan tunai adalah ${rp(minNominal)}.`
          : `Minimal penarikan melalui ${metode === "ewallet" ? "E-Wallet" : "Transfer Bank"} adalah ${rp(minNominal)} karena ada biaya & pajak admin.`,
        "error"
      );
      return;
    }
    if (nominal > ringkasanNasabahTerpilih.saldoTersedia) {
      tampilkanNotif(
        `Nominal melebihi saldo aktif nasabah (${rp(
          ringkasanNasabahTerpilih.saldoTersedia
        )}).`,
        "error"
      );
      return;
    }

    const tujuanFinal =
      metode === "tunai"
        ? "Tunai di Loket Bendahara"
        : tujuan ||
          (metode === "ewallet"
            ? "E-Wallet Nasabah"
            : "Rekening Bank Nasabah");

    if (hasSupabaseEnv()) {
      const res = await tambahPenarikanSupabase({
        nomorNasabah: nasabahTerpilih.nomor,
        nominal,
        metode,
        tujuan: tujuanFinal,
        catatan,
        status: "selesai",
      });
      if (!res.ok) {
        tampilkanNotif(res.pesan, "error");
        return;
      }
      setDaftar(getDaftarPenarikan());
    } else {
      const tanggalHariIni = new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date());

      const namaBendahara = sesi?.nama || "Siti Nurhaliza (Bendahara)";

      tambahPenarikan({
        nomorNasabah: nasabahTerpilih.nomor,
        namaNasabah: nasabahTerpilih.nama,
        tanggal: tanggalHariIni,
        nominal,
        metode,
        tujuan: tujuanFinal,
        catatan,
        status: "selesai",
        petugas: namaBendahara,
      });

      setDaftar(getDaftarPenarikan());
    }
    setNotif(
      `Penarikan ${rp(nominal)} (${formatMetodePenarikan(metode)}) atas nama ${
        nasabahTerpilih.nama
      } (${nasabahTerpilih.nomor}) berhasil divalidasi dan dicatat.`
    );
    setTimeout(() => setNotif(""), 6000);
  };

  if (!siap) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  return (
    <div className="dsh__page">
      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Layanan Kas & Bendahara</span>
          <span className="dsh__dot" aria-hidden="true">•</span>
          <span className="dsh__meta">
            Validasi Tarik Tunai (Min. {rp(MINIMAL_PENARIKAN_RP)}), Bank &amp; E-Wallet (Min.{" "}
            {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)})
          </span>
        </div>
        <h1 className="dsh__h1">Validasi & Riwayat Penarikan Saldo</h1>
        <p className="dsh__sub">
          Validasi permintaan penarikan saldo nasabah serta pantau pencairan tunai, transfer bank, dan e-wallet.
        </p>
      </header>

      <ScreenAlert notif={errorNotif} onClose={tutupNotif} />
      {notif && (
        <div className="dsh__alert dsh__alert--success" role="alert" style={{ marginBottom: "20px" }}>
          <strong>Berhasil:</strong> {notif}
        </div>
      )}

      {/* Ringkasan Metrik Kas Keluar */}
      <div className="dsh__statsgrid">
        <div className="dsh__statcard dsh__statcard--primary">
          <p className="dsh__statlabel">Total Saldo Dicairkan (Selesai)</p>
          <p className="dsh__big dsh__big--green">{rp(totalDitarikSelesai)}</p>
          <p className="dsh__statsmall">
            Akumulasi penarikan yang telah sah & selesai
          </p>
        </div>

        <div className="dsh__statcard dsh__statcard--accent">
          <span className="dsh__statbadge">
            {totalMenungguValidasi.length > 0
              ? `${totalMenungguValidasi.length} Antrean`
              : "Tidak Ada Antrean"}
          </span>
          <p className="dsh__statlabel">Menunggu Validasi Bendahara</p>
          <p className="dsh__big dsh__big--amber">
            {totalMenungguValidasi.length} Pengajuan
          </p>
          <p className="dsh__statsmall">
            Pengajuan tarik tunai & transfer yang butuh verifikasi
          </p>
        </div>

        <div className="dsh__statcard">
          <p className="dsh__statlabel">Tunai Tervalidasi vs Non-Tunai</p>
          <p className="dsh__big">{rp(totalTunai)}</p>
          <p className="dsh__statsmall">
            Bank & E-Wallet selesai: <strong>{rp(totalNonTunai)}</strong>
          </p>
        </div>
      </div>

      <div className="dsh__split">
        {/* Tabel Riwayat Penarikan */}
        <section className="dsh__card" aria-label="Tabel Riwayat Tarik Tunai">
          <div className="dsh__cardhead" style={{ flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h2 className="dsh__h2">Daftar Pengajuan & Riwayat Penarikan</h2>
              <p className="dsh__carddesc" style={{ marginBottom: 0, marginTop: "4px" }}>
                Pengajuan penarikan dari nasabah berstatus menunggu validasi sebelum dana diserahkan atau ditransfer.
              </p>
            </div>
            <div className="dsh__filterwrap" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <div style={{ display: "inline-flex", gap: "4px" }}>
                <button
                  type="button"
                  className={`dsh__chip ${filterStatus === "semua" ? "dsh__chip--green" : ""}`}
                  style={{ cursor: "pointer", border: "1px solid #dcd7cc" }}
                  onClick={() => setFilterStatus("semua")}
                >
                  Semua ({daftar.length})
                </button>
                <button
                  type="button"
                  className={`dsh__chip ${filterStatus === "menunggu" ? "dsh__chip--amber" : ""}`}
                  style={{ cursor: "pointer", border: "1px solid #dcd7cc" }}
                  onClick={() => setFilterStatus("menunggu")}
                >
                  Menunggu ({totalMenungguValidasi.length})
                </button>
                <button
                  type="button"
                  className={`dsh__chip ${filterStatus === "selesai" ? "dsh__chip--green" : ""}`}
                  style={{ cursor: "pointer", border: "1px solid #dcd7cc" }}
                  onClick={() => setFilterStatus("selesai")}
                >
                  Selesai ({daftar.length - totalMenungguValidasi.length})
                </button>
              </div>
              <input
                type="search"
                placeholder="Cari ID, nama nasabah…"
                className="dsh__input dsh__input--sm"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
              />
            </div>
          </div>

          <div className="dsh__tablewrap">
            <table className="dsh__table">
              <thead>
                <tr>
                  <th>No. ID & Tanggal</th>
                  <th>Nasabah Penerima</th>
                  <th>Nominal Ditarik</th>
                  <th>Metode & Tujuan</th>
                  <th>Bendahara / Validator</th>
                  <th>Status & Validasi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "32px", color: "#888" }}>
                      Tidak ditemukan riwayat penarikan sesuai pencarian.
                    </td>
                  </tr>
                ) : (
                  (tampilSemua ? filtered : filtered.slice(0, 4)).map((item) => {
                    const isMenunggu = item.status === "menunggu";
                    return (
                      <tr key={item.id}>
                        <td>
                          <code className="dsh__code">{item.id}</code>
                          <span className="dsh__subtext">{item.tanggal}</span>
                        </td>
                        <td>
                          <strong>{item.namaNasabah}</strong>
                          <span className="dsh__subtext">{item.nomorNasabah}</span>
                        </td>
                        <td>
                          <strong className={isMenunggu ? "dsh__amber" : "dsh__green"}>
                            {rp(item.nominal)}
                          </strong>
                        </td>
                        <td>
                          <span
                            className={`dsh__chip ${
                              item.metode === "tunai" || item.metode === "donasi"
                                ? "dsh__chip--amber"
                                : "dsh__chip--green"
                            }`}
                          >
                            {formatMetodePenarikan(item.metode)}
                          </span>
                          {item.tujuan && (
                            <span className="dsh__subtext" style={{ marginTop: "3px" }}>
                              {item.tujuan}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="dsh__subtext" style={{ color: "#333" }}>
                            {item.petugas}
                          </span>
                        </td>
                        <td>
                          {isMenunggu ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-start" }}>
                              <span className="dsh__chip dsh__chip--amber">
                                Menunggu Validasi
                              </span>
                              <button
                                type="button"
                                className="dsh__btn"
                                style={{
                                  padding: "5px 10px",
                                  fontSize: "12px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                                onClick={() => handleValidasi(item)}
                              >
                                {item.metode === "tunai"
                                  ? "Validasi & Serahkan Tunai"
                                  : "Validasi & Konfirmasi Transfer"}
                              </button>
                            </div>
                          ) : (
                            <span className="dsh__chip dsh__chip--green">
                              Selesai
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 4 && (
            <button
              type="button"
              className="dsh__expandbtn"
              onClick={() => setTampilSemua((prev) => !prev)}
            >
              {tampilSemua
                ? "Ringkas Riwayat Penarikan ↑"
                : `Lihat Lengkap (${filtered.length} Transaksi) ↓`}
            </button>
          )}
        </section>

        {/* Form Catat Penarikan Saldo */}
        <section className="dsh__card" aria-label="Formulir Tarik Tunai">
          <div className="dsh__cardhead">
            <div>
              <span className="dsh__tagbadge" style={{ marginBottom: "4px" }}>
                Loket Kas Bendahara
              </span>
              <h2 className="dsh__h2">Catat Penarikan Langsung</h2>
            </div>
          </div>
          <p className="dsh__carddesc">
            Catat dan validasi langsung penarikan saldo nasabah (Tunai min.{" "}
            <strong>{rp(MINIMAL_PENARIKAN_RP)}</strong>, Bank / E-Wallet min.{" "}
            <strong>{rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}</strong> karena biaya & pajak admin).
          </p>

          <form onSubmit={handleSubmit} className="dsh__form">
            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idSelectNasabah}>
                Pilih Nasabah yang Mencairkan
              </label>
              <select
                id={idSelectNasabah}
                className="dsh__select"
                value={nasabahNomor}
                onChange={(e) => setNasabahNomor(e.target.value)}
              >
                {daftarNasabah.map((n) => {
                  const sld = hitungRingkasanSaldoNasabah(n.nomor).saldoTersedia;
                  return (
                    <option key={n.nomor} value={n.nomor}>
                      {n.nomor} · {n.nama} (Saldo Aktif: {rp(sld)})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idNominal}>
                Nominal Uang yang Ditarik (Min. {rp(minNominal)}
                {metode !== "tunai" ? " · termasuk pajak & admin" : ""})
              </label>
              <input
                id={idNominal}
                type="number"
                step="1"
                min={minNominal}
                max={Math.max(minNominal, ringkasanNasabahTerpilih.saldoTersedia)}
                className="dsh__input"
                required
                value={nominal}
                onChange={(e) => setNominal(Number(e.target.value))}
              />
              <span className="dsh__subtext">
                Saldo valid tersedia saat ini:{" "}
                <strong>{rp(ringkasanNasabahTerpilih.saldoTersedia)}</strong> (Minimal tarik{" "}
                <strong>{rp(minNominal)}</strong>)
              </span>
            </div>

            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idMetode}>
                Metode Pencairan Saldo
              </label>
              <select
                id={idMetode}
                className="dsh__select"
                value={metode}
                onChange={(e) => {
                  const m = e.target.value as MetodePenarikan;
                  const minBaru = minimalPenarikanUntukMetode(m);
                  setMetode(m);
                  setNominal((prev) => (prev < minBaru ? minBaru : prev));
                  if (m === "tunai") setTujuan("Tunai di Loket Bendahara");
                  else if (m === "bank") setTujuan("Bank BSI · ");
                  else if (m === "ewallet") setTujuan("DANA · ");
                }}
              >
                <option value="tunai">Tunai di Loket Bendahara (Tervalidasi)</option>
                <option value="bank">Transfer Bank (BSI / BRI / Mandiri / BCA)</option>
                <option value="ewallet">Saldo E-Wallet (DANA / GoPay / OVO / ShopeePay)</option>
              </select>
            </div>

            {metode !== "tunai" && (
              <div className="dsh__field">
                <label className="dsh__label" htmlFor={idTujuan}>
                  {metode === "bank" ? "Nama Bank & Nomor Rekening" : "Nama E-Wallet & Nomor HP"}
                </label>
                <input
                  id={idTujuan}
                  type="text"
                  className="dsh__input"
                  required
                  value={tujuan}
                  onChange={(e) => setTujuan(e.target.value)}
                  placeholder={
                    metode === "bank"
                      ? "Contoh: Bank BSI · 7182930412"
                      : "Contoh: DANA · 081234567890"
                  }
                />
              </div>
            )}

            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idCatatan}>
                Catatan / Keperluan
              </label>
              <input
                id={idCatatan}
                type="text"
                className="dsh__input"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="mis. Pencairan saldo tabungan wadiah"
              />
            </div>

            <button type="submit" className="dsh__btn">
              Validasi & Simpan Pencairan
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
