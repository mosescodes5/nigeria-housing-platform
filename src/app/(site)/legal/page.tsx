import Link from "next/link";
import { LEGAL_DOCUMENTS } from "@/content/legal-documents";
import { formatDate } from "@/lib/format";
import { publishedPublicVersions } from "@/modules/legal/queries";

export const metadata = { title: "Legal & Compliance" };
export const dynamic = "force-dynamic";

export default async function LegalPage() {
  const published = await publishedPublicVersions();
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-display text-4xl font-bold text-navy">Legal &amp; Compliance Centre</h1>
      <p className="mt-3 text-muted">
        A document appears here only after it has been reviewed by qualified Nigerian legal counsel,
        formally approved and published. Documents still in preparation are marked as drafts.
      </p>
      <ul className="mt-8 divide-y divide-line rounded-card border border-line bg-card shadow-soft">
        {LEGAL_DOCUMENTS.map((d) => {
          const v = published.get(d.slug);
          return (
            <li
              key={d.slug}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
            >
              <span className="font-medium text-ink">{d.title}</span>
              {v ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-muted">
                    Version {v.version}
                    {v.effectiveDate ? `, effective ${formatDate(v.effectiveDate)}` : ""}
                  </span>
                  <Link
                    href={`/legal/${d.slug}`}
                    className="text-emerald underline-offset-4 hover:underline"
                  >
                    Read
                  </Link>
                  <a
                    href={`/api/legal/${d.slug}/pdf`}
                    className="text-emerald underline-offset-4 hover:underline"
                  >
                    PDF
                  </a>
                </span>
              ) : (
                <span className="rounded-full bg-surface px-3 py-1 text-xs text-muted">
                  Draft, pending legal review
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
