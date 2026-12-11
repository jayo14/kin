// The ONLY file that talks to "the chain".
//
// Right now it is a mock: the vault lives in the browser's localStorage and
// a fake 600ms delay stands in for a network call, so loading states show.
// When the smart contract is ready, replace the body of each function with
// the real contract call. Every function already returns a Promise, so the
// screens that use them won't need to change.
//
// These functions use localStorage, so only call them from client components
// (in the browser), never from a Server Component.

const VAULT_KEY = "inheritkin:vault";
const WALLET_KEY = "inheritkin:wallet";
const FAKE_DELAY_MS = 600;

// TODO(contract): point at the real network's explorer.
const EXPLORER_TX_URL = "https://sepolia.etherscan.io/tx/";
const DEMO_TX_HASH = "0x9be2c4d17a0b3f58e6c21d9a7b4e0f13c8a65d2e97b1f04c6a3d8e5b2c7144af";

// TODO(wallet): replace with a real wallet connection.
const DEMO_WALLET = "0x2d91c4a7e8b3f05d6c1e9a2b7f4d8c3e5a6b0f17";

// Sample values for the demo (shown as a demo on test USDC, not real people).
export const DEMO_VAULT_INPUT = {
  kin: [
    { name: "Adaeze Okafor", relationship: "Mother", address: "0x7f3a5e2b9c41d8a06f3e7b2c5d9a1e4f8b609c21" },
    { name: "Chinedu Okafor", relationship: "Brother", address: "0x3c8d1a7e4b2f906c5e8a3d7b1f4c2e9a6d0b52e7" },
  ],
  splits: [70, 30],
  amount: 500,
  verifiers: [
    { name: "Ngozi Eze", relationship: "Best friend", address: "0xa41c7e9b3d5f2068e1b4c7a9d3f5e2b8c6a01d34" },
    { name: "Emeka Obi", relationship: "Pastor", address: "0x5b9e2d4f7a1c8063b5e9d2a4f7c1b8e3d6a95f18" },
    { name: "Tunde Bakare", relationship: "Cousin", address: "0xe7d3b1a9c5f2048d6e1b7c3a9f5d2e8b4c07a6b2" },
  ],
  intervalSeconds: 30 * 24 * 60 * 60,
  message: "Mum, this is for the shop rent. I love you.",
};

// ---------- private helpers ----------

function wait(ms = FAKE_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readVault() {
  try {
    return JSON.parse(window.localStorage.getItem(VAULT_KEY));
  } catch {
    return null;
  }
}

function saveVault(vault) {
  window.localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
  return vault;
}

function requireVault() {
  const vault = readVault();
  if (!vault) throw new Error("No vault yet. Create one first.");
  return vault;
}

// Works out the status from the vault data and the current time. It has no
// delay, so the countdown can call it every second.
export function statusOf(vault, now = Date.now()) {
  if (!vault) return null;
  if (vault.release) return "released";
  const left = secondsLeft(vault, now);
  if (left <= 0) return "expired";
  if (left < vault.intervalSeconds * 0.2) return "due-soon";
  return "protected";
}

// Seconds until the next check-in is due.
export function secondsLeft(vault, now = Date.now()) {
  const deadline = vault.lastCheckIn + vault.intervalSeconds * 1000;
  return (deadline - now) / 1000;
}

// ---------- the vault ----------

// TODO(contract): replace with contract call.
export async function createVault({ kin, amount, splits, verifiers, intervalSeconds, message }) {
  await wait();
  const now = Date.now();
  return saveVault({
    kin: kin.map((person, i) => ({ ...person, percent: splits[i] })),
    amount: Number(amount),
    verifiers: verifiers.map((person) => ({ ...person, confirmed: false })),
    intervalSeconds,
    message,
    createdAt: now,
    lastCheckIn: now,
    release: null,
  });
}

// TODO(contract): replace with contract call.
export async function getVault() {
  await wait();
  return readVault();
}

// I'm Alive: resets the countdown. TODO(contract): replace with contract call.
export async function checkIn() {
  await wait();
  const vault = requireVault();
  vault.lastCheckIn = Date.now();
  return saveVault(vault);
}

// 'protected' | 'due-soon' | 'expired' | 'released'
// TODO(contract): replace with contract call.
export async function getStatus() {
  await wait();
  return statusOf(readVault());
}

// Starts a short live countdown for the demo (20 seconds by default).
// TODO(contract): replace with contract call.
export async function startDemoTimer(seconds = 20) {
  await wait();
  const vault = requireVault();
  vault.intervalSeconds = seconds;
  vault.lastCheckIn = Date.now();
  return saveVault(vault);
}

// One trusted person confirms. TODO(contract): replace with contract call.
export async function confirmRelease(personIndex) {
  await wait();
  const vault = requireVault();
  vault.verifiers[personIndex].confirmed = true;
  return saveVault(vault);
}

// Sends the money to the kin once 2 of 3 trusted people have confirmed.
// Returns { txHash, explorerUrl, payouts, before, after }.
// TODO(contract): replace with contract call.
export async function releaseFunds() {
  await wait();
  const vault = requireVault();
  if (vault.release) return vault.release;

  const confirmations = vault.verifiers.filter((v) => v.confirmed).length;
  if (confirmations < 2) throw new Error("2 of 3 trusted people must confirm first.");

  const payouts = vault.kin.map((person) => ({
    ...person,
    amount: (vault.amount * person.percent) / 100,
  }));

  vault.release = {
    txHash: DEMO_TX_HASH,
    explorerUrl: EXPLORER_TX_URL + DEMO_TX_HASH,
    payouts,
    before: { vault: vault.amount, kin: payouts.map(() => 0) },
    after: { vault: 0, kin: payouts.map((p) => p.amount) },
    releasedAt: Date.now(),
  };
  saveVault(vault);
  return vault.release;
}

// Demo only: makes the check-in look missed, as if the time ran out.
// TODO(contract): not needed with the real contract (time passes on its own).
export async function simulateMissedCheckIn() {
  await wait();
  const vault = requireVault();
  vault.lastCheckIn = Date.now() - vault.intervalSeconds * 1000 - 1000;
  return saveVault(vault);
}

// Demo only: creates the sample vault (Adaeze, 500 test USDC...) in one tap.
export async function createDemoVault() {
  return createVault(DEMO_VAULT_INPUT);
}

// Clears the vault so the demo can start again. Demo only.
export async function resetVault() {
  window.localStorage.removeItem(VAULT_KEY);
}

// ---------- wallet ----------

// TODO(wallet): replace with a real wallet connection.
export async function connectWallet() {
  await wait();
  window.localStorage.setItem(WALLET_KEY, DEMO_WALLET);
  return DEMO_WALLET;
}

// TODO(wallet): read the connected account from the wallet.
export async function getWallet() {
  return window.localStorage.getItem(WALLET_KEY);
}
