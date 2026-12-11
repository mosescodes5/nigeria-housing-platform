import { RETENTION_SCHEDULE } from "@/content/retention-schedule";
import { requireUserWithPermission } from "@/modules/identity/guards";

export const metadata = { title: "Data inventory" };

export default async function RetentionPage() {
  await requireUserWithPermission("compliance:manage");
  const unset = RETENTION_SCHEDULE.filter((r) => r.periodDays === null).length;
  return (
    <main className="space-y-6 py-8">
      <h1 className="font-display text-3xl font-bold text-navy">Data inventory and retention</h1>
      <p
        role="note"
        className="rounded-panel border border-line bg-card p-4 text-sm text-ink shadow-soft"
      >
        {unset} of {RETENTION_SCHEDULE.length} categories have no retention period yet. Periods are
        legal decisions: counsel must confirm them before launch. Breach response and impact
        assessment templates are in the docs folder.
      </p>
      <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Held in</th>
              <th className="p-3">How it is handled</th>
              <th className="p-3">Period</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line align-top">
            {RETENTION_SCHEDULE.map((r) => (
              <tr key={r.category}>
                <td className="p-3 font-medium">{r.category}</td>
                <td className="p-3 text-muted">{r.where}</td>
                <td className="p-3 text-muted">{r.handling}</td>
                <td className="p-3">
                  {r.periodDays === null ? "To be set by counsel" : `${r.periodDays} days`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
