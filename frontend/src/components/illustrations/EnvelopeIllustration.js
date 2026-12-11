// Original envelope with a letter peeking out and a heart seal.
// Used for "Message for my kin" (and unfolds on the release screen later).
export default function EnvelopeIllustration({ className = "" }) {
  return (
    <svg viewBox="0 0 220 170" width="220" height="170" aria-hidden="true" focusable="false" className={className}>
      <rect x="20" y="58" width="180" height="100" rx="12" fill="var(--sage)" stroke="var(--ink)" strokeWidth="4" />
      <g className="envelope-letter">
        <rect x="42" y="14" width="136" height="110" rx="8" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
        <path d="M60 40h100M60 58h100M60 76h64" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M20 74 110 124l90-50v72a12 12 0 0 1-12 12H32a12 12 0 0 1-12-12Z" fill="#fff" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M110 140s-16-9-16-20a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 20-16 20Z" fill="var(--mint)" stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}
