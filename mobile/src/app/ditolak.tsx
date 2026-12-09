import { WA_BENDAHARA_NOMOR } from "@shared/aturan";
import * as Linking from "expo-linking";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSesi } from "../providers/SesiProvider";
import { Kartu, Layar, Lencana, spasi, teks, Tombol, warna } from "../ui";

export default function DitolakScreen() {
  const { profil, nasabah, keluar } = useSesi();

  const hubungiPetugas = () => {
    const nomor = nasabah?.no_buku_tabungan || "-";
    const nama = profil?.nama_lengkap || "Nasabah";
    const pesan = `Assalamu'alaikum Petugas BSS UINSA, pendaftaran saya (${nama} / ${nomor}) berstatus ditolak. Mohon informasi untuk verifikasi ulang.`;
    Linking.openURL(
      `https://wa.me/${WA_BENDAHARA_NOMOR}?text=${encodeURIComponent(pesan)}`
    );
  };

  return (
    <Layar contentStyle={styles.container}>
      <Kartu>
        <Lencana teksLabel="Pendaftaran Ditolak" varian="merah" />
        <Text style={styles.judul}>Verifikasi Belum Disetujui</Text>
        <Text style={styles.pesan}>
          Pendaftaran Anda ({nasabah?.no_buku_tabungan || "-"}) ditolak karena
          bukti pembayaran atau persyaratan belum valid. Hubungi petugas BSS
          untuk verifikasi ulang.
        </Text>

        <View style={styles.aksi}>
          <Tombol
            judul="Hubungi Petugas via WhatsApp"
            onPress={hubungiPetugas}
          />
          <Tombol
            judul="Keluar"
            varian="sekunder"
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
