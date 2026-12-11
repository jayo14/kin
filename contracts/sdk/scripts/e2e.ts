/**
 * Live end-to-end run against a real cluster (a local test validator by
 * default) and, if KIN_API_URL is set, the FastAPI service.
 *
 *   solana-test-validator --reset --bpf-program <PROGRAM_ID> ../target/deploy/kin.so
 *   KIN_RPC_URL=http://127.0.0.1:8899 KIN_API_URL=http://127.0.0.1:8000 npm run e2e
 *
 * Uses the shortest allowed timers (30 s), so it takes about 2 minutes.
 */
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
  type TransactionInstruction,
} from "@solana/web3.js";
import { KinClient, friendlyError, type Timers } from "../src/index.ts";

const RPC = process.env.KIN_RPC_URL ?? "http://127.0.0.1:8899";
const API = process.env.KIN_API_URL;
const TIMERS: Timers = { checkInPeriod: 30, gracePeriod: 30, fallbackWait: 60 };

const connection = new Connection(RPC, "confirmed");
const kin = new KinClient(connection);
const owner = Keypair.generate();
const heir = Keypair.generate();
const verifiers = [Keypair.generate(), Keypair.generate(), Keypair.generate()];

function step(text: string) {
  console.log(`\n▸ ${text}`);
}

async function fund(key: PublicKey, sol: number) {
  const sig = await connection.requestAirdrop(key, sol * LAMPORTS_PER_SOL);
  await connection.confirmTransaction(sig, "confirmed");
}

async function send(signer: Keypair, ix: Promise<TransactionInstruction>) {
  const tx = await kin.transaction(signer.publicKey, await ix);
  return sendAndConfirmTransaction(connection, tx, [signer], { commitment: "confirmed" });
}

async function expectError(signer: Keypair, ix: Promise<TransactionInstruction>, name: string) {
  try {
    await send(signer, ix);
  } catch (err) {
    const friendly = friendlyError(err);
    if (friendly.name !== name) throw new Error(`expected ${name}, got ${friendly.name}: ${err}`);
    console.log(`  refused as expected: ${friendly.message}`);
    return;
  }
  throw new Error(`expected ${name}, but the transaction succeeded`);
}

async function clusterNow(): Promise<number> {
  const snap = await kin.fetchSnapshot(owner.publicKey);
  if (snap) return snap.now;
  const slot = await connection.getSlot();
  return (await connection.getBlockTime(slot)) ?? Math.floor(Date.now() / 1000);
}

async function waitUntil(unix: number) {
  process.stdout.write(`  waiting for cluster time ${unix}`);
  while ((await clusterNow()) < unix) {
    process.stdout.write(".");
    await new Promise((r) => setTimeout(r, 2_000));
  }
  console.log(" done");
}

async function api(path: string, expectPhase?: string) {
  if (!API) return;
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`API ${path}: ${res.status} ${await res.text()}`);
  if (!expectPhase) return res;
  const body = await res.json();
  if (body.phase !== expectPhase) throw new Error(`API phase ${body.phase}, expected ${expectPhase}`);
  console.log(`  API: ${body.phase} — ${body.summary}`);
  return body;
}

function assert(cond: unknown, message: string): asserts cond {
  if (!cond) throw new Error(message);
}

