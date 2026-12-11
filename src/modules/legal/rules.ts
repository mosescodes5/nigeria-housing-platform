export type LegalStatus = "DRAFT" | "UNDER_LEGAL_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";

const FLOW: Record<LegalStatus, readonly LegalStatus[]> = {
  DRAFT: ["UNDER_LEGAL_REVIEW"],
  UNDER_LEGAL_REVIEW: ["APPROVED", "DRAFT"],
  APPROVED: ["PUBLISHED"],
  PUBLISHED: ["ARCHIVED"],
  ARCHIVED: [],
};

export const canMoveLegal = (from: LegalStatus, to: LegalStatus) => FLOW[from].includes(to);
export const canEditLegalContent = (status: LegalStatus) => status === "DRAFT";

export const MIN_CONTENT_LENGTH = 100;

export function submitBlocker(content: string): string | null {
  if (content.trim().length < MIN_CONTENT_LENGTH)
    return `The text must be at least ${MIN_CONTENT_LENGTH} characters before it can go to legal review.`;
  if (/SANDBOX PLACEHOLDER/i.test(content)) return "Placeholder text cannot be sent for review.";
  return null;
}

/**
 * Recording approval is a maker-checker step: the person who last edited the text cannot approve it,
 * and the qualified reviewer (counsel) must be named with a reference.
 */
export function approvalBlocker(i: {
  authorId: string | null;
  approverId: string;
  reviewerName: string;
  reviewReference: string;
}): string | null {
  if (i.authorId && i.authorId === i.approverId)
    return "The person who last edited this text cannot record its approval. Ask a different administrator.";
  if (i.reviewerName.trim().length < 3)
    return "Record the name of the qualified reviewer (counsel) who approved it.";
  if (i.reviewReference.trim().length < 3)
    return "Record a reference for the review (for example the opinion date or matter number).";
  return null;
}

export function publishBlocker(i: {
  status: LegalStatus;
  hasApproval: boolean;
  effectiveDate: Date | null;
}): string | null {
  if (i.status !== "APPROVED") return "Only an approved version can be published.";
  if (!i.hasApproval) return "This version has no recorded approval.";
  if (!i.effectiveDate || Number.isNaN(i.effectiveDate.getTime()))
    return "Choose an effective date.";
  return null;
}
