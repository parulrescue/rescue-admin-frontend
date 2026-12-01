import { createContext, useContext, useId } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "./cn";

const FieldContext = createContext(null);

/** Inputs inside a <Field> pick up its id (label click/focus) and invalid state automatically. */
export const useField = () => useContext(FieldContext);

/**
 * Label + control + hint/error, consistently spaced.
 *   <Field label="Email" required error={errors.email}><Input … /></Field>
 */
export default function Field({ label, required, optional, hint, error, aside, className, children }) {
  const id = useId();
  const invalid = !!error;
  return (
    <FieldContext.Provider value={{ id, invalid }}>
      <div className={className}>
        {(label || aside) && (
          <div className="mb-1.5 flex items-center justify-between gap-2">
            {label && (
              <label htmlFor={id} className="text-sm font-medium text-slate-700">
                {label}
                {required && <span className="ml-0.5 text-rose-500">*</span>}
                {optional && <span className="ml-1.5 text-xs font-normal text-slate-400">Optional</span>}
              </label>
            )}
            {aside && <div className="text-xs text-slate-500">{aside}</div>}
          </div>
        )}
        {children}
        {error ? (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
            <AlertCircle size={13} className="shrink-0" />
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

/** Groups related fields under a heading inside a form (e.g. "Pickup location"). */
export function FieldGroup({ title, description, icon: Icon, actions, className, children }) {
  return (
    <section className={cn("space-y-4", className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={16} />
              </span>
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
            </div>
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
