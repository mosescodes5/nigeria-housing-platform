export type UserStatus = "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED";
export type StatusAction = "VERIFY" | "SUSPEND" | "REACTIVATE";
export type AnyRole = "TENANT" | "BUYER" | "LANDLORD" | "AGENT" | "ADMIN" | "SUPPORT";

export function nextUserStatus(current: UserStatus, action: StatusAction): UserStatus | null {
  switch (action) {
    case "VERIFY":
      return current === "PENDING_VERIFICATION" ? "ACTIVE" : null;
    case "SUSPEND":
      return current !== "SUSPENDED" ? "SUSPENDED" : null;
    case "REACTIVATE":
      return current === "SUSPENDED" ? "ACTIVE" : null;
  }
}

/** Safeguards for account-status changes. Returns a message when the change must be refused. */
export function statusChangeBlocker(i: {
  actorId: string;
  targetId: string;
  targetRole: AnyRole;
  action: StatusAction;
  activeAdminCount: number;
}): string | null {
  if (i.actorId === i.targetId) return "You cannot change your own account status.";
  if (i.action === "SUSPEND" && i.targetRole === "ADMIN" && i.activeAdminCount <= 1) {
    return "Cannot suspend the last active administrator.";
  }
  return null;
}

export function roleChangeBlocker(i: {
  actorId: string;
  targetId: string;
  targetRole: AnyRole;
  newRole: AnyRole;
  activeAdminCount: number;
}): string | null {
  if (i.actorId === i.targetId) return "You cannot change your own role.";
  if (i.targetRole === i.newRole) return "The user already has that role.";
  if (i.targetRole === "ADMIN" && i.newRole !== "ADMIN" && i.activeAdminCount <= 1) {
    return "Cannot remove the last active administrator.";
  }
  return null;
}
