import Link from "next/link";
import DrawnCheck from "@/components/ui/DrawnCheck";

// Shown for a moment after "Lock my vault", before going to the dashboard.
export default function Success({ headingRef, onLeave }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <DrawnCheck size={112} />
      <h1 ref={headingRef} tabIndex={-1} className="headline mt-8 text-[clamp(2rem,7vw,2.75rem)] outline-none">
        Your vault is <span className="accent">locked</span>
      </h1>
      <p className="mt-3 text-lg" aria-live="polite">
        Your people are protected. Taking you to your dashboard…
      </p>
      <Link href="/dashboard" onClick={onLeave} className="mt-6 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4">
        Go to my dashboard now
      </Link>
    </div>
  );
}
