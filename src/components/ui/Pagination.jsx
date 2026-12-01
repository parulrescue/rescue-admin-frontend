import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn";
import Select from "./Select";

function pageList(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1]);
  const pages = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  pages.forEach((p, i) => {
    if (i && p - pages[i - 1] > 1) out.push("…" + p);
    out.push(p);
  });
  return out;
}

const btn =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40";

/**
 * Footer for paginated tables.
 *   <Pagination page={page} totalPages={p.total_pages} total={p.total} pageSize={limit}
 *               onPageChange={setPage} onPageSizeChange={setLimit} />
 */
export default function Pagination({ page = 1, totalPages = 1, total, pageSize, onPageChange, onPageSizeChange, pageSizeOptions = [10, 25, 50], className }) {
  const pages = Math.max(1, totalPages || 1);
  if (pages <= 1 && total == null && !onPageSizeChange) return null;

  const from = total ? (page - 1) * (pageSize || 0) + 1 : 0;
  const to = total ? Math.min(total, page * (pageSize || total)) : 0;

  return (
    <div className={cn("flex flex-col gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex items-center gap-3 text-sm text-slate-500">
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">Rows</span>
            <Select
              size="sm"
              className="w-[4.5rem]"
              value={pageSize}
              onChange={(v) => onPageSizeChange(Number(v))}
              options={pageSizeOptions.map((n) => ({ value: n, label: String(n) }))}
              aria-label="Rows per page"
            />
          </div>
        )}
        <span>
          {total != null && pageSize ? (
            total === 0 ? (
              "No results"
            ) : (
              <>
                <span className="font-medium text-slate-700">{from}–{to}</span> of <span className="font-medium text-slate-700">{total}</span>
              </>
            )
          ) : (
            <>
              Page <span className="font-medium text-slate-700">{page}</span> of <span className="font-medium text-slate-700">{pages}</span>
            </>
          )}
        </span>
      </div>

      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button type="button" className={cn(btn, "text-slate-600 hover:bg-slate-100")} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft size={16} />
          </button>
          <div className="hidden items-center gap-1 sm:flex">
            {pageList(page, pages).map((p) =>
              typeof p === "string" ? (
                <span key={p} className="px-1 text-slate-400">…</span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  aria-current={p === page ? "page" : undefined}
                  className={cn(btn, p === page ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100")}
                >
                  {p}
                </button>
              )
            )}
          </div>
          <span className="px-2 text-sm text-slate-500 sm:hidden">
            {page} / {pages}
          </span>
          <button type="button" className={cn(btn, "text-slate-600 hover:bg-slate-100")} onClick={() => onPageChange(page + 1)} disabled={page >= pages} aria-label="Next page">
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
