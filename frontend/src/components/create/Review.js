import Card from "@/components/ui/Card";
import { familyName, formatSOL, shortAddress } from "@/lib/format";
import { StepHeading } from "./Field";
import { INTERVALS } from "./StepCheckIn";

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

function PersonLine({ person }) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-ink/10 py-3 first:border-t-0">
      <span>
        <span className="block font-semibold">
          {person.name} <span className="font-normal text-ink/75">· {person.relationship}</span>
        </span>
        <span className="font-mono text-sm text-ink/75">{shortAddress(person.address)}</span>
      </span>
    </li>
  );
}

// The review screen: everything on cards before "Lock my vault".
export default function Review({ headingRef, data, onEdit }) {
  const { ownerName, kin, amount, verifiers, intervalId } = data;
  const interval = INTERVALS.find((option) => option.id === intervalId);

  return (
    <div className="space-y-5">
      <div>
        <StepHeading ref={headingRef}>Here&apos;s your vault</StepHeading>
        <p className="mt-3 text-lg">Take a moment to check everything. Phantom will ask you to approve it.</p>
      </div>

      <ReviewCard title="You" onEdit={() => onEdit(0)}>
        <p className="font-semibold">{ownerName}</p>
      </ReviewCard>

      <ReviewCard title="Next of kin" onEdit={() => onEdit(0)}>
        <ul>
          <PersonLine person={kin} />
        </ul>
      </ReviewCard>

      <ReviewCard title="Locked in vault" onEdit={() => onEdit(1)}>
        <p className="text-3xl font-extrabold tracking-tight">{formatSOL(amount)}</p>
        <p className="mt-1 text-ink/80">{familyName(kin)} gets all of it.</p>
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
        <p className="font-semibold">{interval.label}</p>
      </ReviewCard>

      <p className="rounded-3xl bg-sage px-5 py-4 text-sm text-ink/80">
        This is a test on Solana devnet. It is not a legal will, relatives may dispute it, and addresses and balances
        are public.
      </p>
    </div>
  );
}
