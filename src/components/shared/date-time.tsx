"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_TIME_ZONE,
  formatDate,
  zoneLabel,
  type DateStyle,
} from "@/lib/format";

const subscribe = () => () => {};
const browserZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE;
const serverZone = () => DEFAULT_TIME_ZONE;

/**
 * The viewer's time zone. The server renders in India time; the browser
 * switches to its own zone after hydration without a mismatch.
 */
export function useViewerTimeZone(): string {
  return useSyncExternalStore(subscribe, browserZone, serverZone);
}

interface DateTimeProps {
  value: string | null | undefined;
  style?: DateStyle;
  /** Adds the zone ("IST") so a time can't be misread. */
  showZone?: boolean;
  className?: string;
}

export function DateTime({
  value,
  style = "datetime",
  showZone,
  className,
}: DateTimeProps) {
  const zone = useViewerTimeZone();
  if (!value) return <span className={className}>—</span>;
  const text = formatDate(value, style, zone);
  return (
    <time dateTime={value} className={className}>
      {text}
      {showZone ? ` ${zoneLabel(zone, new Date(value))}` : null}
    </time>
  );
}
