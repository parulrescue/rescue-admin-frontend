import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "./cn";

const styles = {
  info: { box: "border-sky-200 bg-sky-50 text-sky-800", icon: Info, iconCls: "text-sky-500" },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: CheckCircle2, iconCls: "text-emerald-500" },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900", icon: TriangleAlert, iconCls: "text-amber-500" },
  danger: { box: "border-rose-200 bg-rose-50 text-rose-800", icon: AlertCircle, iconCls: "text-rose-500" },
};

/** Inline message. tone: info | success | warning | danger */
export default function Alert({ tone = "info", title, children, onDismiss, className }) {
  if (!title && !children) return null;
  const s = styles[tone] || styles.info;
  const Icon = s.icon;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm", s.box, className)}>
      <Icon size={17} className={cn("mt-px shrink-0", s.iconCls)} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5 opacity-90")}>{children}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="-m-1 rounded p-1 opacity-60 hover:opacity-100" aria-label="Dismiss">
          <X size={15} />
        </button>
      )}
    </div>
  );
}
