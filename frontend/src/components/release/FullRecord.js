// The full record of what happened, in order, from the vault's own history on
// Solana. Uses <details>, so it opens without any JavaScript.

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

const LABELS = {
  PlanCreated: "Vault locked",
  Deposited: "Money added",
  Withdrawn: "Money taken back",
  CheckedIn: "Check-in received",
  ClaimRequested: "Your next of kin asked for the money",
  ClaimConfirmed: "A trusted person confirmed",
  ClaimCancelled: "A request was cancelled",
  Claimed: "Funds released",
};

export default function FullRecord({ events, signature }) {
  // The API lists newest first. Show oldest first, like a story.
  const ordered = [...events].reverse();

  return (
    <details className="full-record group">
      <summary className="mx-auto flex min-h-14 w-fit cursor-pointer list-none items-center rounded-full bg-blue px-8 text-lg font-semibold text-white hover:bg-[#08649f]">
        <span className="group-open:hidden">See the full record</span>
        <span className="hidden group-open:inline">Hide the full record</span>
      </summary>
      <ol className="mt-6 space-y-0 rounded-3xl bg-white p-6 shadow-soft">
        {ordered.map((event) => (
          <li key={`${event.signature}-${event.event}`} className="flex gap-4 border-t border-ink/10 py-3 first:border-t-0">
            <span className="mt-1.5 size-3 shrink-0 rounded-full bg-mint" aria-hidden="true" />
            <span>
              <span className="block font-semibold">{LABELS[event.event] || event.event}</span>
              <span className="text-sm text-ink/75">{dateTime.format(new Date(event.block_time * 1000))}</span>
            </span>
          </li>
        ))}
        <li className="border-t border-ink/10 pt-3 first:border-t-0 first:pt-0">
          <span className="block font-semibold">Release transaction</span>
          <span className="font-mono text-sm break-all text-ink/75">{signature}</span>
        </li>
      </ol>
    </details>
  );
}
