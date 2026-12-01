import { cn } from "./cn";
import EmptyState, { Skeleton } from "./EmptyState";

/**
 * Table primitives with consistent spacing:
 *   <Table><THead><TR><TH>Name</TH></TR></THead><TBody><TR onClick=…><TD>…</TD></TR></TBody></Table>
 * plus <TableSkeleton cols rows /> and <TableEmpty colSpan … /> for loading / empty states.
 */
export function Table({ className, children }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("min-w-full text-sm", className)}>{children}</table>
    </div>
  );
}

export function THead({ children }) {
  return <thead className="border-b border-slate-200 bg-slate-50/80">{children}</thead>;
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TR({ onClick, className, children, ...props }) {
  return (
    <tr
      onClick={onClick}
      className={cn("transition-colors", onClick ? "cursor-pointer hover:bg-slate-50" : "hover:bg-slate-50/60", className)}
      {...props}
    >
      {children}
    </tr>
  );
}

const align = { left: "text-left", right: "text-right", center: "text-center" };

export function TH({ align: a = "left", className, children }) {
  return (
    <th scope="col" className={cn("whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 first:pl-5 last:pr-5", align[a], className)}>
      {children}
    </th>
  );
}

export function TD({ align: a = "left", className, children, ...props }) {
  return (
    <td className={cn("px-4 py-3.5 align-middle text-slate-700 first:pl-5 last:pr-5", align[a], className)} {...props}>
      {children}
    </td>
  );
}

export function TableSkeleton({ cols = 5, rows = 6 }) {
  return (
    <TBody>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} className="px-4 py-4 first:pl-5 last:pr-5">
              <Skeleton className={cn("h-4", c === 0 ? "w-40" : c === cols - 1 ? "ml-auto w-16" : "w-24")} />
            </td>
          ))}
        </tr>
      ))}
    </TBody>
  );
}

export function TableEmpty({ colSpan, ...emptyProps }) {
  return (
    <TBody>
      <tr>
        <td colSpan={colSpan}>
          <EmptyState {...emptyProps} />
        </td>
      </tr>
    </TBody>
  );
}

/** Row action buttons container — keeps icon buttons aligned right. */
export function RowActions({ children }) {
  return (
    <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
}
