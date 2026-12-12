import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSesi } from "../../../providers/SesiProvider";
import {
  Dialog,
  Kartu,
  Layar,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  warna,
} from "../../../ui";

export default function BendaharaLainnyaScreen() {
  const { profil, keluar } = useSesi();
  const [konfirmasi, setKonfirmasi] = useState(false);

  return (
    <Layar>
      <Text style={styles.judul}>Lainnya &amp; Akun</Text>

      <Kartu varian="hijau">
        <Lencana teksLabel="Bendahara Keuangan" varian="hijau" />
        <Text style={styles.nama}>{profil?.nama_lengkap || "-"}</Text>
        <Text style={styles.meta}>{profil?.email || "-"}</Text>
        {profil?.jabatan ? (
          <Text style={styles.meta}>Jabatan: {profil.jabatan}</Text>
        ) : null}
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Modul Pengelolaan</Text>

        <Pressable
          onPress={() => router.push("/(bendahara)/pengepul")}
          style={({ pressed }) => [
            styles.menuRow,
            pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
          ]}
        >
          <Ionicons name="git-branch-outline" size={22} color={warna.greenDeep} />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuJudul}>Alur Penjualan Pengepul</Text>
            <Text style={styles.meta}>
              Kelola batch penjualan dan perbarui tahapan penyaluran
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={warna.inkMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/(bendahara)/pricelist")}
          style={({ pressed }) => [
            styles.menuRow,
            pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
          ]}
        >
          <Ionicons name="pricetag-outline" size={22} color={warna.greenDeep} />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuJudul}>Daftar Harga Sampah</Text>
            <Text style={styles.meta}>
              Ubah harga berlaku atau tambah jenis sampah baru
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={warna.inkMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/(bendahara)/rekap")}
          style={({ pressed }) => [
            styles.menuRow,
            styles.menuLast,
            pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
          ]}
        >
          <Ionicons name="bar-chart-outline" size={22} color={warna.greenDeep} />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuJudul}>Rekap Keuangan</Text>
            <Text style={styles.meta}>
              Ringkasan setoran, penarikan, dan donasi per periode
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={warna.inkMuted} />
        </Pressable>
      </Kartu>

      <Kartu>
        <Text style={styles.meta}>
          Karena menggunakan perangkat pribadi, pastikan keluar dari akun saat
          selesai mengelola keuangan BSS.
        </Text>
        <Tombol
          judul="Keluar dari Akun"
          varian="bahaya"
          onPress={() => setKonfirmasi(true)}
        />
      </Kartu>

      <Dialog
        tampil={konfirmasi}
        judul="Keluar dari Akun Bendahara"
        pesan="Sesi dan data lokal di perangkat ini akan dibersihkan. Lanjutkan keluar?"
        teksKonfirmasi="Keluar"
        bahaya
        onBatal={() => setKonfirmasi(false)}
        onKonfirmasi={() => {
          setKonfirmasi(false);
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
  nama: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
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
