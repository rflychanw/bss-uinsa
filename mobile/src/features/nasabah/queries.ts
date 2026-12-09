import type { MetodePenarikan } from "@shared/aturan";
import type {
  PenarikanSaldoRow,
  PenjualanPengepulRow,
  PenyaluranNasabahRow,
  SetoranNasabahRow,
  VSaldoNasabahRow,
} from "@shared/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export const PAGE_SIZE = 20;

export const nasabahKeys = {
  saldo: (userId: string) => ["nasabah", "saldo", userId] as const,
  aktivitas: (nasabahId: string) => ["nasabah", "aktivitas", nasabahId] as const,
  setoran: (nasabahId: string, bulan: string, status: string) =>
    ["nasabah", "setoran", nasabahId, bulan, status] as const,
  penarikan: (nasabahId: string, bulan: string) =>
    ["nasabah", "penarikan", nasabahId, bulan] as const,
  pengepul: (nasabahId: string) => ["nasabah", "pengepul", nasabahId] as const,
};

export type SetoranDenganJenis = Pick<
  SetoranNasabahRow,
  | "id"
  | "no_transaksi"
  | "berat_kg"
  | "jumlah_satuan"
  | "harga_satuan_saat_setor"
  | "estimasi_nilai_total"
  | "nilai_realisasi"
  | "status_verifikasi"
  | "status_penjualan"
  | "tanggal_setor"
> & {
  jenis_sampah: {
    nama_sampah: string;
    kode_sampah: string;
    satuan: string;
  } | null;
};

export type PenarikanRingkas = Pick<
  PenarikanSaldoRow,
  | "id"
  | "no_penarikan"
  | "nominal"
  | "metode"
  | "tujuan_pencairan"
  | "catatan"
  | "status"
  | "tanggal_pengajuan"
  | "tanggal_validasi"
>;

export type AktivitasRingkas = {
  uid: string;
  id: string;
  tipe: "masuk" | "keluar";
  judul: string;
  sub: string;
  nominal: number;
  tanggalIso: string;
  isPending: boolean;
  statusLabel: string;
};

const SALDO_COLUMNS =
  "nasabah_id, user_id, no_buku_tabungan, nama_lengkap, email, status_pendaftaran, terakhir_setor_at, is_aktif_menyetor, total_berat_semua_kg, total_kredit_valid, total_menunggu_verifikasi_rp, total_debet_selesai, total_penarikan_menunggu, saldo_tersedia";

const SETORAN_COLUMNS =
  "id, no_transaksi, berat_kg, jumlah_satuan, harga_satuan_saat_setor, estimasi_nilai_total, nilai_realisasi, status_verifikasi, status_penjualan, tanggal_setor, jenis_sampah:jenis_sampah_id(nama_sampah, kode_sampah, satuan)";

const PENARIKAN_COLUMNS =
  "id, no_penarikan, nominal, metode, tujuan_pencairan, catatan, status, tanggal_pengajuan, tanggal_validasi";

function hitungRentangBulanWib(bulanKey: string): { start: string; end: string } | null {
  if (!bulanKey || bulanKey === "semua") return null;
  const m = bulanKey.match(/^(\d{4})-(\d{2})$/);
  if (!m) return null;
  const year = parseInt(m[1], 10);
  const month = parseInt(m[2], 10); // 1-12
  const start = new Date(`${m[1]}-${m[2]}-01T00:00:00+07:00`);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const end = new Date(
    `${nextYear}-${String(nextMonth).padStart(2, "0")}-01T00:00:00+07:00`
  );
  return { start: start.toISOString(), end: end.toISOString() };
}

export function useSaldoNasabah(userId?: string) {
  return useQuery({
    queryKey: nasabahKeys.saldo(userId || ""),
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_saldo_dan_keaktifan_nasabah")
        .select(SALDO_COLUMNS)
        .eq("user_id", userId!)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data as VSaldoNasabahRow | null) ?? null;
    },
  });
}

