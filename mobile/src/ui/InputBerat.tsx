import React from "react";
import { StyleSheet, Text } from "react-native";
import { Input, type InputProps } from "./Input";
import { teks, warna } from "./tema";

type InputBeratProps = Omit<InputProps, "value" | "onChangeText" | "keyboardType"> & {
  nilaiTeks: string;
  onChangeBerat: (teksBersih: string, angka: number) => void;
  satuan?: string;
};

export function parseBeratIndo(raw: string): number {
  const normalized = raw.replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const parts = normalized.split(".");
  const clean =
    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : normalized;
  const parsed = parseFloat(clean);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function InputBerat({
  nilaiTeks,
  onChangeBerat,
  satuan = "kg",
  ...props
}: InputBeratProps) {
  const handleUbah = (raw: string) => {
    const hanyaValid = raw.replace(/[^0-9.,]/g, "");
    onChangeBerat(hanyaValid, parseBeratIndo(hanyaValid));
  };

  return (
    <Input
      keyboardType="decimal-pad"
      value={nilaiTeks}
      onChangeText={handleUbah}
      placeholder="0,0"
      kanan={<Text style={styles.satuan}>{satuan}</Text>}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  satuan: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
  },
});
