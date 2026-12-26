"use client";

import { Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TagInputProps {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  max?: number;
  maxLength?: number;
  "aria-describedby"?: string;
  itemLabel: string;
  /** Offered as the user types (a native datalist, so any text is still allowed). */
  suggestions?: readonly string[];
}

/** A short list of free-text items (medicines, allergies). Enter or "Add" adds one. */
export function TagInput({
  id,
  value,
  onChange,
  placeholder,
  max = 50,
  maxLength = 200,
  itemLabel,
  suggestions,
  ...rest
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  function add() {
    const item = draft.trim();
    if (
      !item ||
      value.length >= max ||
      value.some((v) => v.toLowerCase() === item.toLowerCase())
    )
      return setDraft("");
    onChange([...value, item]);
    setDraft("");
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          placeholder={placeholder}
          maxLength={maxLength}
          aria-describedby={rest["aria-describedby"]}
          list={suggestions?.length ? `${id}-suggestions` : undefined}
        />
        {suggestions?.length ? (
          <datalist id={`${id}-suggestions`}>
            {suggestions
              .filter(
                (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
              )
              .map((s) => (
                <option key={s} value={s} />
              ))}
          </datalist>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          onClick={add}
          disabled={!draft.trim() || value.length >= max}
        >
          <Plus aria-hidden />
          Add
        </Button>
      </div>
      {value.length ? (
        <ul
          className="flex flex-wrap gap-1.5"
          aria-label={`${itemLabel} added`}
        >
          {value.map((v) => (
            <li
              key={v}
              className="inline-flex items-center gap-1 rounded-full bg-surface-muted py-1 pr-1 pl-3 text-body-sm text-ink"
            >
              {v}
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== v))}
                className="flex size-6 items-center justify-center rounded-full text-ink-tertiary hover:bg-border hover:text-ink"
                aria-label={`Remove ${v}`}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
