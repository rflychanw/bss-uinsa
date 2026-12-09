import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { radius, spasi, warna } from "./tema";

type KartuProps = {
  children: React.ReactNode;
  style?: ViewStyle;
  varian?: "normal" | "hijau" | "kuning";
};

export function Kartu({
  children,
  style,
  varian = "normal",
}: KartuProps) {
  return (
    <View
      style={[
        styles.kartu,
        varian === "hijau" && styles.hijau,
        varian === "kuning" && styles.kuning,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  kartu: {
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    padding: spasi.lg,
    gap: spasi.sm,
  },
  hijau: {
    backgroundColor: warna.greenSoft,
    borderColor: "#b8dfc0",
  },
  kuning: {
    backgroundColor: warna.amberSoft,
    borderColor: "#ecd08b",
  },
});
