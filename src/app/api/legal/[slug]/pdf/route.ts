import { NextResponse } from "next/server";
import { formatDate } from "@/lib/format";
import { parseBlocks } from "@/lib/markdown-lite";
import { getPublicVersion } from "@/modules/legal/queries";
import { renderLegalPdf } from "@/modules/legal/pdf";

export const dynamic = "force-dynamic";

// Public by design: only PUBLISHED (or archived history) versions of non-internal documents are served.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = Number(new URL(req.url).searchParams.get("v"));
  const version = await getPublicVersion(slug, Number.isInteger(v) && v > 0 ? v : undefined);
  if (!version) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdf = renderLegalPdf({
    title: version.document.title,
    version: version.version,
    effective: version.effectiveDate ? formatDate(version.effectiveDate) : null,
    blocks: parseBlocks(version.contentMd),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${slug}-v${version.version}.pdf"`,
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
