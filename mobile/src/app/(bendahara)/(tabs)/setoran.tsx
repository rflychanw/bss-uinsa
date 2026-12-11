import { FlashList } from "@shopify/flash-list";
import { formatTanggalJamIndo, kg, rp } from "@shared/format";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useSetoranMenungguInfinite,
  useVerifikasiSetoran,
  type SetoranMenungguItem,
} from "../../../features/bendahara/queries";
import { formatPesanError } from "../../../lib/pesanError";
import { useSesi } from "../../../providers/SesiProvider";
import {
  Dialog,
  ErrorState,
  Kartu,
  Kerangka,
  KosongState,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../../ui";

export default function BendaharaSetoranScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const query = useSetoranMenungguInfinite();
  const mutasi = useVerifikasiSetoran(profil?.id);
  const [konfirm, setKonfirm] = useState<{
    item: SetoranMenungguItem;
    aksi: "terverifikasi" | "ditolak";
  } | null>(null);

  const daftar = useMemo(
    () => query.data?.pages.flat() ?? [],
    [query.data]
  );

  const handleKonfirmasi = async () => {
    if (!konfirm) return;
    try {
      await mutasi.mutateAsync({
        setoranId: konfirm.item.id,
        statusBaru: konfirm.aksi,
      });
      tampilkanToast(
        konfirm.aksi === "terverifikasi"
          ? `Setoran ${konfirm.item.no_transaksi} diverifikasi.`
          : `Setoran ${konfirm.item.no_transaksi} ditolak.`,
        "sukses"
      );
      setKonfirm(null);
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.judul}>Verifikasi Setoran</Text>
        <Text style={styles.sub}>
          Setujui setoran dari petugas agar masuk ke saldo valid nasabah.
        </Text>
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
          data={daftar}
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
                judul="Tidak Ada Antrean Setoran"
                keterangan="Semua setoran yang dicatat petugas sudah diverifikasi."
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
            <Kartu style={styles.itemCard}>
              <View style={styles.itemHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemNama}>
                    {item.nasabah?.users?.nama_lengkap || "Nasabah"} (
                    {item.nasabah?.no_buku_tabungan || "-"})
                  </Text>
                  <Text style={styles.meta}>
                    {item.jenis_sampah?.kode_sampah || "-"} ·{" "}
                    {item.jenis_sampah?.nama_sampah || "Sampah"} (
                    {item.jumlah_satuan || kg(Number(item.berat_kg))})
                  </Text>
                </View>
                <Text style={styles.nominal}>
                  {rp(Number(item.estimasi_nilai_total))}
                </Text>
              </View>
              <Text style={styles.meta}>
                {item.no_transaksi} · {formatTanggalJamIndo(item.tanggal_setor)}{" "}
                · Petugas: {item.petugas?.nama_lengkap || "-"}
              </Text>
              <View style={styles.aksiRow}>
                <Tombol
                  judul="Tolak"
                  varian="bahaya"
                  onPress={() =>
                    setKonfirm({ item, aksi: "ditolak" })
                  }
                  butuhOnline
                  style={{ flex: 1 }}
                />
                <Tombol
                  judul="Verifikasi"
                  onPress={() =>
                    setKonfirm({ item, aksi: "terverifikasi" })
                  }
                  butuhOnline
                  style={{ flex: 1 }}
                />
              </View>
            </Kartu>
          )}
        />
      )}

      <Dialog
        tampil={Boolean(konfirm)}
        judul={
          konfirm?.aksi === "terverifikasi"
            ? "Verifikasi Setoran"
            : "Tolak Setoran"
        }
        pesan={
          konfirm?.aksi === "terverifikasi"
            ? `Verifikasi setoran ${konfirm?.item.no_transaksi || ""} senilai ${rp(Number(konfirm?.item.estimasi_nilai_total ?? 0))} agar masuk ke saldo nasabah?`
            : `Tolak setoran ${konfirm?.item.no_transaksi || ""}?`
        }
        teksKonfirmasi={
          konfirm?.aksi === "terverifikasi" ? "Ya, Verifikasi" : "Ya, Tolak"
        }
        bahaya={konfirm?.aksi === "ditolak"}
        loading={mutasi.isPending}
        onBatal={() => setKonfirm(null)}
        onKonfirmasi={handleKonfirmasi}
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
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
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
    alignItems: "flex-start",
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
  nominal: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  aksiRow: {
    flexDirection: "row",
    gap: spasi.sm,
    marginTop: spasi.xs,
  },
});
