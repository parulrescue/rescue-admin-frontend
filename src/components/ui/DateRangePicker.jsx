import { useEffect, useState } from "react";
import { CalendarRange, X } from "lucide-react";
import { cn } from "./cn";
import { useField } from "./Field";
import { Popover, usePopover } from "./popover";
import { controlBase, controlSize, controlState } from "./Input";
import Calendar, { addDays, sameDay, startOfDay, startOfMonth } from "./Calendar";
import { formatDate, parseDateValue, toDateValue } from "../../lib/format";

const presets = () => {
  const t = startOfDay(new Date());
  return [
    { label: "Today", from: t, to: t },
    { label: "Yesterday", from: addDays(t, -1), to: addDays(t, -1) },
    { label: "Last 7 days", from: addDays(t, -6), to: t },
    { label: "Last 30 days", from: addDays(t, -29), to: t },
    { label: "This month", from: new Date(t.getFullYear(), t.getMonth(), 1), to: t },
    { label: "Last month", from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) },
  ];
};

/**
 * Pick a from–to date range with one calendar + quick presets.
 *   value    { from: "YYYY-MM-DD" | "", to: "YYYY-MM-DD" | "" }
 *   onChange ({ from, to }) — called once both ends are picked (or a preset / clear is chosen)
 */
export default function DateRangePicker({ value = {}, onChange, placeholder = "Any date", disabled, invalid, size = "md", className, align = "start", max }) {
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  const pop = usePopover({ align });
  const from = parseDateValue(value.from);
  const to = parseDateValue(value.to);
  const maxD = parseDateValue(max);
  const [month, setMonth] = useState(() => startOfMonth(from || new Date()));
  const [draftFrom, setDraftFrom] = useState(null); // first click of a new selection
  const [hover, setHover] = useState(null);

  useEffect(() => {
    if (!pop.open) return;
    setMonth(startOfMonth(from || new Date()));
    setDraftFrom(null);
    setHover(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pop.open]);

  const commit = (a, b) => {
    onChange?.({ from: a ? toDateValue(a) : "", to: b ? toDateValue(b) : "" });
    pop.close();
  };

  const select = (day) => {
    if (!draftFrom) {
      setDraftFrom(day);
      return;
    }
    const [a, b] = day < draftFrom ? [day, draftFrom] : [draftFrom, day];
    commit(a, b);
  };

  // While choosing the second end, preview the range under the mouse
  const rangeA = draftFrom ? (hover && hover < draftFrom ? hover : draftFrom) : from;
  const rangeB = draftFrom ? (hover && hover > draftFrom ? hover : draftFrom) : to;

  const label =
    from && to
      ? sameDay(from, to)
        ? formatDate(from)
        : `${formatDate(from)} – ${formatDate(to)}`
      : from
        ? `From ${formatDate(from)}`
        : to
          ? `Until ${formatDate(to)}`
          : null;

  const activePreset = presets().find((p) => sameDay(p.from, from) && sameDay(p.to, to));

  return (
    <>
      <button
        ref={pop.anchorRef}
        type="button"
        id={field?.id}
        disabled={disabled}
        onClick={pop.toggle}
        aria-haspopup="dialog"
        aria-expanded={pop.open}
        className={cn(controlBase, controlState(isInvalid, pop.open), controlSize[size], "relative flex items-center gap-2 pl-9 pr-9 text-left", className)}
      >
        <CalendarRange size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <span className={cn("truncate", !label && "text-slate-400")}>{activePreset?.label || label || placeholder}</span>
        {(from || to) && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Clear dates"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.({ from: "", to: "" });
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={14} />
          </span>
        )}
      </button>

      {pop.open && (
        <Popover pop={pop} role="dialog" aria-label="Choose date range" className="overflow-y-auto">
          <div className="flex flex-col sm:flex-row">
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 p-2 sm:w-36 sm:flex-col sm:border-b-0 sm:border-r">
              {presets().map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => commit(p.from, p.to)}
                  className={cn(
                    "whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                    activePreset?.label === p.label ? "bg-brand-50 font-semibold text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div>
              <Calendar
                month={month}
                onMonthChange={setMonth}
                onSelect={select}
                onHover={setHover}
                isRangeStart={(d) => sameDay(d, rangeA)}
                isRangeEnd={(d) => sameDay(d, rangeB)}
                isInRange={(d) => !!rangeA && !!rangeB && d > rangeA && d < rangeB}
                isDisabled={(d) => !!maxD && d > startOfDay(maxD)}
              />
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
                <span>{draftFrom ? "Now pick the end date" : "Pick a start date"}</span>
                {(from || to) && (
                  <button type="button" onClick={() => commit(null, null)} className="rounded-md px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </Popover>
      )}
    </>
  );
}
