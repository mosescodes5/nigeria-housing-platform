import Link from "next/link";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { parsePage } from "@/lib/pagination";
import { requireUserWithPermission } from "@/modules/identity/guards";

export const metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 50;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUserWithPermission("audit:view");
  const sp = await searchParams;
  const raw = Array.isArray(sp.action) ? sp.action[0] : sp.action;
  const action = (raw ?? "").trim().slice(0, 60);
  const { page, skip, take } = parsePage(sp.page, PAGE_SIZE);
  const where = action ? { action: { startsWith: action } } : {};

  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { actor: { select: { email: true } } },
    }),
    db.auditLog.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) =>
    `/admin/audit?${new URLSearchParams({ ...(action ? { action } : {}), page: String(p) })}`;

  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Audit log</h1>
      <p className="text-sm text-muted">
        Append-only record of sensitive actions. Entries cannot be edited or deleted from the
        application.
      </p>
      <form method="get" className="flex gap-2">
        <input
          name="action"
          defaultValue={action}
          placeholder="Filter by action prefix, e.g. user. or listing."
          aria-label="Action prefix"
          className="min-w-60 flex-1 rounded-control border border-line bg-card px-3 py-2 text-sm focus:border-emerald focus:outline-none"
        />
        <button className="rounded-control bg-navy px-4 py-2 text-sm font-semibold text-white">
          Filter
        </button>
      </form>
      <p className="text-sm text-muted">{total} entries</p>
      <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3">When</th>
              <th className="p-3">Who</th>
              <th className="p-3">Action</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap p-3 text-muted">{formatDateTime(r.createdAt)}</td>
                <td className="p-3">{r.actor?.email ?? "system"}</td>
                <td className="p-3 font-medium">{r.action}</td>
                <td className="p-3 text-muted">
                  {r.entity} {r.entityId.slice(0, 8)}
                </td>
                <td className="max-w-xs truncate p-3 text-muted">
                  {r.metadata ? JSON.stringify(r.metadata) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Pagination" className="flex items-center gap-4 text-sm">
        {page > 1 ? (
          <Link className="text-emerald underline-offset-4 hover:underline" href={link(page - 1)}>
            Previous
          </Link>
        ) : null}
        <span className="text-muted">
          Page {page} of {pages}
        </span>
        {page < pages ? (
          <Link className="text-emerald underline-offset-4 hover:underline" href={link(page + 1)}>
            Next
          </Link>
        ) : null}
      </nav>
    </main>
  );
}
