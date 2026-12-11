"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { requireUser, requireUserWithPermission } from "@/modules/identity/guards";
import { RateLimiter } from "@/modules/identity/rate-limit";
import {
  canMoveComplaint,
  canMoveDataRequest,
  complaintNeedsNote,
  dataRequestNeedsNote,
  type ComplaintStatus,
  type DataRequestStatus,
} from "./rules";
import { complaintSchema, dataRequestSchema, staffNoteSchema } from "./validation";

const limiter = new RateLimiter(5, 60 * 60 * 1000);

// ----- customer side: any signed-in user can raise a complaint or a data request -----

export async function fileComplaintAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  if (!limiter.check(`complaint:${user.id}`).allowed)
    return { error: "Too many submissions. Please try again later." };
  const parsed = complaintSchema.safeParse({
    subject: formData.get("subject"),
    message: formData.get("message"),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const c = await db.complaint.create({ data: { userId: user.id, ...parsed.data } });
  await db.auditLog.create({
    data: { actorId: user.id, action: "complaint.filed", entity: "Complaint", entityId: c.id },
  });
  revalidatePath("/dashboard/support");
  return { success: "Your complaint has been recorded. You can follow its status on this page." };
}

export async function fileDataRequestAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  if (!limiter.check(`datarequest:${user.id}`).allowed)
    return { error: "Too many submissions. Please try again later." };
  const parsed = dataRequestSchema.safeParse({
    type: formData.get("type"),
    details: formData.get("details"),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const r = await db.dataRequest.create({ data: { userId: user.id, ...parsed.data } });
  await db.auditLog.create({
    data: { actorId: user.id, action: "data_request.filed", entity: "DataRequest", entityId: r.id },
  });
  revalidatePath("/dashboard/support");
  return {
    success:
      "Your request has been recorded. Nothing is changed or deleted automatically. Our team will review it.",
  };
}

// ----- staff side -----

export async function updateComplaintAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const staff = await requireUserWithPermission("complaints:manage");
  const to = formData.get("decision") as ComplaintStatus;
  const complaint = await db.complaint.findUnique({ where: { id }, select: { status: true } });
  if (!complaint) return { error: "Complaint not found." };
  if (!canMoveComplaint(complaint.status as ComplaintStatus, to))
    return { error: "That status change is not allowed." };

  const note = staffNoteSchema.safeParse(formData.get("note") ?? "");
  if (complaintNeedsNote(to) && !note.success)
    return { error: "Write an outcome note of at least 10 characters." };

  const res = await db.complaint.updateMany({
    where: { id, status: complaint.status },
    data: {
      status: to,
      handledById: staff.id,
      ...(note.success ? { resolutionNote: note.data } : {}),
      ...(complaintNeedsNote(to) ? { resolvedAt: new Date() } : {}),
    },
  });
  if (res.count === 0)
    return { error: "This complaint was just updated by someone else. Refresh and try again." };
  await db.auditLog.create({
    data: {
      actorId: staff.id,
      action: `complaint.${to.toLowerCase()}`,
      entity: "Complaint",
      entityId: id,
    },
  });
  revalidatePath("/admin/compliance");
  return { success: "Updated." };
}

export async function updateDataRequestAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const staff = await requireUserWithPermission("compliance:manage");
  const to = formData.get("decision") as DataRequestStatus;
  const request = await db.dataRequest.findUnique({ where: { id }, select: { status: true } });
  if (!request) return { error: "Request not found." };
  if (!canMoveDataRequest(request.status as DataRequestStatus, to))
    return { error: "That status change is not allowed." };

  const note = staffNoteSchema.safeParse(formData.get("note") ?? "");
  if (dataRequestNeedsNote(to) && !note.success)
    return {
      error:
        "Write a response note of at least 10 characters (for a refusal, state the lawful reason).",
    };

  const res = await db.dataRequest.updateMany({
    where: { id, status: request.status },
    data: {
      status: to,
      handledById: staff.id,
      ...(note.success ? { responseNote: note.data } : {}),
      ...(dataRequestNeedsNote(to) ? { completedAt: new Date() } : {}),
    },
  });
  if (res.count === 0)
    return { error: "This request was just updated by someone else. Refresh and try again." };
  await db.auditLog.create({
    data: {
      actorId: staff.id,
      action: `data_request.${to.toLowerCase()}`,
      entity: "DataRequest",
      entityId: id,
    },
  });
  revalidatePath("/admin/compliance");
  return { success: "Updated." };
}
