import { PublicKey } from "@solana/web3.js";
import { REQUIRED_CONFIRMATIONS } from "./constants.ts";

/** The onchain Plan account, with numbers as plain JS numbers. */
export interface Plan {
  owner: PublicKey;
  heir: PublicKey;
  verifiers: [PublicKey, PublicKey, PublicKey];
  checkInPeriod: number;
  gracePeriod: number;
  fallbackWait: number;
  lastCheckIn: number;
  /** 0 = no claim. */
  claimRequestedAt: number;
  claimId: number;
  confirmed: [boolean, boolean, boolean];
  bump: number;
}

export type Phase = "active" | "claimable" | "claim_pending" | "claim_ready";

export interface PlanTimeline {
  phase: Phase;
  hasVerifiers: boolean;
  confirmations: number;
  /** When the heir may request, if the owner stays silent. */
  claimOpensAt: number;
  /** End of the waiting period (pending claims only). */
  releaseAt: number | null;
  /** When a pending claim releases with no confirmations. */
  fallbackAt: number | null;
  /** Earliest the heir can complete, given the confirmations so far. */
  earliestFinalizeAt: number | null;
  canRequest: boolean;
  canFinalize: boolean;
}

export function hasVerifiers(plan: Plan): boolean {
  return plan.verifiers.some((v) => !v.equals(PublicKey.default));
}

/** Mirrors the program's release rule so screens can show countdowns. */
export function canRelease(plan: Plan, now: number): boolean {
  if (plan.claimRequestedAt === 0) return false;
  if (now < plan.claimRequestedAt + plan.gracePeriod) return false;
  if (!hasVerifiers(plan)) return true;
  const confirmations = plan.confirmed.filter(Boolean).length;
  return (
    confirmations >= REQUIRED_CONFIRMATIONS || now >= plan.claimRequestedAt + plan.fallbackWait
  );
}

/**
 * Computes where a plan is and what happens next, by when.
 * `savedLamports` is the balance above the rent reserve; `now` is a Unix time
 * in seconds (prefer the cluster clock).
 */
export function planTimeline(plan: Plan, savedLamports: number, now: number): PlanTimeline {
  const verifiers = hasVerifiers(plan);
  const confirmations = plan.confirmed.filter(Boolean).length;
  const claimOpensAt = plan.lastCheckIn + plan.checkInPeriod;
  const pending = plan.claimRequestedAt !== 0;
  const releaseAt = pending ? plan.claimRequestedAt + plan.gracePeriod : null;
  const fallbackAt = pending ? plan.claimRequestedAt + plan.fallbackWait : null;
  const earliestFinalizeAt = pending
    ? !verifiers || confirmations >= REQUIRED_CONFIRMATIONS
      ? releaseAt
      : fallbackAt
    : null;
  const canFinalize = canRelease(plan, now);
  const phase: Phase = pending
    ? canFinalize
      ? "claim_ready"
      : "claim_pending"
    : now >= claimOpensAt
      ? "claimable"
      : "active";
  return {
    phase,
    hasVerifiers: verifiers,
    confirmations,
    claimOpensAt,
    releaseAt,
    fallbackAt,
    earliestFinalizeAt,
    canRequest: phase === "claimable" && savedLamports > 0,
    canFinalize,
  };
}
