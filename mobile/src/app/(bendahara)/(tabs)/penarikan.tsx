import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import {
  formatMetodePenarikan,
  minimalPenarikanUntukMetode,
} from "@shared/aturan";
import { formatTanggalJamIndo, rp } from "@shared/format";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useCatatPenarikanLangsung,
  usePenarikanBendaharaInfinite,
  useValidasiPenarikan,
  type PenarikanBendaharaItem,
} from "../../../features/bendahara/queries";
import { useCariNasabahAktif } from "../../../features/petugas/queries";
import { formatPesanError } from "../../../lib/pesanError";
import { useSesi } from "../../../providers/SesiProvider";
import {
  Dialog,
  ErrorState,
  Input,
  InputUang,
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
} from "../../../ui";

type MetodeLangsung = "tunai" | "bank" | "ewallet";

export default function BendaharaPenarikanScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const [segmen, setSegmen] = useState<"menunggu" | "riwayat">("menunggu");
  const query = usePenarikanBendaharaInfinite(segmen);
  const validasiMut = useValidasiPenarikan(profil?.id);
  const langsungMut = useCatatPenarikanLangsung(profil?.id);

  const [konfirm, setKonfirm] = useState<{
    item: PenarikanBendaharaItem;
    aksi: "selesai" | "ditolak";
  } | null>(null);

  // Modal Tarik Langsung Loket
  const [bukaLangsung, setBukaLangsung] = useState(false);
  const [cari, setCari] = useState("");
  const [cariDeb, setCariDeb] = useState("");
  const [nasabahTerpilih, setNasabahTerpilih] = useState<{
    id: string;
    nama: string;
    nomor: string;
    saldo: number;
  } | null>(null);
  const [metode, setMetode] = useState<MetodeLangsung>("tunai");
  const [nominal, setNominal] = useState(2000);
  const [tujuan, setTujuan] = useState("");
  const [catatan, setCatatan] = useState("Penarikan langsung di loket bendahara");

  useEffect(() => {
    const t = setTimeout(() => setCariDeb(cari), 300);
    return () => clearTimeout(t);
  }, [cari]);

  const nasabahQuery = useCariNasabahAktif(cariDeb);

  const daftar = useMemo(
    () => query.data?.pages.flat() ?? [],
    [query.data]
  );

  const handleKonfirmasiValidasi = async () => {
    if (!konfirm) return;
    try {
      await validasiMut.mutateAsync({
        penarikanId: konfirm.item.id,
        statusBaru: konfirm.aksi,
      });
      tampilkanToast(
        konfirm.aksi === "selesai"
          ? `Penarikan ${konfirm.item.no_penarikan} diselesaikan.`
          : `Penarikan ${konfirm.item.no_penarikan} ditolak.`,
        "sukses"
      );
      setKonfirm(null);
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  const handleSimpanLangsung = async () => {
    if (!nasabahTerpilih) {
      tampilkanToast("Pilih nasabah terlebih dahulu.", "error");
      return;
    }
    const min = minimalPenarikanUntukMetode(metode);
    if (nominal < min) {
      tampilkanToast(`Minimal penarikan metode ini ${rp(min)}.`, "error");
      return;
    }
    if (nominal > nasabahTerpilih.saldo) {
      tampilkanToast(
        `Saldo tidak mencukupi (tersedia ${rp(nasabahTerpilih.saldo)}).`,
        "error"
      );
      return;
    }
    const tujuanFinal =
      metode === "tunai"
        ? "Tunai di Loket Bendahara"
        : tujuan.trim() ||
          (metode === "ewallet" ? "E-Wallet Nasabah" : "Rekening Bank Nasabah");

    try {
      const no = await langsungMut.mutateAsync({
        nasabahId: nasabahTerpilih.id,
        nominal,
        metode,
        tujuan: tujuanFinal,
        catatan,
      });
      tampilkanToast(`Penarikan ${no} dicatat selesai.`, "sukses");
      setBukaLangsung(false);
      setNasabahTerpilih(null);
      setCari("");
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View style={styles.headTop}>
          <Text style={styles.judul}>Penarikan Saldo</Text>
          <Pressable
            onPress={() => setBukaLangsung(true)}
            style={styles.btnTambah}
          >
            <Ionicons name="add" size={18} color={warna.white} />
            <Text style={styles.btnTambahTeks}>Tarik Loket</Text>
          </Pressable>
        </View>

        <View style={styles.segRow}>
          <Pressable
            onPress={() => setSegmen("menunggu")}
            style={[
              styles.segBtn,
              segmen === "menunggu" && styles.segBtnAktif,
            ]}
          >
            <Text
              style={[
                styles.segTeks,
                segmen === "menunggu" && styles.segTeksAktif,
              ]}
            >
              Menunggu
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSegmen("riwayat")}
            style={[styles.segBtn, segmen === "riwayat" && styles.segBtnAktif]}
          >
            <Text
              style={[
                styles.segTeks,
                segmen === "riwayat" && styles.segTeksAktif,
              ]}
            >
              Riwayat
            </Text>
          </Pressable>
        </View>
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
                judul={
                  segmen === "menunggu"
                    ? "Tidak Ada Antrean Penarikan"
                    : "Belum Ada Riwayat Penarikan"
                }
                keterangan={
                  segmen === "menunggu"
                    ? "Semua pengajuan pencairan telah diproses."
                    : "Belum ada penarikan yang selesai atau ditolak."
                }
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
            const isMenunggu = item.status === "menunggu";
            const isDitolak = item.status === "ditolak";
            return (
              <Kartu style={styles.itemCard}>
                <View style={styles.itemHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemNama}>
                      {item.nasabah?.users?.nama_lengkap || "Nasabah"} (
                      {item.nasabah?.no_buku_tabungan || "-"})
                    </Text>
                    <Text style={styles.meta}>
                      {item.no_penarikan} ·{" "}
                      {formatTanggalJamIndo(item.tanggal_pengajuan)}
                    </Text>
                  </View>
                  <Text style={styles.nominal}>{rp(Number(item.nominal))}</Text>
                </View>

                <Text style={styles.meta}>
                  {formatMetodePenarikan(item.metode)} · {item.tujuan_pencairan}
                </Text>
                {item.catatan ? (
                  <Text style={styles.meta}>Catatan: {item.catatan}</Text>
                ) : null}

                {isMenunggu ? (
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
                      judul="Selesaikan"
                      onPress={() =>
                        setKonfirm({ item, aksi: "selesai" })
                      }
                      butuhOnline
                      style={{ flex: 1 }}
                    />
                  </View>
                ) : (
                  <Lencana
                    teksLabel={isDitolak ? "Ditolak" : "Selesai"}
                    varian={isDitolak ? "merah" : "hijau"}
                  />
                )}
              </Kartu>
            );
          }}
        />
      )}

      <Dialog
        tampil={Boolean(konfirm)}
        judul={
          konfirm?.aksi === "selesai"
            ? "Selesaikan Penarikan"
            : "Tolak Penarikan"
        }
        pesan={
          konfirm?.aksi === "selesai"
            ? `Tandai penarikan ${konfirm?.item.no_penarikan || ""} sebesar ${rp(Number(konfirm?.item.nominal ?? 0))} sebagai selesai?`
            : `Tolak pengajuan penarikan ${konfirm?.item.no_penarikan || ""}?`
        }
        teksKonfirmasi={
          konfirm?.aksi === "selesai" ? "Ya, Selesaikan" : "Ya, Tolak"
        }
        bahaya={konfirm?.aksi === "ditolak"}
        loading={validasiMut.isPending}
        onBatal={() => setKonfirm(null)}
        onKonfirmasi={handleKonfirmasiValidasi}
      />

      <Modal
        visible={bukaLangsung}
        animationType="slide"
        onRequestClose={() => setBukaLangsung(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalJudul}>Catat Penarikan Loket</Text>
            <Pressable onPress={() => setBukaLangsung(false)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <Kartu>
              <View style={styles.headTop}>
                <Text style={styles.subjudul}>1. Pilih Nasabah</Text>
                {nasabahTerpilih ? (
                  <Pressable onPress={() => setNasabahTerpilih(null)}>
                    <Text style={styles.gantiTeks}>Ganti</Text>
                  </Pressable>
                ) : null}
              </View>

              {nasabahTerpilih ? (
                <View style={styles.terpilihBox}>
                  <Text style={styles.itemNama}>
                    {nasabahTerpilih.nama} ({nasabahTerpilih.nomor})
                  </Text>
                  <Text style={styles.meta}>
                    Saldo tersedia: {rp(nasabahTerpilih.saldo)}
                  </Text>
                </View>
              ) : (
                <>
                  <Input
                    value={cari}
                    onChangeText={setCari}
                    placeholder="Cari nama atau no. buku…"
                  />
                  {(nasabahQuery.data || []).slice(0, 6).map((n) => (
                    <Pressable
                      key={n.nasabah_id}
                      onPress={() =>
                        setNasabahTerpilih({
                          id: n.nasabah_id,
                          nama: n.nama_lengkap,
                          nomor: n.no_buku_tabungan,
                          saldo: Number(n.saldo_tersedia),
                        })
                      }
                      style={styles.nasabahRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemNama}>{n.nama_lengkap}</Text>
                        <Text style={styles.meta}>{n.no_buku_tabungan}</Text>
                      </View>
                      <Text style={styles.nominal}>
                        {rp(Number(n.saldo_tersedia))}
                      </Text>
                    </Pressable>
                  ))}
                </>
              )}
            </Kartu>

            <Kartu>
              <Text style={styles.subjudul}>2. Detail Pencairan</Text>
              <View style={styles.segRow}>
                {(["tunai", "ewallet", "bank"] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setMetode(m);
                      const min = minimalPenarikanUntukMetode(m);
                      setNominal((prev) => (prev < min ? min : prev));
                    }}
                    style={[
                      styles.segBtn,
                      metode === m && styles.segBtnAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segTeks,
                        metode === m && styles.segTeksAktif,
                      ]}
                    >
                      {m === "tunai"
                        ? "Tunai"
                        : m === "ewallet"
                          ? "E-Wallet"
                          : "Bank"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <InputUang
                label={`Nominal (Min. ${rp(minimalPenarikanUntukMetode(metode))})`}
                nilai={nominal}
                onChangeNilai={setNominal}
              />

              {metode !== "tunai" ? (
                <Input
                  label={
                    metode === "ewallet"
                      ? "Nama E-Wallet & No. HP"
                      : "Nama Bank & No. Rekening"
                  }
                  value={tujuan}
                  onChangeText={setTujuan}
                  placeholder={
                    metode === "ewallet"
                      ? "DANA - 0812…"
                      : "BSI - 7182…"
                  }
                />
              ) : null}

              <Input
                label="Catatan"
                value={catatan}
                onChangeText={setCatatan}
              />

              <Tombol
                judul="Catat & Selesaikan Penarikan"
                onPress={handleSimpanLangsung}
                loading={langsungMut.isPending}
                butuhOnline
              />
            </Kartu>
          </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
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
  headTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  btnTambah: {
    minHeight: 40,
    paddingHorizontal: spasi.md,
    borderRadius: radius.pill,
    backgroundColor: warna.green,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  btnTambahTeks: {
    color: warna.white,
    fontSize: teks.micro,
    fontWeight: "700",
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
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  gantiTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.green,
  },
  terpilihBox: {
    backgroundColor: warna.greenSoft,
    borderWidth: 1,
    borderColor: "#b8dfc0",
    borderRadius: radius.sm,
    padding: spasi.md,
    gap: 2,
  },
  nasabahRow: {
    minHeight: 50,
    paddingVertical: spasi.sm,
    paddingHorizontal: spasi.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
});
