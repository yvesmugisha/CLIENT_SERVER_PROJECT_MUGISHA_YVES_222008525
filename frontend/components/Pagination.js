export default function Pagination({
  page,
  count,
  pageSize,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}) {
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const button =
    "rounded-full border border-ink/25 px-5 py-2 text-sm font-medium transition hover:bg-smoke disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="mt-8 flex items-center justify-between">
      <button onClick={onPrevious} disabled={!hasPrevious} className={button}>
        Previous
      </button>
      <span className="text-sm text-ink/60">
        Page {page} of {totalPages}
      </span>
      <button onClick={onNext} disabled={!hasNext} className={button}>
        Next
      </button>
    </div>
  );
}
