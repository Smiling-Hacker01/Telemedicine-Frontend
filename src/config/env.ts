import { z } from "zod";

/**
 * Settings the browser may see. Each is read by its full name so Next.js can
 * inline it at build time.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_WS_BASE_URL: z
    .string()
    .regex(/^wss?:\/\/\S+$/, "must be a ws:// or wss:// URL"),
  NEXT_PUBLIC_SMS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_WS_BASE_URL: process.env.NEXT_PUBLIC_WS_BASE_URL,
  NEXT_PUBLIC_SMS_ENABLED: process.env.NEXT_PUBLIC_SMS_ENABLED,
});

export type PublicEnv = z.infer<typeof publicSchema>;
