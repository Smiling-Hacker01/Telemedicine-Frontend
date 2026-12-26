"use client";

import {
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useMedicineSearch } from "../api";

type Props = Omit<ComponentProps<"input">, "onChange" | "value"> & {
  value: string;
  onChange: (v: string) => void;
};

/** Free text with suggestions from the medicine catalogue (a combobox). */
export function MedicineInput({ value, onChange, className, ...rest }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const search = useMedicineSearch(open ? value : "");
  const options = search.data ?? [];
  const show = open && options.length > 0;

  function pick(i: number) {
    const m = options[i];
    if (!m) return;
    onChange([m.name, m.strength].filter(Boolean).join(" "));
    setOpen(false);
    setActive(-1);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (!show) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <Input
        {...rest}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          show && active >= 0 ? `${listId}-${active}` : undefined
        }
        autoComplete="off"
        value={value}
        className={className}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKey}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      />
      <ul
        id={listId}
        role="listbox"
        className={cn(
          "absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-control border border-border bg-surface p-1 shadow-float",
          !show && "hidden",
        )}
      >
        {options.map((m, i) => (
          <li
            key={m.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(i)}
            className={cn(
              "flex cursor-pointer flex-col rounded-[4px] px-2.5 py-1.5",
              i === active ? "bg-surface-muted" : "hover:bg-surface-muted",
            )}
          >
            <span className="text-body-sm text-ink">
              {m.name}{" "}
              {m.strength ? (
                <span className="text-ink-secondary">{m.strength}</span>
              ) : null}
            </span>
            <span className="text-caption font-normal text-ink-tertiary">
              {[
                m.genericName,
                m.form,
                m.system === "AYURVEDIC" ? "Ayurvedic" : "Allopathic",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
