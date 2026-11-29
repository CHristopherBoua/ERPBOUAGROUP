"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, FileText, Sheet } from "lucide-react";
import { exportCsv, exportExcel, exportPdf, type ExportColumn } from "@/lib/export";
import { cn } from "@/lib/cn";

type Props<T> = {
  rows: T[];
  name: string;
  title?: string;
  columns?: ExportColumn<T>[];
  className?: string;
  compact?: boolean;
};

export function ExportMenu<T>({ rows, name, title, columns, className, compact }: Props<T>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const run = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={rows.length === 0}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[color:var(--color-border)] bg-white text-sm text-[color:var(--color-muted)] hover:bg-gray-50 transition-colors disabled:opacity-50"
        title="Exporter"
      >
        <Download size={15} />
        {!compact && "Exporter"}
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-48 bg-white border border-[color:var(--color-border)] rounded-xl shadow-lg z-40 py-1 text-sm">
          <button onClick={() => run(() => exportExcel(rows, name, columns))} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50">
            <FileSpreadsheet size={15} className="text-emerald-600" /> Excel (.xls)
          </button>
          <button onClick={() => run(() => exportCsv(rows, name, columns))} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50">
            <Sheet size={15} className="text-blue-600" /> CSV
          </button>
          <button onClick={() => run(() => exportPdf(rows, title ?? name, columns))} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50">
            <FileText size={15} className="text-red-600" /> PDF (impression)
          </button>
        </div>
      )}
    </div>
  );
}
