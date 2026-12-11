// Small helpers for showing money, wallet addresses and time.
// Plain JavaScript only: Intl.NumberFormat and Date maths, no libraries.

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

// 350 -> "350", 1234.5 -> "1,234.5"
export function formatNumber(value) {
  return number.format(Number(value) || 0);
}

// 350 -> "350 test USDC"
export function formatUSDC(value) {
  return `${formatNumber(value)} test USDC`;
}

// "0x7f3a5e...9c21" -> "0x7f3a…9c21"
export function shortAddress(address = "") {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

// Checks a wallet address and returns a friendly message, or "" if it's fine.
// An address is "0x" followed by exactly 40 letters/numbers from 0-9 and a-f.
export function checkAddress(raw = "") {
  const address = raw.trim();
  if (!address) return "Add their wallet address.";
  if (!address.startsWith("0x")) return "Wallet addresses start with 0x.";
  if (address.length < 42) return "That wallet address looks too short.";
  if (address.length > 42) return "That wallet address looks too long.";
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return "That wallet address has a character that doesn't belong.";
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

// Shares that add up to 100: splitEqually(3) -> [34, 33, 33]
export function splitEqually(count) {
  const base = Math.floor(100 / count);
  const shares = Array(count).fill(base);
  shares[0] += 100 - base * count;
  return shares;
}

export const DAY = 24 * 60 * 60;

// 2592000 -> "every 30 days", 120 -> "every 2 minutes"
export function intervalLabel(seconds) {
  if (seconds >= DAY) return `every ${Math.round(seconds / DAY)} days`;
  return `every ${Math.round(seconds / 60)} minutes`;
}

// Time left, for the countdown: "27 days", "5 hours", or "01:45" when under an hour.
export function formatTimeLeft(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  if (s >= 2 * DAY) return `${Math.floor(s / DAY)} days`;
  if (s >= 2 * 3600) return `${Math.floor(s / 3600)} hours`;
  if (s >= 3600) return `${Math.floor(s / 60)} minutes`;
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
