// The ONLY file that talks to the chain.
//
// It uses the real kin program on Solana devnet, through @kin/sdk, and signs
// with the user's Phantom wallet. Money is test SOL (devnet), not USDC: the
// program keeps native SOL inside the vault account itself.
//
// Browser only. The Solana code is loaded with import() the first time it is
// needed, so pages that never touch the chain do not download it.

import { getWallet, signTransaction } from "./wallet";

export const RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";
// Optional: point the app at a differently deployed copy of the kin program.
const PROGRAM_ID = process.env.NEXT_PUBLIC_KIN_PROGRAM_ID || "";
export const API_URL = process.env.NEXT_PUBLIC_KIN_API_URL || "";
const LAMPORTS_PER_SOL = 1_000_000_000;
const LABELS_KEY = "inheritkin:labels";

// ---------- loading the Solana code ----------

let loading = null;
function load() {
  if (!loading) {
    loading = Promise.all([import("@kin/sdk"), import("@solana/web3.js")]).then(([sdk, web3]) => {
      const connection = new web3.Connection(RPC_URL, "confirmed");
      const programId = PROGRAM_ID ? new web3.PublicKey(PROGRAM_ID) : undefined;
      return { sdk, web3, connection, kin: new sdk.KinClient(connection, programId) };
    });
  }
  return loading;
}

// ---------- helpers ----------

// Turns anything thrown (wallet, network, program) into an Error with a
// sentence a person can read. The screens show error.message and error.hint.
function friendly(sdk, error) {
  const info = sdk.friendlyError(error);
  const result = new Error(info.message);
  result.name = info.name;
  result.hint = info.hint;
  return result;
}

// Signs with Phantom, sends, and waits until the network confirms.
async function send(owner, ...instructions) {
  const { sdk, web3, connection, kin } = await load();
  try {
    const payer = new web3.PublicKey(owner);
    const transaction = await kin.transaction(payer, ...instructions);
    const signed = await signTransaction(transaction);
    const signature = await connection.sendRawTransaction(signed.serialize());
    await connection.confirmTransaction(
      {
        signature,
        blockhash: transaction.recentBlockhash,
        lastValidBlockHeight: transaction.lastValidBlockHeight,
      },
      "confirmed",
    );
    return { signature, explorerUrl: sdk.explorerUrl("tx", signature) };
  } catch (error) {
    throw friendly(sdk, error);
  }
}

async function requireWallet() {
  const address = await getWallet();
  if (!address) throw new Error("Connect your wallet first.");
  return address;
}

export function solToLamports(sol) {
  return Math.round(Number(sol) * LAMPORTS_PER_SOL);
}

export function lamportsToSol(lamports) {
  return lamports / LAMPORTS_PER_SOL;
}

// A link to Solana Explorer on devnet. kind: "tx" or "address".
export function explorerUrl(kind, value) {
  return `https://explorer.solana.com/${kind}/${value}?cluster=devnet`;
}

// ---------- names ----------

// The program only knows wallet addresses. Names are kept on this device so
// the screens can say "Mum" instead of a long address.
export function getLabels() {
  try {
    return JSON.parse(window.localStorage.getItem(LABELS_KEY)) || {};
  } catch {
    return {};
  }
}

export function saveLabels(people) {
  const labels = getLabels();
  for (const person of people) {
    if (person.address) labels[person.address] = { name: person.name, relationship: person.relationship };
  }
  window.localStorage.setItem(LABELS_KEY, JSON.stringify(labels));
}

// ---------- the vault ----------

// The timer choices. Each is { checkIn, wait, fallback } in seconds.
// The program needs at least 30 seconds for check-in and wait.
export async function timerPreset(name) {
  const { sdk } = await load();
  return name === "demo" ? sdk.DEMO_TIMERS : sdk.REAL_TIMERS;
}

