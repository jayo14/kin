// The full record of what happened, in order. Uses <details>, so it opens
// without any JavaScript; the summary is styled as the blue pill button.

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function FullRecord({ vault }) {
  const { release } = vault;
  const confirmed = vault.verifiers.filter((v) => v.confirmed);
  const events = [
    { label: "Vault locked", detail: dateTime.format(vault.createdAt) },
    { label: "Last check-in", detail: dateTime.format(vault.lastCheckIn) },
    { label: "No check-in was received", detail: "The time ran out" },
    ...confirmed.map((v) => ({ label: `Confirmed by ${v.name}`, detail: v.relationship })),
    { label: "Funds released", detail: dateTime.format(release.releasedAt) },
  ];

  return (
    <details className="full-record group">
      <summary className="mx-auto flex min-h-14 w-fit cursor-pointer list-none items-center rounded-full bg-blue px-8 text-lg font-semibold text-white hover:bg-[#08649f]">
        <span className="group-open:hidden">See the full record</span>
        <span className="hidden group-open:inline">Hide the full record</span>
      </summary>
      <ol className="mt-6 space-y-0 rounded-3xl bg-white p-6 shadow-soft">
        {events.map((event, i) => (
          <li key={i} className="flex gap-4 border-t border-ink/10 py-3 first:border-t-0">
            <span className="mt-1.5 size-3 shrink-0 rounded-full bg-mint" aria-hidden="true" />
            <span>
              <span className="block font-semibold">{event.label}</span>
              <span className="text-sm text-ink/75">{event.detail}</span>
            </span>
          </li>
        ))}
        <li className="border-t border-ink/10 pt-3">
          <span className="block font-semibold">Transaction</span>
          <span className="font-mono text-sm break-all text-ink/75">{release.txHash}</span>
        </li>
      </ol>
    </details>
  );
}
