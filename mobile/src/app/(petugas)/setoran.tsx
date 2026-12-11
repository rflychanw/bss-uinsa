import { Ionicons } from "@expo/vector-icons";
import { kg, rp } from "@shared/format";
import {
  hitungItemKalkulator,
  type SatuanKalkulator,
} from "@shared/kalkulator";
import type { VPricelistAktifRow } from "@shared/types";
import React, { useEffect, useMemo, useState } from "react";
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
  useCariNasabahAktif,
  useTambahBanyakSetoran,
} from "../../features/petugas/queries";
import { usePricelistAktif } from "../../features/pricelist/queries";
import { formatPesanError } from "../../lib/pesanError";
import { useSesi } from "../../providers/SesiProvider";
import {
  Input,
  InputBerat,
  Kartu,
  Kerangka,
  KosongState,
  Layar,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

type ItemSetoranDraft = {
  uid: string;
  jenisId: string;
  nilaiInput: string;
  satuan: SatuanKalkulator;
};

type NasabahTerpilih = {
  nasabah_id: string;
  no_buku_tabungan: string;
  nama_lengkap: string;
};

export default function PetugasSetoranScreen() {
  const { profil } = useSesi();
  const { tampilkanToast } = useToast();

  const [cariNasabah, setCariNasabah] = useState("");
  const [cariDebounce, setCariDebounce] = useState("");
  const [nasabahTerpilih, setNasabahTerpilih] =
    useState<NasabahTerpilih | null>(null);

  const [items, setItems] = useState<ItemSetoranDraft[]>([
    { uid: "1", jenisId: "", nilaiInput: "", satuan: "kg" },
  ]);
  const [pickerUid, setPickerUid] = useState<string | null>(null);
  const [cariSampah, setCariSampah] = useState("");
  const [suksesList, setSuksesList] = useState<{
    nasabah: NasabahTerpilih;
    nomorList: string[];
    totalKg: number;
    totalRp: number;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setCariDebounce(cariNasabah), 300);
    return () => clearTimeout(t);
  }, [cariNasabah]);

  const nasabahQuery = useCariNasabahAktif(cariDebounce);
  const { data: pricelist = [] } = usePricelistAktif();
  const mutasiSimpan = useTambahBanyakSetoran(profil?.id);

  const hasilItems = useMemo(() => {
    return items.map((it) => {
      const jenis: VPricelistAktifRow | undefined =
        pricelist.find((p) => p.jenis_sampah_id === it.jenisId) ||
        pricelist[0];
      const harga = jenis ? Number(jenis.harga_per_satuan) : 0;
      const calc = hitungItemKalkulator(harga, it.nilaiInput, it.satuan);
      return { ...it, jenis, ...calc };
    });
  }, [items, pricelist]);

  const totalBeratKg = useMemo(
    () => hasilItems.reduce((acc, x) => acc + x.beratKg, 0),
    [hasilItems]
  );
  const totalEstimasiRp = useMemo(
    () => hasilItems.reduce((acc, x) => acc + x.estimasiRp, 0),
    [hasilItems]
  );

  const pricelistTersaring = useMemo(() => {
    const q = cariSampah.trim().toLowerCase();
    if (!q) return pricelist;
    return pricelist.filter(
      (p) =>
        p.nama_sampah.toLowerCase().includes(q) ||
        p.kode_sampah.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q)
    );
  }, [pricelist, cariSampah]);

  const tambahItem = () => {
    const used = new Set(items.map((x) => x.jenisId));
    const next =
      pricelist.find((p) => !used.has(p.jenis_sampah_id)) || pricelist[0];
    setItems((prev) => [
      ...prev,
      {
        uid: String(Date.now()),
        jenisId: next?.jenis_sampah_id || "",
        nilaiInput: "",
        satuan: "kg",
      },
    ]);
  };

  const resetForm = () => {
    setSuksesList(null);
    setNasabahTerpilih(null);
    setCariNasabah("");
    setItems([{ uid: "1", jenisId: "", nilaiInput: "", satuan: "kg" }]);
  };

  const handleSimpan = async () => {
    if (mutasiSimpan.isPending) return;
    if (!nasabahTerpilih) {
      tampilkanToast("Pilih nasabah terlebih dahulu.", "error");
      return;
    }

    const valid = hasilItems.filter((it) => it.jenis && it.beratKg > 0);
    if (valid.length === 0) {
      tampilkanToast("Berat / jumlah sampah harus lebih dari 0.", "error");
      return;
    }

    try {
      const nomorList = await mutasiSimpan.mutateAsync({
        nasabahId: nasabahTerpilih.nasabah_id,
        items: valid.map((v) => ({
          jenis: v.jenis!,
          beratKg: v.beratKg,
          jumlahSatuan: v.jumlahSatuan,
          estimasiNilai: v.estimasiRp,
        })),
      });

      setSuksesList({
        nasabah: nasabahTerpilih,
        nomorList,
        totalKg: valid.reduce((a, b) => a + b.beratKg, 0),
        totalRp: valid.reduce((a, b) => a + b.estimasiRp, 0),
      });
      tampilkanToast("Setoran berhasil dicatat.", "sukses");
    } catch (err) {
      tampilkanToast(formatPesanError(err), "error");
    }
  };

  if (suksesList) {
    return (
      <Layar>
        <Kartu varian="hijau">
          <Lencana teksLabel="Tersimpan" varian="hijau" />
          <Text style={styles.judul}>Setoran Berhasil Dicatat</Text>
          <Text style={styles.meta}>
            Nasabah: {suksesList.nasabah.nama_lengkap} (
            {suksesList.nasabah.no_buku_tabungan})
          </Text>
          <Text style={styles.meta}>
            Total Bobot: {kg(suksesList.totalKg)} · Estimasi:{" "}
            {rp(suksesList.totalRp)}
          </Text>
          <Text style={styles.meta}>
            No. Transaksi: {suksesList.nomorList.join(", ")}
          </Text>
          <Tombol judul="Catat Nasabah Lain" onPress={resetForm} />
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar>
      <Text style={styles.judul}>Tambah Setoran</Text>
      <Text style={styles.sub}>
        Pilih nasabah aktif, masukkan jenis &amp; berat sampah, lalu simpan.
      </Text>

      <Kartu>
        <View style={styles.headRow}>
          <Text style={styles.subjudul}>1. Pilih Nasabah</Text>
          {nasabahTerpilih ? (
            <Pressable onPress={() => setNasabahTerpilih(null)} hitSlop={8}>
              <Text style={styles.gantiTeks}>Ganti</Text>
            </Pressable>
          ) : null}
        </View>

        {nasabahTerpilih ? (
          <View style={styles.terpilihBox}>
            <Text style={styles.itemNama}>{nasabahTerpilih.nama_lengkap}</Text>
            <Text style={styles.meta}>
              No. Buku: {nasabahTerpilih.no_buku_tabungan}
            </Text>
          </View>
        ) : (
          <>
            <Input
              value={cariNasabah}
              onChangeText={setCariNasabah}
              placeholder="Cari nama atau no. buku (BSS-…)"
              kiri={
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={warna.inkMuted}
                />
              }
            />
            {nasabahQuery.isLoading ? (
              <Kerangka height={44} />
            ) : !nasabahQuery.data || nasabahQuery.data.length === 0 ? (
              <KosongState
                judul="Nasabah Tidak Ditemukan"
                keterangan="Pastikan akun nasabah sudah berstatus aktif."
              />
            ) : (
              <View style={styles.nasabahList}>
                {nasabahQuery.data.slice(0, 8).map((n) => (
                  <Pressable
                    key={n.nasabah_id}
                    onPress={() =>
                      setNasabahTerpilih({
                        nasabah_id: n.nasabah_id,
                        no_buku_tabungan: n.no_buku_tabungan,
                        nama_lengkap: n.nama_lengkap,
                      })
                    }
                    style={styles.nasabahRow}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemNama}>{n.nama_lengkap}</Text>
                      <Text style={styles.meta}>{n.no_buku_tabungan}</Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={warna.inkMuted}
                    />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </Kartu>

      <Text style={styles.subjudul}>2. Daftar Item Sampah</Text>

      {hasilItems.map((it, idx) => (
        <Kartu key={it.uid}>
          <View style={styles.headRow}>
            <Text style={styles.itemNama}>Item #{idx + 1}</Text>
            {items.length > 1 ? (
              <Pressable
                onPress={() =>
                  setItems((prev) => prev.filter((x) => x.uid !== it.uid))
                }
                hitSlop={8}
              >
                <Text style={styles.hapusTeks}>Hapus</Text>
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => {
              setCariSampah("");
              setPickerUid(it.uid);
            }}
            style={styles.pickerBtn}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.meta}>Jenis Sampah</Text>
              <Text style={styles.itemNama}>
                {it.jenis
                  ? `${it.jenis.kode_sampah} · ${it.jenis.nama_sampah} (${rp(Number(it.jenis.harga_per_satuan))}/${it.jenis.satuan})`
                  : "Pilih jenis sampah"}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={warna.inkSoft} />
          </Pressable>

          <View style={styles.satuanRow}>
            {(["kg", "gram", "pcs"] as const).map((s) => (
              <Pressable
                key={s}
                onPress={() =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.uid === it.uid ? { ...x, satuan: s } : x
                    )
                  )
                }
                style={[
                  styles.satuanBtn,
                  it.satuan === s && styles.satuanBtnAktif,
                ]}
              >
                <Text
                  style={[
                    styles.satuanTeks,
                    it.satuan === s && styles.satuanTeksAktif,
                  ]}
                >
                  {s}
                </Text>
              </Pressable>
            ))}
          </View>

          <InputBerat
            label="Berat / Jumlah"
            nilaiTeks={it.nilaiInput}
            satuan={it.satuan}
            onChangeBerat={(t) =>
              setItems((prev) =>
                prev.map((x) =>
                  x.uid === it.uid ? { ...x, nilaiInput: t } : x
                )
              )
            }
          />

          <Text style={styles.estimasiTeks}>
            Subtotal: {rp(it.estimasiRp)} ({kg(it.beratKg)})
          </Text>
        </Kartu>
      ))}

      <Tombol
        judul="Tambah Item Sampah"
        varian="sekunder"
        onPress={tambahItem}
      />

      <Kartu varian="hijau">
        <Text style={styles.meta}>3. Ringkasan Setoran</Text>
        <Text style={styles.totalRp}>{rp(totalEstimasiRp)}</Text>
        <Text style={styles.meta}>
          Total Bobot: {kg(totalBeratKg)} · {hasilItems.length} item (menunggu
          verifikasi)
        </Text>
        <Tombol
          judul="Simpan Pencatatan Setoran"
          onPress={handleSimpan}
          loading={mutasiSimpan.isPending}
          disabled={!nasabahTerpilih || totalBeratKg <= 0}
          butuhOnline
        />
      </Kartu>

      <Modal
        visible={Boolean(pickerUid)}
        animationType="slide"
        onRequestClose={() => setPickerUid(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <SafeAreaView style={styles.modalSafe}>
            <View style={styles.modalHeader}>
              <Text style={styles.subjudul}>Pilih Jenis Sampah</Text>
              <Pressable onPress={() => setPickerUid(null)} hitSlop={10}>
                <Ionicons name="close" size={24} color={warna.ink} />
              </Pressable>
            </View>
            <View style={styles.modalSearch}>
              <Input
                value={cariSampah}
                onChangeText={setCariSampah}
                placeholder="Cari nama atau kode sampah…"
              />
            </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {pricelistTersaring.map((p) => (
              <Pressable
                key={p.jenis_sampah_id}
                onPress={() => {
                  setItems((prev) =>
                    prev.map((x) =>
                      x.uid === pickerUid
                        ? { ...x, jenisId: p.jenis_sampah_id }
                        : x
                    )
                  );
                  setPickerUid(null);
                }}
                style={styles.modalRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemNama}>
                    {p.kode_sampah} · {p.nama_sampah}
                  </Text>
                  <Text style={styles.meta}>{p.kategori}</Text>
                </View>
                <Text style={styles.estimasiTeks}>
                  {rp(Number(p.harga_per_satuan))}/{p.satuan}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </Layar>
  );
}

const styles = StyleSheet.create({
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
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gantiTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.green,
  },
  hapusTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.red,
  },
  terpilihBox: {
    backgroundColor: warna.greenSoft,
    borderWidth: 1,
    borderColor: "#b8dfc0",
    borderRadius: radius.sm,
    padding: spasi.md,
    gap: 2,
  },
  nasabahList: {
    gap: spasi.xs,
    marginTop: spasi.xs,
  },
  nasabahRow: {
    minHeight: 52,
    paddingHorizontal: spasi.md,
    paddingVertical: spasi.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemNama: {
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.ink,
  },
  meta: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  pickerBtn: {
    minHeight: 54,
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    paddingHorizontal: spasi.md,
    paddingVertical: spasi.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
  },
  satuanRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  satuanBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    alignItems: "center",
    justifyContent: "center",
  },
  satuanBtnAktif: {
    backgroundColor: warna.green,
    borderColor: warna.green,
  },
  satuanTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  satuanTeksAktif: {
    color: warna.white,
  },
  estimasiTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  totalRp: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.greenDeep,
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
  modalSearch: {
    paddingHorizontal: spasi.lg,
    paddingTop: spasi.md,
  },
  modalList: {
    padding: spasi.lg,
    gap: spasi.sm,
  },
  modalRow: {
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
});
