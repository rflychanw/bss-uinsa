import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import type { StatusTahapanType } from "@shared/types";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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
  useBatchPengepulBendaharaInfinite,
  useUpdateTahapPengepul,
  type BatchPengepulBendahara,
} from "../../features/bendahara/queries";
import { formatPesanError } from "../../lib/pesanError";
import { useSesi } from "../../providers/SesiProvider";
import {
  Dialog,
  ErrorState,
  Kartu,
  Kerangka,
  KosongState,
  Lencana,
  radius,
  spasi,
  teks,
  useToast,
  warna,
} from "../../ui";

const TAHAPAN_LIST: { id: StatusTahapanType; label: string }[] = [
  { id: "terkumpul", label: "1. Terkumpul" },
  { id: "dijual_ke_pengepul", label: "2. Dijual ke Pengepul" },
  { id: "uang_diterima", label: "3. Uang Diterima" },
  { id: "disalurkan_ke_nasabah", label: "4. Disalurkan ke Nasabah" },
];

export default function BendaharaPengepulScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const query = useBatchPengepulBendaharaInfinite();
  const mutasi = useUpdateTahapPengepul(profil?.id);

  const [terpilih, setTerpilih] = useState<BatchPengepulBendahara | null>(null);
  const [konfirm, setKonfirm] = useState<{
    batch: BatchPengepulBendahara;
    tahapBaru: StatusTahapanType;
  } | null>(null);

  const batches = useMemo(() => query.data?.pages.flat() ?? [], [query.data]);

  const handleUpdateTahap = async () => {
    if (!konfirm) return;
    try {
      await mutasi.mutateAsync(konfirm);
      tampilkanToast(
        `Tahap batch ${konfirm.batch.no_penjualan} diperbarui.`,
        "sukses"
      );
      setKonfirm(null);
      setTerpilih(null);
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backRow}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={20} color={warna.ink} />
          <Text style={styles.backTeks}>Kembali</Text>
        </Pressable>
        <Text style={styles.judul}>Alur Penjualan Pengepul</Text>
      </View>

      {query.isLoading ? (
        <View style={styles.pad}>
          <Kartu>
            <Kerangka height={64} />
            <Kerangka height={64} />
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
          data={batches}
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
                judul="Belum Ada Batch Penjualan"
                keterangan="Batch penjualan ke pengepul akan tampil di sini."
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
                <View style={styles.headRow}>
                  <Text style={styles.itemNama}>{item.no_penjualan}</Text>
                  <Lencana
                    teksLabel={item.status_tahapan.replace(/_/g, " ")}
                    varian={
                      item.status_tahapan === "disalurkan_ke_nasabah"
                        ? "hijau"
                        : "kuning"
                    }
                  />
                </View>
                <Text style={styles.meta}>
                  {item.nama_pengepul} · {kg(Number(item.total_berat_kg))} ·{" "}
                  {formatTanggalIndo(item.tanggal_penjualan)}
                </Text>
                <Text style={styles.meta}>
                  Diterima: {rp(Number(item.nominal_uang_diterima))} · Kas BSS:{" "}
                  {rp(Number(item.selisih_kas_bss))}
                </Text>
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
            <Text style={styles.subjudul}>
              Detail {terpilih?.no_penjualan || "Batch"}
            </Text>
            <Pressable onPress={() => setTerpilih(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>

          {terpilih ? (
            <ScrollView contentContainerStyle={styles.modalScroll}>
              <Kartu varian="hijau">
                <Text style={styles.itemNama}>{terpilih.nama_pengepul}</Text>
                <Text style={styles.meta}>
                  Total Bobot: {kg(Number(terpilih.total_berat_kg))}
                </Text>
                <Text style={styles.meta}>
                  Nilai Jual: {rp(Number(terpilih.total_nilai_jual))} · Diterima:{" "}
                  {rp(Number(terpilih.nominal_uang_diterima))}
                </Text>
                <Text style={styles.meta}>
                  Disalurkan: {rp(Number(terpilih.total_disalurkan))} · Kas BSS:{" "}
                  {rp(Number(terpilih.selisih_kas_bss))}
                </Text>
              </Kartu>

              <Kartu>
                <Text style={styles.subjudul}>Perbarui Tahapan Batch</Text>
                {TAHAPAN_LIST.map((t) => {
                  const aktif = terpilih.status_tahapan === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      disabled={aktif}
                      onPress={() =>
                        setKonfirm({ batch: terpilih, tahapBaru: t.id })
                      }
                      style={[
                        styles.tahapBtn,
                        aktif && styles.tahapBtnAktif,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tahapTeks,
                          aktif && styles.tahapTeksAktif,
                        ]}
                      >
                        {t.label} {aktif ? "(Saat Ini)" : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </Kartu>

              <Kartu>
                <Text style={styles.subjudul}>
                  Proporsi Hak Nasabah ({terpilih.penyaluran_nasabah.length})
                </Text>
                {terpilih.penyaluran_nasabah.length === 0 ? (
                  <Text style={styles.meta}>
                    Belum ada rincian penyaluran nasabah.
                  </Text>
                ) : (
                  terpilih.penyaluran_nasabah.map((p) => (
                    <View key={p.id} style={styles.propRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.propNama}>
                          {p.nasabah?.users?.nama_lengkap || "Nasabah"} (
                          {p.nasabah?.no_buku_tabungan || "-"})
                        </Text>
                        <Text style={styles.meta}>
                          Proporsi {Number(p.proporsi_persen).toFixed(1)}% ·{" "}
                          {p.status_penyaluran}
                        </Text>
                      </View>
                      <Text style={styles.propRp}>
                        {rp(Number(p.nominal_hak_nasabah))}
                      </Text>
                    </View>
                  ))
                )}
              </Kartu>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>

      <Dialog
        tampil={Boolean(konfirm)}
        judul="Perbarui Tahapan Batch"
        pesan={`Ubah status batch ${konfirm?.batch.no_penjualan || ""} menjadi "${konfirm?.tahapBaru.replace(/_/g, " ") || ""}"?`}
        teksKonfirmasi="Ya, Perbarui"
        loading={mutasi.isPending}
        onBatal={() => setKonfirm(null)}
        onKonfirmasi={handleUpdateTahap}
      />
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
    gap: spasi.xs,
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
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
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
  },
  headRow: {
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
    lineHeight: 18,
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
  modalScroll: {
    padding: spasi.lg,
    gap: spasi.md,
    paddingBottom: 32,
  },
  tahapBtn: {
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    paddingHorizontal: spasi.md,
    justifyContent: "center",
  },
  tahapBtnAktif: {
    backgroundColor: warna.greenSoft,
    borderColor: warna.green,
  },
  tahapTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  tahapTeksAktif: {
    color: warna.greenDeep,
  },
  propRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spasi.sm,
    paddingVertical: spasi.xs,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  propNama: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  propRp: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.greenDeep,
  },
});
