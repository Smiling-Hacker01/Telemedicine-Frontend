import { CheckCircle2, CircleAlert, CircleHelp } from "lucide-react";
import { DateTime } from "@/components/shared/date-time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/format";
import type { Health, ServiceStatus } from "../server";

const HEALTH: Record<
  Health,
  {
    label: string;
    tone: "success" | "danger" | "neutral";
    Icon: typeof CheckCircle2;
  }
> = {
  HEALTHY: { label: "Healthy", tone: "success", Icon: CheckCircle2 },
  UNHEALTHY: { label: "Down", tone: "danger", Icon: CircleAlert },
  UNKNOWN: { label: "Unknown", tone: "neutral", Icon: CircleHelp },
};

function uptime(seconds: number): string {
  const d = Math.floor(seconds / 86_400);
  const h = Math.floor((seconds % 86_400) / 3_600);
  const m = Math.floor((seconds % 3_600) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

/** What the API reports about itself and its dependencies, as of this page load. */
export function ServiceStatusPanel({ status }: { status: ServiceStatus }) {
  const overall: Health = !status.reachable
    ? "UNHEALTHY"
    : status.ready
      ? "HEALTHY"
      : "UNHEALTHY";
  const { Icon, label, tone } = HEALTH[overall];
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Icon
            className={
              tone === "success" ? "size-8 text-success" : "size-8 text-danger"
            }
            aria-hidden
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-subtitle font-semibold text-ink">
              {!status.reachable
                ? "The API can't be reached"
                : status.ready
                  ? "All systems working"
                  : "The API is up but not ready"}
            </p>
            <p className="text-body-sm text-ink-secondary">
              Checked <DateTime value={status.checkedAt} style="time" />
              {status.uptimeSeconds !== null
                ? ` · running for ${uptime(status.uptimeSeconds)}`
                : ""}
            </p>
          </div>
          <Badge tone={tone}>{label}</Badge>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Dependencies</CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(status.dependencies).length === 0 ? (
            <p className="text-body-sm text-ink-secondary">
              The API didn&apos;t report its dependencies.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {Object.entries(status.dependencies).map(([name, health]) => {
                const h = HEALTH[health];
                return (
                  <li
                    key={name}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="text-body-sm font-medium text-ink">
                      {humanize(name)}
                    </span>
                    <Badge tone={h.tone}>
                      <h.Icon aria-hidden />
                      {h.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
