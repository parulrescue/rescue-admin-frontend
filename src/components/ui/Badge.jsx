import { cn } from "./cn";
import { tone as getTone } from "./tones";

/**
 * Small status label. tone: neutral | brand | success | warning | info | danger
 *   <Badge tone="success" dot>Active</Badge>
 */
export default function Badge({ tone = "neutral", dot = false, icon: Icon, size = "md", className, children }) {
  const t = getTone(tone);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        t.badge,
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />}
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}
