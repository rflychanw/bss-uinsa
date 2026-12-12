import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const roundo = localFont({
  src: [
    { path: "./fonts/roundo-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/roundo-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/roundo-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/roundo-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-roundo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bank Sampah Syariah UINSA",
  description:
    "Bank Sampah Syariah UIN Sunan Ampel Surabaya menimbang sampah anorganik mahasiswa dan warga kampus, mencatatnya di buku tabungan, lalu mengubahnya jadi rupiah.",
  openGraph: {
    title: "Bank Sampah Syariah UINSA",
    description:
      "Sampah kampus, jadi saldo. Bank sampah laboratorium FEBI UIN Sunan Ampel Surabaya.",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={roundo.variable}>
      <body>{children}</body>
    </html>
  );
}
