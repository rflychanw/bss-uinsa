import {
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
} from "@shared/aturan";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useRiwayatPenarikanInfinite,
  useRiwayatSetoranInfinite,
  useSaldoNasabah,
  useUpdateProfilNasabah,
} from "../../../features/nasabah/queries";
import { formatPesanError } from "../../../lib/pesanError";
import { supabase } from "../../../lib/supabase";
import { useSesi } from "../../../providers/SesiProvider";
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
} from "../../../ui";

export default function NasabahAkunScreen() {
  const { profil, nasabah, refreshProfil, keluar } = useSesi();
  const { tampilkanToast } = useToast();

  const saldoQuery = useSaldoNasabah(profil?.id);
  const updateProfil = useUpdateProfilNasabah(profil?.id, nasabah?.id);

  // Buku tabungan digital (hanya mutasi valid/selesai)
  const [bukaBuku, setBukaBuku] = useState(false);
  const setoranValidQuery = useRiwayatSetoranInfinite(
    nasabah?.id,
    "semua",
    "terverifikasi"
  );
  const penarikanBukuQuery = useRiwayatPenarikanInfinite(nasabah?.id, "semua");

  const [draftNama, setDraftNama] = useState<string | null>(null);
  const [draftNoHp, setDraftNoHp] = useState<string | null>(null);
  const [draftRekening, setDraftRekening] = useState<string | null>(null);

  const namaLengkap = draftNama ?? profil?.nama_lengkap ?? "";
  const noHp = draftNoHp ?? nasabah?.no_hp ?? "";
  const rekening = draftRekening ?? nasabah?.rekening_pencairan ?? "";

  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasiSandi, setKonfirmasiSandi] = useState("");
  const [ubahSandiLoading, setUbahSandiLoading] = useState(false);

  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const barisBuku = useMemo(() => {
    const setor = (setoranValidQuery.data?.pages.flat() ?? []).map((s) => ({
      uid: `s-${s.id}`,
      tanggalIso: s.tanggal_setor,
      ket: `${s.jenis_sampah?.kode_sampah || "STR"} · ${s.jumlah_satuan || kg(Number(s.berat_kg))}`,
      kredit: Number(s.nilai_realisasi ?? s.estimasi_nilai_total),
      debet: 0,
    }));
    const tarik = (penarikanBukuQuery.data?.pages.flat() ?? [])
      .filter((p) => p.status === "selesai")
      .map((p) => ({
        uid: `p-${p.id}`,
        tanggalIso: p.tanggal_validasi || p.tanggal_pengajuan,
        ket: `TRK · ${p.no_penarikan} (${p.metode})`,
        kredit: 0,
        debet: Number(p.nominal),
      }));

    const gabungan = [...setor, ...tarik].sort((a, b) =>
      a.tanggalIso.localeCompare(b.tanggalIso)
    );
    return gabungan.reduce<
      {
        uid: string;
        tanggalIso: string;
        ket: string;
        kredit: number;
        debet: number;
        no: number;
        saldo: number;
      }[]
    >((acc, row, idx) => {
      const prevSaldo = idx > 0 ? acc[idx - 1].saldo : 0;
      const nextSaldo = Math.max(0, prevSaldo + row.kredit - row.debet);
      acc.push({ ...row, no: idx + 1, saldo: nextSaldo });
      return acc;
    }, []);
  }, [setoranValidQuery.data, penarikanBukuQuery.data]);

  const handleSimpanProfil = async () => {
    try {
      await updateProfil.mutateAsync({
        namaLengkap,
        noHp,
        rekeningPencairan: rekening,
      });
      await refreshProfil();
      setDraftNama(null);
      setDraftNoHp(null);
      setDraftRekening(null);
      tampilkanToast("Data profil berhasil diperbarui.", "sukses");
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  const handleGantiSandi = async () => {
    if (sandiBaru.length < 8) {
      tampilkanToast("Kata sandi baru minimal 8 karakter.", "error");
      return;
    }
    if (sandiBaru !== konfirmasiSandi) {
      tampilkanToast("Konfirmasi kata sandi tidak sama.", "error");
      return;
    }
    setUbahSandiLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: sandiBaru });
      if (error) throw error;
      setSandiBaru("");
      setKonfirmasiSandi("");
      tampilkanToast("Kata sandi berhasil diperbarui.", "sukses");
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    } finally {
      setUbahSandiLoading(false);
    }
  };

  const saldoTersedia = Number(
    saldoQuery.data?.saldo_tersedia ?? nasabah?.saldo_akhir ?? 0
  );

  return (
    <Layar
      refreshing={saldoQuery.isRefetching}
      onRefresh={() => {
        refreshProfil();
        saldoQuery.refetch();
      }}
    >
      <Text style={styles.judul}>Akun &amp; Buku Tabungan</Text>

      <Kartu varian="hijau">
        <View style={styles.headRow}>
          <Text style={styles.nama}>{profil?.nama_lengkap || "-"}</Text>
          <Lencana teksLabel="Aktif" varian="hijau" />
        </View>
        <Text style={styles.meta}>
          No. Buku: {nasabah?.no_buku_tabungan || "-"}
        </Text>
        <Text style={styles.meta}>Email: {profil?.email || "-"}</Text>
        <Text style={styles.meta}>
          Saldo Aktif: {rp(saldoTersedia)} · Kredit Valid:{" "}
          {rp(Number(saldoQuery.data?.total_kredit_valid ?? 0))} · Debet:{" "}
          {rp(Number(saldoQuery.data?.total_debet_selesai ?? 0))}
        </Text>
        <Text style={styles.meta}>
          Akad Wadiah · Min. Tarik Tunai {rp(MINIMAL_PENARIKAN_RP)} /
          Non-Tunai {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}
        </Text>

        <Tombol
          judul="Lihat Lembar Buku Tabungan"
          varian="sekunder"
          onPress={() => setBukaBuku(true)}
        />
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Ubah Data Diri</Text>
        <Input
          label="Nama Lengkap"
          value={namaLengkap}
          onChangeText={setDraftNama}
        />
        <Input
          label="Nomor HP / WhatsApp"
          value={noHp}
          onChangeText={setDraftNoHp}
          keyboardType="phone-pad"
          placeholder="08xxxxxxxxxx"
        />
        <Input
          label="Rekening / E-Wallet Pencairan"
          value={rekening}
          onChangeText={setDraftRekening}
          placeholder="Contoh: BSI 7182930412 / DANA 0812..."
        />
        <Tombol
          judul="Simpan Perubahan Profil"
          onPress={handleSimpanProfil}
          loading={updateProfil.isPending}
          butuhOnline
        />
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Ganti Kata Sandi</Text>
        <Input
          label="Kata Sandi Baru"
          value={sandiBaru}
          onChangeText={setSandiBaru}
          placeholder="Minimal 8 karakter"
          secureTextEntry
        />
        <Input
          label="Ulangi Kata Sandi Baru"
          value={konfirmasiSandi}
          onChangeText={setKonfirmasiSandi}
          placeholder="Ulangi kata sandi baru"
          secureTextEntry
        />
        <Tombol
          judul="Perbarui Kata Sandi"
          varian="sekunder"
          onPress={handleGantiSandi}
          loading={ubahSandiLoading}
          butuhOnline
        />
      </Kartu>

      <Kartu>
        <Tombol
          judul="Keluar dari Akun"
          varian="sekunder"
          onPress={() => setKonfirmasiKeluar(true)}
        />
        <Tombol
          judul="Hapus Akun"
          varian="bahaya"
          onPress={() => router.push("/(nasabah)/hapus-akun")}
        />
      </Kartu>

      <Modal
        visible={bukaBuku}
        animationType="slide"
        onRequestClose={() => setBukaBuku(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.subjudul}>
              Buku Tabungan ({nasabah?.no_buku_tabungan || "-"})
            </Text>
            <Pressable onPress={() => setBukaBuku(false)} hitSlop={10}>
              <Text style={styles.tutupTeks}>Tutup</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.bukuScroll}>
            {barisBuku.length === 0 ? (
              <Kartu>
                <Text style={styles.meta}>
                  Belum ada mutasi terverifikasi pada buku tabungan.
                </Text>
              </Kartu>
            ) : (
              barisBuku.map((b) => (
                <View key={b.uid} style={styles.bukuRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bukuKet}>
                      #{b.no} · {b.ket}
                    </Text>
                    <Text style={styles.meta}>
                      {formatTanggalIndo(b.tanggalIso)}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={
                        b.kredit > 0 ? styles.kreditTeks : styles.debetTeks
                      }
                    >
                      {b.kredit > 0 ? `+${rp(b.kredit)}` : `-${rp(b.debet)}`}
                    </Text>
                    <Text style={styles.meta}>Saldo: {rp(b.saldo)}</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Dialog
        tampil={konfirmasiKeluar}
        judul="Keluar dari Akun"
        pesan="Sesi Anda di perangkat ini akan dihapus. Lanjutkan keluar?"
        teksKonfirmasi="Keluar"
        onBatal={() => setKonfirmasiKeluar(false)}
        onKonfirmasi={() => {
          setKonfirmasiKeluar(false);
          keluar();
        }}
      />
    </Layar>
  );
}

const styles = StyleSheet.create({
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  nama: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
    flex: 1,
  },
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  meta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  modalSafe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spasi.lg,
    backgroundColor: warna.paper2,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  tutupTeks: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  bukuScroll: {
    padding: spasi.lg,
    gap: spasi.sm,
  },
  bukuRow: {
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    padding: spasi.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spasi.sm,
  },
  bukuKet: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  kreditTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  debetTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.red,
  },
});
