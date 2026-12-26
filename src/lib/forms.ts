import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { errorMessage, isApiError } from "@/lib/api";

/**
 * Puts the backend's field errors under the matching fields and returns a
 * message for the form as a whole (or null when every error found a field).
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!isApiError(error) || error.fieldErrors.length === 0)
    return errorMessage(error);
  let unmatched = false;
  let first = true;
  for (const fe of error.fieldErrors) {
    const field = fields.find(
      (f) => fe.path === f || fe.path.startsWith(`${f}.`),
    );
    if (field) {
      setError(
        field,
        { type: "server", message: fe.message },
        { shouldFocus: first },
      );
      first = false;
    } else {
      unmatched = true;
    }
  }
  return unmatched ? error.detail : null;
}

/** "Try again in 40 seconds" for rate-limited answers. */
export function retryHint(error: unknown): string | null {
  if (!isApiError(error) || error.status !== 429) return null;
  return error.retryAfterSeconds
    ? `Please try again in ${error.retryAfterSeconds} seconds.`
    : "Please wait a moment and try again.";
}
