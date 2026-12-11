import { db } from "@/lib/db";

/** Latest PUBLISHED version of each public (non-internal) document, keyed by slug. */
export async function publishedPublicVersions() {
  const rows = await db.legalDocumentVersion.findMany({
    where: { status: "PUBLISHED", document: { internal: false } },
    orderBy: { version: "desc" },
    include: { document: { select: { slug: true, title: true } } },
  });
  const map = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!map.has(r.document.slug)) map.set(r.document.slug, r);
  return map;
}

/** A public version: the current published one, or an older published/archived one when `version` is given. */
export async function getPublicVersion(slug: string, version?: number) {
  return db.legalDocumentVersion.findFirst({
    where: {
      document: { slug, internal: false },
      ...(version
        ? { version, status: { in: ["PUBLISHED", "ARCHIVED"] } }
        : { status: "PUBLISHED" }),
    },
    orderBy: { version: "desc" },
    include: { document: { select: { slug: true, title: true } } },
  });
}

export async function publicHistory(slug: string) {
  return db.legalDocumentVersion.findMany({
    where: { document: { slug, internal: false }, status: { in: ["PUBLISHED", "ARCHIVED"] } },
    orderBy: { version: "desc" },
    select: { version: true, status: true, effectiveDate: true, publishedAt: true },
  });
}
