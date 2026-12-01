import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

const HIDDEN = { position: "fixed", top: -9999, left: -9999 };

/**
 * Positioning + open/close logic shared by every floating element (Select, DatePicker, menus…).
 * The panel is portalled to <body> with `position: fixed`, so parents with overflow-hidden
 * (table cards, modals) can't clip it. Opens below the anchor, or above if there's no room.
 *
 *   const pop = usePopover({ matchWidth: true });
 *   <button ref={pop.anchorRef} onClick={pop.toggle} />
 *   {pop.open && <Popover pop={pop}>…</Popover>}
 */
export function usePopover({ align = "start", offset = 6, matchWidth = false, onClose } = {}) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState(HIDDEN);
  const anchorRef = useRef(null);
  const popRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);
  useEffect(() => {
    onCloseRef.current = onClose;
    openRef.current = open;
  });

  const close = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    onCloseRef.current?.();
  }, []);
  const toggle = useCallback(() => (open ? close() : setOpen(true)), [open, close]);

  useLayoutEffect(() => {
    if (!open) {
      setStyle(HIDDEN);
      return;
    }
    const place = () => {
      const a = anchorRef.current?.getBoundingClientRect();
      const p = popRef.current;
      if (!a || !p) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 8;
      const width = matchWidth ? a.width : undefined;
      const pw = width ?? p.offsetWidth;
      const ph = p.scrollHeight;
      const below = vh - a.bottom - offset - margin;
      const above = a.top - offset - margin;
      const up = ph > below && above > below;
      let left = align === "end" ? a.right - pw : a.left;
      left = Math.max(margin, Math.min(left, vw - pw - margin));
      setStyle({
        position: "fixed",
        left,
        width,
        maxHeight: Math.max(180, up ? above : below),
        ...(up ? { bottom: vh - a.top + offset } : { top: a.bottom + offset }),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true); // capture: also catches scrolling inside modals/tables
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align, offset, matchWidth]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (anchorRef.current?.contains(e.target) || popRef.current?.contains(e.target)) return;
      close();
    };
    // Capture phase so a popover inside a Modal closes itself without also closing the modal.
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        anchorRef.current?.focus?.();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, close]);

  return { open, setOpen, toggle, close, anchorRef, popRef, style };
}

/** The floating panel. Render only while `pop.open`. */
export function Popover({ pop, className, children, ...rest }) {
  return createPortal(
    <div
      ref={pop.popRef}
      style={pop.style}
      // React events bubble through portals to React ancestors — keep clicks inside the panel
      // from reaching e.g. a clickable table row the trigger lives in.
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "z-[60] flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop animate-pop-in",
        className
      )}
      {...rest}
    >
      {children}
    </div>,
    document.body
  );
}
