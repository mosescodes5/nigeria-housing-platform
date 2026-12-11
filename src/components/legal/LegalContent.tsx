import { parseBlocks } from "@/lib/markdown-lite";

/** Renders legal text from parsed blocks. Content is text only, so nothing in it can inject markup. */
export function LegalContent({ markdown }: { markdown: string }) {
  return (
    <div className="space-y-4 text-ink">
      {parseBlocks(markdown).map((b, i) => {
        if (b.type === "h1")
          return (
            <h2 key={i} className="pt-4 font-display text-2xl font-bold text-navy">
              {b.text}
            </h2>
          );
        if (b.type === "h2")
          return (
            <h3 key={i} className="pt-3 font-display text-xl font-semibold text-navy">
              {b.text}
            </h3>
          );
        if (b.type === "h3")
          return (
            <h4 key={i} className="pt-2 font-display text-lg font-semibold text-navy">
              {b.text}
            </h4>
          );
        if (b.type === "p")
          return (
            <p key={i} className="leading-relaxed text-ink/90">
              {b.text}
            </p>
          );
        const Tag = b.type === "ul" ? "ul" : "ol";
        return (
          <Tag
            key={i}
            className={`space-y-1 pl-6 ${b.type === "ul" ? "list-disc" : "list-decimal"}`}
          >
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
