import { familyName, formatNumber, formatUSDC } from "@/lib/format";

// The big result: how much reached the main next of kin, plus everyone else.
export default function PayoutCard({ main, others }) {
  return (
    <section aria-label="Amount released" className="rounded-3xl bg-white p-6 text-center shadow-soft sm:p-8">
      <p className="text-[clamp(2.75rem,12vw,4rem)] leading-none font-extrabold tracking-tight">
        {formatNumber(main.amount)}
        <span className="ml-2 text-xl font-semibold tracking-normal text-ink/70">test USDC</span>
      </p>
      <p className="mt-3 inline-flex rounded-full bg-mint px-4 py-1.5 font-semibold">
        {main.percent}% of the vault
      </p>
      {others.map((person) => (
        <p key={person.address} className="mt-3 text-lg text-ink/80">
          {familyName(person)} received {formatUSDC(person.amount)}
        </p>
      ))}
    </section>
  );
}
