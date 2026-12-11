import { describe, expect, it } from "vitest";
import { toJsonSafe } from "./export";

describe("toJsonSafe", () => {
  it("renders bigint amounts as strings and keeps other values", () => {
    const parsed = JSON.parse(
      toJsonSafe({ amountKobo: 5_000_000n, name: "Ada", nested: [{ n: 1n }] }),
    );
    expect(parsed).toEqual({ amountKobo: "5000000", name: "Ada", nested: [{ n: "1" }] });
  });
});
