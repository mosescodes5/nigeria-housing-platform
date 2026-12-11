import { describe, expect, it } from "vitest";
import { pendingConsents } from "./pending";

const latest = new Map([
  ["terms-and-conditions", { id: "t2", version: 2, title: "Terms" }],
  ["privacy-policy", { id: "p1", version: 1, title: "Privacy" }],
]);

describe("pendingConsents", () => {
  it("is empty when the latest versions are accepted", () => {
    expect(pendingConsents(latest, new Set(["t2", "p1"]))).toEqual([]);
  });
  it("asks again when a newer version is published", () => {
    expect(pendingConsents(latest, new Set(["t1", "p1"])).map((x) => [x.kind, x.version])).toEqual([
      ["TERMS", 2],
    ]);
  });
  it("asks for everything for a person with no records", () => {
    expect(pendingConsents(latest, new Set())).toHaveLength(2);
  });
  it("does not demand documents that are not published", () => {
    expect(pendingConsents(new Map(), new Set())).toEqual([]);
  });
});
