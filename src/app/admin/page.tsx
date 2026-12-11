import Link from "next/link";
import { db } from "@/lib/db";
import { formatNairaShort } from "@/lib/format";
import { getPlatformStats } from "@/modules/admin/stats";
import { requireUserWithPermission } from "@/modules/identity/guards";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className={card}>
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-3xl font-bold text-navy">{value}</p>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
    </div>
  );
}

export default async function AdminPage() {
  const admin = await requireUserWithPermission("users:view");
  const [s, pendingBusinesses] = await Promise.all([
    getPlatformStats(),
    db.businessProfile.count({ where: { status: "PENDING_REVIEW" } }),
  ]);
  const goals = Object.entries(s.goalsByStatus);

  return (
    <main className="space-y-8 py-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-navy">Overview</h1>
        <p className="text-sm text-muted">
          Signed in as {admin.fullName}. All figures are live from the database.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <Stat label="Registered users" value={s.totalUsers} />
        <Stat
          label="Active customers"
          value={s.activeCustomers}
          note="Customers with an active savings goal"
        />
        <Stat
          label="Published listings"
          value={s.publishedListings}
          note={`${s.verifiedListings} verified`}
        />
        <Stat label="Rental applications" value={s.applications} />
        <Stat
          label="Confirmed contributions"
          value={formatNairaShort(s.confirmedContributionsKobo)}
          note={`${s.confirmedContributionCount} payments`}
        />
        <Stat
          label="Completed transactions"
          value={s.completedTransactions}
          note="Settlements are not enabled yet"
        />
        <Stat
          label="Refunded / disputed"
          value={`${s.refunded} / ${s.disputed}`}
          note="Refund and dispute handling is not enabled yet"
        />
        <Stat
          label="Open complaints / data requests"
          value={`${s.openComplaints} / ${s.openDataRequests}`}
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h2 className="font-display text-lg font-semibold text-navy">Users by role</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {Object.entries(s.usersByRole).map(([role, n]) => (
              <li key={role} className="flex justify-between">
                <span className="text-muted">{role.toLowerCase()}</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={card}>
          <h2 className="font-display text-lg font-semibold text-navy">Savings goals by status</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {goals.length === 0 ? (
              <li className="text-muted">No goals yet.</li>
            ) : (
              goals.map(([status, n]) => (
                <li key={status} className="flex justify-between">
                  <span className="text-muted">{status.toLowerCase().replaceAll("_", " ")}</span>
                  <span>{n}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Waiting for staff</h2>
        <ul className="mt-3 space-y-1 text-sm">
          <li>
            <Link
              className="text-emerald underline-offset-4 hover:underline"
              href="/admin/listings"
            >
              {s.pendingListings} listings awaiting moderation
            </Link>
          </li>
          <li>
            <Link
              className="text-emerald underline-offset-4 hover:underline"
              href="/admin/businesses"
            >
              {pendingBusinesses} businesses awaiting verification
            </Link>
          </li>
          <li>
            <Link
              className="text-emerald underline-offset-4 hover:underline"
              href="/admin/compliance"
            >
              {s.openComplaints} open complaints, {s.openDataRequests} open data requests
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
