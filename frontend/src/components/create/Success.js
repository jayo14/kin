import Link from "next/link";
import DrawnCheck from "@/components/ui/DrawnCheck";

// Shown for a moment after "Lock my vault", before going to the dashboard.
// `receipt` is the confirmed transaction: { signature, explorerUrl }.
export default function Success({ headingRef, receipt, onLeave }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <DrawnCheck size={112} />
      <h1 ref={headingRef} tabIndex={-1} className="headline mt-8 text-[clamp(2rem,7vw,2.75rem)] outline-none">
        Your vault is <span className="accent">locked</span>
      </h1>
      <p className="mt-3 text-lg" aria-live="polite">
        Your people are protected. Taking you to your dashboard…
      </p>
      {receipt && (
        <a
          href={receipt.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-11 items-center font-mono text-sm underline underline-offset-4"
        >
          View the transaction on Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      <Link href="/dashboard" onClick={onLeave} className="mt-2 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4">
        Go to my dashboard now
      </Link>
    </div>
  );
}
