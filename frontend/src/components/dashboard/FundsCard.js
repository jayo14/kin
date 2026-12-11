import { useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { FieldError } from "@/components/create/Field";
import { addFunds, withdrawFunds } from "@/lib/vault";
import { formatSOL } from "@/lib/format";

// What is locked, with a small form to add or take back test SOL.
// Either one also counts as a check-in, so it cancels any claim in progress.
export default function FundsCard({ vault, onChange }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  async function run(kind) {
    const value = Number(amount);
    if (!(value > 0)) {
      setError(new Error("Enter an amount above 0."));
      return;
    }
    setBusy(kind);
    setError(null);
    setMessage("");
    try {
      await (kind === "add" ? addFunds(value) : withdrawFunds(value));
      setMessage(kind === "add" ? `Added ${formatSOL(value)}.` : `Took back ${formatSOL(value)}.`);
      setAmount("");
      await onChange();
    } catch (problem) {
      setError(problem);
    }
    setBusy(null);
  }

  return (
    <Card as="section" aria-labelledby="funds-title">
      <h2 id="funds-title" className="text-lg font-semibold">
        Locked in vault
      </h2>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatSOL(vault.balance)}</p>

      <label htmlFor="funds-amount" className="mt-5 mb-1.5 block font-semibold">
        Add or take back
      </label>
      <div className="relative">
        <input
          id="funds-amount"
          inputMode="decimal"
          placeholder="0.1"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          className="field pr-24"
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-ink/70">test SOL</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => run("add")} disabled={busy !== null}>
          {busy === "add" ? "Waiting for Phantom…" : "Add"}
        </Button>
        <Button variant="outline" onClick={() => run("take")} disabled={busy !== null}>
          {busy === "take" ? "Waiting for Phantom…" : "Take back"}
        </Button>
      </div>
      <p className="mt-3 text-sm text-ink/75">Either one also counts as a check-in.</p>
      <p className="mt-2 font-semibold" role="status">
        {message}
      </p>
      {error && (
        <div role="alert" className="mt-2">
          <FieldError message={error.message} />
          {error.hint && <p className="mt-1 pl-7 text-sm text-ink/75">{error.hint}</p>}
        </div>
      )}
    </Card>
  );
}
