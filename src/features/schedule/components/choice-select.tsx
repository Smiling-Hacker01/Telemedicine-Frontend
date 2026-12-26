"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FieldControlProps } from "@/components/ui/field";

/** A select over a short list of numbers or words, wired to a Field. */
export function ChoiceSelect<T extends string | number>({
  control,
  value,
  onChange,
  options,
  disabled,
}: {
  control: FieldControlProps;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<readonly [T, string]>;
  disabled?: boolean;
}) {
  return (
    <Select
      value={String(value)}
      onValueChange={(v) => {
        const match = options.find(([o]) => String(o) === v);
        if (match) onChange(match[0]);
      }}
      disabled={disabled}
    >
      <SelectTrigger
        id={control.id}
        aria-describedby={control["aria-describedby"]}
        aria-invalid={control["aria-invalid"]}
        className="h-10"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options.map(([o, label]) => (
          <SelectItem key={String(o)} value={String(o)}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
