"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import {
  ConfirmDialog,
  ScreenAlert,
  useNotifikasi,
} from "../../../components/app/UiFeedback";
import {
  keluar,
  sesiSekarang,
  ubahSandiLokal,
  updateProfilNasabahLokal,
} from "../../../lib/auth";
import {
  getDaftarNasabahMaster,
  hitungRingkasanSaldoNasabah,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  rp,
} from "../../../lib/bss";
import { hasSupabaseEnv } from "../../../lib/supabase/client";
import { useBssRevision } from "../../../lib/supabase/store";
import {
  keluarSupabase,
  ubahSandiSupabase,
  updateProfilNasabahSupabase,
} from "../../../lib/supabase/sync";

export default function AkunNasabahPage() {
  const router = useRouter();
  const rev = useBssRevision();
  const mounted = rev > 0;
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);
  const nasabahList = useMemo(
    () => (rev === 0 ? [] : getDaftarNasabahMaster()),
    [rev]
  );

  const nasabahData =
    nasabahList.find((n) => n.nomor === sesi?.nomor) || nasabahList[0];
  const nomorNasabah = sesi?.nomor || nasabahData?.nomor || "";
  const namaAktif = sesi?.nama || nasabahData?.nama || "Nasabah BSS";
  const emailAktif = sesi?.email || nasabahData?.email || "";

  const ringkasan =
    mounted && nomorNasabah
      ? hitungRingkasanSaldoNasabah(nomorNasabah)
      : {
          totalSaldoTerverifikasi: 0,
          totalDitarikSelesai: 0,
          saldoTersedia: 0,
        };

  const [draftNama, setDraftNama] = useState<string | null>(null);
  const [draftNoHp, setDraftNoHp] = useState<string | null>(null);
  const [draftRekening, setDraftRekening] = useState<string | null>(null);

  const namaInput = draftNama ?? namaAktif;
  const noHpInput = draftNoHp ?? sesi?.noHp ?? "";
  const rekeningInput = draftRekening ?? sesi?.rekeningPencairan ?? "";

  const [simpanProfilLoading, setSimpanProfilLoading] = useState(false);
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasiSandi, setKonfirmasiSandi] = useState("");
  const [ubahSandiLoading, setUbahSandiLoading] = useState(false);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const { notif, tampilkanNotif, tutupNotif } = useNotifikasi(5000);

  const idNama = useId();
  const idNoHp = useId();
  const idRekening = useId();
  const idSandiBaru = useId();
  const idKonfirmSandi = useId();

  const handleSimpanProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimpanProfilLoading(true);
    try {
      const payload = {
        namaLengkap: namaInput,
        noHp: noHpInput,
        rekeningPencairan: rekeningInput,
      };
      const res = hasSupabaseEnv()
        ? await updateProfilNasabahSupabase(payload)
        : updateProfilNasabahLokal(payload);

      if (!res.ok) {
        tampilkanNotif(res.pesan, "error");
        return;
      }
      setDraftNama(null);
      setDraftNoHp(null);
      setDraftRekening(null);
      tampilkanNotif("Data profil berhasil diperbarui.", "sukses");
    } finally {
      setSimpanProfilLoading(false);
    }
  };

  const handleGantiSandi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sandiBaru.length < 8) {
      tampilkanNotif("Kata sandi baru minimal 8 karakter.", "error");
      return;
    }
    if (sandiBaru !== konfirmasiSandi) {
      tampilkanNotif("Konfirmasi kata sandi tidak sama.", "error");
      return;
    }
    setUbahSandiLoading(true);
    try {
      const res = hasSupabaseEnv()
        ? await ubahSandiSupabase(sandiBaru)
        : ubahSandiLokal(sandiBaru);

      if (!res.ok) {
        tampilkanNotif(res.pesan, "error");
        return;
      }
      setSandiBaru("");
      setKonfirmasiSandi("");
      tampilkanNotif("Kata sandi berhasil diperbarui.", "sukses");
    } finally {
      setUbahSandiLoading(false);
    }
  };

  const eksekusiKeluar = async () => {
    setKonfirmasiKeluar(false);
    if (hasSupabaseEnv()) {
      await keluarSupabase();
    } else {
      keluar();
    }
    router.replace("/masuk");
  };

  if (!mounted) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  return (
    <div className="dsh__page">
      <ScreenAlert notif={notif} onClose={tutupNotif} />

      <header className="dsh__head">
        <div className="dsh__headrole">
          <span className="dsh__tagbadge">Nasabah Terdaftar</span>
          <span className="dsh__dot" aria-hidden="true">·</span>
          <span className="dsh__meta">Pengaturan Profil &amp; Keamanan</span>
        </div>
        <h1 className="dsh__h1">Akun &amp; Profil</h1>
        <p className="dsh__sub">
          Kelola identitas buku tabungan, kata sandi, transparansi penjualan, serta keamanan akun.
        </p>
      </header>

      {/* Ringkasan Identitas & Saldo */}
      <section className="dsh__wallet" aria-label="Ringkasan Akun Nasabah">
        <div className="dsh__wallethead">
          <div className="dsh__walletid">
            <strong>{namaAktif}</strong>
            <span>·</span>
            <span>No. Buku {nomorNasabah || "-"}</span>
            {emailAktif ? (
              <>
                <span>·</span>
                <span>{emailAktif}</span>
              </>
            ) : null}
          </div>
          <span className="dsh__chip dsh__chip--green">Aktif</span>
        </div>

        <div className="dsh__walletstrip">
          <div className="dsh__walletstat">
            <span>Saldo Aktif</span>
            <strong>{rp(ringkasan.saldoTersedia)}</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Kredit Valid</span>
            <strong>{rp(ringkasan.totalSaldoTerverifikasi)}</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Debet Selesai</span>
            <strong>{rp(ringkasan.totalDitarikSelesai)}</strong>
          </div>
          <div className="dsh__walletstat">
            <span>Minimal Pencairan</span>
            <strong>
              Tunai {rp(MINIMAL_PENARIKAN_RP)} · Non-Tunai {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}
            </strong>
          </div>
        </div>
      </section>

      {/* Tabungan & Transparansi (selaras menu Mobile Opsi B) */}
      <section className="dsh__card" aria-label="Tabungan dan Transparansi">
        <div className="dsh__cardhead">
          <h2 className="dsh__h2">Tabungan &amp; Transparansi</h2>
        </div>
        <div className="dsh__menulist">
          <Link href="/nasabah/profil" className="dsh__menurow">
            <div className="dsh__menurowmain">
              <strong>Buku Tabungan Digital</strong>
              <span>Lihat saldo tercatat, kredit, debet, cetak buku, dan mutasi</span>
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
          <Link href="/nasabah/pengepul" className="dsh__menurow">
            <div className="dsh__menurowmain">
              <strong>Alur Penjualan Pengepul</strong>
              <span>Transparansi batch penjualan ke pengepul dan penyaluran hasil</span>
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
        </div>
      </section>

      <div className="dsh__split">
        {/* Ubah Data Diri */}
        <section className="dsh__card" aria-label="Ubah Data Diri">
          <h2 className="dsh__h2">Ubah Data Diri</h2>
          <form className="dsh__form" onSubmit={handleSimpanProfil}>
            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idNama}>
                Nama Lengkap
              </label>
              <input
                id={idNama}
                type="text"
                className="dsh__input"
                value={namaInput}
                onChange={(e) => setDraftNama(e.target.value)}
                required
              />
            </div>

            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idNoHp}>
                Nomor HP / WhatsApp
              </label>
              <input
                id={idNoHp}
                type="tel"
                inputMode="tel"
                placeholder="08xxxxxxxxxx"
                className="dsh__input"
                value={noHpInput}
                onChange={(e) => setDraftNoHp(e.target.value)}
              />
            </div>

            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idRekening}>
                Rekening / E-Wallet Pencairan
              </label>
              <input
                id={idRekening}
                type="text"
                placeholder="Contoh: BSI 7182930412 / DANA 0812..."
                className="dsh__input"
                value={rekeningInput}
                onChange={(e) => setDraftRekening(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="dsh__btn"
              disabled={simpanProfilLoading}
            >
              {simpanProfilLoading ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
          </form>
        </section>

        {/* Ganti Kata Sandi & Keluar / Hapus Akun */}
        <div style={{ display: "grid", gap: "18px", alignContent: "start" }}>
          <section className="dsh__card" aria-label="Ganti Kata Sandi">
            <h2 className="dsh__h2">Ganti Kata Sandi</h2>
            <form className="dsh__form" onSubmit={handleGantiSandi}>
              <div className="dsh__field">
                <label className="dsh__label" htmlFor={idSandiBaru}>
                  Kata Sandi Baru
                </label>
                <input
                  id={idSandiBaru}
                  type="password"
                  placeholder="Minimal 8 karakter"
                  className="dsh__input"
                  value={sandiBaru}
                  onChange={(e) => setSandiBaru(e.target.value)}
                />
              </div>

              <div className="dsh__field">
                <label className="dsh__label" htmlFor={idKonfirmSandi}>
                  Ulangi Kata Sandi Baru
                </label>
                <input
                  id={idKonfirmSandi}
                  type="password"
                  placeholder="Ulangi kata sandi baru"
                  className="dsh__input"
                  value={konfirmasiSandi}
                  onChange={(e) => setKonfirmasiSandi(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="dsh__btnoutline"
                disabled={ubahSandiLoading}
              >
                {ubahSandiLoading ? "Memperbarui..." : "Perbarui Kata Sandi"}
              </button>
            </form>
          </section>

          <section className="dsh__card" aria-label="Sesi dan Penutupan Akun">
            <h2 className="dsh__h2">Sesi &amp; Penutupan Akun</h2>
            <div style={{ display: "grid", gap: "10px" }}>
              <button
                type="button"
                className="dsh__btnoutline"
                onClick={() => setKonfirmasiKeluar(true)}
              >
                Keluar dari Akun
              </button>
              <Link
                href="/nasabah/hapus-akun"
                className="dsh__logoutbtn"
                style={{ marginTop: 0, textDecoration: "none" }}
              >
                Hapus Akun
              </Link>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={konfirmasiKeluar}
        title="Keluar dari Akun?"
        message="Sesi Anda di perangkat ini akan dihapus. Lanjutkan keluar?"
        confirmLabel="Keluar"
        onConfirm={eksekusiKeluar}
        onCancel={() => setKonfirmasiKeluar(false)}
      />
    </div>
  );
}
