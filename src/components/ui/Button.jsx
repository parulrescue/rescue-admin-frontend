import { Loader2 } from "lucide-react";
import { cn } from "./cn";

const base =
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-semibold transition-colors " +
  "focus-visible:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:ring-brand-500/30",
  secondary:
    "bg-white text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-slate-400/30",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400/30",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-500/30",
  "danger-soft": "bg-rose-50 text-rose-700 hover:bg-rose-100 focus-visible:ring-rose-500/30",
  dark: "bg-slate-900 text-white shadow-sm hover:bg-slate-800 focus-visible:ring-slate-500/30",
  link: "text-brand-700 underline-offset-4 hover:text-brand-800 hover:underline focus-visible:ring-brand-500/30",
};

const sizes = {
  xs: "h-7 gap-1 rounded-md px-2.5 text-xs",
  sm: "h-8 gap-1.5 rounded-lg px-3 text-sm",
  md: "h-10 gap-2 rounded-lg px-4 text-sm",
  lg: "h-11 gap-2 rounded-xl px-5 text-[15px]",
};

const iconSize = { xs: 14, sm: 15, md: 16, lg: 18 };

/**
 * <Button variant="primary|secondary|ghost|danger|danger-soft|dark|link" size="xs|sm|md|lg"
 *         leftIcon={Plus} loading fullWidth as={Link} to="/x">
 */
export default function Button({
  as: Comp = "button",
  variant = "primary",
  size = "md",
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...props
}) {
  const isButton = Comp === "button";
  const s = iconSize[size];
  return (
    <Comp
      {...(isButton ? { type: props.type || "button", disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], variant === "link" ? "h-auto px-0" : sizes[size], fullWidth && "w-full", className)}
      {...props}
    >
      {loading ? <Loader2 size={s} className="animate-spin" /> : LeftIcon && <LeftIcon size={s} />}
      {children}
      {!loading && RightIcon && <RightIcon size={s} />}
    </Comp>
  );
}

const iconTones = {
  default: "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
  brand: "text-slate-500 hover:bg-brand-50 hover:text-brand-700",
  danger: "text-slate-500 hover:bg-rose-50 hover:text-rose-600",
  success: "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600",
};
const iconSizes = { xs: "h-7 w-7", sm: "h-8 w-8", md: "h-9 w-9", lg: "h-10 w-10" };

/** Square icon-only button. `label` is required: it becomes the tooltip and aria-label. */
export function IconButton({ as: Comp = "button", icon: Icon, label, tone = "default", size = "sm", className, ...props }) {
  const isButton = Comp === "button";
  return (
    <Comp
      {...(isButton ? { type: props.type || "button" } : {})}
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:pointer-events-none disabled:opacity-40",
        iconTones[tone],
        iconSizes[size],
        className
      )}
      {...props}
    >
      <Icon size={size === "xs" ? 14 : size === "lg" ? 18 : 16} />
    </Comp>
  );
}
