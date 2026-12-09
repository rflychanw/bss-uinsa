const BULAN_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const rp = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export const jt = (n: number) =>
  `Rp ${(n / 1_000_000).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  })} jt`;

export const kg = (n: number) =>
  `${n.toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })} kg`;

export const kg0 = (n: number) => `${Math.round(n).toLocaleString("id-ID")} kg`;

export function formatTanggalIndo(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = BULAN_SHORT[d.getMonth()] || "Jan";
  const yyyy = d.getFullYear();
  return `${dd} ${mm} ${yyyy}`;
}

export function formatTanggalJamIndo(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const tgl = formatTanggalIndo(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${tgl}, ${hh}:${mi}`;
}

export function toYmdWib(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return y && m && day ? `${y}-${m}-${day}` : "";
}

export function toIsoWibStartOfDay(ymd?: string): string {
  if (ymd && /^\d{4}-\d{2}-\d{2}$/.test(ymd.trim())) {
    return new Date(`${ymd.trim()}T00:00:00+07:00`).toISOString();
  }
  return new Date().toISOString();
}
