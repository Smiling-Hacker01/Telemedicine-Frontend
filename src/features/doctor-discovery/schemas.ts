import { z } from "zod";

export const SORTS = [
  { value: "rating_desc", label: "Highest rated" },
  { value: "experience_desc", label: "Most experienced" },
  { value: "fee_asc", label: "Lowest fee" },
  { value: "fee_desc", label: "Highest fee" },
] as const;

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const maybe = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    schema.optional(),
  );

/** URL search params → a valid search. Invalid values are dropped, never sent. */
const filtersSchema = z.object({
  query: maybe(z.string().trim().min(1).max(100)).catch(undefined),
  specialty: maybe(z.string().trim().min(1).max(100)).catch(undefined),
  maxFee: maybe(z.coerce.number().min(0).max(99999999)).catch(undefined),
  minRating: maybe(z.coerce.number().min(0).max(5)).catch(undefined),
  minExperience: maybe(z.coerce.number().int().min(0).max(70)).catch(undefined),
  availableDate: maybe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).catch(
    undefined,
  ),
  sortBy: maybe(
    z.enum(["fee_asc", "fee_desc", "rating_desc", "experience_desc"]),
  ).catch(undefined),
  page: maybe(z.coerce.number().int().min(1).max(10000)).catch(undefined),
});

export type SearchFilters = z.infer<typeof filtersSchema>;

export function parseFilters(raw: Raw): SearchFilters {
  const flat = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, one(v)]),
  );
  return filtersSchema.parse(flat);
}

export function filtersToQuery(filters: SearchFilters): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filters))
    if (v !== undefined && v !== "") q.set(k, String(v));
  return q.toString();
}

export function activeFilterCount(f: SearchFilters): number {
  return [
    f.specialty,
    f.maxFee,
    f.minRating,
    f.minExperience,
    f.availableDate,
  ].filter((v) => v !== undefined).length;
}
