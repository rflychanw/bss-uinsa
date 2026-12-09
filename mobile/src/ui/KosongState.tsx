import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { spasi, teks, warna } from "./tema";

type KosongStateProps = {
  judul: string;
  keterangan?: string;
  ikon?: keyof typeof Ionicons.glyphMap;
};

export function KosongState({
  judul,
  keterangan,
  ikon = "document-text-outline",
}: KosongStateProps) {
  return (
    <View style={styles.wrap}>
      <Ionicons name={ikon} size={36} color={warna.inkMuted} />
      <Text style={styles.judul}>{judul}</Text>
      {keterangan ? <Text style={styles.keterangan}>{keterangan}</Text> : null}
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
  keterangan: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    textAlign: "center",
    lineHeight: 20,
  },
});