// Creates the vault and locks the first deposit in one transaction.
// `timers` is { checkInPeriod, gracePeriod, fallbackWait } in seconds.
export async function createVault({ kin: kinAddress, verifiers, amount, timers, people = [] }) {
  const owner = await requireWallet();
  const { sdk, web3, kin } = await load();
  let instructions;
  try {
    const ownerKey = new web3.PublicKey(owner);
    instructions = [
      await kin.createPlan({
        owner: ownerKey,
        heir: new web3.PublicKey(kinAddress),
        verifiers: verifiers.length === 3 ? verifiers.map((v) => new web3.PublicKey(v)) : undefined,
        timers,
      }),
      await kin.deposit(ownerKey, solToLamports(amount)),
    ];
  } catch (error) {
    throw friendly(sdk, error);
  }
  const result = await send(owner, ...instructions);
  saveLabels(people);
  return result;
}

// Reads a vault straight from the chain. Returns null when there is none.
// Shape: { owner, kin, verifiers, confirmed, balance, phase, ... times in seconds }
export async function getVault(ownerAddress) {
  const { sdk, web3, kin } = await load();
  try {
    const snapshot = await kin.fetchSnapshot(new web3.PublicKey(ownerAddress));
    if (!snapshot) return null;
    const { plan, timeline } = snapshot;
    const verifiers = plan.verifiers.filter((v) => !v.equals(sdk.EMPTY_KEY)).map((v) => v.toBase58());
    return {
      address: snapshot.address.toBase58(),
      owner: plan.owner.toBase58(),
      kin: plan.heir.toBase58(),
      verifiers,
      confirmed: plan.confirmed.slice(0, verifiers.length),
      claimId: plan.claimId,
      balance: lamportsToSol(snapshot.savedLamports),
      balanceLamports: snapshot.savedLamports,
      totalLamports: snapshot.totalLamports,
      checkInPeriod: plan.checkInPeriod,
      gracePeriod: plan.gracePeriod,
      fallbackWait: plan.fallbackWait,
      lastCheckIn: plan.lastCheckIn,
      phase: timeline.phase,
      confirmations: timeline.confirmations,
      claimOpensAt: timeline.claimOpensAt,
      releaseAt: timeline.releaseAt,
      fallbackAt: timeline.fallbackAt,
      earliestFinalizeAt: timeline.earliestFinalizeAt,
      canRequest: timeline.canRequest,
      canFinalize: timeline.canFinalize,
      now: snapshot.now,
      skew: snapshot.now - Math.floor(Date.now() / 1000),
    };
  } catch (error) {
    throw friendly(sdk, error);
  }
}

// 'protected' | 'due-soon' | 'expired' | 'claim-started' | 'ready'
// Turns the program's phase into the words the screens use.
export function statusOf(vault, now = Math.floor(Date.now() / 1000)) {
  if (!vault) return null;
  if (vault.phase === "claim_ready") return "ready";
  if (vault.phase === "claim_pending") return "claim-started";
  const left = vault.claimOpensAt - now;
  if (left <= 0) return "expired";
  if (left < vault.checkInPeriod * 0.2) return "due-soon";
  return "protected";
}

export async function getStatus(ownerAddress) {
  return statusOf(await getVault(ownerAddress));
}

// I'm Alive: resets the countdown and cancels any claim that was started.
export async function checkIn() {
  const owner = await requireWallet();
  const { kin, web3 } = await load();
  return send(owner, await kin.checkIn(new web3.PublicKey(owner)));
}

export async function addFunds(amount) {
  const owner = await requireWallet();
  const { kin, web3 } = await load();
  return send(owner, await kin.deposit(new web3.PublicKey(owner), solToLamports(amount)));
}

export async function withdrawFunds(amount) {
  const owner = await requireWallet();
  const { kin, web3 } = await load();
  return send(owner, await kin.withdraw(new web3.PublicKey(owner), solToLamports(amount)));
}

// Changes who receives the money. The program also clears any request in
// progress, because this counts as the owner acting. Trusted people stay the same.
export async function changeKin({ person, verifiers }) {
  const owner = await requireWallet();
  const { sdk, web3, kin } = await load();
  let instruction;
  try {
    instruction = await kin.updatePeople(
      new web3.PublicKey(owner),
      new web3.PublicKey(person.address),
      verifiers.length === 3 ? verifiers.map((v) => new web3.PublicKey(v)) : undefined,
    );
  } catch (error) {
    throw friendly(sdk, error);
  }
  const result = await send(owner, instruction);
  saveLabels([person]);
  return result;
}

