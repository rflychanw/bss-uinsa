import { supabase } from "./supabase";

const RAW_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  kode?: string;
  data?: unknown;

  constructor(status: number, pesan: string, kode?: string, data?: unknown) {
    super(pesan);
    this.name = "ApiError";
    this.status = status;
    this.kode = kode;
    this.data = data;
  }
}

type ApiFetchOptions = RequestInit & {
  skipAuth?: boolean;
};

export async function apiFetch<T = Record<string, unknown>>(
  path: string,
  init: ApiFetchOptions = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("EXPO_PUBLIC_API_BASE_URL belum dikonfigurasi.");
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!init.skipAuth && !headers.has("Authorization")) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers.set("Authorization", `Bearer ${session.access_token}`);
    }
  }

  const response = await fetch(url, {
    ...init,
    headers,
  });

  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.ok === false)) {
    const pesan =
      (payload && typeof payload.pesan === "string" && payload.pesan) ||
      (payload && typeof payload.message === "string" && payload.message) ||
      `Permintaan gagal (${response.status}).`;
    const kode =
      payload && typeof payload.kode === "string" ? payload.kode : undefined;
    throw new ApiError(response.status, pesan, kode, payload);
  }

  return (payload ?? {}) as T;
}
