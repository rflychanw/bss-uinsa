/**
 * Model data, ringkasan saldo, dan helper lokal Bank Sampah Syariah (BSS) UINSA.
 */

import { catatSetoranTerakhirAkun, semuaAkun } from "./auth";
import {
  admin,
  BATCH_PENGEPUL_AWAL,
  DAFTAR_NASABAH_MASTER,
  DAFTAR_PENARIKAN_AWAL,
  NASABAH_DEMO,
  PRICELIST_AWAL,
  RIWAYAT_SETORAN_AWAL,
} from "./bss-demo-data";
import { hasSupabaseEnv } from "./supabase/client";
import { getSupabaseStore, notifyBssDataUpdated } from "./supabase/store";
import {
  buatLinkWaPenarikanBendahara,
  formatMetodePenarikan,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  minimalPenarikanUntukMetode,
  WA_BENDAHARA_NOMOR,
  type MetodePenarikan,
  type Status,
  type StatusSetoran,
  type StatusVerifikasiSetoran,
} from "../shared/aturan";
import { jt, kg, kg0, rp } from "../shared/format";

export {
  admin,
  buatLinkWaPenarikanBendahara,
  DAFTAR_NASABAH_MASTER,
  formatMetodePenarikan,
  jt,
  kg,
  kg0,
  MINIMAL_PENARIKAN_NONTUNAI_RP,
  MINIMAL_PENARIKAN_RP,
  minimalPenarikanUntukMetode,
  NASABAH_DEMO,
  PRICELIST_AWAL,
  RIWAYAT_SETORAN_AWAL,
  rp,
  WA_BENDAHARA_NOMOR,
  type MetodePenarikan,
  type Status,
  type StatusSetoran,
  type StatusVerifikasiSetoran,
};

export type PenarikanUang = {
  id: string;
  nomorNasabah: string;
  namaNasabah: string;
  tanggal: string;
  nominal: number;
  metode: MetodePenarikan;
  tujuan?: string;
  catatan?: string;
  status: "selesai" | "menunggu";
  petugas: string;
};

export type Setoran = {
  id: string;
  tanggal: string;
  jenis: string;
  berat: number;
  nilai: number;
  status: Status;
  statusSrs?: StatusSetoran;
};

export type JenisSampah = {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  jenis?: string;
  hargaPerKg: number;
  satuan: string;
  deskripsi: string;
  updateTerakhir?: string;
  berlakuMulaiYmd?: string;
};

export type NasabahMaster = {
  nomor: string;
  nama: string;
  email: string;
  fakultas: string;
  saldoAkhir?: number;
  totalSetorKg?: number;
  totalBeratKg?: number;
  totalDisalurkan?: number;
  estimasiGudang?: number;
  estimasiBelumTerjual?: number;
  akumulasiTersalurkan?: number;
  terakhir?: string;
  status: string;
  terdaftar?: string;
};

export type SetoranNasabah = {
  id: string;
  nomorNasabah: string;
  namaNasabah: string;
  tanggal: string;
  jenisSampahId: string;
  jenisSampahNama: string;
  beratKg: number;
  jumlahSatuan?: string;
  estimasiNilai: number;
  nilaiRealisasi?: number;
  status: StatusSetoran;
  statusVerifikasi?: StatusVerifikasiSetoran;
  batchPengepulId?: string;
  dicatatOleh: string;
};

export type NasabahProfil = {
  nomor: string;
  nama: string;
  email: string;
  prodiFakultas: string;
  terdaftarSejak: string;
  totalBeratKg: number;
  estimasiBelumTerjual: number;
  akumulasiTersalurkan: number;
  totalSedekah: number;
};

export type TahapAlur =
  | "terkumpul"
  | "dijual_ke_pengepul"
  | "uang_diterima"
  | "disalurkan_ke_nasabah";

export type PenyaluranPerNasabah = {
  nomorNasabah: string;
  namaNasabah: string;
  beratKg: number;
  proporsiPersen: number;
  hakUang: number;
};

