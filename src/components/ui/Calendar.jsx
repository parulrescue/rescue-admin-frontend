import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function monthGrid(month) {
  const first = startOfMonth(month);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

const NavBtn = ({ onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
  >
    {children}
  </button>
);

/**
 * Month calendar with quick month / year jumping. Pure presentational — the pickers own the value.
 *  month, onMonthChange(Date)  → which month is shown
 *  onSelect(Date)              → a day was clicked
 *  isSelected / isRangeStart / isRangeEnd / isInRange / isDisabled (Date) => bool
 *  onHover(Date | null)        → used by the range picker preview
 */
export default function Calendar({
  month,
  onMonthChange,
  onSelect,
  isSelected = () => false,
  isRangeStart = () => false,
  isRangeEnd = () => false,
  isInRange = () => false,
  isDisabled = () => false,
  onHover,
}) {
  const [mode, setMode] = useState("days"); // days | months | years
  const today = new Date();
  const year = month.getFullYear();
  const yearStart = Math.floor(year / 12) * 12;

  return (
    <div className="w-[17.5rem] select-none p-3">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between">
        <NavBtn
          label="Previous"
          onClick={() => onMonthChange(mode === "days" ? addMonths(month, -1) : new Date(year - (mode === "years" ? 12 : 1), month.getMonth(), 1))}
        >
          <ChevronLeft size={16} />
        </NavBtn>
        <button
          type="button"
          onClick={() => setMode(mode === "days" ? "months" : mode === "months" ? "years" : "days")}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
        >
          {mode === "days" && month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          {mode === "months" && year}
          {mode === "years" && `${yearStart} – ${yearStart + 11}`}
          <ChevronDown size={14} className="text-slate-400" />
        </button>
        <NavBtn
          label="Next"
          onClick={() => onMonthChange(mode === "days" ? addMonths(month, 1) : new Date(year + (mode === "years" ? 12 : 1), month.getMonth(), 1))}
        >
          <ChevronRight size={16} />
        </NavBtn>
      </div>

      {mode === "days" && (
        <>
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5" onMouseLeave={() => onHover?.(null)}>
            {monthGrid(month).map((day) => {
              const outside = day.getMonth() !== month.getMonth();
              const disabled = isDisabled(day);
              const selected = isSelected(day);
              const start = isRangeStart(day);
              const end = isRangeEnd(day);
              const inRange = isInRange(day);
              const isToday = sameDay(day, today);
              const edge = selected || start || end;
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "flex justify-center",
                    inRange && !edge && "bg-brand-50",
                    start && !end && "rounded-l-lg bg-brand-50",
                    end && !start && "rounded-r-lg bg-brand-50"
                  )}
                >
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(day)}
                    onMouseEnter={() => onHover?.(day)}
                    className={cn(
                      "relative h-9 w-9 rounded-lg text-sm tabular-nums transition-colors",
                      outside ? "text-slate-300" : "text-slate-700",
                      !edge && !disabled && "hover:bg-slate-100 hover:text-slate-900",
                      inRange && !edge && "text-brand-800",
                      edge && "bg-brand-600 font-semibold text-white hover:bg-brand-700",
                      isToday && !edge && "font-semibold text-brand-700",
                      disabled && "cursor-not-allowed opacity-30"
                    )}
                  >
                    {day.getDate()}
                    {isToday && !edge && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-500" />}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {mode === "months" && (
        <div className="grid grid-cols-3 gap-1.5 py-1">
          {MONTHS.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                onMonthChange(new Date(year, i, 1));
                setMode("days");
              }}
              className={cn(
                "h-11 rounded-lg text-sm font-medium transition-colors",
                i === month.getMonth() ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      {mode === "years" && (
        <div className="grid grid-cols-3 gap-1.5 py-1">
          {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                onMonthChange(new Date(y, month.getMonth(), 1));
                setMode("months");
              }}
              className={cn(
                "h-11 rounded-lg text-sm font-medium tabular-nums transition-colors",
                y === year ? "bg-brand-600 text-white" : y === today.getFullYear() ? "text-brand-700 hover:bg-slate-100" : "text-slate-700 hover:bg-slate-100"
              )}
            >
              {y}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
