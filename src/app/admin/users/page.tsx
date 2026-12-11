import Link from "next/link";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { parsePage } from "@/lib/pagination";
import { requireUserWithPermission } from "@/modules/identity/guards";
import { ROLES } from "@/modules/identity/rbac";

export const metadata = { title: "Users" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;
const STATUSES = ["PENDING_VERIFICATION", "ACTIVE", "SUSPENDED"];
const field =
  "rounded-control border border-line bg-card px-3 py-2 text-sm focus:border-emerald focus:outline-none";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUserWithPermission("users:view");
  const sp = await searchParams;
  const one = (k: string) =>
    (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? "";
  const q = one("q").trim().slice(0, 80);
  const role = (ROLES as readonly string[]).includes(one("role")) ? one("role") : "";
  const status = STATUSES.includes(one("status")) ? one("status") : "";
  const { page, skip, take } = parsePage(sp.page, PAGE_SIZE);

  const where = {
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" as const } },
            { fullName: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(role ? { role: role as (typeof ROLES)[number] } : {}),
    ...(status ? { status: status as "ACTIVE" } : {}),
  };
  const [users, total] = await Promise.all([
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
    db.user.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) =>
    `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(role ? { role } : {}), ...(status ? { status } : {}), page: String(p) })}`;

  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Users</h1>
      <form method="get" className="flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name or email"
          aria-label="Search"
          className={`${field} min-w-60 flex-1`}
        />
        <select name="role" defaultValue={role} aria-label="Role" className={field}>
          <option value="">Any role</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.toLowerCase()}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} aria-label="Status" className={field}>
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toLowerCase().replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <button className="rounded-control bg-navy px-4 py-2 text-sm font-semibold text-white">
          Search
        </button>
      </form>
      <p className="text-sm text-muted">{total} users</p>
      <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3">
                  <Link
                    className="text-navy underline-offset-4 hover:underline"
                    href={`/admin/users/${u.id}`}
                  >
                    {u.fullName}
                  </Link>
                </td>
                <td className="p-3 text-muted">{u.email}</td>
                <td className="p-3">{u.role.toLowerCase()}</td>
                <td className="p-3">
                  <StatusBadge
                    status={
                      u.status === "ACTIVE"
                        ? "ACTIVE"
                        : u.status === "SUSPENDED"
                          ? "FAILED"
                          : "PENDING"
                    }
                    label={u.status.toLowerCase().replaceAll("_", " ")}
                  />
                </td>
                <td className="p-3 text-muted">{formatDate(u.createdAt)}</td>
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
