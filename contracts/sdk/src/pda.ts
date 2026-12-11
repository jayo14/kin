import { PublicKey } from "@solana/web3.js";
import { PLAN_SEED, PROGRAM_ID } from "./constants.ts";

/** The plan account address for an owner: PDA of `["plan", owner]`. */
export function planAddress(owner: PublicKey, programId: PublicKey = PROGRAM_ID): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(PLAN_SEED), owner.toBuffer()],
    programId,
  )[0];
}
