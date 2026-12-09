import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { radius, spasi, teks, warna } from "./tema";

export type InputProps = TextInputProps & {
  label?: string;
  bantuan?: string;
  error?: string | null;
  kanan?: React.ReactNode;
  kiri?: React.ReactNode;
  containerStyle?: ViewStyle;
};

export function Input({
  label,
  bantuan,
  error,
  kanan,
  kiri,
  containerStyle,
  style,
  ...props
}: InputProps) {
  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, error ? styles.boxError : null]}>
        {kiri ? <View style={styles.addon}>{kiri}</View> : null}
        <TextInput
          placeholderTextColor={warna.inkMuted}
          style={[styles.input, style]}
          {...props}
        />
        {kanan ? <View style={styles.addon}>{kanan}</View> : null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : bantuan ? (
        <Text style={styles.bantuan}>{bantuan}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  box: {
    minHeight: 48,
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    paddingHorizontal: spasi.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
  },
  boxError: {
    borderColor: warna.red,
  },
  input: {
    flex: 1,
    minHeight: 46,
    fontSize: teks.body,
    color: warna.ink,
    paddingVertical: 10,
  },
  addon: {
    justifyContent: "center",
    alignItems: "center",
  },
  error: {
    fontSize: teks.micro,
    color: warna.red,
    fontWeight: "500",
  },
  bantuan: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
});
