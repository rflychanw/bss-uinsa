import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Dialog,
  ErrorState,
  Input,
  InputBerat,
  InputUang,
  Kartu,
  Kerangka,
  KosongState,
  Layar,
  Lencana,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

export default function PreviewUiScreen() {
  const { tampilkanToast } = useToast();
  const [teksInput, setTeksInput] = useState("");
  const [nominal, setNominal] = useState(10000);
  const [beratTeks, setBeratTeks] = useState("2,5");
  const [beratAngka, setBeratAngka] = useState(2.5);
  const [bukaDialog, setBukaDialog] = useState(false);

  return (
    <Layar>
      <Text style={styles.judul}>Pratinjau Komponen UI</Text>

      <Kartu varian="hijau">
        <Lencana teksLabel="Aktif" varian="hijau" />
        <Text style={styles.subjudul}>Kartu Hijau & Lencana</Text>
        <View style={styles.rowBadge}>
          <Lencana teksLabel="Menunggu" varian="kuning" />
          <Lencana teksLabel="Ditolak" varian="merah" />
          <Lencana teksLabel="Info" varian="biru" />
          <Lencana teksLabel="Netral" varian="netral" />
        </View>
      </Kartu>

      <Kartu>
        <Input
          label="Input Teks"
          value={teksInput}
          onChangeText={setTeksInput}
          placeholder="Contoh nama nasabah"
        />
        <InputUang
          label="Input Uang"
          nilai={nominal}
          onChangeNilai={setNominal}
          bantuan={`Nilai numerik: ${nominal}`}
        />
        <InputBerat
          label="Input Berat (mendukung koma)"
          nilaiTeks={beratTeks}
          onChangeBerat={(t, n) => {
            setBeratTeks(t);
            setBeratAngka(n);
          }}
          bantuan={`Berat terbaca: ${beratAngka} kg`}
        />
      </Kartu>

      <Kartu>
        <Tombol
          judul="Tombol Utama & Toast"
          onPress={() => tampilkanToast("Toast berjalan dengan baik.", "sukses")}
        />
        <Tombol
          judul="Tombol Sekunder & Dialog"
          varian="sekunder"
          onPress={() => setBukaDialog(true)}
        />
        <Tombol
          judul="Tombol Bahaya"
          varian="bahaya"
          onPress={() => tampilkanToast("Contoh aksi bahaya.", "error")}
        />
        <Tombol
          judul="Kembali"
          varian="teks"
          onPress={() => router.back()}
        />
      </Kartu>

      <Kartu>
        <Text style={styles.subjudul}>Skeleton</Text>
        <Kerangka height={22} width="70%" />
        <Kerangka height={16} width="90%" />
      </Kartu>

      <Kartu>
        <KosongState
          judul="Belum Ada Data"
          keterangan="Contoh tampilan saat daftar kosong."
        />
      </Kartu>

      <Kartu>
        <ErrorState
          pesan="Contoh tampilan saat gagal memuat data."
          onCobaLagi={() => tampilkanToast("Mencoba memuat ulang...", "info")}
        />
      </Kartu>

      <Dialog
        tampil={bukaDialog}
        judul="Konfirmasi Contoh"
        pesan="Apakah Anda yakin ingin melanjutkan tindakan ini?"
        onBatal={() => setBukaDialog(false)}
        onKonfirmasi={() => {
          setBukaDialog(false);
          tampilkanToast("Dikonfirmasi.", "sukses");
        }}
      />
    </Layar>
  );
}

const styles = StyleSheet.create({
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  subjudul: {
    fontSize: teks.subjudul,
    fontWeight: "600",
    color: warna.ink,
  },
  rowBadge: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spasi.sm,
  },
});
