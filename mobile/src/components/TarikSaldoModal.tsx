import { Ionicons } from "@expo/vector-icons";
import {
  buatLinkWaPenarikanBendahara,
  formatMetodePenarikan,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  minimalPenarikanUntukMetode,
} from "@shared/aturan";
import { formatTanggalIndo, rp } from "@shared/format";
import * as Linking from "expo-linking";
import React, { useState } from "react";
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
import { useAjukanPenarikan } from "../features/nasabah/queries";
import { formatPesanError } from "../lib/pesanError";
import {
  Input,
  InputUang,
  Kartu,
  Lencana,
  radius,
  spasi,
  teks,
  Tombol,
  warna,
} from "../ui";

type MetodePilih = "ewallet" | "bank" | "tunai";

const EWALLET_LIST = ["DANA", "GoPay", "OVO", "ShopeePay", "LinkAja"] as const;
const BANK_LIST = [
  "Bank BSI",
  "Bank Mandiri",
  "Bank BRI",
  "Bank BCA",
  "Bank BNI",
  "Bank Jatim",
] as const;
const NOMINAL_CEPAT = [2000, 5000, 10000, 20000, 50000] as const;

type TarikSaldoModalProps = {
  tampil: boolean;
  onTutup: () => void;
  userId?: string;
  nasabahId?: string;
  nomorNasabah: string;
  namaNasabah: string;
  saldoTersedia: number;
  rekeningTersimpan?: string | null;
  noHpTersimpan?: string | null;
  nominalAwal?: number;
};

export function TarikSaldoModal(props: TarikSaldoModalProps) {
  return (
    <Modal
      visible={props.tampil}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={props.onTutup}
    >
      {props.tampil ? <TarikSaldoBody {...props} /> : null}
    </Modal>
  );
}

