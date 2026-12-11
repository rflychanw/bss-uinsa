import { Ionicons } from "@expo/vector-icons";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import {
  hitungItemKalkulator,
  kelompokkanPricelist,
  type SatuanKalkulator,
} from "@shared/kalkulator";
import type { VPricelistAktifRow } from "@shared/types";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePricelistAktif } from "../../../features/pricelist/queries";
import {
  ErrorState,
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
  warna,
} from "../../../ui";

type ItemCalc = {
  uid: string;
  jenisId: string;
  nilaiInput: string;
  satuan: SatuanKalkulator;
};

export default function NasabahHargaScreen() {
  const { data: pricelist = [], isLoading, isError, error, refetch, isRefetching } =
    usePricelistAktif();

  const [segmen, setSegmen] = useState<"harga" | "kalkulator">("harga");
  const [cari, setCari] = useState("");
  const [items, setItems] = useState<ItemCalc[]>([
    { uid: "1", jenisId: "", nilaiInput: "5", satuan: "kg" },
  ]);
  const [pilihUntukUid, setPilihUntukUid] = useState<string | null>(null);

  const pricelistTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return pricelist;
    return pricelist.filter(
      (j) =>
        j.nama_sampah.toLowerCase().includes(q) ||
        j.kode_sampah.toLowerCase().includes(q) ||
        j.kategori.toLowerCase().includes(q)
    );
  }, [pricelist, cari]);

  const kelompok = useMemo(
    () => kelompokkanPricelist(pricelistTersaring),
    [pricelistTersaring]
  );

  const hasilKalkulator = useMemo(() => {
    return items.map((it) => {
      const jenis: VPricelistAktifRow | undefined =
        pricelist.find((p) => p.jenis_sampah_id === it.jenisId) ||
        pricelist[0];
      const harga = jenis ? Number(jenis.harga_per_satuan) : 0;
      const calc = hitungItemKalkulator(harga, it.nilaiInput, it.satuan);
      return { ...it, jenis, ...calc };
    });
  }, [items, pricelist]);

  const totalBerat = useMemo(
    () => hasilKalkulator.reduce((acc, x) => acc + x.beratKg, 0),
    [hasilKalkulator]
  );
  const totalEstimasi = useMemo(
    () => hasilKalkulator.reduce((acc, x) => acc + x.estimasiRp, 0),
    [hasilKalkulator]
  );

  const tambahItem = () => {
    const used = new Set(items.map((x) => x.jenisId));
    const nextJenis =
      pricelist.find((p) => !used.has(p.jenis_sampah_id)) || pricelist[0];
    setItems((prev) => [
      ...prev,
      {
        uid: String(Date.now()),
        jenisId: nextJenis?.jenis_sampah_id || "",
        nilaiInput: "2",
        satuan: "kg",
      },
    ]);
  };

  return (
    <Layar refreshing={isRefetching} onRefresh={() => refetch()}>
      <Text style={styles.judul}>Harga &amp; Kalkulator</Text>

      <View style={styles.segRow}>
        <Pressable
          onPress={() => setSegmen("harga")}
          style={[styles.segBtn, segmen === "harga" && styles.segBtnAktif]}
        >
          <Text
            style={[styles.segTeks, segmen === "harga" && styles.segTeksAktif]}
          >
            Daftar Harga
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSegmen("kalkulator")}
          style={[styles.segBtn, segmen === "kalkulator" && styles.segBtnAktif]}
        >
          <Text
            style={[
              styles.segTeks,
              segmen === "kalkulator" && styles.segTeksAktif,
            ]}
          >
            Kalkulator Setoran
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <Kartu>
          <Kerangka height={44} />
          <Kerangka height={44} />
          <Kerangka height={44} />
        </Kartu>
      ) : isError ? (
        <Kartu>
          <ErrorState error={error} onCobaLagi={() => refetch()} />
        </Kartu>
      ) : segmen === "harga" ? (
        <>
          <Input
            value={cari}
            onChangeText={setCari}
            placeholder="Cari nama, kode, atau kategori sampah..."
            kiri={<Ionicons name="search-outline" size={20} color={warna.inkMuted} />}
          />

          {kelompok.length === 0 ? (
            <Kartu>
              <KosongState
                judul="Jenis Sampah Tidak Ditemukan"
                keterangan="Coba kata kunci pencarian lain."
              />
            </Kartu>
          ) : (
            kelompok.map((grup) => (
              <Kartu key={grup.kategori}>
                <View style={styles.grupHead}>
                  <Text style={styles.grupJudul}>{grup.kategori}</Text>
                  <Lencana teksLabel={`${grup.items.length} jenis`} varian="hijau" />
                </View>

                {grup.items.map((j) => (
                  <View key={j.jenis_sampah_id} style={styles.hargaRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.itemNama}>
                        {j.kode_sampah} · {j.nama_sampah}
                      </Text>
                      {j.deskripsi ? (
                        <Text style={styles.itemDesc}>{j.deskripsi}</Text>
                      ) : null}
                      <Text style={styles.itemMeta}>
                        Berlaku {formatTanggalIndo(j.berlaku_mulai)}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.hargaNilai}>
                        {rp(Number(j.harga_per_satuan))}
                      </Text>
                      <Text style={styles.itemMeta}>per {j.satuan || "kg"}</Text>
                    </View>
                  </View>
                ))}
              </Kartu>
            ))
          )}
        </>
      ) : (
        <>
          <Kartu varian="hijau">
            <Text style={styles.itemMeta}>Total Estimasi Setoran</Text>
            <Text style={styles.totalRp}>{rp(totalEstimasi)}</Text>
            <Text style={styles.itemMeta}>
              Total Berat: {kg(totalBerat)} · {hasilKalkulator.length} item
            </Text>
          </Kartu>

          {hasilKalkulator.map((item, idx) => (
            <Kartu key={item.uid}>
              <View style={styles.grupHead}>
                <Text style={styles.grupJudul}>Item #{idx + 1}</Text>
                {items.length > 1 ? (
                  <Pressable
                    onPress={() =>
                      setItems((prev) => prev.filter((x) => x.uid !== item.uid))
                    }
                    hitSlop={8}
                  >
                    <Text style={styles.hapusTeks}>Hapus</Text>
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={() => setPilihUntukUid(item.uid)}
                style={styles.pickerBtn}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemMeta}>Jenis Sampah</Text>
                  <Text style={styles.itemNama}>
                    {item.jenis
                      ? `${item.jenis.kode_sampah} · ${item.jenis.nama_sampah} (${rp(Number(item.jenis.harga_per_satuan))}/${item.jenis.satuan})`
                      : "Pilih jenis sampah"}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={warna.inkSoft}
                />
              </Pressable>

              <View style={styles.satuanRow}>
                {(["kg", "gram", "pcs"] as const).map((s) => (
                  <Pressable
                    key={s}
                    onPress={() =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.uid === item.uid ? { ...x, satuan: s } : x
                        )
                      )
                    }
                    style={[
                      styles.satuanBtn,
                      item.satuan === s && styles.satuanBtnAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.satuanTeks,
                        item.satuan === s && styles.satuanTeksAktif,
                      ]}
                    >
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <InputBerat
                label="Jumlah / Berat"
                nilaiTeks={item.nilaiInput}
                satuan={item.satuan}
                onChangeBerat={(t) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.uid === item.uid ? { ...x, nilaiInput: t } : x
                    )
                  )
                }
              />

              <Text style={styles.estimasiItem}>
                Estimasi item: {rp(item.estimasiRp)} ({kg(item.beratKg)})
              </Text>
            </Kartu>
          ))}

          <Tombol
            judul="Tambah Jenis Sampah"
            varian="sekunder"
            onPress={tambahItem}
          />
        </>
      )}

      <Modal
        visible={Boolean(pilihUntukUid)}
        animationType="slide"
        onRequestClose={() => setPilihUntukUid(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.grupJudul}>Pilih Jenis Sampah</Text>
            <Pressable onPress={() => setPilihUntukUid(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={warna.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {pricelist.map((p) => (
              <Pressable
                key={p.jenis_sampah_id}
                onPress={() => {
                  setItems((prev) =>
                    prev.map((x) =>
                      x.uid === pilihUntukUid
                        ? { ...x, jenisId: p.jenis_sampah_id }
                        : x
                    )
                  );
                  setPilihUntukUid(null);
                }}
                style={styles.modalRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemNama}>
                    {p.kode_sampah} · {p.nama_sampah}
                  </Text>
                  <Text style={styles.itemMeta}>{p.kategori}</Text>
                </View>
                <Text style={styles.hargaNilai}>
                  {rp(Number(p.harga_per_satuan))}/{p.satuan}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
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
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  segTeksAktif: {
    color: warna.white,
  },
  grupHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  grupJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  hargaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
    paddingVertical: spasi.sm,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  itemNama: {
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.ink,
  },
  itemDesc: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  itemMeta: {
    fontSize: teks.micro,
    color: warna.inkMuted,
  },
  hargaNilai: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  totalRp: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  hapusTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.red,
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
  estimasiItem: {
    fontSize: teks.kecil,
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
