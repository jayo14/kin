import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import CheckIcon from "@/components/icons/CheckIcon";
import { familyName, formatUSDC } from "@/lib/format";
import { StepHeading, FieldError } from "./Field";
import SplitSummary from "./SplitSummary";

// Step 2: How much are you locking, and how much does each person get?
// The shares start empty: the user types them in (or taps a preset).
export default function StepAmount({ headingRef, kin, amount, splits, errors, onAmount, onSplit, onAllToOne, onSplitEqually }) {
  const value = Number(amount) || 0;
  const answered = splits.filter((share) => share !== "");
  const total = answered.reduce((sum, n) => sum + Number(n), 0);
  const allAnswered = answered.length === splits.length;

  return (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef}>How much are you locking?</StepHeading>
        <p className="mt-3 text-lg">This is test USDC for the demo. No real money moves.</p>
      </div>

      <Card>
        <label htmlFor="amount" className="mb-1.5 block font-semibold">
          Amount
        </label>
        <div className="relative">
          <input
            id="amount"
            inputMode="decimal"
            placeholder="500"
            value={amount}
            onChange={(e) => onAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? "amount-error" : undefined}
            className="field pr-28 text-2xl font-semibold"
          />
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-ink/70">
            test USDC
          </span>
        </div>
        <FieldError id="amount-error" message={errors.amount} />
      </Card>

      <Card className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold">How much does each person get?</h2>
          <p className="text-ink/75">Type a percentage for each person. Together they must make 100%.</p>
        </div>

        {kin.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onAllToOne}>
              All to {familyName(kin[0], "person 1")}
            </Button>
            <Button variant="outline" size="sm" onClick={onSplitEqually}>
              Split equally
            </Button>
          </div>
        )}

        {kin.map((person, i) => {
          const id = `split-${i}`;
          const error = errors[id];
          return (
            <div key={i}>
              <label htmlFor={id} className="mb-1.5 block font-semibold">
                {familyName(person, `Person ${i + 1}`)}&apos;s share
                {person.name && <span className="font-normal text-ink/70"> · {person.name}</span>}
              </label>
              <div className="flex items-center gap-3">
                <div className="relative w-32 shrink-0">
                  <input
                    id={id}
                    inputMode="numeric"
                    placeholder="0"
                    maxLength={3}
                    value={splits[i]}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      onSplit(i, digits === "" ? "" : String(Math.min(Number(digits), 100)));
                    }}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className="field pr-10 text-lg font-semibold"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center font-semibold text-ink/70">
                    %
                  </span>
                </div>
                {splits[i] !== "" && value > 0 && (
                  <span className="text-ink/80">{formatUSDC((value * Number(splits[i])) / 100)}</span>
                )}
              </div>
              <FieldError id={`${id}-error`} message={error} />
            </div>
          );
        })}

        <div aria-live="polite">
          {allAnswered && total === 100 && (
            <p className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2 font-semibold">
              <CheckIcon size={18} /> Total 100%
            </p>
          )}
          {answered.length > 0 && total !== 100 && !errors.splits && (
            <p className="font-semibold">
              So far that&apos;s {total}%. {total > 100 ? "That's more than" : "It needs to make"} 100%.
            </p>
          )}
        </div>
        <FieldError id="splits-error" message={errors.splits} />
      </Card>

      <SplitSummary kin={kin} splits={splits} />
    </div>
  );
}
