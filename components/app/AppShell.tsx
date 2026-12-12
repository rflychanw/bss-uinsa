"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { akunLokal, keluar, sesiSekarang } from "../../lib/auth";
import { getDaftarPenarikan, getDaftarSetoran } from "../../lib/bss";
import { hasSupabaseEnv } from "../../lib/supabase/client";
import { useBssRevision } from "../../lib/supabase/store";
import { keluarSupabase } from "../../lib/supabase/sync";

const ICONS: Record<string, ReactNode> = {
  home: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.2 10 3l6.5 5.2V16a1 1 0 0 1-1 1h-3.2v-4.6H7.7V17H4.5a1 1 0 0 1-1-1V8.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M6.5 5.5h10M6.5 10h10M6.5 14.5h10"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="3.5" cy="5.5" r="1" fill="currentColor" />
      <circle cx="3.5" cy="10" r="1" fill="currentColor" />
      <circle cx="3.5" cy="14.5" r="1" fill="currentColor" />
    </svg>
  ),
  calc: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="3.5" y="2.5" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6.5 6.5h7M6.5 10.5h2M11.5 10.5h2M6.5 13.5h2M11.5 13.5h2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="7" r="3.1" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4 17c0-2.8 2.7-4.6 6-4.6s6 1.8 6 4.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  scale: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 4v12M5 16h10M3 8h14M6.5 8 4 13h5L6.5 8Zm7 0L11 13h5l-2.5-5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  flow: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 13.5h10.5a3.5 3.5 0 0 0 0-7H6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M5.5 4 3 6.5l2.5 2.5M14.5 11l2.5 2.5-2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  report: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4.5 3.5h7l4 4V16a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 3 16V5a1.5 1.5 0 0 1 1.5-1.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M11.5 3.5V7.5H15.5M6.5 10.5h7M6.5 13.5h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  price: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 10.5V4.5h6l7 7-6 6-7-7Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="7" r="1.2" fill="currentColor" />
    </svg>
  ),
  verify: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 2.5 4 5v5.5c0 4.2 2.6 7.5 6 8.5 3.4-1 6-4.3 6-8.5V5l-6-2.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m7.5 10 2 2 3.5-4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  cash: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.5 7.5h.01M14.5 12.5h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 4.5a2 2 0 0 1 2-2H10v14.5H5.5a2 2 0 0 0-2 2v-14.5Zm13 0a2 2 0 0 0-2-2H10v14.5h4.5a2 2 0 0 1 2 2v-14.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  checkCircle: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="m7 10.2 2.1 2.1L13.5 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  more: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="5" cy="10" r="1.4" fill="currentColor" />
      <circle cx="10" cy="10" r="1.4" fill="currentColor" />
      <circle cx="15" cy="10" r="1.4" fill="currentColor" />
    </svg>
  ),
};

