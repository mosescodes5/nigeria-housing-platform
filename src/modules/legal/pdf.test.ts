import { describe, expect, it } from "vitest";
import { parseBlocks } from "@/lib/markdown-lite";
import { renderLegalPdf, toPdfText } from "./pdf";

const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe("renderLegalPdf", () => {
  it("produces a structurally valid PDF with correct xref offsets", () => {
    const s = text(
      renderLegalPdf({
        title: "Terms (draft)",
        version: 2,
        effective: "1 Jan 2027",
        blocks: parseBlocks("# One\n\nHello world.\n\n- a\n- b"),
      }),
    );
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect(s.trimEnd().endsWith("%%EOF")).toBe(true);

    const xrefPos = Number(s.match(/startxref\n(\d+)\n%%EOF/)![1]);
    expect(s.slice(xrefPos, xrefPos + 4)).toBe("xref");
    const entries = [...s.slice(xrefPos).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) =>
      Number(m[1]),
    );
    expect(entries.length).toBeGreaterThan(5);
    entries.forEach((offset, i) => expect(s.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });

  it("escapes parentheses and backslashes", () => {
    const s = text(
      renderLegalPdf({ title: "T", version: 1, blocks: [{ type: "p", text: "a (b) \\ c" }] }),
    );
    expect(s).toContain("a \\(b\\) \\\\ c");
  });

  it("flows long documents onto several pages", () => {
    const long = Array.from(
      { length: 120 },
      (_, i) => `Paragraph ${i} ${"lorem ipsum ".repeat(12)}`,
    ).join("\n\n");
    const s = text(renderLegalPdf({ title: "Long", version: 1, blocks: parseBlocks(long) }));
    const pages = (s.match(/\/Type \/Page /g) ?? []).length;
    expect(pages).toBeGreaterThan(3);
    expect(s).toContain(`/Count ${pages}`);
  });
});

describe("toPdfText", () => {
  it("maps Naira and typographic characters, replacing the unsupported", () => {
    expect(toPdfText("₦5,000 “quoted” – dash")).toBe('NGN 5,000 "quoted" - dash');
    expect(toPdfText("Ìkéjá")).toBe("Ikeja");
    expect(toPdfText("日本")).toBe("??");
  });
});
