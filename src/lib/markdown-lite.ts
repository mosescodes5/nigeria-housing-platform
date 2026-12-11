/**
 * A deliberately tiny markdown subset for legal text: #/##/### headings, paragraphs, - lists, 1. lists.
 * It returns data, never HTML, so rendered legal content cannot inject markup or scripts.
 */
export type ListBlock = { type: "ul" | "ol"; items: string[] };
export type Block = { type: "h1" | "h2" | "h3" | "p"; text: string } | ListBlock;

export function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: ListBlock | null = null;

  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of md.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flush();
      blocks.push({ type: `h${h[1]!.length}` as "h1" | "h2" | "h3", text: h[2]! });
      continue;
    }
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      if (para.length) {
        blocks.push({ type: "p", text: para.join(" ") });
        para = [];
      }
      const type = ul ? "ul" : "ol";
      const text = (ul ? ul[1] : ol![1])!;
      if (!list || list.type !== type) {
        if (list) blocks.push(list);
        list = { type, items: [] };
      }
      list.items.push(text);
      continue;
    }
    if (list) {
      blocks.push(list);
      list = null;
    }
    para.push(line.trim());
  }
  flush();
  return blocks;
}
