import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLedgerCategories, createLedgerCategory } from "../api/ledgerCategory";
import { ChevronDown, Plus, Check, Loader2, X } from "lucide-react";
import { Badge, cn, controlBase, controlSize, controlState, useField } from "./ui";

const norm = (s) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Searchable ledger category picker.
 * Loads the full category list once (no pagination) and searches it on the frontend.
 *
 * props:
 *  value        { id, name } | null
 *  onChange     (cat | null) => void
 *  onError      (message) => void
 *  activeOnly   true  → only active categories (entry form, default)
 *               false → all non-deleted categories (list filter)
 *  includeDeleted  with activeOnly=false, also list soft-deleted categories (list filter)
 *  allowCreate  show "Create ..." when the typed name doesn't exist (default true)
 *  placeholder
 */
export default function CategorySelect({ value, onChange, onError, activeOnly = true, includeDeleted = false, allowCreate = true, placeholder = "Search or create category", className = "", invalid }) {
  const queryClient = useQueryClient();
  const field = useField();
  const isInvalid = invalid ?? field?.invalid;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const dropRef = useRef(null);
  const [pos, setPos] = useState(null);

  // Clicking outside (field + portal dropdown) commits what was typed (select exact match / auto-create)
  const commitRef = useRef(() => {});
  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current?.contains(e.target) || dropRef.current?.contains(e.target)) return;
      commitRef.current();
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Dropdown is rendered in a portal with fixed position so parents with
  // overflow-hidden / overflow-auto (table card, modal) can't clip it.
  // Opens below the field, or above it when there isn't enough room below.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      const gap = 6, margin = 8, ideal = 260;
      const below = window.innerHeight - r.bottom - gap - margin;
      const above = r.top - gap - margin;
      const openUp = below < Math.min(ideal, 160) && above > below;
      setPos({
        left: r.left,
        width: r.width,
        maxHeight: Math.max(120, Math.min(ideal, openUp ? above : below)),
        ...(openUp ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true); // capture: also catches scrolling inside modal/table
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  const { data, isLoading } = useQuery({
    queryKey: ["ledger-categories", "all", activeOnly, includeDeleted],
    queryFn: () => getLedgerCategories(activeOnly ? { active_only: "true" } : includeDeleted ? { include_deleted: "true" } : {}),
    staleTime: 60_000,
  });
  const all = useMemo(() => data?.data?.data || [], [data]);

  const q = norm(text);
  const options = useMemo(() => (q ? all.filter((o) => norm(o.name).includes(q)) : all), [all, q]);
  const exactMatch = q ? all.find((o) => norm(o.name) === q) : null;
  const canCreate = allowCreate && q.length > 0 && !exactMatch && !isLoading;

  const select = (cat) => {
    onChange(cat ? { id: cat.id, name: cat.name } : null);
    onError?.("");
    setText("");
    setOpen(false);
  };

  const createMut = useMutation({
    mutationFn: (name) => createLedgerCategory({ name }),
    onSuccess: (res) => {
      const cat = res?.data?.data;
      if (!cat?.id) return onError?.("Category created but response was invalid — please reselect");
      // Put it in this list right away so it shows as an option before the refetch lands
      queryClient.setQueryData(["ledger-categories", "all", activeOnly, includeDeleted], (old) => {
        if (!old?.data?.data) return old;
        if (old.data.data.some((o) => o.id === cat.id)) return old;
        const list = [...old.data.data, cat].sort((a, b) => a.name.localeCompare(b.name));
        return { ...old, data: { ...old.data, data: list } };
      });
      queryClient.invalidateQueries({ queryKey: ["ledger-categories"] });
      select(cat);
    },
    onError: (err) => {
      setText("");
      setOpen(false);
      onError?.(err.response?.data?.error?.message || "Failed to create category");
    },
  });

  /** Resolve the typed text: highlighted option / exact match → select it, otherwise auto-create (if allowed). */
  const commit = () => {
    if (!q) { setText(""); setOpen(false); return; }
    if (exactMatch) return select(exactMatch);
    if (canCreate && !createMut.isPending) {
      setOpen(false);
      return createMut.mutate(text.trim());
    }
    setText("");
    setOpen(false);
  };
  useEffect(() => { commitRef.current = open ? commit : () => {}; });

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0 && options[active] && (!q || !exactMatch)) return select(options[active]);
      commit();
    } else if (e.key === "Tab") {
      commit();
    } else if (e.key === "Escape") {
      if (open) e.stopPropagation();
      setText("");
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <div
        onClick={() => { setOpen(true); inputRef.current?.focus(); }}
        className={cn(controlBase, controlState(isInvalid, open), controlSize.md, "flex cursor-text items-center gap-1.5")}
      >
        <input
          ref={inputRef}
          id={field?.id}
          type="text"
          value={open ? text : value?.name || ""}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={value?.name || placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400"
        />
        {createMut.isPending && <Loader2 size={14} className="animate-spin text-brand-600" />}
        {value && !open && !createMut.isPending && (
          <button type="button" onClick={(e) => { e.stopPropagation(); select(null); }} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Clear">
            <X size={14} />
          </button>
        )}
        <ChevronDown size={16} className={cn("shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </div>

      {open && pos && createPortal(
        <div
          ref={dropRef}
          style={{ position: "fixed", left: pos.left, width: pos.width, maxHeight: pos.maxHeight, ...(pos.top !== undefined ? { top: pos.top } : { bottom: pos.bottom }) }}
          className="z-[60] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-pop animate-pop-in"
        >
          {isLoading && (
            <div className="flex items-center gap-2 px-2.5 py-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading…</div>
          )}
          {options.map((o, i) => {
            const isSel = value?.id === o.id;
            return (
              <button
                type="button"
                key={o.id}
                onMouseEnter={() => setActive(i)}
                onClick={() => select(o)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm text-slate-700",
                  i === active && "bg-slate-100 text-slate-900",
                  isSel && "font-semibold text-brand-700"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{o.name}</span>
                  {!activeOnly && o.is_delete && <Badge tone="danger" size="sm">Deleted</Badge>}
                  {!activeOnly && !o.is_delete && !o.is_active && <Badge tone="neutral" size="sm">Inactive</Badge>}
                </span>
                {isSel && <Check size={15} className="shrink-0 text-brand-600" />}
              </button>
            );
          })}
          {!isLoading && options.length === 0 && !canCreate && (
            <div className="px-2.5 py-4 text-center text-sm text-slate-400">{q ? "No matching category" : allowCreate ? "No categories yet — type to create one" : "No categories"}</div>
          )}
          {canCreate && (
            <button
              type="button"
              disabled={createMut.isPending}
              onClick={() => createMut.mutate(text.trim())}
              className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-slate-100 px-2.5 py-2 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
            >
              {createMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create “{text.trim()}”
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
