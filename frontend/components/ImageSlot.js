import Pattern from "@/components/Pattern";

// Shows the photo when there is one, otherwise a pattern (with an optional
// letter). Put it inside an element with the "group" class for the hover zoom.
export default function ImageSlot({
  src,
  alt,
  tone = "ink",
  label,
  eager = false,
  className = "",
}) {
  return (
    <div className={`relative overflow-hidden bg-smoke ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <>
          <Pattern tone={tone} />
          {label && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-white font-display text-5xl font-bold text-ink">
                {label}
              </span>
            </span>
          )}
        </>
      )}
    </div>
  );
}
