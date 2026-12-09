import { Tabs } from "expo-router";
import React from "react";
import { useSesi } from "../../providers/SesiProvider";
import { TabIkon, tabScreenOptions } from "../../ui/tabOptions";

export default function NasabahTabsLayout() {
  const { profil, nasabah } = useSesi();
  if (!profil || profil.role !== "nasabah" || nasabah?.status_pendaftaran !== "aktif") {
    return null;
  }

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Beranda",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="riwayat"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="list-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="harga"
        options={{
          title: "Harga",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="calculator-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="pengepul"
        options={{
          title: "Pengepul",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="git-branch-outline" size={size} color={color} />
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
      <Tabs.Screen name="hapus-akun" options={{ href: null }} />
    </Tabs>
  );
}
