import { describe, expect, it } from "vitest";
import {
  canMoveComplaint,
  canMoveDataRequest,
  complaintNeedsNote,
  dataRequestNeedsNote,
} from "./rules";

describe("complaint workflow", () => {
  it("moves forward only", () => {
    expect(canMoveComplaint("OPEN", "IN_REVIEW")).toBe(true);
    expect(canMoveComplaint("IN_REVIEW", "RESOLVED")).toBe(true);
    expect(canMoveComplaint("RESOLVED", "OPEN")).toBe(false);
    expect(canMoveComplaint("CLOSED", "IN_REVIEW")).toBe(false);
  });
  it("requires a note when finishing", () => {
    expect(complaintNeedsNote("RESOLVED")).toBe(true);
    expect(complaintNeedsNote("IN_REVIEW")).toBe(false);
  });
});

describe("data request workflow", () => {
  it("moves forward only and explains outcomes", () => {
    expect(canMoveDataRequest("RECEIVED", "IN_PROGRESS")).toBe(true);
    expect(canMoveDataRequest("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(dataRequestNeedsNote("REJECTED")).toBe(true);
    expect(dataRequestNeedsNote("IN_PROGRESS")).toBe(false);
  });
});
