import Link from "next/link";
import { notFound } from "next/navigation";
import { enforceConsent } from "@/modules/consent/service";
import { requireUser } from "@/modules/identity/guards";
import { hasPermission, type Permission } from "@/modules/identity/rbac";

const LINKS: [string, string, Permission][] = [
  ["/admin", "Overview", "users:view"],
  ["/admin/users", "Users", "users:view"],
  ["/admin/listings", "Listings", "property:moderate"],
  ["/admin/businesses", "Businesses", "business:review"],
  ["/admin/finance", "Finance", "ledger:view_any"],
  ["/admin/compliance", "Compliance", "complaints:manage"],
  ["/admin/legal", "Legal", "legal:manage"],
  ["/admin/retention", "Data inventory", "compliance:manage"],
  ["/admin/audit", "Audit log", "audit:view"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  await enforceConsent(user.id);
  const visible = LINKS.filter(([, , p]) => hasPermission(user.role, p));
  if (visible.length === 0) notFound(); // staff areas are not advertised to anyone else
  return (
    <div className="mx-auto max-w-5xl px-6 pt-8">
      <nav
        aria-label="Administration"
        className="flex flex-wrap gap-2 border-b border-line pb-4 text-sm font-medium"
      >
        <Link href="/dashboard" className="rounded-control px-3 py-2 text-muted hover:text-navy">
          Account
        </Link>
        {visible.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="rounded-control px-3 py-2 text-ink transition hover:bg-card"
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
