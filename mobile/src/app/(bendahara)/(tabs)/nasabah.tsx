import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { formatMetodePenarikan } from "@shared/aturan";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useDaftarNasabahInfinite,
  useDetailMutasiNasabah,
  type NasabahTabunganRow,
} from "../../../features/bendahara/queries";
import {
  ErrorState,
  Input,
  Kartu,
  Kerangka,
  KosongState,
  Lencana,
  radius,
  spasi,
  teks,
  warna,
} from "../../../ui";

export default function BendaharaNasabahScreen() {
  const [cari, setCari] = useState("");
  const [cariDeb, setCariDeb] = useState("");
  const [filter, setFilter] = useState<"semua" | "aktif" | "tidak_aktif">(
    "semua"
  );
  const [terpilih, setTerpilih] = useState<NasabahTabunganRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setCariDeb(cari), 300);
    return () => clearTimeout(t);
  }, [cari]);

  const query = useDaftarNasabahInfinite(cariDeb, filter);
  const detailQuery = useDetailMutasiNasabah(terpilih?.nasabah_id);

  const list = useMemo(() => query.data?.pages.flat() ?? [], [query.data]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.judul}>Tabungan Nasabah</Text>

        <Input
          value={cari}
          onChangeText={setCari}
          placeholder="Cari nama, no. buku, atau email…"
          kiri={
            <Ionicons name="search-outline" size={20} color={warna.inkMuted} />
          }
        />

        <View style={styles.filterRow}>
          {(
            [
              { id: "semua", label: "Semua" },
              { id: "aktif", label: "Aktif Menyetor" },
              { id: "tidak_aktif", label: "Pasif (>30h)" },
            ] as const
          ).map((f) => (
            <Pressable
              key={f.id}
              onPress={() => setFilter(f.id)}
              style={[styles.chip, filter === f.id && styles.chipAktif]}
            >
              <Text
                style={[
                  styles.chipTeks,
                  filter === f.id && styles.chipTeksAktif,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {query.isLoading ? (
        <View style={styles.pad}>
          <Kartu>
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
          data={list}
          keyExtractor={(item) => item.nasabah_id}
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
                judul="Nasabah Tidak Ditemukan"
                keterangan="Coba ubah kata kunci pencarian atau filter."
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
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setTerpilih(item)}
              style={styles.rowCard}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.itemNama}>{item.nama_lengkap}</Text>
                <Text style={styles.meta}>
                  {item.no_buku_tabungan} · {kg(Number(item.total_berat_semua_kg))}
                </Text>
                <Lencana
                  teksLabel={item.is_aktif_menyetor ? "Aktif" : "Pasif"}
                  varian={item.is_aktif_menyetor ? "hijau" : "kuning"}
                />
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Text style={styles.nominal}>
                  {rp(Number(item.saldo_tersedia))}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={warna.inkMuted}
                />
              </View>
            </Pressable>
          )}
        />
      )}

      <Modal
        visible={Boolean(terpilih)}
        animationType="slide"
        onRequestClose={() => setTerpilih(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalJudul}>
              {terpilih?.nama_lengkap || "Detail Nasabah"}
            </Text>
            <Pressable onPress={() => setTerpilih(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>

          {terpilih ? (
            <ScrollView contentContainerStyle={styles.modalScroll}>
              <Kartu varian="hijau">
                <Text style={styles.meta}>
                  {terpilih.no_buku_tabungan} · {terpilih.email}
                </Text>
                <Text style={styles.saldoBesar}>
                  {rp(Number(terpilih.saldo_tersedia))}
                </Text>
                <Text style={styles.meta}>
                  Kredit: {rp(Number(terpilih.total_kredit_valid))} · Debet:{" "}
                  {rp(Number(terpilih.total_debet_selesai))}
                </Text>
                <Text style={styles.meta}>
                  Total Sampah: {kg(Number(terpilih.total_berat_semua_kg))} ·
                  Terakhir setor: {formatTanggalIndo(terpilih.terakhir_setor_at)}
                </Text>
              </Kartu>

              {detailQuery.isLoading ? (
                <Kartu>
                  <Kerangka height={44} />
                  <Kerangka height={44} />
                </Kartu>
              ) : detailQuery.isError ? (
                <Kartu>
                  <ErrorState
                    error={detailQuery.error}
                    onCobaLagi={() => detailQuery.refetch()}
                  />
                </Kartu>
              ) : (
                <>
                  <Kartu>
                    <Text style={styles.modalJudul}>10 Setoran Terakhir</Text>
                    {detailQuery.data?.setoran.length === 0 ? (
                      <Text style={styles.meta}>Belum ada setoran.</Text>
                    ) : (
                      detailQuery.data?.setoran.map((s) => (
                        <View key={s.id} style={styles.mutasiRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.mutasiJudul}>
                              {s.jenis_sampah?.nama_sampah || "Sampah"} (
                              {kg(Number(s.berat_kg))})
                            </Text>
                            <Text style={styles.meta}>
                              {s.no_transaksi} ·{" "}
                              {formatTanggalIndo(s.tanggal_setor)}
                            </Text>
                          </View>
                          <Text style={styles.nominal}>
                            +{rp(Number(s.nilai_realisasi ?? s.estimasi_nilai_total))}
                          </Text>
                        </View>
                      ))
                    )}
                  </Kartu>

                  <Kartu>
                    <Text style={styles.modalJudul}>10 Penarikan Terakhir</Text>
                    {detailQuery.data?.penarikan.length === 0 ? (
                      <Text style={styles.meta}>Belum ada penarikan.</Text>
                    ) : (
                      detailQuery.data?.penarikan.map((p) => (
                        <View key={p.id} style={styles.mutasiRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.mutasiJudul}>
                              {formatMetodePenarikan(p.metode)} ({p.status})
                            </Text>
                            <Text style={styles.meta}>
                              {p.no_penarikan} ·{" "}
                              {formatTanggalIndo(p.tanggal_pengajuan)}
                            </Text>
                          </View>
                          <Text style={styles.keluarTeks}>
                            -{rp(Number(p.nominal))}
                          </Text>
                        </View>
                      ))
                    )}
                  </Kartu>
                </>
              )}
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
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
  filterRow: {
    flexDirection: "row",
    gap: spasi.xs,
  },
  chip: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.card,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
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
  pad: {
    paddingHorizontal: spasi.lg,
  },
  listContent: {
    paddingHorizontal: spasi.lg,
    paddingBottom: 24,
  },
  rowCard: {
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    padding: spasi.md,
    marginBottom: spasi.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  itemNama: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
  meta: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  nominal: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  keluarTeks: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.red,
    fontVariant: ["tabular-nums"],
  },
  modalSafe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spasi.lg,
    backgroundColor: warna.paper2,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  modalJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  modalScroll: {
    padding: spasi.lg,
    gap: spasi.md,
    paddingBottom: 32,
  },
  saldoBesar: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  mutasiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spasi.sm,
    paddingVertical: spasi.xs,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  mutasiJudul: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
});
