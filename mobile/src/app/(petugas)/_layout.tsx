import { Tabs } from "expo-router";
import React from "react";
import { useSesi } from "../../providers/SesiProvider";
import { TabIkon, tabScreenOptions } from "../../ui/tabOptions";

export default function PetugasTabsLayout() {
  const { profil } = useSesi();
  if (!profil || profil.role !== "petugas") {
    return null;
  }

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="list-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="setoran"
        options={{
          title: "Setoran",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="add-circle-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="aktivasi"
        options={{
          title: "Aktivasi",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="checkmark-done-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="akun"
        options={{
          title: "Akun",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
