// Original flat illustration: a father with his hand on his son's shoulder,
// the son holding a heart. Same family as the other illustrations: light grey
// shapes, ink hair and shoes, brand blue and mint as accents.
// Decorative, so it's hidden from screen readers; the headline says it all.

const GREY = "#e6e6e6";
const SKIN = "#7a4a2e";
const SKIN_SON = "#8d5a3b";
const INK = "var(--ink)";

export default function HeroIllustration({ className = "" }) {
  return (
    <svg viewBox="0 0 400 430" width="400" height="430" aria-hidden="true" focusable="false" className={className}>
      {/* Ground, plant and sparkles */}
      <path d="M16 410h368" stroke={GREY} strokeWidth="4" strokeLinecap="round" />
      <path d="M50 352c-7-34 5-60 26-72-2 26-10 50-26 72ZM58 354c12-28 34-40 56-37-12 21-30 33-56 37Z" fill="var(--mint)" />
      <path d="M36 352h50l-7 58H43Z" fill={GREY} />
      <path d="M330 70c1 8 5 12 13 13-8 1-12 5-13 13-1-8-5-12-13-13 8-1 12-5 13-13ZM96 120c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z" fill="var(--mint)" />

      {/* Father: legs and shoes */}
      <rect x="146" y="300" width="22" height="104" fill={INK} />
      <rect x="180" y="300" width="22" height="104" fill={INK} />
      <path d="M132 410a16 11 0 0 1 36-11v11ZM180 410v-11a16 11 0 0 1 36 11Z" fill={INK} />

      {/* Father: arm by his side (sleeve, then hand) */}
      <path d="M136 200c-6 26-8 52-6 80" fill="none" stroke={GREY} strokeWidth="24" strokeLinecap="round" />
      <circle cx="130" cy="292" r="11" fill={SKIN} />

      {/* Father: shirt */}
      <path d="M128 312 132 198c2-30 20-44 42-44s40 14 42 44l4 114Z" fill={GREY} />
      <path d="M160 156l14 18 14-18Z" fill="#fff" />

      {/* Father: head, hair, beard */}
      <rect x="164" y="128" width="20" height="32" rx="6" fill={SKIN} />
      <circle cx="174" cy="104" r="32" fill={SKIN} />
      <path d="M142 100c0-26 14-38 34-38 18 0 32 10 32 32-10-8-24-12-40-10-12 2-20 8-26 16Z" fill={INK} />
      <path d="M146 108c2 22 14 32 28 32s26-10 28-32c-6 10-16 14-28 14s-22-4-28-14Z" fill={INK} />

      {/* Son: legs and shoes */}
      <rect x="272" y="330" width="17" height="74" fill={INK} />
      <rect x="296" y="330" width="17" height="74" fill={INK} />
      <path d="M260 410a13 9 0 0 1 29-9v9ZM296 410v-9a13 9 0 0 1 29 9Z" fill={INK} />

      {/* Son: top, head and hair */}
      <path d="M256 338 260 268c2-22 14-32 32-32s30 10 32 32l4 70Z" fill="var(--mint)" />
      <rect x="284" y="214" width="16" height="26" rx="5" fill={SKIN_SON} />
      <circle cx="292" cy="200" r="25" fill={SKIN_SON} />
      <path d="M267 198c0-22 12-30 26-30 15 0 25 8 25 26-8-7-18-9-30-8-9 1-16 5-21 12Z" fill={INK} />

      {/* Son: arm holding a blue heart */}
      <path d="M318 262c8 14 10 24 4 36" fill="none" stroke={SKIN_SON} strokeWidth="14" strokeLinecap="round" />
      <path d="M330 300s-22-12-22-28a11 11 0 0 1 22-5 11 11 0 0 1 22 5c0 16-22 28-22 28Z" fill="var(--blue)" />

      {/* Father's arm reaching to his son's shoulder, drawn last so it sits on top */}
      <path d="M212 200c18 18 34 32 48 44" fill="none" stroke={GREY} strokeWidth="24" strokeLinecap="round" />
      <circle cx="266" cy="250" r="11" fill={SKIN} />
    </svg>
  );
}
