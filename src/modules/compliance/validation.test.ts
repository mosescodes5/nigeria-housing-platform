import { describe, expect, it } from "vitest";
import { complaintSchema, dataRequestSchema, staffNoteSchema } from "./validation";

describe("compliance validation", () => {
  it("validates complaints", () => {
    expect(
      complaintSchema.safeParse({
        subject: "Listing was misleading",
        message: "The photos did not match the flat I visited.",
      }).success,
    ).toBe(true);
    expect(complaintSchema.safeParse({ subject: "x", message: "short" }).success).toBe(false);
  });
  it("validates data requests", () => {
    expect(
      dataRequestSchema.safeParse({ type: "ACCESS", details: "Please send me a copy of my data." })
        .success,
    ).toBe(true);
    expect(
      dataRequestSchema.safeParse({ type: "SELL", details: "Please send me a copy of my data." })
        .success,
    ).toBe(false);
  });
  it("requires meaningful staff notes", () => {
    expect(staffNoteSchema.safeParse("ok").success).toBe(false);
    expect(staffNoteSchema.safeParse("Explained the outcome to the customer.").success).toBe(true);
  });
});
