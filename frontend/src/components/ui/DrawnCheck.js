// A mint circle with a checkmark that draws itself (CSS stroke-dashoffset).
// Decorative: put the words ("Your vault is locked") next to it.
export default function DrawnCheck({ size = 96, className = "" }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <circle cx="48" cy="48" r="44" fill="var(--mint)" className="check-pop" />
      <path
        d="M28 49.5 42 63l27-29"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
        className="check-draw"
      />
    </svg>
  );
}
