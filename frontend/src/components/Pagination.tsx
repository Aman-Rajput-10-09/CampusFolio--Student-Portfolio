import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  pageSize?: number;
  totalItems?: number;
  hasMore?: boolean;
  onPageChange: (nextPage: number) => void;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
}

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  pageSize = 12,
  totalItems,
  hasMore,
  onPageChange,
  prevLabel = "Previous",
  nextLabel = "Next",
  className = "",
}: PaginationProps) {
  const knownTotal = typeof totalItems === "number";
  const totalPages = knownTotal ? Math.max(1, Math.ceil(totalItems / pageSize)) : undefined;
  const canPrev = page > 1;
  const canNext = knownTotal ? page < (totalPages as number) : Boolean(hasMore);

  if (knownTotal && (totalPages as number) <= 1) return null;
  if (!knownTotal && !canPrev && !canNext) return null;

  const startItem = knownTotal && totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const endItem = knownTotal ? Math.min(totalItems, page * pageSize) : 0;
  const pageNumbers = totalPages ? getPageNumbers(page, totalPages) : [];

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs shadow-sm ${className}`}
    >
      <div className="text-slate-500">
        {knownTotal ? (
          <>
            Showing <span className="font-semibold text-slate-800">{startItem}–{endItem}</span> of{" "}
            <span className="font-semibold text-slate-800">{totalItems}</span>
          </>
        ) : (
          <span>
            Page <span className="font-semibold text-slate-800">{page}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {prevLabel}
        </button>

        {pageNumbers.length > 0 && (
          <div className="hidden items-center gap-1 sm:flex">
            {pageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span key={`e-${idx}`} className="px-1.5 text-slate-400">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === page ? "page" : undefined}
                  className={
                    "flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 font-semibold transition " +
                    (item === page
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")
                  }
                >
                  {item}
                </button>
              )
            )}
          </div>
        )}

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {nextLabel}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
