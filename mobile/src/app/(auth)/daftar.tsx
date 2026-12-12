import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { apiFetch } from "../../lib/api";
import {
  ambilFotoDariKamera,
  pilihFotoDariGaleri,
  type HasilFotoKompres,
} from "../../lib/kompresFoto";
import { formatPesanError } from "../../lib/pesanError";
import {
  Input,
  Kartu,
  Layar,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  useToast,
  warna,
} from "../../ui";

type MetodeBayar = "qris" | "va" | "tunai";

type SuksesDaftar = {
  nomor: string;
  email: string;
  nama: string;
  metode: MetodeBayar;
};

function KartuFoto({
  judul,
  wajib,
  foto,
  sedangProses,
  onKamera,
  onGaleri,
  onHapus,
}: {
  judul: string;
  wajib: boolean;
  foto: HasilFotoKompres | null;
  sedangProses: boolean;
  onKamera: () => void;
  onGaleri: () => void;
  onHapus: () => void;
}) {
  return (
    <View style={styles.fotoBox}>
      <Text style={styles.fotoLabel}>
        {judul}{" "}
        <Text style={wajib ? styles.wajib : styles.opsional}>
          {wajib ? "*" : "(Opsional untuk Tunai)"}
        </Text>
      </Text>

      {sedangProses ? (
        <View style={styles.prosesBox}>
          <ActivityIndicator size="small" color={warna.green} />
          <Text style={styles.prosesTeks}>Mengompres foto…</Text>
        </View>
      ) : foto ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: foto.uri }} style={styles.previewImg} />
          <View style={styles.previewInfo}>
            <Text style={styles.previewNama} numberOfLines={1}>
              {foto.namaFile}
            </Text>
            <Text style={styles.previewMeta}>{foto.ukuranKB} KB · Siap dikirim</Text>
            <View style={styles.previewAksi}>
              <Pressable onPress={onKamera} style={styles.btnKecil}>
                <Text style={styles.btnKecilTeks}>Foto Ulang</Text>
              </Pressable>
              <Pressable onPress={onHapus} style={styles.btnHapus}>
                <Text style={styles.btnHapusTeks}>Hapus</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.pilihRow}>
          <Pressable
            onPress={onKamera}
            style={({ pressed }) => [
              styles.btnPilih,
              pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
            ]}
          >
            <Ionicons name="camera-outline" size={20} color={warna.greenDeep} />
            <Text style={styles.btnPilihTeks}>Kamera</Text>
          </Pressable>
          <Pressable
            onPress={onGaleri}
            style={({ pressed }) => [
              styles.btnPilih,
              pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
            ]}
          >
            <Ionicons name="image-outline" size={20} color={warna.ink} />
            <Text style={styles.btnPilihTeks}>Galeri</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default function DaftarScreen() {
  const { tampilkanToast } = useToast();

  const [tahap, setTahap] = useState<"formulir" | "pembayaran" | "berhasil">(
    "formulir"
  );
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulangi, setUlangi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [metode, setMetode] = useState<MetodeBayar>("qris");
  const [buktiBayar, setBuktiBayar] = useState<HasilFotoKompres | null>(null);
  const [buktiBss, setBuktiBss] = useState<HasilFotoKompres | null>(null);
  const [buktiLab, setBuktiLab] = useState<HasilFotoKompres | null>(null);
  const [prosesSlot, setProsesSlot] = useState<
    "bayar" | "bss" | "lab" | null
  >(null);
  const [salinVa, setSalinVa] = useState(false);
  const salinVaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (salinVaTimerRef.current) clearTimeout(salinVaTimerRef.current);
    };
  }, []);
  const [kirim, setKirim] = useState(false);
  const [sukses, setSukses] = useState<SuksesDaftar | null>(null);

  const handleLanjutPembayaran = () => {
    setErrorForm(null);
    if (nama.trim().length < 2) {
      setErrorForm("Nama lengkap minimal 2 karakter.");
      return;
    }
    const emailClean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      setErrorForm("Format email tidak valid.");
      return;
    }
    if (
      emailClean.endsWith("@petugas.com") ||
      emailClean.endsWith("@bendahara.com")
    ) {
      setErrorForm(
        "Domain email staf tidak dapat digunakan untuk pendaftaran nasabah."
      );
      return;
    }
    if (sandi.length < 8) {
      setErrorForm("Kata sandi minimal 8 karakter.");
      return;
    }
    if (sandi !== ulangi) {
      setErrorForm("Ulangi kata sandi belum sama.");
      return;
    }
    setTahap("pembayaran");
  };

  const ambilFoto = async (
    slot: "bayar" | "bss" | "lab",
    sumber: "kamera" | "galeri"
  ) => {
    setErrorForm(null);
    setProsesSlot(slot);
    try {
      const prefix =
        slot === "bayar"
          ? "bukti-bayar"
          : slot === "bss"
            ? "follow-bss"
            : "follow-lab";
      const hasil =
        sumber === "kamera"
          ? await ambilFotoDariKamera(prefix)
          : await pilihFotoDariGaleri(prefix);
      if (!hasil) return;
      if (slot === "bayar") setBuktiBayar(hasil);
      else if (slot === "bss") setBuktiBss(hasil);
      else setBuktiLab(hasil);
    } catch (err) {
      setErrorForm(formatPesanError(err));
    } finally {
      setProsesSlot(null);
    }
  };

  const handleSalinVa = async () => {
    await Clipboard.setStringAsync("992830822144099");
    if (salinVaTimerRef.current) clearTimeout(salinVaTimerRef.current);
    setSalinVa(true);
    tampilkanToast("Nomor VA BSI disalin.", "sukses");
    salinVaTimerRef.current = setTimeout(() => {
      salinVaTimerRef.current = null;
      setSalinVa(false);
    }, 2200);
  };

  const handleKirimPendaftaran = async () => {
    if (kirim) return;
    setErrorForm(null);

    if (metode !== "tunai" && !buktiBayar) {
      setErrorForm(
        "Harap unggah bukti pembayaran / struk transfer sebelum melanjutkan."
      );
      return;
    }
    if (!buktiBss) {
      setErrorForm(
        "Harap unggah screenshot bukti follow Instagram Bank Sampah Syariah (@bss_uinsa)."
      );
      return;
    }
    if (!buktiLab) {
      setErrorForm(
        "Harap unggah screenshot bukti follow Instagram Lab FEBI UINSA."
      );
      return;
    }

    setKirim(true);
    try {
      const res = await apiFetch<{
        ok: true;
        nomor: string;
        email: string;
        nama: string;
      }>("/api/daftar", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          nama: nama.trim(),
          email: email.trim().toLowerCase(),
          noHp: noHp.trim() || undefined,
          sandi,
          metodeBayar: metode,
          buktiBayar: buktiBayar?.dataUrl || buktiBss.dataUrl,
          buktiFollowBss: buktiBss.dataUrl,
          buktiFollowLab: buktiLab.dataUrl,
        }),
      });

      setSukses({
        nomor: res.nomor,
        email: res.email,
        nama: res.nama,
        metode,
      });
      setTahap("berhasil");
    } catch (err) {
      setErrorForm(formatPesanError(err));
    } finally {
      setKirim(false);
    }
  };

  if (tahap === "berhasil" && sukses) {
    const labelMetode =
      sukses.metode === "qris"
        ? "QRIS BSS UINSA"
        : sukses.metode === "va"
          ? "Virtual Account BSI"
          : "Tunai di Meja Timbang";

    return (
      <Layar>
        <Kartu varian="hijau">
          <Lencana teksLabel="Pendaftaran Terkirim" varian="hijau" />
          <Text style={styles.judul}>Bukti Pendaftaran Berhasil Dikirim</Text>
          <Text style={styles.sub}>
            Akun Anda sedang menunggu verifikasi Petugas BSS. Mohon cek kembali
            dalam 1x24 jam.
          </Text>

          <View style={styles.ringkasBox}>
            <Text style={styles.ringkasItem}>
              No. Buku Tabungan:{" "}
              <Text style={styles.tebal}>{sukses.nomor}</Text>
            </Text>
            <Text style={styles.ringkasItem}>
              Nama: <Text style={styles.tebal}>{sukses.nama}</Text>
            </Text>
            <Text style={styles.ringkasItem}>
              Email: <Text style={styles.tebal}>{sukses.email}</Text>
            </Text>
            <Text style={styles.ringkasItem}>
              Metode Bayar: <Text style={styles.tebal}>{labelMetode}</Text>
            </Text>
          </View>

          <Tombol
            judul="Ke Halaman Masuk"
            onPress={() =>
              router.replace({
                pathname: "/(auth)/masuk",
                params: {
                  verifikasi: "sukses",
                  nomor: sukses.nomor,
                  email: sukses.email,
                },
              })
            }
          />
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar>
      <View style={styles.topRow}>
        <Pressable
          onPress={() =>
            tahap === "pembayaran" ? setTahap("formulir") : router.back()
          }
          style={styles.backBtn}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={22} color={warna.ink} />
          <Text style={styles.backTeks}>
            {tahap === "pembayaran" ? "Ubah Data Diri" : "Kembali ke Masuk"}
          </Text>
        </Pressable>
        <Lencana
          teksLabel={tahap === "formulir" ? "Langkah 1 dari 2" : "Langkah 2 dari 2"}
          varian="netral"
        />
      </View>

      <Text style={styles.judul}>
        {tahap === "formulir"
          ? "Daftar Rekening Nasabah"
          : "Pembayaran & Lampiran Bukti"}
      </Text>
      <Text style={styles.sub}>
        {tahap === "formulir"
          ? "Lengkapi data diri untuk membuka rekening tabungan sampah wadiah."
          : "Pilih metode administrasi Rp 10.000, lalu foto atau lampirkan 3 bukti persyaratan."}
      </Text>

      {errorForm ? (
        <View style={styles.alertError}>
          <Ionicons name="alert-circle-outline" size={20} color={warna.red} />
          <Text style={styles.alertErrorTeks}>{errorForm}</Text>
        </View>
      ) : null}

      {tahap === "formulir" ? (
        <Kartu>
          <Input
            label="Nama Lengkap"
            value={nama}
            onChangeText={setNama}
            placeholder="Nama sesuai kartu identitas"
          />
          <Input
            label="Alamat Email"
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Nomor HP / WhatsApp (Opsional)"
            value={noHp}
            onChangeText={setNoHp}
            placeholder="08xxxxxxxxxx"
            keyboardType="phone-pad"
          />
          <Input
            label="Kata Sandi"
            value={sandi}
            onChangeText={setSandi}
            placeholder="Minimal 8 karakter"
            secureTextEntry={!lihatSandi}
            kanan={
              <Pressable onPress={() => setLihatSandi((v) => !v)} hitSlop={10}>
                <Ionicons
                  name={lihatSandi ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color={warna.inkSoft}
                />
              </Pressable>
            }
          />
          <Input
            label="Ulangi Kata Sandi"
            value={ulangi}
            onChangeText={setUlangi}
            placeholder="Ketik ulang kata sandi"
            secureTextEntry={!lihatSandi}
          />
          <Tombol
            judul="Lanjut ke Pembayaran"
            onPress={handleLanjutPembayaran}
          />
        </Kartu>
      ) : (
        <>
          <Kartu>
            <Text style={styles.labelSection}>Pilih Metode Pembayaran</Text>
            <View style={styles.metodeRow}>
              {(
                [
                  { id: "qris", label: "QRIS" },
                  { id: "va", label: "VA BSI" },
                  { id: "tunai", label: "Tunai di Meja" },
                ] as const
              ).map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() => setMetode(m.id)}
                  style={[
                    styles.metodeBtn,
                    metode === m.id && styles.metodeBtnAktif,
                  ]}
                >
                  <Text
                    style={[
                      styles.metodeTeks,
                      metode === m.id && styles.metodeTeksAktif,
                    ]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {metode === "qris" ? (
              <View style={styles.infoBayar}>
                <View style={styles.qrisHead}>
                  <MaterialCommunityIcons
                    name="qrcode"
                    size={40}
                    color={warna.greenDeep}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tebal}>
                      BANK SAMPAH SYARIAH FEBI UINSA
                    </Text>
                    <Text style={styles.metaKecil}>
                      NMID: ID1020261102998 · Nominal: Rp 10.000
                    </Text>
                  </View>
                </View>
                <Text style={styles.metaKecil}>
                  Scan QRIS resmi BSS di meja timbang atau m-Banking (BSI
                  Mobile, BCA, Mandiri, BRI, GoPay, OVO, ShopeePay, DANA), lalu
                  lampirkan bukti transfernya di bawah.
                </Text>
              </View>
            ) : null}

            {metode === "va" ? (
              <View style={styles.infoBayar}>
                <Text style={styles.metaKecil}>
                  Bank Syariah Indonesia (BSI) · a.n. BSS FEBI UINSA
                </Text>
                <View style={styles.vaBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.metaKecil}>Nomor Virtual Account</Text>
                    <Text style={styles.vaNomor}>99283-0822144099</Text>
                    <Text style={styles.metaKecil}>Nominal: Rp 10.000</Text>
                  </View>
                  <Pressable onPress={handleSalinVa} style={styles.btnSalin}>
                    <Text style={styles.btnSalinTeks}>
                      {salinVa ? "Tersalin" : "Salin VA"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {metode === "tunai" ? (
              <View style={styles.infoBayar}>
                <Text style={styles.tebal}>Bayar Tunai di Meja Timbang</Text>
                <Text style={styles.metaKecil}>
                  Biaya administrasi Rp 10.000 dapat diserahkan langsung kepada
                  Petugas Jaga saat penimbangan setoran perdana di Pos Meja
                  Timbang BSS FEBI UINSA.
                </Text>
              </View>
            ) : null}
          </Kartu>

          <Kartu>
            <Text style={styles.labelSection}>
              Follow Akun Instagram Resmi BSS &amp; Lab FEBI
            </Text>
            <View style={styles.igRow}>
              <Pressable
                onPress={() =>
                  Linking.openURL("https://www.instagram.com/bss_uinsa/")
                }
                style={styles.igBtn}
              >
                <Ionicons name="logo-instagram" size={18} color={warna.ink} />
                <Text style={styles.igTeks}>@bss_uinsa</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Linking.openURL(
                    "https://www.instagram.com/febi_uinsa_official/"
                  )
                }
                style={styles.igBtn}
              >
                <Ionicons name="logo-instagram" size={18} color={warna.ink} />
                <Text style={styles.igTeks}>Lab FEBI UINSA</Text>
              </Pressable>
            </View>
          </Kartu>

          <Kartu>
            <KartuFoto
              judul="1. Bukti Pembayaran / Struk Transfer"
              wajib={metode !== "tunai"}
              foto={buktiBayar}
              sedangProses={prosesSlot === "bayar"}
              onKamera={() => ambilFoto("bayar", "kamera")}
              onGaleri={() => ambilFoto("bayar", "galeri")}
              onHapus={() => setBuktiBayar(null)}
            />

            <KartuFoto
              judul="2. Bukti Follow IG Bank Sampah Syariah (@bss_uinsa)"
              wajib
              foto={buktiBss}
              sedangProses={prosesSlot === "bss"}
              onKamera={() => ambilFoto("bss", "kamera")}
              onGaleri={() => ambilFoto("bss", "galeri")}
              onHapus={() => setBuktiBss(null)}
            />

            <KartuFoto
              judul="3. Bukti Follow IG Lab FEBI UINSA"
              wajib
              foto={buktiLab}
              sedangProses={prosesSlot === "lab"}
              onKamera={() => ambilFoto("lab", "kamera")}
              onGaleri={() => ambilFoto("lab", "galeri")}
              onHapus={() => setBuktiLab(null)}
            />

            <Tombol
              judul="Kirim Pendaftaran & Bukti"
              onPress={handleKirimPendaftaran}
              loading={kirim}
              butuhOnline
            />
          </Kartu>
        </>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spasi.sm,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
  },
  backTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  judul: {
    fontSize: teks.judul,
    fontWeight: "700",
    color: warna.ink,
  },
  sub: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
  },
  alertError: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
    backgroundColor: warna.redSoft,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: radius.md,
    padding: spasi.md,
  },
  alertErrorTeks: {
    flex: 1,
    color: warna.red,
    fontSize: teks.kecil,
    fontWeight: "500",
  },
  labelSection: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.ink,
  },
  metodeRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  metodeBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: warna.border,
    backgroundColor: warna.white,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spasi.xs,
  },
  metodeBtnAktif: {
    borderColor: warna.green,
    backgroundColor: warna.greenSoft,
  },
  metodeTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
    textAlign: "center",
  },
  metodeTeksAktif: {
    color: warna.greenDeep,
  },
  infoBayar: {
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    padding: spasi.md,
    gap: spasi.xs,
  },
  qrisHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.md,
  },
  tebal: {
    fontSize: teks.kecil,
    fontWeight: "700",
    color: warna.ink,
  },
  metaKecil: {
    fontSize: teks.micro,
    color: warna.inkSoft,
    lineHeight: 18,
  },
  vaBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spasi.sm,
    marginTop: 4,
  },
  vaNomor: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.greenDeep,
  },
  btnSalin: {
    minHeight: 44,
    paddingHorizontal: spasi.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.card,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSalinTeks: {
    fontSize: teks.micro,
    fontWeight: "700",
    color: warna.ink,
  },
  igRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  igBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    backgroundColor: warna.white,
  },
  igTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  fotoBox: {
    gap: spasi.xs,
    paddingVertical: spasi.xs,
  },
  fotoLabel: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  wajib: {
    color: warna.red,
  },
  opsional: {
    color: warna.inkMuted,
    fontWeight: "400",
  },
  pilihRow: {
    flexDirection: "row",
    gap: spasi.sm,
  },
  btnPilih: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    backgroundColor: warna.white,
  },
  btnPilihTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  prosesBox: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: warna.border,
    borderRadius: radius.sm,
    backgroundColor: warna.white,
  },
  prosesTeks: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
  previewWrap: {
    flexDirection: "row",
    gap: spasi.md,
    borderWidth: 1,
    borderColor: "#b8dfc0",
    backgroundColor: warna.greenSoft,
    borderRadius: radius.sm,
    padding: spasi.sm,
    alignItems: "center",
  },
  previewImg: {
    width: 64,
    height: 64,
    borderRadius: 6,
    backgroundColor: warna.paper2,
  },
  previewInfo: {
    flex: 1,
    gap: 2,
  },
  previewNama: {
    fontSize: teks.micro,
    fontWeight: "700",
    color: warna.ink,
  },
  previewMeta: {
    fontSize: teks.micro,
    color: warna.greenDeep,
  },
  previewAksi: {
    flexDirection: "row",
    gap: spasi.sm,
    marginTop: 4,
  },
  btnKecil: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: warna.white,
    borderWidth: 1,
    borderColor: warna.border,
  },
  btnKecilTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.ink,
  },
  btnHapus: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: warna.redSoft,
  },
  btnHapusTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.red,
  },
  ringkasBox: {
    backgroundColor: warna.white,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
    padding: spasi.md,
    gap: 6,
  },
  ringkasItem: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
  },
});
