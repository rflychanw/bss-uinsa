import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { warna } from "../ui";

export default function IndexScreen() {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="large" color={warna.green} />
      <Text style={styles.teks}>Memuat akun BSS UINSA...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: warna.paper,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  teks: {
    fontSize: 16,
    color: warna.inkSoft,
  },
});
