"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import type { Schema } from "@/lib/api";
import {
  activeFilterCount,
  filtersToQuery,
  SORTS,
  type SearchFilters,
} from "../schemas";

const ANY = "any";

interface Props {
  filters: SearchFilters;
  specialties: Schema<"Specialty">[];
}

/** Search box, sort and filters. Every change goes to the URL; the server renders the results. */
export function SearchFiltersBar({ filters, specialties }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.query ?? "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const count = activeFilterCount(filters);

  function go(next: SearchFilters) {
    const qs = filtersToQuery({ ...next, page: undefined });
    startTransition(() =>
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }),
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    go({ ...filters, query: query.trim() || undefined });
  }

  const filterFields = (
    value: SearchFilters,
    set: (v: SearchFilters) => void,
  ) => (
    <>
      <Field label="Specialty">
        {(c) => (
          <Select
            value={value.specialty ?? ANY}
            onValueChange={(v) =>
              set({ ...value, specialty: v === ANY ? undefined : v })
            }
          >
            <SelectTrigger id={c.id} className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any specialty</SelectItem>
              {specialties.map((s) => (
                <SelectItem key={s.slug} value={s.name}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
      <Field label="Available on">
        {(c) => (
          <Input
            {...c}
            type="date"
            value={value.availableDate ?? ""}
            onChange={(e) =>
              set({ ...value, availableDate: e.target.value || undefined })
            }
          />
        )}
      </Field>
      <Field label="Fee up to (₹)">
        {(c) => (
          <Input
            {...c}
            type="number"
            inputMode="numeric"
            min={0}
            step={50}
            value={value.maxFee ?? ""}
            onChange={(e) =>
              set({
                ...value,
                maxFee: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        )}
      </Field>
      <Field label="Minimum rating">
        {(c) => (
          <Select
            value={value.minRating ? String(value.minRating) : ANY}
            onValueChange={(v) =>
              set({ ...value, minRating: v === ANY ? undefined : Number(v) })
            }
          >
            <SelectTrigger id={c.id} className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any rating</SelectItem>
              <SelectItem value="4.5">4.5 and above</SelectItem>
              <SelectItem value="4">4 and above</SelectItem>
              <SelectItem value="3">3 and above</SelectItem>
            </SelectContent>
          </Select>
        )}
      </Field>
      <Field label="Experience">
        {(c) => (
          <Select
            value={
              value.minExperience !== undefined
                ? String(value.minExperience)
                : ANY
            }
            onValueChange={(v) =>
              set({
                ...value,
                minExperience: v === ANY ? undefined : Number(v),
              })
            }
          >
            <SelectTrigger id={c.id} className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any experience</SelectItem>
              <SelectItem value="5">5+ years</SelectItem>
              <SelectItem value="10">10+ years</SelectItem>
              <SelectItem value="20">20+ years</SelectItem>
            </SelectContent>
          </Select>
        )}
      </Field>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <form role="search" onSubmit={submit} className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-tertiary"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search doctors by name, specialty or condition"
            placeholder="Name, specialty or condition"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 pl-10"
            maxLength={100}
          />
        </div>
        <Button type="submit" size="lg">
          {pending ? <Spinner /> : null}
          Search
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <Sheet
          open={sheetOpen}
          onOpenChange={(o) => {
            setSheetOpen(o);
            if (o) setDraft(filters);
          }}
        >
          <SheetTrigger asChild>
            <Button variant="secondary" size="sm">
              <SlidersHorizontal aria-hidden />
              Filters{count > 0 ? ` (${count})` : ""}
            </Button>
          </SheetTrigger>
          <SheetContent side="right" title="Filters">
            <div className="flex flex-col gap-4">
              {filterFields(draft, setDraft)}
              <div className="flex gap-2 pt-2">
                <Button
                  block
                  onClick={() => {
                    setSheetOpen(false);
                    go({
                      ...draft,
                      query: filters.query,
                      sortBy: filters.sortBy,
                    });
                  }}
                >
                  Show doctors
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    setDraft({ query: filters.query, sortBy: filters.sortBy })
                  }
                >
                  Clear
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <Select
          value={filters.sortBy ?? "rating_desc"}
          onValueChange={(v) =>
            go({ ...filters, sortBy: v as SearchFilters["sortBy"] })
          }
        >
          <SelectTrigger
            className="h-9 w-auto min-w-44 text-body-sm"
            aria-label="Sort by"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {count > 0 || filters.query ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (setQuery(""), go({ sortBy: filters.sortBy }))}
          >
            <X aria-hidden />
            Clear all
          </Button>
        ) : null}
        <span aria-live="polite" className="sr-only">
          {pending ? "Updating results" : ""}
        </span>
      </div>
    </div>
  );
}
