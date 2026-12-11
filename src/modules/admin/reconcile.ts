export interface Discrepancy {
  userId: string;
  ledgerKobo: bigint;
  confirmedKobo: bigint;
  diffKobo: bigint;
}

/**
 * A customer's ledger balance must equal the sum of their CONFIRMED contributions
 * (reversed contributions net to zero in the ledger and are no longer CONFIRMED).
 * Any difference needs investigation.
 */
export function findDiscrepancies(
  ledger: ReadonlyMap<string, bigint>,
  confirmed: ReadonlyMap<string, bigint>,
): Discrepancy[] {
  const out: Discrepancy[] = [];
  const ids = new Set([...ledger.keys(), ...confirmed.keys()]);
  for (const userId of ids) {
    const ledgerKobo = ledger.get(userId) ?? 0n;
    const confirmedKobo = confirmed.get(userId) ?? 0n;
    if (ledgerKobo !== confirmedKobo)
      out.push({ userId, ledgerKobo, confirmedKobo, diffKobo: ledgerKobo - confirmedKobo });
  }
  return out.sort((a, b) => a.userId.localeCompare(b.userId));
}
