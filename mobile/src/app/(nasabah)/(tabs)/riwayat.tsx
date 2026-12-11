import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { formatMetodePenarikan } from "@shared/aturan";
import { formatTanggalIndo, formatTanggalJamIndo, kg, rp } from "@shared/format";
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
  useRiwayatPenarikanInfinite,
  useRiwayatSetoranInfinite,
  type PenarikanRingkas,
  type SetoranDenganJenis,
} from "../../../features/nasabah/queries";
import { useSesi } from "../../../providers/SesiProvider";
import {
  ErrorState,
  Kartu,
  Kerangka,
  KosongState,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  warna,
} from "../../../ui";

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function buatDaftarBulan(): { key: string; label: string }[] {
  const hasil: { key: string; label: string }[] = [
    { key: "semua", label: "Semua Bulan" },
  ];
  const now = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = `${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`;
    hasil.push({ key, label });
  }
  return hasil;
}

type DetailItem =
  | { tipe: "setoran"; data: SetoranDenganJenis }
  | { tipe: "penarikan"; data: PenarikanRingkas };

export default function NasabahRiwayatScreen() {
  const { nasabah } = useSesi();
  const [segmen, setSegmen] = useState<"setoran" | "penarikan">("setoran");
  const [bulanKey, setBulanKey] = useState("semua");
  const [statusSetoran, setStatusSetoran] = useState<
    "semua" | "terverifikasi" | "menunggu_verifikasi"
  >("semua");
  const [detail, setDetail] = useState<DetailItem | null>(null);

  const bulanOptions = useMemo(() => buatDaftarBulan(), []);

  const setoranQuery = useRiwayatSetoranInfinite(
    nasabah?.id,
    bulanKey,
    statusSetoran
  );
  const penarikanQuery = useRiwayatPenarikanInfinite(nasabah?.id, bulanKey);

  const daftarSetoran = useMemo(
    () => setoranQuery.data?.pages.flat() ?? [],
    [setoranQuery.data]
  );
  const daftarPenarikan = useMemo(
    () => penarikanQuery.data?.pages.flat() ?? [],
    [penarikanQuery.data]
  );

  const aktifQuery = segmen === "setoran" ? setoranQuery : penarikanQuery;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.headerWrap}>
        <Text style={styles.judul}>Riwayat Transaksi</Text>

        <View style={styles.segRow}>
          <Pressable
            onPress={() => setSegmen("setoran")}
            style={[styles.segBtn, segmen === "setoran" && styles.segBtnAktif]}
          >
            <Text
              style={[
                styles.segTeks,
                segmen === "setoran" && styles.segTeksAktif,
              ]}
            >
              Setoran
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSegmen("penarikan")}
            style={[
              styles.segBtn,
              segmen === "penarikan" && styles.segBtnAktif,
            ]}
          >
            <Text
              style={[
                styles.segTeks,
                segmen === "penarikan" && styles.segTeksAktif,
              ]}
            >
              Penarikan
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {bulanOptions.map((b) => (
            <Pressable
              key={b.key}
              onPress={() => setBulanKey(b.key)}
              style={[
                styles.chip,
                bulanKey === b.key && styles.chipAktif,
              ]}
            >
              <Text
                style={[
                  styles.chipTeks,
                  bulanKey === b.key && styles.chipTeksAktif,
                ]}
              >
                {b.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {segmen === "setoran" ? (
          <View style={styles.statusRow}>
            {(
              [
                { id: "semua", label: "Semua" },
                { id: "terverifikasi", label: "Terverifikasi" },
                { id: "menunggu_verifikasi", label: "Menunggu" },
              ] as const
            ).map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setStatusSetoran(s.id)}
                style={[
                  styles.statusBtn,
                  statusSetoran === s.id && styles.statusBtnAktif,
                ]}
              >
                <Text
                  style={[
                    styles.statusTeks,
                    statusSetoran === s.id && styles.statusTeksAktif,
                  ]}
                >
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {aktifQuery.isLoading ? (
        <View style={styles.paddingBox}>
          <Kartu>
            <Kerangka height={56} />
            <Kerangka height={56} />
            <Kerangka height={56} />
          </Kartu>
        </View>
      ) : aktifQuery.isError ? (
        <View style={styles.paddingBox}>
          <Kartu>
            <ErrorState
              error={aktifQuery.error}
              onCobaLagi={() => aktifQuery.refetch()}
            />
          </Kartu>
        </View>
      ) : segmen === "setoran" ? (
        <FlashList
          data={daftarSetoran}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={setoranQuery.isRefetching}
          onRefresh={() => setoranQuery.refetch()}
          onEndReached={() => {
            if (setoranQuery.hasNextPage && !setoranQuery.isFetchingNextPage) {
              setoranQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <Kartu>
              <KosongState
                judul="Belum Ada Setoran"
                keterangan="Belum ada transaksi setoran pada filter ini."
              />
            </Kartu>
          }
          ListFooterComponent={
            setoranQuery.isFetchingNextPage ? (
              <ActivityIndicator
                style={{ paddingVertical: 16 }}
                color={warna.green}
              />
            ) : null
          }
          renderItem={({ item }) => {
            const nilai = Number(
              item.nilai_realisasi ?? item.estimasi_nilai_total
            );
            const isMenunggu = item.status_verifikasi === "menunggu_verifikasi";
            const isDitolak = item.status_verifikasi === "ditolak";
            return (
              <Pressable
                onPress={() => setDetail({ tipe: "setoran", data: item })}
                style={styles.itemCard}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.itemJudul}>
                    {item.jenis_sampah?.nama_sampah || "Setoran Sampah"}
                  </Text>
                  <Text style={styles.itemSub}>
                    {formatTanggalIndo(item.tanggal_setor)} · {item.no_transaksi}
                  </Text>
                  <Text style={styles.itemSub}>
                    {item.jumlah_satuan || kg(Number(item.berat_kg))}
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
                <View style={styles.itemKanan}>
                  <Text style={styles.nilaiMasuk}>+{rp(nilai)}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={warna.inkMuted}
                  />
                </View>
              </Pressable>
            );
          }}
        />
      ) : (
        <FlashList
          data={daftarPenarikan}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={penarikanQuery.isRefetching}
          onRefresh={() => penarikanQuery.refetch()}
          onEndReached={() => {
            if (
              penarikanQuery.hasNextPage &&
              !penarikanQuery.isFetchingNextPage
            ) {
              penarikanQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <Kartu>
              <KosongState
                judul="Belum Ada Penarikan"
                keterangan="Belum ada riwayat penarikan pada filter ini."
              />
            </Kartu>
          }
          ListFooterComponent={
            penarikanQuery.isFetchingNextPage ? (
              <ActivityIndicator
                style={{ paddingVertical: 16 }}
                color={warna.green}
              />
            ) : null
          }
          renderItem={({ item }) => {
            const isMenunggu = item.status === "menunggu";
            const isDitolak = item.status === "ditolak";
            return (
              <Pressable
                onPress={() => setDetail({ tipe: "penarikan", data: item })}
                style={styles.itemCard}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.itemJudul}>
                    {formatMetodePenarikan(item.metode)}
                  </Text>
                  <Text style={styles.itemSub}>
                    {formatTanggalIndo(item.tanggal_pengajuan)} ·{" "}
                    {item.no_penarikan}
                  </Text>
                  {item.tujuan_pencairan ? (
                    <Text style={styles.itemSub} numberOfLines={1}>
                      {item.tujuan_pencairan}
                    </Text>
                  ) : null}
                  <Lencana
                    teksLabel={
                      isMenunggu
                        ? "Menunggu Validasi"
                        : isDitolak
                          ? "Ditolak"
                          : "Selesai"
                    }
                    varian={
                      isMenunggu ? "kuning" : isDitolak ? "merah" : "hijau"
                    }
                  />
                </View>
                <View style={styles.itemKanan}>
                  <Text style={styles.nilaiKeluar}>
                    -{rp(Number(item.nominal))}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={warna.inkMuted}
                  />
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <Modal
        visible={Boolean(detail)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetail(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setDetail(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalJudul}>
              {detail?.tipe === "setoran"
                ? "Detail Setoran"
                : "Detail Penarikan"}
            </Text>

            {detail?.tipe === "setoran" ? (
              <View style={styles.detailList}>
                <Text style={styles.detailRow}>
                  No. Transaksi: {detail.data.no_transaksi}
                </Text>
                <Text style={styles.detailRow}>
                  Tanggal: {formatTanggalJamIndo(detail.data.tanggal_setor)}
                </Text>
                <Text style={styles.detailRow}>
                  Jenis: {detail.data.jenis_sampah?.nama_sampah || "-"} (
                  {detail.data.jenis_sampah?.kode_sampah || "-"})
                </Text>
                <Text style={styles.detailRow}>
                  Berat / Satuan:{" "}
                  {detail.data.jumlah_satuan || kg(Number(detail.data.berat_kg))}
                </Text>
                <Text style={styles.detailRow}>
                  Harga Saat Setor:{" "}
                  {rp(Number(detail.data.harga_satuan_saat_setor))}
                </Text>
                <Text style={styles.detailRow}>
                  Nilai:{" "}
                  {rp(
                    Number(
                      detail.data.nilai_realisasi ??
                        detail.data.estimasi_nilai_total
                    )
                  )}
                </Text>
                <Text style={styles.detailRow}>
                  Status Verifikasi: {detail.data.status_verifikasi}
                </Text>
              </View>
            ) : detail?.tipe === "penarikan" ? (
              <View style={styles.detailList}>
                <Text style={styles.detailRow}>
                  No. Penarikan: {detail.data.no_penarikan}
                </Text>
                <Text style={styles.detailRow}>
                  Tanggal Pengajuan:{" "}
                  {formatTanggalJamIndo(detail.data.tanggal_pengajuan)}
                </Text>
                <Text style={styles.detailRow}>
                  Metode: {formatMetodePenarikan(detail.data.metode)}
                </Text>
                <Text style={styles.detailRow}>
                  Tujuan: {detail.data.tujuan_pencairan}
                </Text>
                <Text style={styles.detailRow}>
                  Nominal: {rp(Number(detail.data.nominal))}
                </Text>
                {detail.data.catatan ? (
                  <Text style={styles.detailRow}>
                    Catatan: {detail.data.catatan}
                  </Text>
                ) : null}
                <Text style={styles.detailRow}>
                  Status: {detail.data.status}
                </Text>
              </View>
            ) : null}

            <Tombol
              judul="Tutup"
              varian="sekunder"
              onPress={() => setDetail(null)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  headerWrap: {
    paddingHorizontal: spasi.lg,
    paddingTop: spasi.md,
    paddingBottom: spasi.sm,
    gap: spasi.sm,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  segRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  segBtn: {
    flex: 1,
    minHeight: 48,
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
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  segTeksAktif: {
    color: warna.white,
  },
  filterRow: {
    gap: spasi.sm,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: spasi.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.card,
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
  statusRow: {
    flexDirection: "row",
    gap: spasi.xs,
  },
  statusBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.sm,
    backgroundColor: warna.paper2,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBtnAktif: {
    backgroundColor: warna.greenSoft,
    borderWidth: 1,
    borderColor: warna.green,
  },
  statusTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  statusTeksAktif: {
    color: warna.greenDeep,
  },
  paddingBox: {
    padding: spasi.lg,
  },
  listContent: {
    paddingHorizontal: spasi.lg,
    paddingBottom: 24,
  },
  itemCard: {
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
  itemJudul: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
  itemSub: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  itemKanan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  nilaiMasuk: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  nilaiKeluar: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.red,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 20, 15, 0.52)",
    justifyContent: "center",
    padding: spasi.lg,
  },
  modalCard: {
    backgroundColor: warna.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: warna.border,
    padding: spasi.xl,
    gap: spasi.md,
  },
  modalJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  detailList: {
    gap: 6,
  },
  detailRow: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
});
