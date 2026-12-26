import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES } from "../schemas";

/** The password rules, ticked off as the user types. */
export function PasswordRules({ value, id }: { value: string; id?: string }) {
  return (
    <ul
      id={id}
      className="grid grid-cols-1 gap-1 text-caption font-normal sm:grid-cols-2"
      aria-label="Password rules"
    >
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(value);
        return (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5",
              met ? "text-success" : "text-ink-tertiary",
            )}
          >
            {met ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Circle className="size-3" aria-hidden />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
