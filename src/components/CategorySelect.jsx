import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLedgerCategories, createLedgerCategory } from "../api/ledgerCategory";
import { ChevronDown, Plus, Check, Loader2, X } from "lucide-react";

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
export default function CategorySelect({ value, onChange, onError, activeOnly = true, includeDeleted = false, allowCreate = true, placeholder = "Search or create category", className = "" }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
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
      const gap = 4, margin = 8, ideal = 240;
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

  /** Resolve the typed text: exact match → select it, otherwise auto-create (if allowed). */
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
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Tab") {
      commit();
    } else if (e.key === "Escape") {
      setText("");
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div
        onClick={() => { setOpen(true); inputRef.current?.focus(); }}
        className={`flex items-center w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm cursor-text transition-all ${open ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-200"}`}
      >
        <input
          ref={inputRef}
          type="text"
          value={open ? text : value?.name || ""}
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={value?.name || placeholder}
          className="flex-1 min-w-0 outline-none bg-transparent placeholder:text-slate-400"
        />
        {createMut.isPending && <Loader2 size={14} className="animate-spin text-amber-600 mr-1" />}
        {value && !open && !createMut.isPending && (
          <button type="button" onClick={(e) => { e.stopPropagation(); select(null); }} className="p-0.5 text-slate-400 hover:text-slate-600" title="Clear">
            <X size={14} />
          </button>
        )}
        <ChevronDown size={16} className="text-slate-400 ml-1 flex-shrink-0" />
      </div>

      {open && pos && createPortal(
        <div
          ref={dropRef}
          style={{ position: "fixed", left: pos.left, width: pos.width, maxHeight: pos.maxHeight, ...(pos.top !== undefined ? { top: pos.top } : { bottom: pos.bottom }) }}
          className="z-[60] bg-white border border-slate-200 rounded-xl shadow-lg overflow-auto py-1"
        >
          {isLoading && (
            <div className="px-3.5 py-2 text-sm text-slate-400 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading...</div>
          )}
          {options.map((o) => (
            <button
              type="button"
              key={o.id}
              onClick={() => select(o)}
              className="w-full flex items-center justify-between px-3.5 py-2 text-sm text-left hover:bg-amber-50 text-slate-700"
            >
              <span>
                {o.name}
                {!activeOnly && o.is_delete && <span className="ml-2 text-xs text-red-400">(deleted)</span>}
                {!activeOnly && !o.is_delete && !o.is_active && <span className="ml-2 text-xs text-slate-400">(inactive)</span>}
              </span>
              {value?.id === o.id && <Check size={14} className="text-amber-600" />}
            </button>
          ))}
          {!isLoading && options.length === 0 && !canCreate && (
            <div className="px-3.5 py-2 text-sm text-slate-400">{q ? "No matching category" : allowCreate ? "No categories yet — type to create one" : "No categories"}</div>
          )}
          {canCreate && (
            <button
              type="button"
              disabled={createMut.isPending}
              onClick={() => createMut.mutate(text.trim())}
              className="w-full flex items-center gap-2 px-3.5 py-2 text-sm text-left text-amber-700 font-medium hover:bg-amber-50 border-t border-slate-100 disabled:opacity-50"
            >
              {createMut.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Create "{text.trim()}"
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
