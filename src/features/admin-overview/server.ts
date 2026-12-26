import "server-only";
import { backendFetch } from "@/lib/session/backend";

export type Health = "HEALTHY" | "UNHEALTHY" | "UNKNOWN";

export interface ServiceStatus {
  reachable: boolean;
  ready: boolean;
  checkedAt: string;
  uptimeSeconds: number | null;
  dependencies: Record<string, Health>;
}

async function readJson(
  path: string,
): Promise<{ status: number; body: Record<string, unknown> | null }> {
  try {
    const res = await backendFetch(path, { timeoutMs: 5_000 });
    const body = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    return { status: res.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

/**
 * The API's liveness and readiness, read from the server: the health
 * endpoints sit outside /api/v1, so the browser proxy never exposes them.
 */
export async function getServiceStatus(): Promise<ServiceStatus> {
  const [health, ready] = await Promise.all([
    readJson("/healthz"),
    readJson("/readyz"),
  ]);
  const deps = (ready.body?.dependencies ?? {}) as Record<string, string>;
  return {
    reachable: health.status === 200,
    ready: ready.status === 200 && ready.body?.status === "READY",
    checkedAt: new Date().toISOString(),
    uptimeSeconds:
      typeof health.body?.uptimeSeconds === "number"
        ? health.body.uptimeSeconds
        : null,
    dependencies: Object.fromEntries(
      Object.entries(deps).map(([k, v]) => [
        k,
        v === "HEALTHY"
          ? "HEALTHY"
          : v === "UNHEALTHY"
            ? "UNHEALTHY"
            : "UNKNOWN",
      ]),
    ),
  };
}
