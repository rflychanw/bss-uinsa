import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { formatTanggalJamIndo } from "@shared/format";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  usePendaftarMenungguInfinite,
  useSignedUrlsBukti,
  useVerifikasiNasabah,
  type PendaftarMenungguItem,
} from "../../features/petugas/queries";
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
  Tombol,
  useToast,
  warna,
} from "../../ui";

function labelMetodeBayar(m?: string): string {
  if (m === "va") return "VA BSI";
  if (m === "qris") return "QRIS";
  if (m === "tunai") return "Tunai";
  return m || "QRIS";
}

export default function PetugasAktivasiScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const query = usePendaftarMenungguInfinite();
  const mutasi = useVerifikasiNasabah(profil?.id);

  const [terpilih, setTerpilih] = useState<PendaftarMenungguItem | null>(null);
  const [zoomUri, setZoomUri] = useState<string | null>(null);
  const [konfirm, setKonfirm] = useState<{
    item: PendaftarMenungguItem;
    aksi: "aktif" | "ditolak";
  } | null>(null);

  const antrean = useMemo(() => query.data?.pages.flat() ?? [], [query.data]);

  const signedQuery = useSignedUrlsBukti(
    terpilih
      ? [
          terpilih.bukti_bayar_url,
          terpilih.bukti_ig_bss_url,
          terpilih.bukti_ig_lab_url,
        ]
      : []
  );

  const resolveUri = (raw?: string | null) => {
    if (!raw) return null;
    if (raw.startsWith("data:") || raw.startsWith("http")) return raw;
    return signedQuery.data?.[raw] || null;
  };

  const handleKonfirmasi = async () => {
    if (!konfirm) return;
    try {
      await mutasi.mutateAsync({
        nasabahId: konfirm.item.id,
        statusBaru: konfirm.aksi,
      });
      tampilkanToast(
        konfirm.aksi === "aktif"
          ? `Akun ${konfirm.item.users?.nama_lengkap || ""} diaktifkan.`
          : `Pendaftaran ${konfirm.item.users?.nama_lengkap || ""} ditolak.`,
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
        <Text style={styles.judul}>Aktivasi Akun Nasabah</Text>
        <Text style={styles.sub}>
          Periksa bukti pembayaran &amp; follow IG pendaftar baru sebelum
          mengaktifkan rekening.
        </Text>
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
          data={antrean}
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
                judul="Tidak Ada Antrean Aktivasi"
                keterangan="Semua pendaftaran baru sudah diverifikasi."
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
                <Text style={styles.itemNama}>
                  {item.users?.nama_lengkap || "Pendaftar"}
                </Text>
                <Text style={styles.meta}>
                  {item.no_buku_tabungan} · {item.users?.email || "-"}
                </Text>
                <Text style={styles.meta}>
                  Metode: {labelMetodeBayar(item.metode_bayar_daftar)} ·{" "}
                  {formatTanggalJamIndo(item.created_at)}
                </Text>
                <Lencana teksLabel="Menunggu Verifikasi" varian="kuning" />
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={warna.inkMuted}
              />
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
            <Text style={styles.subjudul}>Periksa Berkas Pendaftar</Text>
            <Pressable onPress={() => setTerpilih(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>

          {terpilih ? (
            <ScrollView contentContainerStyle={styles.modalScroll}>
              <Kartu>
                <Text style={styles.itemNama}>
                  {terpilih.users?.nama_lengkap || "-"}
                </Text>
                <Text style={styles.meta}>
                  No. Buku: {terpilih.no_buku_tabungan}
                </Text>
                <Text style={styles.meta}>
                  Email: {terpilih.users?.email || "-"}
                </Text>
                <Text style={styles.meta}>
                  No. HP: {terpilih.no_hp || "-"}
                </Text>
                <Text style={styles.meta}>
                  Metode Bayar: {labelMetodeBayar(terpilih.metode_bayar_daftar)}
                </Text>
              </Kartu>

              {signedQuery.isLoading ? (
                <Kartu>
                  <Kerangka height={180} />
                  <Kerangka height={180} />
                </Kartu>
              ) : signedQuery.isError ? (
                <Kartu>
                  <ErrorState
                    error={signedQuery.error}
                    onCobaLagi={() => signedQuery.refetch()}
                  />
                </Kartu>
              ) : (
                (
                  [
                    { label: "1. Bukti Pembayaran", raw: terpilih.bukti_bayar_url },
                    {
                      label: "2. Follow IG @bss_uinsa",
                      raw: terpilih.bukti_ig_bss_url,
                    },
                    {
                      label: "3. Follow IG Lab FEBI",
                      raw: terpilih.bukti_ig_lab_url,
                    },
                  ] as const
                ).map((slot) => {
                  const uri = resolveUri(slot.raw);
                  return (
                    <Kartu key={slot.label}>
                      <Text style={styles.subjudul}>{slot.label}</Text>
                      {uri ? (
                        <Pressable onPress={() => setZoomUri(uri)}>
                          <Image
                            source={{ uri }}
                            style={styles.buktiImg}
                            resizeMode="cover"
                          />
                          <Text style={styles.zoomHint}>
                            Ketuk gambar untuk memperbesar
                          </Text>
                        </Pressable>
                      ) : (
                        <Text style={styles.meta}>Tidak ada berkas.</Text>
                      )}
                    </Kartu>
                  );
                })
              )}

              <View style={styles.aksiRow}>
                <Tombol
                  judul="Tolak"
                  varian="bahaya"
                  onPress={() =>
                    setKonfirm({ item: terpilih, aksi: "ditolak" })
                  }
                  butuhOnline
                  style={{ flex: 1 }}
                />
                <Tombol
                  judul="Setujui & Aktifkan"
                  onPress={() => setKonfirm({ item: terpilih, aksi: "aktif" })}
                  butuhOnline
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>

      <Modal
        visible={Boolean(zoomUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomUri(null)}
      >
        <Pressable
          style={styles.zoomBackdrop}
          onPress={() => setZoomUri(null)}
        >
          {zoomUri ? (
            <Image
              source={{ uri: zoomUri }}
              style={styles.zoomImg}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      <Dialog
        tampil={Boolean(konfirm)}
        judul={
          konfirm?.aksi === "aktif"
            ? "Aktifkan Akun Nasabah"
            : "Tolak Pendaftaran"
        }
        pesan={
          konfirm?.aksi === "aktif"
            ? `Aktifkan akun ${konfirm?.item.users?.nama_lengkap || ""} (${konfirm?.item.no_buku_tabungan || ""})?`
            : `Yakin menolak pendaftaran ${konfirm?.item.users?.nama_lengkap || ""}?`
        }
        teksKonfirmasi={
          konfirm?.aksi === "aktif" ? "Ya, Aktifkan" : "Ya, Tolak"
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
    flexDirection: "row",
    alignItems: "center",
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
  buktiImg: {
    width: "100%",
    height: 220,
    borderRadius: radius.sm,
    backgroundColor: warna.paper2,
  },
  zoomHint: {
    fontSize: teks.micro,
    color: warna.green,
    fontWeight: "600",
    marginTop: 4,
  },
  aksiRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  zoomBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: spasi.lg,
  },
  zoomImg: {
    width: "100%",
    height: "85%",
  },
});
