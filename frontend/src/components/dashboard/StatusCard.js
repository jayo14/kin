import DrawnCheck from "@/components/ui/DrawnCheck";
import { FieldError } from "@/components/create/Field";
import { formatTimeLeft } from "@/lib/format";
import Countdown from "./Countdown";
import AliveButton from "./AliveButton";

// The words for each status. Never red: due-soon is a gentle mint glow.
//  protected / due-soon: the owner is checking in
//  expired:       the time ran out, the next of kin may ask for the money
//  claim-started: they asked; I'm Alive cancels it
//  ready:         the wait is over; I'm Alive still cancels it
function wording(status, kinName) {
  switch (status) {
    case "due-soon":
      return { title: "Time to check in", label: "Next check-in in", dot: "Vault active" };
    case "expired":
      return {
        title: "Your check-in is overdue",
        line: `${kinName} can now ask for the money. Tap I'm Alive to stay in control.`,
        dot: "Check-in overdue",
      };
    case "claim-started":
      return {
        title: `${kinName} has asked for the money`,
        line: "Tap I'm Alive to cancel it. Otherwise it is sent once the wait is over.",
        label: "Earliest release in",
        dot: "Request in progress",
      };
    case "ready":
      return {
        title: `${kinName} can collect the money now`,
        line: "Tap I'm Alive right away to stop it.",
        dot: "Request in progress",
      };
    default:
      return { title: "You are protected", label: "Next check-in in", dot: "Vault active" };
  }
}

// The deep-green card at the top of the dashboard.
export default function StatusCard({ status, kinName, secondsLeft, waitSeconds, announce, checkedInAt, busy, error, onCheckIn }) {
  const dueSoon = status === "due-soon";
  const { title, line, label, dot } = wording(status, kinName);

  return (
    <section
      aria-labelledby="status-title"
      className={`status-card relative rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8 ${dueSoon ? "is-due" : ""}`}
    >
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-white/85">
        <span className="size-2.5 rounded-full bg-mint" aria-hidden="true" />
        {dot}
      </p>

      <h1 id="status-title" className="headline mt-3 text-[clamp(2rem,8vw,2.75rem)]">
        {title}
      </h1>
      {line && <p className="mt-2 text-lg text-white/85">{line}</p>}
      {label && (
        <div className="mt-2">
          <Countdown secondsLeft={secondsLeft} label={label} />
        </div>
      )}

      {/* Calm message for screen readers: changes only now and then, not every second */}
      <p className="sr-only" aria-live="polite">
        {announce || (label ? `${label} ${formatTimeLeft(secondsLeft)}.` : title)}
      </p>

      {checkedInAt && !busy && !error && (
        <p key={checkedInAt} className="mt-4 flex items-center gap-2 font-semibold text-white">
          <DrawnCheck size={28} /> Checked in just now
        </p>
      )}

      <div className="mt-6">
        <AliveButton onPress={onCheckIn} busy={busy} waitSeconds={waitSeconds} />
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl bg-white px-4 py-3 text-ink">
          <FieldError message={error.message} />
          {error.hint && <p className="mt-1 pl-7 text-sm text-ink/75">{error.hint}</p>}
        </div>
      )}
    </section>
  );
}
