import type { components, paths } from "./schema";

/** A named schema from the backend contract, e.g. `Schema<"Consultation">`. */
export type Schema<Name extends keyof components["schemas"]> =
  components["schemas"][Name];

type Ops = paths[keyof paths];
type Method = "get" | "post" | "patch" | "put" | "delete";

/** The 2xx JSON body of an operation: `ResponseOf<"/api/v1/bookings/{id}", "get">`. */
export type ResponseOf<
  P extends keyof paths,
  M extends Method,
> = paths[P][M] extends {
  responses: infer R;
}
  ? R extends { 200: { content: { "application/json": infer B } } }
    ? B
    : R extends { 201: { content: { "application/json": infer B } } }
      ? B
      : R extends { 202: { content: { "application/json": infer B } } }
        ? B
        : never
  : never;

/** The `data` of an operation's success envelope. */
export type DataOf<P extends keyof paths, M extends Method> =
  ResponseOf<P, M> extends { data: infer D } ? D : never;

/** The JSON request body of an operation. */
export type BodyOf<
  P extends keyof paths,
  M extends Method,
> = paths[P][M] extends {
  requestBody?: { content: { "application/json": infer B } };
}
  ? B
  : never;

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type { Ops };
