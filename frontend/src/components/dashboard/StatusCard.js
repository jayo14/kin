import DrawnCheck from "@/components/ui/DrawnCheck";
import { formatTimeLeft } from "@/lib/format";
import Countdown from "./Countdown";
import AliveButton from "./AliveButton";

// The deep-green card at the top of the dashboard.
// status: "protected" | "due-soon" (time is running low: gentle mint glow, never red)
export default function StatusCard({ status, secondsLeft, announce, checkedInAt, busy, onCheckIn }) {
  const dueSoon = status === "due-soon";

  return (
    <section
      aria-labelledby="status-title"
      className={`status-card relative rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8 ${dueSoon ? "is-due" : ""}`}
    >
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-white/85">
        <span className="size-2.5 rounded-full bg-mint" aria-hidden="true" />
        Vault active
      </p>

      <h1 id="status-title" className="headline mt-3 text-[clamp(2rem,8vw,2.75rem)]">
        {dueSoon ? "Time to check in" : "You are protected"}
      </h1>
      <div className="mt-2">
        <Countdown secondsLeft={secondsLeft} />
      </div>

      {/* Calm message for screen readers: changes only now and then, not every second */}
      <p className="sr-only" aria-live="polite">
        {announce || `Next check-in in ${formatTimeLeft(secondsLeft)}.`}
      </p>

      {checkedInAt && (
        <p key={checkedInAt} className="mt-4 flex items-center gap-2 font-semibold text-white">
          <DrawnCheck size={28} /> Checked in just now
        </p>
      )}

      <div className="mt-6">
        <AliveButton onPress={onCheckIn} busy={busy} />
      </div>
    </section>
  );
}
