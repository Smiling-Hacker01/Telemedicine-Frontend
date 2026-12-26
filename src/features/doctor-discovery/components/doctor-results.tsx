import { SearchX } from "lucide-react";
import Link from "next/link";
import { PageLinks } from "@/components/shared/page-links";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import type { Paged, Schema } from "@/lib/api";
import { filtersToQuery, type SearchFilters } from "../schemas";
import { DoctorCard } from "./doctor-card";

export function DoctorResults({
  result,
  filters,
}: {
  result: Paged<Schema<"DoctorSearchCard">>;
  filters: SearchFilters;
}) {
  if (result.items.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No doctors match this search"
        description="Try fewer filters or a broader word, such as a specialty."
        action={
          <Button asChild variant="secondary">
            <Link href="/doctors">Show all doctors</Link>
          </Button>
        }
      />
    );
  }
  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" className="mb-3 text-body-sm text-ink-secondary">
        {result.meta.total} {result.meta.total === 1 ? "doctor" : "doctors"}
      </h2>
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {result.items.map((d) => (
          <DoctorCard key={d.id} doctor={d} />
        ))}
      </ul>
      <PageLinks
        meta={result.meta}
        hrefFor={(page) => `/doctors?${filtersToQuery({ ...filters, page })}`}
      />
    </section>
  );
}
