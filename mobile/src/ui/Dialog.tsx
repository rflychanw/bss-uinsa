import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { radius, spasi, teks, warna } from "./tema";
import { Tombol } from "./Tombol";

type DialogProps = {
  tampil: boolean;
  judul: string;
  pesan: string;
  teksKonfirmasi?: string;
  teksBatal?: string;
  bahaya?: boolean;
  loading?: boolean;
  onKonfirmasi: () => void;
  onBatal: () => void;
};

export function Dialog({
  tampil,
  judul,
  pesan,
  teksKonfirmasi = "Ya, Lanjutkan",
  teksBatal = "Batal",
  bahaya = false,
  loading = false,
  onKonfirmasi,
  onBatal,
}: DialogProps) {
  return (
    <Modal
      visible={tampil}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onBatal}
    >
      <Pressable
        style={styles.backdrop}
        onPress={loading ? undefined : onBatal}
      >
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.judul}>{judul}</Text>
          <Text style={styles.pesan}>{pesan}</Text>
          <View style={styles.aksi}>
            <Tombol
              judul={teksBatal}
              varian="sekunder"
              onPress={onBatal}
              disabled={loading}
              style={styles.btnHalf}
            />
            <Tombol
              judul={teksKonfirmasi}
              varian={bahaya ? "bahaya" : "utama"}
              onPress={onKonfirmasi}
              loading={loading}
              style={styles.btnHalf}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 20, 15, 0.52)",
    alignItems: "center",
    justifyContent: "center",
    padding: spasi.lg,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: warna.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: warna.border,
    padding: spasi.xl,
    gap: spasi.md,
  },
  judul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  pesan: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  aksi: {
    flexDirection: "row",
    gap: spasi.sm,
    marginTop: spasi.sm,
  },
  btnHalf: {
    flex: 1,
    paddingHorizontal: spasi.md,
  },
});
