// This needs the browser: it reacts to a click, waits for the (pretend)
// wallet, and remembers the address in localStorage between visits.
"use client";

import { useEffect, useState } from "react";
import { connectWallet, getWallet } from "@/lib/vault";
import { shortAddress } from "@/lib/format";
import WalletIcon from "@/components/icons/WalletIcon";

// TODO(wallet): swap the fake connection in vault.js for a real wallet.
export default function ConnectWallet() {
  const [address, setAddress] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getWallet().then(setAddress);
  }, []);

  async function handleClick() {
    if (address || busy) return;
    setBusy(true);
    setAddress(await connectWallet());
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-busy={busy || undefined}
      className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-4 text-sm font-semibold hover:bg-sage"
    >
      {address ? (
        <>
          <span className="size-2.5 rounded-full bg-mint" aria-hidden="true" />
          <span className="sr-only">Connected wallet </span>
          <span className="font-mono">{shortAddress(address)}</span>
        </>
      ) : (
        <>
          <WalletIcon size={18} />
          {busy ? "Connecting…" : "Connect wallet"}
        </>
      )}
    </button>
  );
}
