import { formatTanggalIndo, rp } from "@shared/format";
import React from "react";
import { StyleSheet, Text } from "react-native";
import { usePricelistAktif } from "../features/pricelist/queries";
import { useSesi } from "../providers/SesiProvider";
import { Kartu, Layar, Lencana, teks, Tombol, warna } from "../ui";

type FondasiPeranProps = {
  judul: string;
  peranLabel: string;
  keterangan: string;
  tampilkanTombolKeluar?: boolean;
};

export function FondasiPeran({
  judul,
  peranLabel,
  keterangan,
  tampilkanTombolKeluar = false,
}: FondasiPeranProps) {
  const { profil, nasabah, keluar, refreshProfil } = useSesi();
  const { data: pricelist, isLoading, refetch, isRefetching } = usePricelistAktif();

  const muatUlang = () => {
    refreshProfil();
    refetch();
  };

  return (
    <Layar refreshing={isRefetching} onRefresh={muatUlang}>
      <Text style={styles.judul}>{judul}</Text>

      <Kartu varian="hijau">
        <Lencana teksLabel={peranLabel} varian="hijau" />
        <Text style={styles.nama}>{profil?.nama_lengkap || "-"}</Text>
        <Text style={styles.meta}>{profil?.email || "-"}</Text>
        {nasabah ? (
          <Text style={styles.meta}>
            No. Buku: {nasabah.no_buku_tabungan} · Saldo:{" "}
            {rp(Number(nasabah.saldo_akhir ?? 0))}
          </Text>
        ) : null}
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Status Implementasi</Text>
        <Text style={styles.ket}>{keterangan}</Text>
        <Text style={styles.meta}>
          Pricelist aktif tersinkron:{" "}
          {isLoading ? "Memuat..." : `${pricelist?.length ?? 0} jenis sampah`}
          {pricelist?.[0]
            ? ` (berlaku ${formatTanggalIndo(pricelist[0].berlaku_mulai)})`
            : ""}
        </Text>
      </Kartu>

      {tampilkanTombolKeluar ? (
        <Tombol
          judul="Keluar dari Akun"
          varian="bahaya"
          onPress={() => keluar()}
        />
      ) : null}
    </Layar>
  );
}

const styles = StyleSheet.create({
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  nama: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  subjudul: {
    fontSize: teks.body,
    fontWeight: "700",
    color: warna.ink,
  },
  ket: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  meta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
});
