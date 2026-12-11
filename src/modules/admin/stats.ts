import { db } from "@/lib/db";

/** Every figure comes from the database. Nothing here is estimated or hard-coded. */
export async function getPlatformStats() {
  const [
    totalUsers,
    usersByRole,
    activeCustomerGroups,
    publishedListings,
    verifiedListings,
    pendingListings,
    goalsByStatus,
    confirmedAgg,
    applications,
    settledGoals,
    refunded,
    disputed,
    openComplaints,
    openDataRequests,
  ] = await Promise.all([
    db.user.count(),
    db.user.groupBy({ by: ["role"], _count: true }),
    db.savingsGoal.groupBy({ by: ["userId"], where: { status: "ACTIVE" } }),
    db.property.count({ where: { listingStatus: "PUBLISHED" } }),
    db.property.count({ where: { listingStatus: "PUBLISHED", verificationStatus: "VERIFIED" } }),
    db.property.count({ where: { listingStatus: "SUBMITTED" } }),
    db.savingsGoal.groupBy({ by: ["status"], _count: true }),
    db.contribution.aggregate({
      where: { status: "CONFIRMED" },
      _sum: { amountKobo: true },
      _count: true,
    }),
    db.rentalApplication.count(),
    db.savingsGoal.count({ where: { status: "SETTLED" } }),
    db.contribution.count({ where: { status: "REFUNDED" } }),
    db.contribution.count({ where: { status: "DISPUTED" } }),
    db.complaint.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
    db.dataRequest.count({ where: { status: { in: ["RECEIVED", "IN_PROGRESS"] } } }),
  ]);

  return {
    totalUsers,
    usersByRole: Object.fromEntries(usersByRole.map((r) => [r.role, r._count])) as Record<
      string,
      number
    >,
    activeCustomers: activeCustomerGroups.length,
    publishedListings,
    verifiedListings,
    pendingListings,
    goalsByStatus: Object.fromEntries(goalsByStatus.map((g) => [g.status, g._count])) as Record<
      string,
      number
    >,
    confirmedContributionsKobo: confirmedAgg._sum.amountKobo ?? 0n,
    confirmedContributionCount: confirmedAgg._count,
    applications,
    completedTransactions: settledGoals,
    refunded,
    disputed,
    openComplaints,
    openDataRequests,
  };
}
