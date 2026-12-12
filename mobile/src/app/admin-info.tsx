import * as Linking from "expo-linking";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { API_BASE_URL } from "../lib/api";
import { useSesi } from "../providers/SesiProvider";
import { Kartu, Layar, Lencana, spasi, teks, Tombol, warna } from "../ui";

export default function AdminInfoScreen() {
  const { profil, keluar } = useSesi();

  const bukaWebAdmin = () => {
    const base = API_BASE_URL || "https://bss-uinsa.vercel.app";
    Linking.openURL(`${base}/admin`);
  };

  return (
    <Layar contentStyle={styles.container}>
      <Kartu>
        <Lencana teksLabel="Peran Admin" varian="biru" />
        <Text style={styles.judul}>Gunakan Dashboard Web</Text>
        <Text style={styles.pesan}>
          Halo {profil?.nama_lengkap || "Admin"}. Peran admin dikelola melalui
          dashboard web agar pengelolaan akun, ringkasan operasional, dan
          laporan keuangan penuh lebih aman dan nyaman.
        </Text>

        <View style={styles.aksi}>
          <Tombol
            judul="Buka Dashboard Web"
            onPress={bukaWebAdmin}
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
