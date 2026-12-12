"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import {
  ConfirmDialog,
  ScreenAlert,
  useNotifikasi,
} from "../../../components/app/UiFeedback";
import { hapusAkunCRUD, keluar, sesiSekarang } from "../../../lib/auth";
import { hitungRingkasanSaldoNasabah, rp } from "../../../lib/bss";
import {
  createSupabaseBrowserClient,
  hasSupabaseEnv,
} from "../../../lib/supabase/client";
import { useBssRevision } from "../../../lib/supabase/store";
import { keluarSupabase } from "../../../lib/supabase/sync";

type TahapHapus =
  | "penjelasan"
  | "masih_diproses"
  | "saldo_masih_ada"
  | "konfirmasi_akhir"
  | "selesai";

export default function HapusAkunNasabahPage() {
  const router = useRouter();
  const rev = useBssRevision();
  const mounted = rev > 0;
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);

  const [tahap, setTahap] = useState<TahapHapus>("penjelasan");
  const [checking, setChecking] = useState(false);
  const [saldoSaatIni, setSaldoSaatIni] = useState(0);
  const [pilihanSaldo, setPilihanSaldo] = useState<"donasi" | undefined>(
    undefined
  );
  const [konfirmDonasiOpen, setKonfirmDonasiOpen] = useState(false);
  const [teksKonfirmasi, setTeksKonfirmasi] = useState("");
  const [menghapus, setMenghapus] = useState(false);
  const [didonasikan, setDidonasikan] = useState(0);

  const { notif, tampilkanNotif, tutupNotif } = useNotifikasi(5000);
  const idKonfirm = useId();

  const cekKondisiAkun = async () => {
    setChecking(true);
    try {
      if (hasSupabaseEnv()) {
        if (!sesi?.nasabahDbId || !sesi?.dbId) {
          tampilkanNotif("Sesi nasabah tidak ditemukan.", "error");
          return;
        }
        const supabase = createSupabaseBrowserClient();
        const [tarikRes, setorRes, saldoRes] = await Promise.all([
          supabase
            .from("penarikan_saldo")
            .select("id", { count: "exact", head: true })
            .eq("nasabah_id", sesi.nasabahDbId)
            .eq("status", "menunggu"),
          supabase
            .from("setoran_nasabah")
            .select("id", { count: "exact", head: true })
            .eq("nasabah_id", sesi.nasabahDbId)
            .eq("status_verifikasi", "menunggu_verifikasi"),
          supabase
            .from("v_saldo_dan_keaktifan_nasabah")
            .select("saldo_tersedia")
            .eq("nasabah_id", sesi.nasabahDbId)
            .maybeSingle(),
        ]);

        if (tarikRes.error) throw new Error(tarikRes.error.message);
        if (setorRes.error) throw new Error(setorRes.error.message);
        if (saldoRes.error) throw new Error(saldoRes.error.message);

        if ((tarikRes.count ?? 0) > 0 || (setorRes.count ?? 0) > 0) {
          setTahap("masih_diproses");
          return;
        }

        const saldo = Math.max(0, Number(saldoRes.data?.saldo_tersedia ?? 0));
        setSaldoSaatIni(saldo);
        if (saldo > 0) {
          setPilihanSaldo(undefined);
          setTahap("saldo_masih_ada");
        } else {
          setPilihanSaldo(undefined);
          setTeksKonfirmasi("");
          setTahap("konfirmasi_akhir");
        }
        return;
      }

      if (!sesi?.nomor) {
        tampilkanNotif("Sesi nasabah tidak ditemukan.", "error");
        return;
      }
      const ringkasan = hitungRingkasanSaldoNasabah(sesi.nomor);
      if (
        ringkasan.totalDitarikMenunggu > 0 ||
        ringkasan.totalMenungguVerifikasiRp > 0
      ) {
        setTahap("masih_diproses");
        return;
      }
      setSaldoSaatIni(ringkasan.saldoTersedia);
      if (ringkasan.saldoTersedia > 0) {
        setPilihanSaldo(undefined);
        setTahap("saldo_masih_ada");
      } else {
        setPilihanSaldo(undefined);
        setTeksKonfirmasi("");
        setTahap("konfirmasi_akhir");
      }
    } catch (err) {
      tampilkanNotif(
        err instanceof Error ? err.message : "Gagal memeriksa status akun.",
        "error"
      );
    } finally {
      setChecking(false);
    }
  };

  const jalankanHapusAkun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (teksKonfirmasi.trim().toUpperCase() !== "HAPUS") {
      tampilkanNotif("Ketik HAPUS dengan huruf besar untuk mengonfirmasi.", "error");
      return;
    }

    setMenghapus(true);
    try {
      if (hasSupabaseEnv()) {
        const res = await fetch("/api/akun/hapus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            konfirmasi: "HAPUS",
            pilihanSaldo,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (data?.kode === "MASIH_DIPROSES") {
            setTahap("masih_diproses");
            return;
          }
          if (data?.kode === "SALDO_MASIH_ADA") {
            setSaldoSaatIni(Number(data.saldo || saldoSaatIni));
            setTahap("saldo_masih_ada");
            return;
          }
          tampilkanNotif(data?.pesan || "Gagal menghapus akun.", "error");
          return;
        }
        setDidonasikan(Number(data.didonasikan || 0));
        setTahap("selesai");
        await keluarSupabase();
        return;
      }

      if (sesi?.nomor) {
        hapusAkunCRUD(sesi.nomor);
      }
      setDidonasikan(pilihanSaldo === "donasi" ? saldoSaatIni : 0);
      setTahap("selesai");
      keluar();
    } catch (err) {
      tampilkanNotif(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghapus akun.",
        "error"
      );
    } finally {
      setMenghapus(false);
    }
  };

  if (!mounted) {
    return <div className="dsh__page" aria-busy="true" />;
  }

  return (
    <div className="dsh__page">
      <ScreenAlert notif={notif} onClose={tutupNotif} />

      <header className="dsh__head dsh__head--split">
        <div>
          <div className="dsh__headrole">
            <span className="dsh__tagbadge">Keamanan Akun Nasabah</span>
            <span className="dsh__dot" aria-hidden="true">·</span>
            <span className="dsh__meta">Penutupan Rekening Permanen</span>
          </div>
          <h1 className="dsh__h1">Hapus Akun</h1>
          <p className="dsh__sub">
            Tindakan ini menonaktifkan akses masuk dan menghapus data kontak Anda secara permanen.
          </p>
        </div>
        {tahap !== "selesai" ? (
          <div>
            <Link href="/nasabah/akun" className="dsh__btnoutline">
              Kembali ke Akun
            </Link>
          </div>
        ) : null}
      </header>

      {tahap === "penjelasan" && (
        <section className="dsh__card" aria-label="Penjelasan Penghapusan Akun">
          <h2 className="dsh__h2">Yang Terjadi Saat Akun Dihapus</h2>
          <p className="dsh__carddesc">
            1. Profil, nomor HP, rekening, dan lampiran bukti pendaftaran dihapus atau dianonimkan.
            <br />
            2. Akses login ke web maupun aplikasi Android BSS dinonaktifkan permanen.
            <br />
            3. Riwayat transaksi pembukuan koperasi dan laporan bendahara tetap tersimpan sebagai arsip keuangan anonim.
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
            <button
              type="button"
              className="dsh__btn"
              onClick={cekKondisiAkun}
              disabled={checking}
            >
              {checking ? "Memeriksa status akun..." : "Periksa Status Akun"}
            </button>
          </div>
        </section>
      )}

      {tahap === "masih_diproses" && (
        <section className="dsh__card" aria-label="Transaksi Masih Diproses">
          <h2 className="dsh__h2">Masih Ada Transaksi Berjalan</h2>
          <p className="dsh__carddesc">
            Masih terdapat pengajuan penarikan atau setoran yang menunggu verifikasi petugas.
            Tunggu sampai seluruh transaksi selesai diproses sebelum menghapus akun.
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
            <Link href="/nasabah/riwayat" className="dsh__btn">
              Lihat Riwayat Transaksi
            </Link>
            <button
              type="button"
              className="dsh__btnoutline"
              onClick={cekKondisiAkun}
              disabled={checking}
            >
              Periksa Ulang
            </button>
          </div>
        </section>
      )}

      {tahap === "saldo_masih_ada" && (
        <section className="dsh__card" aria-label="Saldo Masih Tersedia">
          <h2 className="dsh__h2">Saldo Tabungan Masih Tersisa ({rp(saldoSaatIni)})</h2>
          <p className="dsh__carddesc">
            Untuk menutup akun, tarik saldo Anda terlebih dahulu atau pilih donasikan sisa saldo ke kas operasional Bank Sampah Syariah FEBI UINSA.
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
            <Link href="/nasabah/riwayat?tab=penarikan" className="dsh__btn">
              Tarik Saldo Terlebih Dahulu
            </Link>
            <button
              type="button"
              className="dsh__btnoutline"
              onClick={() => setKonfirmDonasiOpen(true)}
            >
              Donasikan Sisa Saldo ke BSS
            </button>
          </div>
        </section>
      )}

      {tahap === "konfirmasi_akhir" && (
        <section className="dsh__card" aria-label="Konfirmasi Akhir Hapus Akun">
          <h2 className="dsh__h2">Konfirmasi Akhir Penghapusan Akun</h2>
          <p className="dsh__carddesc">
            {pilihanSaldo === "donasi"
              ? `Sisa saldo ${rp(saldoSaatIni)} akan dicatat sebagai donasi ke BSS sebelum akun dinonaktifkan.`
              : "Saldo tersedia Rp 0. Akun dapat langsung dinonaktifkan secara permanen."}
          </p>
          <form className="dsh__form" onSubmit={jalankanHapusAkun}>
            <div className="dsh__field">
              <label className="dsh__label" htmlFor={idKonfirm}>
                Ketik HAPUS untuk konfirmasi
              </label>
              <input
                id={idKonfirm}
                type="text"
                placeholder="Ketik HAPUS"
                className="dsh__input"
                value={teksKonfirmasi}
                onChange={(e) => setTeksKonfirmasi(e.target.value)}
                required
              />
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="submit"
                className="dsh__logoutbtn"
                style={{ width: "auto", marginTop: 0 }}
                disabled={menghapus}
              >
                {menghapus ? "Menghapus akun..." : "Hapus Akun Permanen"}
              </button>
            </div>
          </form>
        </section>
      )}

      {tahap === "selesai" && (
        <section className="dsh__card" aria-label="Akun Berhasil Dihapus">
          <h2 className="dsh__h2">Akun Anda Telah Dihapus</h2>
          <p className="dsh__carddesc">
            {didonasikan > 0
              ? `Sisa saldo sebesar ${rp(didonasikan)} telah dicatat sebagai donasi ke BSS FEBI UINSA. Terima kasih telah berpartisipasi menjaga lingkungan kampus.`
              : "Seluruh akses akun telah dinonaktifkan permanen."}
          </p>
          <div>
            <button
              type="button"
              className="dsh__btn"
              onClick={() => router.replace("/masuk")}
            >
              Selesai &amp; Kembali ke Halaman Masuk
            </button>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={konfirmDonasiOpen}
        title="Donasikan Sisa Saldo ke BSS?"
        message={`Saldo tersedia sebesar ${rp(saldoSaatIni)} akan disalurkan ke kas operasional Bank Sampah Syariah UINSA dan tidak dapat ditarik kembali. Lanjutkan?`}
        confirmLabel="Ya, Donasikan"
        danger
        onConfirm={() => {
          setKonfirmDonasiOpen(false);
          setPilihanSaldo("donasi");
          setTeksKonfirmasi("");
          setTahap("konfirmasi_akhir");
        }}
        onCancel={() => setKonfirmDonasiOpen(false)}
      />
    </div>
  );
}
