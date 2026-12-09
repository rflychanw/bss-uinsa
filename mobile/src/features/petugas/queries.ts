import type {
  NasabahRow,
  SetoranNasabahRow,
  VPricelistAktifRow,
  VSaldoNasabahRow,
} from "@shared/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { supabase } from "../../lib/supabase";

export const PAGE_SIZE = 20;

export type PeriodePetugas = "hari" | "7hari" | "bulan" | "semua";

export const petugasKeys = {
  riwayat: (petugasId: string, periode: PeriodePetugas) =>
    ["petugas", "riwayat", petugasId, periode] as const,
  cariNasabah: (q: string) => ["petugas", "cari-nasabah", q] as const,
  antreanAktivasi: () => ["petugas", "aktivasi", "menunggu"] as const,
  signedUrl: (paths: string[]) => ["petugas", "signed-url", ...paths] as const,
};

export type SetoranPetugasItem = Pick<
  SetoranNasabahRow,
  | "id"
  | "no_transaksi"
  | "berat_kg"
  | "jumlah_satuan"
  | "estimasi_nilai_total"
  | "nilai_realisasi"
  | "status_verifikasi"
  | "tanggal_setor"
> & {
  nasabah: {
    no_buku_tabungan: string;
    users: { nama_lengkap: string } | null;
  } | null;
  jenis_sampah: {
    kode_sampah: string;
    nama_sampah: string;
  } | null;
};

export type PendaftarMenungguItem = Pick<
  NasabahRow,
  | "id"
  | "user_id"
  | "no_buku_tabungan"
  | "no_hp"
  | "metode_bayar_daftar"
  | "status_pendaftaran"
  | "bukti_bayar_url"
  | "bukti_ig_bss_url"
  | "bukti_ig_lab_url"
  | "tanggal_upload_bukti"
  | "created_at"
> & {
  users: { nama_lengkap: string; email: string } | null;
};

function startIsoPeriodeWib(periode: PeriodePetugas): string | null {
  if (periode === "semua") return null;
  const now = new Date();
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wibNow = new Date(now.getTime() + wibOffsetMs);
  const y = wibNow.getUTCFullYear();
  const m = wibNow.getUTCMonth();
  const d = wibNow.getUTCDate();

  if (periode === "hari") {
    return new Date(Date.UTC(y, m, d) - wibOffsetMs).toISOString();
  }
  if (periode === "7hari") {
    return new Date(Date.UTC(y, m, d - 6) - wibOffsetMs).toISOString();
  }
  return new Date(Date.UTC(y, m, 1) - wibOffsetMs).toISOString();
}

