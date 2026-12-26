import "server-only";
import { z } from "zod";

/** Settings only the Next.js server sees. Validated on first use; a bad value stops the server. */
const serverSchema = z.object({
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
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cached ??= serverSchema.parse({
    API_BASE_URL: process.env.API_BASE_URL,
    SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
    CSP_CONNECT_ORIGINS: process.env.CSP_CONNECT_ORIGINS,
  });
  return cached;
}
