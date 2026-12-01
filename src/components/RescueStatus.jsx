import { CheckCircle2, ChevronDown, Clock, Truck, XCircle } from "lucide-react";
import { Badge, Select, cn, tone } from "./ui";

/** Single source of truth for rescue status labels / colours / icons (same file in both apps). */
export const RESCUE_STATUSES = ["pending", "in_progress", "completed", "cancelled"];

export const rescueStatusMeta = {
  pending: { label: "Pending", tone: "warning", icon: Clock },
  in_progress: { label: "In progress", tone: "info", icon: Truck },
  completed: { label: "Completed", tone: "success", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", tone: "neutral", icon: XCircle },
};

export const getStatusMeta = (s) => rescueStatusMeta[s] || { label: s ? s.replace(/_/g, " ") : "Unknown", tone: "neutral", icon: Clock };

export const rescueStatusOptions = RESCUE_STATUSES.map((value) => {
  const m = rescueStatusMeta[value];
  return { value, label: m.label, icon: m.icon, iconClassName: tone(m.tone).text };
});

export function RescueStatusBadge({ status, size }) {
  const m = getStatusMeta(status);
  return (
    <Badge tone={m.tone} dot size={size}>
      {m.label}
    </Badge>
  );
}

/** Status pill that opens a menu to change the status. Falls back to a plain badge when not editable. */
export function RescueStatusSelect({ value, onChange, disabled, loading, size = "md" }) {
  if (disabled) return <RescueStatusBadge status={value} size={size === "sm" ? "sm" : undefined} />;
  return (
    <Select
      value={value}
      onChange={onChange}
      options={rescueStatusOptions}
      matchWidth={false}
      searchable={false}
      renderTrigger={({ triggerProps, open }) => {
        const m = getStatusMeta(value);
        const t = tone(m.tone);
        return (
          <button
            {...triggerProps}
            onClick={(e) => {
              e.stopPropagation();
              triggerProps.onClick();
            }}
            disabled={loading}
            title="Change status"
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60",
              size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
              t.badge
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
            {m.label}
            <ChevronDown size={12} className={cn("opacity-60 transition-transform", open && "rotate-180")} />
          </button>
        );
      }}
    />
  );
}
