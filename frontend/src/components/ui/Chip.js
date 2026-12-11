// Chips come in two kinds.
//
// <Chip>: a small sage label, e.g. "Live on Solana devnet".
//   tone "mint" turns it into a badge (mint fill, ink text).
//
// <ChipOption>: a pill you can pick, built on a real radio button so it works
//   with the keyboard and screen readers. The radio is visually hidden and
//   the pill shows its checked state.

const TONES = {
  sage: "bg-sage text-ink",
  mint: "bg-mint text-ink",
  white: "bg-white text-ink ring-1 ring-ink/10",
};

export default function Chip({ tone = "sage", className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ChipOption({ children, className = "", ...inputProps }) {
  return (
    <label
      className={[
        "chip-option relative inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full px-5",
        "font-semibold transition-colors duration-200",
        // The pill reads its look from the hidden radio: ink when picked.
        "bg-sage text-ink hover:bg-[#e3e6d4] has-checked:bg-ink has-checked:text-white",
        className,
      ].join(" ")}
    >
      {/* name, value, checked, onChange... are passed straight to the radio */}
      <input type="radio" className="sr-only" {...inputProps} />
      {children}
    </label>
  );
}
