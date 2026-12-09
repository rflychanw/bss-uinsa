import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useSesi } from "../../providers/SesiProvider";
import { Dialog, Kartu, Layar, Lencana, teks, Tombol, warna } from "../../ui";

export default function PetugasAkunScreen() {
  const { profil, keluar } = useSesi();
  const [konfirmasi, setKonfirmasi] = useState(false);

  return (
    <Layar>
      <Text style={styles.judul}>Akun Petugas</Text>

      <Kartu varian="hijau">
        <Lencana teksLabel="Petugas Jaga" varian="hijau" />
        <Text style={styles.nama}>{profil?.nama_lengkap || "-"}</Text>
        <Text style={styles.meta}>{profil?.email || "-"}</Text>
        {profil?.jabatan ? (
          <Text style={styles.meta}>Jabatan: {profil.jabatan}</Text>
        ) : null}
        {profil?.nomor_induk_staf ? (
          <Text style={styles.meta}>NIP/NIS: {profil.nomor_induk_staf}</Text>
        ) : null}
      </Kartu>

      <Kartu>
        <Text style={styles.meta}>
          Karena menggunakan perangkat pribadi, pastikan keluar dari akun saat
          selesai bertugas di pos timbang.
        </Text>
        <Tombol
          judul="Keluar dari Akun"
          varian="bahaya"
          onPress={() => setKonfirmasi(true)}
        />
      </Kartu>

      <Dialog
        tampil={konfirmasi}
        judul="Keluar dari Akun Petugas"
        pesan="Sesi dan data lokal di perangkat ini akan dibersihkan. Lanjutkan keluar?"
        teksKonfirmasi="Keluar"
        bahaya
        onBatal={() => setKonfirmasi(false)}
        onKonfirmasi={() => {
          setKonfirmasi(false);
          keluar();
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
  nama: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  meta: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
});
