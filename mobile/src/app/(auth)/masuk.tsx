import { Ionicons } from "@expo/vector-icons";
import { Link, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { formatPesanError } from "../../lib/pesanError";
import { supabase } from "../../lib/supabase";
import { useSesi } from "../../providers/SesiProvider";
import {
  Input,
  Kartu,
  Layar,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

const EMAIL_ALIASES: Record<string, string> = {
  "petugas@bss.test": "ahmadfauzigmail@petugas.com",
  "bendahara@bss.test": "sitinurhalizagmail@bendahara.com",
};

export default function MasukScreen() {
  const params = useLocalSearchParams<{
    verifikasi?: string;
    nomor?: string;
    email?: string;
  }>();
  const { pesanAuth, clearPesanAuth } = useSesi();
  const { tampilkanToast } = useToast();

  const [email, setEmail] = useState(params.email || "");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const infoVerifikasi =
    params.verifikasi === "sukses"
      ? { nomor: params.nomor || "", email: params.email || "" }
      : null;

  const pesanDitampilkan = errorForm || pesanAuth;

  const handleMasuk = async () => {
    clearPesanAuth();
    const emailInput = email.trim().toLowerCase();
    const emailBersih = EMAIL_ALIASES[emailInput] || emailInput;
    if (!emailBersih) {
      setErrorForm("Masukkan email terlebih dahulu.");
      return;
    }
    if (!sandi) {
      setErrorForm("Masukkan kata sandi terlebih dahulu.");
      return;
    }

    setErrorForm(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailBersih,
        password: sandi,
      });
      if (error) {
        setErrorForm(formatPesanError(error));
        return;
      }
      tampilkanToast("Berhasil masuk.", "sukses");
    } catch (err) {
      setErrorForm(formatPesanError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layar contentStyle={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../../../assets/images/icon.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.judul}>Bank Sampah Syariah</Text>
        <Text style={styles.subjudul}>FEBI UIN Sunan Ampel Surabaya</Text>
      </View>

      <Kartu>
        <Text style={styles.cardJudul}>Masuk ke Akun</Text>
        <Text style={styles.cardDesc}>
          Masuk sebagai Nasabah, Petugas Jaga, atau Bendahara dalam satu aplikasi.
        </Text>

        {infoVerifikasi ? (
          <View style={styles.alertSukses}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={warna.greenDeep}
            />
            <Text style={styles.alertSuksesTeks}>
              Pendaftaran &amp; Bukti Bayar Terkirim{" "}
              {infoVerifikasi.nomor ? `(${infoVerifikasi.nomor})` : ""}. Akun
              Anda sedang menunggu verifikasi Petugas BSS.
            </Text>
          </View>
        ) : null}

        {pesanDitampilkan ? (
          <View style={styles.alertError}>
            <Ionicons name="alert-circle-outline" size={20} color={warna.red} />
            <Text style={styles.alertErrorTeks}>{pesanDitampilkan}</Text>
          </View>
        ) : null}

        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <Input
          label="Kata Sandi"
          value={sandi}
          onChangeText={setSandi}
          placeholder="Masukkan kata sandi"
          secureTextEntry={!lihatSandi}
          textContentType="password"
          kanan={
            <Pressable
              onPress={() => setLihatSandi((v) => !v)}
              hitSlop={10}
              accessibilityLabel={
                lihatSandi ? "Sembunyikan sandi" : "Lihat sandi"
              }
            >
              <Ionicons
                name={lihatSandi ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={warna.inkSoft}
              />
            </Pressable>
          }
        />

        <Tombol
          judul="Masuk"
          onPress={handleMasuk}
          loading={loading}
          butuhOnline
          style={styles.tombolMasuk}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerTeks}>Belum punya rekening nasabah?</Text>
          <Link href="/(auth)/daftar" asChild>
            <Pressable hitSlop={8}>
              <Text style={styles.linkDaftar}>Daftar di sini</Text>
            </Pressable>
          </Link>
        </View>
        {__DEV__ ? (
          <Link href="/(auth)/preview-ui" asChild>
            <Pressable hitSlop={8} style={{ alignSelf: "center", marginTop: 4 }}>
              <Text style={styles.footerTeks}>Pratinjau Komponen UI (Dev)</Text>
            </Pressable>
          </Link>
        ) : null}
      </Kartu>
    </Layar>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: spasi.xxl,
  },
  header: {
    alignItems: "center",
    gap: 6,
    marginBottom: spasi.md,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 16,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
    textAlign: "center",
  },
  subjudul: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    textAlign: "center",
  },
  cardJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  cardDesc: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
    marginBottom: spasi.xs,
  },
  alertError: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
    backgroundColor: warna.redSoft,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 10,
    padding: spasi.md,
  },
  alertErrorTeks: {
    flex: 1,
    color: warna.red,
    fontSize: teks.kecil,
    fontWeight: "500",
  },
  alertSukses: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
    backgroundColor: warna.greenSoft,
    borderWidth: 1,
    borderColor: "#b8dfc0",
    borderRadius: 10,
    padding: spasi.md,
  },
  alertSuksesTeks: {
    flex: 1,
    color: warna.greenDeep,
    fontSize: teks.kecil,
    fontWeight: "500",
    lineHeight: 20,
  },
  tombolMasuk: {
    marginTop: spasi.xs,
  },
  footerRow: {
    marginTop: spasi.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  footerTeks: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  linkDaftar: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.green,
  },
});
