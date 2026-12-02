import type React from "react";
import { cn } from "../utils/cn";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type TableProps = React.TableHTMLAttributes<HTMLTableElement>;

export type TableHeaderProps = React.HTMLAttributes<HTMLTableSectionElement>;

export type TableBodyProps = React.HTMLAttributes<HTMLTableSectionElement>;

export type TableRowProps = React.HTMLAttributes<HTMLTableRowElement>;

export type TableHeadProps = React.ThHTMLAttributes<HTMLTableCellElement>;

export type TableCellProps = React.TdHTMLAttributes<HTMLTableCellElement>;

// -----------------------------------------------------------------------------
// Components
// -----------------------------------------------------------------------------

export function Table({ className, ...props }: TableProps) {
  return <table className={cn("w-full border-collapse text-left text-sm", className)} {...props} />;
}

export function TableHeader({ className, ...props }: TableHeaderProps) {
  return (
    <thead
      className={cn("border-b border-neutral-200 font-display text-neutral-900", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: TableBodyProps) {
  return <tbody className={cn("divide-y divide-neutral-100", className)} {...props} />;
}

export function TableRow({ className, ...props }: TableRowProps) {
  return <tr className={cn("hover:bg-neutral-50", className)} {...props} />;
}

export function TableHead({ className, scope = "col", ...props }: TableHeadProps) {
  return (
    <th
      scope={scope}
      className={cn("px-4 py-2 text-left font-medium text-neutral-600", className)}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: TableCellProps) {
  return <td className={cn("px-4 py-2 text-neutral-900", className)} {...props} />;
}
