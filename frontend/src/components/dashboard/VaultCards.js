import ChevronRightIcon from "@/components/icons/ChevronRightIcon";
import CheckIcon from "@/components/icons/CheckIcon";
import { explorerUrl } from "@/lib/vault";
import { formatSOL, intervalLabel, shortAddress } from "@/lib/format";
import { useLabels } from "./useLabels";

// A card that opens to show more (a plain <details>, so no JavaScript needed).
// The › chevron turns to point down when it's open.
function InfoCard({ label, value, children }) {
  return (
    <details className="info-card group rounded-3xl bg-white shadow-soft">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-6 py-4">
        <span>
          <span className="block text-sm font-semibold text-ink/70">{label}</span>
          <span className="block text-lg font-semibold">{value}</span>
        </span>
        <ChevronRightIcon size={22} className="shrink-0 transition-transform group-open:rotate-90" />
      </summary>
      <div className="px-6 pb-5">{children}</div>
    </details>
  );
}

function PersonRow({ address, label, extra }) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-ink/10 py-3 first:border-t-0">
      <span>
        <span className="block font-semibold">{label ? label.name : "Wallet"}</span>
        <span className="font-mono text-sm text-ink/75">{shortAddress(address)}</span>
      </span>
      {extra}
    </li>
  );
}

// The real vault, read from Solana. Names come from this device (the chain stores addresses only).
export default function VaultCards({ vault }) {
  const labels = useLabels();
  const kinLabel = labels[vault.kin];
  const claiming = vault.phase === "claim_pending" || vault.phase === "claim_ready";

  return (
    <div className="space-y-3">
      <InfoCard label="Locked in vault" value={formatSOL(vault.balance)}>
        <p className="text-ink/80">
          Nobody can touch it while you check in. You check in {intervalLabel(vault.checkInPeriod)}.
        </p>
        <a
          href={explorerUrl("address", vault.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
        >
          View the vault on Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </InfoCard>

      <InfoCard
        label={`Next of kin${kinLabel ? ` · ${kinLabel.relationship}` : ""}`}
        value={kinLabel ? kinLabel.name : shortAddress(vault.kin)}
      >
        <p className="text-ink/80">Gets {formatSOL(vault.balance)} if the vault is released.</p>
        <p className="mt-1 font-mono text-sm text-ink/75">{shortAddress(vault.kin)}</p>
      </InfoCard>

      <InfoCard label="Trusted people" value="2 of 3 must confirm">
        <ul>
          {vault.verifiers.map((address, i) => (
            <PersonRow
              key={address}
              address={address}
              label={labels[address]}
              extra={
                claiming && vault.confirmed[i] ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mint px-3 py-1 text-sm font-semibold">
                    <CheckIcon size={16} /> Confirmed
                  </span>
                ) : (
                  <span className="shrink-0 text-sm text-ink/75">{labels[address]?.relationship}</span>
                )
              }
            />
          ))}
        </ul>
      </InfoCard>
    </div>
  );
}
