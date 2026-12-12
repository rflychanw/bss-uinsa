import type { MetodePenarikan } from "@shared/aturan";
import { toIsoWibStartOfDay } from "@shared/format";
import type {
  PenarikanSaldoRow,
  PenjualanPengepulRow,
  PenyaluranNasabahRow,
  SetoranNasabahRow,
  StatusTahapanType,
  VSaldoNasabahRow,
} from "@shared/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { pricelistKeys } from "../pricelist/queries";

export const PAGE_SIZE = 20;

export type RingkasanBendaharaData = {
  kewajiban_wadiah: number;
  total_nasabah: number;
  nasabah_aktif: number;
  nasabah_menunggu: number;
  stok_gudang_kg: number;
  estimasi_gudang_rp: number;
  total_berat_terkelola_kg: number;
  kas_operasional_bss: number;
  penarikan_menunggu_jumlah: number;
  penarikan_menunggu_rp: number;
  setoran_menunggu_jumlah: number;
  setoran_menunggu_rp: number;
};

export const bendaharaKeys = {
  ringkasan: () => ["bendahara", "ringkasan"] as const,
  penarikan: (segmen: "menunggu" | "riwayat") =>
    ["bendahara", "penarikan", segmen] as const,
  setoranMenunggu: () => ["bendahara", "setoran", "menunggu"] as const,
  nasabah: (cari: string, filter: string) =>
    ["bendahara", "nasabah", cari, filter] as const,
  detailNasabah: (nasabahId: string) =>
    ["bendahara", "detail-nasabah", nasabahId] as const,
  pengepul: () => ["bendahara", "pengepul"] as const,
  rekap: (periode: "bulan" | "3bulan" | "semua") =>
    ["bendahara", "rekap", periode] as const,
};

export function useRingkasanBendahara() {
  return useQuery({
    queryKey: bendaharaKeys.ringkasan(),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ringkasan_bendahara");
      if (error) throw new Error(error.message);
      return data as RingkasanBendaharaData;
    },
  });
}

export type PenarikanBendaharaItem = Pick<
  PenarikanSaldoRow,
  | "id"
  | "no_penarikan"
  | "nasabah_id"
  | "nominal"
  | "metode"
  | "tujuan_pencairan"
  | "catatan"
  | "status"
  | "tanggal_pengajuan"
  | "tanggal_validasi"
> & {
  nasabah: {
    no_buku_tabungan: string;
    users: { nama_lengkap: string } | null;
  } | null;
};

export function usePenarikanBendaharaInfinite(segmen: "menunggu" | "riwayat") {
  return useInfiniteQuery({
    queryKey: bendaharaKeys.penarikan(segmen),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let q = supabase
        .from("penarikan_saldo")
        .select(
          "id, no_penarikan, nasabah_id, nominal, metode, tujuan_pencairan, catatan, status, tanggal_pengajuan, tanggal_validasi, nasabah:nasabah_id(no_buku_tabungan, users:user_id(nama_lengkap))"
        )
        .range(from, to);

      if (segmen === "menunggu") {
        q = q
          .eq("status", "menunggu")
          .order("tanggal_pengajuan", { ascending: true });
      } else {
        q = q
          .in("status", ["selesai", "ditolak"])
          .order("tanggal_pengajuan", { ascending: false });
      }

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data as unknown as PenarikanBendaharaItem[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useValidasiPenarikan(validatorId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      penarikanId: string;
      statusBaru: "selesai" | "ditolak";
    }) => {
      if (!validatorId) throw new Error("Sesi bendahara tidak valid.");
      const { error } = await supabase
        .from("penarikan_saldo")
        .update({
          status: input.statusBaru,
          validator_id: validatorId,
          tanggal_validasi: new Date().toISOString(),
        })
        .eq("id", input.penarikanId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bendahara", "penarikan"] });
      qc.invalidateQueries({ queryKey: bendaharaKeys.ringkasan() });
      qc.invalidateQueries({ queryKey: ["bendahara", "nasabah"] });
    },
  });
}

export function useCatatPenarikanLangsung(validatorId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      nasabahId: string;
      nominal: number;
      metode: Exclude<MetodePenarikan, "transfer" | "donasi">;
      tujuan: string;
      catatan?: string;
    }) => {
      if (!validatorId) throw new Error("Sesi bendahara tidak valid.");
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("penarikan_saldo")
        .insert({
          nasabah_id: input.nasabahId,
          validator_id: validatorId,
          nominal: input.nominal,
          metode: input.metode,
          tujuan_pencairan: input.tujuan,
          catatan: input.catatan?.trim() || "Penarikan langsung loket bendahara",
          status: "selesai",
          tanggal_pengajuan: nowIso,
          tanggal_validasi: nowIso,
        })
        .select("no_penarikan")
        .single();
      if (error || !data) {
        throw new Error(error?.message || "Gagal mencatat penarikan.");
      }
      return data.no_penarikan as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bendahara", "penarikan"] });
      qc.invalidateQueries({ queryKey: bendaharaKeys.ringkasan() });
      qc.invalidateQueries({ queryKey: ["bendahara", "nasabah"] });
    },
  });
}

