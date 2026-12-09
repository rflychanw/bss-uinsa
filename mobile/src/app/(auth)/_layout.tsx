import { Stack } from "expo-router";
import React from "react";
import { warna } from "../../ui";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: warna.paper },
      }}
    />
  );
}
