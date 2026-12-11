// The verify page runs in the browser: it reads the vault from Solana and
// signs the confirmation with the trusted person's own Phantom wallet.
"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import DrawnCheck from "@/components/ui/DrawnCheck";
import ConnectWallet from "@/components/ui/ConnectWallet";
import { confirmRelease } from "@/lib/vault";
import { formatSOL, shortAddress } from "@/lib/format";
import { useVault, useWallet } from "@/lib/useVault";
import ActionError from "./ActionError";
import { useOwnerName, useOwnerParam } from "./useOwnerParam";

function Panel({ title, children }) {
  return (
    <div className="rounded-3xl bg-sage p-8 text-center">
      <h1 className="headline text-3xl">{title}</h1>
      <div className="mt-4 space-y-4">{children}</div>
    </div>
  );
}

// For a trusted person: confirm that the owner cannot respond. Moves no money.
export default function VerifyFlow() {
  const owner = useOwnerParam();
  const ownerName = useOwnerName();
  const { address, ready } = useWallet();
  const { vault, loading, refresh } = useVault(owner || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await confirmRelease(owner, vault.claimId);
      setDone(true);
      await refresh();
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  }

  if (owner === null || !ready || (owner && loading && !vault)) {
    return <p className="py-16 text-center text-lg">Loading…</p>;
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
      <Panel title="No vault here">
        <p>This vault does not exist, or the money was already sent or taken back.</p>
      </Panel>
    );
  }

  const index = vault.verifiers.indexOf(address);
  if (!address || index === -1) {
    return (
      <Panel title="Connect your wallet">
        <p>
          {address
            ? `${shortAddress(address)} is not one of the trusted people for this vault. Switch accounts in Phantom.`
            : "Connect the wallet you were named with to continue."}
        </p>
        <div className="flex justify-center">
          <ConnectWallet />
        </div>
      </Panel>
    );
  }

  const claiming = vault.phase === "claim_pending" || vault.phase === "claim_ready";
  const confirmed = vault.confirmed[index];

  return (
    <div className="space-y-5 pb-16">
      <section className="rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8" aria-live="polite">
        <p className="text-sm font-semibold text-white/75">
          You are a trusted person for the vault of {ownerName && <strong>{ownerName} </strong>}
          <span className="font-mono">{shortAddress(owner)}</span>
        </p>
        <h1 className="headline mt-1 text-[clamp(2rem,7vw,2.75rem)]">
          {formatSOL(vault.balance)} is in this vault
        </h1>
        {confirmed || done ? (
          <p className="mt-4 flex items-center gap-3 text-lg">
            <DrawnCheck size={32} /> You have confirmed. This moved no money to you.
          </p>
        ) : claiming ? (
          <>
            <p className="mt-3 text-lg text-white/85">
              Confirm only if you believe the owner cannot respond. This moves no money to you.
            </p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <Button size="lg" onClick={handleConfirm} disabled={busy}>
                {busy ? "Waiting for Phantom…" : "I believe this person cannot respond"}
              </Button>
              <ActionError error={error} />
            </div>
          </>
        ) : (
          <p className="mt-3 text-lg text-white/85">
            Nothing to confirm right now. If the owner stops checking in and their next of kin asks for the money,
            you will be able to confirm here.
          </p>
        )}
      </section>

      <Card as="section">
        <h2 className="text-lg font-semibold">What confirming means</h2>
        <p className="mt-2 text-ink/85">
          Two of three trusted people must confirm before the money is released. You can never move or receive the money.
        </p>
      </Card>
    </div>
  );
}
