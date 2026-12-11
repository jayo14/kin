// Original hero illustration: your vault (a shield holding coins and the
// family tree from the logo) with the three people it protects around it.
// Decorative, so it's hidden from screen readers; the headline says it all.

function Person({ x, y, body, label, labelWidth }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="34" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
      <circle cy="-8" r="10" fill="var(--ink)" />
      <path d="M-18 22a18 16 0 0 1 36 0Z" fill={body} stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x={-labelWidth / 2} y="42" width={labelWidth} height="26" rx="13" fill="#fff" stroke="var(--ink)" strokeWidth="2.5" />
      <text y="60" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)" style={{ fontFamily: "var(--font-jakarta)" }}>
        {label}
      </text>
    </g>
  );
}

function Coin({ y }) {
  return (
    <g>
      <path d="M166 0v14a34 10 0 0 0 68 0V0" transform={`translate(0 ${y})`} fill="var(--mint)" stroke="var(--ink)" strokeWidth="4" />
      <ellipse cx="200" cy={y} rx="34" ry="10" fill="var(--mint)" stroke="var(--ink)" strokeWidth="4" />
    </g>
  );
}

export default function HeroIllustration({ className = "" }) {
  return (
    <svg viewBox="0 0 400 380" width="400" height="380" aria-hidden="true" focusable="false" className={className}>
      <circle cx="200" cy="190" r="160" fill="var(--sage)" />
      <g fill="none" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round">
        <path d="M100 118C130 112 140 130 150 150" />
        <path d="M300 104C272 100 262 118 252 138" />
        <path d="M318 268C290 276 270 262 256 246" />
      </g>
      <path d="M200 70 282 102v80c0 54-34 88-82 108-48-20-82-54-82-108v-80Z" fill="#fff" stroke="var(--ink)" strokeWidth="6" strokeLinejoin="round" />
      <path d="M200 172v-46M200 150l-24-22M200 150l24-22" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="200" cy="118" r="9" fill="var(--blue)" />
      <circle cx="173" cy="124" r="9" fill="var(--blue)" />
      <circle cx="227" cy="124" r="9" fill="var(--blue)" />
      <Coin y={226} />
      <Coin y={210} />
      <Coin y={194} />
      <Person x={72} y={110} body="var(--blue)" label="Mum" labelWidth={52} />
      <Person x={328} y={92} body="var(--mint)" label="Brother" labelWidth={72} />
      <Person x={336} y={262} body="var(--sage)" label="Wife" labelWidth={52} />
      <path d="M58 262c1 8 5 12 13 13-8 1-12 5-13 13-1-8-5-12-13-13 8-1 12-5 13-13ZM292 30c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z" fill="var(--mint)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
