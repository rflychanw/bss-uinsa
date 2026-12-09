import { Ionicons } from "@expo/vector-icons";
import { MINIMAL_PENARIKAN_NONTUNAI_RP } from "@shared/aturan";
import { rp } from "@shared/format";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TarikSaldoModal } from "../../components/TarikSaldoModal";
import { ApiError, apiFetch } from "../../lib/api";
import { formatPesanError } from "../../lib/pesanError";
import { supabase } from "../../lib/supabase";
import { useSesi } from "../../providers/SesiProvider";
import {
  Dialog,
  Input,
  Kartu,
  Layar,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

type TahapHapus =
  | "penjelasan"
  | "masih_diproses"
  | "saldo_masih_ada"
  | "konfirmasi_akhir"
  | "selesai";

export default function HapusAkunScreen() {
  const { profil, nasabah, refreshProfil, keluar } = useSesi();
  const { tampilkanToast } = useToast();

  const [tahap, setTahap] = useState<TahapHapus>("penjelasan");
  const [checking, setChecking] = useState(false);
  const [saldoSaatIni, setSaldoSaatIni] = useState(0);
  const [pilihanSaldo, setPilihanSaldo] = useState<"donasi" | undefined>(
    undefined
  );
  const [konfirmDonasiDialog, setKonfirmDonasiDialog] = useState(false);
  const [teksKonfirmasi, setTeksKonfirmasi] = useState("");
  const [menghapus, setMenghapus] = useState(false);
  const [didonasikan, setDidonasikan] = useState(0);
  const [bukaTarik, setBukaTarik] = useState(false);

  const cekKondisiAkun = async () => {
    if (!nasabah?.id || !profil?.id) return;
    setChecking(true);
    try {
      const [tarikRes, setorRes, saldoRes] = await Promise.all([
        supabase
          .from("penarikan_saldo")
          .select("id", { count: "exact", head: true })
          .eq("nasabah_id", nasabah.id)
          .eq("status", "menunggu"),
        supabase
          .from("setoran_nasabah")
          .select("id", { count: "exact", head: true })
          .eq("nasabah_id", nasabah.id)
          .eq("status_verifikasi", "menunggu_verifikasi"),
        supabase
          .from("v_saldo_dan_keaktifan_nasabah")
          .select("saldo_tersedia")
          .eq("nasabah_id", nasabah.id)
          .maybeSingle(),
      ]);

      if (tarikRes.error) throw new Error(tarikRes.error.message);
      if (setorRes.error) throw new Error(setorRes.error.message);
      if (saldoRes.error) throw new Error(saldoRes.error.message);

      if ((tarikRes.count ?? 0) > 0 || (setorRes.count ?? 0) > 0) {
        setTahap("masih_diproses");
        return;
      }

      const saldo = Math.max(
        0,
        Number(saldoRes.data?.saldo_tersedia ?? nasabah.saldo_akhir ?? 0)
      );
      setSaldoSaatIni(saldo);

      if (saldo > 0) {
        setPilihanSaldo(undefined);
        setTahap("saldo_masih_ada");
      } else {
        setPilihanSaldo(undefined);
        setTeksKonfirmasi("");
        setTahap("konfirmasi_akhir");
      }
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    } finally {
      setChecking(false);
    }
  };

  const handleEksekusiHapus = async () => {
    if (teksKonfirmasi.trim().toUpperCase() !== "HAPUS") {
      tampilkanToast("Ketik HAPUS untuk mengonfirmasi.", "error");
      return;
    }

    setMenghapus(true);
    try {
      const res = await apiFetch<{ ok: true; didonasikan: number }>(
        "/api/akun/hapus",
        {
          method: "POST",
          body: JSON.stringify({
            pilihanSaldo,
            konfirmasi: "HAPUS",
          }),
        }
      );
      setDidonasikan(res.didonasikan || 0);
      setTahap("selesai");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (err.kode === "MASIH_DIPROSES") {
          setTahap("masih_diproses");
          return;
        }
        if (err.kode === "SALDO_MASIH_ADA") {
          await cekKondisiAkun();
          return;
        }
      }
      tampilkanToast(formatPesanError(err), "error");
    } finally {
      setMenghapus(false);
    }
  };

  if (tahap === "selesai") {
    return (
      <Layar contentStyle={styles.center}>
        <Kartu>
          <Lencana teksLabel="Akun Dihapus" varian="netral" />
          <Text style={styles.judul}>Akun Anda Telah Dihapus</Text>
          <Text style={styles.teks}>
            Data pribadi Anda telah dihapus dan akun tidak lagi aktif.
            {didonasikan > 0
              ? ` Saldo sebesar ${rp(didonasikan)} telah dicatat sebagai donasi ke Bank Sampah Syariah.`
              : ""}
          </Text>
          <Tombol
            judul="Selesai & Keluar"
            onPress={() => keluar("Akun Anda telah dihapus.")}
          />
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar>
      <Pressable
        onPress={() => router.back()}
        style={styles.backRow}
        hitSlop={8}
      >
        <Ionicons name="arrow-back" size={20} color={warna.ink} />
        <Text style={styles.backTeks}>Kembali ke Akun</Text>
      </Pressable>

      <Text style={styles.judul}>Hapus Akun Nasabah</Text>

      {tahap === "penjelasan" ? (
        <Kartu>
          <Lencana teksLabel="Perhatian" varian="merah" />
          <Text style={styles.subjudul}>Apa yang terjadi saat akun dihapus?</Text>
          <View style={styles.list}>
            <Text style={styles.teks}>
              1. Data pribadi Anda (nama, email, nomor HP, rekening pencairan,
              dan berkas foto bukti pendaftaran) akan dihapus dan dianonimkan.
            </Text>
            <Text style={styles.teks}>
              2. Riwayat transaksi setoran dan penarikan tetap disimpan secara
              anonim untuk keperluan pembukuan dan audit Bank Sampah Syariah.
            </Text>
            <Text style={styles.teks}>
              3. Akun tidak dapat dipakai untuk masuk kembali, dan tindakan ini
              tidak dapat dibatalkan.
            </Text>
          </View>

          <Tombol
            judul="Periksa Status Akun & Lanjutkan"
            varian="bahaya"
            onPress={cekKondisiAkun}
            loading={checking}
            butuhOnline
          />
          <Tombol
            judul="Batal"
            varian="sekunder"
            onPress={() => router.back()}
          />
        </Kartu>
      ) : null}

      {tahap === "masih_diproses" ? (
        <Kartu varian="kuning">
          <Lencana teksLabel="Belum Bisa Dihapus" varian="kuning" />
          <Text style={styles.subjudul}>Masih Ada Transaksi Diproses</Text>
          <Text style={styles.teks}>
            Anda masih memiliki setoran yang menunggu verifikasi atau penarikan
            saldo yang sedang diproses. Tunggu sampai seluruh transaksi selesai
            sebelum menghapus akun.
          </Text>
          <Tombol
            judul="Periksa Ulang"
            onPress={cekKondisiAkun}
            loading={checking}
            butuhOnline
          />
          <Tombol
            judul="Kembali"
            varian="sekunder"
            onPress={() => router.back()}
          />
        </Kartu>
      ) : null}

      {tahap === "saldo_masih_ada" ? (
        <Kartu varian="kuning">
          <Lencana teksLabel="Saldo Masih Tersedia" varian="kuning" />
          <Text style={styles.subjudul}>
            Saldo tabungan Anda masih {rp(saldoSaatIni)}
          </Text>
          <Text style={styles.teks}>
            Sebelum menghapus akun, pilih salah satu tindakan berikut terhadap
            sisa saldo Anda:
          </Text>

          {saldoSaatIni < MINIMAL_PENARIKAN_NONTUNAI_RP ? (
            <View style={styles.infoBox}>
              <Text style={styles.infoTeks}>
                Penarikan transfer bank / e-wallet minimal{" "}
                {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}. Karena saldo Anda di
                bawahnya, Anda dapat memilih Tarik Tunai di Pos Jaga (minimal
                Rp 2.000) atau mendonasikannya ke BSS.
              </Text>
            </View>
          ) : null}

          <Tombol
            judul="Tarik Saldo Terlebih Dahulu"
            onPress={() => setBukaTarik(true)}
            butuhOnline
          />
          <Tombol
            judul={`Donasikan ${rp(saldoSaatIni)} ke BSS`}
            varian="bahaya"
            onPress={() => setKonfirmDonasiDialog(true)}
            butuhOnline
          />
          <Tombol
            judul="Batal"
            varian="sekunder"
            onPress={() => router.back()}
          />
        </Kartu>
      ) : null}

      {tahap === "konfirmasi_akhir" ? (
        <Kartu>
          <Lencana teksLabel="Konfirmasi Terakhir" varian="merah" />
          <Text style={styles.subjudul}>Konfirmasi Penghapusan Akun</Text>
          <Text style={styles.teks}>
            {pilihanSaldo === "donasi" && saldoSaatIni > 0
              ? `Saldo Anda sebesar ${rp(saldoSaatIni)} akan didonasikan ke Bank Sampah Syariah, lalu akun ini akan dihapus permanen.`
              : "Saldo Anda sudah Rp 0. Akun ini akan dihapus permanen dan tidak bisa dikembalikan."}
          </Text>

          <Input
            label="Ketik HAPUS untuk melanjutkan"
            value={teksKonfirmasi}
            onChangeText={setTeksKonfirmasi}
            placeholder="HAPUS"
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <Tombol
            judul="Hapus Akun Permanen"
            varian="bahaya"
            onPress={handleEksekusiHapus}
            loading={menghapus}
            disabled={teksKonfirmasi.trim().toUpperCase() !== "HAPUS"}
            butuhOnline
          />
          <Tombol
            judul="Batal"
            varian="sekunder"
            onPress={() => router.back()}
          />
        </Kartu>
      ) : null}

      <Dialog
        tampil={konfirmDonasiDialog}
        judul="Donasikan Seluruh Saldo?"
        pesan={`Saldo sebesar ${rp(saldoSaatIni)} akan dicatat sebagai donasi untuk Bank Sampah Syariah dan tidak dapat dibatalkan. Lanjutkan?`}
        teksKonfirmasi="Ya, Donasikan"
        bahaya
        onBatal={() => setKonfirmDonasiDialog(false)}
        onKonfirmasi={() => {
          setKonfirmDonasiDialog(false);
          setPilihanSaldo("donasi");
          setTeksKonfirmasi("");
          setTahap("konfirmasi_akhir");
        }}
      />

      <TarikSaldoModal
        tampil={bukaTarik}
        onTutup={() => {
          setBukaTarik(false);
          refreshProfil();
          cekKondisiAkun();
        }}
        userId={profil?.id}
        nasabahId={nasabah?.id}
        nomorNasabah={nasabah?.no_buku_tabungan || "-"}
        namaNasabah={profil?.nama_lengkap || "Nasabah"}
        saldoTersedia={saldoSaatIni}
        rekeningTersimpan={nasabah?.rekening_pencairan}
        noHpTersimpan={nasabah?.no_hp}
        nominalAwal={saldoSaatIni}
      />
    </Layar>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    justifyContent: "center",
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
  },
  backTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  list: {
    gap: spasi.sm,
  },
  teks: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 21,
  },
  infoBox: {
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    padding: spasi.md,
  },
  infoTeks: {
    fontSize: teks.micro,
    color: warna.inkSoft,
    lineHeight: 18,
  },
});
