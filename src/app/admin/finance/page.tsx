import Link from "next/link";
import { db } from "@/lib/db";
import { formatDateTime, formatNairaShort } from "@/lib/format";
import { findDiscrepancies } from "@/modules/admin/reconcile";
import { requireUserWithPermission } from "@/modules/identity/guards";

export const metadata = { title: "Finance" };
export const dynamic = "force-dynamic";
const card = "rounded-card border border-line bg-card p-6 shadow-soft";

export default async function FinancePage() {
  await requireUserWithPermission("ledger:view_any");

  const [ledgerRows, confirmedRows, entrySums, byStatus, recent] = await Promise.all([
    db.$queryRaw<{ userId: string; total: bigint }[]>`
      SELECT a."userId" AS "userId",
             COALESCE(SUM(CASE WHEN e."direction" = 'CREDIT' THEN e."amountKobo" ELSE -e."amountKobo" END), 0)::bigint AS total
      FROM "LedgerAccount" a JOIN "LedgerEntry" e ON e."accountId" = a."id"
      WHERE a."userId" IS NOT NULL
      GROUP BY a."userId"`,
    db.$queryRaw<{ userId: string; total: bigint }[]>`
      SELECT g."userId" AS "userId", COALESCE(SUM(c."amountKobo"), 0)::bigint AS total
      FROM "Contribution" c JOIN "SavingsGoal" g ON g."id" = c."goalId"
      WHERE c."status" = 'CONFIRMED'
      GROUP BY g."userId"`,
    db.ledgerEntry.groupBy({ by: ["direction"], _sum: { amountKobo: true } }),
    db.contribution.groupBy({ by: ["status"], _count: true, _sum: { amountKobo: true } }),
    db.ledgerTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { entries: { include: { account: { select: { code: true } } } } },
    }),
  ]);

  const discrepancies = findDiscrepancies(
    new Map(ledgerRows.map((r) => [r.userId, r.total])),
    new Map(confirmedRows.map((r) => [r.userId, r.total])),
  );
  const sum = (d: "DEBIT" | "CREDIT") =>
    entrySums.find((e) => e.direction === d)?._sum.amountKobo ?? 0n;
  const debits = sum("DEBIT");
  const credits = sum("CREDIT");
  const balanced = debits === credits;

  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Finance</h1>
      <p className="text-sm text-muted">
        Read-only. Settlements, refunds and disputes are not enabled, so there is nothing to approve
        here yet.
      </p>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Ledger trial balance</h2>
        <p className="mt-2 text-sm">
          Debits {formatNairaShort(debits)} · Credits {formatNairaShort(credits)}
        </p>
        <p
          role="status"
          className={`mt-1 text-sm font-medium ${balanced ? "text-emerald" : "text-red-600"}`}
        >
          {balanced
            ? "Balanced: total debits equal total credits."
            : "OUT OF BALANCE: investigate immediately."}
        </p>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Reconciliation</h2>
        <p className="mt-1 text-xs text-muted">
          Each customer&apos;s ledger balance must equal the sum of their confirmed contributions.
        </p>
        {discrepancies.length === 0 ? (
          <p role="status" className="mt-3 text-sm font-medium text-emerald">
            All {ledgerRows.length} customer balances reconcile.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {discrepancies.map((d) => (
              <li key={d.userId} className="text-red-700">
                <Link
                  className="underline-offset-4 hover:underline"
                  href={`/admin/users/${d.userId}`}
                >
                  {d.userId}
                </Link>
                : ledger {formatNairaShort(d.ledgerKobo)}, confirmed{" "}
                {formatNairaShort(d.confirmedKobo)}, difference {formatNairaShort(d.diffKobo)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Contributions by status</h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="pb-2">Status</th>
              <th className="pb-2">Count</th>
              <th className="pb-2">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {byStatus.length === 0 ? (
              <tr>
                <td className="py-2 text-muted" colSpan={3}>
                  No contributions yet.
                </td>
              </tr>
            ) : (
              byStatus.map((s) => (
                <tr key={s.status}>
                  <td className="py-2">{s.status.toLowerCase()}</td>
                  <td className="py-2">{s._count}</td>
                  <td className="py-2">{formatNairaShort(s._sum.amountKobo ?? 0n)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-semibold text-navy">Recent ledger transactions</h2>
        <ul className="mt-3 space-y-4 text-sm">
          {recent.length === 0 ? (
            <li className="text-muted">None yet.</li>
          ) : (
            recent.map((t) => (
              <li key={t.id}>
                <p>
                  <span className="font-medium">{t.reference}</span>{" "}
                  <span className="text-muted">
                    · {t.description} · {formatDateTime(t.createdAt)}
                  </span>
                </p>
                <ul className="ml-4 text-muted">
                  {t.entries.map((e) => (
                    <li key={e.id}>
                      {e.direction.toLowerCase()}{" "}
                      {e.account.code.startsWith("CUSTOMER_SAVINGS:")
                        ? "customer savings"
                        : e.account.code.toLowerCase()}
                      : {formatNairaShort(e.amountKobo)}
                    </li>
                  ))}
                </ul>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
