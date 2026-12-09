import type { VPricelistAktifRow } from "@shared/types";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { PRICELIST_STALE_TIME } from "../../providers/QueryProvider";

const PRICELIST_COLUMNS =
  "jenis_sampah_id, kode_sampah, nama_sampah, kategori, satuan, deskripsi, pricelist_id, harga_per_satuan, berlaku_mulai";

export const pricelistKeys = {
  all: ["pricelist", "aktif"] as const,
};

export async function fetchPricelistAktif(): Promise<VPricelistAktifRow[]> {
  const { data, error } = await supabase
    .from("v_pricelist_aktif")
    .select(PRICELIST_COLUMNS)
    .order("kode_sampah", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data as VPricelistAktifRow[]) || [];
}

export function usePricelistAktif() {
  return useQuery({
    queryKey: pricelistKeys.all,
    queryFn: fetchPricelistAktif,
    staleTime: PRICELIST_STALE_TIME,
  });
}
