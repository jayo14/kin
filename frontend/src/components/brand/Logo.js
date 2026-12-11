// The inheritKin logo, drawn as one inline SVG so it stays crisp at any size
// and uses the page's own Plus Jakarta Sans font for the wordmark.
//
// variant: "full"    = mark + wordmark + tagline
//          "compact" = mark + wordmark
//          "mark"    = shield-tree only
// tone:    "light"   = for ivory/white backgrounds (ink + blue)
//          "dark"    = for the deep-green footer/band (ivory + mint)
// height:  rendered height in px (width follows the shape)

const TONES = {
  light: { line: "var(--ink)", dot: "var(--blue)", kin: "var(--blue)", tag: "var(--ink)" },
  dark: { line: "var(--ivory)", dot: "var(--mint)", kin: "var(--mint)", tag: "var(--ivory)" },
};

// The 48×48 shield with a small tree inside. The trunk is you; each branch
// ends in a dot, one for each person you protect.
export function Mark({ line, dot }) {
  return (
    <g>
      <path
        d="M24 4.5 39.5 10v13.5c0 9.5-6.5 16-15.5 20-9-4-15.5-10.5-15.5-20V10Z"
        fill="none"
        stroke={line}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 36V18M24 29l-7-7M24 29l7-7"
        fill="none"
        stroke={line}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="24" cy="15.5" r="3.4" fill={dot} />
      <circle cx="15.5" cy="20.5" r="3.4" fill={dot} />
      <circle cx="32.5" cy="20.5" r="3.4" fill={dot} />
    </g>
  );
}

// viewBox sizes for each variant (measured against Plus Jakarta Sans 800).
const BOXES = {
  mark: { w: 48, h: 48 },
  compact: { w: 186, h: 48 },
  full: { w: 236, h: 62 },
};

export default function Logo({ variant = "compact", tone = "light", height = 40, className = "" }) {
  const c = TONES[tone];
  const box = BOXES[variant];
  const width = Math.round((box.w / box.h) * height);
  const font = { fontFamily: "var(--font-jakarta), system-ui, sans-serif" };

  return (
    <svg
      role="img"
      viewBox={`0 0 ${box.w} ${box.h}`}
      width={width}
      height={height}
      className={className}
    >
      <title>inheritKin</title>
      <Mark line={c.line} dot={c.dot} />
      {variant !== "mark" && (
        <text
          x="58"
          y="34"
          style={font}
          fontSize="28"
          fontWeight="800"
          letterSpacing="-0.84"
          fill={c.line}
        >
          inherit<tspan fill={c.kin}>Kin</tspan>
        </text>
      )}
      {variant === "full" && (
        <text
          x="59"
          y="56"
          style={font}
          fontSize="10.5"
          fontWeight="600"
          letterSpacing="0.1"
          fill={c.tag}
          opacity="0.8"
        >
          plan it once · protect them always
        </text>
      )}
    </svg>
  );
}
