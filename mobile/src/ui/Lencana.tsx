import React from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { radius, spasi, teks, warna } from "./tema";

type VarianLencana = "hijau" | "kuning" | "merah" | "netral" | "biru";

type LencanaProps = {
  teksLabel: string;
  varian?: VarianLencana;
  style?: ViewStyle;
};

export function Lencana({
  teksLabel,
  varian = "netral",
  style,
}: LencanaProps) {
  return (
    <View
      style={[
        styles.wrap,
        varian === "hijau" && styles.hijauBg,
        varian === "kuning" && styles.kuningBg,
        varian === "merah" && styles.merahBg,
        varian === "biru" && styles.biruBg,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          varian === "hijau" && styles.hijauTeks,
          varian === "kuning" && styles.kuningTeks,
          varian === "merah" && styles.merahTeks,
          varian === "biru" && styles.biruTeks,
        ]}
      >
        {teksLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: "flex-start",
    paddingHorizontal: spasi.md,
    paddingVertical: spasi.xs,
    borderRadius: radius.pill,
    backgroundColor: warna.paper2,
  },
  hijauBg: {
    backgroundColor: warna.greenSoft,
  },
  kuningBg: {
    backgroundColor: warna.amberSoft,
  },
  merahBg: {
    backgroundColor: warna.redSoft,
  },
  biruBg: {
    backgroundColor: warna.blueSoft,
  },
  label: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  hijauTeks: {
    color: warna.greenDeep,
  },
  kuningTeks: {
    color: warna.amberDeep,
  },
  merahTeks: {
    color: warna.red,
  },
  biruTeks: {
    color: warna.blue,
  },
});
