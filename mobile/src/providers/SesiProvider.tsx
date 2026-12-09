import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NasabahRow, UserRow } from "@shared/types";
import type { Session } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { queryClient } from "./QueryProvider";

type SesiContextValue = {
  ready: boolean;
  loadingProfil: boolean;
  session: Session | null;
  profil: UserRow | null;
  nasabah: NasabahRow | null;
  pesanAuth: string | null;
  clearPesanAuth: () => void;
  refreshProfil: () => Promise<void>;
  keluar: (pesan?: string) => Promise<void>;
};

const SesiContext = createContext<SesiContextValue | null>(null);

const USER_COLUMNS =
  "id, email, username, nama_lengkap, nomor_induk_staf, jabatan, auth_provider, is_email_verified, role, is_active, deleted_at, created_at, updated_at";

const NASABAH_COLUMNS =
  "id, user_id, no_buku_tabungan, no_hp, rekening_pencairan, metode_bayar_daftar, status_pendaftaran, bukti_bayar_url, bukti_ig_bss_url, bukti_ig_lab_url, tanggal_upload_bukti, verified_by, verified_at, terakhir_setor_at, saldo_akhir, created_at, updated_at";

export function SesiProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loadingProfil, setLoadingProfil] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profil, setProfil] = useState<UserRow | null>(null);
  const [nasabah, setNasabah] = useState<NasabahRow | null>(null);
  const [pesanAuth, setPesanAuth] = useState<string | null>(null);

  const clearPesanAuth = useCallback(() => setPesanAuth(null), []);

  const bersihkanStateLokal = useCallback(async () => {
    queryClient.clear();
    try {
      const keys = await AsyncStorage.getAllKeys();
      const nonAuthKeys = keys.filter((k) => !k.startsWith("sb-"));
      if (nonAuthKeys.length > 0) {
        await AsyncStorage.multiRemove(nonAuthKeys);
      }
    } catch {
      /* abaikan */
    }
    setSession(null);
    setProfil(null);
    setNasabah(null);
  }, []);

  const keluar = useCallback(
    async (pesan?: string) => {
      try {
        await supabase.auth.signOut();
      } catch {
        /* tetap bersihkan sesi lokal */
      }
      await bersihkanStateLokal();
      if (pesan) {
        setPesanAuth(pesan);
      }
    },
    [bersihkanStateLokal]
  );

  const muatProfilDariSession = useCallback(
    async (sesiAktif: Session | null) => {
      if (!sesiAktif?.user?.id) {
        setProfil(null);
        setNasabah(null);
        return;
      }

      setLoadingProfil(true);
      try {
        const { data: userRow, error: userErr } = await supabase
          .from("users")
          .select(USER_COLUMNS)
          .eq("id", sesiAktif.user.id)
          .maybeSingle();

        if (userErr || !userRow || !userRow.is_active) {
          await keluar("Akun tidak aktif");
          return;
        }

        const typedUser = userRow as UserRow;
        setProfil(typedUser);

        if (typedUser.role === "nasabah") {
          const { data: nasabahRow } = await supabase
            .from("nasabah")
            .select(NASABAH_COLUMNS)
            .eq("user_id", typedUser.id)
            .maybeSingle();
          setNasabah((nasabahRow as NasabahRow | null) ?? null);
        } else {
          setNasabah(null);
        }
      } finally {
        setLoadingProfil(false);
      }
    },
    [keluar]
  );

  const refreshProfil = useCallback(async () => {
    const {
      data: { session: sesiSekarang },
    } = await supabase.auth.getSession();
    setSession(sesiSekarang);
    await muatProfilDariSession(sesiSekarang);
  }, [muatProfilDariSession]);

  useEffect(() => {
    let aktif = true;

    supabase.auth.getSession().then(async ({ data: { session: initSession } }) => {
      if (!aktif) return;
      setSession(initSession);
      await muatProfilDariSession(initSession);
      if (aktif) setReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!aktif) return;
      setSession(nextSession);
      if (event === "SIGNED_OUT" || !nextSession) {
        await bersihkanStateLokal();
        return;
      }
      if (
        event === "SIGNED_IN" ||
        event === "USER_UPDATED" ||
        event === "TOKEN_REFRESHED"
      ) {
        await muatProfilDariSession(nextSession);
      }
    });

    return () => {
      aktif = false;
      subscription.unsubscribe();
    };
  }, [bersihkanStateLokal, muatProfilDariSession]);

  return (
    <SesiContext.Provider
      value={{
        ready,
        loadingProfil,
        session,
        profil,
        nasabah,
        pesanAuth,
        clearPesanAuth,
        refreshProfil,
        keluar,
      }}
    >
      {children}
    </SesiContext.Provider>
  );
}

export function useSesi(): SesiContextValue {
  const ctx = useContext(SesiContext);
  if (!ctx) {
    throw new Error("useSesi harus dipanggil di dalam SesiProvider.");
  }
  return ctx;
}
