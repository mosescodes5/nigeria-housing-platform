import Link from "next/link";
import { CreateDocumentForm } from "@/components/legal/LegalForms";
import { INTERNAL_DOCUMENTS, LEGAL_DOCUMENTS } from "@/content/legal-documents";
import { db } from "@/lib/db";
import { createDocumentAction } from "@/modules/legal/actions";
import { requireUserWithPermission } from "@/modules/identity/guards";

export const metadata = { title: "Legal documents" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";

export default async function AdminLegalPage() {
  await requireUserWithPermission("legal:manage");
  const docs = await db.legalDocument.findMany({
    orderBy: { title: "asc" },
    include: {
      versions: { orderBy: { version: "desc" }, take: 1, select: { version: true, status: true } },
    },
  });
  const existing = new Set(docs.map((d) => d.slug));
  const missingPublic = LEGAL_DOCUMENTS.filter((d) => !existing.has(d.slug));
  const missingInternal = INTERNAL_DOCUMENTS.filter((d) => !existing.has(d.slug));

  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Legal documents</h1>
      <p className="text-sm text-muted">
        Text moves from draft to legal review to approved to published. Approval needs a named
        qualified reviewer, and the person who last edited the text cannot record it. Nothing here
        is legal advice.
      </p>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Documents</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {docs.length === 0 ? (
            <li className="py-2 text-muted">None yet.</li>
          ) : (
            docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link
                  href={`/admin/legal/${d.slug}`}
                  className="font-medium text-navy underline-offset-4 hover:underline"
                >
                  {d.title}
                </Link>
                <span className="text-muted">
                  {d.internal ? "internal · " : ""}latest: version {d.versions[0]?.version ?? "-"} (
                  {(d.versions[0]?.status ?? "none").toLowerCase().replaceAll("_", " ")})
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className="font-display text-lg font-semibold text-navy">Create a document</h2>
        <CreateDocumentForm action={createDocumentAction} />
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Still to create</h2>
        <p className="mt-1 text-xs text-muted">
          Use these addresses when creating them so the public centre links up automatically.
        </p>
        <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">
          <div>
            <p className="font-medium">Public ({missingPublic.length})</p>
            <ul className="mt-1 space-y-1 text-muted">
              {missingPublic.map((d) => (
                <li key={d.slug}>
                  {d.title} <code className="text-xs">{d.slug}</code>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium">Internal ({missingInternal.length})</p>
            <ul className="mt-1 space-y-1 text-muted">
              {missingInternal.map((d) => (
                <li key={d.slug}>
                  {d.title} <code className="text-xs">{d.slug}</code>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
