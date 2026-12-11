// Shared wrapper for every icon: a 24×24 line icon that takes the colour of
// the text around it (currentColor). Icons are decorative by default
// (aria-hidden), so always put a real text label next to them.
export default function IconBase({ size = 24, className = "", strokeWidth = 2, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}
