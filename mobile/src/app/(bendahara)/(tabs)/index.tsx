import { kg, rp } from "@shared/format";
import { router } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRingkasanBendahara } from "../../../features/bendahara/queries";
import { useSesi } from "../../../providers/SesiProvider";
import {
  ErrorState,
  Kartu,
  Kerangka,
  Layar,
  Lencana,
  radius,
  spasi,
  teks,
  warna,
} from "../../../ui";

export default function BendaharaRingkasanScreen() {
  const { profil } = useSesi();
  const query = useRingkasanBendahara();
  const d = query.data;

  return (
    <Layar refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.judul}>Ringkasan Keuangan</Text>
          <Text style={styles.sub}>
            Bendahara BSS · {profil?.nama_lengkap || "-"}
          </Text>
        </View>
        <Lencana teksLabel="Bendahara" varian="hijau" />
      </View>

      {query.isLoading ? (
        <Kartu>
          <Kerangka height={70} />
          <Kerangka height={70} />
          <Kerangka height={70} />
        </Kartu>
      ) : query.isError ? (
        <Kartu>
          <ErrorState error={query.error} onCobaLagi={() => query.refetch()} />
        </Kartu>
      ) : d ? (
        <>
          <Pressable
            onPress={() => router.push("/(bendahara)/(tabs)/nasabah")}
            style={({ pressed }) =>
              pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : undefined
            }
          >
            <Kartu varian="hijau">
              <Lencana teksLabel="Akad Wadiah" varian="hijau" />
              <Text style={styles.label}>Kewajiban Tabungan Nasabah</Text>
              <Text style={styles.bigGreen}>
                {rp(Number(d.kewajiban_wadiah))}
              </Text>
              <Text style={styles.meta}>
                {d.nasabah_aktif} nasabah aktif · {d.nasabah_menunggu} menunggu
                aktivasi (total {d.total_nasabah})
              </Text>
            </Kartu>
          </Pressable>

          <View style={styles.grid2}>
            <Pressable
              onPress={() => router.push("/(bendahara)/(tabs)/penarikan")}
              style={({ pressed }) => [
                styles.gridItem,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Kartu
                varian={d.penarikan_menunggu_jumlah > 0 ? "kuning" : "normal"}
              >
                <Text style={styles.label}>Penarikan Menunggu</Text>
                <Text style={styles.big}>
                  {d.penarikan_menunggu_jumlah} antrean
                </Text>
                <Text style={styles.meta}>
                  Total: {rp(Number(d.penarikan_menunggu_rp))}
                </Text>
              </Kartu>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(bendahara)/(tabs)/setoran")}
              style={({ pressed }) => [
                styles.gridItem,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Kartu
                varian={d.setoran_menunggu_jumlah > 0 ? "kuning" : "normal"}
              >
                <Text style={styles.label}>Setoran Menunggu</Text>
                <Text style={styles.big}>
                  {d.setoran_menunggu_jumlah} item
                </Text>
                <Text style={styles.meta}>
                  Est: {rp(Number(d.setoran_menunggu_rp))}
                </Text>
              </Kartu>
            </Pressable>
          </View>

          <View style={styles.grid2}>
            <Pressable
              onPress={() => router.push("/(bendahara)/pengepul")}
              style={({ pressed }) => [
                styles.gridItem,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Kartu>
                <Text style={styles.label}>Kas Operasional BSS</Text>
                <Text style={styles.bigAmber}>
                  {rp(Number(d.kas_operasional_bss))}
                </Text>
                <Text style={styles.meta}>Selisih penjualan pengepul</Text>
              </Kartu>
            </Pressable>

            <View style={styles.gridItem}>
              <Kartu>
                <Text style={styles.label}>Stok Gudang</Text>
                <Text style={styles.big}>{kg(Number(d.stok_gudang_kg))}</Text>
                <Text style={styles.meta}>
                  Est: {rp(Number(d.estimasi_gudang_rp))}
                </Text>
              </Kartu>
            </View>
          </View>

          <Kartu>
            <Text style={styles.label}>Total Sampah Terkelola</Text>
            <Text style={styles.big}>
              {kg(Number(d.total_berat_terkelola_kg))}
            </Text>
            <Text style={styles.meta}>Sejak program BSS FEBI diluncurkan</Text>
          </Kartu>
        </>
      ) : null}
    </Layar>
  );
}

const styles = StyleSheet.create({
  head: {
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
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  label: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  bigGreen: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  bigAmber: {
    fontSize: 20,
    fontWeight: "700",
    color: warna.amberDeep,
    fontVariant: ["tabular-nums"],
  },
  big: {
    fontSize: 20,
    fontWeight: "700",
    color: warna.ink,
    fontVariant: ["tabular-nums"],
  },
  meta: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  grid2: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  gridItem: {
    flex: 1,
    borderRadius: radius.md,
  },
});
