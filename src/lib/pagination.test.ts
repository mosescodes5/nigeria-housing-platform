import { describe, expect, it } from "vitest";
import { parsePage } from "./pagination";

describe("parsePage", () => {
  it("defaults and clamps bad input", () => {
    expect(parsePage(undefined, 25)).toEqual({ page: 1, skip: 0, take: 25 });
    expect(parsePage("abc", 25).page).toBe(1);
    expect(parsePage("-3", 25).page).toBe(1);
    expect(parsePage("99999999", 25).page).toBe(1);
  });
  it("computes offsets", () => {
    expect(parsePage("3", 25)).toEqual({ page: 3, skip: 50, take: 25 });
    expect(parsePage(["2"], 10).skip).toBe(10);
  });
});
