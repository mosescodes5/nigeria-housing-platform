"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { requireUser } from "@/modules/identity/guards";
import { getPendingConsents } from "./service";

export async function acceptPendingConsentsAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const pending = await getPendingConsents(user.id);
  if (pending.length === 0) redirect("/dashboard");

  // Every required document needs its own explicit, unticked-by-default confirmation.
  const missing = pending.filter((p) => formData.get(`accept_${p.kind}`) !== "on");
  if (missing.length > 0)
    return { error: `Please confirm: ${missing.map((m) => m.label).join(", ")}.` };

  await db.$transaction([
    db.consentRecord.createMany({
      data: pending.map((p) => ({ userId: user.id, versionId: p.versionId, kind: p.kind })),
    }),
    db.auditLog.create({
      data: {
        actorId: user.id,
        action: "consent.re_accepted",
        entity: "User",
        entityId: user.id,
        metadata: { versions: pending.map((p) => `${p.slug}:v${p.version}`) },
      },
    }),
  ]);
  redirect("/dashboard");
}

async function latestMarketing() {
  return db.legalDocumentVersion.findFirst({
    where: { status: "PUBLISHED", document: { slug: "marketing-consent-notice" } },
    orderBy: { version: "desc" },
  });
}

/** Marketing is a separate, optional choice and is never pre-selected. */
export async function grantMarketingAction(
  _prev: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const version = await latestMarketing();
  if (!version) return { error: "Marketing preferences are not available yet." };
  const active = await db.consentRecord.findFirst({
    where: { userId: user.id, kind: "MARKETING", withdrawnAt: null },
  });
  if (active) return { success: "You are already opted in." };
  await db.consentRecord.create({
    data: { userId: user.id, versionId: version.id, kind: "MARKETING" },
  });
  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "consent.marketing_granted",
      entity: "User",
      entityId: user.id,
    },
  });
  revalidatePath("/dashboard/consent");
  return { success: "You are opted in to marketing messages. You can withdraw at any time." };
}

export async function withdrawMarketingAction(
  _prev: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const res = await db.consentRecord.updateMany({
    where: { userId: user.id, kind: "MARKETING", withdrawnAt: null },
    data: { withdrawnAt: new Date() },
  });
  if (res.count > 0)
    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: "consent.marketing_withdrawn",
        entity: "User",
        entityId: user.id,
      },
    });
  revalidatePath("/dashboard/consent");
  return { success: "You have opted out of marketing messages." };
}
