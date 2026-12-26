"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSearchParamsState } from "@/lib/use-search-params-state";

const ALL = "__all";

/** A row of filters above a list. Wraps on small screens. */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div
      role="search"
      className="flex flex-wrap items-end gap-3 rounded-card border border-border bg-surface p-3"
    >
      {children}
    </div>
  );
}

/** Free-text search kept in the URL; applies after a short pause in typing. */
export function SearchFilter({
  param = "q",
  label,
  placeholder,
}: {
  param?: string;
  label: string;
  placeholder?: string;
}) {
  const id = useId();
  const url = useSearchParamsState();
  const current = url.get(param) ?? "";
  const [draft, setDraft] = useState(current);

  // Follow back/forward navigation.
  useEffect(() => setDraft(current), [current]);

  useEffect(() => {
    const value = draft.trim();
    if (value === current) return;
    const t = setTimeout(() => url.set({ [param]: value || null }), 400);
    return () => clearTimeout(t);
  }, [draft, current, param, url]);

  return (
    <div className="flex min-w-56 flex-1 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-tertiary"
          aria-hidden
        />
        <Input
          id={id}
          type="search"
          value={draft}
          maxLength={100}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>
    </div>
  );
}

/** One choice from a short list, kept in the URL; "All" removes the filter. */
export function SelectFilter({
  param,
  label,
  options,
  allLabel = "All",
}: {
  param: string;
  label: string;
  options: ReadonlyArray<readonly [string, string]>;
  allLabel?: string;
}) {
  const id = useId();
  const url = useSearchParamsState();
  const value = url.get(param) ?? ALL;
  return (
    <div className="flex min-w-40 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value}
        onValueChange={(v) => url.set({ [param]: v === ALL ? null : v })}
      >
        <SelectTrigger id={id} className="h-10">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** A calendar date kept in the URL. */
export function DateFilter({ param, label }: { param: string; label: string }) {
  const id = useId();
  const url = useSearchParamsState();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="date"
        value={url.get(param) ?? ""}
        onChange={(e) => url.set({ [param]: e.target.value || null })}
        className="w-40"
      />
    </div>
  );
}

/** Clears every filter in `params`; shown only while one is set. */
export function ClearFilters({ params }: { params: readonly string[] }) {
  const url = useSearchParamsState();
  if (!params.some((p) => url.get(p))) return null;
  return (
    <Button
      variant="ghost"
      onClick={() => url.set(Object.fromEntries(params.map((p) => [p, null])))}
    >
      <X aria-hidden />
      Clear filters
    </Button>
  );
}
