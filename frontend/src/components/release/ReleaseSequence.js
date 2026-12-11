// The release screen runs in the browser: it reads the vault from Solana,
// counts down, and signs each step with the next of kin's own Phantom wallet.
"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import DrawnCheck from "@/components/ui/DrawnCheck";
import ConnectWallet from "@/components/ui/ConnectWallet";
import {
  demoApprove,
  explorerUrl,
  getActivity,
  getVault,
  getWalletBalance,
  hasDemoApprovers,
  lamportsToSol,
  releaseFunds,
  requestRelease,
} from "@/lib/vault";
import { formatTimeLeft, shortAddress } from "@/lib/format";
import { useChainNow, useVault, useWallet } from "@/lib/useVault";
import PayoutCard from "./PayoutCard";
import BalanceCards from "./BalanceCards";
import ProofBox from "./ProofBox";
import FullRecord from "./FullRecord";
import ActionError from "./ActionError";
import { useOwnerName, useOwnerParam } from "./useOwnerParam";

function Panel({ title, children }) {
  return (
    <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
      <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">{title}</h1>
      <div className="mt-4 flex flex-col items-center gap-3 text-lg">{children}</div>
    </div>
  );
}

// One trusted person's row: a check that draws itself once they confirm.
function ConfirmRow({ index, address, confirmed, done }) {
  return (
    <li className="flex items-center gap-3 py-2">
      {confirmed ? (
        <DrawnCheck size={32} />
      ) : (
        <span className={`grid size-8 place-items-center rounded-full border-2 border-white/30 ${done ? "" : "waiting-dot"}`} aria-hidden="true">
          <span className="size-2 rounded-full bg-white/60" />
        </span>
      )}
      <span className="flex-1">
        <span className="block font-semibold">Trusted person {index + 1}</span>
        <span className="font-mono text-sm text-white/75">{shortAddress(address)}</span>
      </span>
      <span className="text-sm font-semibold text-white/85">
        {confirmed ? "Confirmed" : done ? "Not needed" : "Waiting…"}
      </span>
    </li>
  );
}

