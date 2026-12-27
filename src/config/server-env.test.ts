// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetServerEnv, serverEnv } from "./server-env";

describe("serverEnv shared refresh store", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetServerEnv();
  });

  it("is optional off Vercel", () => {
    resetServerEnv();
    expect(serverEnv().UPSTASH_REDIS_REST_URL).toBeUndefined();
  });

  it("is required on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    resetServerEnv();
    expect(() => serverEnv()).toThrow(/required on Vercel/);
  });

  it("needs both the URL and the token", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    resetServerEnv();
    expect(() => serverEnv()).toThrow(/or neither/);
  });

  it("refuses plain http", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "http://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    resetServerEnv();
    expect(() => serverEnv()).toThrow(/https/);
  });

  it("accepts both on Vercel and trims a trailing slash", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test/");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    resetServerEnv();
    expect(serverEnv().UPSTASH_REDIS_REST_URL).toBe("https://redis.test");
  });
});
