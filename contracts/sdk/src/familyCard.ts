import { Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";

/**
 * A family card: a fresh wallet made in the owner's browser for an heir who
 * has none. The secret key travels only in the link's `#fragment`, which
 * browsers never send to servers. Kin never stores it.
 */
export interface FamilyCard {
  keypair: Keypair;
  /** Claim link for the QR code: `<base>/claim?owner=<owner>#key=<secret>`. */
  link: string;
}

/** Roughly what the card needs for claim fees (0.01 SOL). */
export const FAMILY_CARD_FEE_LAMPORTS = 10_000_000;

export function createFamilyCard(baseUrl: string, owner: PublicKey): FamilyCard {
  const keypair = Keypair.generate();
  return { keypair, link: familyCardLink(baseUrl, owner, keypair) };
}

export function familyCardLink(baseUrl: string, owner: PublicKey, keypair: Keypair): string {
  const url = new URL("claim", baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  url.searchParams.set("owner", owner.toBase58());
  url.hash = `key=${bs58.encode(keypair.secretKey)}`;
  return url.toString();
}

export interface ParsedFamilyCard {
  owner: PublicKey;
  keypair: Keypair;
}

/** Reads a scanned claim link. Throws if it is not a valid family card. */
export function parseFamilyCardLink(link: string): ParsedFamilyCard {
  const url = new URL(link);
  const owner = url.searchParams.get("owner");
  const key = new URLSearchParams(url.hash.replace(/^#/, "")).get("key");
  if (!owner || !key) throw new Error("This is not a Kin family card link.");
  let secret: Uint8Array;
  try {
    secret = bs58.decode(key);
  } catch {
    throw new Error("This family card link is damaged.");
  }
  if (secret.length !== 64) throw new Error("This family card link is damaged.");
  return { owner: new PublicKey(owner), keypair: Keypair.fromSecretKey(secret) };
}

/**
 * Removes the key from the address bar (and so from history and screenshots)
 * once the claim page has read it. Browser only.
 */
export function clearKeyFromAddressBar(): void {
  const w = globalThis as any;
  if (!w.location || !w.history) return;
  w.history.replaceState(null, "", w.location.pathname + w.location.search);
}
