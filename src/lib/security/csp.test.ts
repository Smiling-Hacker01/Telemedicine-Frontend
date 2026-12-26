// @vitest-environment node
// Server code: tested without the browser environment.
import { describe, expect, it } from "vitest";
import { buildCsp } from "./csp";

const parse = (csp: string) =>
  Object.fromEntries(
    csp.split("; ").map((d) => {
      const [name, ...values] = d.split(" ");
      return [name, values];
    }),
  ) as Record<string, string[]>;

describe("buildCsp", () => {
  const base = {
    nonce: "abc123",
    wsBaseUrl: "wss://api.example.com/ws",
    connectOrigins: ["https://files.example.com"],
    httpsOnly: true,
  };

  it("locks scripts to the nonce in production, with no eval", () => {
    const csp = parse(buildCsp({ ...base, dev: false }));
    expect(csp["script-src"]).toContain("'nonce-abc123'");
    expect(csp["script-src"]).toContain("'strict-dynamic'");
    expect(csp["script-src"]).not.toContain("'unsafe-eval'");
    expect(csp["script-src"]).not.toContain("'unsafe-inline'");
    expect(csp["upgrade-insecure-requests"]).toEqual([]);
  });

  it("forbids framing, plugins and foreign form posts", () => {
    const csp = parse(buildCsp({ ...base, dev: false }));
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
  });

  it("connects only to the socket origin and the configured origins", () => {
    const csp = parse(buildCsp({ ...base, dev: false }));
    expect(csp["connect-src"]).toContain("wss://api.example.com");
    expect(csp["connect-src"]).toContain("https://files.example.com");
    expect(csp["connect-src"]).not.toContain("ws:");
  });

  it("relaxes only what the dev server needs", () => {
    const csp = parse(buildCsp({ ...base, dev: true, httpsOnly: false }));
    expect(csp["script-src"]).toContain("'unsafe-eval'");
    expect(csp["connect-src"]).toContain("ws:");
    expect(csp["upgrade-insecure-requests"]).toBeUndefined();
  });

  it("lists each source once", () => {
    const csp = parse(
      buildCsp({
        ...base,
        connectOrigins: ["https://api.razorpay.com"],
        dev: false,
      }),
    );
    const sources = csp["connect-src"] ?? [];
    expect(new Set(sources).size).toBe(sources.length);
  });

  it("asks for https upgrades only when the app is served over https", () => {
    expect(
      parse(buildCsp({ ...base, dev: false, httpsOnly: false }))[
        "upgrade-insecure-requests"
      ],
    ).toBeUndefined();
    expect(
      parse(buildCsp({ ...base, dev: false, httpsOnly: true }))[
        "upgrade-insecure-requests"
      ],
    ).toEqual([]);
  });
});
