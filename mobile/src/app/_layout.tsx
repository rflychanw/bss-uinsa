import {
  Slot,
  useRouter,
  useSegments,
  type Href,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BannerOffline, NetworkProvider } from "../providers/NetworkProvider";
import { QueryProvider } from "../providers/QueryProvider";
import { SesiProvider, useSesi } from "../providers/SesiProvider";
import { ToastProvider, warna } from "../ui";

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready, loadingProfil, session, profil, nasabah } = useSesi();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready || loadingProfil) return;
    SplashScreen.hideAsync().catch(() => {});

    const grupPertama = segments[0];

    let targetGroup: string;
    let targetHref: Href;

    if (!session || !profil) {
      targetGroup = "(auth)";
      targetHref = "/(auth)/masuk";
    } else if (profil.role === "admin") {
      targetGroup = "admin-info";
      targetHref = "/admin-info";
    } else if (profil.role === "petugas") {
      targetGroup = "(petugas)";
      targetHref = "/(petugas)";
    } else if (profil.role === "bendahara") {
      targetGroup = "(bendahara)";
      targetHref = "/(bendahara)/(tabs)";
    } else {
      if (!nasabah || nasabah.status_pendaftaran === "menunggu") {
        targetGroup = "menunggu";
        targetHref = "/menunggu";
      } else if (nasabah.status_pendaftaran === "ditolak") {
        targetGroup = "ditolak";
        targetHref = "/ditolak";
      } else {
        targetGroup = "(nasabah)";
        targetHref = "/(nasabah)/(tabs)";
      }
    }

    if (grupPertama !== targetGroup) {
      router.replace(targetHref);
    }
  }, [ready, loadingProfil, session, profil, nasabah, segments, router]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <BannerOffline />
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <NetworkProvider>
        <QueryProvider>
          <SesiProvider>
            <ToastProvider>
              <RootNavigator />
            </ToastProvider>
          </SesiProvider>
        </QueryProvider>
      </NetworkProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: warna.paper,
  },
});
