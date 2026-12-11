import type { Block } from "@/lib/markdown-lite";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56;
const FOOTER_SPACE = 28;

interface Line {
  text: string;
  bold: boolean;
  size: number;
  indent: number;
  gapBefore: number;
}

/** Standard PDF fonts only cover Latin-1, so map common characters and replace the rest. */
export function toPdfText(input: string): string {
  return input
    .replace(/₦/g, "NGN ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "?");
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

function wrap(text: string, maxChars: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (word.length > maxChars) {
      if (line) out.push(line);
      line = "";
      for (let i = 0; i < word.length; i += maxChars) out.push(word.slice(i, i + maxChars));
      continue;
    }
    if (!line) line = word;
    else if (line.length + 1 + word.length <= maxChars) line += ` ${word}`;
    else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out.length ? out : [""];
}

function toLines(input: {
  title: string;
  version: number;
  effective?: string | null;
  blocks: Block[];
}): Line[] {
  const lines: Line[] = [];
  const add = (
    text: string,
    size: number,
    bold: boolean,
    indent: number,
    gapBefore: number,
    bullet?: string,
  ) => {
    const width = Math.floor((PAGE_W - 2 * MARGIN - indent) / (size * 0.52));
    wrap(toPdfText(text), width).forEach((t, i) => {
      lines.push({
        text: i === 0 && bullet ? bullet + t : t,
        bold,
        size,
        indent,
        gapBefore: i === 0 ? gapBefore : 0,
      });
    });
  };
  add(input.title, 18, true, 0, 0);
  add(
    `Version ${input.version}${input.effective ? `, effective ${input.effective}` : ""}`,
    10,
    false,
    0,
    4,
  );
  for (const b of input.blocks) {
    if (b.type === "h1") add(b.text, 16, true, 0, 14);
    else if (b.type === "h2") add(b.text, 13, true, 0, 12);
    else if (b.type === "h3") add(b.text, 12, true, 0, 10);
    else if (b.type === "p") add(b.text, 11, false, 0, 8);
    else
      b.items.forEach((item, i) =>
        add(item, 11, false, 14, i === 0 ? 8 : 3, b.type === "ul" ? "- " : `${i + 1}. `),
      );
  }
  return lines;
}

export function renderLegalPdf(input: {
  title: string;
  version: number;
  effective?: string | null;
  blocks: Block[];
}): Uint8Array {
  // 1) Lay lines out onto pages.
  const pages: { line: Line; y: number }[][] = [[]];
  let y = PAGE_H - MARGIN;
  for (const line of toLines(input)) {
    const leading = line.size * 1.35;
    if (
      y - line.gapBefore - leading < MARGIN + FOOTER_SPACE &&
      pages[pages.length - 1]!.length > 0
    ) {
      pages.push([]);
      y = PAGE_H - MARGIN;
      line.gapBefore = 0;
    }
    y -= line.gapBefore + leading;
    pages[pages.length - 1]!.push({ line, y });
  }

  // 2) Build content streams (with footers).
  const footer = toPdfText(`${input.title}, version ${input.version}`);
  const streams = pages.map((items, i) => {
    const parts = items.map(
      ({ line, y: ly }) =>
        `BT /${line.bold ? "F2" : "F1"} ${line.size} Tf ${(MARGIN + line.indent).toFixed(2)} ${ly.toFixed(2)} Td (${esc(line.text)}) Tj ET`,
    );
    parts.push(
      `BT /F1 8 Tf ${MARGIN} ${MARGIN - 6} Td (${esc(`${footer}   Page ${i + 1} of ${pages.length}`)}) Tj ET`,
    );
    return parts.join("\n");
  });

  // 3) Objects: 1 catalog, 2 pages, 3 regular font, 4 bold font, 5 info, then page/content pairs.
  const objs: string[] = [];
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push(
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + 2 * i} 0 R`).join(" ")}] /Count ${pages.length} >>`,
  );
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objs.push(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  );
  objs.push(`<< /Title (${esc(toPdfText(input.title))}) /Producer (Nigeria Housing Platform) >>`);
  streams.forEach((s, i) => {
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + 2 * i} 0 R >>`,
    );
    objs.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  });

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}
