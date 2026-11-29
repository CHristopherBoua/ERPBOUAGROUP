/**
 * Export des tableaux : CSV (Excel FR), Excel (.xls SpreadsheetML) et PDF (impression).
 * Fonctionne entièrement côté navigateur, y compris hors ligne.
 */

export type ExportColumn<T> = { key: string; label: string; value?: (row: T) => unknown };

function headline(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

function autoColumns<T>(rows: T[]): ExportColumn<T>[] {
  const keys = new Set<string>();
  rows.slice(0, 50).forEach((r) => Object.keys(r as object).forEach((k) => keys.add(k)));
  return [...keys]
    .filter((k) => !["createdAt", "updatedAt"].includes(k))
    .map((k) => ({ key: k, label: headline(k) }));
}

function cell<T>(row: T, col: ExportColumn<T>): string {
  const v = col.value ? col.value(row) : (row as Record<string, unknown>)[col.key];
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Oui" : "Non";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function save(content: BlobPart, mime: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");

export function exportCsv<T>(rows: T[], name: string, columns?: ExportColumn<T>[]) {
  const cols = columns ?? autoColumns(rows);
  const esc = (s: string) => {
    // Neutralise l'injection de formule dans les tableurs.
    const safe = /^[=+\-@]/.test(s) && isNaN(Number(s)) ? `'${s}` : s;
    return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [cols.map((c) => esc(c.label)).join(";"), ...rows.map((r) => cols.map((c) => esc(cell(r, c))).join(";"))];
  save("﻿" + lines.join("\r\n"), "text/csv;charset=utf-8", `${name}-${stamp()}.csv`);
}

export function exportExcel<T>(rows: T[], name: string, columns?: ExportColumn<T>[]) {
  const cols = columns ?? autoColumns(rows);
  const head = cols.map((c) => `<Cell ss:StyleID="h"><Data ss:Type="String">${escapeHtml(c.label)}</Data></Cell>`).join("");
  const body = rows
    .map((r) => {
      const cells = cols.map((c) => {
        const raw = c.value ? c.value(r) : (r as Record<string, unknown>)[c.key];
        const isNum = typeof raw === "number" && Number.isFinite(raw);
        return `<Cell><Data ss:Type="${isNum ? "Number" : "String"}">${escapeHtml(cell(r, c))}</Data></Cell>`;
      });
      return `<Row>${cells.join("")}</Row>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#DC5E13" ss:Pattern="Solid"/></Style></Styles><Worksheet ss:Name="${escapeHtml(name.slice(0, 30))}"><Table><Row>${head}</Row>${body}</Table></Worksheet></Workbook>`;
  save(xml, "application/vnd.ms-excel", `${name}-${stamp()}.xls`);
}

/** Ouvre une vue imprimable : l'utilisateur choisit « Enregistrer en PDF ». */
export function exportPdf<T>(rows: T[], title: string, columns?: ExportColumn<T>[]) {
  const cols = columns ?? autoColumns(rows).slice(0, 10);
  const w = window.open("", "_blank", "width=1100,height=800");
  if (!w) {
    alert("Autorisez les fenêtres pop-up pour exporter en PDF.");
    return;
  }
  const date = new Date().toLocaleString("fr-FR");
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
  <style>
    body{font-family:Arial,sans-serif;color:#1A1A2E;margin:24px}
    header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #DC5E13;padding-bottom:8px;margin-bottom:16px}
    h1{font-size:18px;margin:0}.meta{font-size:11px;color:#6B7B6B}
    table{width:100%;border-collapse:collapse;font-size:10.5px}
    th{background:#DC5E13;color:#fff;text-align:left;padding:6px}
    td{padding:5px 6px;border-bottom:1px solid #E2E8E2;vertical-align:top}
    tr:nth-child(even) td{background:#FAF7F4}
    footer{margin-top:12px;font-size:10px;color:#6B7B6B}
    @page{size:landscape;margin:12mm}
  </style></head><body>
  <header><div><div class="meta">BOUA Group — ERP</div><h1>${escapeHtml(title)}</h1></div><div class="meta">${rows.length} ligne(s) · ${escapeHtml(date)}</div></header>
  <table><thead><tr>${cols.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("")}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(cell(r, c))}</td>`).join("")}</tr>`).join("")}</tbody></table>
  <footer>Document généré depuis BOUA Group ERP — confidentiel.</footer>
  <script>window.onload=()=>{window.print();}</script></body></html>`);
  w.document.close();
}
