import { describe, expect, it } from "vitest";
import { parseBlocks } from "./markdown-lite";

describe("parseBlocks", () => {
  it("parses headings, paragraphs and lists", () => {
    const blocks = parseBlocks(
      "# Title\n\nFirst line\nsecond line.\n\n- a\n- b\n\n1. one\n2. two\n\n## Next\nText",
    );
    expect(blocks).toEqual([
      { type: "h1", text: "Title" },
      { type: "p", text: "First line second line." },
      { type: "ul", items: ["a", "b"] },
      { type: "ol", items: ["one", "two"] },
      { type: "h2", text: "Next" },
      { type: "p", text: "Text" },
    ]);
  });
  it("keeps markup as plain text instead of interpreting it", () => {
    expect(parseBlocks("<script>alert(1)</script>")).toEqual([
      { type: "p", text: "<script>alert(1)</script>" },
    ]);
  });
  it("handles empty input and CRLF", () => {
    expect(parseBlocks("")).toEqual([]);
    expect(parseBlocks("# A\r\n\r\ntext")).toEqual([
      { type: "h1", text: "A" },
      { type: "p", text: "text" },
    ]);
  });
});
