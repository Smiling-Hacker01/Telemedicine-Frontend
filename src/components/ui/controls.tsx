"use client";

import { Check } from "lucide-react";
import { Checkbox as C, RadioGroup as R, Switch as S } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        "inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent bg-border-strong transition-colors disabled:opacity-50 data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <S.Thumb className="block size-5 rounded-full bg-white shadow-float transition-transform data-[state=checked]:translate-x-5" />
    </S.Root>
  );
}

export function Checkbox({
  className,
  ...props
}: ComponentProps<typeof C.Root>) {
  return (
    <C.Root
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-border-strong bg-surface disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <C.Indicator>
        <Check className="size-3.5 text-white" strokeWidth={3} aria-hidden />
      </C.Indicator>
    </C.Root>
  );
}

export const RadioGroup = R.Root;

export function RadioItem({
  className,
  ...props
}: ComponentProps<typeof R.Item>) {
  return (
    <R.Item
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface disabled:opacity-50 data-[state=checked]:border-primary",
        className,
      )}
      {...props}
    >
      <R.Indicator className="size-2.5 rounded-full bg-primary" />
    </R.Item>
  );
}
