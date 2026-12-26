import "server-only";
import {
  listOf,
  unwrapData,
  isApiError,
  type Paged,
  type Schema,
} from "@/lib/api";
import { DEFAULT_TIME_ZONE } from "@/lib/format";
import { publicServerApi } from "@/lib/session/server";
import type { SearchFilters } from "./schemas";

/** Server-side reads for the public pages (rendered on the server, indexable). */

export function searchDoctors(
  f: SearchFilters,
): Promise<Paged<Schema<"DoctorSearchCard">>> {
  return listOf(
    publicServerApi().GET("/api/v1/search/doctors", {
      params: {
        query: {
          query: f.query,
          specialty: f.specialty,
          maxFee: f.maxFee,
          minRating: f.minRating,
          minExperience: f.minExperience,
          availableDate: f.availableDate,
          sortBy: f.sortBy ?? "rating_desc",
          page: f.page ?? 1,
          limit: 12,
          tz: DEFAULT_TIME_ZONE,
        },
      },
    }),
  );
}

export async function getSpecialties(): Promise<Schema<"Specialty">[]> {
  try {
    return (await unwrapData(publicServerApi().GET("/api/v1/specialties/")))
      .specialties;
  } catch {
    // The list only feeds a filter; the page still works without it.
    return [];
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getDoctor(
  id: string,
): Promise<Schema<"PublicDoctor"> | null> {
  if (!UUID.test(id)) return null;
  try {
    return (
      await unwrapData(
        publicServerApi().GET("/api/v1/doctors/{id}", {
          params: { path: { id } },
        }),
      )
    ).doctor;
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 400))
      return null;
    throw error;
  }
}

export function getDoctorReviews(
  id: string,
  page: number,
): Promise<Paged<Schema<"PublicReview">>> {
  return listOf(
    publicServerApi().GET("/api/v1/doctors/{id}/reviews", {
      params: { path: { id }, query: { page, limit: 10 } },
    }),
  );
}