// For the next of kin: ask for the money, wait while trusted people confirm,
// then collect it. Open from the link the owner shared: /release?owner=<address>
export default function ReleaseSequence() {
  const owner = useOwnerParam();
  const ownerName = useOwnerName();
  const { address, ready } = useWallet();
  const { vault, loading, error: loadError, refresh } = useVault(owner || null);
  const now = useChainNow(vault);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Looks at the chain again right before acting. If the owner checked in a moment ago, stop.
  async function stillAllowed(check) {
    const fresh = await getVault(owner);
    if (fresh && check(fresh)) return true;
    await refresh();
    const stopped = new Error("The owner just checked in, so nothing was sent.");
    stopped.hint = "The money stays in the vault while they keep checking in.";
    setError(stopped);
    return false;
  }

  async function handleAsk() {
    setBusy(true);
    setError(null);
    try {
      if (!(await stillAllowed((v) => v.canRequest))) {
        setBusy(false);
        return;
      }
      await requestRelease(owner);
      await refresh();
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  }

  // Demo only: confirms for 2 random trusted people, using the demo wallet keys.
  async function handleDemoApprove() {
    setBusy(true);
    setError(null);
    try {
      await demoApprove(owner);
      await refresh();
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  }

  // Reads the real balances before and after, so the "Where the money went" card is true.
  async function handleCollect() {
    setBusy(true);
    setError(null);
    try {
      if (!(await stillAllowed((v) => v.canFinalize))) {
        setBusy(false);
        return;
      }
      const kinBefore = await getWalletBalance(address);
      const receipt = await releaseFunds(owner);
      const kinAfter = await getWalletBalance(address);
      const events = await getActivity(owner).catch(() => []);
      setResult({
        receipt,
        events,
        released: lamportsToSol(vault.totalLamports),
        before: { vault: lamportsToSol(vault.totalLamports), kin: kinBefore },
        after: { vault: 0, kin: kinAfter },
      });
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  }

  // ----- the result -----
  if (result) {
    return (
      <div className="space-y-8">
        <section aria-labelledby="released-title" className="rise-in text-center">
          <h1 id="released-title" className="headline text-[clamp(2.25rem,9vw,3.5rem)]">
            Funds released to <span className="accent marker text-blue">you</span>
          </h1>
          <p className="mt-3 text-lg">The vault did exactly what it was set up to do.</p>
        </section>
        <div className="rise-in" style={{ animationDelay: "150ms" }}>
          <PayoutCard amount={result.released} />
        </div>
        <div className="rise-in" style={{ animationDelay: "300ms" }}>
          <BalanceCards name="Your" before={result.before} after={result.after} />
        </div>
        <div className="rise-in" style={{ animationDelay: "450ms" }}>
          <ProofBox txHash={result.receipt.signature} explorerUrl={result.receipt.explorerUrl} />
        </div>
        <div className="rise-in" style={{ animationDelay: "600ms" }}>
          <FullRecord events={result.events} signature={result.receipt.signature} />
        </div>
      </div>
    );
  }

  // ----- loading and problems -----
  if (owner === null || !ready || (owner && loading && !vault)) {
    // Real words (not an empty box) so the page shows its heading in the very
    // first HTML, before any JavaScript has run.
    return (
      <div aria-busy="true" className="rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
        <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">Opening the vault, one moment…</h1>
        <p className="mt-2 text-white/85">Looking for the latest check-in and your trusted people.</p>
      </div>
    );
  }

  if (!owner) {
    return (
      <Panel title="This link is incomplete">
        <p>Ask the person who shared it to send the link again.</p>
      </Panel>
    );
  }

  if (!vault) {
    return (
      <Panel title="There's no vault here">
        <p>{loadError ? loadError.message : "It does not exist, or the money was already sent or taken back."}</p>
        <a
          href={explorerUrl("address", owner)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
        >
          Check {shortAddress(owner)} on Solana Explorer
        </a>
      </Panel>
    );
  }

  if (!address || address !== vault.kin) {
    return (
      <Panel title="Connect your wallet">
        <p>
          {address
            ? `This vault is for ${shortAddress(vault.kin)}. You are connected as ${shortAddress(address)}. Switch accounts in Phantom.`
            : `Connect the wallet ${shortAddress(vault.kin)} to continue.`}
        </p>
        <ConnectWallet />
      </Panel>
    );
  }

  // ----- the story, driven by what is really on Solana -----
  const claiming = vault.phase === "claim_pending" || vault.phase === "claim_ready";
  const opensIn = vault.claimOpensAt - now;
  const releaseIn = vault.earliestFinalizeAt === null ? 0 : vault.earliestFinalizeAt - now;
  const enough = vault.confirmations >= 2;

  return (
    <div className="space-y-8">
      <section aria-labelledby="missed-title" className="rise-in rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
        <p className="mb-2 text-sm font-semibold text-white/75">
          Vault of {ownerName && <strong>{ownerName} </strong>}
          <span className="font-mono">{shortAddress(owner)}</span>
        </p>
        <h1 id="missed-title" className="headline text-[clamp(1.75rem,7vw,2.5rem)]">
          {!claiming && opensIn > 0 ? "The owner is still checking in." : "No check-in was received."}
        </h1>

        {!claiming && opensIn > 0 && (
          <p className="mt-2 text-white/85" aria-live="polite">
            You can ask for the money in{" "}
            <span className="font-semibold tabular-nums text-white">{formatTimeLeft(opensIn)}</span>.
          </p>
        )}
        {!claiming && opensIn <= 0 && (
          <p className="mt-2 text-white/85">The check-in time has passed. You can ask for the money now.</p>
        )}
        {claiming && (
          <>
            <p className="mt-2 text-white/85" aria-live="polite">
              {vault.phase === "claim_ready"
                ? "The wait is over. You can collect the money now."
                : enough
                  ? `2 of 3 trusted people confirmed. You can collect in ${formatTimeLeft(releaseIn)}.`
                  : `Asking the trusted people to confirm… You can collect in ${formatTimeLeft(releaseIn)}, or sooner once 2 of 3 confirm.`}
            </p>
            <ul className="mt-4 divide-y divide-white/10">
              {vault.verifiers.map((verifier, i) => (
                <ConfirmRow key={verifier} index={i} address={verifier} confirmed={vault.confirmed[i]} done={enough} />
              ))}
            </ul>
          </>
        )}

        <div className="mt-6 flex flex-col items-start gap-3">
          {!claiming && (
            <Button size="lg" disabled={busy || !vault.canRequest} onClick={handleAsk}>
              {busy ? "Waiting for Phantom…" : "Ask for the money"}
            </Button>
          )}
          {claiming && !enough && hasDemoApprovers() && (
            <Button variant="outline" disabled={busy} onClick={handleDemoApprove}>
              {busy ? "Approving…" : "Demo only: approve with 2 random trusted people"}
            </Button>
          )}
          {vault.phase === "claim_ready" && (
            <Button size="lg" disabled={busy} onClick={handleCollect}>
              {busy ? "Waiting for Phantom…" : "Collect the money"}
            </Button>
          )}
          <ActionError error={error} />
        </div>
      </section>

      <p className="text-center text-ink/75">
        If the owner checks in before the money is sent, the request stops and nothing moves.
      </p>
    </div>
  );
}
