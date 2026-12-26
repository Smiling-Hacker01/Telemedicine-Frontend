"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select as S } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { controlClass } from "./input";

export const Select = S.Root;
export const SelectValue = S.Value;

export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof S.Trigger>) {
  return (
    <S.Trigger
      className={cn(
        controlClass,
        "flex items-center justify-between gap-2 text-left data-[placeholder]:text-ink-tertiary",
        className,
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      <S.Icon asChild>
        <ChevronDown
          className="size-4 shrink-0 text-ink-tertiary"
          aria-hidden
        />
      </S.Icon>
    </S.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  ...props
}: ComponentProps<typeof S.Content>) {
  return (
    <S.Portal>
      <S.Content
        position="popper"
        sideOffset={4}
        className={cn(
          "z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-control border border-border bg-surface shadow-float",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0",
          className,
        )}
        {...props}
      >
        <S.Viewport className="p-1">{children}</S.Viewport>
      </S.Content>
    </S.Portal>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: ComponentProps<typeof S.Item>) {
  return (
    <S.Item
      className={cn(
        "relative flex min-h-9 cursor-default items-center rounded-[4px] py-1.5 pr-8 pl-2.5 text-body-sm text-ink outline-none select-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-muted",
        className,
      )}
      {...props}
    >
      <S.ItemText>{children}</S.ItemText>
      <S.ItemIndicator className="absolute right-2.5">
        <Check className="size-4 text-primary" aria-hidden />
      </S.ItemIndicator>
    </S.Item>
  );
}
