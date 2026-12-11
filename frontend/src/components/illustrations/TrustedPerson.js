// Original flat illustration: a woman holding up a "verified" card,
// for the security section. Light grey clothes, ink hair and shoes,
// a brand-blue check. Decorative, so hidden from screen readers.

const GREY = "#e6e6e6";
const SKIN = "#8d5a3b";
const BAR = "#d5d8cc";

export default function TrustedPerson({ className = "" }) {
  return (
    <svg viewBox="0 0 360 400" width="360" height="400" aria-hidden="true" focusable="false" className={className}>
      {/* Ground */}
      <path d="M16 388h328" stroke={GREY} strokeWidth="4" strokeLinecap="round" />

      {/* Plant in a pot */}
      <path d="M52 330c-6-30 4-52 22-62-2 22-8 42-22 62ZM60 332c10-24 30-34 48-32-10 18-26 28-48 32Z" fill="var(--mint)" />
      <path d="M40 330h44l-6 58H46Z" fill={GREY} />

      {/* Legs and shoes */}
      <rect x="150" y="300" width="22" height="80" fill={SKIN} />
      <rect x="188" y="300" width="22" height="80" fill={SKIN} />
      <path d="M140 388a14 10 0 0 1 32-10v10ZM188 388v-10a14 10 0 0 1 32 10Z" fill="var(--ink)" />

      {/* Dress */}
      <path d="M132 312 140 206c3-28 20-40 40-40s37 12 40 40l8 106Z" fill={GREY} />

      {/* Arm down by her side */}
      <path d="M146 204c-8 30-12 56-10 84" fill="none" stroke={SKIN} strokeWidth="18" strokeLinecap="round" />

      {/* Head and hair (with a bun) */}
      <rect x="171" y="140" width="18" height="30" rx="6" fill={SKIN} />
      <circle cx="160" cy="88" r="16" fill="var(--ink)" />
      <circle cx="180" cy="116" r="34" fill="var(--ink)" />
      <circle cx="186" cy="126" r="27" fill={SKIN} />
      <path d="M156 112c6-16 22-22 40-18 8 2 14 8 16 16-18-6-38-6-56 2Z" fill="var(--ink)" />

      {/* Raised arm holding the card */}
      <path d="M212 206c16 2 30-10 40-30" fill="none" stroke={SKIN} strokeWidth="18" strokeLinecap="round" />

      {/* The verified card */}
      <g transform="rotate(-12 280 130)">
        <rect x="226" y="66" width="124" height="96" rx="16" fill="var(--ink)" />
        <rect x="220" y="58" width="124" height="96" rx="16" fill="#fff" stroke="var(--ink)" strokeWidth="3" />
        <circle cx="252" cy="92" r="16" fill="var(--blue)" />
        <path d="m244 92 5.5 5.5L260 87" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="276" y="84" width="52" height="8" rx="4" fill="var(--blue)" />
        <rect x="276" y="98" width="38" height="8" rx="4" fill={BAR} />
        <rect x="236" y="124" width="92" height="8" rx="4" fill={BAR} />
      </g>
      <circle cx="254" cy="174" r="11" fill={SKIN} />
    </svg>
  );
}
