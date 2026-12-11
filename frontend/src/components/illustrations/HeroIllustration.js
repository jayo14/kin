// Original black-and-white illustration: a father with his arm around his son.
// Only ink and white, drawn with simple shapes. Decorative, so it's hidden
// from screen readers; the headline says it all.

const INK = "var(--ink)";

export default function HeroIllustration({ className = "" }) {
  return (
    <svg viewBox="0 0 400 430" width="400" height="430" aria-hidden="true" focusable="false" className={className}>
      <circle cx="210" cy="250" r="170" fill={INK} fillOpacity="0.05" />

      <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        {/* Father: body, neck, head */}
        <path d="M92 430V318c0-68 33-113 78-113s78 45 78 113v112Z" fill="#fff" />
        <path d="M150 207l20 28 20-28" fill="none" />
        <rect x="156" y="150" width="28" height="56" rx="6" fill="#fff" />
        <circle cx="170" cy="120" r="46" fill="#fff" />
        <path d="M124 118c0-38 21-48 46-48 28 0 46 14 46 42-11-12-26-16-46-14-20 2-36 8-46 20Z" fill={INK} />
        <path d="M128 132c2 33 22 40 42 40s40-7 42-40c-7 18-20 24-42 24s-35-6-42-24Z" fill={INK} />

        {/* Son: body */}
        <path d="M228 430v-80c0-45 24-68 57-68s57 23 57 68v80Z" fill="#fff" />

        {/* Father's arm resting on his son's shoulders (an outlined tube) */}
        <path d="M226 296c34-10 74-6 100 24" fill="none" strokeWidth="30" />
        <path d="M226 296c34-10 74-6 100 24" fill="none" stroke="#fff" strokeWidth="20" />
        <circle cx="328" cy="322" r="13" fill="#fff" />

        {/* Son: neck and head, drawn last so the arm sits behind them */}
        <rect x="273" y="240" width="24" height="44" rx="6" fill="#fff" />
        <circle cx="285" cy="228" r="36" fill="#fff" />
        <path d="M249 226c0-30 17-36 36-36 21 0 36 10 36 32-9-10-21-14-36-12-17 2-29 8-36 16Z" fill={INK} />
        <path d="M275 247q10 8 20 0" fill="none" strokeWidth="3.5" />

        {/* A small heart between them */}
        <path d="M244 160s-14-8-14-18a7 7 0 0 1 14-3 7 7 0 0 1 14 3c0 10-14 18-14 18Z" fill="#fff" strokeWidth="3.5" />
      </g>

      {/* Faces */}
      <g fill={INK}>
        <circle cx="155" cy="117" r="4" />
        <circle cx="185" cy="117" r="4" />
        <circle cx="273" cy="232" r="3.5" />
        <circle cx="297" cy="232" r="3.5" />
      </g>
      <path d="M160 160q10 6 20 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />

      {/* Sparkles */}
      <path
        d="M70 190c1 8 5 12 13 13-8 1-12 5-13 13-1-8-5-12-13-13 8-1 12-5 13-13ZM330 110c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z"
        fill="#fff"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
