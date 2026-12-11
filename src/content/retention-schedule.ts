/**
 * Technical inventory of personal data. Retention PERIODS are legal decisions and are deliberately left
 * unset (null) until qualified counsel confirms them. Do not invent periods here.
 */
export interface RetentionItem {
  category: string;
  where: string;
  handling: string;
  periodDays: number | null;
}

export const RETENTION_SCHEDULE: RetentionItem[] = [
  {
    category: "Account profile (name, email, phone)",
    where: "User",
    handling:
      "Kept while the account exists; erasure requests handled through the data request workflow.",
    periodDays: null,
  },
  {
    category: "Sessions",
    where: "Session",
    handling: "Expire automatically after 7 days. A cleanup job for expired rows is not built yet.",
    periodDays: null,
  },
  {
    category: "Consent records",
    where: "ConsentRecord",
    handling:
      "Evidence of what each person accepted and when. Never edited; withdrawal sets a timestamp.",
    periodDays: null,
  },
  {
    category: "Financial ledger",
    where: "LedgerTransaction, LedgerEntry",
    handling:
      "Append-only by design. Corrections are new reversing entries, so records cannot be deleted without breaking the books.",
    periodDays: null,
  },
  {
    category: "Savings goals and contributions",
    where: "SavingsGoal, Contribution",
    handling: "Linked to the ledger. Retention follows financial record-keeping obligations.",
    periodDays: null,
  },
  {
    category: "Property documents (ownership, authority to let, ID)",
    where: "PropertyDocument and object storage",
    handling: "Private files. Delete the file and its row together once the retention period ends.",
    periodDays: null,
  },
  {
    category: "Enquiries, viewings and applications",
    where: "Enquiry, ViewingRequest, RentalApplication",
    handling: "Contain personal messages shared with landlords and agents.",
    periodDays: null,
  },
  {
    category: "Complaints and data requests",
    where: "Complaint, DataRequest",
    handling: "Kept as evidence of how requests were handled.",
    periodDays: null,
  },
  {
    category: "Audit log",
    where: "AuditLog",
    handling:
      "Append-only record of sensitive actions; metadata holds reasons, not personal documents.",
    periodDays: null,
  },
];
