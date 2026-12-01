import { cn } from "./cn";

/** White surface. Compose with CardHeader / CardBody / CardFooter / CardToolbar. */
export function Card({ as: Comp = "div", className, children, ...props }) {
  return (
    <Comp className={cn("rounded-xl border border-slate-200 bg-white shadow-card", className)} {...props}>
      {children}
    </Comp>
  );
}

export function CardHeader({ title, description, icon: Icon, actions, className, children }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Icon size={18} />
          </span>
        )}
        <div className="min-w-0">
          {title && <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>}
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          {children}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return <div className={cn("flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 rounded-b-xl", className)}>{children}</div>;
}

/** Filter / search row on top of a table card. */
export function CardToolbar({ className, children }) {
  return <div className={cn("flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:flex-wrap sm:items-center", className)}>{children}</div>;
}

/** Label / value pair for detail pages. */
export function DetailItem({ label, icon: Icon, children, className }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        {Icon && <Icon size={13} className="text-slate-400" />}
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">{children || <span className="text-slate-400">—</span>}</dd>
    </div>
  );
}
