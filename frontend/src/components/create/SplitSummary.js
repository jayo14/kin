import { familyName } from "@/lib/format";

// "Mum gets 70%, Brother gets 30%" — updates live as you type.
export default function SplitSummary({ kin, splits }) {
  const text = kin
    .map((person, i) => `${familyName(person, `Person ${i + 1}`)} gets ${splits[i] ?? 0}%`)
    .join(", ");

  return (
    <p aria-live="polite" className="rounded-3xl bg-sage px-5 py-4 font-semibold">
      {text}
    </p>
  );
}
