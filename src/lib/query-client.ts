import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/lib/api";
import { loadPage } from "@/lib/navigation";

/** Where the browser goes when the backend says the session is over or an admin must enrol. */
function handleSessionErrors(error: unknown) {
  if (typeof window === "undefined" || !isApiError(error)) return;
  if (error.status === 401) {
    const here = `${window.location.pathname}${window.location.search}`;
    loadPage(`/sign-in?returnTo=${encodeURIComponent(here)}&reason=expired`);
  } else if (
    error.errorCode === "MFA_REQUIRED" &&
    !window.location.pathname.startsWith("/admin/security")
  ) {
    loadPage("/admin/security");
  }
}

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { handlesAuthErrors?: boolean };
  }
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleSessionErrors }),
    mutationCache: new MutationCache({
      // Sign-in, two-step and password forms answer 401 for a wrong password: they handle it themselves.
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.handlesAuthErrors) return;
        handleSessionErrors(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: true,
        retry: (count, error) =>
          isApiError(error) &&
          error.isRetryable &&
          error.status !== 429 &&
          count < 2,
      },
      mutations: { retry: false },
    },
  });
}
