import { describe, expect, it } from "vitest";
import { CvError, isCvError, isCvErrorCode } from "./index.ts";

describe("CvError", () => {
  it("carries its code and the original cause", () => {
    const cause = new Error("original");
    const error = new CvError("CLAIM_WITHOUT_SOURCE", { cause });
    expect(isCvError(error, "CLAIM_WITHOUT_SOURCE")).toBe(true);
    expect(error.cause).toBe(cause);
  });

  it("does not mistake a programming error for an expected failure", () => {
    expect(isCvError(new TypeError("bug"))).toBe(false);
  });

  it("recognises only its own codes", () => {
    expect(isCvErrorCode("CODE_WRONG")).toBe(true);
    expect(isCvErrorCode("toString")).toBe(false);
  });
});
