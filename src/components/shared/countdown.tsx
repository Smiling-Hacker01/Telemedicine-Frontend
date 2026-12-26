"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { minutes: Math.floor(total / 60), seconds: total % 60, total };
}

/** Time left until `until`. Screen readers hear it once a minute, not every second. */
export function useCountdown(until: string | null | undefined) {
  const target = until ? new Date(until).getTime() : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (target === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [target]);
  if (target === null) return null;
  return parts(target - now);
}

export function Countdown({
  until,
  onExpire,
  className,
}: {
  until: string;
  onExpire?: () => void;
  className?: string;
}) {
  const left = useCountdown(until);
  const expired = left !== null && left.total === 0;
  useEffect(() => {
    if (expired) onExpire?.();
  }, [expired, onExpire]);
  if (!left) return null;
  const text = `${left.minutes}:${String(left.seconds).padStart(2, "0")}`;
  return (
    <span className={className}>
      <span aria-hidden className="tabular">
        {text}
      </span>
      <span className="sr-only" aria-live="polite">
        {left.minutes} {left.minutes === 1 ? "minute" : "minutes"} left
      </span>
    </span>
  );
}
