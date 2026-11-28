/* Dependency-free table → PDF export.

   Writes a real PDF 1.4 file (A4 landscape, built-in Helvetica) with a title
   block, a repeated column header on every page, hairline row rules and page
   numbers, then downloads it. It covers the ledger-style exports the money
   pages need; it is not a general layout engine. Text is limited to the
   WinAnsi character set — anything outside it is transliterated or replaced. */

export type PdfColumn = {
  label: string;
  /** Relative width weight; columns without one share the rest equally. */
  weight?: number;
  align?: "left" | "right";
};

export type PdfTableOptions = {
  title: string;
  subtitle?: string;
  columns: PdfColumn[];
  rows: (string | number | null | undefined)[][];
  /** Summary lines printed under the table on the last page. */
  footnotes?: string[];
  filename: string;
  /** Gym name for the letterhead; defaults to the workspace on screen. */
  organization?: string;
};

/** The workspace name the app layout publishes on its frame. */
function currentOrganization(): string {
  if (typeof document === "undefined") return "";
  return document.querySelector<HTMLElement>("[data-org-name]")?.dataset.orgName ?? "";
}

const PAGE_W = 842;
const PAGE_H = 595;
const MARGIN = 36;
const ROW_H = 18;
const BODY_SIZE = 8.5;
const HEAD_SIZE = 7;

// Helvetica advance widths (1/1000 em) for ASCII 32–126.
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

// Characters outside ASCII that WinAnsi can still draw, as octal escapes.
const WIN_ANSI: Record<string, string> = {
  "·": "\\267", "—": "\\227", "–": "\\226", "’": "\\222", "‘": "\\221",
  "“": "\\223", "”": "\\224", "€": "\\200", "£": "\\243", "¥": "\\245", "…": "\\205",
};
const TRANSLIT: Record<string, string> = { "₨": "Rs", "₹": "Rs", "د.إ": "AED", "→": "->", "✓": "v" };

function charWidth(ch: string, size: number, bold: boolean): number {
  const code = ch.charCodeAt(0);
  const w = code >= 32 && code <= 126 ? HELVETICA[code - 32] : 556;
  return (w * size * (bold ? 1.06 : 1)) / 1000;
}

function textWidth(text: string, size: number, bold = false): number {
  let total = 0;
  for (const ch of text) total += charWidth(ch, size, bold);
  return total;
}

function normalise(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  for (const [from, to] of Object.entries(TRANSLIT)) text = text.replaceAll(from, to);
  return text.replace(/\s+/g, " ").trim();
}

/** Escape for a PDF string literal, mapping non-ASCII to WinAnsi or "?". */
function encode(text: string): string {
  let out = "";
  for (const ch of text) {
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (WIN_ANSI[ch]) out += WIN_ANSI[ch];
    else if (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 126) out += ch;
    else out += "?";
  }
  return out;
}

