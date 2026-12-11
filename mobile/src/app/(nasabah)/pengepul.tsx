import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import type { StatusTahapanType } from "@shared/types";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBatchPengepulInfinite } from "../../features/nasabah/queries";
import { useSesi } from "../../providers/SesiProvider";
import {
  ErrorState,
  Kartu,
  Kerangka,
  KosongState,
  Lencana,
  radius,
  spasi,
  teks,
  warna,
} from "../../ui";

const TAHAPAN_URUTAN = [
  "1. Sampah Terkumpul",
  "2. Dijual ke Pengepul",
  "3. Uang Diterima",
  "4. Disalurkan ke Nasabah",
] as const;

function labelTahapan(status: StatusTahapanType): {
  label: string;
  varian: "hijau" | "kuning" | "biru";
} {
  if (status === "disalurkan_ke_nasabah") {
    return { label: "Disalurkan ke Nasabah", varian: "hijau" };
  }
  if (status === "uang_diterima") {
    return { label: "Uang Diterima", varian: "biru" };
  }
  if (status === "dijual_ke_pengepul") {
    return { label: "Dijual ke Pengepul", varian: "kuning" };
  }
  return { label: "Sampah Terkumpul", varian: "kuning" };
}

export default function NasabahPengepulScreen() {
  const { nasabah } = useSesi();
  const query = useBatchPengepulInfinite(nasabah?.id);

  const batches = useMemo(
    () => query.data?.pages.flat() ?? [],
    [query.data]
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlashList
        data={batches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshing={query.isRefetching}
        onRefresh={() => query.refetch()}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.headerBox}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backRow}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={warna.ink} />
              <Text style={styles.backTeks}>Kembali</Text>
            </Pressable>
            <Text style={styles.judul}>Alur Penjualan Pengepul</Text>
            <Text style={styles.sub}>
              Transparansi penjualan sampah ke mitra pengepul dan penyaluran
              hasil ke tabungan nasabah.
            </Text>

            <Kartu>
              <Text style={styles.cardJudul}>Tahapan Alur Penyaluran</Text>
              <View style={styles.steps}>
                {TAHAPAN_URUTAN.map((t, idx) => (
                  <View
                    key={t}
                    style={[
                      styles.stepItem,
                      idx === 3 && styles.stepAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepTeks,
                        idx === 3 && styles.stepTeksAktif,
                      ]}
                    >
                      {t}
                    </Text>
                  </View>
                ))}
              </View>
            </Kartu>

            <Text style={styles.sectionJudul}>Status Batch Penjualan</Text>
          </View>
        }
        ListEmptyComponent={
          query.isLoading ? (
            <Kartu>
              <Kerangka height={48} />
              <Kerangka height={48} />
            </Kartu>
          ) : query.isError ? (
            <Kartu>
              <ErrorState
                error={query.error}
                onCobaLagi={() => query.refetch()}
              />
            </Kartu>
          ) : (
            <Kartu>
              <KosongState
                judul="Belum Ada Batch Penjualan"
                keterangan="Riwayat batch penjualan ke pengepul akan tampil di sini."
              />
            </Kartu>
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator
              style={{ paddingVertical: 16 }}
              color={warna.green}
            />
          ) : null
        }
        renderItem={({ item }) => {
          const badge = labelTahapan(item.status_tahapan);
          return (
            <Kartu style={styles.batchCard}>
              <View style={styles.batchHead}>
                <Text style={styles.batchNo}>{item.no_penjualan}</Text>
                <Lencana teksLabel={badge.label} varian={badge.varian} />
              </View>
              <Text style={styles.batchMeta}>
                {item.nama_pengepul} · {kg(Number(item.total_berat_kg))}
              </Text>
              <Text style={styles.batchMeta}>
                Tanggal jual: {formatTanggalIndo(item.tanggal_penjualan)}
              </Text>
              {item.hakNasabahRp > 0 ? (
                <Text style={styles.hakTeks}>
                  Bagian Anda pada batch ini: {rp(item.hakNasabahRp)} (
                  {item.jumlahItemDisalurkan} item)
                </Text>
              ) : null}
            </Kartu>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  content: {
    padding: spasi.lg,
    paddingBottom: 28,
  },
  headerBox: {
    gap: spasi.md,
    marginBottom: spasi.md,
  },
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
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  cardJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  steps: {
    gap: spasi.xs,
  },
  stepItem: {
    paddingVertical: spasi.sm,
    paddingHorizontal: spasi.md,
    borderRadius: radius.sm,
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
  },
  stepAktif: {
    backgroundColor: warna.greenSoft,
    borderColor: "#b8dfc0",
  },
  stepTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  stepTeksAktif: {
    color: warna.greenDeep,
  },
  sectionJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  batchCard: {
    marginBottom: spasi.sm,
  },
  batchHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  batchNo: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
  batchMeta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  hakTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.greenDeep,
    marginTop: 4,
  },
});
