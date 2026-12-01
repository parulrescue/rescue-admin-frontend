import { useEffect, useState } from "react";
import { CalendarDays, Clock, X } from "lucide-react";
import { cn } from "./cn";
import { useField } from "./Field";
import { Popover, usePopover } from "./popover";
import { controlBase, controlSize, controlState } from "./Input";
import Calendar, { sameDay, startOfDay, startOfMonth } from "./Calendar";
import { formatDate, formatDateTime, parseDateValue, toDateTimeValue, toDateValue } from "../../lib/format";

const pad = (n) => String(n).padStart(2, "0");
const timeOf = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Date (or date + time) picker — replaces <input type="date|datetime-local">.
 * Value format matches the native inputs so APIs don't change:
 *   date only  → "YYYY-MM-DD"
 *   withTime   → "YYYY-MM-DDTHH:mm" (local)
 *
 *   <DatePicker value={date} onChange={setDate} />
 *   <DatePicker withTime value={dt} onChange={setDt} max={toDateValue(new Date())} />
 *
 * renderTrigger({ triggerProps, label, open }) lets you use e.g. an icon button as the trigger.
 */
export default function DatePicker({
  value,
  onChange,
  withTime = false,
  placeholder,
  min,
  max,
  clearable = true,
  disabled,
  invalid,
  size = "md",
  align = "start",
  className,
  renderTrigger,
  onClose,
  id,
}) {
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  const pop = usePopover({ align, onClose });
  const selected = parseDateValue(value);
  const minD = parseDateValue(min);
  const maxD = parseDateValue(max);
  const [month, setMonth] = useState(() => startOfMonth(selected || new Date()));
  const [time, setTime] = useState(() => (selected ? timeOf(selected) : timeOf(new Date())));

  useEffect(() => {
    if (!pop.open) return;
    setMonth(startOfMonth(selected || new Date()));
    setTime(selected ? timeOf(selected) : timeOf(new Date()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pop.open]);

  const emit = (day, t = time) => {
    if (!day) return onChange?.("");
    if (!withTime) return onChange?.(toDateValue(day));
    const [h, m] = t.split(":").map(Number);
    onChange?.(toDateTimeValue(new Date(day.getFullYear(), day.getMonth(), day.getDate(), h || 0, m || 0)));
  };

  const isDisabled = (d) => (minD && d < startOfDay(minD)) || (maxD && d > startOfDay(maxD));

  const label = selected ? (withTime ? formatDateTime(selected) : formatDate(selected)) : null;
  const ph = placeholder ?? (withTime ? "Select date & time" : "Select date");

  const triggerProps = {
    ref: pop.anchorRef,
    type: "button",
    id: id ?? field?.id,
    disabled,
    onClick: pop.toggle,
    "aria-haspopup": "dialog",
    "aria-expanded": pop.open,
    "aria-invalid": isInvalid || undefined,
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger({ triggerProps, label, open: pop.open })
      ) : (
        <button
          {...triggerProps}
          className={cn(controlBase, controlState(isInvalid, pop.open), controlSize[size], "relative flex items-center gap-2 pl-9 pr-9 text-left", className)}
        >
          <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <span className={cn("truncate", !label && "text-slate-400")}>{label || ph}</span>
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={14} />
            </span>
          )}
        </button>
      )}

      {pop.open && (
        <Popover pop={pop} role="dialog" aria-label={ph} className="overflow-y-auto">
          <Calendar
            month={month}
            onMonthChange={setMonth}
            isSelected={(d) => sameDay(d, selected)}
            isDisabled={isDisabled}
            onSelect={(d) => {
              emit(d);
              if (!withTime) pop.close();
            }}
          />

          {withTime && (
            <div className="flex items-center gap-2 border-t border-slate-100 px-3 py-2.5">
              <Clock size={15} className="text-slate-400" />
              <span className="text-sm text-slate-600">Time</span>
              <input
                type="time"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (selected && e.target.value) emit(selected, e.target.value);
                }}
                className="ml-auto h-9 rounded-lg border border-slate-200 px-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                if (withTime) {
                  setTime(timeOf(now));
                  emit(now, timeOf(now));
                } else {
                  emit(now);
                  pop.close();
                }
                setMonth(startOfMonth(now));
              }}
              disabled={isDisabled(startOfDay(new Date()))}
              className="rounded-md px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-40"
            >
              {withTime ? "Now" : "Today"}
            </button>
            <div className="flex items-center gap-1">
              {clearable && selected && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.("");
                    pop.close();
                  }}
                  className="rounded-md px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  Clear
                </button>
              )}
              {withTime && (
                <button
                  type="button"
                  onClick={() => pop.close()}
                  className="rounded-md bg-brand-600 px-3 py-1 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </Popover>
      )}
    </>
  );
}
