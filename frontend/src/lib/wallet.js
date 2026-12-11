// Talks to the Phantom browser wallet. Browser only: it reads window.phantom.
// No Solana library here, so the header stays small. vault.js loads the heavy
// Solana code only when a transaction needs it.

export const PHANTOM_URL = "https://phantom.app/download";

// Phantom puts its Solana wallet at window.phantom.solana.
export function getProvider() {
  if (typeof window === "undefined") return null;
  const provider = window.phantom?.solana;
  return provider?.isPhantom ? provider : null;
}

export function hasPhantom() {
  return getProvider() !== null;
}

// Opens Phantom's approval popup and returns the wallet address.
export async function connectWallet() {
  const provider = getProvider();
  if (!provider) throw new Error("Phantom is not installed.");
  const { publicKey } = await provider.connect();
  return publicKey.toString();
}

// Reconnects quietly if this site was approved before. Never opens a popup.
export async function getWallet() {
  const provider = getProvider();
  if (!provider) return null;
  if (provider.isConnected && provider.publicKey) return provider.publicKey.toString();
  try {
    const { publicKey } = await provider.connect({ onlyIfTrusted: true });
    return publicKey.toString();
  } catch {
    return null;
  }
}

export async function disconnectWallet() {
  await getProvider()?.disconnect();
}

// Calls `onChange(address | null)` when the user switches or disconnects in
// Phantom. Returns a function that stops listening.
export function watchWallet(onChange) {
  const provider = getProvider();
  if (!provider) return () => {};
  const onConnect = (publicKey) => onChange(publicKey.toString());
  const onDisconnect = () => onChange(null);
  const onAccountChanged = (publicKey) => onChange(publicKey ? publicKey.toString() : null);
  provider.on("connect", onConnect);
  provider.on("disconnect", onDisconnect);
  provider.on("accountChanged", onAccountChanged);
  return () => {
    provider.off("connect", onConnect);
    provider.off("disconnect", onDisconnect);
    provider.off("accountChanged", onAccountChanged);
  };
}

// Asks Phantom to sign a transaction. Phantom shows the approval popup.
export async function signTransaction(transaction) {
  const provider = getProvider();
  if (!provider) throw new Error("Phantom is not installed.");
  return provider.signTransaction(transaction);
}
