"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg" | "xl";
};

export function Modal({ open, onClose, title, children, footer, size = "md" }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-black/40 overflow-y-auto" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn(
          "bg-white rounded-2xl shadow-xl w-full my-8",
          size === "md" && "max-w-lg",
          size === "lg" && "max-w-2xl",
          size === "xl" && "max-w-4xl"
        )}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[color:var(--color-border)]">
          <h3 className="font-semibold text-[color:var(--color-foreground)]">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-[color:var(--color-muted)] hover:bg-gray-100" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-[color:var(--color-border)] flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export const inputClass =
  "w-full px-3 py-2 rounded-lg border border-[color:var(--color-border)] bg-white text-sm text-[color:var(--color-foreground)] outline-none focus:ring-2 focus:ring-[color:var(--color-primary)]";

export const btnPrimary =
  "flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[color:var(--color-primary)] text-white text-sm font-medium hover:bg-[color:var(--color-primary-light)] transition-colors disabled:opacity-60";

export const btnSecondary =
  "flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[color:var(--color-border)] bg-white text-sm text-[color:var(--color-foreground)] hover:bg-gray-50 transition-colors disabled:opacity-60";
