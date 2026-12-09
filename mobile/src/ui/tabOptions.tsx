import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { type ColorValue } from "react-native";
import { warna } from "./tema";

export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: warna.green,
  tabBarInactiveTintColor: warna.inkMuted,
  tabBarStyle: {
    backgroundColor: warna.card,
    borderTopColor: warna.border,
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabBarLabelStyle: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
};

export function TabIkon({
  nama,
  color,
  size,
}: {
  nama: keyof typeof Ionicons.glyphMap;
  color: ColorValue;
  size: number;
}) {
  return (
    <Ionicons
      name={nama}
      size={size}
      color={typeof color === "string" ? color : warna.inkMuted}
    />
  );
}
