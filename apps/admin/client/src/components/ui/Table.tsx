import {
  Cell as RACCell,
  Column as RACColumn,
  Row as RACRow,
  Table as RACTable,
  TableBody as RACTableBody,
  TableHeader as RACTableHeader,
  composeRenderProps,
  type CellProps,
  type ColumnProps,
  type RowProps,
  type TableBodyProps,
  type TableHeaderProps,
  type TableProps,
} from "react-aria-components";
import { twMerge } from "tailwind-merge";

export function Table({ className, ...props }: TableProps) {
  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <RACTable
        {...props}
        className={composeRenderProps(className, (cn) => twMerge("w-full border-collapse text-left", cn))}
      />
    </div>
  );
}

export function TableHeader<T extends object>(props: TableHeaderProps<T>) {
  return (
    <RACTableHeader
      {...props}
      className="border-b border-border bg-surface-muted/60 text-xs font-medium text-fg-muted"
    />
  );
}

export function Column({ className, ...props }: ColumnProps) {
  return (
    <RACColumn
      {...props}
      className={composeRenderProps(className, (cn) =>
        twMerge(
          "whitespace-nowrap px-4 py-2.5 font-medium outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-inset data-[focus-visible]:ring-accent",
          cn,
        ),
      )}
    />
  );
}

export function TableBody<T extends object>(props: TableBodyProps<T>) {
  return <RACTableBody {...props} />;
}

export function Row<T extends object>({ className, ...props }: RowProps<T>) {
  return (
    <RACRow
      {...props}
      className={composeRenderProps(className, (cn) =>
        twMerge(
          "border-b border-border outline-none transition-colors last:border-0 data-[hovered]:bg-surface-muted/40 data-[focus-visible]:ring-2 data-[focus-visible]:ring-inset data-[focus-visible]:ring-accent",
          cn,
        ),
      )}
    />
  );
}

export function Cell({ className, ...props }: CellProps) {
  return (
    <RACCell
      {...props}
      className={composeRenderProps(className, (cn) =>
        twMerge(
          "px-4 py-3 align-middle outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-inset data-[focus-visible]:ring-accent",
          cn,
        ),
      )}
    />
  );
}
