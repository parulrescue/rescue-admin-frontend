import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { cn } from "./cn";
import { tone as getTone } from "./tones";
import { Skeleton } from "./EmptyState";

/**
 * KPI tile.
 *   <StatCard label="Total rescues" value={120} icon={ClipboardList} tone="brand" hint="All time" to="/rescues" />
 * variant="highlight" renders the dark emphasis card (e.g. net balance).
 */
export default function StatCard({ label, value, icon: Icon, tone = "brand", hint, badge, to, loading, variant = "default", className }) {
  const t = getTone(tone);
  const dark = variant === "highlight";
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-sm font-medium", dark ? "text-slate-300" : "text-slate-500")}>{label}</p>
        {Icon && (
          <span className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", dark ? "bg-white/10 text-white" : t.tile)}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end gap-2">
        {loading ? (
          <Skeleton className={cn("h-8 w-20", dark && "bg-white/20")} />
        ) : (
          <p className={cn("text-[1.75rem] font-bold leading-none tracking-tight tabular-nums", dark ? "text-white" : "text-slate-900")}>{value}</p>
        )}
        {badge}
      </div>
      {(hint || to) && (
        <p className={cn("mt-3 flex items-center gap-1 text-xs", dark ? "text-slate-400" : "text-slate-500")}>
          {hint}
          {to && <ArrowUpRight size={13} className="ml-auto text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
        </p>
      )}
    </>
  );
  const cls = cn(
    "group block rounded-xl border p-5 transition-shadow",
    dark ? "border-slate-800 bg-slate-900 shadow-lg shadow-slate-900/10" : "border-slate-200 bg-white shadow-card",
    to && "hover:shadow-md",
    className
  );
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
