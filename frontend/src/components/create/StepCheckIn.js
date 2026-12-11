import { ChipOption } from "@/components/ui/Chip";
import { DAY } from "@/lib/format";
import { StepHeading } from "./Field";

// Each choice sets three waits for the vault, in seconds:
//  checkInPeriod: how long you can stay quiet before your kin may ask
//  gracePeriod:   how long they wait after asking (you can still cancel)
//  fallbackWait:  after this, they can claim even if trusted people have not confirmed
export const INTERVALS = [
  { id: "30", label: "Every 30 days", checkInPeriod: 30 * DAY, gracePeriod: 7 * DAY, fallbackWait: 60 * DAY },
  { id: "60", label: "Every 60 days", checkInPeriod: 60 * DAY, gracePeriod: 7 * DAY, fallbackWait: 90 * DAY },
  { id: "90", label: "Every 90 days", checkInPeriod: 90 * DAY, gracePeriod: 14 * DAY, fallbackWait: 120 * DAY },
  { id: "demo", label: "Demo: every minute", checkInPeriod: 60, gracePeriod: 60, fallbackWait: 180 },
];

// Step 4: How often will you check in?
export default function StepCheckIn({ headingRef, intervalId, onInterval }) {
  const chosen = INTERVALS.find((option) => option.id === intervalId);

  return (
    <div className="space-y-8">
      <div>
        <StepHeading ref={headingRef}>How often will you check in?</StepHeading>
        <p className="mt-3 text-lg">One tap on &ldquo;I&apos;m Alive&rdquo; resets the clock.</p>
      </div>

      <fieldset>
        <legend className="mb-3 font-semibold">Check in</legend>
        <div className="flex flex-wrap gap-2">
          {INTERVALS.map((option) => (
            <ChipOption
              key={option.id}
              name="interval"
              value={option.id}
              checked={intervalId === option.id}
              onChange={() => onInterval(option.id)}
            >
              {option.label}
            </ChipOption>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink/75">
          If you stop checking in, your next of kin can ask for the money, then wait. Any check-in from you cancels
          that. Nothing is sent before your trusted people confirm, unless{" "}
          {chosen.id === "demo" ? "3 minutes" : `${Math.round(chosen.fallbackWait / DAY)} days`} pass.
        </p>
      </fieldset>
    </div>
  );
}
