import { z } from "zod";

/** The same rules the backend applies (shared/validation/schemas.ts), so errors show before sending. */
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .email("Enter a valid email address.")
  .max(255);

export const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 8, label: "At least 8 characters" },
  { test: (p: string) => /[A-Z]/.test(p), label: "An uppercase letter" },
  { test: (p: string) => /[a-z]/.test(p), label: "A lowercase letter" },
  { test: (p: string) => /[0-9]/.test(p), label: "A number" },
  {
    test: (p: string) => /[^A-Za-z0-9]/.test(p),
    label: "A symbol, such as ! or #",
  },
] as const;

export const newPasswordField = z
  .string()
  .refine(
    (p) => PASSWORD_RULES.every((r) => r.test(p)),
    "Use a password that meets every rule below.",
  )
  .refine(
    (p) => new TextEncoder().encode(p).length <= 72,
    "This password is too long.",
  );

export const phoneField = z
  .string()
  .trim()
  .regex(
    /^\+[1-9]\d{6,14}$/,
    "Use the international format, for example +919876543210.",
  );

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password.").max(1024),
});

export const signUpSchema = z.object({
  role: z.enum(["PATIENT", "DOCTOR"]),
  firstName: z.string().trim().min(1, "Enter your first name.").max(100),
  lastName: z.string().trim().min(1, "Enter your last name.").max(100),
  email: emailField,
  phone: z.union([z.literal(""), phoneField]),
  password: newPasswordField,
});

export const totpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
});

export const recoverySchema = z.object({
  code: z.string().trim().min(6, "Enter one of your recovery codes.").max(32),
});

export const forgotSchema = z.object({ email: emailField });

export const resetSchema = z
  .object({ password: newPasswordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "The passwords don't match.",
  });

/** Email links carry a 43-character token. */
export const linkTokenPattern = /^[A-Za-z0-9_-]{43}$/;

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
