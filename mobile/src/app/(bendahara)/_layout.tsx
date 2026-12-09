import { Tabs } from "expo-router";
import React from "react";
import { useRingkasanBendahara } from "../../features/bendahara/queries";
import { useSesi } from "../../providers/SesiProvider";
import { TabIkon, tabScreenOptions } from "../../ui/tabOptions";

export default function BendaharaTabsLayout() {
  const { profil } = useSesi();
  const ringkasanQuery = useRingkasanBendahara();

  if (!profil || profil.role !== "bendahara") {
    return null;
  }

  const jumlahAntrean = ringkasanQuery.data?.penarikan_menunggu_jumlah ?? 0;

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Ringkasan",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="penarikan"
        options={{
          title: "Penarikan",
          tabBarBadge: jumlahAntrean > 0 ? jumlahAntrean : undefined,
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="cash-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="setoran"
        options={{
          title: "Setoran",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="checkmark-circle-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="nasabah"
        options={{
          title: "Nasabah",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="people-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="lainnya"
        options={{
          title: "Lainnya",
          tabBarIcon: ({ color, size }) => (
            <TabIkon nama="ellipsis-horizontal-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen name="pengepul" options={{ href: null }} />
      <Tabs.Screen name="pricelist" options={{ href: null }} />
      <Tabs.Screen name="rekap" options={{ href: null }} />
    </Tabs>
  );
}
