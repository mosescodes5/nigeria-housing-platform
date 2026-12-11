"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { requireUserWithPermission } from "@/modules/identity/guards";
import { ROLES } from "@/modules/identity/rbac";
import { staffNoteSchema } from "@/modules/compliance/validation";
import {
  nextUserStatus,
  roleChangeBlocker,
  statusChangeBlocker,
  type AnyRole,
  type StatusAction,
  type UserStatus,
} from "./user-rules";

const ACTIONS: StatusAction[] = ["VERIFY", "SUSPEND", "REACTIVATE"];

export async function setUserStatusAction(
  targetId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("users:manage");
  const action = formData.get("decision") as StatusAction;
  if (!ACTIONS.includes(action)) return { error: "Choose an action." };

  const reason = staffNoteSchema.safeParse(formData.get("note") ?? "");
  if (action === "SUSPEND" && !reason.success)
    return { error: "Give a reason of at least 10 characters when suspending." };

  const target = await db.user.findUnique({
    where: { id: targetId },
    select: { id: true, role: true, status: true },
  });
  if (!target) return { error: "User not found." };

  const activeAdminCount = await db.user.count({
    where: { role: "ADMIN", status: { not: "SUSPENDED" } },
  });
  const blocker = statusChangeBlocker({
    actorId: admin.id,
    targetId,
    targetRole: target.role as AnyRole,
    action,
    activeAdminCount,
  });
  if (blocker) return { error: blocker };

  const next = nextUserStatus(target.status as UserStatus, action);
  if (!next) return { error: "That action does not apply to this account's current status." };

  await db.$transaction([
    db.user.update({ where: { id: targetId }, data: { status: next } }),
    // Suspension takes effect immediately: every existing session is revoked.
    ...(next === "SUSPENDED" ? [db.session.deleteMany({ where: { userId: targetId } })] : []),
    db.auditLog.create({
      data: {
        actorId: admin.id,
        action: `user.${action.toLowerCase()}`,
        entity: "User",
        entityId: targetId,
        metadata: {
          from: target.status,
          to: next,
          ...(reason.success ? { reason: reason.data } : {}),
        },
      },
    }),
  ]);
  revalidatePath(`/admin/users/${targetId}`);
  revalidatePath("/admin/users");
  return { success: `Account is now ${next.toLowerCase().replace("_", " ")}.` };
}

export async function changeUserRoleAction(
  targetId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireUserWithPermission("users:manage");
  const newRole = formData.get("role") as AnyRole;
  if (!(ROLES as readonly string[]).includes(newRole)) return { error: "Choose a role." };
  const reason = staffNoteSchema.safeParse(formData.get("note") ?? "");
  if (!reason.success) return { error: "Give a reason of at least 10 characters." };

  const target = await db.user.findUnique({
    where: { id: targetId },
    select: { id: true, role: true },
  });
  if (!target) return { error: "User not found." };

  const activeAdminCount = await db.user.count({
    where: { role: "ADMIN", status: { not: "SUSPENDED" } },
  });
  const blocker = roleChangeBlocker({
    actorId: admin.id,
    targetId,
    targetRole: target.role as AnyRole,
    newRole,
    activeAdminCount,
  });
  if (blocker) return { error: blocker };

  await db.$transaction([
    db.user.update({ where: { id: targetId }, data: { role: newRole } }),
    db.auditLog.create({
      data: {
        actorId: admin.id,
        action: "user.role_changed",
        entity: "User",
        entityId: targetId,
        metadata: { from: target.role, to: newRole, reason: reason.data },
      },
    }),
  ]);
  revalidatePath(`/admin/users/${targetId}`);
  revalidatePath("/admin/users");
  return { success: `Role changed to ${newRole.toLowerCase()}.` };
}
