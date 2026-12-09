export const KELOMPOK_JENIS_DEFAULT = [
  "[A] KERTAS",
  "[B] PLASTIK 1",
  "[C] PLASTIK 2",
  "[C] PLASTIK 3",
  "[D] LOGAM & BESI",
  "[E] KACA & LAINNYA",
] as const;

export function ekstrakPrefixKode(jenis: string): string {
  const match = jenis.match(/^\[\s*([A-Z])\s*\]/i);
  if (match) return match[1].toUpperCase();
  const upper = jenis.toUpperCase();
  if (upper.includes("KERTAS")) return "A";
  if (upper.includes("PLASTIK 2") || upper.includes("PLASTIK 3")) return "C";
  if (upper.includes("PLASTIK")) return "B";
  if (upper.includes("LOGAM") || upper.includes("BESI")) return "D";
  return "E";
}

export function buatKodeSampahOtomatis(
  jenis: string,
  kodeTerpakaiList: string[]
): string {
  const prefix = ekstrakPrefixKode(jenis);
  const terpakai = new Set(
    kodeTerpakaiList.map((k) => k.trim().toUpperCase())
  );
  let nomor = 1;
  while (terpakai.has(`${prefix}${nomor}`)) {
    nomor += 1;
  }
  return `${prefix}${nomor}`;
}

export function hariIniYmdWib(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}