function fit(text: string, max: number, size: number, bold = false): string {
  if (textWidth(text, size, bold) <= max) return text;
  let cut = text;
  while (cut.length > 1 && textWidth(`${cut}…`, size, bold) > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export function downloadTablePdf({ title, subtitle, columns, rows, footnotes = [], filename, organization }: PdfTableOptions): void {
  const org = normalise(organization ?? currentOrganization());
  const usable = PAGE_W - MARGIN * 2;
  const pad = 6;
  const totalWeight = columns.reduce((sum, c) => sum + (c.weight ?? 1), 0);
  const widths = columns.map((c) => (usable * (c.weight ?? 1)) / totalWeight);
  const xs = widths.map((_, i) => MARGIN + widths.slice(0, i).reduce((a, b) => a + b, 0));
  const cells = rows.map((row) => columns.map((_, i) => normalise(row[i])));

  const headerTop = PAGE_H - MARGIN;
  // Letterhead band (brand + gym), then the title block, then the table.
  const firstTableTop = headerTop - 34 - (subtitle ? 62 : 48);
  const otherTableTop = headerTop - 20;
  const bottom = MARGIN + 24;
  const rowsOnFirst = Math.max(1, Math.floor((firstTableTop - ROW_H - bottom) / ROW_H));
  const rowsPerPage = Math.max(1, Math.floor((otherTableTop - ROW_H - bottom) / ROW_H));
  const pages: string[][][] = [cells.slice(0, rowsOnFirst)];
  for (let i = rowsOnFirst; i < cells.length; i += rowsPerPage) pages.push(cells.slice(i, i + rowsPerPage));
  const footRows = footnotes.length;
  const lastUsed = (pages.length === 1 ? firstTableTop : otherTableTop) - ROW_H * (pages[pages.length - 1].length + 1);
  if (footRows && lastUsed - footRows * 13 - 10 < bottom) pages.push([]);

  const now = new Date();
  const generated = `${now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  const streams = pages.map((pageRows, p) => {
    const ops: string[] = [];
    const text = (x: number, y: number, s: string, size: number, bold = false, gray = 0.1) =>
      ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${gray} g ${x.toFixed(2)} ${y.toFixed(2)} Td (${encode(s)}) Tj ET`);
    const line = (x1: number, y1: number, x2: number, y2: number, gray: number, width = 0.5) =>
      ops.push(`${gray} G ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);

    const fill = (x: number, y: number, w: number, h: number, gray: number) =>
      ops.push(`${gray} g ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);

    let top: number;
    if (p === 0) {
      // Letterhead: the Z mark and wordmark on the left, the gym on the right.
      const markY = headerTop - 18;
      fill(MARGIN, markY, 18, 18, 0.07);
      ops.push(`1 G 1.6 w ${MARGIN + 4.5} ${markY + 11} m ${MARGIN + 4.5} ${markY + 13.5} l ${MARGIN + 13.5} ${markY + 13.5} l ${MARGIN + 4.5} ${markY + 4.5} l ${MARGIN + 13.5} ${markY + 4.5} l ${MARGIN + 13.5} ${markY + 7} l S`);
      text(MARGIN + 25, markY + 5, "ZCRON", 10, true, 0.07);
      if (org) {
        const o = fit(org, usable / 2, 10, true);
        text(PAGE_W - MARGIN - textWidth(o, 10, true), markY + 5, o, 10, true, 0.07);
      }
      line(MARGIN, headerTop - 28, PAGE_W - MARGIN, headerTop - 28, 0.85, 0.5);

      const t0 = headerTop - 34;
      text(MARGIN, t0 - 20, fit(normalise(title), usable, 18, true), 18, true, 0.07);
      if (subtitle) text(MARGIN, t0 - 36, fit(normalise(subtitle), usable, 9.5), 9.5, false, 0.4);
      const meta = `Generated ${generated}  ·  ${cells.length} ${cells.length === 1 ? "row" : "rows"}`;
      text(MARGIN, t0 - (subtitle ? 50 : 36), meta, 8, false, 0.5);
      top = firstTableTop;
    } else {
      text(MARGIN, headerTop - 8, fit(normalise(title), usable / 2, 9, true), 9, true, 0.45);
      top = otherTableTop;
    }

    // Column header on a light band.
    fill(MARGIN, top - ROW_H, usable, ROW_H, 0.95);
    columns.forEach((c, i) => {
      const label = fit(c.label.toUpperCase(), widths[i] - pad * 2, HEAD_SIZE, true);
      const x = c.align === "right" ? xs[i] + widths[i] - pad - textWidth(label, HEAD_SIZE, true) : xs[i] + pad;
      text(x, top - 12, label, HEAD_SIZE, true, 0.45);
    });
    line(MARGIN, top - ROW_H, PAGE_W - MARGIN, top - ROW_H, 0.6, 0.75);

    pageRows.forEach((row, r) => {
      if (r % 2 === 1) fill(MARGIN, top - ROW_H * (r + 2), usable, ROW_H, 0.985);
      const baseline = top - ROW_H * (r + 1) - 12;
      row.forEach((value, i) => {
        const s = fit(value, widths[i] - pad * 2, BODY_SIZE);
        const x = columns[i].align === "right" ? xs[i] + widths[i] - pad - textWidth(s, BODY_SIZE) : xs[i] + pad;
        text(x, baseline, s, BODY_SIZE);
      });
      line(MARGIN, top - ROW_H * (r + 2), PAGE_W - MARGIN, top - ROW_H * (r + 2), 0.88);
    });

    if (p === 0 && cells.length === 0) text(MARGIN + pad, top - ROW_H - 12, "No rows to export.", BODY_SIZE, false, 0.45);

    if (p === pages.length - 1 && footRows) {
      let y = top - ROW_H * (pageRows.length + 1) - 22;
      for (const note of footnotes) {
        text(MARGIN, y, fit(normalise(note), usable, 9, true), 9, true);
        y -= 13;
      }
    }

    text(MARGIN, MARGIN, `${org ? `${org} · ` : ""}Exported from Zcron · ${generated}`, 7, false, 0.55);
    const pageLabel = `Page ${p + 1} of ${pages.length}`;
    text(PAGE_W - MARGIN - textWidth(pageLabel, 7), MARGIN, pageLabel, 7, false, 0.55);
    return ops.join("\n");
  });

  // Assemble objects: 1 catalog, 2 pages, 3–4 fonts, then page + content pairs.
  const objects: string[] = [];
  const pageIds = streams.map((_, i) => 5 + i * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  streams.forEach((content, i) => {
    const pageId = pageIds[i];
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  // Every character is ASCII by construction, so one byte per char.
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
