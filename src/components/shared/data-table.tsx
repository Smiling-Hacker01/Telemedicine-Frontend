"use client";

import type { ReactNode } from "react";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hidden from the stacked card view on phones. */
  hideOnMobile?: boolean;
  align?: "left" | "right";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  caption: string;
  onRowClick?: (row: T) => void;
  /** The cell used as the card title on phones. Defaults to the first column. */
  primaryKey?: string;
}

/** A table on wide screens; a list of cards under 768 px (no sideways scrolling). */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  onRowClick,
  primaryKey,
}: DataTableProps<T>) {
  const primary = columns.find((c) => c.key === primaryKey) ?? columns[0];
  return (
    <>
      <div className="max-md:hidden">
        <Table>
          <caption className="sr-only">{caption}</caption>
          <THead>
            <tr>
              {columns.map((c) => (
                <TH
                  key={c.key}
                  className={cn(
                    c.align === "right" && "text-right",
                    c.className,
                  )}
                >
                  {c.header}
                </TH>
              ))}
            </tr>
          </THead>
          <tbody>
            {rows.map((row) => (
              <TR
                key={rowKey(row)}
                className={cn(
                  onRowClick && "cursor-pointer hover:bg-surface-muted/60",
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((c) => (
                  <TD
                    key={c.key}
                    className={cn(
                      c.align === "right" && "text-right tabular",
                      c.className,
                    )}
                  >
                    {c.cell(row)}
                  </TD>
                ))}
              </TR>
            ))}
          </tbody>
        </Table>
      </div>
      <ul
        className="flex flex-col divide-y divide-border md:hidden"
        aria-label={caption}
      >
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            className={cn(
              "flex flex-col gap-2 py-3",
              onRowClick && "cursor-pointer",
            )}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            {primary ? (
              <div className="font-medium text-ink">{primary.cell(row)}</div>
            ) : null}
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 text-body-sm">
              {columns
                .filter((c) => c !== primary && !c.hideOnMobile)
                .map((c) => (
                  <div key={c.key} className="contents">
                    <dt className="text-ink-tertiary">{c.header}</dt>
                    <dd className="flex min-w-0 justify-end text-right text-ink">
                      {c.cell(row)}
                    </dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
