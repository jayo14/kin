// "Step 1 of 4" with a mint fill. The fill grows with transform: scaleX
// (not width), so the browser animates it smoothly without relayout.

// `label` replaces the "Step 1 of 4" text, e.g. "Review".
export default function ProgressBar({ step, total, label, className = "" }) {
  const fraction = Math.min(Math.max(step / total, 0), 1);

  return (
    <div className={className}>
      <p className="mb-2 text-sm font-semibold" aria-live="polite">
        {label || `Step ${step} of ${total}`}
      </p>
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={label || `Step ${step} of ${total}`}
        className="h-2 overflow-hidden rounded-full bg-sage"
      >
        <div
          className="progress-fill h-full w-full origin-left rounded-full bg-mint"
          style={{ transform: `scaleX(${fraction})` }}
        />
      </div>
    </div>
  );
}
