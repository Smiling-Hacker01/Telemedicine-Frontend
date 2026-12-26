import { unwrap } from "./client";
import type { PageMeta } from "./types";

/** A page of results as the UI uses it. */
export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

interface FetchResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** Unwraps a paginated envelope (`data` is the array, `meta` the page). */
export async function listOf<T>(
  call: Promise<FetchResult<{ data: T[]; meta?: PageMeta }>>,
): Promise<Paged<T>> {
  const body = await unwrap(call);
  const items = body.data ?? [];
  return {
    items,
    meta: body.meta ?? {
      page: 1,
      limit: items.length,
      total: items.length,
      totalPages: 1,
    },
  };
}
