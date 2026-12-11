import { AnchorProvider, Program, type Wallet } from "@anchor-lang/core";
import BN from "bn.js";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";
import idl from "./idl/kin.json" with { type: "json" };
import type { Kin } from "./idl/kin.ts";
import { EMPTY_KEY, PLAN_ACCOUNT_SIZE, type Timers } from "./constants.ts";
import { planAddress } from "./pda.ts";
import { planTimeline, type Plan, type PlanTimeline } from "./status.ts";

export type Verifiers = [PublicKey, PublicKey, PublicKey];

/** Three empty slots: a plan with no verifiers. */
export const NO_VERIFIERS: Verifiers = [EMPTY_KEY, EMPTY_KEY, EMPTY_KEY];

export interface PlanSnapshot {
  address: PublicKey;
  plan: Plan;
  /** Everything in the account, rent included (what a claim pays out). */
  totalLamports: number;
  /** Saved SOL above the rent reserve (what can be withdrawn). */
  savedLamports: number;
  /** Cluster time used for the timeline. */
  now: number;
  timeline: PlanTimeline;
}

/** A read-only wallet, for reading plans without connecting one. */
class ReadOnlyWallet implements Wallet {
  readonly payer = Keypair.generate();
  get publicKey() {
    return this.payer.publicKey;
  }
  async signTransaction<T>(_tx: T): Promise<T> {
    throw new Error("Read-only client: connect a wallet to sign.");
  }
  async signAllTransactions<T>(_txs: T[]): Promise<T[]> {
    throw new Error("Read-only client: connect a wallet to sign.");
  }
}

/**
 * Builds kin instructions and reads plans.
 *
 * Instruction builders return a `TransactionInstruction`, so the web app can
 * sign with any wallet adapter. Use `new KinClient(connection)` for reads only,
 * or pass an AnchorProvider (wallet + connection).
 */
export class KinClient {
  readonly program: Program<Kin>;
  readonly connection: Connection;

  constructor(providerOrConnection: AnchorProvider | Connection, programId?: PublicKey) {
    const provider =
      providerOrConnection instanceof Connection
        ? new AnchorProvider(providerOrConnection, new ReadOnlyWallet(), {
            commitment: "confirmed",
          })
        : providerOrConnection;
    const withAddress = programId ? { ...idl, address: programId.toBase58() } : idl;
    this.program = new Program<Kin>(withAddress as Kin, provider);
    this.connection = provider.connection;
  }

  get programId(): PublicKey {
    return this.program.programId;
  }

  planAddress(owner: PublicKey): PublicKey {
    return planAddress(owner, this.programId);
  }

  // ---- owner ----

  createPlan(args: {
    owner: PublicKey;
    heir: PublicKey;
    verifiers?: Verifiers;
    timers: Timers;
  }): Promise<TransactionInstruction> {
    const { owner, heir, timers } = args;
    return this.program.methods
      .createPlan(
        heir,
        args.verifiers ?? NO_VERIFIERS,
        new BN(timers.checkInPeriod),
        new BN(timers.gracePeriod),
        new BN(timers.fallbackWait),
      )
      .accountsPartial({ owner, plan: this.planAddress(owner), systemProgram: SystemProgram.programId })
      .instruction();
  }

  /** Saves `lamports` into the plan. Counts as a check-in. */
  deposit(owner: PublicKey, lamports: number | BN): Promise<TransactionInstruction> {
    return this.program.methods
      .deposit(new BN(lamports.toString()))
      .accountsPartial({ owner, plan: this.planAddress(owner), systemProgram: SystemProgram.programId })
      .instruction();
  }

  /** Takes saved SOL back. Counts as a check-in. */
  withdraw(owner: PublicKey, lamports: number | BN): Promise<TransactionInstruction> {
    return this.program.methods
      .withdraw(new BN(lamports.toString()))
      .accountsPartial({ owner, plan: this.planAddress(owner), systemProgram: SystemProgram.programId })
      .instruction();
  }

  /** Resets the timer and cancels any pending claim ("I'm here"). */
  checkIn(owner: PublicKey): Promise<TransactionInstruction> {
    return this.program.methods
      .checkIn()
      .accountsPartial({ owner, plan: this.planAddress(owner) })
      .instruction();
  }

