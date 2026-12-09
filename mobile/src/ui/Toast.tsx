import { Ionicons } from "@expo/vector-icons";
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, spasi, teks, warna } from "./tema";

type TipeToast = "sukses" | "error" | "info";

type ToastState = {
  pesan: string;
  tipe: TipeToast;
} | null;

type ToastContextValue = {
  tampilkanToast: (pesan: string, tipe?: TipeToast) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const tampilkanToast = useCallback(
    (pesan: string, tipe: TipeToast = "info") => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ pesan, tipe });
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ tampilkanToast }}>
      {children}
      {toast ? (
        <View
          pointerEvents="none"
          style={[
            styles.overlay,
            { bottom: Math.max(insets.bottom, 16) + 64 },
          ]}
        >
          <View
            style={[
              styles.box,
              toast.tipe === "sukses" && styles.sukses,
              toast.tipe === "error" && styles.error,
            ]}
          >
            <Ionicons
              name={
                toast.tipe === "sukses"
                  ? "checkmark-circle-outline"
                  : toast.tipe === "error"
                    ? "alert-circle-outline"
                    : "information-circle-outline"
              }
              size={20}
              color={warna.white}
            />
            <Text style={styles.teks}>{toast.pesan}</Text>
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast harus dipanggil di dalam ToastProvider.");
  }
  return ctx;
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    left: spasi.lg,
    right: spasi.lg,
    alignItems: "center",
    zIndex: 100,
  },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
    backgroundColor: warna.ink,
    paddingHorizontal: spasi.lg,
    paddingVertical: spasi.md,
    borderRadius: radius.md,
    maxWidth: 440,
    width: "100%",
  },
  sukses: {
    backgroundColor: warna.greenDeep,
  },
  error: {
    backgroundColor: warna.red,
  },
  teks: {
    color: warna.white,
    fontSize: teks.kecil,
    fontWeight: "600",
    flex: 1,
  },
});
