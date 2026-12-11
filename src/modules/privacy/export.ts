import { db } from "@/lib/db";

/** JSON cannot carry bigint, and money here is bigint kobo. Render them as strings. */
export function toJsonSafe(value: unknown): string {
  return JSON.stringify(value, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2);
}

/**
 * Everything we hold about one person, for an access or portability request.
 * Fields are selected explicitly: password hashes, session tokens and other people's data never appear.
 */
export async function buildUserDataExport(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      businessProfile: {
        select: {
          businessName: true,
          type: true,
          phone: true,
          address: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });
  if (!user) return null;

  const [
    consents,
    goals,
    favourites,
    enquiries,
    viewings,
    applications,
    complaints,
    dataRequests,
    ledger,
    listings,
  ] = await Promise.all([
    db.consentRecord.findMany({
      where: { userId },
      select: {
        kind: true,
        grantedAt: true,
        withdrawnAt: true,
        version: { select: { version: true, document: { select: { title: true } } } },
      },
    }),
    db.savingsGoal.findMany({
      where: { userId },
      select: {
        targetKobo: true,
        targetDate: true,
        frequency: true,
        status: true,
        createdAt: true,
        contributions: {
          select: { amountKobo: true, status: true, createdAt: true, confirmedAt: true },
        },
      },
    }),
    db.favourite.findMany({
      where: { userId },
      select: { createdAt: true, property: { select: { title: true, slug: true } } },
    }),
    db.enquiry.findMany({
      where: { userId },
      select: { message: true, createdAt: true, property: { select: { title: true } } },
    }),
    db.viewingRequest.findMany({
      where: { userId },
      select: {
        preferredAt: true,
        note: true,
        status: true,
        createdAt: true,
        property: { select: { title: true } },
      },
    }),
    db.rentalApplication.findMany({
      where: { userId },
      select: {
        message: true,
        status: true,
        createdAt: true,
        property: { select: { title: true } },
      },
    }),
    db.complaint.findMany({
      where: { userId },
      select: { subject: true, message: true, status: true, resolutionNote: true, createdAt: true },
    }),
    db.dataRequest.findMany({
      where: { userId },
      select: { type: true, details: true, status: true, responseNote: true, createdAt: true },
    }),
    db.ledgerEntry.findMany({
      where: { account: { userId } },
      select: {
        direction: true,
        amountKobo: true,
        createdAt: true,
        transaction: { select: { reference: true, description: true } },
      },
    }),
    db.property.findMany({
      where: { ownerId: userId },
      select: { title: true, slug: true, city: true, listingStatus: true, createdAt: true },
    }),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    notice:
      "Personal data held by the platform about this person. Other people's data is not included.",
    profile: user,
    consents,
    savingsGoals: goals,
    favourites,
    enquiries,
    viewingRequests: viewings,
    rentalApplications: applications,
    complaints,
    dataRequests,
    ledgerEntries: ledger,
    listings,
  };
}
