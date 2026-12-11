import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { REQUIRED_CONSENTS, pendingConsents, type PublishedVersion } from "./pending";

export async function getPendingConsents(userId: string) {
  const versions = await db.legalDocumentVersion.findMany({
    where: {
      status: "PUBLISHED",
      document: { slug: { in: REQUIRED_CONSENTS.map((r) => r.slug) } },
    },
    orderBy: { version: "desc" },
    include: { document: { select: { slug: true, title: true } } },
  });
  const latest = new Map<string, PublishedVersion>();
  for (const v of versions) {
    if (!latest.has(v.document.slug))
      latest.set(v.document.slug, { id: v.id, version: v.version, title: v.document.title });
  }
  if (latest.size === 0) return [];
  const accepted = await db.consentRecord.findMany({
    where: { userId, withdrawnAt: null, versionId: { in: [...latest.values()].map((v) => v.id) } },
    select: { versionId: true },
  });
  return pendingConsents(latest, new Set(accepted.map((a) => a.versionId)));
}

/** Sends people to the re-consent page when a newer Terms or Privacy Policy has been published. */
export async function enforceConsent(userId: string): Promise<void> {
  if ((await getPendingConsents(userId)).length > 0) redirect("/dashboard/consent");
}
