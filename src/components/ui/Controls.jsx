import { cn } from "./cn";

/**
 * On/off switch.
 *   <Switch checked={a.is_active} onChange={(next) => toggle(next)} label="Active" />
 * tone="danger" makes the "on" state red (used for one-way delete switches).
 */
export function Switch({ checked, onChange, disabled, label, description, tone = "brand", size = "md", title, className }) {
  const on = tone === "danger" ? "bg-rose-500" : tone === "success" ? "bg-emerald-500" : "bg-brand-600";
  const dims = size === "sm" ? { track: "h-5 w-9", knob: "h-4 w-4", x: "translate-x-4" } : { track: "h-6 w-11", knob: "h-5 w-5", x: "translate-x-5" };
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={typeof label === "string" ? label : title}
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange?.(!checked);
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50",
        dims.track,
        checked ? on : "bg-slate-200"
      )}
    >
      <span className={cn("inline-block transform rounded-full bg-white shadow ring-0 transition-transform", dims.knob, checked ? dims.x : "translate-x-0.5")} />
    </button>
  );
  if (!label) return control;
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-4", className)}>
      <span>
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
      {control}
    </label>
  );
}

/**
 * Underline tabs.
 *   <Tabs value={tab} onChange={setTab} tabs={[{ id: "profile", label: "Profile", icon: User }]} />
 */
export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn("flex gap-1 overflow-x-auto border-b border-slate-200", className)} role="tablist">
      {tabs.map((t) => {
        const active = t.id === value;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn(
              "-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm font-medium transition-colors",
              active ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            )}
          >
            {Icon && <Icon size={16} />}
            {t.label}
            {t.count != null && (
              <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-500")}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Pill-style segmented choice (e.g. Credit / Debit).
 *   <SegmentedControl value={type} onChange={setType}
 *     options={[{ value: "credit", label: "Credit", icon: TrendingUp, activeClassName: "text-emerald-700" }]} />
 */
export function SegmentedControl({ options, value, onChange, fullWidth = false, size = "md", className }) {
  return (
    <div className={cn("inline-flex rounded-lg bg-slate-100 p-1", fullWidth && "flex w-full", className)} role="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-all",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3.5 text-sm",
              fullWidth && "flex-1",
              active ? cn("bg-white shadow-sm", o.activeClassName || "text-slate-900") : "text-slate-500 hover:text-slate-800"
            )}
          >
            {Icon && <Icon size={15} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
