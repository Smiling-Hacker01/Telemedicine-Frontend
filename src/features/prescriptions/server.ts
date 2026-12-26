import "server-only";
import { isApiError, unwrapData, type Schema } from "@/lib/api";
import { publicServerApi } from "@/lib/session/server";

/** Public check of a prescription's signature (the QR code on the PDF points at the same API). */
export async function verifyPrescription(
  id: string,
  digest: string,
): Promise<Schema<"PrescriptionVerification"> | null> {
  try {
    return (
      await unwrapData(
        publicServerApi().GET(
          "/api/v1/prescriptions/verify/{id}/{signatureDigest}",
          { params: { path: { id, signatureDigest: digest } } },
        ),
      )
    ).verification;
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 400))
      return null;
    throw error;
  }
}
