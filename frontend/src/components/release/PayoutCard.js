import { formatNumber } from "@/lib/format";

// The big result: how much reached the next of kin.
export default function PayoutCard({ amount }) {
  return (
    <section aria-label="Amount released" className="rounded-3xl bg-white p-6 text-center shadow-soft sm:p-8">
      <p className="text-[clamp(2.75rem,12vw,4rem)] leading-none font-extrabold tracking-tight">
        {formatNumber(amount)}
        <span className="ml-2 text-xl font-semibold tracking-normal text-ink/70">test SOL</span>
      </p>
      <p className="mt-3 inline-flex rounded-full bg-mint px-4 py-1.5 font-semibold">All of the vault</p>
    </section>
  );
}
