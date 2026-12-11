import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalContent } from "@/components/legal/LegalContent";
import { formatDate } from "@/lib/format";
import { getPublicVersion, publicHistory } from "@/modules/legal/queries";

export const dynamic = "force-dynamic";

export default async function LegalDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const requested = Number(Array.isArray(sp.v) ? sp.v[0] : sp.v);
  const version = await getPublicVersion(
    slug,
    Number.isInteger(requested) && requested > 0 ? requested : undefined,
  );
  if (!version) notFound();
  const history = await publicHistory(slug);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/legal" className="text-sm text-emerald underline-offset-4 hover:underline">
        Legal &amp; Compliance Centre
      </Link>
      <h1 className="mt-3 font-display text-4xl font-bold text-navy">{version.document.title}</h1>
      <p className="mt-2 text-sm text-muted">
        Version {version.version}
        {version.effectiveDate ? `, effective ${formatDate(version.effectiveDate)}` : ""}
        {version.publishedAt ? `, published ${formatDate(version.publishedAt)}` : ""}
      </p>
      {version.status === "ARCHIVED" ? (
        <p
          role="note"
          className="mt-4 rounded-panel border border-line bg-card p-4 text-sm text-ink shadow-soft"
        >
          This version has been replaced.{" "}
          <Link className="text-emerald underline-offset-4 hover:underline" href={`/legal/${slug}`}>
            Read the current version.
          </Link>
        </p>
      ) : null}
      <p className="mt-3 text-sm">
        <a
          className="text-emerald underline-offset-4 hover:underline"
          href={`/api/legal/${slug}/pdf?v=${version.version}`}
        >
          Download as PDF
        </a>
      </p>
      <div className="mt-8">
        <LegalContent markdown={version.contentMd} />
      </div>

      {history.length > 1 ? (
        <section className="mt-12 border-t border-line pt-6">
          <h2 className="font-display text-lg font-semibold text-navy">Version history</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {history.map((h) => (
              <li key={h.version}>
                <Link
                  className="text-emerald underline-offset-4 hover:underline"
                  href={
                    h.status === "PUBLISHED" ? `/legal/${slug}` : `/legal/${slug}?v=${h.version}`
                  }
                >
                  Version {h.version}
                </Link>
                <span className="text-muted">
                  {" "}
                  · {h.status === "PUBLISHED" ? "current" : "replaced"}
                  {h.effectiveDate ? `, effective ${formatDate(h.effectiveDate)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
