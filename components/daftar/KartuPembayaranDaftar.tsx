"use client";

import { useEffect, useRef, useState } from "react";

export type MetodeBayarDaftar = "qris" | "va" | "tunai";

type KartuPembayaranDaftarProps = {
  metode: MetodeBayarDaftar;
  onChangeMetode: (m: MetodeBayarDaftar) => void;
};

/** Pilihan metode pembayaran aktivasi beserta QRIS, Virtual Account BSI, atau tunai pos. */
export default function KartuPembayaranDaftar({
  metode,
  onChangeMetode,
}: KartuPembayaranDaftarProps) {
  const [salinVa, setSalinVa] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSalinVa = async () => {
    const nomor = "992830822144099";
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(nomor);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = nomor;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
    } catch {
      /* tetap tampilkan indikator tersalin jika fallback terbatas */
    }
    setSalinVa(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSalinVa(false), 2200);
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <label className="auth__label">Pilih Metode Pembayaran</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
          {(
            [
              ["qris", "QRIS BSS"],
              ["va", "VA BSI"],
              ["tunai", "Tunai di Meja"],
            ] as const
          ).map(([kode, label]) => (
            <button
              key={kode}
              type="button"
              onClick={() => onChangeMetode(kode)}
              style={{
                padding: "9px 6px",
                borderRadius: "6px",
                border: `2px solid ${metode === kode ? "#25632d" : "#dedad0"}`,
                background: metode === kode ? "#edf6ee" : "#ffffff",
                color: "var(--ink)",
                fontWeight: 600,
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {metode === "qris" && (
        <div
          style={{
            border: "1px solid #dedad0",
            borderRadius: "10px",
            padding: "16px",
            background: "#ffffff",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "2px solid #dc2626",
              paddingBottom: "8px",
              marginBottom: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "#dc2626",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "13px",
                  letterSpacing: "0.04em",
                  padding: "2px 8px",
                  borderRadius: "4px",
                }}
              >
                QRIS
              </span>
              <span
                style={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: "var(--ink-muted)",
                }}
              >
                Standar Pembayaran Nasional
              </span>
            </div>
            <span
              style={{
                fontSize: "10px",
                fontWeight: 800,
                color: "#dc2626",
                border: "1px solid #dc2626",
                padding: "1px 6px",
                borderRadius: "4px",
              }}
            >
              GPN
            </span>
          </div>

          <div style={{ textAlign: "center", marginBottom: "12px" }}>
            <strong style={{ display: "block", fontSize: "14px", color: "var(--ink)" }}>
              Bank Sampah Syariah FEBI UINSA
            </strong>
            <span
              style={{
                fontSize: "11px",
                color: "var(--ink-muted)",
                display: "block",
              }}
            >
              NMID: ID1020261102998 · A01
            </span>
            <span
              style={{
                display: "inline-block",
                marginTop: "4px",
                fontSize: "12px",
                fontWeight: 700,
                color: "#25632d",
                background: "#edf7ee",
                padding: "2px 10px",
                borderRadius: "6px",
              }}
            >
              Nominal: Rp 10.000
            </span>
          </div>

          <div
            style={{
              width: "190px",
              height: "190px",
              margin: "0 auto",
              padding: "10px",
              background: "#ffffff",
              border: "2px solid #221f19",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="170"
              height="170"
              viewBox="0 0 170 170"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Kode QR pembayaran QRIS BSS UINSA"
            >
              <rect width="170" height="170" fill="#ffffff" />
              <rect x="10" y="10" width="42" height="42" fill="#17140f" rx="4" />
              <rect x="17" y="17" width="28" height="28" fill="#ffffff" rx="2" />
              <rect x="23" y="23" width="16" height="16" fill="#17140f" rx="1" />
              <rect x="118" y="10" width="42" height="42" fill="#17140f" rx="4" />
              <rect x="125" y="17" width="28" height="28" fill="#ffffff" rx="2" />
              <rect x="131" y="23" width="16" height="16" fill="#17140f" rx="1" />
              <rect x="10" y="118" width="42" height="42" fill="#17140f" rx="4" />
              <rect x="17" y="125" width="28" height="28" fill="#ffffff" rx="2" />
              <rect x="23" y="131" width="16" height="16" fill="#17140f" rx="1" />
              <rect x="60" y="14" width="7" height="7" fill="#17140f" />
              <rect x="74" y="14" width="7" height="7" fill="#17140f" />
              <rect x="88" y="14" width="7" height="7" fill="#17140f" />
              <rect x="102" y="14" width="7" height="7" fill="#17140f" />
              <rect x="60" y="28" width="7" height="7" fill="#17140f" />
              <rect x="74" y="35" width="7" height="7" fill="#17140f" />
              <rect x="95" y="28" width="7" height="7" fill="#17140f" />
              <rect x="14" y="60" width="7" height="7" fill="#17140f" />
              <rect x="28" y="60" width="7" height="7" fill="#17140f" />
              <rect x="42" y="60" width="7" height="7" fill="#17140f" />
              <rect x="56" y="60" width="7" height="7" fill="#17140f" />
              <rect x="14" y="74" width="7" height="7" fill="#17140f" />
              <rect x="28" y="88" width="7" height="7" fill="#17140f" />
              <rect x="42" y="74" width="7" height="7" fill="#17140f" />
              <rect x="102" y="60" width="7" height="7" fill="#17140f" />
              <rect x="116" y="60" width="7" height="7" fill="#17140f" />
              <rect x="137" y="60" width="7" height="7" fill="#17140f" />
              <rect x="151" y="60" width="7" height="7" fill="#17140f" />
              <rect x="60" y="102" width="7" height="7" fill="#17140f" />
              <rect x="74" y="102" width="7" height="7" fill="#17140f" />
              <rect x="88" y="102" width="7" height="7" fill="#17140f" />
              <rect x="102" y="116" width="7" height="7" fill="#17140f" />
              <rect x="118" y="118" width="12" height="12" fill="#17140f" />
              <rect x="137" y="118" width="12" height="12" fill="#17140f" />
              <rect x="118" y="137" width="12" height="12" fill="#17140f" />
              <rect x="137" y="137" width="19" height="19" fill="#17140f" />
              <circle cx="85" cy="85" r="16" fill="#ffffff" stroke="#25632d" strokeWidth="2" />
              <path d="M85 75L77 82V91C77 94 85 96 85 96C85 96 93 94 93 91V82L85 75Z" fill="#25632d" />
              <path
                d="M82 86L84.5 88.5L88.5 83.5"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div style={{ textAlign: "center", marginTop: "12px" }}>
            <p
              style={{
                fontSize: "11px",
                color: "var(--ink-soft)",
                margin: 0,
                lineHeight: 1.4,
              }}
            >
              Scan dengan{" "}
              <b>BSI Mobile, BCA, Mandiri, BRI, GoPay, OVO, ShopeePay, DANA</b>,
              atau m-Banking apa saja.
            </p>
            <span
              style={{
                fontSize: "10px",
                color: "var(--ink-muted)",
                display: "block",
                marginTop: "4px",
              }}
            >
              Bank Sampah Syariah UINSA
            </span>
          </div>
        </div>
      )}

      {metode === "va" && (
        <div
          style={{
            border: "1px solid #dedad0",
            borderRadius: "8px",
            padding: "14px 16px",
            background: "#ffffff",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "8px",
            }}
          >
            <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
              Bank Tujuan:
            </span>
            <strong style={{ fontSize: "13px", color: "var(--ink)" }}>
              Bank Syariah Indonesia (BSI)
            </strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#f9f8f4",
              padding: "10px 12px",
              borderRadius: "6px",
              border: "1px solid #dedad0",
              marginBottom: "8px",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--ink-muted)",
                  display: "block",
                }}
              >
                Nomor Virtual Account BSI:
              </span>
              <span
                style={{
                  fontFamily: "monospace",
                  fontWeight: 700,
                  fontSize: "15px",
                  color: "#25632d",
                  letterSpacing: "0.03em",
                }}
              >
                99283-0822144099
              </span>
            </div>

            <button
              type="button"
              onClick={handleSalinVa}
              style={{
                background: salinVa ? "#25632d" : "#ffffff",
                color: salinVa ? "#ffffff" : "var(--ink)",
                border: `1px solid ${salinVa ? "#25632d" : "#c8c3b7"}`,
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                transition:
                  "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
              }}
              title="Salin nomor Virtual Account ke clipboard"
            >
              {salinVa ? "Tersalin" : "Salin VA"}
            </button>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "12px",
            }}
          >
            <span style={{ color: "var(--ink-muted)" }}>
              Atas Nama Rekening:
            </span>
            <span style={{ fontWeight: 600, color: "var(--ink)" }}>
              BSS FEBI UINSA
            </span>
          </div>
        </div>
      )}

      {metode === "tunai" && (
        <div
          style={{
            border: "1px solid #dedad0",
            borderRadius: "8px",
            padding: "12px 16px",
            background: "#ffffff",
            fontSize: "12px",
            color: "var(--ink-soft)",
            lineHeight: 1.5,
          }}
        >
          <strong>Bayar Tunai di Meja Timbang:</strong>
          <div style={{ marginTop: "2px", color: "var(--ink-muted)" }}>
            Biaya administrasi Rp 10.000 dapat diserahkan langsung kepada Petugas
            Jaga saat penimbangan setoran perdana di Pos Meja Timbang BSS FEBI
            UINSA.
          </div>
        </div>
      )}
    </>
  );
}
