"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface UiNotif {
  tipe: "sukses" | "error";
  pesan: string;
}

/**
 * Mengelola fokus awal, tombol Escape, dan pemulihan fokus saat dialog ditutup.
 */
export function useModalA11y(open: boolean, onClose: () => void) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const timer = window.setTimeout(() => {
      const card = cardRef.current;
      if (!card) return;
      const focusable = card.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      (focusable ?? card).focus();
    }, 10);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKey);
      triggerRef.current?.focus();
    };
  }, [open, onClose]);

  return cardRef;
}

/**
 * State notifikasi non-blocking pengganti window.alert() dengan auto-dismiss.
 */
export function useNotifikasi(durasiMs = 4200) {
  const [notif, setNotif] = useState<UiNotif | null>(null);
  const timerRef = useRef<number | null>(null);

  const tutupNotif = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNotif(null);
  }, []);

  const tampilkanNotif = useCallback(
    (pesan: string, tipe: "sukses" | "error" = "error") => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setNotif({ pesan, tipe });
      timerRef.current = window.setTimeout(() => {
        setNotif(null);
        timerRef.current = null;
      }, durasiMs);
    },
    [durasiMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { notif, tampilkanNotif, tutupNotif };
}

export function ScreenAlert({
  notif,
  onClose,
}: {
  notif: UiNotif | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !notif) return null;

  return createPortal(
    <aside
      className={`dsh__screenalert ${
        notif.tipe === "sukses"
          ? "dsh__screenalert--success"
          : "dsh__screenalert--error"
      }`}
      role={notif.tipe === "error" ? "alert" : "status"}
      aria-live={notif.tipe === "error" ? "assertive" : "polite"}
    >
      <span>{notif.pesan}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pemberitahuan"
        style={{
          background: "rgba(255, 255, 255, 0.16)",
          border: "none",
          color: "#ffffff",
          borderRadius: "6px",
          minWidth: "28px",
          minHeight: "28px",
          cursor: "pointer",
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </aside>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const cardRef = useModalA11y(open, onCancel);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="dsh__screenmodal"
      onClick={onCancel}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        className="dsh__screenmodalcard"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="confirm-dialog-title"
          style={{ margin: "0 0 8px", fontSize: "17px", fontWeight: 700, color: "#17140f" }}
        >
          {title}
        </h3>
        <p style={{ margin: "0 0 20px", fontSize: "14px", color: "#5c5648", lineHeight: 1.5 }}>
          {message}
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button type="button" className="dsh__btnoutline" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="dsh__btn"
            onClick={onConfirm}
            style={
              danger
                ? { background: "#991b1b", borderColor: "#7f1d1d" }
                : undefined
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
