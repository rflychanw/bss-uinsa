import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
} from "react-native";
import { useOnline } from "../providers/NetworkProvider";
import { radius, spasi, teks, warna } from "./tema";

type VarianTombol = "utama" | "sekunder" | "bahaya" | "teks";

type TombolProps = {
  judul: string;
  onPress: () => void;
  varian?: VarianTombol;
  loading?: boolean;
  disabled?: boolean;
  butuhOnline?: boolean;
  style?: ViewStyle;
  testID?: string;
};

export function Tombol({
  judul,
  onPress,
  varian = "utama",
  loading = false,
  disabled = false,
  butuhOnline = false,
  style,
  testID,
}: TombolProps) {
  const { isOnline } = useOnline();
  const nonaktif = disabled || loading || (butuhOnline && !isOnline);

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={judul}
      accessibilityState={{ disabled: nonaktif, busy: loading }}
      disabled={nonaktif}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        varian === "utama" && styles.utama,
        varian === "sekunder" && styles.sekunder,
        varian === "bahaya" && styles.bahaya,
        varian === "teks" && styles.teks,
        nonaktif && styles.nonaktif,
        pressed && !nonaktif && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={varian === "utama" || varian === "bahaya" ? warna.white : warna.green}
        />
      ) : (
        <Text
          style={[
            styles.label,
            varian === "utama" && styles.labelPutih,
            varian === "bahaya" && styles.labelPutih,
            varian === "sekunder" && styles.labelGelap,
            varian === "teks" && styles.labelHijau,
          ]}
        >
          {judul}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spasi.xl,
    paddingVertical: spasi.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  utama: {
    backgroundColor: warna.green,
    borderRadius: radius.pill,
  },
  sekunder: {
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
  },
  bahaya: {
    backgroundColor: warna.red,
  },
  teks: {
    backgroundColor: "transparent",
    paddingHorizontal: spasi.md,
  },
  nonaktif: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
  label: {
    fontSize: teks.body,
    fontWeight: "600",
    textAlign: "center",
  },
  labelPutih: {
    color: warna.white,
  },
  labelGelap: {
    color: warna.ink,
  },
  labelHijau: {
    color: warna.greenDeep,
  },
});
