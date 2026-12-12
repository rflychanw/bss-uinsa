"use client";

import { useRef, useState } from "react";
import {
  konversiGambarKeWebp,
  type HasilKonversiWebp,
} from "../../lib/imageUtils";

type BuktiDropzoneProps = {
  id: string;
  label: string;
  wajib?: boolean;
  labelOpsional?: string;
  formatInfo?: string;
  prefixFile: "bukti-bayar" | "follow-bss" | "follow-lab-febi";
  promptJudul: string;
  promptSub: string;
  altPreview: string;
  formatErrorPesan: string;
  gagalErrorPesan: string;
  value: HasilKonversiWebp | null;
  onChange: (hasil: HasilKonversiWebp | null) => void;
  onError: (pesan: string) => void;
  onClearError: () => void;
  ikon: "struk" | "gambar";
};

/** Kotak unggah gambar drag-and-drop beserta konversi WebP dan pratinjau berkas. */
export default function BuktiDropzone({
  id,
  label,
  wajib = true,
  labelOpsional,
  formatInfo,
  prefixFile,
  promptJudul,
  promptSub,
  altPreview,
  formatErrorPesan,
  gagalErrorPesan,
  value,
  onChange,
  onError,
  onClearError,
  ikon,
}: BuktiDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const prosesFile = async (file: File) => {
    onClearError();
    if (!file.type.startsWith("image/")) {
      onError(formatErrorPesan);
      return;
    }

    setIsConverting(true);
    try {
      const hasil = await konversiGambarKeWebp(file, prefixFile);
      onChange(hasil);
    } catch (err) {
      onError(err instanceof Error ? err.message : gagalErrorPesan);
    } finally {
      setIsConverting(false);
    }
  };

  const hapusFile = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: "8px",
        }}
      >
        <label
          className="auth__label"
          htmlFor={id}
          style={{ cursor: "pointer", marginBottom: 0 }}
        >
          {label}{" "}
          {wajib ? (
            <span style={{ color: "#991b1b" }}>*</span>
          ) : labelOpsional ? (
            <span
              style={{
                color: "var(--ink-muted)",
                fontWeight: 400,
                fontSize: "11px",
              }}
            >
              {labelOpsional}
            </span>
          ) : null}
        </label>
        {formatInfo && (
          <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
            {formatInfo}
          </span>
        )}
      </div>

      <input
        id={id}
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          if (e.target.files?.[0]) {
            prosesFile(e.target.files[0]);
          }
        }}
      />

      {!value ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.[0]) {
              prosesFile(e.dataTransfer.files[0]);
            }
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          style={{
            border: `2px dashed ${isDragging ? "#25632d" : "#d8d3c5"}`,
            background: isDragging ? "#f4faf4" : "#fbfaf7",
            borderRadius: "8px",
            padding: "16px 14px",
            textAlign: "center",
            cursor: "pointer",
            transition: "border-color 0.2s ease, background-color 0.2s ease",
            outline: "none",
          }}
        >
          {isConverting ? (
            <div style={{ color: "#25632d", fontSize: "13px", fontWeight: 600 }}>
              Memproses gambar…
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "#edeae1",
                  marginBottom: "6px",
                  color: "var(--ink-soft)",
                }}
              >
                {ikon === "struk" ? (
                  <svg
                    viewBox="0 0 24 24"
                    width={18}
                    height={18}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 3h16v18l-2.5-1.5L15 21l-3-1.5L9 21l-2.5-1.5L4 21V3z" />
                    <path d="M8 8h8M8 12h8M8 16h5" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width={18}
                    height={18}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <circle cx="8.5" cy="10.5" r="1.5" />
                    <path d="M21 15l-5-5L5 19" />
                  </svg>
                )}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink)" }}>
                {promptJudul}
              </div>
              <p
                style={{
                  fontSize: "11px",
                  color: "var(--ink-muted)",
                  margin: "4px 0 0",
                }}
              >
                {promptSub}
              </p>
            </>
          )}
        </div>
      ) : (
        <div
          style={{
            border: "1px solid #c2e2c5",
            background: "#f4faf4",
            borderRadius: "8px",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              minWidth: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value.dataUrl}
              alt={altPreview}
              style={{
                width: "48px",
                height: "48px",
                objectFit: "cover",
                borderRadius: "6px",
                border: "1px solid #c2e2c5",
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <strong
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "var(--ink)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                title={value.namaFile}
              >
                {value.namaFile}
              </strong>
              <span style={{ fontSize: "11px", color: "#25632d", fontWeight: 600 }}>
                {value.ukuranKB} KB · Berkas terpasang
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              style={{
                background: "#ffffff",
                border: "1px solid #dcd7cc",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "11px",
                color: "var(--ink-soft)",
                cursor: "pointer",
              }}
            >
              Ganti
            </button>
            <button
              type="button"
              onClick={hapusFile}
              style={{
                background: "transparent",
                border: "1px solid transparent",
                borderRadius: "4px",
                padding: "4px 6px",
                fontSize: "11px",
                color: "#991b1b",
                cursor: "pointer",
              }}
            >
              Hapus
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
