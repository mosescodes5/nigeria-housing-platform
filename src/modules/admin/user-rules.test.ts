import { describe, expect, it } from "vitest";
import { nextUserStatus, roleChangeBlocker, statusChangeBlocker } from "./user-rules";

describe("nextUserStatus", () => {
  it("allows only sensible transitions", () => {
    expect(nextUserStatus("PENDING_VERIFICATION", "VERIFY")).toBe("ACTIVE");
    expect(nextUserStatus("ACTIVE", "VERIFY")).toBeNull();
    expect(nextUserStatus("ACTIVE", "SUSPEND")).toBe("SUSPENDED");
    expect(nextUserStatus("SUSPENDED", "SUSPEND")).toBeNull();
    expect(nextUserStatus("SUSPENDED", "REACTIVATE")).toBe("ACTIVE");
    expect(nextUserStatus("ACTIVE", "REACTIVATE")).toBeNull();
  });
});

describe("safeguards", () => {
  const base = { actorId: "a", targetId: "b", targetRole: "TENANT" as const, activeAdminCount: 2 };
  it("blocks self-service changes", () => {
    expect(statusChangeBlocker({ ...base, targetId: "a", action: "SUSPEND" })).toMatch(/own/);
    expect(roleChangeBlocker({ ...base, targetId: "a", newRole: "ADMIN" })).toMatch(/own/);
  });
  it("protects the last administrator", () => {
    const lastAdmin = { ...base, targetRole: "ADMIN" as const, activeAdminCount: 1 };
    expect(statusChangeBlocker({ ...lastAdmin, action: "SUSPEND" })).toMatch(/last/);
    expect(roleChangeBlocker({ ...lastAdmin, newRole: "SUPPORT" })).toMatch(/last/);
    expect(statusChangeBlocker({ ...base, targetRole: "ADMIN", action: "SUSPEND" })).toBeNull();
  });
  it("refuses no-op role changes and allows valid ones", () => {
    expect(roleChangeBlocker({ ...base, newRole: "TENANT" })).toMatch(/already/);
    expect(roleChangeBlocker({ ...base, newRole: "SUPPORT" })).toBeNull();
  });
});
