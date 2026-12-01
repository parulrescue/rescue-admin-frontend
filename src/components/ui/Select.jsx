import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "./cn";
import { useField } from "./Field";
import { Popover, usePopover } from "./popover";
import { controlBase, controlSize, controlState } from "./Input";

/** Icon / colour dot + label (+ description) used in the trigger and in the menu. */
export function OptionLabel({ option, showDescription = false }) {
  const Icon = option.icon;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {Icon && <Icon size={15} className={cn("shrink-0", option.iconClassName || "text-slate-400")} />}
      {!Icon && option.dot && <span className={cn("h-2 w-2 shrink-0 rounded-full", option.dot)} />}
      <span className="min-w-0">
        <span className="block truncate">{option.label}</span>
        {showDescription && option.description && (
          <span className="block truncate text-xs font-normal text-slate-500">{option.description}</span>
        )}
      </span>
    </span>
  );
}

/**
 * The one dropdown used everywhere (replaces native <select> and all the hand-rolled dropdowns).
 *
 *   <Select value={status} onChange={setStatus} placeholder="All statuses"
 *           options={[{ value: "pending", label: "Pending", dot: "bg-amber-500" }, …]} />
 *
 * options: { value, label, description?, icon?, dot?, disabled?, keywords? }[]
 * searchable: defaults to true when there are more than 8 options.
 * renderTrigger: ({ triggerProps, selected, open }) => <button {...triggerProps} /> for custom triggers.
 */
export default function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select…",
  searchable,
  searchPlaceholder = "Search…",
  clearable = false,
  clearValue = "",
  disabled,
  invalid,
  size = "md",
  className,
  menuClassName,
  matchWidth = true,
  align = "start",
  emptyText = "No results",
  renderTrigger,
  leftIcon: LeftIcon,
  id,
  "aria-label": ariaLabel,
}) {
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  const pop = usePopover({ matchWidth, align });
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const isSearchable = searchable ?? options.length > 8;

  const selected = options.find((o) => o.value === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => `${o.label} ${o.keywords || ""} ${o.description || ""}`.toLowerCase().includes(q));
  }, [options, query]);

  // Reset search + highlight the selected option every time the menu opens
  useEffect(() => {
    if (!pop.open) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    requestAnimationFrame(() => (searchRef.current || listRef.current)?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pop.open]);

  // Keep highlighted option visible while using arrow keys
  useEffect(() => {
    if (!pop.open || active < 0) return;
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, pop.open]);

  const choose = (o) => {
    if (!o || o.disabled) return;
    onChange?.(o.value, o);
    pop.close();
    pop.anchorRef.current?.focus();
  };

  const move = (dir) => {
    if (!filtered.length) return;
    let i = active;
    for (let n = 0; n < filtered.length; n++) {
      i = (i + dir + filtered.length) % filtered.length;
      if (!filtered[i].disabled) break;
    }
    setActive(i);
  };

  const onMenuKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); choose(filtered[active]); }
    else if (e.key === "Tab") pop.close();
  };

  const onTriggerKeyDown = (e) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      pop.setOpen(true);
    }
  };

  const triggerProps = {
    ref: pop.anchorRef,
    type: "button",
    id: id ?? field?.id,
    disabled,
    onClick: pop.toggle,
    onKeyDown: onTriggerKeyDown,
    "aria-haspopup": "listbox",
    "aria-expanded": pop.open,
    "aria-label": ariaLabel,
    "aria-invalid": isInvalid || undefined,
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger({ triggerProps, selected, open: pop.open })
      ) : (
        <button
          {...triggerProps}
          className={cn(
            controlBase,
            controlState(isInvalid, pop.open),
            controlSize[size],
            "relative flex items-center gap-2 pr-9 text-left",
            LeftIcon && "pl-9",
            className
          )}
        >
          {LeftIcon && <LeftIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />}
          {selected ? (
            <OptionLabel option={selected} />
          ) : (
            <span className="truncate text-slate-400">{placeholder}</span>
          )}
          <span className="absolute inset-y-0 right-0 flex items-center gap-0.5 pr-2.5">
            {clearable && selected && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange?.(clearValue, null);
                }}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={14} />
              </span>
            )}
            <ChevronDown size={16} className={cn("text-slate-400 transition-transform", pop.open && "rotate-180")} />
          </span>
        </button>
      )}

      {pop.open && (
        <Popover pop={pop} className={cn(!matchWidth && "min-w-[12rem]", menuClassName)}>
          {isSearchable && (
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onMenuKeyDown}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-md border border-transparent bg-slate-50 pl-8 pr-2 text-sm outline-none placeholder:text-slate-400 focus:border-brand-300 focus:bg-white"
                />
              </div>
            </div>
          )}
          <ul
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            onKeyDown={onMenuKeyDown}
            className="max-h-72 min-h-0 flex-1 overflow-y-auto p-1 outline-none"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-400">{emptyText}</li>
            ) : (
              filtered.map((o, i) => {
                const isSel = o.value === value;
                return (
                  <li
                    key={String(o.value)}
                    role="option"
                    aria-selected={isSel}
                    aria-disabled={o.disabled || undefined}
                    data-index={i}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm text-slate-700",
                      i === active && "bg-slate-100 text-slate-900",
                      isSel && "font-semibold text-brand-700",
                      o.disabled && "cursor-not-allowed opacity-40"
                    )}
                  >
                    <OptionLabel option={o} showDescription />
                    {isSel && <Check size={15} className="shrink-0 text-brand-600" />}
                  </li>
                );
              })
            )}
          </ul>
        </Popover>
      )}
    </>
  );
}