export type BatchPenjualanPengepul = {
  id: string;
  nomorBatch: string;
  namaPengepul: string;
  tahap: TahapAlur;
  totalBeratKg: number;
  estimasiAwal: number;
  nilaiJualPengepul: number;
  uangDiterima: number;
  totalDisalurkan?: number;
  selisihKasBss: number;
  tanggalTerkumpul: string;
  tanggalJual?: string;
  tanggalUangDiterima?: string;
  tanggalDisalurkan?: string;
  dicatatOleh: string;
  daftarSetoranId: string[];
  penyaluran: PenyaluranPerNasabah[];
};

/* ------------------------------------------- Data bawaan demo dikelola di ./bss-demo-data */

/* --------------------------------- Storage Helpers untuk Sinkronisasi Dinamis & Persisten */

const PENARIKAN_KEY = "bss:penarikan:v3";
const PRICELIST_KEY = "bss:pricelist:v4";
const SETORAN_KEY = "bss:setoran:v3";

const adaJendela = () => typeof window !== "undefined";

export function getDaftarPenarikan(): PenarikanUang[] {
  if (hasSupabaseEnv() && adaJendela() && getSupabaseStore().ready) {
    return getSupabaseStore().penarikanList;
  }
  if (!adaJendela()) return DAFTAR_PENARIKAN_AWAL;
  try {
    const raw = window.localStorage.getItem(PENARIKAN_KEY);
    return raw ? JSON.parse(raw) : DAFTAR_PENARIKAN_AWAL;
  } catch {
    return DAFTAR_PENARIKAN_AWAL;
  }
}

export function simpanPenarikan(list: PenarikanUang[]) {
  if (!adaJendela()) return;
  try {
    window.localStorage.setItem(PENARIKAN_KEY, JSON.stringify(list));
    notifyBssDataUpdated();
  } catch {
    /* abaikan */
  }
}

export function tambahPenarikan(input: Omit<PenarikanUang, "id">): PenarikanUang {
  const list = getDaftarPenarikan();
  const idBaru = `TRK-00${list.length + 24}`;
  const baru: PenarikanUang = { ...input, id: idBaru };
  const updated = [baru, ...list];
  simpanPenarikan(updated);
  return baru;
}

export function validasiPenarikanTunai(id: string, namaPetugas: string): PenarikanUang[] {
  const list = getDaftarPenarikan();
  const updated = list.map((p) =>
    p.id === id
      ? {
        ...p,
        status: "selesai" as const,
        petugas: namaPetugas,
      }
      : p
  );
  simpanPenarikan(updated);
  return updated;
}

export const validasiPenarikan = validasiPenarikanTunai;

export function getPricelist(): JenisSampah[] {
  if (hasSupabaseEnv() && adaJendela() && getSupabaseStore().pricelistReady) {
    return getSupabaseStore().pricelist;
  }
  if (!adaJendela()) return PRICELIST_AWAL;
  try {
    const raw = window.localStorage.getItem(PRICELIST_KEY);
    return raw ? JSON.parse(raw) : PRICELIST_AWAL;
  } catch {
    return PRICELIST_AWAL;
  }
}

export function getBatchesPengepul(): BatchPenjualanPengepul[] {
  if (hasSupabaseEnv() && adaJendela() && getSupabaseStore().ready) {
    return getSupabaseStore().batchList;
  }
  return BATCH_PENGEPUL_AWAL;
}

export function simpanPricelist(list: JenisSampah[]) {
  if (!adaJendela()) return;
  try {
    window.localStorage.setItem(PRICELIST_KEY, JSON.stringify(list));
    notifyBssDataUpdated();
  } catch {
    /* abaikan */
  }
}

export function getDaftarSetoran(): SetoranNasabah[] {
  if (hasSupabaseEnv() && adaJendela() && getSupabaseStore().ready) {
    return getSupabaseStore().setoranList;
  }
  if (!adaJendela()) return RIWAYAT_SETORAN_AWAL;
  try {
    const raw = window.localStorage.getItem(SETORAN_KEY);
    return raw ? JSON.parse(raw) : RIWAYAT_SETORAN_AWAL;
  } catch {
    return RIWAYAT_SETORAN_AWAL;
  }
}

export function simpanSetoran(list: SetoranNasabah[]) {
  if (!adaJendela()) return;
  try {
    window.localStorage.setItem(SETORAN_KEY, JSON.stringify(list));
    notifyBssDataUpdated();
  } catch {
    /* abaikan */
  }
}

