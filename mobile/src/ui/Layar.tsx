import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { spasi, warna } from "./tema";

type LayarProps = {
  children: React.ReactNode;
  gulir?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  edges?: ("top" | "bottom" | "left" | "right")[];
};

export function Layar({
  children,
  gulir = true,
  refreshing = false,
  onRefresh,
  style,
  contentStyle,
  edges = ["top", "left", "right"],
}: LayarProps) {
  return (
    <SafeAreaView style={[styles.safe, style]} edges={edges}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {gulir ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.scrollContent, contentStyle]}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[warna.green]}
                  tintColor={warna.green}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.nonScrollContent, contentStyle]}>
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spasi.lg,
    paddingBottom: 32,
    gap: spasi.md,
  },
  nonScrollContent: {
    padding: spasi.lg,
    gap: spasi.md,
  },
});
