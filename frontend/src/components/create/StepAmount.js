import Card from "@/components/ui/Card";
import { familyName, formatSOL } from "@/lib/format";
import { StepHeading, FieldError } from "./Field";

// Step 2: How much are you locking? Test SOL on Solana devnet.
export default function StepAmount({ headingRef, kin, amount, balance, errors, onAmount }) {
  const value = Number(amount) || 0;

  return (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef}>How much are you locking?</StepHeading>
        <p className="mt-3 text-lg">This is test SOL on Solana devnet. It has no real value.</p>
      </div>

      <Card>
        <label htmlFor="amount" className="mb-1.5 block font-semibold">
          Amount
        </label>
        <div className="relative">
          <input
            id="amount"
            inputMode="decimal"
            placeholder="0.5"
            value={amount}
            onChange={(e) => onAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? "amount-error" : "amount-hint"}
            className="field pr-28 text-2xl font-semibold"
          />
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-ink/70">
            test SOL
          </span>
        </div>
        <p id="amount-hint" className="mt-2 text-sm text-ink/75">
          {balance === null
            ? "Connect your wallet to see your balance."
            : `Your wallet has ${formatSOL(balance)}.`}
        </p>
        <FieldError id="amount-error" message={errors.amount} />
      </Card>

      <p className="rounded-3xl bg-sage px-5 py-4 font-semibold">
        {familyName(kin, "Your kin")} gets all of it{value ? ` · ${formatSOL(value)}` : ""}
      </p>
    </div>
  );
}
