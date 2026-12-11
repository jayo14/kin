import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import CheckIcon from "@/components/icons/CheckIcon";
import { familyName, formatUSDC } from "@/lib/format";
import { StepHeading, FieldError } from "./Field";

// Step 2: How much are you locking? Amount plus a share slider per person.
export default function StepAmount({ headingRef, kin, amount, splits, errors, onAmount, onSplit, onAllToOne, onSplitEqually }) {
  const total = splits.reduce((sum, n) => sum + n, 0);
  const value = Number(amount) || 0;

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

      {kin.length > 1 ? (
        <Card className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onAllToOne}>
              All to one person
            </Button>
            <Button variant="outline" onClick={onSplitEqually}>
              Split equally
            </Button>
          </div>

          {kin.map((person, i) => (
            <div key={i}>
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <label htmlFor={`split-${i}`} className="font-semibold">
                  {familyName(person, `Person ${i + 1}`)}&apos;s share
                </label>
                <span className="text-sm text-ink/80">
                  <strong className="text-base text-ink">{splits[i]}%</strong> · {formatUSDC((value * splits[i]) / 100)}
                </span>
              </div>
              <input
                id={`split-${i}`}
                type="range"
                min="0"
                max="100"
                step="5"
                value={splits[i]}
                onChange={(e) => onSplit(i, Number(e.target.value))}
                aria-valuetext={`${splits[i]} percent`}
                className="range w-full"
              />
            </div>
          ))}

          <div aria-live="polite">
            {total === 100 ? (
              <p className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2 font-semibold">
                <CheckIcon size={18} /> Total 100%
              </p>
            ) : (
              <p className="font-semibold">
                Total is {total}%. Move the sliders until it makes 100%.
              </p>
            )}
          </div>
          <FieldError id="splits-error" message={errors.splits} />
        </Card>
      ) : (
        <p className="rounded-3xl bg-sage px-5 py-4 font-semibold">
          {familyName(kin[0], "Your kin")} gets 100%{value ? ` · ${formatUSDC(value)}` : ""}
        </p>
      )}
    </div>
  );
}