  /** Replaces the heir and verifiers; cancels a pending claim. */
  updatePeople(
    owner: PublicKey,
    heir: PublicKey,
    verifiers: Verifiers = NO_VERIFIERS,
  ): Promise<TransactionInstruction> {
    return this.program.methods
      .updatePeople(heir, verifiers)
      .accountsPartial({ owner, plan: this.planAddress(owner) })
      .instruction();
  }

  /** Returns everything, rent included, and closes the plan. */
  closePlan(owner: PublicKey): Promise<TransactionInstruction> {
    return this.program.methods
      .closePlan()
      .accountsPartial({ owner, plan: this.planAddress(owner) })
      .instruction();
  }

  // ---- heir ----

  requestClaim(heir: PublicKey, owner: PublicKey): Promise<TransactionInstruction> {
    return this.program.methods
      .requestClaim()
      .accountsPartial({ heir, plan: this.planAddress(owner) })
      .instruction();
  }

  finalizeClaim(heir: PublicKey, owner: PublicKey): Promise<TransactionInstruction> {
    return this.program.methods
      .finalizeClaim()
      .accountsPartial({ heir, plan: this.planAddress(owner) })
      .instruction();
  }

  // ---- verifier ----

  /** Confirms claim `claimId` (from the plan's `claimId`). Moves no money. */
  confirm(verifier: PublicKey, owner: PublicKey, claimId: number): Promise<TransactionInstruction> {
    return this.program.methods
      .confirm(claimId)
      .accountsPartial({ verifier, plan: this.planAddress(owner) })
      .instruction();
  }

  // ---- reads ----

  /** Decodes raw Plan account data. */
  decodePlan(data: Buffer): Plan {
    const raw = this.program.coder.accounts.decode("plan", data);
    return {
      owner: raw.owner,
      heir: raw.heir,
      verifiers: raw.verifiers as Verifiers,
      checkInPeriod: raw.checkInPeriod.toNumber(),
      gracePeriod: raw.gracePeriod.toNumber(),
      fallbackWait: raw.fallbackWait.toNumber(),
      lastCheckIn: raw.lastCheckIn.toNumber(),
      claimRequestedAt: raw.claimRequestedAt.toNumber(),
      claimId: raw.claimId,
      confirmed: raw.confirmed as [boolean, boolean, boolean],
      bump: raw.bump,
    };
  }

  /** The owner's plan, or null when there is none. */
  async fetchPlan(owner: PublicKey): Promise<Plan | null> {
    const info = await this.connection.getAccountInfo(this.planAddress(owner), "confirmed");
    if (!info || !info.owner.equals(this.programId)) return null;
    return this.decodePlan(info.data);
  }

  /** The plan with balances and a timeline, using the cluster clock. */
  async fetchSnapshot(owner: PublicKey): Promise<PlanSnapshot | null> {
    const address = this.planAddress(owner);
    const [info, clock] = await this.connection.getMultipleAccountsInfo(
      [address, CLOCK_SYSVAR],
      "confirmed",
    );
    if (!info || !info.owner.equals(this.programId)) return null;
    const plan = this.decodePlan(info.data);
    const rent = await this.connection.getMinimumBalanceForRentExemption(PLAN_ACCOUNT_SIZE);
    const now = clock ? Number(clock.data.readBigInt64LE(32)) : Math.floor(Date.now() / 1000);
    const savedLamports = Math.max(0, info.lamports - rent);
    return {
      address,
      plan,
      totalLamports: info.lamports,
      savedLamports,
      now,
      timeline: planTimeline(plan, savedLamports, now),
    };
  }

  /** Wraps instructions in a transaction with a fresh blockhash, ready to sign. */
  async transaction(feePayer: PublicKey, ...ixs: TransactionInstruction[]): Promise<Transaction> {
    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash("confirmed");
    return new Transaction({ feePayer, blockhash, lastValidBlockHeight }).add(...ixs);
  }
}

const CLOCK_SYSVAR = new PublicKey("SysvarC1ock11111111111111111111111111111111");
