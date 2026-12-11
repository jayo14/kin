// Original flat illustration: two tilted sheets with a checked-off plan.
// Same family as the other illustrations: light grey shapes, ink details,
// brand blue for the checks. Decorative, so hidden from screen readers.

const GREY = "#e6e6e6";
const BAR = "#d5d8cc";

// One row on the front sheet: a blue check circle and two text bars.
function Row({ y, first = false }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <circle cx="74" cy="0" r="17" fill="var(--blue)" />
      <path d="m66 0 5.5 5.5L82-5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="104" y="-11" width="110" height="9" rx="4.5" fill={first ? "var(--blue)" : BAR} />
      <rect x="104" y="4" width="140" height="9" rx="4.5" fill={first ? "var(--mint)" : BAR} />
    </g>
  );
}

export default function PlanChecklist({ className = "" }) {
  return (
    <svg viewBox="0 -30 370 370" width="370" height="370" aria-hidden="true" focusable="false" className={className}>
      {/* Back sheet */}
      <g transform="rotate(12 250 150)">
        <path d="M150 20h150l38 34v222a14 14 0 0 1-14 14H150a14 14 0 0 1-14-14V34a14 14 0 0 1 14-14Z" fill="var(--ink)" />
        <path d="M156 30h138l34 30v210a10 10 0 0 1-10 10H156a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10Z" fill={GREY} />
        <rect x="170" y="80" width="120" height="9" rx="4.5" fill={BAR} />
        <rect x="170" y="100" width="90" height="9" rx="4.5" fill={BAR} />
      </g>

      {/* Front sheet with the folded corner */}
      <g transform="rotate(-7 150 180)">
        <path d="M54 40h170l44 40v214a16 16 0 0 1-16 16H54a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16Z" fill="var(--ink)" />
        <path d="M58 50h160l40 36v204a10 10 0 0 1-10 10H58a10 10 0 0 1-10-10V60a10 10 0 0 1 10-10Z" fill="#fff" />
        <path d="M218 50v24a12 12 0 0 0 12 12h28Z" fill="var(--ink)" />
        <Row y={118} first />
        <Row y={182} />
        <Row y={246} />
      </g>

      {/* Ground and a little sparkle */}
      <path d="M20 318h320" stroke={GREY} strokeWidth="4" strokeLinecap="round" />
      <path d="M326 34c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11Z" fill="var(--mint)" />
    </svg>
  );
}
