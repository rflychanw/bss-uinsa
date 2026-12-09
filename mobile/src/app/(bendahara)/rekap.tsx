import { Ionicons } from "@expo/vector-icons";
import { kg, rp } from "@shared/format";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRekapPeriode } from "../../features/bendahara/queries";
import { API_BASE_URL } from "../../lib/api";
import {
  ErrorState,
  Kartu,
  Kerangka,
  Layar,
  radius,
  spasi,
  teks,
  Tombol,
  warna,
} from "../../ui";

type PeriodeRekap = "bulan" | "3bulan" | "semua";

export default function BendaharaRekapScreen() {
  const [periode, setPeriode] = useState<PeriodeRekap>("bulan");
  const query = useRekapPeriode(periode);
  const d = query.data;

  const bukaWebRekap = () => {
    const base = API_BASE_URL || "https://bss-uinsa.vercel.app";
    Linking.openURL(`${base}/bendahara/rekap`);
  };

  return (
    <Layar refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backRow}
        hitSlop={8}
      >
        <Ionicons name="arrow-back" size={20} color={warna.ink} />
        <Text style={styles.backTeks}>Kembali</Text>
      </Pressable>

      <Text style={styles.judul}>Rekap Keuangan</Text>

      <View style={styles.segRow}>
        {(
          [
            { id: "bulan", label: "Bulan Ini" },
            { id: "3bulan", label: "3 Bulan" },
            { id: "semua", label: "Semua" },
          ] as const
        ).map((p) => (
          <Pressable
            key={p.id}
            onPress={() => setPeriode(p.id)}
            style={[styles.segBtn, periode === p.id && styles.segBtnAktif]}
          >
            <Text
              style={[styles.segTeks, periode === p.id && styles.segTeksAktif]}
            >
              {p.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {query.isLoading ? (
        <Kartu>
          <Kerangka height={56} />
          <Kerangka height={56} />
        </Kartu>
      ) : query.isError ? (
        <Kartu>
          <ErrorState error={query.error} onCobaLagi={() => query.refetch()} />
        </Kartu>
      ) : d ? (
        <>
          <Kartu varian="hijau">
            <Text style={styles.label}>Total Setoran Terverifikasi</Text>
            <Text style={styles.bigGreen}>{rp(d.totalSetoranRp)}</Text>
            <Text style={styles.meta}>
              {kg(d.totalSetoranKg)} · {d.jumlahSetoranValid} transaksi valid
            </Text>
          </Kartu>

          <Kartu>
            <Text style={styles.label}>Total Penarikan Selesai</Text>
            <Text style={styles.big}>{rp(d.totalPenarikanRp)}</Text>
            <Text style={styles.meta}>
              {d.jumlahPenarikanSelesai} transaksi pencairan &amp; donasi
            </Text>
          </Kartu>

          <Kartu varian="kuning">
            <Text style={styles.label}>Total Donasi Saldo ke BSS</Text>
            <Text style={styles.big}>{rp(d.totalDonasiRp)}</Text>
            <Text style={styles.meta}>
              Berasal dari donasi saldo saat penutupan akun nasabah
            </Text>
          </Kartu>
        </>
      ) : null}

      <Kartu>
        <Text style={styles.subjudul}>Ekspor Laporan Lengkap</Text>
        <Text style={styles.meta}>
          Ekspor lengkap (CSV, cetak buku, dan laporan akuntansi syariah)
          tersedia di dashboard web.
        </Text>
        <Tombol
          judul="Buka Dashboard Web"
          varian="sekunder"
          onPress={bukaWebRekap}
        />
      </Kartu>
    </Layar>
  );
}

const styles = StyleSheet.create({
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
  },
  backTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  segRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.card,
    alignItems: "center",
    justifyContent: "center",
  },
  segBtnAktif: {
    backgroundColor: warna.ink,
    borderColor: warna.ink,
  },
  segTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  segTeksAktif: {
    color: warna.white,
  },
  label: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  bigGreen: {
    fontSize: 26,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  big: {
    fontSize: 22,
    fontWeight: "700",
    color: warna.ink,
  },
  meta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
});
