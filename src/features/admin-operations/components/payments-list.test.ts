import { describe, expect, it } from "vitest";
import { disputed, refunding, remaining } from "./payments-list";

const payment = (available: string, refundingAmount = "0.00", held = "0.00") =>
  ({
    funds: {
      returned: "0.00",
      refunding: refundingAmount,
      disputed: held,
      available,
    },
  }) as const;

describe("a payment's funds, as the API works them out", () => {
  it("reads what is left, in flight and held", () => {
    const p = payment("449.70", "200.20", "100.10");
    expect(remaining(p)).toBe(449.7);
    expect(refunding(p)).toBe(200.2);
    expect(disputed(p)).toBe(100.1);
  });
  it("is zero when nothing is left", () =>
    expect(remaining(payment("0.00"))).toBe(0));
});
