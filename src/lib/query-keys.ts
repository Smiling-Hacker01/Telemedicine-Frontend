/**
 * Root query keys shared across features, so a mutation in one feature can
 * refresh lists owned by another without importing its internals.
 */
export const rootKeys = {
  consultations: ["consultations"] as const,
  payments: ["payments"] as const,
  prescriptions: ["prescriptions"] as const,
  reviews: ["reviews"] as const,
  availability: ["availability"] as const,
  doctorProfile: ["doctor-profile"] as const,
};
