import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { getActivity, explorerUrl } from "@/lib/vault";
import { formatSOL } from "@/lib/format";

const lamports = (n) => n / 1_000_000_000;

// Plain-words versions of what the program recorded.
const WORDS = {
  PlanCreated: () => "Vault created",
  Deposited: (d) => `Added ${formatSOL(lamports(d.amount))}`,
  Withdrawn: (d) => `Took back ${formatSOL(lamports(d.amount))}`,
  CheckedIn: () => "You checked in",
  PeopleUpdated: () => "People changed",
  ClaimCancelled: () => "A request for the money was cancelled",
  ClaimRequested: () => "Your next of kin asked for the money",
  ClaimConfirmed: (d) => `A trusted person confirmed (${d.confirmations} so far)`,
  Claimed: (d) => `Released ${formatSOL(lamports(d.amount))} to your next of kin`,
  PlanClosed: () => "Vault closed",
};

// Past events, from the read-only API. Hidden when the API is not set up.
export default function ActivityList({ owner, refreshKey }) {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    getActivity(owner).then(setEvents).catch(() => setEvents([]));
  }, [owner, refreshKey]);

  if (events.length === 0) return null;

  return (
    <Card as="section" aria-labelledby="activity-title">
      <h2 id="activity-title" className="text-lg font-semibold">
        Activity
      </h2>
      <ul className="mt-2">
        {events.map((item) => (
          <li key={`${item.signature}-${item.event}`} className="flex items-start justify-between gap-3 border-t border-ink/10 py-3 first:border-t-0">
            <span>
              <span className="block font-semibold">{(WORDS[item.event] || (() => item.event))(item.data)}</span>
              <time className="text-sm text-ink/75" dateTime={new Date(item.block_time * 1000).toISOString()}>
                {new Date(item.block_time * 1000).toLocaleString()}
              </time>
            </span>
            <ExplorerLink signature={item.signature} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ExplorerLink({ signature }) {
  return (
    <a
      href={explorerUrl("tx", signature)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center text-sm font-semibold text-blue underline underline-offset-4"
    >
      View<span className="sr-only"> transaction (opens in a new tab)</span>
    </a>
  );
}
