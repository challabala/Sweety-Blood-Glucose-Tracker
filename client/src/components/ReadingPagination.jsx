import { Button } from './ui/button';

function ReadingPagination({
  currentPage,
  totalPages,
  limit,
  onPageChange,
  onLimitChange,
  loading = false,
}) {
  const safeTotalPages = Math.max(totalPages, 1);

  return (
    <nav
      aria-label="Reading history pages"
      className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <span>Readings per page</span>
        <select
          aria-label="Readings per page"
          value={limit}
          disabled={loading}
          onChange={(event) => onLimitChange(Number(event.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-teal-600 focus:outline-none disabled:opacity-60"
        >
          {[10, 20, 50].map((pageSize) => (
            <option key={pageSize} value={pageSize}>
              {pageSize}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Previous
        </Button>
        <span aria-live="polite" className="min-w-24 text-center text-sm text-slate-600">
          {loading ? 'Loading…' : `Page ${currentPage} of ${safeTotalPages}`}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

export default ReadingPagination;
