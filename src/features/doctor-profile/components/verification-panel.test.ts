import { describe, expect, it } from "vitest";
import type { VerificationRequest } from "../api";
import { missingForSubmission } from "./verification-panel";

const ready = { status: "READY" };
const request = (over: Record<string, unknown> = {}) =>
  ({
    registrationCouncil: "Maharashtra Council of Indian Medicine",
    registrationYear: 2015,
    licenseFile: ready,
    degreeFile: ready,
    governmentIdFile: ready,
    ...over,
  }) as unknown as VerificationRequest;

describe("missingForSubmission", () => {
  it("is empty when everything is in place", () =>
    expect(missingForSubmission(request())).toEqual([]));

  it("lists every missing part in order", () => {
    expect(
      missingForSubmission(
        request({
          registrationCouncil: null,
          registrationYear: null,
          licenseFile: null,
          degreeFile: null,
          governmentIdFile: null,
        }),
      ),
    ).toEqual([
      "the registration council",
      "the registration year",
      "medical registration certificate",
      "degree certificate",
      "government photo id",
    ]);
  });

  it("treats a file still being scanned as missing", () => {
    expect(
      missingForSubmission(request({ degreeFile: { status: "PENDING" } })),
    ).toEqual(["degree certificate"]);
  });
});
