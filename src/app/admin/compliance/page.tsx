import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DecisionForm } from "@/components/portal/PortalForms";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { updateComplaintAction, updateDataRequestAction } from "@/modules/compliance/actions";
import { requireUserWithPermission } from "@/modules/identity/guards";
import { hasPermission } from "@/modules/identity/rbac";

export const metadata = { title: "Compliance" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";
const label = (s: string) => s.toLowerCase().replaceAll("_", " ");

export default async function CompliancePage() {
  const staff = await requireUserWithPermission("complaints:manage");
  const canData = hasPermission(staff.role, "compliance:manage");
  const person = { select: { fullName: true, email: true } };
  const [complaints, requests] = await Promise.all([
    db.complaint.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
      take: 50,
      include: { user: person },
    }),
    canData
      ? db.dataRequest.findMany({
          orderBy: [{ status: "asc" }, { createdAt: "asc" }],
          take: 50,
          include: { user: person },
        })
      : Promise.resolve([]),
  ]);
  const open = (s: string) =>
    s === "OPEN" || s === "IN_REVIEW" || s === "RECEIVED" || s === "IN_PROGRESS";

  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Compliance</h1>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Complaints</h2>
        <ul className="mt-4 space-y-6">
          {complaints.length === 0 ? (
            <li className="text-sm text-muted">None yet.</li>
          ) : (
            complaints.map((c) => (
              <li key={c.id} className="space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{c.subject}</p>
                  <StatusBadge
                    status={open(c.status) ? "PENDING" : "ACTIVE"}
                    label={label(c.status)}
                  />
                </div>
                <p className="text-xs text-muted">
                  {c.user.fullName} ({c.user.email}) · {formatDate(c.createdAt)}
                </p>
                <p className="text-muted">{c.message}</p>
                {c.resolutionNote ? <p>Outcome: {c.resolutionNote}</p> : null}
                {open(c.status) ? (
                  <DecisionForm
                    action={updateComplaintAction.bind(null, c.id)}
                    noteLabel="Note to the customer (required to resolve or close)"
                    buttons={[
                      ...(c.status === "OPEN"
                        ? [{ value: "IN_REVIEW", label: "Start review" }]
                        : []),
                      { value: "RESOLVED", label: "Resolve", primary: true },
                      { value: "CLOSED", label: "Close without action" },
                    ]}
                  />
                ) : null}
              </li>
            ))
          )}
        </ul>
      </section>

      {canData ? (
        <section className={card}>
          <h2 className="font-display text-lg font-semibold text-navy">Data protection requests</h2>
          <p className="mt-1 text-xs text-muted">
            Nothing is changed or deleted automatically. Check lawful retention obligations before
            completing a deletion request, and take advice on response deadlines.
          </p>
          <ul className="mt-4 space-y-6">
            {requests.length === 0 ? (
              <li className="text-sm text-muted">None yet.</li>
            ) : (
              requests.map((r) => (
                <li key={r.id} className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-ink">{label(r.type)} request</p>
                    <StatusBadge
                      status={
                        open(r.status) ? "PENDING" : r.status === "REJECTED" ? "FAILED" : "ACTIVE"
                      }
                      label={label(r.status)}
                    />
                  </div>
                  <p className="text-xs text-muted">
                    {r.user.fullName} ({r.user.email}) · received {formatDate(r.createdAt)}
                  </p>
                  <p className="text-muted">{r.details}</p>
                  {r.type === "ACCESS" || r.type === "PORTABILITY" ? (
                    <a
                      className="inline-block text-emerald underline-offset-4 hover:underline"
                      href={`/api/admin/data-export/${r.userId}`}
                    >
                      Download this person&apos;s data export (recorded in the audit log)
                    </a>
                  ) : null}
                  {r.responseNote ? <p>Response: {r.responseNote}</p> : null}
                  {open(r.status) ? (
                    <DecisionForm
                      action={updateDataRequestAction.bind(null, r.id)}
                      noteLabel="Response (required to complete or refuse; state the lawful reason for a refusal)"
                      buttons={[
                        ...(r.status === "RECEIVED"
                          ? [{ value: "IN_PROGRESS", label: "Start work" }]
                          : []),
                        { value: "COMPLETED", label: "Complete", primary: true },
                        { value: "REJECTED", label: "Refuse" },
                      ]}
                    />
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
