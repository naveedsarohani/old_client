// =====================================================================
//  PaginationControls — visually identical to the Issues page paginator.
//  Renders ‹ 1 2 ... 9 10 › with ellipsis when there are >7 pages.
// =====================================================================

import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationControls({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  // Build the page list with ellipses.
  const pages = pageList(currentPage, totalPages);

  return (
    <nav
      className="flex items-center justify-between py-3"
      aria-label="Pagination"
      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="flex items-center gap-1 text-xs font-medium text-primary disabled:text-[#A5A6D0] disabled:cursor-not-allowed"
      >
        <ChevronLeft size={14} /> Previous
      </button>

      <ul className="flex items-center gap-1">
        {pages.map((p, idx) =>
          p === '…' ? (
            <li key={`gap-${idx}`} className="px-2 text-xs text-[#A5A6D0]">…</li>
          ) : (
            <li key={p}>
              <button
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === currentPage ? 'page' : undefined}
                className={`min-w-[28px] h-7 px-2 rounded text-xs font-medium transition-colors ${
                  p === currentPage
                    ? 'bg-primary text-white'
                    : 'text-primary hover:bg-[#EDEDFD]'
                }`}
              >
                {p}
              </button>
            </li>
          )
        )}
      </ul>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="flex items-center gap-1 text-xs font-medium text-primary disabled:text-[#A5A6D0] disabled:cursor-not-allowed"
      >
        Next <ChevronRight size={14} />
      </button>
    </nav>
  );
}

// Up to 7 visible items: 1 ... N-2 N-1 N N+1 N+2 ... LAST. Always shows
// page 1 and the last page; collapses the middle with '…' on either side.
function pageList(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const out = [1];
  const start = Math.max(2, current - 1);
  const end   = Math.min(total - 1, current + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push('…');
  out.push(total);
  return out;
}
