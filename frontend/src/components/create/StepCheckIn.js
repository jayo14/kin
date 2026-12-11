import { ChipOption } from "@/components/ui/Chip";
import LockIcon from "@/components/icons/LockIcon";
import { DAY } from "@/lib/format";
import { StepHeading } from "./Field";

export const INTERVALS = [
  { seconds: 30 * DAY, label: "Every 30 days" },
  { seconds: 60 * DAY, label: "Every 60 days" },
  { seconds: 90 * DAY, label: "Every 90 days" },
  { seconds: 120, label: "Demo: every 2 minutes" },
];

// Step 4: How often will you check in? Plus the message for your kin.
export default function StepCheckIn({ headingRef, intervalSeconds, message, onInterval, onMessage }) {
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
              key={option.seconds}
              name="interval"
              value={option.seconds}
              checked={intervalSeconds === option.seconds}
              onChange={() => onInterval(option.seconds)}
              className={option.seconds < DAY ? "border-2 border-dashed border-ink/30" : ""}
            >
              {option.label}
            </ChipOption>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink/75">
          If you stop checking in, your trusted people are asked to confirm. Nothing moves until 2 of them do.
        </p>
      </fieldset>

      <div className="rounded-3xl bg-sage p-6">
        <label htmlFor="message" className="block text-lg font-semibold">
          Message for my kin <span className="font-normal text-ink/70">(optional)</span>
        </label>
        <p id="message-hint" className="mt-1 flex items-center gap-2 text-sm text-ink/75">
          <LockIcon size={16} /> Only opens after release.
        </p>
        <textarea
          id="message"
          rows={4}
          maxLength={500}
          value={message}
          onChange={(e) => onMessage(e.target.value)}
          aria-describedby="message-hint"
          placeholder="Mum, this is for the shop rent. I love you."
          className="field mt-3 resize-y py-3"
        />
      </div>
    </div>
  );
}
