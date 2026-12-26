import { z } from "zod";

export const medicationSchema = z.object({
  name: z.string().trim().min(1, "Enter the medicine.").max(200),
  dosage: z.string().trim().min(1, "Enter the dose.").max(100),
  frequency: z.string().trim().min(1, "Say how often.").max(200),
  durationDays: z.coerce
    .number({ error: "Enter the number of days." })
    .int("Whole days only.")
    .min(1, "At least 1 day.")
    .max(365, "At most 365 days."),
  instructions: z.string().trim().max(1000),
});

export const prescriptionSchema = z.object({
  diagnosis: z.string().trim().min(2, "Enter the diagnosis.").max(2000),
  medications: z
    .array(medicationSchema)
    .min(1, "Add at least one medicine.")
    .max(30),
  advice: z.string().trim().max(2000),
  reason: z.string().trim().max(1000),
});

export type PrescriptionValues = z.input<typeof prescriptionSchema>;
export type PrescriptionOutput = z.output<typeof prescriptionSchema>;

export const emptyMedication = {
  name: "",
  dosage: "",
  frequency: "",
  durationDays: 5,
  instructions: "",
};
