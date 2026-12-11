ALTER TABLE "LedgerEntry" ADD CONSTRAINT ledger_entry_amount_positive CHECK ("amountKobo" > 0);
ALTER TABLE "Contribution" ADD CONSTRAINT contribution_amount_positive CHECK ("amountKobo" > 0);