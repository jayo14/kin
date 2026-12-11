import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import { familyName, formatUSDC } from "@/lib/format";

function Balances({ title, vaultAmount, payouts, amounts, highlight }) {
  return (
    <div className={`flex-1 rounded-3xl p-5 ${highlight ? "bg-white shadow-soft" : "bg-sage"}`}>
      <h3 className="text-sm font-semibold text-ink/70">{title}</h3>
      <dl className="mt-3 space-y-2">
        <div className="flex justify-between gap-3">
          <dt>Vault</dt>
          <dd className="font-semibold">{formatUSDC(vaultAmount)}</dd>
        </div>
        {payouts.map((person, i) => (
          <div key={person.address} className="flex justify-between gap-3">
            <dt>{familyName(person)}&apos;s wallet</dt>
            <dd className="font-semibold">{formatUSDC(amounts[i])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Before and after: the money moved from the vault to the kin wallets.
export default function BalanceCards({ release }) {
  const { payouts, before, after } = release;
  return (
    <section aria-labelledby="balances-title">
      <h2 id="balances-title" className="mb-3 text-lg font-semibold">
        Where the money went
      </h2>
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <Balances title="Before" vaultAmount={before.vault} payouts={payouts} amounts={before.kin} />
        <ArrowRightIcon size={24} className="mx-auto shrink-0 rotate-90 text-blue sm:rotate-0" />
        <Balances title="After" vaultAmount={after.vault} payouts={payouts} amounts={after.kin} highlight />
      </div>
    </section>
  );
}
