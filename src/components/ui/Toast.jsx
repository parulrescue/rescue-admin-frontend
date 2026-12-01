import { create } from "zustand";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "./cn";

const useToasts = create((set) => ({
  items: [],
  push: (t) => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({ items: [...s.items.slice(-3), { id, ...t }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), t.duration ?? 3500);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

/** Fire-and-forget notifications: toast.success("Saved"), toast.error("Failed") */
export const toast = {
  success: (message) => useToasts.getState().push({ tone: "success", message }),
  error: (message) => useToasts.getState().push({ tone: "error", message, duration: 5000 }),
  info: (message) => useToasts.getState().push({ tone: "info", message }),
};

const icons = {
  success: <CheckCircle2 size={18} className="text-emerald-500" />,
  error: <AlertCircle size={18} className="text-rose-500" />,
  info: <Info size={18} className="text-sky-500" />,
};

/** Mount once near the root of the app. */
export function Toaster() {
  const { items, dismiss } = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 p-4 sm:items-end">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn("pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-pop animate-slide-up")}
        >
          <span className="mt-px">{icons[t.tone]}</span>
          <p className="flex-1 text-sm font-medium text-slate-800">{t.message}</p>
          <button type="button" onClick={() => dismiss(t.id)} className="-m-1 rounded p-1 text-slate-400 hover:text-slate-700" aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
