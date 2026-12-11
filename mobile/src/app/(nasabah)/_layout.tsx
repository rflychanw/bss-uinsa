import { Stack } from "expo-router";
import React from "react";
import { useSesi } from "../../providers/SesiProvider";
import { warna } from "../../ui";

export default function NasabahStackLayout() {
  const { profil, nasabah } = useSesi();
  if (
    !profil ||
    profil.role !== "nasabah" ||
    nasabah?.status_pendaftaran !== "aktif"
  ) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: warna.paper },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pengepul" />
      <Stack.Screen name="hapus-akun" />
    </Stack>
  );
}
