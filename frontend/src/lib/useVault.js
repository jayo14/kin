// Small React hooks shared by the dashboard, release and verify screens.
// They run in the browser only (they are imported by client components).

import { useCallback, useEffect, useState } from "react";
import { getVault } from "./vault";
import { getWallet, watchWallet } from "./wallet";

// The connected Phantom address, or null. Updates when the user switches account.
export function useWallet() {
  const [address, setAddress] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getWallet().then((found) => {
      setAddress(found);
      setReady(true);
    });
    return watchWallet(setAddress);
  }, []);

  return { address, ready };
}

// Reads the vault of `owner` from the chain and refreshes it every 8 seconds.
// Returns { vault, loading, error, refresh }. `vault` is null when none exists.
export function useVault(owner) {
  const [state, setState] = useState({ vault: null, loading: Boolean(owner), error: null });

  const refresh = useCallback(async () => {
    if (!owner) return;
    try {
      const vault = await getVault(owner);
      setState({ vault, loading: false, error: null });
    } catch (error) {
      setState((old) => ({ ...old, loading: false, error }));
    }
  }, [owner]);

  useEffect(() => {
    if (!owner) {
      setState({ vault: null, loading: false, error: null });
      return;
    }
    setState((old) => ({ ...old, loading: true }));
    refresh();
    const timer = setInterval(refresh, 8000);
    return () => clearInterval(timer);
  }, [owner, refresh]);

  return { ...state, refresh };
}

// Seconds on the chain's clock, ticking every second between refreshes.
// The time is read in effects, never while rendering, so pages can be prebuilt.
export function useChainNow(vault) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick(Math.floor(Date.now() / 1000));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // vault.skew is how far this computer's clock is from the chain's clock.
  const skew = vault ? vault.skew : 0;
  return tick + skew;
}
