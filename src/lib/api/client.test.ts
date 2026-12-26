import { describe, expect, it } from "vitest";
import { withoutTrailingSlash } from "./client";

describe("withoutTrailingSlash", () => {
  it("drops a trailing slash and keeps the query, method and headers", async () => {
    const out = await withoutTrailingSlash(
      new Request(
        "http://localhost:3001/api/backend/api/v1/availability/?doctorId=d1&limit=500",
        {
          method: "POST",
          headers: { "idempotency-key": "k1" },
          body: "{}",
        },
      ),
    );
    expect(out.url).toBe(
      "http://localhost:3001/api/backend/api/v1/availability?doctorId=d1&limit=500",
    );
    expect(out.method).toBe("POST");
    expect(out.headers.get("idempotency-key")).toBe("k1");
    expect(await out.text()).toBe("{}");
  });

  it("leaves other URLs alone", async () => {
    const req = new Request(
      "http://localhost:3001/api/backend/api/v1/doctors?page=2",
    );
    expect(await withoutTrailingSlash(req)).toBe(req);
  });
});
