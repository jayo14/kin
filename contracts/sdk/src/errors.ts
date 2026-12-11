import idl from "./idl/kin.json" with { type: "json" };

export interface FriendlyError {
  /** Program error code (6000+), Anchor code (<6000) or null for wallet/network errors. */
  code: number | null;
  name: string;
  /** A sentence safe to show people. Never a raw error. */
  message: string;
  /** What the person can do about it, when there is something. */
  hint?: string;
}

/** Program error codes by name, e.g. `KinErrorCode.CheckInPeriodNotOver === 6009`. */
export const KinErrorCode: Record<string, number> = Object.fromEntries(
  idl.errors.map((e) => [e.name, e.code]),
);

const BY_CODE = new Map(idl.errors.map((e) => [e.code, e]));

const HINTS: Record<string, string> = {
  CheckInPeriodNotOver: "Wait for the countdown to finish, then try again.",
  WaitingPeriodNotOver: "Wait for the countdown to finish, then try again.",
  NotEnoughConfirmations: "Ask the verifiers to confirm, or wait for the fallback date.",
  ClaimIdMismatch: "Refresh the page to load the current claim.",
  NoClaimPending: "The owner may have checked in. Refresh to see the plan.",
};

const ANCHOR: Record<number, [string, string]> = {
  2001: ["ConstraintHasOne", "This wallet is not allowed to do that for this plan."],
  2006: ["ConstraintSeeds", "This wallet does not own that plan."],
  3012: ["AccountNotInitialized", "This plan does not exist, or was already claimed or closed."],
};

function codeFrom(err: unknown): number | null {
  const e = err as any;
  const direct = e?.error?.errorCode?.number ?? e?.code;
  if (typeof direct === "number") return direct;
  const text = `${e?.message ?? ""} ${(e?.logs ?? e?.transactionLogs ?? []).join?.(" ") ?? ""}`;
  const hex = text.match(/custom program error: 0x([0-9a-f]+)/i);
  if (hex) return parseInt(hex[1], 16);
  const num = text.match(/Error Number: (\d+)/);
  if (num) return Number(num[1]);
  const custom = text.match(/"Custom":\s*(\d+)/);
  if (custom) return Number(custom[1]);
  return null;
}

/**
 * Turns anything a wallet, RPC or the program throws into a message for people.
 * The PRD rule: no raw errors on screen.
 */
export function friendlyError(err: unknown): FriendlyError {
  const code = codeFrom(err);
  if (code !== null) {
    const known = BY_CODE.get(code);
    if (known) return { code, name: known.name, message: known.msg, hint: HINTS[known.name] };
    const anchor = ANCHOR[code];
    if (anchor) return { code, name: anchor[0], message: anchor[1] };
  }
  const text = String((err as any)?.message ?? err ?? "").toLowerCase();
  if (/user rejected|rejected the request|declined/.test(text)) {
    return { code: null, name: "WalletRejected", message: "Nothing changed.", hint: "Try again when you're ready." };
  }
  if (/no record of a prior credit|insufficient (funds|lamports)/.test(text)) {
    return {
      code: null,
      name: "NoSolForFees",
      message: "This wallet has no devnet SOL to pay the network fee.",
      hint: "Get free devnet SOL from https://faucet.solana.com for this address.",
    };
  }
  if (/blockhash not found|block height exceeded|timeout|timed out/.test(text)) {
    return {
      code: null,
      name: "Slow",
      message: "The network did not confirm in time. It may still go through.",
      hint: "Check the explorer link before trying again.",
    };
  }
  if (/failed to fetch|network ?error|econnrefused|enotfound/.test(text)) {
    return {
      code: null,
      name: "Offline",
      message: "Not sent: there is no connection to the network.",
      hint: "Check your internet and try again.",
    };
  }
  return { code, name: "Unknown", message: "Something went wrong.", hint: "Refresh to see the current plan, then try again." };
}
