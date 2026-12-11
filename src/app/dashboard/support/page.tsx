import Link from "next/link";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ComplaintForm, DataRequestForm } from "@/components/dashboard/SupportForms";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/modules/identity/guards";

export const metadata = { title: "Support and privacy" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";
const label = (s: string) => s.toLowerCase().replaceAll("_", " ");

export default async function SupportPage() {
  const user = await requireUser();
  const [complaints, requests] = await Promise.all([
    db.complaint.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.dataRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <Link href="/dashboard" className="text-sm text-emerald underline-offset-4 hover:underline">
        Back to dashboard
      </Link>
      <h1 className="font-display text-3xl font-bold text-navy">Support and privacy</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={`${card} space-y-3`}>
          <h2 className="font-display text-lg font-semibold text-navy">Make a complaint</h2>
          <ComplaintForm />
        </section>
        <section className={`${card} space-y-3`}>
          <h2 className="font-display text-lg font-semibold text-navy">Your data</h2>
          <p className="text-xs text-muted">
            Ask to see, correct, delete or move your personal data. Some records must be kept by
            law, and we will explain any we cannot remove.
          </p>
          <DataRequestForm />
        </section>
      </div>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Your complaints</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {complaints.length === 0 ? (
            <li className="text-muted">None.</li>
          ) : (
            complaints.map((c) => (
              <li key={c.id}>
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{c.subject}</span>
                  <StatusBadge
                    status={c.status === "RESOLVED" || c.status === "CLOSED" ? "ACTIVE" : "PENDING"}
                    label={label(c.status)}
                  />
                  <span className="text-muted">{formatDate(c.createdAt)}</span>
                </p>
                {c.resolutionNote ? (
                  <p className="text-muted">Outcome: {c.resolutionNote}</p>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Your data requests</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {requests.length === 0 ? (
            <li className="text-muted">None.</li>
          ) : (
            requests.map((r) => (
              <li key={r.id}>
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{label(r.type)}</span>
                  <StatusBadge
                    status={
                      r.status === "COMPLETED"
                        ? "ACTIVE"
                        : r.status === "REJECTED"
                          ? "FAILED"
                          : "PENDING"
                    }
                    label={label(r.status)}
                  />
                  <span className="text-muted">{formatDate(r.createdAt)}</span>
                </p>
                {r.responseNote ? <p className="text-muted">Response: {r.responseNote}</p> : null}
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
