import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import {
  DEMO_TIMERS,
  KinClient,
  KinErrorCode,
  NO_VERIFIERS,
  PROGRAM_ID,
  createFamilyCard,
  friendlyError,
  parseFamilyCardLink,
  planAddress,
  planTimeline,
  type Plan,
} from "../src/index.ts";

const fixture = JSON.parse(
  readFileSync(new URL("../../../backend/tests/fixtures/program.json", import.meta.url), "utf8"),
);
const client = new KinClient(new Connection("http://127.0.0.1:1"));
const key = () => Keypair.generate().publicKey;

test("program ID matches the IDL and fixtures", () => {
  assert.equal(PROGRAM_ID.toBase58(), fixture.program_id);
});

test("plan PDA matches the program", () => {
  assert.equal(planAddress(new PublicKey(fixture.owner)).toBase58(), fixture.plan_address);
});

test("decodes real Plan account bytes", () => {
  const snap = fixture.snapshots.find((s: any) => s.label === "claim_pending");
  const plan = client.decodePlan(Buffer.from(snap.data, "base64"));
  assert.equal(plan.owner.toBase58(), fixture.owner);
  assert.equal(plan.heir.toBase58(), fixture.heir);
  assert.deepEqual(plan.verifiers.map((v) => v.toBase58()), fixture.verifiers);
  assert.equal(plan.claimRequestedAt, snap.now);
  assert.equal(plan.claimId, 1);
  assert.deepEqual(plan.confirmed, [false, true, false]);
  assert.equal(plan.checkInPeriod, 60);
});

test("builds instructions with the right accounts and data", async () => {
  const owner = key();
  const heir = key();
  const verifiers = [key(), key(), key()] as [PublicKey, PublicKey, PublicKey];
  const create = await client.createPlan({ owner, heir, verifiers, timers: DEMO_TIMERS });
  assert.ok(create.programId.equals(PROGRAM_ID));
  assert.deepEqual(
    create.keys.map((k) => [k.pubkey.toBase58(), k.isSigner, k.isWritable]),
    [
      [owner.toBase58(), true, true],
      [planAddress(owner).toBase58(), false, true],
      ["11111111111111111111111111111111", false, false],
    ],
  );
  // discriminator + heir + 3 verifiers + 3 i64
  assert.equal(create.data.length, 8 + 32 * 4 + 24);

  const deposit = await client.deposit(owner, 1_000_000_000);
  assert.equal(deposit.data.readBigUInt64LE(8), 1_000_000_000n);

  const confirm = await client.confirm(verifiers[0], owner, 7);
  assert.equal(confirm.data.readUInt32LE(8), 7);
  assert.ok(confirm.keys[0].pubkey.equals(verifiers[0]) && confirm.keys[0].isSigner);
  assert.ok(confirm.keys[1].pubkey.equals(planAddress(owner)));

  const request = await client.requestClaim(heir, owner);
  assert.ok(request.keys[1].pubkey.equals(planAddress(owner)));
  const finalize = await client.finalizeClaim(heir, owner);
  assert.ok(finalize.keys[0].isWritable, "heir receives the money");

  const noVerifiers = await client.createPlan({ owner, heir, timers: DEMO_TIMERS });
  assert.deepEqual(
    noVerifiers.data.subarray(40, 136),
    Buffer.concat(NO_VERIFIERS.map((v) => v.toBuffer())),
  );
});

test("family card round trip keeps the key in the fragment", () => {
  const owner = key();
  const card = createFamilyCard("https://kin.example", owner);
  const url = new URL(card.link);
  assert.equal(url.pathname, "/claim");
  assert.equal(url.searchParams.get("owner"), owner.toBase58());
  assert.ok(!url.search.includes("key"), "key never in the query string");
  assert.ok(url.hash.startsWith("#key="));
  const parsed = parseFamilyCardLink(card.link);
  assert.ok(parsed.owner.equals(owner));
  assert.ok(parsed.keypair.publicKey.equals(card.keypair.publicKey));
  assert.throws(() => parseFamilyCardLink("https://kin.example/claim?owner=x"));
  assert.throws(() => parseFamilyCardLink(`https://kin.example/claim?owner=${owner}#key=abc`));
});

test("friendly errors never show raw text", () => {
  assert.equal(KinErrorCode.CheckInPeriodNotOver, 6009);
  const early = friendlyError({ error: { errorCode: { number: 6009 } } });
  assert.equal(early.name, "CheckInPeriodNotOver");
  assert.match(early.message, /check-in period has not passed/);
  assert.ok(early.hint);
  assert.equal(friendlyError(new Error("custom program error: 0x177f")).name, "WaitingPeriodNotOver");
  assert.equal(friendlyError({ logs: ["Error Number: 6016."] }).name, "NotEnoughConfirmations");
  assert.equal(friendlyError({ code: 2006 }).name, "ConstraintSeeds");
  assert.equal(friendlyError(new Error("User rejected the request.")).name, "WalletRejected");
  assert.equal(
    friendlyError(new Error("Attempt to debit an account but found no record of a prior credit.")).name,
    "NoSolForFees",
  );
  assert.equal(friendlyError(new TypeError("Failed to fetch")).name, "Offline");
  assert.equal(friendlyError("weird").name, "Unknown");
});

function plan(over: Partial<Plan> = {}): Plan {
  return {
    owner: key(),
    heir: key(),
    verifiers: [key(), key(), key()],
    checkInPeriod: 60,
    gracePeriod: 60,
    fallbackWait: 180,
    lastCheckIn: 1_000,
    claimRequestedAt: 0,
    claimId: 0,
    confirmed: [false, false, false],
    bump: 255,
    ...over,
  };
}

test("timeline mirrors the release rule", () => {
  assert.equal(planTimeline(plan(), 1, 1_059).phase, "active");
  const open = planTimeline(plan(), 1, 1_060);
  assert.equal(open.phase, "claimable");
  assert.ok(open.canRequest);
  assert.ok(!planTimeline(plan(), 0, 1_060).canRequest);

  const one = plan({ claimRequestedAt: 2_000, claimId: 1, confirmed: [true, false, false] });
  assert.equal(planTimeline(one, 1, 2_060).phase, "claim_pending");
  assert.equal(planTimeline(one, 1, 2_060).earliestFinalizeAt, 2_180);
  assert.equal(planTimeline(one, 1, 2_180).phase, "claim_ready");

  const two = plan({ claimRequestedAt: 2_000, claimId: 1, confirmed: [true, true, false] });
  assert.equal(planTimeline(two, 1, 2_059).phase, "claim_pending");
  assert.equal(planTimeline(two, 1, 2_060).earliestFinalizeAt, 2_060);
  assert.ok(planTimeline(two, 1, 2_060).canFinalize);

  const alone = plan({ verifiers: NO_VERIFIERS, claimRequestedAt: 2_000, claimId: 1 });
  assert.ok(!planTimeline(alone, 1, 0).hasVerifiers);
  assert.ok(planTimeline(alone, 1, 2_060).canFinalize);
});
