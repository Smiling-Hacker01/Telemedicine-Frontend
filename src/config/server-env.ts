import "server-only";
import { z } from "zod";

const optional = (v: string | undefined) => (v?.trim() ? v.trim() : undefined);

/** Settings only the Next.js server sees. Validated on first use; a bad value stops the server. */
const serverSchema = z
  .object({
    API_BASE_URL: z.url().transform((u) => u.replace(/\/+$/, "")),
    SESSION_COOKIE_SECURE: z
      .enum(["true", "false"])
      .default("true")
      .transform((v) => v === "true"),
    CSP_CONNECT_ORIGINS: z
      .string()
      .default("")
      .transform((v) => v.split(/\s+/).filter(Boolean))
      .pipe(
        z.array(
          z
            .string()
            .regex(
              /^(https?|wss?):\/\/[^\s'";]+$/,
              "must be an http(s) or ws(s) origin",
            ),
        ),
      ),
    // Shared store for refresh rotation across instances (lib/session/refresh.ts).
    UPSTASH_REDIS_REST_URL: z
      .url()
      .refine((u) => u.startsWith("https://"), "must be an https:// URL")
      .transform((u) => u.replace(/\/+$/, ""))
      .optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
    /** "1" on Vercel's builds and functions. */
    VERCEL: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    const hasUrl = env.UPSTASH_REDIS_REST_URL !== undefined;
    const hasToken = env.UPSTASH_REDIS_REST_TOKEN !== undefined;
    if (hasUrl !== hasToken)
      ctx.addIssue({
        code: "custom",
        path: [hasUrl ? "UPSTASH_REDIS_REST_TOKEN" : "UPSTASH_REDIS_REST_URL"],
        message:
          "set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or neither",
      });
    // Vercel runs many instances: without a shared store two of them can send
    // the same refresh token, and the backend then ends the session.
    if (env.VERCEL === "1" && !hasUrl && !hasToken)
      ctx.addIssue({
        code: "custom",
        path: ["UPSTASH_REDIS_REST_URL"],
        message:
          "required on Vercel: its instances share refresh-token rotation through it",
      });
  });

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cached ??= serverSchema.parse({
    API_BASE_URL: process.env.API_BASE_URL,
    SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
    CSP_CONNECT_ORIGINS: process.env.CSP_CONNECT_ORIGINS,
    UPSTASH_REDIS_REST_URL: optional(process.env.UPSTASH_REDIS_REST_URL),
    UPSTASH_REDIS_REST_TOKEN: optional(process.env.UPSTASH_REDIS_REST_TOKEN),
    VERCEL: process.env.VERCEL,
  });
  return cached;
}

/** For tests: read the environment again on the next call. */
export function resetServerEnv(): void {
  cached = undefined;
}
