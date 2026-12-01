import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "./cn";
import { Popover, usePopover } from "./popover";
import { Input } from "./Input";

/**
 * Free-text input with async suggestions (e.g. "type a name, pick an existing user").
 *
 *   <Autocomplete value={name} onChange={setName}
 *     fetchOptions={async (q) => (await lookupUsers(q)).data.data}
 *     onSelect={(user) => …} renderOption={(u) => u.full_name} />
 *
 * The typed text is always kept (onChange); picking a suggestion calls onSelect.
 */
export default function Autocomplete({
  value,
  onChange,
  onSelect,
  fetchOptions,
  renderOption,
  getKey = (o) => o.id,
  minChars = 1,
  debounce = 250,
  emptyText,
  leftIcon,
  className,
  ...inputProps
}) {
  const pop = usePopover({ matchWidth: true });
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const timer = useRef(null);
  const reqId = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (q) => {
    clearTimeout(timer.current);
    if (q.trim().length < minChars) {
      reqId.current++;
      setOptions([]);
      setLoading(false);
      pop.close();
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const id = ++reqId.current;
      try {
        const res = (await fetchOptions(q.trim())) || [];
        if (id !== reqId.current) return; // a newer request superseded this one
        setOptions(res);
        setActive(0);
        if (res.length || emptyText) pop.setOpen(true);
        else pop.close();
      } catch {
        if (id === reqId.current) {
          setOptions([]);
          pop.close();
        }
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, debounce);
  };

  const choose = (o) => {
    onSelect?.(o);
    setOptions([]);
    pop.close();
  };

  const onKeyDown = (e) => {
    if (!pop.open || !options.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); choose(options[active]); }
    else if (e.key === "Tab") pop.close();
  };

  return (
    <div ref={pop.anchorRef} className={className}>
      <Input
        value={value}
        leftIcon={leftIcon}
        autoComplete="off"
        role="combobox"
        aria-expanded={pop.open}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange?.(e.target.value);
          search(e.target.value);
        }}
        onFocus={() => options.length && pop.setOpen(true)}
        onKeyDown={onKeyDown}
        rightSlot={loading ? <Loader2 size={15} className="mr-1.5 animate-spin text-slate-400" /> : null}
        {...inputProps}
      />
      {pop.open && (
        <Popover pop={pop}>
          <ul role="listbox" className="max-h-64 min-h-0 flex-1 overflow-y-auto p-1">
            {options.length === 0 ? (
              <li className="px-3 py-4 text-center text-sm text-slate-400">{emptyText}</li>
            ) : (
              options.map((o, i) => (
                <li
                  key={getKey(o) ?? i}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                  className={cn("cursor-pointer rounded-md px-2.5 py-2 text-sm text-slate-700", i === active && "bg-slate-100 text-slate-900")}
                >
                  {renderOption ? renderOption(o) : o.label}
                </li>
              ))
            )}
          </ul>
        </Popover>
      )}
    </div>
  );
}
