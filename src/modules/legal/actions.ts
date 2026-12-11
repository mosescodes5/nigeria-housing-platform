"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { requireUserWithPermission } from "@/modules/identity/guards";
import {
  approvalBlocker,
  canEditLegalContent,
  publishBlocker,
  submitBlocker,
  type LegalStatus,
} from "./rules";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const refresh = (slug: string) => {
  revalidatePath(`/admin/legal/${slug}`);
  revalidatePath("/admin/legal");
  revalidatePath("/legal");
  revalidatePath(`/legal/${slug}`);
};

async function loadVersion(id: string) {
  return db.legalDocumentVersion.findUnique({
    where: { id },
    include: { document: { select: { id: true, slug: true } } },
  });
}

export async function createDocumentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:manage");
  const slug = String(formData.get("slug") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (!SLUG.test(slug) || slug.length < 3 || slug.length > 80)
    return {
      error:
        "Use lowercase words separated by hyphens for the address, for example website-disclaimer.",
    };
  if (title.length < 3 || title.length > 120)
    return { error: "Enter a title of 3 to 120 characters." };
  if (await db.legalDocument.findUnique({ where: { slug }, select: { id: true } }))
    return { error: "A document with that address already exists." };

  const doc = await db.legalDocument.create({
    data: {
      slug,
      title,
      internal: formData.get("internal") === "on",
      versions: {
        create: {
          version: 1,
          status: "DRAFT",
          authorId: admin.id,
          contentMd: `# ${title}\n\nDraft text to be written and reviewed by qualified Nigerian counsel.`,
        },
      },
    },
  });
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "legal.document_created",
      entity: "LegalDocument",
      entityId: doc.id,
    },
  });
  redirect(`/admin/legal/${slug}`);
}

export async function saveDraftAction(
  versionId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:manage");
  const content = String(formData.get("content") ?? "");
  const summary = String(formData.get("changeSummary") ?? "")
    .trim()
    .slice(0, 300);
  if (content.length > 100_000) return { error: "The text is too long." };

  const v = await loadVersion(versionId);
  if (!v) return { error: "Version not found." };
  if (!canEditLegalContent(v.status as LegalStatus))
    return {
      error:
        "Only a draft can be edited. Create a new version to change approved or published text.",
    };

  // The last editor becomes the author, so they cannot also record the approval.
  const res = await db.legalDocumentVersion.updateMany({
    where: { id: versionId, status: "DRAFT" },
    data: { contentMd: content, changeSummary: summary || null, authorId: admin.id },
  });
  if (res.count === 0) return { error: "This version was just changed. Refresh and try again." };
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "legal.draft_saved",
      entity: "LegalDocumentVersion",
      entityId: versionId,
    },
  });
  refresh(v.document.slug);
  return { success: "Draft saved." };
}

export async function submitForReviewAction(
  versionId: string,
  _prev: FormState,
  _formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:manage");
  const v = await loadVersion(versionId);
  if (!v) return { error: "Version not found." };
  const blocker = submitBlocker(v.contentMd);
  if (blocker) return { error: blocker };

  const res = await db.legalDocumentVersion.updateMany({
    where: { id: versionId, status: "DRAFT" },
    data: { status: "UNDER_LEGAL_REVIEW", submittedAt: new Date() },
  });
  if (res.count === 0) return { error: "This version is not a draft." };
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "legal.submitted_for_review",
      entity: "LegalDocumentVersion",
      entityId: versionId,
    },
  });
  refresh(v.document.slug);
  return { success: "Sent for legal review." };
}

