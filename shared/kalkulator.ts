import type { VPricelistAktifRow } from "./types";

export type SatuanKalkulator = "kg" | "gram" | "pcs";

export const KATEGORI_URUTAN = [
  "Kertas",
  "Plastik",
  "Logam",
  "Kaca",
  "Lain-lain",
] as const;

export function parseAngkaDesimal(raw: string): number {
  const cleaned = raw.replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  const normalized =
    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function hitungItemKalkulator(
  hargaPerSatuan: number,
  nilaiInput: string,
  satuan: SatuanKalkulator
): { beratKg: number; jumlahSatuan: string; estimasiRp: number } {
  const val = parseAngkaDesimal(nilaiInput);
  const beratKg =
    satuan === "gram" ? val / 1000 : satuan === "pcs" ? val * 1 : val;
  const jumlahSatuan =
    satuan === "pcs"
      ? `${val} pcs`
      : satuan === "gram"
        ? `${val} g`
        : `${val} kg`;
  const estimasiRp = Math.round(beratKg * hargaPerSatuan);
  return { beratKg, jumlahSatuan, estimasiRp };
}

export function kelompokkanPricelist(
  list: VPricelistAktifRow[]
): { kategori: string; items: VPricelistAktifRow[] }[] {
  const map = new Map<string, VPricelistAktifRow[]>();
  for (const k of KATEGORI_URUTAN) map.set(k, []);
  for (const item of list) {
    const kat = map.has(item.kategori) ? item.kategori : "Lain-lain";
    map.get(kat)!.push(item);
  }
  const hasil: { kategori: string; items: VPricelistAktifRow[] }[] = [];
  for (const [kategori, items] of map.entries()) {
    if (items.length > 0) hasil.push({ kategori, items });
  }
  return hasil;
}
