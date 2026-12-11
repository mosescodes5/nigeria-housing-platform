import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { parseBlocks } from "@/lib/markdown-lite";
import { getCurrentUser } from "@/modules/identity/session";
import { renderLegalPdf } from "@/modules/legal/pdf";

export const dynamic = "force-dynamic";

/** A person's own copy of exactly the version they accepted, even if it has since been replaced. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const { id } = await params;
  const consent = await db.consentRecord.findFirst({
    where: { id, userId: user.id },
    include: { version: { include: { document: { select: { slug: true, title: true } } } } },
  });
  if (!consent) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const v = consent.version;
  const pdf = renderLegalPdf({
    title: v.document.title,
    version: v.version,
    effective: v.effectiveDate ? formatDate(v.effectiveDate) : null,
    blocks: parseBlocks(v.contentMd),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${v.document.slug}-v${v.version}-accepted-${consent.grantedAt.toISOString().slice(0, 10)}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
