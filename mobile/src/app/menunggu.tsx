import { WA_BENDAHARA_NOMOR } from "@shared/aturan";
import * as Linking from "expo-linking";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSesi } from "../providers/SesiProvider";
import { Kartu, Layar, Lencana, spasi, teks, Tombol, warna } from "../ui";

export default function MenungguVerifikasiScreen() {
  const { profil, nasabah, refreshProfil, keluar } = useSesi();
  const [loading, setLoading] = useState(false);

  const handleMuatUlang = async () => {
    setLoading(true);
    try {
      await refreshProfil();
    } finally {
      setLoading(false);
    }
  };

  const hubungiPetugas = () => {
    const nomor = nasabah?.no_buku_tabungan || "-";
    const nama = profil?.nama_lengkap || "Nasabah";
    const pesan = `Assalamu'alaikum Petugas BSS UINSA, saya ${nama} (${nomor}) ingin menanyakan status verifikasi pendaftaran akun saya.`;
    Linking.openURL(
      `https://wa.me/${WA_BENDAHARA_NOMOR}?text=${encodeURIComponent(pesan)}`
    );
  };

  return (
    <Layar
      contentStyle={styles.container}
      refreshing={loading}
      onRefresh={handleMuatUlang}
    >
      <Kartu varian="kuning">
        <Lencana teksLabel="Menunggu Verifikasi" varian="kuning" />
        <Text style={styles.judul}>Pendaftaran Sedang Diperiksa</Text>
        <Text style={styles.pesan}>
          Akun Anda ({nasabah?.no_buku_tabungan || "-"}) masih menunggu
          verifikasi bukti pendaftaran oleh Petugas BSS. Mohon cek kembali dalam
          1x24 jam.
        </Text>

        <View style={styles.aksi}>
          <Tombol
            judul="Muat Ulang Status"
            onPress={handleMuatUlang}
            loading={loading}
            butuhOnline
          />
          <Tombol
            judul="Hubungi Petugas via WhatsApp"
            varian="sekunder"
            onPress={hubungiPetugas}
          />
          <Tombol
            judul="Keluar"
            varian="teks"
            onPress={() => keluar()}
          />
        </View>
      </Kartu>
    </Layar>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
  },
  judul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  pesan: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 21,
  },
  aksi: {
    gap: spasi.sm,
    marginTop: spasi.sm,
  },
});