export async function reviewDecisionAction(
  versionId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:manage");
  const decision = formData.get("decision");
  const v = await loadVersion(versionId);
  if (!v) return { error: "Version not found." };

  if (decision === "RETURN") {
    const note = String(formData.get("note") ?? "").trim();
    if (note.length < 10) return { error: "Say what needs to change (at least 10 characters)." };
    const res = await db.legalDocumentVersion.updateMany({
      where: { id: versionId, status: "UNDER_LEGAL_REVIEW" },
      data: { status: "DRAFT" },
    });
    if (res.count === 0) return { error: "This version is not under review." };
    await db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "legal.returned_to_draft",
        entity: "LegalDocumentVersion",
        entityId: versionId,
        metadata: { note },
      },
    });
    refresh(v.document.slug);
    return { success: "Returned to draft." };
  }

  if (decision !== "APPROVE") return { error: "Choose approve or return." };
  const reviewerName = String(formData.get("reviewerName") ?? "")
    .trim()
    .slice(0, 120);
  const reviewReference = String(formData.get("reviewReference") ?? "")
    .trim()
    .slice(0, 120);
  const blocker = approvalBlocker({
    authorId: v.authorId,
    approverId: admin.id,
    reviewerName,
    reviewReference,
  });
  if (blocker) return { error: blocker };

  const res = await db.legalDocumentVersion.updateMany({
    where: { id: versionId, status: "UNDER_LEGAL_REVIEW" },
    data: {
      status: "APPROVED",
      approvedById: admin.id,
      approvedAt: new Date(),
      reviewerName,
      reviewReference,
    },
  });
  if (res.count === 0) return { error: "This version is not under review." };
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "legal.approved",
      entity: "LegalDocumentVersion",
      entityId: versionId,
      metadata: { reviewerName, reviewReference },
    },
  });
  refresh(v.document.slug);
  return { success: "Approval recorded." };
}

export async function publishVersionAction(
  versionId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:publish");
  const raw = String(formData.get("effectiveDate") ?? "");
  const effectiveDate = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00Z`) : null;

  const v = await loadVersion(versionId);
  if (!v) return { error: "Version not found." };
  const blocker = publishBlocker({
    status: v.status as LegalStatus,
    hasApproval: Boolean(v.approvedAt && v.approvedById && v.reviewerName && v.reviewReference),
    effectiveDate,
  });
  if (blocker) return { error: blocker };

  try {
    await db.$transaction(async (tx) => {
      const res = await tx.legalDocumentVersion.updateMany({
        where: { id: versionId, status: "APPROVED" },
        data: { status: "PUBLISHED", publishedAt: new Date(), effectiveDate },
      });
      if (res.count === 0) throw new Error("STALE");
      // Publishing supersedes the previous version, which stays available as history.
      await tx.legalDocumentVersion.updateMany({
        where: { documentId: v.document.id, status: "PUBLISHED", NOT: { id: versionId } },
        data: { status: "ARCHIVED", archivedAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "legal.published",
          entity: "LegalDocumentVersion",
          entityId: versionId,
        },
      });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "STALE")
      return { error: "This version is no longer awaiting publication." };
    throw e;
  }
  refresh(v.document.slug);
  return { success: "Published. People who need to accept it will be asked on their next visit." };
}

export async function newVersionAction(
  documentId: string,
  _prev: FormState,
  _formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("legal:manage");
  const doc = await db.legalDocument.findUnique({
    where: { id: documentId },
    select: { slug: true },
  });
  if (!doc) return { error: "Document not found." };

  const inFlight = await db.legalDocumentVersion.count({
    where: { documentId, status: { in: ["DRAFT", "UNDER_LEGAL_REVIEW", "APPROVED"] } },
  });
  if (inFlight > 0) return { error: "Finish or publish the version already in progress first." };

  const latest = await db.legalDocumentVersion.findFirst({
    where: { documentId },
    orderBy: { version: "desc" },
  });
  const next = (latest?.version ?? 0) + 1;
  await db.legalDocumentVersion.create({
    data: {
      documentId,
      version: next,
      status: "DRAFT",
      authorId: admin.id,
      contentMd:
        latest?.contentMd ??
        "# New document\n\nDraft text to be written and reviewed by qualified Nigerian counsel.",
      changeSummary: `New version based on version ${latest?.version ?? 0}`,
    },
  });
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "legal.version_created",
      entity: "LegalDocument",
      entityId: documentId,
      metadata: { version: next },
    },
  });
  refresh(doc.slug);
  return { success: `Version ${next} created as a draft.` };
}
