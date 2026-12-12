"use client";

import { useId, useMemo, useState } from "react";
import {
  ConfirmDialog,
  ScreenAlert,
  useNotifikasi,
} from "../../../components/app/UiFeedback";
import { sesiSekarang } from "../../../lib/auth";
import {
  getDaftarSetoran,
  kg,
  rp,
  type SetoranNasabah,
  tolakSetoran,
  verifikasiSetoran,
} from "../../../lib/bss";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import { useBssRevision } from "../../../lib/supabase/store";
import { verifikasiSetoranSupabase } from "../../../lib/supabase/sync";

export default function SetoranBendaharaPage() {
  const rev = useBssRevision();
  const mounted = rev > 0;
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);
  const daftarSetoran = useMemo<SetoranNasabah[]>(
    () => (rev === 0 ? [] : getDaftarSetoran()),
    [rev]
  );

  const [tab, setTab] = useState<"menunggu" | "terverifikasi">("menunggu");
  const [cari, setCari] = useState("");
  const [prosesId, setProsesId] = useState<string | null>(null);
  const [tolakTarget, setTolakTarget] = useState<SetoranNasabah | null>(null);
  const { notif, tampilkanNotif, tutupNotif } = useNotifikasi(5000);
  const idCari = useId();

  const daftarMenunggu = useMemo(
    () =>
      daftarSetoran.filter(
        (s) => s.statusVerifikasi === "menunggu_verifikasi"
      ),
    [daftarSetoran]
  );

  const daftarTerverifikasi = useMemo(
    () =>
      daftarSetoran.filter((s) => s.statusVerifikasi === "terverifikasi"),
    [daftarSetoran]
  );

  const totalNilaiMenunggu = useMemo(
    () =>
      daftarMenunggu.reduce(
        (acc, s) => acc + (s.nilaiRealisasi ?? s.estimasiNilai),
        0
      ),
    [daftarMenunggu]
  );

  const totalNilaiTerverifikasi = useMemo(
    () =>
      daftarTerverifikasi.reduce(
        (acc, s) => acc + (s.nilaiRealisasi ?? s.estimasiNilai),
        0
      ),
    [daftarTerverifikasi]
  );

  const hasilFilter = useMemo(() => {
    const sumber = tab === "menunggu" ? daftarMenunggu : daftarTerverifikasi;
    const q = cari.trim().toLowerCase();
    if (!q) return sumber;
    return sumber.filter(
      (s) =>
        s.namaNasabah.toLowerCase().includes(q) ||
        s.nomorNasabah.toLowerCase().includes(q) ||
        s.jenisSampahNama.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
    );
  }, [tab, daftarMenunggu, daftarTerverifikasi, cari]);

  const eksekusiVerifikasi = async (item: SetoranNasabah) => {
    if (prosesId) return;
    setProsesId(item.id);
    try {
      if (hasSupabaseEnv()) {
        const res = await verifikasiSetoranSupabase(item.id, "terverifikasi");
        if (!res.ok) {
          tampilkanNotif(res.pesan, "error");
          return;
        }
      } else {
        verifikasiSetoran(item.id, sesi?.nama || "Bendahara BSS");
      }
      tampilkanNotif(
        `Setoran ${item.namaNasabah} (${item.jenisSampahNama}) berhasil diverifikasi.`,
        "sukses"
      );
    } finally {
      setProsesId(null);
    }
  };

  const eksekusiTolak = async () => {
    if (!tolakTarget || prosesId) return;
    const target = tolakTarget;
    setTolakTarget(null);
    setProsesId(target.id);
    try {
      if (hasSupabaseEnv()) {
        const res = await verifikasiSetoranSupabase(target.id, "ditolak");
        if (!res.ok) {
          tampilkanNotif(res.pesan, "error");
          return;
        }
      } else {
        tolakSetoran(target.id);
      }
      tampilkanNotif(
        `Setoran ${target.namaNasabah} (${target.jenisSampahNama}) ditolak dan dihapus dari antrean.`,
        "sukses"
      );
    } finally {
      setProsesId(null);
    }
  };

  if (!mounted) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  return (
    <div className="dsh__page">
      <ScreenAlert notif={notif} onClose={tutupNotif} />

      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Bendahara Keuangan</span>
          <span className="dsh__dot" aria-hidden="true">·</span>
          <span className="dsh__meta">Antrean Verifikasi Setoran Sampah</span>
        </div>
        <h1 className="dsh__h1">Verifikasi Setoran Nasabah</h1>
        <p className="dsh__sub">
          Tinjau catatan setoran dari petugas sebelum masuk ke buku tabungan nasabah dan batch pengepul.
        </p>
      </header>

      <section className="dsh__statsgrid" aria-label="Ringkasan Status Setoran">
        <div className="dsh__statcard dsh__statcard--accent">
          <div className="dsh__statlabel">Menunggu Verifikasi</div>
          <div className="dsh__big dsh__big--amber">
            {daftarMenunggu.length} setoran
          </div>
          <div className="dsh__statsmall">
            Estimasi nilai {rp(totalNilaiMenunggu)}
          </div>
        </div>

        <div className="dsh__statcard dsh__statcard--primary">
          <div className="dsh__statlabel">Sudah Terverifikasi</div>
          <div className="dsh__big dsh__big--green">
            {daftarTerverifikasi.length} setoran
          </div>
          <div className="dsh__statsmall">
            Akumulasi nilai {rp(totalNilaiTerverifikasi)}
          </div>
        </div>
      </section>

      <section className="dsh__card" aria-label="Daftar Setoran">
        <div className="dsh__cardhead">
          <div>
            <h2 className="dsh__h2">Daftar Setoran</h2>
            <p className="dsh__carddesc">
              Pilih tab untuk memeriksa antrean menunggu atau riwayat yang sudah sah.
            </p>
          </div>

          <div className="dsh__filtertabs" role="tablist" aria-label="Filter status setoran">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "menunggu"}
              data-active={tab === "menunggu"}
              className="dsh__filtertab"
              onClick={() => setTab("menunggu")}
            >
              Menunggu ({daftarMenunggu.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "terverifikasi"}
              data-active={tab === "terverifikasi"}
              className="dsh__filtertab"
              onClick={() => setTab("terverifikasi")}
            >
              Terverifikasi ({daftarTerverifikasi.length})
            </button>
          </div>
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label className="dsh__label" htmlFor={idCari}>
            Cari setoran
          </label>
          <input
            id={idCari}
            type="search"
            className="dsh__input"
            placeholder="Cari nama nasabah, nomor buku, jenis sampah, atau ID..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        </div>

        {hasilFilter.length === 0 ? (
          <p className="dsh__empty">
            {cari.trim()
              ? "Tidak ada setoran yang cocok dengan kata kunci pencarian."
              : tab === "menunggu"
                ? "Semua setoran sudah diverifikasi. Tidak ada antrean menunggu."
                : "Belum ada setoran terverifikasi."}
          </p>
        ) : (
          <div className="dsh__rows">
            {hasilFilter.map((item) => {
              const sedangDiproses = prosesId === item.id;
              const beratLabel = item.jumlahSatuan
                ? `${item.jumlahSatuan} pcs · ${kg(item.beratKg)}`
                : kg(item.beratKg);
              const nominal = item.nilaiRealisasi ?? item.estimasiNilai;

              return (
                <article key={item.id} className="dsh__row">
                  <div className="dsh__rowmain">
                    <strong>
                      {item.namaNasabah} ({item.nomorNasabah})
                    </strong>
                    <span>
                      {item.jenisSampahNama} · {beratLabel} · {item.tanggal}
                    </span>
                    {item.dicatatOleh ? (
                      <span className="dsh__subtext">
                        Dicatat oleh {item.dicatatOleh}
                      </span>
                    ) : null}
                    {tab === "menunggu" ? (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "8px",
                          marginTop: "8px",
                        }}
                      >
                        <button
                          type="button"
                          className="dsh__btn"
                          disabled={Boolean(prosesId)}
                          onClick={() => eksekusiVerifikasi(item)}
                        >
                          {sedangDiproses ? "Memproses..." : "Verifikasi"}
                        </button>
                        <button
                          type="button"
                          className="dsh__btnoutline"
                          disabled={Boolean(prosesId)}
                          onClick={() => setTolakTarget(item)}
                        >
                          Tolak
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="dsh__rowval">
                    <strong>{rp(nominal)}</strong>
                    <span
                      className={`dsh__chip ${
                        item.statusVerifikasi === "terverifikasi"
                          ? "dsh__chip--green"
                          : "dsh__chip--amber"
                      }`}
                    >
                      {item.statusVerifikasi === "terverifikasi"
                        ? "Terverifikasi"
                        : "Menunggu"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(tolakTarget)}
        title="Tolak Setoran Ini?"
        message={
          tolakTarget
            ? `Setoran ${tolakTarget.jenisSampahNama} atas nama ${tolakTarget.namaNasabah} akan ditolak dan dikeluarkan dari antrean verifikasi.`
            : ""
        }
        confirmLabel="Ya, Tolak"
        danger
        onConfirm={eksekusiTolak}
        onCancel={() => setTolakTarget(null)}
      />
    </div>
  );
}