async function main() {
  console.log(`RPC ${RPC}${API ? `, API ${API}` : ""}, program ${kin.programId.toBase58()}`);
  step("Fund wallets");
  await Promise.all([
    fund(owner.publicKey, 5),
    fund(heir.publicKey, 1),
    ...verifiers.map((v) => fund(v.publicKey, 1)),
  ]);

  step("Owner creates a plan with 3 verifiers and deposits 1 SOL");
  await send(
    owner,
    kin.createPlan({
      owner: owner.publicKey,
      heir: heir.publicKey,
      verifiers: [verifiers[0].publicKey, verifiers[1].publicKey, verifiers[2].publicKey],
      timers: TIMERS,
    }),
  );
  await send(owner, kin.deposit(owner.publicKey, LAMPORTS_PER_SOL));
  let snap = (await kin.fetchSnapshot(owner.publicKey))!;
  assert(snap.savedLamports === LAMPORTS_PER_SOL, "deposit");
  assert(snap.timeline.phase === "active", "active");
  await api(`/plans/${owner.publicKey}`, "active");
  const ics = await api(`/plans/${owner.publicKey}/reminder.ics`);
  if (ics) assert((await ics.text()).includes("BEGIN:VEVENT"), "ics");

  step("A stranger cannot withdraw; the heir cannot claim early");
  await expectError(heir, kin.withdraw(heir.publicKey, 1), "AccountNotInitialized");
  await expectError(heir, kin.requestClaim(heir.publicKey, owner.publicKey), "CheckInPeriodNotOver");

  step("Owner goes quiet; heir requests the claim");
  await waitUntil(snap.timeline.claimOpensAt);
  await api(`/plans/${owner.publicKey}`, "claimable");
  await send(heir, kin.requestClaim(heir.publicKey, owner.publicKey));
  snap = (await kin.fetchSnapshot(owner.publicKey))!;
  assert(snap.timeline.phase === "claim_pending" && snap.plan.claimId === 1, "pending");
  await send(verifiers[0], kin.confirm(verifiers[0].publicKey, owner.publicKey, 1));

  step("Owner checks in: the claim and its confirmation are cancelled");
  await send(owner, kin.checkIn(owner.publicKey));
  snap = (await kin.fetchSnapshot(owner.publicKey))!;
  assert(snap.plan.claimRequestedAt === 0 && snap.plan.claimId === 2, "cancelled");
  assert(snap.plan.confirmed.every((c) => !c), "confirmations cleared");
  await expectError(heir, kin.finalizeClaim(heir.publicKey, owner.publicKey), "NoClaimPending");

  step("Owner goes quiet again; heir requests; two verifiers confirm");
  await waitUntil(snap.timeline.claimOpensAt);
  await send(heir, kin.requestClaim(heir.publicKey, owner.publicKey));
  await expectError(verifiers[1], kin.confirm(verifiers[1].publicKey, owner.publicKey, 1), "ClaimIdMismatch");
  await send(verifiers[1], kin.confirm(verifiers[1].publicKey, owner.publicKey, 3));
  await send(verifiers[2], kin.confirm(verifiers[2].publicKey, owner.publicKey, 3));
  await expectError(heir, kin.finalizeClaim(heir.publicKey, owner.publicKey), "WaitingPeriodNotOver");
  const body = await api(`/plans/${owner.publicKey}`, "claim_pending");
  if (body) assert(body.claim.confirmations === 2, "API confirmations");

  step("Waiting period passes; heir completes the claim");
  snap = (await kin.fetchSnapshot(owner.publicKey))!;
  await waitUntil(snap.timeline.earliestFinalizeAt!);
  await api(`/plans/${owner.publicKey}`, "claim_ready");
  const before = await connection.getBalance(heir.publicKey);
  const sig = await send(heir, kin.finalizeClaim(heir.publicKey, owner.publicKey));
  const after = await connection.getBalance(heir.publicKey);
  assert(after - before === snap.totalLamports - 5_000, "heir received everything");
  assert((await kin.fetchPlan(owner.publicKey)) === null, "plan closed");
  console.log(`  heir received ${(after - before) / LAMPORTS_PER_SOL} SOL in ${sig}`);
  await expectError(heir, kin.finalizeClaim(heir.publicKey, owner.publicKey), "AccountNotInitialized");

  if (API) {
    step("API: activity history and 404 after the claim");
    const gone = await fetch(`${API}/plans/${owner.publicKey}`);
    assert(gone.status === 404, "404 after claim");
    const activity = await (await fetch(`${API}/plans/${owner.publicKey}/activity?limit=50`)).json();
    const names = activity.events.map((e: any) => e.event);
    console.log(`  ${names.join(" ← ")}`);
    assert(names[0] === "Claimed" && names.at(-1) === "PlanCreated", "activity order");
  }
  console.log("\n✔ end-to-end flow passed");
}

main().catch((err) => {
  console.error("\n✘", err);
  process.exit(1);
});
