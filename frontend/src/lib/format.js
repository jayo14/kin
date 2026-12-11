// Small helpers for showing money, wallet addresses and time.
// Plain JavaScript only: Intl.NumberFormat and Date maths, no libraries.

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

// 350 -> "350", 1234.5 -> "1,234.5"
export function formatNumber(value) {
  return number.format(Number(value) || 0);
}

const sol = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

// 0.5 -> "0.5 test SOL"
export function formatSOL(value) {
  return `${sol.format(Number(value) || 0)} test SOL`;
}

// "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" -> "7xKX…gAsU"
export function shortAddress(address = "") {
  if (address.length < 12) return address;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

// Checks a Solana wallet address and returns a friendly message, or "" if it's fine.
// An address is 32 to 44 letters and numbers (base58: no 0, O, I or l).
export function checkAddress(raw = "") {
  const address = raw.trim();
  if (!address) return "Add their wallet address.";
  if (address.startsWith("0x")) return "That looks like an Ethereum address. Use a Solana wallet address.";
  if (address.length < 32) return "That wallet address looks too short.";
  if (address.length > 44) return "That wallet address looks too long.";
  if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(address)) return "That wallet address has a character that doesn't belong.";
  return "";
}

export const KIN_RELATIONSHIPS = ["Mother", "Father", "Wife", "Husband", "Brother", "Sister", "Child", "Other"];

// The warm everyday name for a relationship: "Mother" -> "Mum".
const FAMILY_NAMES = { Mother: "Mum", Father: "Dad" };

// What we call someone in sentences like "Mum gets 70%".
export function familyName(person, fallback = "This person") {
  if (FAMILY_NAMES[person.relationship]) return FAMILY_NAMES[person.relationship];
  if (person.relationship && person.relationship !== "Other") return person.relationship;
  return person.name?.trim().split(" ")[0] || fallback;
}

// "Adaeze (Mum)"
export function nameWithRelation(person) {
  const first = person.name?.trim().split(" ")[0] || "";
  const relation = familyName(person, "");
  return relation && relation !== first ? `${first} (${relation})` : first;
}

export const DAY = 24 * 60 * 60;

// 2592000 -> "every 30 days", 60 -> "every minute", 120 -> "every 2 minutes"
export function intervalLabel(seconds) {
  if (seconds >= DAY) return `every ${Math.round(seconds / DAY)} days`;
  const minutes = Math.round(seconds / 60);
  return minutes === 1 ? "every minute" : `every ${minutes} minutes`;
}

// Time left, for the countdown: "27 days", "5 hours", or "01:45" when under an hour.
export function formatTimeLeft(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  if (s >= 2 * DAY) return `${Math.ceil(s / DAY)} days`;
  if (s >= 2 * 3600) return `${Math.floor(s / 3600)} hours`;
  if (s >= 3600) return `${Math.floor(s / 60)} minutes`;
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