// ---------- next of kin ----------

// The kin asks for the money after the check-in time has passed.
export async function requestRelease(ownerAddress) {
  const heir = await requireWallet();
  const { kin, web3 } = await load();
  return send(heir, await kin.requestClaim(new web3.PublicKey(heir), new web3.PublicKey(ownerAddress)));
}

// Sends the money to the kin once the waiting time (and 2 of 3 confirmations) allow it.
export async function releaseFunds(ownerAddress) {
  const heir = await requireWallet();
  const { kin, web3 } = await load();
  return send(heir, await kin.finalizeClaim(new web3.PublicKey(heir), new web3.PublicKey(ownerAddress)));
}

// ---------- trusted people ----------

// One trusted person confirms. This moves no money.
export async function confirmRelease(ownerAddress, claimId) {
  const verifier = await requireWallet();
  const { kin, web3 } = await load();
  return send(verifier, await kin.confirm(new web3.PublicKey(verifier), new web3.PublicKey(ownerAddress), claimId));
}

// ---------- demo only ----------

// Demo only. The private keys of the 3 demo trusted wallets come from the
// environment (NEXT_PUBLIC_DEMO_VERIFIER_KEYS, a JSON list of 64-number arrays).
// They end up in the website, so use them for throwaway devnet wallets only.
// Never put a real wallet's key here.
export function hasDemoApprovers() {
  return Boolean(process.env.NEXT_PUBLIC_DEMO_VERIFIER_KEYS);
}

// Picks 2 of the vault's trusted people at random and confirms for them, each
// signed by that person's own key. These are real transactions on devnet.
export async function demoApprove(ownerAddress) {
  const { sdk, web3, kin, connection } = await load();
  try {
    const keys = JSON.parse(process.env.NEXT_PUBLIC_DEMO_VERIFIER_KEYS || "[]").map((bytes) =>
      web3.Keypair.fromSecretKey(Uint8Array.from(bytes)),
    );
    const vault = await getVault(ownerAddress);
    if (!vault || (vault.phase !== "claim_pending" && vault.phase !== "claim_ready")) {
      throw new Error("There is no request in progress to approve.");
    }
    const open = keys.filter((key) => {
      const slot = vault.verifiers.indexOf(key.publicKey.toBase58());
      return slot !== -1 && !vault.confirmed[slot];
    });
    const needed = Math.max(0, 2 - vault.confirmations);
    if (open.length < needed) throw new Error("The demo wallets are not the trusted people of this vault.");
    const chosen = open.sort(() => Math.random() - 0.5).slice(0, needed);
    for (const key of chosen) {
      const transaction = await kin.transaction(
        key.publicKey,
        await kin.confirm(key.publicKey, new web3.PublicKey(ownerAddress), vault.claimId),
      );
      transaction.sign(key);
      const signature = await connection.sendRawTransaction(transaction.serialize());
      await connection.confirmTransaction(
        { signature, blockhash: transaction.recentBlockhash, lastValidBlockHeight: transaction.lastValidBlockHeight },
        "confirmed",
      );
    }
    return chosen.map((key) => key.publicKey.toBase58());
  } catch (error) {
    throw friendly(sdk, error);
  }
}

// ---------- balances and history ----------

// A wallet's SOL balance, to warn when there is not enough for fees.
export async function getWalletBalance(address) {
  const { web3, connection } = await load();
  return lamportsToSol(await connection.getBalance(new web3.PublicKey(address)));
}

// Past events for a vault, from the read-only API. Empty when no API is set up.
export async function getActivity(ownerAddress) {
  if (!API_URL) return [];
  const response = await fetch(`${API_URL}/plans/${ownerAddress}/activity?limit=20`);
  if (!response.ok) return [];
  return (await response.json()).events;
}

export function reminderUrl(ownerAddress) {
  return API_URL ? `${API_URL}/plans/${ownerAddress}/reminder.ics` : "";
}
