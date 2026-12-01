import { Inbox, Loader2 } from "lucide-react";
import { cn } from "./cn";

/** Friendly "nothing here" block with an optional call to action. */
export default function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon size={22} />
      </span>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ size = 18, className }) {
  return <Loader2 size={size} className={cn("animate-spin text-brand-600", className)} />;
}

/** Full-area loading state for pages / cards. */
export function LoadingState({ label = "Loading…", className }) {
  return (
    <div className={cn("flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500", className)}>
      <Spinner /> {label}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-md bg-slate-200/70", className)} />;
}