export type SetoranMenungguItem = Pick<
  SetoranNasabahRow,
  | "id"
  | "no_transaksi"
  | "berat_kg"
  | "jumlah_satuan"
  | "estimasi_nilai_total"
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
  petugas: { nama_lengkap: string } | null;
};

export function useSetoranMenungguInfinite() {
  return useInfiniteQuery({
    queryKey: bendaharaKeys.setoranMenunggu(),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from("setoran_nasabah")
        .select(
          "id, no_transaksi, berat_kg, jumlah_satuan, estimasi_nilai_total, tanggal_setor, nasabah:nasabah_id(no_buku_tabungan, users:user_id(nama_lengkap)), jenis_sampah:jenis_sampah_id(kode_sampah, nama_sampah), petugas:petugas_id(nama_lengkap)"
        )
        .eq("status_verifikasi", "menunggu_verifikasi")
        .order("tanggal_setor", { ascending: true })
        .range(from, to);

      if (error) throw new Error(error.message);
      return (data as unknown as SetoranMenungguItem[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useVerifikasiSetoran(verifierId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      setoranId: string;
      statusBaru: "terverifikasi" | "ditolak";
    }) => {
      if (!verifierId) throw new Error("Sesi bendahara tidak valid.");
      const { error } = await supabase
        .from("setoran_nasabah")
        .update({
          status_verifikasi: input.statusBaru,
          verified_by: verifierId,
          verified_at: new Date().toISOString(),
        })
        .eq("id", input.setoranId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bendaharaKeys.setoranMenunggu() });
      qc.invalidateQueries({ queryKey: bendaharaKeys.ringkasan() });
      qc.invalidateQueries({ queryKey: ["bendahara", "nasabah"] });
    },
  });
}

export type NasabahTabunganRow = Pick<
  VSaldoNasabahRow,
  | "nasabah_id"
  | "user_id"
  | "no_buku_tabungan"
  | "nama_lengkap"
  | "email"
  | "status_pendaftaran"
  | "terakhir_setor_at"
  | "is_aktif_menyetor"
  | "total_berat_semua_kg"
  | "total_kredit_valid"
  | "total_debet_selesai"
  | "saldo_tersedia"
>;

