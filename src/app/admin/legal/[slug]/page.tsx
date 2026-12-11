import Link from "next/link";
import { notFound } from "next/navigation";
import { LegalContent } from "@/components/legal/LegalContent";
import { ActionButton, DraftForm, PublishForm, ReviewForm } from "@/components/legal/LegalForms";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  newVersionAction,
  publishVersionAction,
  reviewDecisionAction,
  saveDraftAction,
  submitForReviewAction,
} from "@/modules/legal/actions";
import { requireUserWithPermission } from "@/modules/identity/guards";
import { hasPermission } from "@/modules/identity/rbac";

export const metadata = { title: "Legal document" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";
const tone = (s: string) =>
  s === "PUBLISHED" ? "ACTIVE" : s === "ARCHIVED" ? "REFUNDED" : "PENDING";
const label = (s: string) => s.toLowerCase().replaceAll("_", " ");

export default async function AdminLegalDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = await requireUserWithPermission("legal:manage");
  const doc = await db.legalDocument.findUnique({
    where: { slug },
    include: { versions: { orderBy: { version: "desc" } } },
  });
  if (!doc) notFound();

  const people = await db.user.findMany({
    where: {
      id: {
        in: doc.versions
          .flatMap((v) => [v.authorId, v.approvedById])
          .filter((x): x is string => Boolean(x)),
      },
    },
    select: { id: true, email: true },
  });
  const email = (id: string | null) => people.find((p) => p.id === id)?.email ?? "unknown";
  const canPublish = hasPermission(admin.role, "legal:publish");

  return (
    <main className="space-y-6 py-8">
      <Link href="/admin/legal" className="text-sm text-emerald underline-offset-4 hover:underline">
        All documents
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-navy">{doc.title}</h1>
        <span className="text-sm text-muted">
          {doc.internal ? "Internal, never public" : "Public"} · address {doc.slug}
        </span>
      </header>

      <section className={`${card} space-y-2`}>
        <h2 className="font-display text-lg font-semibold text-navy">New version</h2>
        <p className="text-xs text-muted">
          Creates a draft copy of the latest text. Published text is never edited in place.
        </p>
        <ActionButton action={newVersionAction.bind(null, doc.id)} label="Create new version" />
      </section>

      {doc.versions.map((v) => (
        <section key={v.id} className={`${card} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-navy">Version {v.version}</h2>
            <StatusBadge status={tone(v.status)} label={label(v.status)} />
          </div>
          <p className="text-xs text-muted">
            Last edited by {email(v.authorId)}
            {v.submittedAt ? ` · sent for review ${formatDateTime(v.submittedAt)}` : ""}
            {v.approvedAt
              ? ` · approved ${formatDateTime(v.approvedAt)} by ${email(v.approvedById)}, reviewer ${v.reviewerName} (${v.reviewReference})`
              : ""}
            {v.publishedAt
              ? ` · published ${formatDateTime(v.publishedAt)}, effective ${v.effectiveDate ? formatDate(v.effectiveDate) : "n/a"}`
              : ""}
          </p>
          {v.changeSummary ? <p className="text-sm text-muted">Change: {v.changeSummary}</p> : null}

          {v.status === "DRAFT" ? (
            <>
              <DraftForm
                action={saveDraftAction.bind(null, v.id)}
                content={v.contentMd}
                summary={v.changeSummary}
              />
              <ActionButton
                action={submitForReviewAction.bind(null, v.id)}
                label="Send for legal review"
                primary
              />
            </>
          ) : (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-emerald">Read the text</summary>
              <div className="mt-3 rounded-panel bg-surface p-4">
                <LegalContent markdown={v.contentMd} />
              </div>
            </details>
          )}

          {v.status === "UNDER_LEGAL_REVIEW" ? (
            <div className="space-y-2">
              <p className="text-xs text-muted">
                Record the outcome of review by qualified Nigerian counsel. You cannot approve text
                you last edited.
              </p>
              <ReviewForm action={reviewDecisionAction.bind(null, v.id)} />
            </div>
          ) : null}

          {v.status === "APPROVED" ? (
            canPublish ? (
              <PublishForm action={publishVersionAction.bind(null, v.id)} />
            ) : (
              <p className="text-sm text-muted">
                Awaiting publication by an administrator with publishing rights.
              </p>
            )
          ) : null}
        </section>
      ))}
    </main>
  );
}
