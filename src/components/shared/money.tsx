import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Money({
  amount,
  currency = "INR",
  className,
}: {
  amount: string | null | undefined;
  currency?: string;
  className?: string;
}) {
  return (
    <span className={cn("tabular", className)}>
      {formatMoney(amount, currency)}
    </span>
  );
}
