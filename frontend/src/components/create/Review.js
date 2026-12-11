import Card from "@/components/ui/Card";
import LockIcon from "@/components/icons/LockIcon";
import { familyName, formatUSDC, intervalLabel, shortAddress } from "@/lib/format";
import { StepHeading } from "./Field";

// One summary card with an "Edit" button that jumps back to that step.
function ReviewCard({ title, onEdit, children, tone = "white" }) {
  return (
    <Card as="section" tone={tone}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-blue hover:bg-sage"
        >
          Edit<span className="sr-only"> {title}</span>
        </button>
      </div>
      <div className="mt-2">{children}</div>
    </Card>
  );
}

function PersonLine({ person, extra }) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-ink/10 py-3 first:border-t-0">
      <span>
        <span className="block font-semibold">
          {person.name} <span className="font-normal text-ink/75">· {person.relationship}</span>
        </span>
        <span className="font-mono text-sm text-ink/75">{shortAddress(person.address)}</span>
      </span>
      {extra && <span className="shrink-0 font-semibold">{extra}</span>}
    </li>
  );
}

// The review screen: everything on cards before "Lock my vault".
export default function Review({ headingRef, data, onEdit }) {
  const { kin, splits, amount, verifiers, intervalSeconds, message } = data;
  const split = kin.map((p, i) => `${familyName(p)} gets ${splits[i]}%`).join(", ");

  return (
    <div className="space-y-5">
      <div>
        <StepHeading ref={headingRef}>Here&apos;s your vault</StepHeading>
        <p className="mt-3 text-lg">Take a moment to check everything before you lock it.</p>
      </div>

      <ReviewCard title="Next of kin" onEdit={() => onEdit(0)}>
        <ul>
          {kin.map((person, i) => (
            <PersonLine key={i} person={person} extra={`${splits[i]}%`} />
          ))}
        </ul>
      </ReviewCard>

      <ReviewCard title="Locked in vault" onEdit={() => onEdit(1)}>
        <p className="text-3xl font-extrabold tracking-tight">{formatUSDC(amount)}</p>
        <p className="mt-1 text-ink/80">{split}</p>
      </ReviewCard>

      <ReviewCard title="Trusted people" onEdit={() => onEdit(2)}>
        <p className="text-ink/80">2 of 3 must confirm</p>
        <ul className="mt-1">
          {verifiers.map((person, i) => (
            <PersonLine key={i} person={person} />
          ))}
        </ul>
      </ReviewCard>

      <ReviewCard title="Check-in" onEdit={() => onEdit(3)}>
        <p className="font-semibold first-letter:uppercase">{intervalLabel(intervalSeconds)}</p>
      </ReviewCard>

      <ReviewCard title="Message for my kin" onEdit={() => onEdit(3)} tone="sage">
        {message.trim() ? (
          <>
            <p className="text-lg">&ldquo;{message.trim()}&rdquo;</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink/75">
              <LockIcon size={16} /> Unlocks only after release
            </p>
          </>
        ) : (
          <p className="text-ink/75">No message. You can add one later.</p>
        )}
      </ReviewCard>
    </div>
  );
}
