import Link from "next/link";
import { MarketingForm, ReConsentForm } from "@/components/dashboard/ConsentForms";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getPendingConsents } from "@/modules/consent/service";
import { requireUser } from "@/modules/identity/guards";

export const metadata = { title: "Agreements and consent" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";

// Deliberately does NOT enforce consent itself, so it can never redirect to itself.
export default async function ConsentPage() {
  const user = await requireUser();
  const [pending, records, marketingVersion] = await Promise.all([
    getPendingConsents(user.id),
    db.consentRecord.findMany({
      where: { userId: user.id },
      orderBy: { grantedAt: "desc" },
      include: { version: { include: { document: { select: { title: true } } } } },
    }),
    db.legalDocumentVersion.findFirst({
      where: { status: "PUBLISHED", document: { slug: "marketing-consent-notice" } },
    }),
  ]);
  const marketingOn = records.some((r) => r.kind === "MARKETING" && !r.withdrawnAt);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      {pending.length === 0 ? (
        <Link href="/dashboard" className="text-sm text-emerald underline-offset-4 hover:underline">
          Back to dashboard
        </Link>
      ) : null}
      <h1 className="font-display text-3xl font-bold text-navy">Agreements and consent</h1>

      {pending.length > 0 ? (
        <section className={`${card} space-y-4`}>
          <h2 className="font-display text-lg font-semibold text-navy">
            Please review our updated documents
          </h2>
          <p className="text-sm text-muted">
            We have published new versions. Read them, then confirm each one to keep using your
            account.
          </p>
          <ReConsentForm pending={pending} />
        </section>
      ) : null}

      {marketingVersion ? (
        <section className={`${card} space-y-3`}>
          <h2 className="font-display text-lg font-semibold text-navy">Marketing messages</h2>
          <p className="text-sm text-muted">
            Optional and separate from your account. You are currently{" "}
            {marketingOn ? "opted in" : "not opted in"}.
          </p>
          <MarketingForm optedIn={marketingOn} />
        </section>
      ) : null}

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">What you have accepted</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {records.length === 0 ? (
            <li className="py-2 text-muted">Nothing recorded yet.</li>
          ) : (
            records.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  {r.version.document.title}{" "}
                  <span className="text-muted">version {r.version.version}</span>
                </span>
                <span className="flex items-center gap-3 text-muted">
                  {formatDate(r.grantedAt)}
                  {r.withdrawnAt ? ` · withdrawn ${formatDate(r.withdrawnAt)}` : ""}
                  <a
                    className="text-emerald underline-offset-4 hover:underline"
                    href={`/api/consents/${r.id}/pdf`}
                  >
                    Download copy
                  </a>
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
