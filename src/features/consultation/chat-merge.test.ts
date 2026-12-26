import { describe, expect, it } from "vitest";
import type { Schema } from "@/lib/api";
import { mergeMessages } from "./chat-merge";

const msg = (seq: number, body = `m${seq}`) =>
  ({ seq, body }) as unknown as Schema<"ChatMessage">;

describe("mergeMessages", () => {
  it("keeps sequence order and drops duplicates, the newer copy winning", () => {
    const merged = mergeMessages(
      [msg(1), msg(3)],
      [msg(2), msg(3, "edited"), msg(4)],
    );
    expect(merged.map((m) => m.seq)).toEqual([1, 2, 3, 4]);
    expect((merged[2] as unknown as { body: string }).body).toBe("edited");
  });
  it("handles empty lists", () => {
    expect(mergeMessages([], [])).toEqual([]);
    expect(mergeMessages([msg(1)], []).map((m) => m.seq)).toEqual([1]);
  });
});
