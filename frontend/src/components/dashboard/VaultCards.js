import ChevronRightIcon from "@/components/icons/ChevronRightIcon";
import LockIcon from "@/components/icons/LockIcon";
import { formatUSDC, intervalLabel, nameWithRelation, shortAddress } from "@/lib/format";

// A card that opens to show more (a plain <details>, so no JavaScript needed).
// The › chevron turns to point down when it's open.
function InfoCard({ label, value, tone = "white", children }) {
  return (
    <details className={`info-card group rounded-3xl shadow-soft ${tone === "sage" ? "bg-sage" : "bg-white"}`}>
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

function PersonRow({ person, extra }) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-ink/10 py-3 first:border-t-0">
      <span>
        <span className="block font-semibold">{person.name}</span>
        <span className="font-mono text-sm text-ink/75">{shortAddress(person.address)}</span>
      </span>
      {extra}
    </li>
  );
}

export default function VaultCards({ vault }) {
  return (
    <div className="space-y-3">
      <InfoCard label="Locked in vault" value={formatUSDC(vault.amount)}>
        <p className="text-ink/80">
          Nobody can touch it while you check in. You check in {intervalLabel(vault.intervalSeconds)}.
        </p>
      </InfoCard>

      {vault.kin.map((person, i) => (
        <InfoCard key={i} label={`Next of kin · ${person.percent}%`} value={nameWithRelation(person)}>
          <p className="text-ink/80">
            Gets {formatUSDC((vault.amount * person.percent) / 100)} if the vault is released.
          </p>
          <p className="mt-1 font-mono text-sm text-ink/75">{shortAddress(person.address)}</p>
        </InfoCard>
      ))}

      <InfoCard label="Trusted people" value="2 of 3 must confirm">
        <ul>
          {vault.verifiers.map((person, i) => (
            <PersonRow
              key={i}
              person={person}
              extra={<span className="shrink-0 text-sm text-ink/75">{person.relationship}</span>}
            />
          ))}
        </ul>
      </InfoCard>

      <InfoCard
        tone="sage"
        label="Message for my kin"
        value={
          <span className="inline-flex items-center gap-2">
            <LockIcon size={18} /> Unlocks only after release
          </span>
        }
      >
        {vault.message ? (
          <p className="rounded-2xl bg-white p-4 text-lg">&ldquo;{vault.message}&rdquo;</p>
        ) : (
          <p className="text-ink/75">No message yet.</p>
        )}
      </InfoCard>
    </div>
  );
}
