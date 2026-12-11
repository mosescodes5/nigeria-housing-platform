import Link from "next/link";
import { notFound } from "next/navigation";
import { RoleChangeForm } from "@/components/dashboard/AdminForms";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DecisionForm } from "@/components/portal/PortalForms";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { changeUserRoleAction, setUserStatusAction } from "@/modules/admin/user-actions";
import { requireUserWithPermission } from "@/modules/identity/guards";
import { ROLES, hasPermission } from "@/modules/identity/rbac";

export const metadata = { title: "User" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireUserWithPermission("users:view");
  const user = await db.user.findUnique({
    where: { id },
    include: {
      _count: {
        select: { savingsGoals: true, properties: true, complaints: true, dataRequests: true },
      },
      consents: {
        orderBy: { grantedAt: "desc" },
        take: 10,
        include: { version: { include: { document: { select: { title: true } } } } },
      },
      businessProfile: { select: { businessName: true, status: true } },
    },
  });
  if (!user) notFound();
  const history = await db.auditLog.findMany({
    where: { entity: "User", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { actor: { select: { email: true } } },
  });
  const canManage = hasPermission(viewer.role, "users:manage") && viewer.id !== user.id;

  const buttons =
    user.status === "PENDING_VERIFICATION"
      ? [
          { value: "VERIFY", label: "Mark as verified", primary: true },
          { value: "SUSPEND", label: "Suspend" },
        ]
      : user.status === "ACTIVE"
        ? [{ value: "SUSPEND", label: "Suspend" }]
        : [{ value: "REACTIVATE", label: "Reactivate", primary: true }];

  return (
    <main className="space-y-6 py-8">
      <Link href="/admin/users" className="text-sm text-emerald underline-offset-4 hover:underline">
        All users
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-navy">{user.fullName}</h1>
        <StatusBadge
          status={
            user.status === "ACTIVE" ? "ACTIVE" : user.status === "SUSPENDED" ? "FAILED" : "PENDING"
          }
          label={user.status.toLowerCase().replaceAll("_", " ")}
        />
      </header>

      <section className={`${card} grid gap-3 text-sm sm:grid-cols-2`}>
        <p>
          <span className="text-muted">Email:</span> {user.email}
        </p>
        <p>
          <span className="text-muted">Phone:</span> {user.phone ?? "none"}
        </p>
        <p>
          <span className="text-muted">Role:</span> {user.role.toLowerCase()}
        </p>
        <p>
          <span className="text-muted">Joined:</span> {formatDate(user.createdAt)}
        </p>
        <p>
          <span className="text-muted">Savings goals:</span> {user._count.savingsGoals}
        </p>
        <p>
          <span className="text-muted">Listings:</span> {user._count.properties}
        </p>
        <p>
          <span className="text-muted">Complaints / data requests:</span> {user._count.complaints} /{" "}
          {user._count.dataRequests}
        </p>
        <p>
          <span className="text-muted">Business:</span>{" "}
          {user.businessProfile
            ? `${user.businessProfile.businessName} (${user.businessProfile.status.toLowerCase().replace("_", " ")})`
            : "none"}
        </p>
      </section>

      {canManage ? (
        <section className={`${card} space-y-5`}>
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">Account status</h2>
            <p className="mb-2 text-xs text-muted">
              Suspending signs the person out everywhere immediately. A reason is recorded in the
              audit log.
            </p>
            <DecisionForm
              action={setUserStatusAction.bind(null, user.id)}
              noteLabel="Reason (required to suspend)"
              buttons={buttons}
            />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">Role</h2>
            <p className="mb-2 text-xs text-muted">
              Role changes take effect on the next request. Granting administrator access is a
              significant decision; a second-person approval step is planned.
            </p>
            <RoleChangeForm
              action={changeUserRoleAction.bind(null, user.id)}
              roles={[...ROLES]}
              current={user.role}
            />
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted">
          {viewer.id === user.id
            ? "You cannot change your own account here."
            : "You can view this account but not change it."}
        </p>
      )}

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Consent records</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {user.consents.length === 0 ? (
            <li className="text-muted">None recorded.</li>
          ) : (
            user.consents.map((c) => (
              <li key={c.id} className="flex justify-between gap-2">
                <span>
                  {c.version.document.title} v{c.version.version}
                </span>
                <span className="text-muted">
                  {formatDate(c.grantedAt)}
                  {c.withdrawnAt ? " (withdrawn)" : ""}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">
          Recent staff actions on this account
        </h2>
        <ul className="mt-3 space-y-1 text-sm">
          {history.length === 0 ? (
            <li className="text-muted">None.</li>
          ) : (
            history.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {h.action} by {h.actor?.email ?? "system"}
                </span>
                <span className="text-muted">{formatDateTime(h.createdAt)}</span>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
