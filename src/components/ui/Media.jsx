import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, CloudUpload, ExternalLink, Play, X } from "lucide-react";
import { cn } from "./cn";
import { useObjectUrls } from "./hooks";

const MB = 1024 * 1024;
const fmtSize = (b) => (b >= MB ? `${(b / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/**
 * Square media thumbnail (image or video) with optional remove / "marked for removal" state.
 */
export function MediaThumb({ src, type = "image", onClick, onRemove, removed = false, removeLabel = "Remove", size = "md", caption }) {
  const isVideo = type === "video";
  const dims = size === "sm" ? "h-20 w-20" : size === "lg" ? "h-32 w-32" : "h-24 w-24";
  return (
    <div className={cn("group relative shrink-0 overflow-hidden rounded-lg border bg-slate-100 transition", dims, removed ? "border-rose-300 opacity-50" : "border-slate-200 hover:border-slate-300")}>
      <button type="button" onClick={onClick} disabled={!onClick} className="block h-full w-full">
        {isVideo ? (
          <span className="relative flex h-full w-full items-center justify-center bg-slate-900">
            {src && <video src={src} preload="metadata" muted className="absolute inset-0 h-full w-full object-cover opacity-70" />}
            <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow">
              <Play size={14} className="ml-0.5" />
            </span>
          </span>
        ) : (
          <img src={src} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        )}
      </button>
      {isVideo && <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-px text-[10px] font-medium text-white">Video</span>}
      {caption && <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3 text-[10px] text-white">{caption}</span>}
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title={removed ? "Undo remove" : removeLabel}
          aria-label={removed ? "Undo remove" : removeLabel}
          className={cn(
            "absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full shadow transition",
            removed ? "bg-rose-600 text-white" : "bg-white/90 text-slate-600 hover:bg-rose-600 hover:text-white"
          )}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

/**
 * Drag & drop / click-to-browse uploader with previews and visible rejection reasons.
 *
 *   <FileDrop files={files} onChange={setFiles} accept={["image/jpeg","image/png","video/mp4"]}
 *             maxFiles={10} maxImageMB={5} maxVideoMB={100} />
 */
export function FileDrop({
  files = [],
  onChange,
  accept = ["image/jpeg", "image/png", "image/webp"],
  multiple = true,
  maxFiles = 10,
  maxImageMB = 5,
  maxVideoMB = 100,
  title,
  hint,
  invalid,
  compact = false,
}) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [rejected, setRejected] = useState([]);
  const urls = useObjectUrls(files);

  const add = (list) => {
    const errs = [];
    const ok = [];
    Array.from(list || []).forEach((f) => {
      if (!accept.includes(f.type)) return errs.push(`${f.name}: file type not allowed`);
      const isVideo = f.type.startsWith("video/");
      const limit = (isVideo ? maxVideoMB : maxImageMB) * MB;
      if (f.size > limit) return errs.push(`${f.name}: larger than ${isVideo ? maxVideoMB : maxImageMB} MB`);
      ok.push(f);
    });
    let next = multiple ? [...files, ...ok] : ok.slice(0, 1);
    if (next.length > maxFiles) {
      errs.push(`Only ${maxFiles} file${maxFiles > 1 ? "s" : ""} allowed — extra files were skipped`);
      next = next.slice(0, maxFiles);
    }
    setRejected(errs);
    onChange(next);
    if (inputRef.current) inputRef.current.value = "";
  };

  const exts = [...new Set(accept.map((a) => a.split("/")[1].replace("quicktime", "mov").replace("x-msvideo", "avi").toUpperCase()))].join(", ");
  const hasVideo = accept.some((a) => a.startsWith("video/"));
  const defaultHint = `${exts} · images up to ${maxImageMB} MB${hasVideo ? `, videos up to ${maxVideoMB} MB` : ""}`;

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20",
          compact ? "gap-1 px-4 py-5" : "gap-2 px-6 py-8",
          drag ? "border-brand-400 bg-brand-50/60" : invalid ? "border-rose-300 bg-rose-50/30" : "border-slate-200 bg-slate-50/50 hover:border-brand-300 hover:bg-brand-50/30"
        )}
      >
        <span className={cn("inline-flex items-center justify-center rounded-full bg-white text-brand-600 shadow-sm ring-1 ring-slate-200", compact ? "h-9 w-9" : "h-11 w-11")}>
          <CloudUpload size={compact ? 17 : 20} />
        </span>
        <p className="text-sm text-slate-700">
          <span className="font-semibold text-brand-700">{title || "Click to upload"}</span> or drag and drop
        </p>
        <p className="text-xs text-slate-500">{hint || defaultHint}</p>
        <input ref={inputRef} type="file" multiple={multiple} accept={accept.join(",")} onChange={(e) => add(e.target.files)} className="hidden" />
      </div>

      {rejected.length > 0 && (
        <ul className="space-y-0.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {rejected.map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {files.map((f, i) => (
            <MediaThumb
              key={`${f.name}-${f.size}-${i}`}
              src={urls[i]}
              type={f.type?.startsWith("video/") ? "video" : "image"}
              caption={fmtSize(f.size)}
              onRemove={() => onChange(files.filter((_, j) => j !== i))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen lightbox for images / videos with keyboard arrows.
 *   items: [{ url, type: "image" | "video" }]
 */
export function MediaViewer({ items = [], index: startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const item = items[index];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setIndex((i) => Math.min(items.length - 1, i + 1));
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [items.length, onClose]);

  if (!item) return null;
  const isVideo = item.type === "video";

  return createPortal(
    <div className="fixed inset-0 z-[80] flex flex-col bg-slate-950/90 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/70" onClick={(e) => e.stopPropagation()}>
        <span className="tabular-nums">
          {index + 1} / {items.length} · {isVideo ? "Video" : "Image"}
        </span>
        <div className="flex items-center gap-1">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 transition-colors hover:bg-white/10 hover:text-white" title="Open original">
            <ExternalLink size={18} />
          </a>
          <button type="button" onClick={onClose} className="rounded-lg p-2 transition-colors hover:bg-white/10 hover:text-white" aria-label="Close">
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-16">
        {isVideo ? (
          <video key={item.url} src={item.url} controls autoPlay onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg shadow-2xl" />
        ) : (
          <img src={item.url} alt="" onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
        )}
        {index > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIndex(index - 1);
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 sm:left-4"
            aria-label="Previous"
          >
            <ChevronLeft size={22} />
          </button>
        )}
        {index < items.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIndex(index + 1);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 sm:right-4"
            aria-label="Next"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
