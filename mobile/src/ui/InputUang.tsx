import React from "react";
import { StyleSheet, Text } from "react-native";
import { Input, type InputProps } from "./Input";
import { teks, warna } from "./tema";

type InputUangProps = Omit<InputProps, "value" | "onChangeText" | "keyboardType"> & {
  nilai: number;
  onChangeNilai: (nilaiBaru: number) => void;
};

export function InputUang({
  nilai,
  onChangeNilai,
  ...props
}: InputUangProps) {
  const teksTampil = nilai > 0 ? Math.round(nilai).toLocaleString("id-ID") : "";

  const handleUbah = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, "");
    const parsed = digits ? parseInt(digits, 10) : 0;
    onChangeNilai(Number.isFinite(parsed) ? parsed : 0);
  };

  return (
    <Input
      keyboardType="number-pad"
      value={teksTampil}
      onChangeText={handleUbah}
      placeholder="0"
      kiri={<Text style={styles.prefix}>Rp</Text>}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  prefix: {
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.inkSoft,
  },
});
