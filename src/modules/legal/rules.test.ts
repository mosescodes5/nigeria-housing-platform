import { describe, expect, it } from "vitest";
import {
  approvalBlocker,
  canEditLegalContent,
  canMoveLegal,
  publishBlocker,
  submitBlocker,
} from "./rules";

describe("legal workflow", () => {
  it("only moves along the approved path", () => {
    expect(canMoveLegal("DRAFT", "UNDER_LEGAL_REVIEW")).toBe(true);
    expect(canMoveLegal("UNDER_LEGAL_REVIEW", "APPROVED")).toBe(true);
    expect(canMoveLegal("APPROVED", "PUBLISHED")).toBe(true);
    // The critical rule: nothing reaches PUBLISHED without passing through approval.
    expect(canMoveLegal("DRAFT", "PUBLISHED")).toBe(false);
    expect(canMoveLegal("UNDER_LEGAL_REVIEW", "PUBLISHED")).toBe(false);
    expect(canMoveLegal("ARCHIVED", "PUBLISHED")).toBe(false);
  });
  it("freezes text once it leaves draft", () => {
    expect(canEditLegalContent("DRAFT")).toBe(true);
    for (const s of ["UNDER_LEGAL_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"] as const)
      expect(canEditLegalContent(s)).toBe(false);
  });
});

describe("submitBlocker", () => {
  it("rejects short text and sandbox placeholders", () => {
    expect(submitBlocker("too short")).toMatch(/at least/);
    expect(submitBlocker("SANDBOX PLACEHOLDER. ".repeat(10))).toMatch(/Placeholder/);
    expect(submitBlocker("A".repeat(150))).toBeNull();
  });
});

describe("approvalBlocker (maker-checker)", () => {
  const ok = {
    authorId: "a1",
    approverId: "a2",
    reviewerName: "Adaeze Okoro, Esq.",
    reviewReference: "Opinion 2027-01",
  };
  it("accepts a different approver with named reviewer and reference", () => {
    expect(approvalBlocker(ok)).toBeNull();
  });
  it("refuses self-approval, missing reviewer and missing reference", () => {
    expect(approvalBlocker({ ...ok, approverId: "a1" })).toMatch(/cannot record/);
    expect(approvalBlocker({ ...ok, reviewerName: " " })).toMatch(/reviewer/);
    expect(approvalBlocker({ ...ok, reviewReference: "" })).toMatch(/reference/);
  });
});

describe("publishBlocker", () => {
  const d = new Date("2027-01-01");
  it("requires approval status, recorded approval and a date", () => {
    expect(publishBlocker({ status: "APPROVED", hasApproval: true, effectiveDate: d })).toBeNull();
    expect(publishBlocker({ status: "DRAFT", hasApproval: true, effectiveDate: d })).toMatch(
      /approved/,
    );
    expect(publishBlocker({ status: "APPROVED", hasApproval: false, effectiveDate: d })).toMatch(
      /no recorded approval/,
    );
    expect(publishBlocker({ status: "APPROVED", hasApproval: true, effectiveDate: null })).toMatch(
      /effective date/,
    );
  });
});