export function tambahSetoranBaru(item: SetoranNasabah) {
  const current = getDaftarSetoran();
  const updated = [item, ...current];
  simpanSetoran(updated);
  catatSetoranTerakhirAkun(item.nomorNasabah, item.tanggal);
}

export function tambahBanyakSetoranBaru(items: SetoranNasabah[]) {
  const current = getDaftarSetoran();
  const updated = [...items, ...current];
  simpanSetoran(updated);
  for (const item of items) {
    catatSetoranTerakhirAkun(item.nomorNasabah, item.tanggal);
  }
  return updated;
}

/* --------------------------------- Evaluasi Keaktifan Nasabah (> 1 Bulan) & Statistik Monitoring */

const BULAN_INDO_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  ags: 7,
  agustus: 7,
  aug: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
};

export function parseTanggalIndo(tglStr?: string): Date | null {
  if (!tglStr) return null;
  const s = tglStr.trim().toLowerCase();
  if (!s || s === "belum pernah") return null;
  if (s === "hari ini") {
    return new Date();
  }

  // Format ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  // Format "29 Okt 2026" atau "5 Sep 2026"
  const parts = s.replace(/,/g, "").split(/\s+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const monKey = parts[1].replace(/[^a-z]/g, "");
    const year = parseInt(parts[2], 10);
    const month = BULAN_INDO_MAP[monKey];
    if (!isNaN(day) && month !== undefined && !isNaN(year)) {
      return new Date(year, month, day);
    }
  }

  const parsed = new Date(tglStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Nasabah dianggap TIDAK AKTIF ketika tidak menyetor sampah lebih dari 1 bulan (> 30 hari),
 * dan dianggap AKTIF kembali jika sudah menyetor sampah lagi (<= 30 hari).
 */
export function evaluasiKeaktifanNasabah(terakhirSetor?: string): {
  aktif: boolean;
  statusLabel: "Aktif" | "Tidak Aktif";
  selisihHari: number;
  terakhir: string;
} {
  const tgl = parseTanggalIndo(terakhirSetor);
  if (!tgl) {
    return {
      aktif: false,
      statusLabel: "Tidak Aktif",
      selisihHari: 45,
      terakhir: terakhirSetor || "Belum menyetor > 1 bln",
    };
  }

  const refNow = Date.now();
  const diffMs = refNow - tgl.getTime();
  const selisihHari = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const aktif = selisihHari <= 30;

  return {
    aktif,
    statusLabel: aktif ? "Aktif" : "Tidak Aktif",
    selisihHari,
    terakhir: terakhirSetor || "-",
  };
}

/**
 * Mengambil daftar ringkasan nasabah yang tersinkronisasi dengan data akun dan riwayat setoran.
 */
export function getDaftarNasabahMaster(): (NasabahMaster & {
  selisihHari?: number;
  aktif: boolean;
  sandi?: string;
})[] {
  if (hasSupabaseEnv() && adaJendela() && getSupabaseStore().ready) {
    return getSupabaseStore().nasabahMasterList;
  }
  const akunNasabah = semuaAkun().filter((a) => a.role === "nasabah");
  return akunNasabah.map((a) => {
    const fallbackMaster = DAFTAR_NASABAH_MASTER.find((m) => m.nomor === a.nomor);
    const tglTerakhir = a.terakhirSetor || fallbackMaster?.terakhir || a.tanggalDaftar;
    const evalStatus = evaluasiKeaktifanNasabah(tglTerakhir);

    const fakLabel =
      a.fakultas && a.prodi
        ? `${a.fakultas} (${a.prodi})`
        : a.fakultas || fallbackMaster?.fakultas || "Umum";

    return {
      nomor: a.nomor,
      nama: a.nama,
      email: a.email,
      sandi: a.sandi,
      fakultas: fakLabel,
      totalSetorKg: a.totalSetorKg ?? fallbackMaster?.totalSetorKg ?? 0,
      totalBeratKg: a.totalSetorKg ?? fallbackMaster?.totalSetorKg ?? 0,
      estimasiBelumTerjual: a.estimasiBelumTerjual ?? fallbackMaster?.estimasiBelumTerjual ?? 0,
      akumulasiTersalurkan: a.akumulasiTersalurkan ?? fallbackMaster?.akumulasiTersalurkan ?? 0,
      terakhir: evalStatus.terakhir,
      status: evalStatus.statusLabel,
      aktif: evalStatus.aktif,
      selisihHari: evalStatus.selisihHari,
      terdaftar: a.tanggalDaftar || String(new Date().getFullYear()),
    };
  });
}

export function hitungStatistikMonitoring() {
  const daftarAkun = semuaAkun();
  const petugasList = daftarAkun.filter((a) => a.role === "petugas");
  const bendaharaList = daftarAkun.filter((a) => a.role === "bendahara");
  const adminList = daftarAkun.filter((a) => a.role === "admin");
  const nasabahList = getDaftarNasabahMaster();

  const nasabahAktifList = nasabahList.filter((n) => n.aktif);
  const nasabahTidakAktifList = nasabahList.filter((n) => !n.aktif);

  return {
    jumlahPetugas: petugasList.length,
    jumlahBendahara: bendaharaList.length,
    jumlahAdmin: adminList.length,
    jumlahStaff: petugasList.length + bendaharaList.length,
    totalNasabah: nasabahList.length,
    nasabahAktif: nasabahAktifList.length,
    nasabahTidakAktif: nasabahTidakAktifList.length,
    totalSemuaAkun: daftarAkun.length,
    petugasList,
    bendaharaList,
    adminList,
    nasabahList,
    nasabahAktifList,
    nasabahTidakAktifList,
  };
}

export const STATISTIK_MONITORING_KOSONG: ReturnType<
  typeof hitungStatistikMonitoring
> = {
  jumlahPetugas: 0,
  jumlahBendahara: 0,
  jumlahAdmin: 0,
  jumlahStaff: 0,
  totalNasabah: 0,
  nasabahAktif: 0,
  nasabahTidakAktif: 0,
  totalSemuaAkun: 0,
  petugasList: [],
  bendaharaList: [],
  adminList: [],
  nasabahList: [],
  nasabahAktifList: [],
  nasabahTidakAktifList: [],
};

export function verifikasiSetoran(id: string, namaPetugas: string): SetoranNasabah[] {
  const current = getDaftarSetoran();
  const updated = current.map((s) =>
    s.id === id
      ? {
        ...s,
        statusVerifikasi: "terverifikasi" as const,
        dicatatOleh: namaPetugas,
      }
      : s
  );
  simpanSetoran(updated);
  return updated;
}

export function tolakSetoran(id: string): SetoranNasabah[] {
  const updated = getDaftarSetoran().filter((s) => s.id !== id);
  simpanSetoran(updated);
  return updated;
}

export type RingkasanSaldoNasabah = {
  semuaSetoran: SetoranNasabah[];
  semuaPenarikan: PenarikanUang[];
  setoranTerverifikasi: SetoranNasabah[];
  setoranMenunggu: SetoranNasabah[];
  totalSaldoTerverifikasi: number;
  totalMenungguVerifikasiRp: number;
  totalMenungguVerifikasiKg: number;
  totalBeratTerverifikasiKg: number;
  totalBeratSemuaKg: number;
  totalDitarikSelesai: number;
  totalDitarikMenunggu: number;
  saldoTersedia: number;
};

let cachedSaldoSnapshot: {
  setoranRef: SetoranNasabah[];
  penarikanRef: PenarikanUang[];
  masterRef: NasabahMaster[];
  map: Map<string, RingkasanSaldoNasabah>;
} | null = null;

function createEmptyRingkasan(): RingkasanSaldoNasabah {
  return {
    semuaSetoran: [],
    semuaPenarikan: [],
    setoranTerverifikasi: [],
    setoranMenunggu: [],
    totalSaldoTerverifikasi: 0,
    totalMenungguVerifikasiRp: 0,
    totalMenungguVerifikasiKg: 0,
    totalBeratTerverifikasiKg: 0,
    totalBeratSemuaKg: 0,
    totalDitarikSelesai: 0,
    totalDitarikMenunggu: 0,
    saldoTersedia: 0,
  };
}

/** Menghitung ringkasan saldo seluruh nasabah dalam satu lintasan (O(N + M)) dan men-cache snapshotnya. */
export function hitungRingkasanSaldoSemuaNasabah(): Map<string, RingkasanSaldoNasabah> {
  const semuaSetoran = getDaftarSetoran();
  const semuaPenarikan = getDaftarPenarikan();
  const masterList =
    hasSupabaseEnv() && adaJendela() && getSupabaseStore().ready
      ? getSupabaseStore().nasabahMasterList
      : [];

  if (
    cachedSaldoSnapshot &&
    cachedSaldoSnapshot.setoranRef === semuaSetoran &&
    cachedSaldoSnapshot.penarikanRef === semuaPenarikan &&
    cachedSaldoSnapshot.masterRef === masterList
  ) {
    return cachedSaldoSnapshot.map;
  }

  const map = new Map<string, RingkasanSaldoNasabah>();
  const getOrInit = (nomor: string) => {
    let entry = map.get(nomor);
    if (!entry) {
      entry = createEmptyRingkasan();
      map.set(nomor, entry);
    }
    return entry;
  };

  for (const s of semuaSetoran) {
    const entry = getOrInit(s.nomorNasabah);
    entry.semuaSetoran.push(s);
    entry.totalBeratSemuaKg += s.beratKg;
    if (s.statusVerifikasi === "menunggu_verifikasi") {
      entry.setoranMenunggu.push(s);
      entry.totalMenungguVerifikasiRp += s.estimasiNilai;
      entry.totalMenungguVerifikasiKg += s.beratKg;
    } else {
      entry.setoranTerverifikasi.push(s);
      entry.totalSaldoTerverifikasi += s.nilaiRealisasi ?? s.estimasiNilai;
      entry.totalBeratTerverifikasiKg += s.beratKg;
    }
  }

  for (const p of semuaPenarikan) {
    const entry = getOrInit(p.nomorNasabah);
    entry.semuaPenarikan.push(p);
    if (p.status === "selesai") {
      entry.totalDitarikSelesai += p.nominal;
    } else if (p.status === "menunggu") {
      entry.totalDitarikMenunggu += p.nominal;
    }
  }

  const masterByNomor = new Map<string, NasabahMaster>();
  for (const m of masterList) {
    masterByNomor.set(m.nomor, m);
    getOrInit(m.nomor);
  }

  for (const [nomor, entry] of map) {
    const m = masterByNomor.get(nomor);
    entry.saldoTersedia =
      typeof m?.saldoAkhir === "number"
        ? Math.max(0, m.saldoAkhir)
        : Math.max(0, entry.totalSaldoTerverifikasi - entry.totalDitarikSelesai);
  }

  cachedSaldoSnapshot = {
    setoranRef: semuaSetoran,
    penarikanRef: semuaPenarikan,
    masterRef: masterList,
    map,
  };
  return map;
}

export function hitungRingkasanSaldoNasabah(nomorNasabah: string): RingkasanSaldoNasabah {
  return (
    hitungRingkasanSaldoSemuaNasabah().get(nomorNasabah) ??
    createEmptyRingkasan()
  );
}

export function getKategoriSampah(jenisSampahId: string, nama = ""): string {
  const id = (jenisSampahId || "").toUpperCase();
  const nm = (nama || "").toLowerCase();

  if (id.startsWith("A") || nm.includes("kardus") || nm.includes("kertas") || nm.includes("hvs") || nm.includes("koran")) {
    return "Kertas";
  }
  if (id.startsWith("B") || nm.includes("plastik") || nm.includes("pet") || nm.includes("galon") || nm.includes("gelas")) {
    return "Plastik";
  }
  if (
    id.startsWith("C") ||
    id.startsWith("K") ||
    id.startsWith("L") ||
    nm.includes("besi") ||
    nm.includes("logam") ||
    nm.includes("aluminium") ||
    nm.includes("tembaga") ||
    nm.includes("kaleng")
  ) {
    return "Logam";
  }
  if (id.startsWith("D") || id.startsWith("J") || nm.includes("kaca") || nm.includes("beling") || nm.includes("sirup")) {
    return "Kaca";
  }
  return "Lain-lain";
}
