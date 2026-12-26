import { z } from "zod";

/** Mirrors the backend rules in doctors.schemas.ts. */
export const practiceSchema = z.object({
  licenseNumber: z
    .string()
    .trim()
    .min(3, "Enter your licence number (at least 3 characters).")
    .max(100),
  specialties: z
    .array(z.string().trim().min(2).max(100))
    .min(1, "Add at least one specialty.")
    .max(20, "Add at most 20 specialties."),
  experienceYears: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Enter whole years, from 0 to 70.")
    .refine((v) => Number(v) <= 70, "Enter whole years, from 0 to 70."),
  consultationFee: z
    .string()
    .trim()
    .regex(
      /^\d{1,8}(\.\d{1,2})?$/,
      "Enter an amount in rupees, with at most 2 decimals.",
    )
    .refine((v) => Number(v) > 0, "The fee must be more than zero."),
  bio: z.string().trim().max(2000, "Keep it under 2000 characters."),
});

export type PracticeValues = z.infer<typeof practiceSchema>;

const currentYear = new Date().getFullYear();

/** Mirrors verification.schemas.ts: the council and year a doctor fills in. */
export const registrationSchema = z.object({
  registrationCouncil: z.union([
    z.literal(""),
    z.string().trim().min(2, "Enter the council's name.").max(200),
  ]),
  registrationYear: z.union([
    z.literal(""),
    z
      .string()
      .regex(/^\d{4}$/, "Enter a four-digit year.")
      .refine(
        (v) => Number(v) >= 1950 && Number(v) <= currentYear,
        `Enter a year from 1950 to ${currentYear}.`,
      ),
  ]),
});

export type RegistrationValues = z.infer<typeof registrationSchema>;
