import { describe, expect, it } from "vitest";
import { findDiscrepancies } from "./reconcile";

describe("findDiscrepancies", () => {
  it("returns nothing when ledger and contributions agree", () => {
    expect(findDiscrepancies(new Map([["u1", 500n]]), new Map([["u1", 500n]]))).toEqual([]);
    expect(findDiscrepancies(new Map(), new Map())).toEqual([]);
  });
  it("flags differences in either direction, including one-sided records", () => {
    const d = findDiscrepancies(
      new Map([
        ["u1", 500n],
        ["u2", 100n],
      ]),
      new Map([
        ["u1", 400n],
        ["u3", 50n],
      ]),
    );
    expect(d.map((x) => [x.userId, x.diffKobo])).toEqual([
      ["u1", 100n],
      ["u2", 100n],
      ["u3", -50n],
    ]);
  });
});
