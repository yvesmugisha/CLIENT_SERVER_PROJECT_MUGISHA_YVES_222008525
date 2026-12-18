import { useId } from "react";

const TONES = {
  ink: { bg: "#0a0a0a", a: "#c9a24b", b: "#ffffff" },
  gold: { bg: "#c9a24b", a: "#0a0a0a", b: "#ffffff" },
  charcoal: { bg: "#1c1c1c", a: "#e6cb82", b: "#c9a24b" },
};

// A geometric pattern that fills its parent. Shown wherever a photo is missing.
export default function Pattern({ tone = "ink" }) {
  const id = `pattern-${useId().replace(/:/g, "")}`;
  const t = TONES[tone] || TONES.ink;

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill={t.bg} />
          <polygon
            points="24,3 45,24 24,45 3,24"
            fill="none"
            stroke={t.a}
            strokeWidth="2"
          />
          <polygon
            points="24,12 36,24 24,36 12,24"
            fill="none"
            stroke={t.b}
            strokeWidth="2"
          />
          <polygon points="24,19 29,24 24,29 19,24" fill={t.a} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
