import { ApiError } from "./api";

export function formatPesanError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }

  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === "object" &&
          err !== null &&
          "message" in err &&
          typeof (err as { message?: unknown }).message === "string"
        ? String((err as { message: string }).message)
        : typeof err === "string"
          ? err
          : "";

  const lower = rawMessage.toLowerCase();

  if (
    lower.includes("network request failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("fetch failed") ||
    lower.includes("timed out") ||
    lower.includes("timeout")
  ) {
    return "Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.";
  }

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak cocok atau belum terdaftar.";
  }

  if (lower.includes("email not confirmed")) {
    return "Email belum terverifikasi.";
  }

  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Email tersebut sudah terdaftar.";
  }

  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.";
  }

  if (lower.includes("jwt expired") || lower.includes("session_not_found")) {
    return "Sesi Anda telah berakhir. Silakan masuk kembali.";
  }

  if (rawMessage.trim()) {
    return rawMessage.trim();
  }

  return "Terjadi kesalahan. Silakan coba lagi.";
}
