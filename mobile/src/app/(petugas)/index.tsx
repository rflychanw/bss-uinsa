import { FlashList } from "@shopify/flash-list";
import { formatTanggalJamIndo, kg, rp } from "@shared/format";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useRiwayatPetugasInfinite,
  type PeriodePetugas,
} from "../../features/petugas/queries";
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

const FILTER_OPTIONS: { id: PeriodePetugas; label: string }[] = [
  { id: "hari", label: "Hari Ini" },
  { id: "7hari", label: "7 Hari" },
  { id: "bulan", label: "Bulan Ini" },
  { id: "semua", label: "Semua" },
];

export default function PetugasRiwayatScreen() {
  const { profil } = useSesi();
  const [periode, setPeriode] = useState<PeriodePetugas>("hari");

  const query = useRiwayatPetugasInfinite(profil?.id, periode);

  const items = useMemo(() => query.data?.pages.flat() ?? [], [query.data]);

  const totalKg = useMemo(
    () => items.reduce((acc, s) => acc + Number(s.berat_kg), 0),
    [items]
  );
  const totalRp = useMemo(
    () =>
      items.reduce(
        (acc, s) => acc + Number(s.nilai_realisasi ?? s.estimasi_nilai_total),
        0
      ),
    [items]
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.judul}>Riwayat Pencatatan</Text>
        <Text style={styles.sub}>
          Setoran yang Anda catat di pos timbang ({profil?.nama_lengkap || "-"})
        </Text>

        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => setPeriode(f.id)}
              style={[
                styles.chip,
                periode === f.id && styles.chipAktif,
              ]}
            >
              <Text
                style={[
                  styles.chipTeks,
                  periode === f.id && styles.chipTeksAktif,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Kartu varian="hijau">
          <View style={styles.statRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>Total Bobot (Tampil)</Text>
              <Text style={styles.statVal}>{kg(totalKg)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>Total Nilai ({items.length} item)</Text>
              <Text style={styles.statVal}>{rp(totalRp)}</Text>
            </View>
          </View>
        </Kartu>
      </View>

      {query.isLoading ? (
        <View style={styles.pad}>
          <Kartu>
            <Kerangka height={56} />
            <Kerangka height={56} />
            <Kerangka height={56} />
          </Kartu>
        </View>
      ) : query.isError ? (
        <View style={styles.pad}>
          <Kartu>
            <ErrorState error={query.error} onCobaLagi={() => query.refetch()} />
          </Kartu>
        </View>
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={query.isRefetching}
          onRefresh={() => query.refetch()}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) {
              query.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <Kartu>
              <KosongState
                judul="Belum Ada Pencatatan"
                keterangan="Belum ada setoran yang dicatat pada rentang waktu ini."
              />
            </Kartu>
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
            const isMenunggu = item.status_verifikasi === "menunggu_verifikasi";
            const isDitolak = item.status_verifikasi === "ditolak";
            const nilai = Number(item.nilai_realisasi ?? item.estimasi_nilai_total);
            return (
              <Kartu style={styles.itemCard}>
                <View style={styles.itemHead}>
                  <Text style={styles.itemNama}>
                    {item.nasabah?.users?.nama_lengkap || "Nasabah"} (
                    {item.nasabah?.no_buku_tabungan || "-"})
                  </Text>
                  <Text style={styles.itemRp}>{rp(nilai)}</Text>
                </View>
                <Text style={styles.itemMeta}>
                  {item.jenis_sampah?.kode_sampah || "-"} ·{" "}
                  {item.jenis_sampah?.nama_sampah || "Sampah"} (
                  {item.jumlah_satuan || kg(Number(item.berat_kg))})
                </Text>
                <View style={styles.itemFoot}>
                  <Text style={styles.itemSub}>
                    {item.no_transaksi} ·{" "}
                    {formatTanggalJamIndo(item.tanggal_setor)}
                  </Text>
                  <Lencana
                    teksLabel={
                      isMenunggu
                        ? "Menunggu Verifikasi"
                        : isDitolak
                          ? "Ditolak"
                          : "Terverifikasi"
                    }
                    varian={
                      isMenunggu ? "kuning" : isDitolak ? "merah" : "hijau"
                    }
                  />
                </View>
              </Kartu>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  header: {
    padding: spasi.lg,
    paddingBottom: spasi.sm,
    gap: spasi.sm,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  filterRow: {
    flexDirection: "row",
    gap: spasi.xs,
  },
  chip: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.card,
    alignItems: "center",
    justifyContent: "center",
  },
  chipAktif: {
    backgroundColor: warna.green,
    borderColor: warna.green,
  },
  chipTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  chipTeksAktif: {
    color: warna.white,
  },
  statRow: {
    flexDirection: "row",
    gap: spasi.md,
  },
  statLabel: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  statVal: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  pad: {
    paddingHorizontal: spasi.lg,
  },
  listContent: {
    paddingHorizontal: spasi.lg,
    paddingBottom: 24,
  },
  itemCard: {
    marginBottom: spasi.sm,
  },
  itemHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spasi.sm,
  },
  itemNama: {
    flex: 1,
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
  itemRp: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  itemMeta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  itemFoot: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spasi.xs,
  },
  itemSub: {
    fontSize: teks.micro,
    color: warna.inkMuted,
  },
});
