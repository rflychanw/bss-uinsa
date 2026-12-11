import { formatTanggalIndo, kg, rp } from "@shared/format";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  useRiwayatPenarikanInfinite,
  useRiwayatSetoranInfinite,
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

type MutasiItem = {
  uid: string;
  tanggalIso: string;
  ket: string;
  kredit: number;
  debet: number;
  no: number;
  saldo: number;
};

export default function NasabahTabunganScreen() {
  const { profil, nasabah, refreshProfil } = useSesi();

  const saldoQuery = useSaldoNasabah(profil?.id);
  const setoranValidQuery = useRiwayatSetoranInfinite(
    nasabah?.id,
    "semua",
    "terverifikasi"
  );
  const penarikanBukuQuery = useRiwayatPenarikanInfinite(nasabah?.id, "semua");

  const refreshing =
    saldoQuery.isRefetching ||
    setoranValidQuery.isRefetching ||
    penarikanBukuQuery.isRefetching;

  const muatUlang = () => {
    refreshProfil();
    saldoQuery.refetch();
    setoranValidQuery.refetch();
    penarikanBukuQuery.refetch();
  };

  const hasMoreHistory = Boolean(
    setoranValidQuery.hasNextPage || penarikanBukuQuery.hasNextPage
  );
  const loadingMore =
    setoranValidQuery.isFetchingNextPage ||
    penarikanBukuQuery.isFetchingNextPage;

  const muatLebihLama = () => {
    if (setoranValidQuery.hasNextPage && !setoranValidQuery.isFetchingNextPage) {
      setoranValidQuery.fetchNextPage();
    }
    if (penarikanBukuQuery.hasNextPage && !penarikanBukuQuery.isFetchingNextPage) {
      penarikanBukuQuery.fetchNextPage();
    }
  };

  const barisBuku = useMemo(() => {
    const setor = (setoranValidQuery.data?.pages.flat() ?? []).map((s) => ({
      uid: `s-${s.id}`,
      tanggalIso: s.tanggal_setor,
      ket: `${s.jenis_sampah?.kode_sampah || "STR"} · ${s.jumlah_satuan || kg(Number(s.berat_kg))}`,
      kredit: Number(s.nilai_realisasi ?? s.estimasi_nilai_total),
      debet: 0,
    }));
    const tarik = (penarikanBukuQuery.data?.pages.flat() ?? [])
      .filter((p) => p.status === "selesai")
      .map((p) => ({
        uid: `p-${p.id}`,
        tanggalIso: p.tanggal_validasi || p.tanggal_pengajuan,
        ket:
          p.metode === "donasi"
            ? `DON · ${p.no_penarikan} (Donasi BSS)`
            : `TRK · ${p.no_penarikan} (${p.metode})`,
        kredit: 0,
        debet: Number(p.nominal),
      }));

    const gabungan = [...setor, ...tarik].sort((a, b) =>
      a.tanggalIso.localeCompare(b.tanggalIso)
    );

    const hasil: MutasiItem[] = [];
    let runningSaldo = 0;
    for (let i = 0; i < gabungan.length; i += 1) {
      const row = gabungan[i];
      runningSaldo = Math.max(0, runningSaldo + row.kredit - row.debet);
      hasil.push({
        ...row,
        no: i + 1,
        saldo: runningSaldo,
      });
    }
    return hasil;
  }, [setoranValidQuery.data, penarikanBukuQuery.data]);

  const saldoTersedia = Number(
    saldoQuery.data?.saldo_tersedia ?? nasabah?.saldo_akhir ?? 0
  );
  const totalKreditValid = Number(saldoQuery.data?.total_kredit_valid ?? 0);
  const totalDebetSelesai = Number(saldoQuery.data?.total_debet_selesai ?? 0);
  const totalBeratKg = Number(saldoQuery.data?.total_berat_semua_kg ?? 0);

  const mutasiLoading =
    setoranValidQuery.isLoading || penarikanBukuQuery.isLoading;
  const mutasiError = setoranValidQuery.error || penarikanBukuQuery.error;

  return (
    <Layar refreshing={refreshing} onRefresh={muatUlang}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.judul}>Buku Tabungan</Text>
          <Text style={styles.sub}>
            No. Buku {nasabah?.no_buku_tabungan || "-"} · Akad Wadiah
          </Text>
        </View>
        <Lencana teksLabel="Aktif" varian="hijau" />
      </View>

      {saldoQuery.isLoading ? (
        <Kartu varian="hijau">
          <Kerangka width="50%" height={16} />
          <Kerangka width="65%" height={32} />
          <Kerangka width="90%" height={48} />
        </Kartu>
      ) : saldoQuery.isError ? (
        <Kartu>
          <ErrorState error={saldoQuery.error} onCobaLagi={muatUlang} />
        </Kartu>
      ) : (
        <Kartu varian="hijau">
          <Text style={styles.nama}>{profil?.nama_lengkap || "-"}</Text>
          <Text style={styles.label}>Saldo Aktif Tercatat di Buku</Text>
          <Text style={styles.saldoNilai}>{rp(saldoTersedia)}</Text>

          <View style={styles.statGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Kredit Valid</Text>
              <Text style={styles.statNilai}>{rp(totalKreditValid)}</Text>
              <Text style={styles.statSub}>{kg(totalBeratKg)} disetor</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Debet Selesai</Text>
              <Text style={styles.statNilai}>{rp(totalDebetSelesai)}</Text>
              <Text style={styles.statSub}>Penarikan tervalidasi</Text>
            </View>
          </View>
        </Kartu>
      )}

      <Kartu>
        <View style={styles.cardHead}>
          <Text style={styles.subjudul}>Lembar Mutasi Tabungan</Text>
          <Text style={styles.countTeks}>{barisBuku.length} baris</Text>
        </View>

        {hasMoreHistory ? (
          <Text style={styles.meta}>
            Sebagian mutasi lama belum dimuat. Muat semua baris agar urutan saldo
            dihitung lengkap dari transaksi awal.
          </Text>
        ) : null}

        {mutasiLoading ? (
          <View style={{ gap: spasi.sm }}>
            <Kerangka height={48} />
            <Kerangka height={48} />
            <Kerangka height={48} />
          </View>
        ) : mutasiError ? (
          <ErrorState error={mutasiError} onCobaLagi={muatUlang} />
        ) : barisBuku.length === 0 ? (
          <KosongState
            judul="Belum Ada Mutasi Valid"
            keterangan="Setoran terverifikasi dan penarikan selesai akan tercatat di lembar buku tabungan ini."
          />
        ) : (
          <View style={styles.list}>
            {barisBuku.map((b) => (
              <View key={b.uid} style={styles.bukuRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.bukuKet}>
                    #{b.no} · {b.ket}
                  </Text>
                  <Text style={styles.meta}>
                    {formatTanggalIndo(b.tanggalIso)}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  <Text
                    style={
                      b.kredit > 0 ? styles.kreditTeks : styles.debetTeks
                    }
                  >
                    {b.kredit > 0 ? `+${rp(b.kredit)}` : `-${rp(b.debet)}`}
                  </Text>
                  {!hasMoreHistory ? (
                    <Text style={styles.meta}>Saldo: {rp(b.saldo)}</Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}

        {hasMoreHistory ? (
          <Tombol
            judul="Muat Mutasi Lebih Lama"
            varian="sekunder"
            onPress={muatLebihLama}
            loading={loadingMore}
          />
        ) : null}

        <Tombol
          judul="Lihat Riwayat Lengkap & Status Pending"
          varian="sekunder"
          onPress={() => router.push("/(nasabah)/(tabs)/riwayat")}
        />
      </Kartu>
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
  nama: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  label: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.greenDeep,
  },
  saldoNilai: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.ink,
  },
  statGrid: {
    flexDirection: "row",
    gap: spasi.sm,
    marginTop: spasi.xs,
  },
  statItem: {
    flex: 1,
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
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
    fontVariant: ["tabular-nums"],
  },
  statSub: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  countTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.inkSoft,
  },
  meta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  list: {
    gap: spasi.xs,
  },
  bukuRow: {
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    padding: spasi.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spasi.sm,
  },
  bukuKet: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  kreditTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  debetTeks: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.red,
  },
});
