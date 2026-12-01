import { useState } from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";
import { cn } from "./cn";
import { useField } from "./Field";

/** Base look for every text-like control (also used by Select / DatePicker triggers). */
export const controlBase =
  "block w-full rounded-lg border bg-white text-sm text-slate-900 shadow-sm transition-[border-color,box-shadow] " +
  "placeholder:text-slate-400 focus:outline-none focus:ring-4 " +
  "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none";

export const controlState = (invalid, open = false) =>
  invalid
    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15"
    : open
      ? "border-brand-500 ring-4 ring-brand-500/15"
      : "border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-brand-500/15";

export const controlSize = { sm: "h-9 px-3", md: "h-10 px-3.5", lg: "h-11 px-4" };

/**
 * Text input with optional leading icon and trailing slot.
 *   <Input leftIcon={Mail} placeholder="you@example.com" />
 */
export function Input({ leftIcon: LeftIcon, rightSlot, invalid, size = "md", className, wrapperClassName, id, ...props }) {
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  return (
    <div className={cn("relative", wrapperClassName)}>
      {LeftIcon && (
        <LeftIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      )}
      <input
        id={id ?? field?.id}
        aria-invalid={isInvalid || undefined}
        className={cn(controlBase, controlState(isInvalid), controlSize[size], LeftIcon && "pl-9", rightSlot && "pr-10", className)}
        {...props}
      />
      {rightSlot && <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{rightSlot}</div>}
    </div>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <Input
      type={show ? "text" : "password"}
      autoComplete="current-password"
      {...props}
      rightSlot={
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:text-slate-700"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      }
    />
  );
}

/** Search box with a clear button. */
export function SearchInput({ value, onChange, placeholder = "Search…", className, size = "md", ...props }) {
  return (
    <Input
      type="search"
      leftIcon={Search}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      size={size}
      wrapperClassName={className}
      className="[&::-webkit-search-cancel-button]:hidden"
      {...props}
      rightSlot={
        value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:text-slate-700"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        ) : null
      }
    />
  );
}

/** Multi-line input. Pass `maxLength` + `showCount` for a live character counter. */
export function Textarea({ invalid, className, id, rows = 3, showCount, maxLength, value, ...props }) {
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  return (
    <div className="relative">
      <textarea
        id={id ?? field?.id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={isInvalid || undefined}
        className={cn(controlBase, controlState(isInvalid), "resize-y px-3.5 py-2.5 leading-relaxed", showCount && "pb-6", className)}
        {...props}
      />
      {showCount && maxLength && (
        <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] tabular-nums text-slate-400">
          {String(value ?? "").length}/{maxLength}
        </span>
      )}
    </div>
  );
}
