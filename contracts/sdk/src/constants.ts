import { PublicKey } from "@solana/web3.js";
import idl from "./idl/kin.json" with { type: "json" };

/** The kin program ID the IDL was built for. */
export const PROGRAM_ID = new PublicKey(idl.address);
/** PDA seed prefix: a plan lives at `["plan", owner]`. */
export const PLAN_SEED = "plan";
/** Size of the Plan account in bytes, discriminator included. */
export const PLAN_ACCOUNT_SIZE = 216;
/** Verifier confirmations needed before the waiting period can release. */
export const REQUIRED_CONFIRMATIONS = 2;
/** Shortest allowed check-in and waiting period, in seconds. */
export const MIN_PERIOD_SECONDS = 30;
/** An empty verifier slot. */
export const EMPTY_KEY = PublicKey.default;

export interface Timers {
  /** Seconds of owner silence before the heir may request. */
  checkInPeriod: number;
  /** Waiting period after a claim request, in seconds. */
  gracePeriod: number;
  /** Seconds after a request when no confirmations are needed. Must exceed gracePeriod. */
  fallbackWait: number;
}

const DAY = 86_400;

/** The PRD's "Demo mode": 60 s, 60 s, 180 s. */
export const DEMO_TIMERS: Timers = { checkInPeriod: 60, gracePeriod: 60, fallbackWait: 180 };
/** Suggested real values: 180 days, 30 days, 365 days. */
export const REAL_TIMERS: Timers = {
  checkInPeriod: 180 * DAY,
  gracePeriod: 30 * DAY,
  fallbackWait: 365 * DAY,
};

export const DEVNET_FAUCET_URL = "https://faucet.solana.com";

export function explorerUrl(
  kind: "address" | "tx",
  value: string,
  cluster: string = "devnet",
): string {
  const suffix = cluster === "mainnet-beta" ? "" : `?cluster=${cluster}`;
  return `https://explorer.solana.com/${kind}/${value}${suffix}`;
}
