import { describe, expect, it } from "vitest";
import { refunding, remaining } from "./payments-list";

const refund = (amount: string, status: string) =>
  ({ amount, status }) as never;
const payment = (
  amount: string,
  refundedAmount: string,
  refunds: never[] = [],
) => ({ amount, refundedAmount, refunds });

describe("remaining", () => {
  it("is the whole amount when nothing went back", () =>
    expect(remaining(payment("750.00", "0.00"))).toBe(750));
  it("subtracts settled and in-flight refunds, paise-exact", () => {
    const p = payment("750.00", "100.10", [
      refund("200.20", "PENDING"),
      refund("100.10", "PROCESSED"),
      refund("50.00", "FAILED"),
    ]);
    expect(refunding(p)).toBe(200.2);
    expect(remaining(p)).toBe(449.7);
  });
  it("avoids floating-point drift", () =>
    expect(remaining(payment("0.30", "0.10"))).toBe(0.2));
  it("never goes below zero", () =>
    expect(
      remaining(payment("100.00", "80.00", [refund("50.00", "PENDING")])),
    ).toBe(0));
});
