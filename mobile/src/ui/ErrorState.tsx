import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatPesanError } from "../lib/pesanError";
import { spasi, teks, warna } from "./tema";
import { Tombol } from "./Tombol";

type ErrorStateProps = {
  error?: unknown;
  pesan?: string;
  onCobaLagi?: () => void;
};

export function ErrorState({ error, pesan, onCobaLagi }: ErrorStateProps) {
  const teksPesan = pesan || formatPesanError(error);

  return (
    <View style={styles.wrap}>
      <Ionicons name="alert-circle-outline" size={36} color={warna.red} />
      <Text style={styles.judul}>Gagal Memuat Data</Text>
      <Text style={styles.pesan}>{teksPesan}</Text>
      {onCobaLagi ? (
        <Tombol judul="Coba Lagi" onPress={onCobaLagi} varian="sekunder" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spasi.xxl,
    paddingHorizontal: spasi.lg,
    gap: spasi.sm,
  },
  judul: {
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.ink,
    textAlign: "center",
  },
  pesan: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spasi.sm,
  },
});