export function useDaftarNasabahInfinite(
  cari: string,
  filter: "semua" | "aktif" | "tidak_aktif"
) {
  const q = cari.trim();
  return useInfiniteQuery({
    queryKey: bendaharaKeys.nasabah(q, filter),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let query = supabase
        .from("v_saldo_dan_keaktifan_nasabah")
        .select(
          "nasabah_id, user_id, no_buku_tabungan, nama_lengkap, email, status_pendaftaran, terakhir_setor_at, is_aktif_menyetor, total_berat_semua_kg, total_kredit_valid, total_debet_selesai, saldo_tersedia"
        )
        .order("nama_lengkap", { ascending: true })
        .range(from, to);

      if (filter === "aktif") {
        query = query.eq("is_aktif_menyetor", true);
      } else if (filter === "tidak_aktif") {
        query = query.eq("is_aktif_menyetor", false);
      }

      if (q) {
        const aman = q.replace(/[%_,]/g, "");
        if (aman) {
          query = query.or(
            `nama_lengkap.ilike.%${aman}%,no_buku_tabungan.ilike.%${aman}%,email.ilike.%${aman}%`
          );
        }
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data as NasabahTabunganRow[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useDetailMutasiNasabah(nasabahId?: string) {
  return useQuery({
    queryKey: bendaharaKeys.detailNasabah(nasabahId || ""),
    enabled: Boolean(nasabahId),
    queryFn: async () => {
      const [sRes, pRes] = await Promise.all([
        supabase
          .from("setoran_nasabah")
          .select(
            "id, no_transaksi, berat_kg, estimasi_nilai_total, nilai_realisasi, status_verifikasi, tanggal_setor, jenis_sampah:jenis_sampah_id(nama_sampah)"
          )
          .eq("nasabah_id", nasabahId!)
          .order("tanggal_setor", { ascending: false })
          .limit(10),
        supabase
          .from("penarikan_saldo")
          .select(
            "id, no_penarikan, nominal, metode, status, tanggal_pengajuan"
          )
          .eq("nasabah_id", nasabahId!)
          .order("tanggal_pengajuan", { ascending: false })
          .limit(10),
      ]);

      if (sRes.error) throw new Error(sRes.error.message);
      if (pRes.error) throw new Error(pRes.error.message);

      return {
        setoran: (sRes.data || []) as unknown as {
          id: string;
          no_transaksi: string;
          berat_kg: number;
          estimasi_nilai_total: number;
          nilai_realisasi: number | null;
          status_verifikasi: string;
          tanggal_setor: string;
          jenis_sampah: { nama_sampah: string } | null;
        }[],
        penarikan: (pRes.data || []) as {
          id: string;
          no_penarikan: string;
          nominal: number;
          metode: MetodePenarikan;
          status: string;
          tanggal_pengajuan: string;
        }[],
      };
    },
  });
}

export type BatchPengepulBendahara = Pick<
  PenjualanPengepulRow,
  | "id"
  | "no_penjualan"
  | "nama_pengepul"
  | "tanggal_penjualan"
  | "total_berat_kg"
  | "estimasi_nilai_awal"
  | "total_nilai_jual"
  | "nominal_uang_diterima"
  | "total_disalurkan"
  | "selisih_kas_bss"
  | "status_tahapan"
  | "tanggal_disalurkan"
> & {
  penyaluran_nasabah: (Pick<
    PenyaluranNasabahRow,
    "id" | "proporsi_persen" | "nominal_hak_nasabah" | "status_penyaluran"
  > & {
    nasabah: {
      no_buku_tabungan: string;
      users: { nama_lengkap: string } | null;
    } | null;
  })[];
};

export function useBatchPengepulBendaharaInfinite() {
  return useInfiniteQuery({
    queryKey: bendaharaKeys.pengepul(),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from("penjualan_pengepul")
        .select(
          "id, no_penjualan, nama_pengepul, tanggal_penjualan, total_berat_kg, estimasi_nilai_awal, total_nilai_jual, nominal_uang_diterima, total_disalurkan, selisih_kas_bss, status_tahapan, tanggal_disalurkan, penyaluran_nasabah(id, proporsi_persen, nominal_hak_nasabah, status_penyaluran, nasabah:nasabah_id(no_buku_tabungan, users:user_id(nama_lengkap)))"
        )
        .order("tanggal_penjualan", { ascending: false })
        .range(from, to);

      if (error) throw new Error(error.message);
      return (data as unknown as BatchPengepulBendahara[]) || [];
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
  });
}

export function useUpdateTahapPengepul(bendaharaId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      batch: BatchPengepulBendahara;
      tahapBaru: StatusTahapanType;
    }) => {
      if (!bendaharaId) throw new Error("Sesi bendahara tidak valid.");
      const { batch, tahapBaru } = input;

      const totalHak = batch.penyaluran_nasabah.reduce(
        (acc, p) => acc + Number(p.nominal_hak_nasabah),
        0
      );
      const totalDisalurkan =
        tahapBaru === "disalurkan_ke_nasabah"
          ? totalHak || Number(batch.nominal_uang_diterima)
          : Number(batch.total_disalurkan || 0);
      const selisihKas = Math.max(
        0,
        Number(batch.nominal_uang_diterima) - totalDisalurkan
      );
      const nowIso = new Date().toISOString();

      const { error: updErr } = await supabase
        .from("penjualan_pengepul")
        .update({
          status_tahapan: tahapBaru,
          total_disalurkan: totalDisalurkan,
          selisih_kas_bss: selisihKas,
          tanggal_disalurkan:
            tahapBaru === "disalurkan_ke_nasabah" ? nowIso : undefined,
        })
        .eq("id", batch.id);

      if (updErr) throw new Error(updErr.message);

      if (tahapBaru === "disalurkan_ke_nasabah") {
        const [sRes, pRes] = await Promise.all([
          supabase
            .from("setoran_nasabah")
            .update({ status_penjualan: "disalurkan" })
            .eq("penjualan_pengepul_id", batch.id),
          supabase
            .from("penyaluran_nasabah")
            .update({
              status_penyaluran: "disalurkan",
              tanggal_disalurkan: nowIso,
            })
            .eq("penjualan_pengepul_id", batch.id),
        ]);
        if (sRes.error) throw new Error(sRes.error.message);
        if (pRes.error) throw new Error(pRes.error.message);
      }

      const { error: logErr } = await supabase
        .from("riwayat_tahapan_penjualan")
        .insert({
          penjualan_pengepul_id: batch.id,
          tahapan: tahapBaru,
          pencatat_id: bendaharaId,
          catatan: `Status batch ${batch.no_penjualan} diperbarui menjadi ${tahapBaru}.`,
        });

      if (logErr) throw new Error(logErr.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bendaharaKeys.pengepul() });
      qc.invalidateQueries({ queryKey: bendaharaKeys.ringkasan() });
    },
  });
}

