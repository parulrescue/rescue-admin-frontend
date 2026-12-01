/**
 * Semantic colour tones. Every coloured badge / icon tile / dot in the app goes through these,
 * so a colour always means the same thing:
 *   brand   → identity / primary            success → completed, active, credit
 *   warning → pending, needs attention      info    → in progress
 *   danger  → destructive, debit, deleted   neutral → cancelled, inactive, misc
 */
export const tones = {
  neutral: {
    badge: "bg-slate-100 text-slate-700 ring-slate-500/15",
    dot: "bg-slate-400",
    tile: "bg-slate-100 text-slate-600",
    text: "text-slate-600",
  },
  brand: {
    badge: "bg-brand-50 text-brand-700 ring-brand-600/20",
    dot: "bg-brand-500",
    tile: "bg-brand-50 text-brand-600",
    text: "text-brand-700",
  },
  success: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    tile: "bg-emerald-50 text-emerald-600",
    text: "text-emerald-700",
  },
  warning: {
    badge: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
    tile: "bg-amber-50 text-amber-600",
    text: "text-amber-700",
  },
  info: {
    badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
    dot: "bg-violet-500",
    tile: "bg-violet-50 text-violet-600",
    text: "text-violet-700",
  },
  danger: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
    tile: "bg-rose-50 text-rose-600",
    text: "text-rose-700",
  },
};

export const tone = (name) => tones[name] || tones.neutral;
