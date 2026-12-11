// The dashboard runs in the browser: it reads your vault from Solana, counts
// down every second, and sends your check-in through your Phantom wallet.
// None of that can happen on the server.
"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import ConnectWallet from "@/components/ui/ConnectWallet";
import { checkIn, statusOf } from "@/lib/vault";
import { familyName, shortAddress } from "@/lib/format";
import { useChainNow, useVault, useWallet } from "@/lib/useVault";
import StatusCard from "./StatusCard";
import VaultCards from "./VaultCards";
import FundsCard from "./FundsCard";
import EditKin from "./EditKin";
import ShareCard from "./ShareCard";
import ActivityList from "./ActivityList";
import { useLabels } from "./useLabels";

function Message({ title, children }) {
  return (
    <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
      <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">{title}</h1>
      <div className="mt-4 flex flex-col items-center gap-3 text-lg">{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const { address, ready } = useWallet();
  const { vault, loading, error: loadError, refresh } = useVault(address);
  const now = useChainNow(vault);
  const labels = useLabels();
  const [busy, setBusy] = useState(false);
  const [checkedInAt, setCheckedInAt] = useState(null);
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState(null);

  async function handleCheckIn() {
    setBusy(true);
    setError(null);
    try {
      await checkIn();
      setCheckedInAt(Date.now());
      setAnnounce("Checked in. You are protected.");
      await refresh();
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  }

  // ----- loading and empty states -----
  if (!ready || (address && loading && !vault)) {
    return (
      <div aria-busy="true" className="space-y-4">
        {/* Real words (not an empty box) so the heading is in the first HTML. */}
        <div className="rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
          <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">Opening your vault, one moment…</h1>
          <p className="mt-2 text-white/85">Getting your check-in time and your people.</p>
        </div>
        <div className="h-20 animate-pulse rounded-3xl bg-white" />
        <div className="h-20 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (!address) {
    return (
      <Message title="Connect your wallet">
        <p>Connect Phantom to open your vault. Set it to Solana devnet.</p>
        <ConnectWallet />
      </Message>
    );
  }

  if (loadError && !vault) {
    return (
      <Message title="We couldn't reach Solana">
        <p>{loadError.message}</p>
        <Button onClick={refresh}>Try again</Button>
      </Message>
    );
  }

  if (!vault) {
    return (
      <Message title="You don't have a vault yet">
        <p>Plan it once, and protect them always.</p>
        <Button href="/create" size="lg">
          Create your vault
        </Button>
      </Message>
    );
  }

  // ----- the dashboard -----
  const status = statusOf(vault, now);
  const kinName = familyName(labels[vault.kin] || {}, "Your next of kin");
  const target = status === "claim-started" ? vault.earliestFinalizeAt : vault.claimOpensAt;

  // Right after a check-in the button rests: 10 seconds for the one-minute demo, 10 minutes otherwise.
  // It never rests when the check-in is overdue or a request is pending: you can always cancel that.
  const resting = status === "protected" || status === "due-soon";
  const cooldown = vault.checkInPeriod <= 60 ? 10 : 600;
  const waitSeconds = resting ? Math.max(0, vault.lastCheckIn + cooldown - now) : 0;

  return (
    <div className="space-y-6">
      <StatusCard
        status={status}
        kinName={kinName}
        secondsLeft={target - now}
        waitSeconds={waitSeconds}
        announce={announce}
        checkedInAt={checkedInAt}
        busy={busy}
        error={error}
        onCheckIn={handleCheckIn}
      />
      <VaultCards key={vault.kin} vault={vault} />
      <EditKin key={vault.kin} vault={vault} onChange={refresh} />
      <FundsCard vault={vault} onChange={refresh} />
      <ShareCard vault={vault} />
      <ActivityList owner={vault.owner} refreshKey={vault.lastCheckIn + vault.claimId + vault.totalLamports} />
      <p className="text-center text-sm text-ink/75">
        Signed in as{" "}
        {labels[address] && <strong>{labels[address].name} </strong>}
        <span className="font-mono">{shortAddress(address)}</span>. Only this wallet can check in for this vault.
      </p>
      <p className="text-center">
        <Chip>Live on Solana devnet</Chip>
      </p>
    </div>
  );
}
