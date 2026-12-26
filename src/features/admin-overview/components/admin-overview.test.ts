import { describe, expect, it } from "vitest";
import { percent } from "./admin-overview";

describe("percent (the API's completion rate)", () => {
  it.each([
    ["50.00", "50%"],
    ["0.00", "0%"],
    ["100.00", "100%"],
    ["6.25", "6.3%"],
    ["n/a", "—"],
    ["", "—"],
    // The display string the API sent before; the contract is a plain number now.
    ["50.00%", "—"],
  ])("%j shows as %j", (input, out) => expect(percent(input)).toBe(out));
});
