import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "./cn";

const sizes = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" };

let openCount = 0; // body scroll lock that survives stacked modals

/**
 * Dialog. Bottom sheet on phones, centred card on larger screens.
 *
 *   <Modal open={open} onClose={close} title="Add animal" description="…"
 *          footer={<><Button variant="secondary" onClick={close}>Cancel</Button>
 *                    <Button type="submit" form="animal-form">Save</Button></>}>
 *     <form id="animal-form" onSubmit={…}>…</form>
 *   </Modal>
 *
 * `maxWidth` (e.g. "max-w-3xl") is still accepted for older call sites.
 */
export default function Modal({ open, onClose, title, description, icon: Icon, children, footer, size = "md", maxWidth, hideClose = false, bodyClassName }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    if (openCount++ === 0) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      if (--openCount === 0) document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const width = maxWidth ? maxWidth.replace(/^max-w-/, "sm:max-w-") : sizes[size];

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className={cn("relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl animate-slide-up sm:max-h-[90vh] sm:rounded-2xl", width)}>
        {(title || !hideClose) && (
          <div className="flex shrink-0 items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            {Icon && (
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={18} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
              {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1.5 -mt-1 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6", bodyClassName)}>{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-col-reverse gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