export function useAktivitasTerbaru(nasabahId?: string) {
  return useQuery({
    queryKey: nasabahKeys.aktivitas(nasabahId || ""),
    enabled: Boolean(nasabahId),
    queryFn: async () => {
      const [setoranRes, penarikanRes] = await Promise.all([
        supabase
          .from("setoran_nasabah")
          .select(SETORAN_COLUMNS)
          .eq("nasabah_id", nasabahId!)
          .order("tanggal_setor", { ascending: false })
          .limit(5),
        supabase
          .from("penarikan_saldo")
          .select(PENARIKAN_COLUMNS)
          .eq("nasabah_id", nasabahId!)
          .order("tanggal_pengajuan", { ascending: false })
          .limit(5),
      ]);

      if (setoranRes.error) throw new Error(setoranRes.error.message);
      if (penarikanRes.error) throw new Error(penarikanRes.error.message);

      const setorRows = (setoranRes.data as unknown as SetoranDenganJenis[]) || [];
      const tarikRows = (penarikanRes.data as PenarikanRingkas[]) || [];

      const gabungan: AktivitasRingkas[] = [
        ...setorRows.map((s) => ({
          uid: `in-${s.id}`,
          id: s.no_transaksi,
          tipe: "masuk" as const,
          judul: s.jenis_sampah?.nama_sampah || "Setoran Sampah",
          sub: s.jumlah_satuan || `${Number(s.berat_kg)} kg`,
          nominal: Number(s.nilai_realisasi ?? s.estimasi_nilai_total),
          tanggalIso: s.tanggal_setor,
          isPending: s.status_verifikasi === "menunggu_verifikasi",
          statusLabel:
            s.status_verifikasi === "menunggu_verifikasi"
              ? "Menunggu Verifikasi Petugas"
              : s.status_verifikasi === "ditolak"
                ? "Ditolak"
                : "Terverifikasi · Saldo Masuk",
        })),
        ...tarikRows.map((p) => ({
          uid: `out-${p.id}`,
          id: p.no_penarikan,
          tipe: "keluar" as const,
          judul:
            p.metode === "tunai"
              ? "Tarik Tunai di Pos Jaga"
              : p.metode === "donasi"
                ? "Donasi ke BSS"
                : p.tujuan_pencairan || "Pencairan Non-Tunai",
          sub: p.no_penarikan,
          nominal: Number(p.nominal),
          tanggalIso: p.tanggal_pengajuan,
          isPending: p.status === "menunggu",
          statusLabel:
            p.status === "menunggu"
              ? "Menunggu Validasi Petugas"
              : p.status === "ditolak"
                ? "Ditolak"
                : "Pencairan Selesai",
        })),
      ];

      gabungan.sort((a, b) => b.tanggalIso.localeCompare(a.tanggalIso));
      return gabungan.slice(0, 5);
    },
  });
}