export function useRiwayatPetugasInfinite(
  petugasId: string | undefined,
  periode: PeriodePetugas
) {
  return useInfiniteQuery({
    queryKey: petugasKeys.riwayat(petugasId || "", periode),
    enabled: Boolean(petugasId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let q = supabase
        .from("setoran_nasabah")
        .select(
          "id, no_transaksi, berat_kg, jumlah_satuan, estimasi_nilai_total, nilai_realisasi, status_verifikasi, tanggal_setor, nasabah:nasabah_id(no_buku_tabungan, users:user_id(nama_lengkap)), jenis_sampah:jenis_sampah_id(kode_sampah, nama_sampah)"
        )
        .eq("petugas_id", petugasId!)
        .order("tanggal_setor", { ascending: false })
        .range(from, to);

      const startIso = startIsoPeriodeWib(periode);
      if (startIso) {
        q = q.gte("tanggal_setor", startIso);
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data as unknown as SetoranPetugasItem[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useCariNasabahAktif(cari: string) {
  const q = cari.trim();
  return useQuery({
    queryKey: petugasKeys.cariNasabah(q),
    queryFn: async () => {
      let query = supabase
        .from("v_saldo_dan_keaktifan_nasabah")
        .select(
          "nasabah_id, user_id, no_buku_tabungan, nama_lengkap, email, status_pendaftaran, saldo_tersedia"
        )
        .eq("status_pendaftaran", "aktif")
        .order("nama_lengkap", { ascending: true })
        .limit(20);

      if (q) {
        const aman = q.replace(/[%_,]/g, "");
        if (aman) {
          query = query.or(
            `nama_lengkap.ilike.%${aman}%,no_buku_tabungan.ilike.%${aman}%`
          );
        }
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (
        (data as Pick<
          VSaldoNasabahRow,
          | "nasabah_id"
          | "user_id"
          | "no_buku_tabungan"
          | "nama_lengkap"
          | "email"
          | "status_pendaftaran"
          | "saldo_tersedia"
        >[]) || []
      );
    },
  });
}

export function useTambahBanyakSetoran(petugasId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      nasabahId: string;
      items: {
        jenis: VPricelistAktifRow;
        beratKg: number;
        jumlahSatuan: string;
        estimasiNilai: number;
      }[];
    }) => {
      if (!petugasId) throw new Error("Sesi petugas tidak valid.");
      if (!input.nasabahId) throw new Error("Pilih nasabah terlebih dahulu.");
      if (input.items.length === 0) {
        throw new Error("Tambahkan minimal satu item sampah.");
      }

      const nowIso = new Date().toISOString();
      const rows = input.items.map((it) => ({
        nasabah_id: input.nasabahId,
        petugas_id: petugasId,
        jenis_sampah_id: it.jenis.jenis_sampah_id,
        pricelist_id: it.jenis.pricelist_id,
        berat_kg: it.beratKg,
        jumlah_satuan: it.jumlahSatuan,
        harga_satuan_saat_setor: Number(it.jenis.harga_per_satuan),
        estimasi_nilai_total: it.estimasiNilai,
        status_verifikasi: "menunggu_verifikasi",
        verified_by: null,
        verified_at: null,
        status_penjualan: "belum_terjual",
        jenis_pencairan: "tabungan_wadiah",
        is_lunas_di_depan: false,
        tanggal_setor: nowIso,
      }));

      const { data, error } = await supabase
        .from("setoran_nasabah")
        .insert(rows)
        .select("no_transaksi");

      if (error) throw new Error(error.message);
      return ((data as { no_transaksi: string }[]) || []).map(
        (r) => r.no_transaksi
      );
    },
    onSuccess: () => {
      if (petugasId) {
        qc.invalidateQueries({ queryKey: ["petugas", "riwayat", petugasId] });
      }
      qc.invalidateQueries({ queryKey: ["petugas", "cari-nasabah"] });
    },
  });
}

export function usePendaftarMenungguInfinite() {
  return useInfiniteQuery({
    queryKey: petugasKeys.antreanAktivasi(),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from("nasabah")
        .select(
          "id, user_id, no_buku_tabungan, no_hp, metode_bayar_daftar, status_pendaftaran, bukti_bayar_url, bukti_ig_bss_url, bukti_ig_lab_url, tanggal_upload_bukti, created_at, users:user_id(nama_lengkap, email)"
        )
        .eq("status_pendaftaran", "menunggu")
        .order("created_at", { ascending: true })
        .range(from, to);

      if (error) throw new Error(error.message);
      return (data as unknown as PendaftarMenungguItem[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useSignedUrlsBukti(rawPaths: (string | null | undefined)[]) {
  const validPaths = rawPaths.filter(
    (p): p is string =>
      Boolean(p && !p.startsWith("data:") && !p.startsWith("http"))
  );

  return useQuery({
    queryKey: petugasKeys.signedUrl(validPaths),
    enabled: validPaths.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const res = await apiFetch<{ ok: true; urls: Record<string, string> }>(
        "/api/storage/signed-url",
        {
          method: "POST",
          body: JSON.stringify({ paths: validPaths }),
        }
      );
      return res.urls || {};
    },
  });
}

export function useVerifikasiNasabah(petugasId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      nasabahId: string;
      statusBaru: "aktif" | "ditolak";
    }) => {
      if (!petugasId) throw new Error("Sesi petugas tidak valid.");
      const { error } = await supabase
        .from("nasabah")
        .update({
          status_pendaftaran: input.statusBaru,
          verified_by: petugasId,
          verified_at: new Date().toISOString(),
        })
        .eq("id", input.nasabahId);

      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: petugasKeys.antreanAktivasi() });
      qc.invalidateQueries({ queryKey: ["petugas", "cari-nasabah"] });
    },
  });
}