function TarikSaldoBody({
  onTutup,
  userId,
  nasabahId,
  nomorNasabah,
  namaNasabah,
  saldoTersedia,
  rekeningTersimpan,
  noHpTersimpan,
  nominalAwal,
}: TarikSaldoModalProps) {
  const mutasi = useAjukanPenarikan(userId, nasabahId);

  const [metode, setMetode] = useState<MetodePilih>("ewallet");
  const [provider, setProvider] = useState<string>("DANA");
  const [nomorTujuan, setNomorTujuan] = useState<string>(noHpTersimpan || "");
  const [nominal, setNominal] = useState<number>(
    nominalAwal && nominalAwal > 0
      ? Math.floor(nominalAwal)
      : MINIMAL_PENARIKAN_NONTUNAI_RP
  );
  const [catatan, setCatatan] = useState<string>("Penarikan saldo tabungan");
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [struk, setStruk] = useState<{
    id: string;
    nominal: number;
    metode: MetodePilih;
    tujuan: string;
    tanggal: string;
    waUrl: string;
  } | null>(null);

  const minNominal = minimalPenarikanUntukMetode(metode);

  const pilihMetode = (m: MetodePilih) => {
    setMetode(m);
    setErrorForm(null);
    const minBaru = minimalPenarikanUntukMetode(m);
    setNominal((prev) => (prev < minBaru ? minBaru : prev));
    if (m === "ewallet") {
      setProvider("DANA");
      setNomorTujuan(noHpTersimpan || "");
    } else if (m === "bank") {
      setProvider("Bank BSI");
      setNomorTujuan(rekeningTersimpan || "");
    } else {
      setProvider("Pos Jaga BSS FEBI");
      setNomorTujuan("Tunai di Meja Timbang");
    }
  };

  const handleKirim = async () => {
    setErrorForm(null);
    if (nominal < minNominal) {
      setErrorForm(
        metode === "tunai"
          ? `Minimal penarikan tunai adalah ${rp(minNominal)}.`
          : `Minimal penarikan via ${metode === "ewallet" ? "E-Wallet" : "Transfer Bank"} adalah ${rp(minNominal)} karena biaya dan pajak admin.`
      );
      return;
    }
    if (nominal > saldoTersedia) {
      setErrorForm(
        `Saldo tidak mencukupi. Saldo tersedia: ${rp(saldoTersedia)}.`
      );
      return;
    }
    if (metode !== "tunai" && !nomorTujuan.trim()) {
      setErrorForm("Nomor tujuan (Rekening / Nomor HP E-Wallet) wajib diisi.");
      return;
    }

    const infoTujuan =
      metode === "tunai"
        ? "Tunai di Pos Meja Timbang"
        : `${provider} · ${nomorTujuan.trim()}`;

    try {
      const noPenarikan = await mutasi.mutateAsync({
        nominal,
        metode,
        tujuanPencairan: infoTujuan,
        catatan,
      });

      const tanggal = formatTanggalIndo(new Date().toISOString());
      const waUrl = buatLinkWaPenarikanBendahara({
        id: noPenarikan,
        nomorNasabah,
        namaNasabah,
        nominal,
        metode,
        tujuan: infoTujuan,
        tanggal,
        catatan,
      });

      setStruk({
        id: noPenarikan,
        nominal,
        metode,
        tujuan: infoTujuan,
        tanggal,
        waUrl,
      });
    } catch (err) {
      setErrorForm(formatPesanError(err));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerJudul}>Penarikan Saldo Tabungan</Text>
          <Pressable
            onPress={onTutup}
            hitSlop={10}
            style={styles.closeBtn}
            accessibilityLabel="Tutup"
          >
            <Ionicons name="close" size={24} color={warna.ink} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {struk ? (
            <Kartu varian="hijau">
              <Lencana teksLabel="Pengajuan Tercatat" varian="hijau" />
              <Text style={styles.strukNominal}>{rp(struk.nominal)}</Text>
              <Text style={styles.strukMeta}>No. Penarikan: {struk.id}</Text>
              <Text style={styles.strukMeta}>
                Metode: {formatMetodePenarikan(struk.metode)}
              </Text>
              <Text style={styles.strukMeta}>Tujuan: {struk.tujuan}</Text>
              <Text style={styles.strukMeta}>Tanggal: {struk.tanggal}</Text>
              <Text style={styles.strukCatatan}>
                {struk.metode === "tunai"
                  ? "Tunjukkan nomor penarikan ini kepada Petugas / Bendahara di Pos Jaga saat pengambilan uang tunai."
                  : "Pengajuan tercatat dengan status Menunggu Validasi. Saldo akan ditransfer setelah diverifikasi Bendahara BSS."}
              </Text>

              <Tombol
                judul="Kirim Notifikasi ke WhatsApp Bendahara"
                onPress={() => Linking.openURL(struk.waUrl)}
              />
              <Tombol judul="Selesai" varian="sekunder" onPress={onTutup} />
            </Kartu>
          ) : (
            <>
              <Kartu varian="hijau">
                <Text style={styles.meta}>Saldo tersedia</Text>
                <Text style={styles.saldoBesar}>{rp(saldoTersedia)}</Text>
                <Text style={styles.meta}>
                  Min. Tunai {rp(MINIMAL_PENARIKAN_RP)} · Bank/E-Wallet{" "}
                  {rp(MINIMAL_PENARIKAN_NONTUNAI_RP)}
                </Text>
              </Kartu>

              <View style={styles.segRow}>
                {(
                  [
                    { id: "ewallet", label: "E-Wallet" },
                    { id: "bank", label: "Transfer Bank" },
                    { id: "tunai", label: "Tunai Pos" },
                  ] as const
                ).map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => pilihMetode(m.id)}
                    style={[
                      styles.segBtn,
                      metode === m.id && styles.segBtnAktif,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segTeks,
                        metode === m.id && styles.segTeksAktif,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {errorForm ? (
                <View style={styles.alertError}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={20}
                    color={warna.red}
                  />
                  <Text style={styles.alertErrorTeks}>{errorForm}</Text>
                </View>
              ) : null}

              <Kartu>
                {metode === "ewallet" || metode === "bank" ? (
                  <>
                    <Text style={styles.label}>
                      {metode === "ewallet" ? "Tujuan E-Wallet" : "Bank Tujuan"}
                    </Text>
                    <View style={styles.chipGrid}>
                      {(metode === "ewallet" ? EWALLET_LIST : BANK_LIST).map(
                        (item) => (
                          <Pressable
                            key={item}
                            onPress={() => setProvider(item)}
                            style={[
                              styles.chip,
                              provider === item && styles.chipAktif,
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipTeks,
                                provider === item && styles.chipTeksAktif,
                              ]}
                            >
                              {item}
                            </Text>
                          </Pressable>
                        )
                      )}
                    </View>
                    <Input
                      label={
                        metode === "ewallet"
                          ? `Nomor HP ${provider}`
                          : `Nomor Rekening ${provider}`
                      }
                      value={nomorTujuan}
                      onChangeText={setNomorTujuan}
                      placeholder={
                        metode === "ewallet" ? "081234567890" : "7182930412"
                      }
                      keyboardType="number-pad"
                    />
                  </>
                ) : (
                  <Text style={styles.infoTunai}>
                    Penarikan tunai memerlukan validasi Petugas / Bendahara saat
                    penyerahan uang di meja pelayanan Pos Jaga BSS.
                  </Text>
                )}

                <InputUang
                  label={`Nominal Penarikan (Min. ${rp(minNominal)})`}
                  nilai={nominal}
                  onChangeNilai={setNominal}
                  bantuan={
                    metode !== "tunai"
                      ? "Sudah termasuk ketentuan biaya/pajak administrasi."
                      : undefined
                  }
                />

                <View style={styles.chipGrid}>
                  {NOMINAL_CEPAT.filter((n) => n >= minNominal).map((n) => (
                    <Pressable
                      key={n}
                      onPress={() => setNominal(n)}
                      style={[styles.chip, nominal === n && styles.chipAktif]}
                    >
                      <Text
                        style={[
                          styles.chipTeks,
                          nominal === n && styles.chipTeksAktif,
                        ]}
                      >
                        {rp(n)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Input
                  label="Catatan (Opsional)"
                  value={catatan}
                  onChangeText={setCatatan}
                  placeholder="Penarikan saldo tabungan"
                />

                <Tombol
                  judul="Ajukan Penarikan Saldo"
                  onPress={handleKirim}
                  loading={mutasi.isPending}
                  butuhOnline
                />
              </Kartu>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: warna.paper,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spasi.lg,
    paddingVertical: spasi.md,
    backgroundColor: warna.paper2,
    borderBottomWidth: 1,
    borderBottomColor: warna.border,
  },
  headerJudul: {
    fontSize: teks.subjudul,
    fontWeight: "700",
    color: warna.ink,
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: spasi.lg,
    gap: spasi.md,
    paddingBottom: 32,
  },
  meta: {
    fontSize: teks.micro,
    color: warna.inkSoft,
  },
  saldoBesar: {
    fontSize: 26,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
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
    paddingHorizontal: spasi.xs,
  },
  segBtnAktif: {
    backgroundColor: warna.ink,
    borderColor: warna.ink,
  },
  segTeks: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.inkSoft,
    textAlign: "center",
  },
  segTeksAktif: {
    color: warna.white,
  },
  label: {
    fontSize: teks.kecil,
    fontWeight: "600",
    color: warna.ink,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spasi.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: spasi.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: warna.border,
    backgroundColor: warna.white,
    justifyContent: "center",
  },
  chipAktif: {
    backgroundColor: warna.green,
    borderColor: warna.green,
  },
  chipTeks: {
    fontSize: teks.micro,
    fontWeight: "600",
    color: warna.ink,
  },
  chipTeksAktif: {
    color: warna.white,
  },
  infoTunai: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    backgroundColor: warna.white,
    padding: spasi.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: warna.border,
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
  strukNominal: {
    fontSize: 28,
    fontWeight: "700",
    color: warna.greenDeep,
    fontVariant: ["tabular-nums"],
  },
  strukMeta: {
    fontSize: teks.kecil,
    color: warna.ink,
  },
  strukCatatan: {
    fontSize: teks.kecil,
    color: warna.inkSoft,
    lineHeight: 20,
    marginVertical: spasi.sm,
  },
});
