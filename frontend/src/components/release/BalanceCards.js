import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import { formatSOL } from "@/lib/format";

function Balances({ title, vaultAmount, kinAmount, name, highlight }) {
  return (
    <div className={`flex-1 rounded-3xl p-5 ${highlight ? "bg-white shadow-soft" : "bg-sage"}`}>
      <h3 className="text-sm font-semibold text-ink/70">{title}</h3>
      <dl className="mt-3 space-y-2">
        <div className="flex justify-between gap-3">
          <dt>Vault</dt>
          <dd className="font-semibold">{formatSOL(vaultAmount)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{name}&apos;s wallet</dt>
          <dd className="font-semibold">{formatSOL(kinAmount)}</dd>
        </div>
      </dl>
    </div>
  );
}

// Before and after: real balances, read from Solana before and after the release.
export default function BalanceCards({ name, before, after }) {
  return (
    <section aria-labelledby="balances-title">
      <h2 id="balances-title" className="mb-3 text-lg font-semibold">
        Where the money went
      </h2>
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <Balances title="Before" vaultAmount={before.vault} kinAmount={before.kin} name={name} />
        <ArrowRightIcon size={24} className="mx-auto shrink-0 rotate-90 text-blue sm:rotate-0" />
        <Balances title="After" vaultAmount={after.vault} kinAmount={after.kin} name={name} highlight />
      </div>
    </section>
  );
}
