import { describe, expect, it, vi } from "vitest";
import { apiErrorFromBody } from "@/lib/api";
import { applyApiErrors, retryHint } from "./forms";

type Form = { email: string; medications: { name: string }[] };

describe("applyApiErrors", () => {
  it("puts each field error under its field and focuses the first", () => {
    const setError = vi.fn();
    const error = apiErrorFromBody(422, {
      detail: "Check the form.",
      errors: [
        { path: "email", message: "Taken" },
        { path: "medications.0.name", message: "Required" },
      ],
    });
    expect(
      applyApiErrors<Form>(error, setError, ["email", "medications"]),
    ).toBeNull();
    expect(setError).toHaveBeenNthCalledWith(
      1,
      "email",
      { type: "server", message: "Taken" },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenNthCalledWith(
      2,
      "medications",
      { type: "server", message: "Required" },
      { shouldFocus: false },
    );
  });

  it("returns the overall message when an error has no matching field", () => {
    const setError = vi.fn();
    const error = apiErrorFromBody(422, {
      detail: "Check the form.",
      errors: [{ path: "phone", message: "Bad" }],
    });
    expect(applyApiErrors<Form>(error, setError, ["email"])).toBe(
      "Check the form.",
    );
    expect(setError).not.toHaveBeenCalled();
  });

  it("returns a message for errors without field details", () => {
    expect(
      applyApiErrors<Form>(
        apiErrorFromBody(409, { detail: "Already booked." }),
        vi.fn(),
        ["email"],
      ),
    ).toBe("Already booked.");
    expect(applyApiErrors<Form>(new Error("boom"), vi.fn(), ["email"])).toMatch(
      /Something went wrong/,
    );
  });
});

describe("retryHint", () => {
  it("speaks only for rate limits", () => {
    expect(
      retryHint(
        apiErrorFromBody(429, {}, new Headers({ "retry-after": "40" })),
      ),
    ).toBe("Please try again in 40 seconds.");
    expect(retryHint(apiErrorFromBody(429, {}))).toBe(
      "Please wait a moment and try again.",
    );
    expect(retryHint(apiErrorFromBody(500, {}))).toBeNull();
  });
});
