import { Ionicons } from "@expo/vector-icons";
import {
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
} from "@shared/aturan";
import { rp } from "@shared/format";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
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
      <Text style={styles.judul}>Akun &amp; Profil</Text>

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
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Tabungan &amp; Transparansi</Text>

        <Pressable
          onPress={() => router.push("/(nasabah)/(tabs)/tabungan")}
          style={styles.menuRow}
        >
          <Ionicons name="book-outline" size={22} color={warna.greenDeep} />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuJudul}>Buku Tabungan Digital</Text>
            <Text style={styles.meta}>
              Lihat saldo tercatat, kredit, debet, dan mutasi buku
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={warna.inkMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/(nasabah)/pengepul")}
          style={[styles.menuRow, styles.menuLast]}
        >
          <Ionicons
            name="git-branch-outline"
            size={22}
            color={warna.greenDeep}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuJudul}>Alur Penjualan Pengepul</Text>
            <Text style={styles.meta}>
              Transparansi batch penjualan ke pengepul dan penyaluran hasil
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={warna.inkMuted} />
        </Pressable>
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
  menuRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.md,
    paddingVertical: spasi.sm,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
    borderRadius: radius.sm,
  },
  menuLast: {
    borderBottomWidth: 0,
  },
  menuJudul: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
});