const LOGOUT_ICON = (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    className="dsh__logoutico"
    width={15}
    height={15}
  >
    <path
      d="M7.5 17.5h-3a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2h3M13.5 14.5l4-4.5-4-4.5M17.5 10H7.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

type NavItem = {
  href: string;
  label: string;
  mobileLabel: string;
  icon: string;
  desktopOnly?: boolean;
  mobileOnly?: boolean;
  badgeKey?: "penarikan" | "setoran" | "aktivasi";
};

const NAV_NASABAH: NavItem[] = [
  { href: "/nasabah", label: "Beranda", mobileLabel: "Beranda", icon: "home" },
  { href: "/nasabah/riwayat", label: "Riwayat Transaksi", mobileLabel: "Riwayat", icon: "list" },
  { href: "/nasabah/pengepul", label: "Alur Penjualan", mobileLabel: "Pengepul", icon: "flow", desktopOnly: true },
  { href: "/nasabah/kalkulator", label: "Kalkulator & Harga", mobileLabel: "Harga", icon: "calc" },
  { href: "/nasabah/profil", label: "Buku Tabungan", mobileLabel: "Tabungan", icon: "book" },
  { href: "/nasabah/akun", label: "Akun & Profil", mobileLabel: "Akun", icon: "user" },
];

const NAV_PETUGAS: NavItem[] = [
  { href: "/petugas", label: "Riwayat Pencatatan", mobileLabel: "Riwayat", icon: "list" },
  { href: "/petugas/setoran", label: "Catat Setoran", mobileLabel: "Setoran", icon: "scale" },
  { href: "/petugas/aktivasi", label: "Aktivasi Akun", mobileLabel: "Aktivasi", icon: "verify", badgeKey: "aktivasi" },
  { href: "/petugas/akun", label: "Akun Petugas", mobileLabel: "Akun", icon: "user" },
];

const NAV_BENDAHARA: NavItem[] = [
  { href: "/bendahara", label: "Ringkasan Keuangan", mobileLabel: "Ringkasan", icon: "home" },
  { href: "/bendahara/tarik", label: "Validasi Penarikan", mobileLabel: "Penarikan", icon: "cash", badgeKey: "penarikan" },
  { href: "/bendahara/setoran", label: "Verifikasi Setoran", mobileLabel: "Setoran", icon: "checkCircle", badgeKey: "setoran" },
  { href: "/bendahara/nasabah", label: "Tabungan Nasabah", mobileLabel: "Nasabah", icon: "user" },
  { href: "/bendahara/pengepul", label: "Alur Pengepul", mobileLabel: "Pengepul", icon: "flow", desktopOnly: true },
  { href: "/bendahara/pricelist", label: "Daftar Harga Sampah", mobileLabel: "Harga", icon: "price", desktopOnly: true },
  { href: "/bendahara/rekap", label: "Rekap & Ekspor", mobileLabel: "Rekap", icon: "report", desktopOnly: true },
  { href: "/bendahara/lainnya", label: "Lainnya & Akun", mobileLabel: "Lainnya", icon: "more" },
];

const NAV_ADMIN: NavItem[] = [
  { href: "/admin", label: "Ringkasan Sistem", mobileLabel: "Ringkasan", icon: "home" },
  { href: "/admin/nasabah", label: "Data & Akun Pengguna", mobileLabel: "Data Akun", icon: "user" },
  { href: "/admin/pricelist", label: "Daftar Harga Sampah", mobileLabel: "Harga", icon: "price" },
  { href: "/admin/pengepul", label: "Alur Penjualan Pengepul", mobileLabel: "Pengepul", icon: "flow" },
  { href: "/admin/rekap", label: "Laporan Keuangan", mobileLabel: "Laporan", icon: "report" },
];

export default function AppShell({
  role,
  children,
}: {
  role: "nasabah" | "admin" | "petugas" | "bendahara";
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const rev = useBssRevision();
  const sesi = useMemo(() => (rev === 0 ? null : sesiSekarang()), [rev]);
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const menuProfil = menuOpenPath === pathname;
  const menuProfilRef = useRef<HTMLDivElement>(null);

  // Tutup menu profil saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!menuProfil) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && menuProfilRef.current?.contains(target)) return;
      setMenuOpenPath(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpenPath(null);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("click", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("click", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuProfil]);

  const roleAktif = sesi?.role || role;

  const items =
    roleAktif === "nasabah"
      ? NAV_NASABAH
      : roleAktif === "petugas"
      ? NAV_PETUGAS
      : roleAktif === "admin"
      ? NAV_ADMIN
      : NAV_BENDAHARA;

  const namaUser =
    sesi?.nama ||
    (roleAktif === "nasabah"
      ? "Nasabah BSS"
      : roleAktif === "petugas"
      ? "Petugas Piket BSS"
      : roleAktif === "admin"
      ? "Sekretariat BSS"
      : "Bendahara BSS");

  const subUser =
    roleAktif === "nasabah"
      ? (sesi?.nomor || "BSS-0142")
      : (sesi?.jabatan ||
        sesi?.nomor ||
        (roleAktif === "petugas"
          ? "Petugas Jaga Pos"
          : roleAktif === "admin"
          ? "Administrator Sistem BSS"
          : "Bendahara Keuangan"));

  const initial = namaUser.charAt(0);

  const roleLabel =
    roleAktif === "petugas"
      ? "Ruang Petugas Jaga"
      : roleAktif === "admin"
      ? "Ruang Administrator Sistem"
      : roleAktif === "bendahara"
      ? "Ruang Bendahara Keuangan"
      : "Ruang Nasabah";

  const onKeluar = async () => {
    setMenuOpenPath(null);
    const tujuanKeluar = roleAktif === "nasabah" ? "/masuk" : "/portal-bss";
    if (hasSupabaseEnv()) {
      await keluarSupabase();
    } else {
      keluar();
    }
    router.replace(tujuanKeluar);
  };

  const badgeCounts = useMemo(() => {
    if (rev === 0) return { penarikan: 0, setoran: 0, aktivasi: 0 };
    return {
      penarikan: getDaftarPenarikan().filter((p) => p.status === "menunggu").length,
      setoran: getDaftarSetoran().filter((s) => s.statusVerifikasi === "menunggu_verifikasi").length,
      aktivasi: akunLokal().filter((a) => a.statusVerifikasi === "menunggu").length,
    };
  }, [rev]);

  const desktopItems = items.filter((it) => !it.mobileOnly);
  const mobileItems = items.filter((it) => !it.desktopOnly);

  const akunRoute =
    roleAktif === "nasabah"
      ? "/nasabah/akun"
      : roleAktif === "petugas"
      ? "/petugas/akun"
      : roleAktif === "bendahara"
      ? "/bendahara/lainnya"
      : "/admin/nasabah";

  const isActive = (href: string, forMobile = false) => {
    if (
      href === "/admin" ||
      href === "/nasabah" ||
      href === "/petugas" ||
      href === "/bendahara"
    ) {
      return pathname === href;
    }
    if (href === "/nasabah/akun" && pathname.startsWith("/nasabah/hapus-akun")) {
      return true;
    }
    if (
      forMobile &&
      href === "/bendahara/lainnya" &&
      (pathname.startsWith("/bendahara/pengepul") ||
        pathname.startsWith("/bendahara/pricelist") ||
        pathname.startsWith("/bendahara/rekap"))
    ) {
      return true;
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="dsh">
      {/* Bar atas (ponsel / tablet < 940px) */}
      <header className="dsh__top">
        <Link className="dsh__topbrand" href="/">
          <Image src="/logo-96.png" alt="" width={28} height={28} />
          <span>
            Bank Sampah Syariah <em>UINSA</em>
          </span>
        </Link>
        <div className="dsh__topme" ref={menuProfilRef}>
          <button
            type="button"
            className="dsh__topprofil"
            onClick={() =>
              setMenuOpenPath((aktifPath) => (aktifPath === pathname ? null : pathname))
            }
            aria-expanded={menuProfil}
            aria-haspopup="menu"
            aria-controls="profil-menu-mobile"
            aria-label={
              menuProfil
                ? `Tutup menu profil ${namaUser}`
                : `Buka menu profil ${namaUser}`
            }
          >
            <span className="dsh__avatar dsh__avatar--sm" aria-hidden="true">
              {initial}
            </span>
            <span className="dsh__topname">{namaUser.split(" ")[0]}</span>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="dsh__topchevron"
              width={14}
              height={14}
            >
              <path
                d="m5.5 8 4.5 4.5L14.5 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {menuProfil ? (
            <div
              className="dsh__profilmenu"
              id="profil-menu-mobile"
              role="menu"
              aria-label="Menu profil"
            >
              <div className="dsh__profilhead">
                <span className="dsh__avatar" aria-hidden="true">
                  {initial}
                </span>
                <span className="dsh__mewho">
                  <strong>{namaUser}</strong>
                  <em>{subUser}</em>
                </span>
              </div>

              <p className="dsh__profilrole">{roleLabel}</p>

              <Link
                href={akunRoute}
                role="menuitem"
                onClick={() => setMenuOpenPath(null)}
                className="dsh__profillink"
              >
                {roleAktif === "admin" ? "Kelola Akun Pengguna" : "Akun & Pengaturan"}
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={onKeluar}
                className="dsh__profillogout"
                aria-label="Logout / Keluar dari akun"
              >
                {LOGOUT_ICON}
                Logout / Keluar
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {/* Sidebar (desktop >= 940px) */}
      <aside className="dsh__side">
        <Link className="dsh__brand" href="/">
          <Image src="/logo-96.png" alt="" width={34} height={34} />
          <span>
            Bank Sampah Syariah <em>UINSA</em>
          </span>
        </Link>

        <p className="dsh__role">{roleLabel}</p>

        <nav className="dsh__nav" aria-label="Menu utama">
          {desktopItems.map((it) => {
            const badge = it.badgeKey ? badgeCounts[it.badgeKey] : 0;
            return (
              <Link
                key={it.href}
                href={it.href}
                className="dsh__navlink"
                data-active={isActive(it.href)}
                aria-current={isActive(it.href) ? "page" : undefined}
              >
                <span className="dsh__ico">{ICONS[it.icon]}</span>
                <span>{it.label}</span>
                {badge > 0 ? <span className="dsh__navbadge">{badge}</span> : null}
              </Link>
            );
          })}
        </nav>

        <div className="dsh__me">
          <span className="dsh__avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="dsh__mewho">
            <strong>{namaUser}</strong>
            <em>{subUser}</em>
          </span>
        </div>

        <button
          type="button"
          onClick={onKeluar}
          className="dsh__logoutbtn"
          aria-label="Logout / Keluar dari akun"
        >
          {LOGOUT_ICON}
          Logout / Keluar
        </button>
      </aside>

      {/* Isi konten halaman */}
      <main className="dsh__main">{children}</main>

      {/* Navigasi bawah ponsel (Bottom Navigation Bar < 940px) */}
      <nav className="dsh__bottom" aria-label="Menu navigasi bawah ponsel">
        {mobileItems.map((it) => {
          const active = isActive(it.href, true);
          const badge = it.badgeKey ? badgeCounts[it.badgeKey] : 0;
          return (
            <Link
              key={it.href}
              href={it.href}
              className="dsh__bottomlink"
              data-active={active}
              aria-current={active ? "page" : undefined}
            >
              <span className="dsh__ico">
                {ICONS[it.icon]}
                {badge > 0 ? (
                  <span className="dsh__bottombadge" aria-label={`${badge} menunggu`}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              <span className="dsh__bottomlabel">{it.mobileLabel || it.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
