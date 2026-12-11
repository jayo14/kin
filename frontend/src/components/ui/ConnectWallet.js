// This needs the browser: it talks to the Phantom extension, reacts to clicks,
// and listens for the user switching accounts inside Phantom.
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { connectWallet, getWallet, hasPhantom, PHANTOM_URL, watchWallet } from "@/lib/wallet";
import { shortAddress } from "@/lib/format";
import WalletIcon from "@/components/icons/WalletIcon";

const pill =
  "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-4 text-sm font-semibold hover:bg-sage";

// Connects the real Phantom wallet. Without Phantom it links to the download.
export default function ConnectWallet() {
  const [address, setAddress] = useState(null);
  const [busy, setBusy] = useState(false);
  // Assume Phantom is there while the page is prebuilt, then check in the browser.
  const installed = useSyncExternalStore(() => () => {}, hasPhantom, () => true);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    getWallet().then(setAddress);
    return watchWallet(setAddress);
  }, []);

  async function handleClick() {
    if (address || busy) return;
    setBusy(true);
    setProblem("");
    try {
      setAddress(await connectWallet());
    } catch {
      setProblem("Phantom did not connect. Try again.");
    }
    setBusy(false);
  }

  if (!installed) {
    return (
      <a href={PHANTOM_URL} target="_blank" rel="noopener noreferrer" className={pill}>
        <WalletIcon size={18} /> Get Phantom
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  return (
    <>
      <button type="button" onClick={handleClick} aria-busy={busy || undefined} className={pill}>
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
      <p className="sr-only" aria-live="polite">
        {problem}
      </p>
    </>
  );
}
