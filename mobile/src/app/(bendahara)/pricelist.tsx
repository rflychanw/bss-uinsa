import { Ionicons } from "@expo/vector-icons";
import { formatTanggalIndo, rp, toYmdWib } from "@shared/format";
import {
  buatKodeSampahOtomatis,
  hariIniYmdWib,
  KELOMPOK_JENIS_DEFAULT,
} from "@shared/pricelist";
import type { VPricelistAktifRow } from "@shared/types";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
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
  useTambahJenisSampah,
  useUpdateHargaPricelist,
} from "../../features/bendahara/queries";
import { usePricelistAktif } from "../../features/pricelist/queries";
import { formatPesanError } from "../../lib/pesanError";
import { useSesi } from "../../providers/SesiProvider";
import {
  ErrorState,
  Input,
  InputUang,
  Kartu,
  Kerangka,
  Layar,
  radius,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

export default function BendaharaPricelistScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const {
    data: pricelist = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = usePricelistAktif();
  const updateMut = useUpdateHargaPricelist(profil?.id);
  const tambahMut = useTambahJenisSampah(profil?.id);

  const [cari, setCari] = useState("");
  const [editItem, setEditItem] = useState<VPricelistAktifRow | null>(null);
  const [hargaEdit, setHargaEdit] = useState(0);
  const [berlakuEdit, setBerlakuEdit] = useState(hariIniYmdWib());

  const [bukaTambah, setBukaTambah] = useState(false);
  const [namaBaru, setNamaBaru] = useState("");
  const [kategoriBaru, setKategoriBaru] = useState<string>(
    KELOMPOK_JENIS_DEFAULT[0]
  );
  const [satuanBaru, setSatuanBaru] = useState("kg");
  const [hargaBaru, setHargaBaru] = useState(1000);
  const [berlakuBaru, setBerlakuBaru] = useState(hariIniYmdWib());

  const kodeOtomatis = useMemo(
    () =>
      buatKodeSampahOtomatis(
        kategoriBaru,
        pricelist.map((p) => p.kode_sampah)
      ),
    [kategoriBaru, pricelist]
  );

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return pricelist;
    return pricelist.filter(
      (p) =>
        p.nama_sampah.toLowerCase().includes(q) ||
        p.kode_sampah.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q)
    );
  }, [pricelist, cari]);

  const bukaModalEdit = (item: VPricelistAktifRow) => {
    setEditItem(item);
    setHargaEdit(Number(item.harga_per_satuan));
    setBerlakuEdit(toYmdWib(item.berlaku_mulai) || hariIniYmdWib());
  };

  const handleSimpanEdit = async () => {
    if (!editItem) return;
    if (hargaEdit <= 0) {
      tampilkanToast("Harga harus lebih dari Rp 0.", "error");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(berlakuEdit.trim())) {
      tampilkanToast("Tanggal berlaku gunakan format YYYY-MM-DD.", "error");
      return;
    }
    try {
      await updateMut.mutateAsync({
        jenisSampahId: editItem.jenis_sampah_id,
        hargaBaru: hargaEdit,
        berlakuMulaiYmd: berlakuEdit.trim(),
      });
      tampilkanToast(`Harga ${editItem.nama_sampah} diperbarui.`, "sukses");
      setEditItem(null);
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  const handleSimpanBaru = async () => {
    if (!namaBaru.trim()) {
      tampilkanToast("Nama jenis sampah wajib diisi.", "error");
      return;
    }
    if (hargaBaru <= 0) {
      tampilkanToast("Harga harus lebih dari Rp 0.", "error");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(berlakuBaru.trim())) {
      tampilkanToast("Tanggal berlaku gunakan format YYYY-MM-DD.", "error");
      return;
    }
    try {
      await tambahMut.mutateAsync({
        kode: kodeOtomatis,
        nama: namaBaru,
        kategori: kategoriBaru,
        satuan: satuanBaru,
        hargaPerSatuan: hargaBaru,
        berlakuMulaiYmd: berlakuBaru.trim(),
      });
      tampilkanToast(
        `Jenis sampah ${kodeOtomatis} (${namaBaru.trim()}) ditambahkan.`,
        "sukses"
      );
      setBukaTambah(false);
      setNamaBaru("");
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  return (
    <Layar refreshing={isRefetching} onRefresh={() => refetch()}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backRow}
        hitSlop={8}
      >
        <Ionicons name="arrow-back" size={20} color={warna.ink} />
        <Text style={styles.backTeks}>Kembali</Text>
      </Pressable>

      <View style={styles.headRow}>
        <Text style={styles.judul}>Daftar Harga Sampah</Text>
        <Pressable
          onPress={() => setBukaTambah(true)}
          style={styles.btnTambah}
        >
          <Ionicons name="add" size={18} color={warna.white} />
          <Text style={styles.btnTambahTeks}>Tambah Jenis</Text>
        </Pressable>
      </View>

      <Input
        value={cari}
        onChangeText={setCari}
        placeholder="Cari kode atau nama sampah…"
        kiri={
          <Ionicons name="search-outline" size={20} color={warna.inkMuted} />
        }
      />

      {isLoading ? (
        <Kartu>
          <Kerangka height={52} />
          <Kerangka height={52} />
        </Kartu>
      ) : isError ? (
        <Kartu>
          <ErrorState error={error} onCobaLagi={() => refetch()} />
        </Kartu>
      ) : (
        tersaring.map((item) => (
          <Pressable
            key={item.jenis_sampah_id}
            onPress={() => bukaModalEdit(item)}
            style={({ pressed }) => [
              styles.rowCard,
              pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.itemNama}>
                {item.kode_sampah} · {item.nama_sampah}
              </Text>
              <Text style={styles.meta}>
                {item.kategori} · Berlaku {formatTanggalIndo(item.berlaku_mulai)}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.harga}>
                {rp(Number(item.harga_per_satuan))}
              </Text>
              <Text style={styles.meta}>/{item.satuan}</Text>
            </View>
          </Pressable>
        ))
      )}

      <Modal
        visible={Boolean(editItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditItem(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={styles.backdrop}
            onPress={() => setEditItem(null)}
          >
            <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.subjudul}>
              Ubah Harga: {editItem?.kode_sampah} · {editItem?.nama_sampah}
            </Text>
            <InputUang
              label={`Harga Baru (per ${editItem?.satuan || "kg"})`}
              nilai={hargaEdit}
              onChangeNilai={setHargaEdit}
            />
            <Input
              label="Berlaku Mulai (YYYY-MM-DD)"
              value={berlakuEdit}
              onChangeText={setBerlakuEdit}
              placeholder={hariIniYmdWib()}
            />
            <View style={styles.aksiRow}>
              <Tombol
                judul="Batal"
                varian="sekunder"
                onPress={() => setEditItem(null)}
                style={{ flex: 1 }}
              />
              <Tombol
                judul="Simpan"
                onPress={handleSimpanEdit}
                loading={updateMut.isPending}
                butuhOnline
                style={{ flex: 1 }}
              />
            </View>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={bukaTambah}
        animationType="slide"
        onRequestClose={() => setBukaTambah(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.subjudul}>Tambah Jenis Sampah</Text>
            <Pressable onPress={() => setBukaTambah(false)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <Kartu>
              <Text style={styles.meta}>
                Kode otomatis: <Text style={styles.tebal}>{kodeOtomatis}</Text>
              </Text>
              <Text style={styles.label}>Kelompok</Text>
              <View style={styles.chipWrap}>
                {KELOMPOK_JENIS_DEFAULT.map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setKategoriBaru(k)}
                    style={[
                      styles.chip,
                      kategoriBaru === k && styles.chipAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipTeks,
                        kategoriBaru === k && styles.chipTeksAktif,
                      ]}
                    >
                      {k}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Input
                label="Nama Jenis Sampah"
                value={namaBaru}
                onChangeText={setNamaBaru}
                placeholder="Contoh: Botol PET Bening"
              />
              <Input
                label="Satuan"
                value={satuanBaru}
                onChangeText={setSatuanBaru}
                placeholder="kg / pcs"
              />
              <InputUang
                label="Harga per Satuan"
                nilai={hargaBaru}
                onChangeNilai={setHargaBaru}
              />
              <Input
                label="Berlaku Mulai (YYYY-MM-DD)"
                value={berlakuBaru}
                onChangeText={setBerlakuBaru}
              />
              <Tombol
                judul="Simpan Jenis Sampah"
                onPress={handleSimpanBaru}
                loading={tambahMut.isPending}
                butuhOnline
              />
            </Kartu>
          </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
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
  headRow: {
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
  subjudul: {
    fontSize: teks.subjudul,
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
  rowCard: {
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    padding: spasi.md,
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
  tebal: {
    fontWeight: "700",
    color: warna.ink,
  },
  harga: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  backdrop: {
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
  aksiRow: {
    flexDirection: "row",
    gap: spasi.sm,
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
  label: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spasi.xs,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: spasi.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    justifyContent: "center",
  },
  chipAktif: {
    backgroundColor: warna.green,
    borderColor: warna.green,
  },
  chipTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.ink,
  },
  chipTeksAktif: {
    color: warna.white,
  },
});
