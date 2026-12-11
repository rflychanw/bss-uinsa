import { Stack } from "expo-router";
import React from "react";
import { useSesi } from "../../providers/SesiProvider";
import { warna } from "../../ui";

export default function BendaharaStackLayout() {
  const { profil } = useSesi();
  if (!profil || profil.role !== "bendahara") {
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
      <Stack.Screen name="pricelist" />
      <Stack.Screen name="rekap" />
    </Stack>
  );
}
