// Pass dark when the block sits on a black section.

export function SkeletonGrid({ count = 3, portrait = false, dark = false }) {
  const block = dark ? "bg-white/10" : "bg-smoke";
  return (
    <div
      className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div
            className={`rounded-3xl ${block} ${
              portrait ? "aspect-[3/4]" : "aspect-[4/3]"
            }`}
          />
          <div className={`mt-4 h-5 w-2/3 rounded ${block}`} />
          <div className={`mt-3 h-4 w-full rounded ${block}`} />
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ title, message, onRetry, dark = false }) {
  return (
    <div role="alert" className="rounded-2xl bg-red-50 p-6 text-red-800">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm">{message}</p>
      <button
        onClick={onRetry}
        className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition hover:bg-charcoal"
      >
        Try again
      </button>
    </div>
  );
}

export function EmptyBox({ title, message, dark = false }) {
  return (
    <div
      className={`rounded-2xl border border-dashed p-10 text-center ${
        dark ? "border-white/30" : "border-ink/25"
      }`}
    >
      <p className="font-display text-xl font-bold">{title}</p>
      <p className={`mt-2 ${dark ? "text-white/70" : "text-ink/70"}`}>
        {message}
      </p>
    </div>
  );
}
