"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * Filters and page numbers live in the URL, so a list can be shared,
 * bookmarked and restored with the back button.
 */
export function useSearchParamsState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const get = useCallback(
    (key: string) => params.get(key) ?? undefined,
    [params],
  );

  const set = useCallback(
    (
      changes: Record<string, string | number | boolean | null | undefined>,
      options: { resetPage?: boolean } = {},
    ) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === null || value === "")
          next.delete(key);
        else next.set(key, String(value));
      }
      if (options.resetPage !== false && !("page" in changes))
        next.delete("page");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );

  const page = Math.max(1, Number(params.get("page")) || 1);
  return { get, set, page, params };
}
