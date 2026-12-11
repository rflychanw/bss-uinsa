import { Ionicons } from "@expo/vector-icons";
import { formatTanggalIndo, kg, rp } from "@shared/format";
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TarikSaldoModal } from "../../../components/TarikSaldoModal";
import {
  useAktivitasTerbaru,
  useSaldoNasabah,
} from "../../../features/nasabah/queries";
import { useSesi } from "../../../providers/SesiProvider";
import {
  ErrorState,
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

export default function NasabahBerandaScreen() {
  const { profil, nasabah, refreshProfil } = useSesi();
  const [sembunyiSaldo, setSembunyiSaldo] = useState(false);
  const [bukaTarik, setBukaTarik] = useState(false);

  const saldoQuery = useSaldoNasabah(profil?.id);
  const aktivitasQuery = useAktivitasTerbaru(nasabah?.id);

  const refreshing = saldoQuery.isRefetching || aktivitasQuery.isRefetching;
  const muatUlang = () => {
    refreshProfil();
    saldoQuery.refetch();
    aktivitasQuery.refetch();
  };

  const namaLengkap = profil?.nama_lengkap || "Nasabah BSS";
  const namaDepan = namaLengkap.split(" ")[0];
  const nomorNasabah =
    saldoQuery.data?.no_buku_tabungan || nasabah?.no_buku_tabungan || "-";
  const saldoTersedia = Number(
    saldoQuery.data?.saldo_tersedia ?? nasabah?.saldo_akhir ?? 0
  );
  const menungguVerifRp = Number(
    saldoQuery.data?.total_menunggu_verifikasi_rp ?? 0
  );
  const penarikanMenungguRp = Number(
    saldoQuery.data?.total_penarikan_menunggu ?? 0
  );
  const totalBeratKg = Number(saldoQuery.data?.total_berat_semua_kg ?? 0);
  const terakhirSetor =
    saldoQuery.data?.terakhir_setor_at || nasabah?.terakhir_setor_at;

  return (
    <Layar refreshing={refreshing} onRefresh={muatUlang}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.halo}>Halo, {namaDepan}.</Text>
          <Text style={styles.sub}>
            No. Buku {nomorNasabah} · Akad Wadiah
          </Text>
        </View>
        <Lencana teksLabel="Aktif" varian="hijau" />
      </View>

      {saldoQuery.isLoading ? (
        <Kartu varian="hijau">
          <Kerangka width="45%" height={16} />
          <Kerangka width="65%" height={34} />
          <Kerangka width="85%" height={16} />
        </Kartu>
      ) : saldoQuery.isError ? (
        <Kartu>
          <ErrorState error={saldoQuery.error} onCobaLagi={muatUlang} />
        </Kartu>
      ) : (
        <Kartu varian="hijau">
          <View style={styles.saldoHead}>
            <Text style={styles.saldoLabel}>Saldo Tersedia</Text>
            <Pressable
              onPress={() => setSembunyiSaldo((v) => !v)}
              hitSlop={10}
              style={styles.eyeBtn}
              accessibilityLabel={
                sembunyiSaldo ? "Tampilkan saldo" : "Sembunyikan saldo"
              }
            >
              <Ionicons
                name={sembunyiSaldo ? "eye-outline" : "eye-off-outline"}
                size={20}
                color={warna.greenDeep}
              />
              <Text style={styles.eyeTeks}>
                {sembunyiSaldo ? "Tampilkan" : "Sembunyikan"}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.saldoNilai}>
            {sembunyiSaldo ? "Rp ••••••" : rp(saldoTersedia)}
          </Text>

          <View style={styles.statGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Menunggu Verifikasi</Text>
              <Text style={styles.statNilai}>{rp(menungguVerifRp)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Penarikan Menunggu</Text>
              <Text style={styles.statNilai}>{rp(penarikanMenungguRp)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Sampah Disetor</Text>
              <Text style={styles.statNilai}>{kg(totalBeratKg)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Setoran Terakhir</Text>
              <Text style={styles.statNilai}>
                {formatTanggalIndo(terakhirSetor)}
              </Text>
            </View>
          </View>

          <Tombol
            judul="Tarik Saldo"
            onPress={() => setBukaTarik(true)}
            butuhOnline
            style={styles.btnTarik}
          />
        </Kartu>
      )}

      <View style={styles.quickRow}>
        <Pressable
          onPress={() => router.push("/(nasabah)/(tabs)/harga")}
          style={({ pressed }) => [
            styles.quickBtn,
            pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
        >
          <Ionicons
            name="calculator-outline"
            size={20}
            color={warna.greenDeep}
          />
          <Text style={styles.quickTeks}>Kalkulator &amp; Harga</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/(nasabah)/(tabs)/tabungan")}
          style={({ pressed }) => [
            styles.quickBtn,
            pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
        >
          <Ionicons name="book-outline" size={20} color={warna.ink} />
          <Text style={styles.quickTeks}>Buku Tabungan</Text>
        </Pressable>
      </View>

      <Kartu>
        <View style={styles.cardHead}>
          <Text style={styles.cardJudul}>Aktivitas Terbaru</Text>
          <Pressable
            onPress={() => router.push("/(nasabah)/(tabs)/riwayat")}
            hitSlop={8}
          >
            <Text style={styles.link}>Lihat Semua</Text>
          </Pressable>
        </View>

        {aktivitasQuery.isLoading ? (
          <View style={{ gap: spasi.sm }}>
            <Kerangka height={44} />
            <Kerangka height={44} />
            <Kerangka height={44} />
          </View>
        ) : aktivitasQuery.isError ? (
          <ErrorState
            error={aktivitasQuery.error}
            onCobaLagi={() => aktivitasQuery.refetch()}
          />
        ) : !aktivitasQuery.data || aktivitasQuery.data.length === 0 ? (
          <KosongState
            judul="Belum Ada Transaksi"
            keterangan="Setoran dan penarikan saldo Anda akan tampil di sini."
          />
        ) : (
          <View style={styles.list}>
            {aktivitasQuery.data.map((item) => (
              <View key={item.uid} style={styles.row}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowJudul}>{item.judul}</Text>
                  <Text style={styles.rowSub}>
                    {formatTanggalIndo(item.tanggalIso)} · {item.sub}
                  </Text>
                  <Text
                    style={[
                      styles.rowStatus,
                      item.isPending ? styles.amberTeks : styles.greenTeks,
                    ]}
                  >
                    {item.statusLabel}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.rowNominal,
                    item.tipe === "keluar" ? styles.keluarTeks : styles.masukTeks,
                  ]}
                >
                  {item.tipe === "keluar" ? "-" : "+"}
                  {rp(item.nominal)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Kartu>

      <Pressable
        onPress={() => router.push("/(nasabah)/pengepul")}
        style={({ pressed }) =>
          pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : undefined
        }
      >
        <Kartu>
          <View style={styles.pengepulRow}>
            <Ionicons
              name="git-branch-outline"
              size={22}
              color={warna.greenDeep}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.pengepulJudul}>Alur Penjualan Pengepul</Text>
              <Text style={styles.rowSub}>
                Pantau batch penjualan ke pengepul &amp; penyaluran hasil
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={warna.inkMuted}
            />
          </View>
        </Kartu>
      </Pressable>

      <TarikSaldoModal
        tampil={bukaTarik}
        onTutup={() => setBukaTarik(false)}
        userId={profil?.id}
        nasabahId={nasabah?.id}
        nomorNasabah={nomorNasabah}
        namaNasabah={namaLengkap}
        saldoTersedia={saldoTersedia}
        rekeningTersimpan={nasabah?.rekening_pencairan}
        noHpTersimpan={nasabah?.no_hp}
      />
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
  halo: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  saldoHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  saldoLabel: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.greenDeep,
  },
  eyeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 36,
  },
  eyeTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.greenDeep,
  },
  saldoNilai: {
    fontSize: 30,
    fontWeight: "700",
    color: warna.ink,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spasi.sm,
    marginTop: spasi.xs,
  },
  statItem: {
    width: "48%",
    backgroundColor: warna.white,
    borderRadius: radius.sm,
    padding: spasi.sm,
    borderWidth: 1,
    borderColor: "#d3e8d7",
    gap: 2,
  },
  statLabel: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  statNilai: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.ink,
    fontVariant: ["tabular-nums"],
  },
  btnTarik: {
    marginTop: spasi.xs,
  },
  quickRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  quickBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: warna.card,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.md,
    paddingHorizontal: spasi.sm,
  },
  quickTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  link: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.green,
  },
  list: {
    gap: spasi.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
    paddingVertical: spasi.sm,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  rowJudul: {
    fontSize: teks.body,
    fontWeight: "600",
    color: warna.ink,
  },
  rowSub: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  rowStatus: {
    fontSize: teks.micro,
    fontWeight: "600",
  },
  rowNominal: {
    fontSize: teks.body,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  masukTeks: {
    color: warna.greenDeep,
  },
  keluarTeks: {
    color: warna.red,
  },
  greenTeks: {
    color: warna.green,
  },
  amberTeks: {
    color: warna.amberDeep,
  },
  pengepulRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.md,
  },
  pengepulJudul: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
});