export function useUpdateHargaPricelist(userId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      jenisSampahId: string;
      hargaBaru: number;
      berlakuMulaiYmd: string;
    }) => {
      if (!userId) throw new Error("Sesi pengelola diperlukan.");

      const { error: offErr } = await supabase
        .from("pricelist")
        .update({ is_active: false })
        .eq("jenis_sampah_id", input.jenisSampahId)
        .eq("is_active", true);
      if (offErr) throw new Error(offErr.message);

      const { error: insErr } = await supabase.from("pricelist").insert({
        jenis_sampah_id: input.jenisSampahId,
        harga_per_satuan: input.hargaBaru,
        berlaku_mulai: toIsoWibStartOfDay(input.berlakuMulaiYmd),
        created_by: userId,
        is_active: true,
      });
      if (insErr) throw new Error(insErr.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: pricelistKeys.all });
    },
  });
}

export function useTambahJenisSampah(userId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      kode: string;
      nama: string;
      kategori: string;
      satuan: string;
      hargaPerSatuan: number;
      berlakuMulaiYmd: string;
    }) => {
      if (!userId) throw new Error("Sesi pengelola diperlukan.");

      const { data: insertedJenis, error: jErr } = await supabase
        .from("jenis_sampah")
        .insert({
          kode_sampah: input.kode.trim().toUpperCase(),
          nama_sampah: input.nama.trim(),
          kategori: input.kategori,
          satuan: input.satuan.trim() || "kg",
          deskripsi: `${input.kategori} · ${input.nama.trim()}`,
          is_active: true,
        })
        .select("id")
        .single();

      if (jErr || !insertedJenis) {
        throw new Error(jErr?.message || "Gagal menambah jenis sampah.");
      }

      const { error: pErr } = await supabase.from("pricelist").insert({
        jenis_sampah_id: insertedJenis.id,
        harga_per_satuan: input.hargaPerSatuan,
        berlaku_mulai: toIsoWibStartOfDay(input.berlakuMulaiYmd),
        created_by: userId,
        is_active: true,
      });
      if (pErr) throw new Error(pErr.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: pricelistKeys.all });
    },
  });
}

export function useRekapPeriode(periode: "bulan" | "3bulan" | "semua") {
  return useQuery({
    queryKey: bendaharaKeys.rekap(periode),
    queryFn: async () => {
      let startIso: string | null = null;
      if (periode !== "semua") {
        const now = new Date();
        const wibMs = 7 * 60 * 60 * 1000;
        const wib = new Date(now.getTime() + wibMs);
        const startMonth =
          periode === "bulan" ? wib.getUTCMonth() : wib.getUTCMonth() - 2;
        startIso = new Date(
          Date.UTC(wib.getUTCFullYear(), startMonth, 1) - wibMs
        ).toISOString();
      }

      let qSetoran = supabase
        .from("setoran_nasabah")
        .select(
          "berat_kg, estimasi_nilai_total, nilai_realisasi, status_verifikasi"
        )
        .order("tanggal_setor", { ascending: false })
        .limit(5000);
      let qPenarikan = supabase
        .from("penarikan_saldo")
        .select("nominal, metode, status")
        .order("tanggal_pengajuan", { ascending: false })
        .limit(5000);

      if (startIso) {
        qSetoran = qSetoran.gte("tanggal_setor", startIso);
        qPenarikan = qPenarikan.gte("tanggal_pengajuan", startIso);
      }

      const [sRes, pRes] = await Promise.all([qSetoran, qPenarikan]);
      if (sRes.error) throw new Error(sRes.error.message);
      if (pRes.error) throw new Error(pRes.error.message);

      let totalSetoranKg = 0;
      let totalSetoranRp = 0;
      let jumlahSetoranValid = 0;
      for (const s of sRes.data || []) {
        if (s.status_verifikasi === "terverifikasi") {
          jumlahSetoranValid += 1;
          totalSetoranKg += Number(s.berat_kg);
          totalSetoranRp += Number(s.nilai_realisasi ?? s.estimasi_nilai_total);
        }
      }

      let totalPenarikanRp = 0;
      let totalDonasiRp = 0;
      let jumlahPenarikanSelesai = 0;
      for (const p of pRes.data || []) {
        if (p.status === "selesai") {
          jumlahPenarikanSelesai += 1;
          if (p.metode === "donasi") {
            totalDonasiRp += Number(p.nominal);
          } else {
            totalPenarikanRp += Number(p.nominal);
          }
        }
      }

      return {
        jumlahSetoranValid,
        totalSetoranKg,
        totalSetoranRp,
        jumlahPenarikanSelesai,
        totalPenarikanRp,
        totalDonasiRp,
      };
    },
  });
}
