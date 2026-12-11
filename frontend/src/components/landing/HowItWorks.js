import Reveal from "@/components/ui/Reveal";

const STEPS = [
  { title: "Name your kin", text: "Choose who gets your money, and how much each person gets." },
  { title: "Lock your money", text: "Put test USDC in your vault. It stays yours while you check in." },
  { title: "Trusted people stand ready", text: "Pick 3 people you trust. 2 of them must confirm before anything moves." },
  { title: "Released to your kin", text: "If you stop checking in and they confirm, it goes straight to your kin." },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-20 sm:px-8 sm:pb-28"
    >
      <Reveal>
        <h2 id="how-title" className="headline text-[clamp(2rem,5vw,3.5rem)]">
          How it works
        </h2>
      </Reveal>
      <ol className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 100} className="border-t-2 border-ink pt-5">
            <span className="grid size-11 place-items-center rounded-full bg-mint text-lg font-extrabold text-ink">
              {i + 1}
            </span>
            <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
            <p className="mt-1 text-ink/80">{step.text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