export function useRiwayatSetoranInfinite(
  nasabahId: string | undefined,
  bulanKey: string,
  statusFilter: "semua" | "terverifikasi" | "menunggu_verifikasi"
) {
  return useInfiniteQuery({
    queryKey: nasabahKeys.setoran(nasabahId || "", bulanKey, statusFilter),
    enabled: Boolean(nasabahId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("setoran_nasabah")
        .select(SETORAN_COLUMNS)
        .eq("nasabah_id", nasabahId!)
        .order("tanggal_setor", { ascending: false })
        .range(from, to);

      if (statusFilter !== "semua") {
        q = q.eq("status_verifikasi", statusFilter);
      }
      const rentang = hitungRentangBulanWib(bulanKey);
      if (rentang) {
        q = q.gte("tanggal_setor", rentang.start).lt("tanggal_setor", rentang.end);
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data as unknown as SetoranDenganJenis[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useRiwayatPenarikanInfinite(
  nasabahId: string | undefined,
  bulanKey: string
) {
  return useInfiniteQuery({
    queryKey: nasabahKeys.penarikan(nasabahId || "", bulanKey),
    enabled: Boolean(nasabahId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("penarikan_saldo")
        .select(PENARIKAN_COLUMNS)
        .eq("nasabah_id", nasabahId!)
        .order("tanggal_pengajuan", { ascending: false })
        .range(from, to);

      const rentang = hitungRentangBulanWib(bulanKey);
      if (rentang) {
        q = q
          .gte("tanggal_pengajuan", rentang.start)
          .lt("tanggal_pengajuan", rentang.end);
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data as PenarikanRingkas[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useAjukanPenarikan(userId?: string, nasabahId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      nominal: number;
      metode: Exclude<MetodePenarikan, "transfer" | "donasi">;
      tujuanPencairan: string;
      catatan?: string;
    }) => {
      if (!nasabahId) {
        throw new Error("Rekening nasabah tidak ditemukan.");
      }

      const { data, error } = await supabase
        .from("penarikan_saldo")
        .insert({
          nasabah_id: nasabahId,
          validator_id: null,
          nominal: input.nominal,
          metode: input.metode,
          tujuan_pencairan: input.tujuanPencairan,
          catatan: input.catatan?.trim() || "Penarikan saldo tabungan",
          status: "menunggu",
          tanggal_pengajuan: new Date().toISOString(),
        })
        .select("no_penarikan")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Gagal mengajukan penarikan saldo.");
      }
      return data.no_penarikan as string;
    },
    onSuccess: () => {
      if (userId) qc.invalidateQueries({ queryKey: nasabahKeys.saldo(userId) });
      if (nasabahId) {
        qc.invalidateQueries({ queryKey: nasabahKeys.aktivitas(nasabahId) });
        qc.invalidateQueries({
          queryKey: ["nasabah", "penarikan", nasabahId],
        });
      }
    },
  });
}

export type BatchPengepulRingkas = Pick<
  PenjualanPengepulRow,
  | "id"
  | "no_penjualan"
  | "nama_pengepul"
  | "tanggal_penjualan"
  | "total_berat_kg"
  | "status_tahapan"
  | "tanggal_disalurkan"
>;

export type PenyaluranMilikNasabah = Pick<
  PenyaluranNasabahRow,
  | "id"
  | "penjualan_pengepul_id"
  | "proporsi_persen"
  | "nominal_hak_nasabah"
  | "status_penyaluran"
  | "tanggal_disalurkan"
>;

export function useBatchPengepulInfinite(nasabahId?: string) {
  return useInfiniteQuery({
    queryKey: nasabahKeys.pengepul(nasabahId || ""),
    enabled: Boolean(nasabahId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data: batchData, error: batchErr } = await supabase
        .from("penjualan_pengepul")
        .select(
          "id, no_penjualan, nama_pengepul, tanggal_penjualan, total_berat_kg, status_tahapan, tanggal_disalurkan"
        )
        .order("tanggal_penjualan", { ascending: false })
        .range(from, to);

      if (batchErr) throw new Error(batchErr.message);
      const batches = (batchData as BatchPengepulRingkas[]) || [];
      if (batches.length === 0) return [];

      const batchIds = batches.map((b) => b.id);
      const { data: penyaluranData } = await supabase
        .from("penyaluran_nasabah")
        .select(
          "id, penjualan_pengepul_id, proporsi_persen, nominal_hak_nasabah, status_penyaluran, tanggal_disalurkan"
        )
        .eq("nasabah_id", nasabahId!)
        .in("penjualan_pengepul_id", batchIds);

      const penyaluranByBatch: Record<string, PenyaluranMilikNasabah[]> = {};
      for (const row of (penyaluranData as PenyaluranMilikNasabah[]) || []) {
        if (!penyaluranByBatch[row.penjualan_pengepul_id]) {
          penyaluranByBatch[row.penjualan_pengepul_id] = [];
        }
        penyaluranByBatch[row.penjualan_pengepul_id].push(row);
      }

      return batches.map((b) => {
        const list = penyaluranByBatch[b.id] || [];
        const totalHak = list.reduce(
          (acc, x) => acc + Number(x.nominal_hak_nasabah),
          0
        );
        return {
          ...b,
          hakNasabahRp: totalHak,
          jumlahItemDisalurkan: list.length,
        };
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useUpdateProfilNasabah(userId?: string, nasabahId?: string) {
  return useMutation({
    mutationFn: async (input: {
      namaLengkap: string;
      noHp: string;
      rekeningPencairan: string;
    }) => {
      if (!userId || !nasabahId) {
        throw new Error("Sesi nasabah tidak ditemukan.");
      }
      const nama = input.namaLengkap.trim();
      if (nama.length < 2) {
        throw new Error("Nama lengkap minimal 2 karakter.");
      }

      const [uRes, nRes] = await Promise.all([
        supabase
          .from("users")
          .update({ nama_lengkap: nama })
          .eq("id", userId),
        supabase
          .from("nasabah")
          .update({
            no_hp: input.noHp.trim() || null,
            rekening_pencairan: input.rekeningPencairan.trim() || null,
          })
          .eq("id", nasabahId),
      ]);

      if (uRes.error) throw new Error(uRes.error.message);
      if (nRes.error) throw new Error(nRes.error.message);
    },
  });
}
